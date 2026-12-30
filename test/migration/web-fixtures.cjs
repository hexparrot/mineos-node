const path = require('node:path');
const os = require('node:os');
const auth = require('../../auth');
const mineos = require('../../mineos');
const sources = require('../../profiles').profile_manifests;
const winston = require('winston');

auth.authenticate_shadow = (username, password, done) => {
  done(username === os.userInfo().username && password === 'mineos-fixture' ? username : false);
};
if (!process.env.MINEOS_TEST_REAL_TOOLS)
  mineos.dependencies = done => done(null, {});

const addTransport = winston.add.bind(winston);
winston.add = (transport, options) => addTransport(transport, {
  ...options, filename: path.resolve('backend.log')
});

for (const name of Object.keys(sources)) delete sources[name];
const upstream = process.env.MINEOS_TEST_UPSTREAM;
sources.test = {
  name: 'Synthetic manifest',
  request_args: { url: upstream + '/catalog', json: true },
  handler(root, profiles, done) {
    done(null, profiles.map(profile => ({
      group: 'test', type: 'release', ...profile, url: upstream + profile.url
    })));
  }
};
