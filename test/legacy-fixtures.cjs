const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mineos-nodeunit-'));
fs.chmodSync(root, 0o711);
const screenDirectory = path.join(root, 'screen');
fs.mkdirSync(screenDirectory, { mode: 0o700 });
process.env.SCREENDIR = screenDirectory;
process.on('exit', () => fs.rmSync(root, { recursive: true, force: true }));

// A ZIP with one entry, world/level.dat, containing the text "fixture".
const worldZip = Buffer.from(
  'UEsDBBQAAAAAALSmnV3uQOUFBwAAAAcAAAAPAAAAd29ybGQvbGV2ZWwuZGF0Zml4dHVyZVBLAQIUAxQAAAAAALSmnV3uQOUFBwAAAAcAAAAPAAAAAAAAAAAAAACAAQAAAAB3b3JsZC9sZXZlbC5kYXRQSwUGAAAAAAEAAQA9AAAANAAAAAAA',
  'base64'
);

function createImportFixture(directory) {
  const imports = path.join(directory, 'import');
  fs.mkdirSync(imports, { recursive: true });
  fs.writeFileSync(path.join(imports, 'BTeam_Server_v1.0.12a.zip'), worldZip);
}

module.exports = { root, createImportFixture };
