const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const dgram = require('node:dgram');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { setTimeout: delay } = require('node:timers/promises');
const { promisify } = require('node:util');
const { gzipSync } = require('node:zlib');
const { downloadProfile, getProfileData } = require('../../profile-files');
const { zipEntryPath } = require('../../zip');
const mineos = require('../../mineos');

async function temp(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'mineos-profile-test-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  return directory;
}

async function listen(t, handler) {
  const server = http.createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return 'http://127.0.0.1:' + server.address().port;
}

function writeZip(file, entries) {
  execFileSync('python3', ['-c',
    'import json, sys, zipfile\nwith zipfile.ZipFile(sys.argv[1], "w", zipfile.ZIP_DEFLATED) as archive:\n for name, data in json.loads(sys.argv[2]).items(): archive.writestr(name, data)',
    file, JSON.stringify(entries)]);
}

test('catalog accepts redirects, strict JSON, and gzip XML; Mojang handles empty lists and missing metadata', async t => {
  let metadataRequests = 0;
  const url = await listen(t, (req, res) => {
    if (req.url === '/mojang') metadataRequests++;
    switch (req.url) {
      case '/redirect': res.writeHead(302, { Location: '/data' }).end(); break;
      case '/data': res.end('{"ok":true}'); break;
      case '/xml': res.writeHead(200, { 'Content-Encoding': 'gzip' }).end(gzipSync('<rss/>')); break;
      case '/invalid': res.end('invalid json'); break;
      case '/mojang': res.end(JSON.stringify({ downloads: { server: { url: 'https://example.test/server.jar' } } })); break;
      default: res.writeHead(404).end();
    }
  });
  assert.deepEqual(await getProfileData({ url: url + '/redirect', json: true }), { ok: true });
  assert.equal(await getProfileData({ url: url + '/xml' }), '<rss/>');
  await assert.rejects(getProfileData({ url: url + '/invalid', json: true }));
  await assert.rejects(getProfileData({ url: url + '/missing' }), { status: 404 });

  const mojang = require('../../profiles.d/mojang').profile;
  const list = promisify(mojang.handler);
  const directory = await temp(t);
  assert.deepEqual(await list(directory, { versions: [] }), []);
  const profiles = await list(directory, { versions: [
    { id: '1.0.0', type: 'release', url: url + '/mojang' },
    { id: 'snapshot', type: 'snapshot', url: url + '/missing' }
  ] });
  assert.equal(metadataRequests, 0);
  assert.equal(await mojang.resolveDownloadUrl(profiles[0]), 'https://example.test/server.jar');
  assert.equal(metadataRequests, 1);
  assert.equal(await mojang.resolveDownloadUrl(profiles[1]), 'https://s3.amazonaws.com/Minecraft.Download/versions/snapshot/minecraft_server.snapshot.jar');
});

test('XML profile providers preserve identifiers and report malformed feeds', async t => {
  const directory = await temp(t);
  const ftb = '<modpacks><modpack dir="TestPack" version="1.2" oldVersions="1.1" ' +
    'name="Test Pack" mcVersion="1.7.10" serverPack="server.zip"/></modpacks>';
  const fixtures = [
    ['bungeecord', '<feed><entry><id>build:100</id><title>Build 100</title></entry></feed>',
      ['BungeeCord-100']],
    ['spongevanilla', '<metadata><versioning><versions><version>1.12.2-7.1.0-BETA-15</version>' +
      '</versions></versioning></metadata>', ['SpongeVanilla-1.12.2b15']],
    ['ftb_legacy', ftb, ['TestPack-1.2', 'TestPack-1.1']],
    ['ftb_thirdparty_legacy', ftb, ['TestPack-1.2', 'TestPack-1.1']]
  ];

  for (const [provider, xml, ids] of fixtures) {
    const list = promisify(require('../../profiles.d/' + provider).profile.handler);
    assert.deepEqual((await list(directory, xml)).map(item => item.id), ids);
    await assert.rejects(list(directory, '<incomplete'));
  }
});

