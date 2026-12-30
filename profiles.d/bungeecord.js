var path = require('path');
var fs = require('fs-extra');
var profile = require('./template');
var { parseStringPromise } = require('xml2js');

exports.profile = {
  name: 'BungeeCord',
  request_args: {
    url: 'http://ci.md-5.net/job/BungeeCord/rssAll',
    json: false
  },
  handler: function (profile_dir, body, callback) {
    var p = [];
    var weight = 0;

    parseStringPromise(body).then(function(result) {
      var packs = result?.feed?.entry || [];

      for (var index in packs) {
        var item = new profile();

        item['version'] = packs[index]['id'][0].split(':').slice(-1)[0];
        item['group'] = 'bungeecord';
        item['type'] = 'release';
        item['id'] = 'BungeeCord-{0}'.format(item.version);
        item['webui_desc'] = packs[index]['title'][0];
        item['weight'] = weight;
        item['filename'] = 'BungeeCord-{0}.jar'.format(item.version);
        item['downloaded'] = fs.existsSync(path.join(profile_dir, item.id, item.filename));
        item['url'] = 'http://ci.md-5.net/job/BungeeCord/{0}/artifact/bootstrap/target/BungeeCord.jar'.format(item.version);
        p.push(item);
        weight++;
      }
      return p;
    }).then(function(items) {
      callback(null, items);
    }, callback);
  } //end handler
}
