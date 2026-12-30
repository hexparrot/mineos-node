var path = require('path');
var fs = require('fs-extra');
var Profile = require('./template');
var { getProfileData } = require('../profile-files');

exports.profile = {
  name: "Mojang Official Minecraft Jars",
  request_args: {
    url: 'https://launchermeta.mojang.com/mc/game/version_manifest.json',
    json: true
  },
  handler: function(profile_dir, body, callback) {
    var profiles = [];
    for (var version of body.versions || []) {
      if (version.type !== 'release' && version.type !== 'snapshot') continue;

      var item = new Profile();
      item.id = version.id;
      item.time = version.time;
      item.releaseTime = version.releaseTime;
      item.group = 'mojang';
      item.webui_desc = 'Official Mojang Jar';
      item.weight = 0;
      item.filename = 'minecraft_server.' + version.id + '.jar';
      item.downloaded = fs.existsSync(path.join(profile_dir, item.id, item.filename));
      item.version = version.id;
      item.release_version = version.id;
      item.type = version.type;
      item.metadata_url = version.url;
      item.url = 'https://s3.amazonaws.com/Minecraft.Download/versions/' + version.id + '/' + item.filename;
      profiles.push(item);
    }
    callback(null, profiles);
  },
  resolveDownloadUrl: async function(profile) {
    try {
      const metadata = await getProfileData({ url: profile.metadata_url, json: true });
      return metadata.downloads?.server?.url || profile.url;
    } catch (err) {
      console.warn('Could not load Mojang version metadata for ' + profile.id + ': ' + err.message);
      return profile.url;
    }
  }
};