test('Minecraft query returns player names and handles an unavailable query port', {
  timeout: 10000
}, async t => {
  const directory = await temp(t);
  const socket = dgram.createSocket('udp4');
  socket.bind(0, '127.0.0.1');
  await once(socket, 'listening');
  t.after(() => socket.close());

  let reply = true;
  socket.on('message', (request, remote) => {
    if (!reply) return;
    const handshake = request[2] === 9;
    const header = Buffer.concat([Buffer.from([request[2]]), request.subarray(3, 7)]);
    const data = handshake
      ? Buffer.from('12345\0')
      : Buffer.concat([
        Buffer.from('splitnum\0'), Buffer.from([128, 0]),
        Buffer.from('hostname\0Fixture server\0numplayers\0' + '1\0'),
        Buffer.from([0, 1]), Buffer.from('player_\0\0TestPlayer\0\0')
      ]);
    socket.send(Buffer.concat([header, data]), remote.port, remote.address);
  });

  const world = new mineos.mc('query-world', directory);
  await promisify(world.create)({ uid: process.getuid(), gid: process.getgid() });
  await promisify(world.modify_sc)('java', 'jarfile', 'server.jar');
  await promisify(world.modify_sp)('server-port', socket.address().port);

  const query = promisify(world.query);
  const status = await query();
  assert.equal(status.hostname, 'Fixture server');
  assert.deepEqual(status.player_, ['TestPlayer']);
  reply = false;
  assert.deepEqual(await query(), {});
});

test('download extracts a nested ZIP and runs its hook; corrupt refresh preserves the previous profile', async t => {
  const directory = await temp(t);
  const source = path.join(directory, 'source.zip');
  writeZip(source, { bedrock_server: 'binary', 'nested/readme.txt': 'docs' });
  const zip = await fs.readFile(source);
  let response = zip;
  const url = await listen(t, async (req, res) => {
    res.write(response.subarray(0, 2));
    await delay(10);
    res.end(response.subarray(2));
  });
  const profile = { id: 'bedrock', filename: 'bedrock.zip', url };
  const hook = require('../../profiles.d/bedrock-server').profile.postdownload;
  const seen = [];
  await downloadProfile(directory, profile, hook, data => seen.push(data));
  const extracted = path.join(directory, 'bedrock');
  assert.equal(await fs.readFile(path.join(extracted, 'nested/readme.txt'), 'utf8'), 'docs');
  assert.equal((await fs.stat(path.join(extracted, 'bedrock_server'))).mode & 0o777, 0o755);
  assert.equal(seen.at(-1).received, zip.length);
  assert.equal(seen.at(-1).percent, null);

  response = Buffer.from('corrupt archive');
  await assert.rejects(downloadProfile(directory, profile, hook, () => {}));
  assert.deepEqual(await fs.readFile(path.join(extracted, 'bedrock.zip')), zip);
  assert.deepEqual((await fs.readdir(directory)).sort(), ['bedrock', 'source.zip']);
});

test('an interrupted download is cleaned up and can be retried', async t => {
  const directory = await temp(t);
  let interrupt = true;
  const url = await listen(t, async (req, res) => {
    res.writeHead(200, { 'Content-Length': '6' });
    res.write('par');
    await delay(10);
    if (interrupt) res.destroy();
    else res.end('ity');
  });
  const profile = { id: 'retry', filename: 'server.jar', url };
  await assert.rejects(downloadProfile(directory, profile, null, () => {}));
  assert.deepEqual(await fs.readdir(directory), []);
  interrupt = false;
  await downloadProfile(directory, profile, null, () => {});
  assert.equal(await fs.readFile(path.join(directory, 'retry/server.jar'), 'utf8'), 'parity');
});

test('ZIP import flattens a wrapped world and leaves no server on invalid input', async t => {
  const directory = await temp(t);
  const archive = path.join(directory, 'world.zip');
  writeZip(archive, { 'world/level.dat': 'fixture' });
  const owner = { uid: process.getuid(), gid: process.getgid() };
  const world = new mineos.mc('world', directory);
  await promisify(world.create_from_archive)(owner, archive);
  assert.equal(await fs.readFile(path.join(world.env.cwd, 'level.dat'), 'utf8'), 'fixture');
  assert.equal((await fs.stat(path.join(world.env.cwd, 'level.dat'))).uid, owner.uid);
  const damaged = path.join(directory, 'invalid.zip');
  await fs.writeFile(damaged, 'not a ZIP');
  const invalid = new mineos.mc('invalid', directory);
  await assert.rejects(promisify(invalid.create_from_archive)(owner, damaged));
  await assert.rejects(fs.stat(invalid.env.cwd), { code: 'ENOENT' });
});

test('ZIP paths must stay relative to the extraction directory', () => {
  assert.equal(zipEntryPath('world/region/'), 'world/region');
  for (const value of ['', '..', '/absolute', 'nested/../other', 'nested/./file', 'C:/world'])
    assert.throws(() => zipEntryPath(value), /unsafe path/);
});
