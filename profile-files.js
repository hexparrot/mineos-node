const axios = require('axios');
const fs = require('fs-extra');
const { mkdtemp, rename } = require('node:fs/promises');
const path = require('node:path');
const { Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { promisify } = require('node:util');
const { extractZip } = require('./zip');

const client = axios.create({
  headers: { 'User-Agent': 'MineOS-node' },
  timeout: 30000,
  maxRedirects: 10,
  validateStatus: status => status === 200
});

async function getProfileData({ url, json }) {
  const response = await client.get(url, {
    responseType: json ? 'json' : 'text',
    transitional: { silentJSONParsing: false }
  });
  return response.data;
}

function isPathSegment(name) {
  return typeof name === 'string' && name.length > 0 &&
    name !== '.' && name !== '..' && !/[\\/:\0]/.test(name);
}

async function downloadProfile(root, profile, postdownload, reportProgress) {
  if (!isPathSegment(profile.id) || !isPathSegment(profile.filename))
    throw new Error('Invalid profile directory or filename');

  const directory = path.join(root, profile.id);
  const staging = await mkdtemp(path.join(root, '.download-'));
  const file = path.join(staging, profile.filename);
  try {
    const response = await client.get(profile.url, {
      responseType: 'stream',
      headers: { 'Accept-Encoding': 'identity' }
    }).catch(err => {
      err.response?.data?.destroy();
      throw err;
    });
    const total = Number(response.headers['content-length']) || null;
    let transferred = 0;
    let lastReport = -Infinity;
    function progress() {
      reportProgress({
        percent: total ? Math.round(transferred / total * 100) : null,
        total,
        received: transferred
      });
    }
    const measure = new Transform({
      transform(chunk, encoding, done) {
        transferred += chunk.length;
        if (Date.now() - lastReport >= 250) {
          lastReport = Date.now();
          progress();
        }
        done(null, chunk);
      }
    });
    await pipeline(response.data, measure, fs.createWriteStream(file));
    progress();

    if (path.extname(file).toLowerCase() === '.zip')
      await extractZip(file, staging, profile.filename);
    if (postdownload)
      await promisify(postdownload)(staging, file);

    if (!(await fs.pathExists(directory))) {
      await rename(staging, directory);
    } else {
      // Preserve files that are unrelated to the downloaded archive.
      for (const entry of await fs.readdir(staging)) {
        if (entry !== profile.filename)
          await fs.copy(path.join(staging, entry), path.join(directory, entry));
      }
      await rename(file, path.join(directory, profile.filename));
    }
  } finally {
    await fs.remove(staging);
  }
}

module.exports = { downloadProfile, getProfileData };
