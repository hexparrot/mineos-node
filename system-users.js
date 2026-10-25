var child_process = require('child_process');

function lookup(database, key) {
  return child_process.execFileSync('getent', [database, String(key)], { encoding: 'utf8' }).trim().split(':');
}

exports.uid = function(username) {
  return Number(lookup('passwd', username)[2]);
}

exports.password = function(username) {
  return lookup('passwd', username)[1];
}

exports.gids = function(username) {
  var output = child_process.execFileSync('id', ['-G', String(username)], { encoding: 'utf8' });
  return output.trim().split(/\s+/).map(Number);
}

exports.username = function(uid) {
  return lookup('passwd', uid)[0];
}

exports.groupname = function(gid) {
  return lookup('group', gid)[0];
}
