var async = require('async');
var childProcess = require('child_process');
var { timingSafeEqual } = require('crypto');
var fs = require('fs');
var auth = exports;

function matchesPassword(plaintext, stored, allowLegacyCrypt) {
  var sha512 = /^\$6\$([./A-Za-z0-9]{0,16})\$[./A-Za-z0-9]{86}$/.exec(stored);
  var computed;
  if (sha512) {
    computed = require('sha512crypt-node').sha512crypt(plaintext, sha512[1]);
  } else if (allowLegacyCrypt && /^[./A-Za-z0-9]{13}$/.test(stored)) {
    computed = require('apache-crypt')(plaintext, stored);
  } else {
    return false;
  }
  var expected = Buffer.from(stored);
  var actual = Buffer.from(computed);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

auth.authenticate_shadow = function(user, plaintext, callback) {
  if (typeof user !== 'string' || !user || /[:\r\n\0]/.test(user) ||
      user.startsWith('-') || typeof plaintext !== 'string' ||
      !plaintext || plaintext.includes('\0')) {
    return callback(false);
  }

  function passwdLookup() {
    // FreeBSD's getent uses the system account database, including master.passwd.
    childProcess.execFile('/usr/bin/getent', ['passwd', user], { timeout: 5000, maxBuffer: 64 * 1024 },
      function(err, stdout) {
        if (err) return callback(false);
        var fields = stdout.trimEnd().split(':');
        var [name, stored] = fields;
        // getent interprets numeric keys as UIDs. Require the exact login name.
        callback(fields.length === 7 && name === user && matchesPassword(plaintext, stored, true)
          ? user : false);
      });
  }

  function shadowLookup() {
    fs.readFile('/etc/shadow', 'utf8', function(err, contents) {
      if (err) return passwdLookup();
      for (var line of contents.split('\n')) {
        var [name, stored] = line.split(':', 2);
        if (name === user) {
          return callback(matchesPassword(plaintext, stored, false) ? user : false);
        }
      }
      passwdLookup();
    });
  }

  try {
    var pam = require('authenticate-pam');
  } catch (e) {
    return shadowLookup();
  }
  pam.authenticate(user, plaintext, function(err) {
    if (err) return shadowLookup();
    callback(user);
  });
}

auth.test_membership = function(username, group, callback) {
  var passwd = require('etc-passwd');
  var userid = require('userid');

  var membership_valid = false;
  var gg = passwd.getGroups()
    .on('group', function(group_data) {
      if (group == group_data.groupname)
        try {
          if (group_data.users.indexOf(username) >= 0 || group_data.gid == userid.gids(username)[0])
            membership_valid = true;
        } catch (e) {}
    })
    .on('end', function() {
      callback(membership_valid);
    })
}

auth.verify_ids = function(uid, gid, callback) {
  var passwd = require('etc-passwd');

  var uid_present = false;
  var gid_present = false;

  async.series([
    function(cb) {
      var gg = passwd.getUsers()
        .on('user', function(user_data) {
          if (user_data.uid == uid)
            uid_present = true;
        })
        .on('end', function() {
          if (!uid_present)
            cb('UID ' + uid + ' does not exist on this system');
          else
            cb();
        })
    },
    function(cb) {
      var gg = passwd.getGroups()
        .on('group', function(group_data) {
          if (group_data.gid == gid)
            gid_present = true;
        })
        .on('end', function() {
          if (!gid_present)
            cb('GID ' + gid + ' does not exist on this system');
          else
            cb();
        })
    }
  ], callback)
}
