const fs = require('fs-extra');
const path = require('node:path');
const { pipeline } = require('node:stream/promises');
const { Open } = require('unzipper');

function zipEntryPath(name) {
  const relative = name.replace(/\\/g, '/').replace(/\/$/, '');
  if (/[\0:]/.test(relative) ||
      relative.split('/').some(part => part === '' || part === '.' || part === '..'))
    throw new Error('ZIP entry has an unsafe path');
  return relative;
}

async function extractZip(file, staging, reservedName) {
  const archive = await Open.file(file);
  const entries = archive.files.map(entry => {
    const relative = zipEntryPath(entry.path);
    if (relative.split('/')[0] === reservedName)
      throw new Error('ZIP entry conflicts with the downloaded file');
    return { entry, target: path.join(staging, relative) };
  });

  for (const { entry, target } of entries) {
    if (entry.type === 'Directory') {
      await fs.ensureDir(target);
    } else {
      await fs.ensureDir(path.dirname(target));
      await pipeline(entry.stream(), fs.createWriteStream(target));
    }
  }
}

module.exports = { extractZip, zipEntryPath };
