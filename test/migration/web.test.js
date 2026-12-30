const assert = require('node:assert/strict');
const { execFileSync, spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const http = require('node:http');
const https = require('node:https');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { test } = require('node:test');
const { io } = require('socket.io-client');
const appPackage = require('../../package.json');

const repo = path.resolve(__dirname, '../..');
const username = os.userInfo().username;

function request(url, { cookie, body, headers = {} } = {}) {
  const transport = url.startsWith('https:') ? https : http;
  return new Promise((resolve, reject) => {
    const req = transport.request(url, {
      method: body ? 'POST' : 'GET',
      rejectUnauthorized: false,
      headers: {
        ...headers,
        ...(cookie && { Cookie: cookie }),
        ...(body && { 'Content-Type': 'application/x-www-form-urlencoded' })
      }
    }, res => {
      const buffers = [];
      res.on('data', chunk => buffers.push(chunk));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: Buffer.concat(buffers)
      }));
      res.on('error', reject);
    });
    req.setTimeout(5000, () => req.destroy(new Error('HTTP request timed out')));
    req.on('error', reject);
    req.end(body);
  });
}

function event(target, name, predicate = () => true) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      target.off(name, listener);
      reject(new Error('Timed out waiting for ' + name));
    }, 8000);
    function listener(value) {
      if (!predicate(value)) return;
      clearTimeout(timer);
      target.off(name, listener);
      resolve(value);
    }
    target.on(name, listener);
  });
}

async function start(t, secure, upstream = '', liveConsole = false) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'mineos-web-test-'));
  const world = path.join(directory, 'data/servers/example');
  await fs.mkdir(path.join(world, 'logs'), { recursive: true });
  await fs.mkdir(path.join(directory, 'data/backup/example'), { recursive: true });
  await fs.mkdir(path.join(directory, 'data/archive/example'), { recursive: true });
  await fs.writeFile(path.join(world, 'server.properties'), 'motd=fixture\n');
  await fs.writeFile(path.join(world, 'logs/latest.log'), 'ready\n');

  const config = [
    'socket_host = 127.0.0.1', 'socket_port = 0', 'use_https = ' + secure,
    'base_directory = ' + path.join(directory, 'data'), 'optional_columns = ',
    'webui_locale = en_US'
  ];
  if (secure) {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes',
      '-subj', '/CN=localhost', '-days', '1', '-keyout', 'key.pem', '-out', 'cert.pem'],
    { cwd: directory, stdio: 'ignore' });
    config.push('ssl_private_key = key.pem', 'ssl_certificate = cert.pem');
  }
  await fs.writeFile(path.join(directory, 'test.conf'), config.join('\n'));
  const screenDirectory = path.join(directory, 'screen');
  await fs.mkdir(screenDirectory, { mode: 0o700 });
  const screenEnv = { ...process.env, SCREENDIR: screenDirectory };
  const child = spawn(process.execPath, ['--require', path.join(__dirname, 'web-fixtures.cjs'),
    path.join(repo, 'webui.js'), '--config_file', 'test.conf'], {
    cwd: directory, env: { ...screenEnv, MINEOS_TEST_UPSTREAM: upstream }
  });
  let output = '';
  const exited = once(child, 'exit');
  t.after(async () => {
    child.kill('SIGINT');
    await exited;
    if (liveConsole)
      spawnSync('screen', ['-S', 'mc-example', '-X', 'quit'], { env: screenEnv });
    await fs.rm(directory, { recursive: true, force: true });
    if (child.exitCode && child.exitCode !== 0)
      t.diagnostic(output);
  });
  if (liveConsole) {
    execFileSync('screen', ['-dmS', 'mc-example', 'sh', '-c',
      'while IFS= read -r line; do printf "%s\n" "$line" >> logs/latest.log; done'
    ], { cwd: world, env: screenEnv });
  }
  child.stdout.on('data', data => { output += data; });
  child.stderr.on('data', data => { output += data; });
  for (let retry = 0; retry < 100; retry++) {
    const match = output.match(/listening on (HTTPS?):\/\/127\.0\.0\.1:(\d+)/);
    if (match) return { url: match[1].toLowerCase() + '://127.0.0.1:' + match[2], directory, world };
    if (child.exitCode !== null) break;
    await delay(50);
  }
  throw new Error('Web UI startup failed\n' + output);
}

function client(t, url, transport, cookie) {
  const socket = io(url, {
    autoConnect: false, forceNew: true, reconnection: false, timeout: 5000,
    transports: [transport], rejectUnauthorized: false,
    extraHeaders: cookie ? { Cookie: cookie } : {}
  });
  t.after(() => socket.close());
  return socket;
}

async function signIn(url, cookie, password = 'mineos-fixture') {
  return request(url + '/auth', {
    cookie, body: new URLSearchParams({ username, password }).toString()
  });
}

for (const secure of [false, true]) {
  test((secure ? 'HTTPS' : 'HTTP') + ' routes, session rotation, socket authorization and logout', async t => {
    const { url, world } = await start(t, secure);
    const guest = await request(url + '/admin/index.html');
    assert.equal(guest.headers.location, '/admin/login.html');
    const guestCookie = guest.headers['set-cookie'][0].split(';')[0];
    assert.equal((await request(url + '/login')).status, 200);
    assert.equal((await request(url + '/socket.io/socket.io.js')).status, 200);
    assert.equal((await request(url + '/admin/login.html', {
      headers: { 'Accept-Encoding': 'gzip' }
    })).headers['content-encoding'], 'gzip');
    assert.equal((await signIn(url, guestCookie, 'wrong')).headers.location, '/admin/login.html');

    for (const namespace of ['', '/example']) {
      const socket = client(t, url + namespace, 'websocket', guestCookie);
      const rejected = event(socket, 'connect_error');
      socket.connect();
      assert.equal((await rejected).message, 'Unauthorized');
    }

    const login = await signIn(url, guestCookie);
    assert.equal(login.headers.location, '/admin/index.html');
    const cookie = login.headers['set-cookie'][0].split(';')[0];
    assert.notEqual(cookie, guestCookie);
    assert.equal((await request(url + '/admin/index.html', { cookie })).status, 200);
    assert.equal((await request(url + '/api/example/unknown', { cookie })).status, 200);

    const root = client(t, url, 'polling', cookie);
    const identity = event(root, 'whoami');
    const tracked = event(root, 'track_server');
    root.connect();
    assert.equal(await identity, username);
    assert.equal(await tracked, 'example');
    root.disconnect();
    const reconnected = event(root, 'whoami');
    root.connect();
    assert.equal(await reconnected, username);

    const named = client(t, url + '/example', 'websocket', cookie);
    const heartbeat = event(named, 'heartbeat');
    named.connect();
    await heartbeat;
    const properties = event(named, 'server_fin', data => data.property === 'up');
    named.emit('property', { property: 'up' });
    assert.equal((await properties).payload, false);
    const receipt = event(named, 'server_ack', data => data.command === 'modify_sp');
    const finished = event(named, 'server_fin', data => data.command === 'modify_sp');
    named.emit('command', { command: 'modify_sp', property: 'motd', new_value: 'Updated fixture' });
    const { uuid: commandId } = await receipt;
    assert.match(commandId, /^[0-9a-f]{8}-[0-9a-f]{4}-1[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    const result = await finished;
    assert.equal(result.uuid, commandId);
    assert.equal(result.success, true);

    const log = event(named, 'tail_data', data => data.payload.includes('migration fixture'));
    await fs.appendFile(path.join(world, 'logs/latest.log'), 'migration fixture\n');
    await log;

    const disconnected = [event(root, 'disconnect'), event(named, 'disconnect')];
    assert.equal((await request(url + '/logout', { cookie })).headers.location, '/admin/login.html');
    await Promise.all(disconnected);
    assert.equal((await request(url + '/admin/index.html', { cookie })).status, 302);
    const rejected = event(named, 'connect_error');
    named.connect();
    assert.equal((await rejected).message, 'Unauthorized');
  });
}

test('file watchers publish archive additions, removals, and server settings changes', async t => {
  const { url, directory, world } = await start(t, false);
  const login = await signIn(url);
  const cookie = login.headers['set-cookie'][0].split(';')[0];
  const root = client(t, url, 'websocket', cookie);
  const initialArchives = event(root, 'archive_list');
  root.connect();
  assert.deepEqual(await initialArchives, []);

  const filename = 'fixture.tar.gz';
  const archive = path.join(directory, 'data/import', filename);
  const staged = path.join(directory, filename);
  await fs.writeFile(staged, 'fixture');
  const added = event(root, 'archive_list', archives => archives.some(item => item.filename === filename));
  await fs.rename(staged, archive);
  assert.equal((await added).find(item => item.filename === filename).size, 7);
  const removed = event(root, 'archive_list', archives => !archives.some(item => item.filename === filename));
  await fs.unlink(archive);
  assert.deepEqual(await removed, []);

  const named = client(t, url + '/example', 'websocket', cookie);
  const heartbeat = event(named, 'heartbeat');
  named.connect();
  await heartbeat;
  const changed = event(named, 'server.properties', properties => properties.motd === 'Watcher fixture');
  await fs.writeFile(path.join(world, 'server.properties'), 'motd=Watcher fixture\n');
  await changed;
});

async function profileUpstream(t) {
  let hits = 0;
  const upstream = http.createServer((req, res) => {
    if (req.url === '/catalog') {
      res.end(JSON.stringify([
        { id: 'fixture', filename: 'server.jar', url: '/download' },
        { id: 'broken', filename: 'server.jar', url: '/unavailable' }
      ]));
    } else if (req.url === '/download') {
      hits++;
      res.writeHead(200, { 'Content-Length': '7' });
      res.write('runs');
      setTimeout(() => res.end('ync'), 300);
    } else {
      res.writeHead(503).end('unavailable');
    }
  });
  upstream.listen(0, '127.0.0.1');
  await once(upstream, 'listening');
  t.after(() => upstream.close());
  return { url: 'http://127.0.0.1:' + upstream.address().port, hits: () => hits };
}

test('Web UI download uses the catalog entry and publishes completed files only', async t => {
  const upstream = await profileUpstream(t);
  const { url, directory } = await start(t, false, upstream.url);
  const login = await signIn(url);
  const socket = client(t, url, 'websocket', login.headers['set-cookie'][0].split(';')[0]);
  const profiles = event(socket, 'profile_list', data => data.length === 2);
  socket.connect();
  const [profile, broken] = await profiles;
  const progress = event(socket, 'file_progress', data => data.id === profile.id && data.progress.percent < 100);
  const complete = event(socket, 'profile_list', data => data.find(entry => entry.id === profile.id)?.downloaded);
  const command = { command: 'download', profile: { ...profile, filename: 'different.jar', url: 'http://127.0.0.1:1/' } };
  socket.emit('command', command);
  socket.emit('command', command);
  assert.equal((await progress).progress.percent, 57);
  await assert.rejects(fs.stat(path.join(directory, 'data/profiles/fixture/server.jar')), { code: 'ENOENT' });
  await complete;
  assert.equal(upstream.hits(), 1);
  assert.equal(await fs.readFile(path.join(directory, 'data/profiles/fixture/server.jar'), 'utf8'), 'runsync');

  const failed = event(socket, 'file_progress', data => data.id === broken.id && data.progress === null);
  socket.emit('command', { command: 'download', profile: broken });
  await failed;
  assert.deepEqual(await fs.readdir(path.join(directory, 'data/profiles')), ['fixture']);
});

test('Chromium signs in, sends a console command, downloads a profile, and signs out', {
  skip: !process.env.MINEOS_PLAYWRIGHT && 'Set MINEOS_PLAYWRIGHT to the Playwright module path'
}, async t => {
  const { chromium } = require(process.env.MINEOS_PLAYWRIGHT);
  const upstream = await profileUpstream(t);
  const { url, directory } = await start(t, true, upstream.url, true);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ ignoreHTTPSErrors: true });
  await page.goto(url);
  await page.locator('input[name=username]').fill(username);
  await page.locator('input[name=password]').fill('mineos-fixture');
  await page.getByRole('button', { name: 'Login' }).click();
  await page.waitForURL('**/admin/index.html');
  const browserMoment = await page.evaluate(() => ({
    version: window.moment.version,
    duration: window.moment.duration(2, 'hours').format('h [hours]')
  }));
  assert.equal(browserMoment.version, require('moment/package.json').version);
  assert.equal(browserMoment.duration, '2 hours');
  const versionText = 'MineOS v' + appPackage.version;
  await page.locator('#footer .app-version').getByText(versionText, { exact: true }).waitFor();
  assert.equal(await page.locator('#footer').getByRole('link', { name: appPackage.maintainers[0].name }).getAttribute('href'), appPackage.homepage);
  const account = page.locator('#header .profile > a');
  await account.click();
  await page.locator('#header .profile .app-version').getByText(versionText, { exact: true }).waitFor();
  await account.click();
  const server = page.locator('a[ng-click*="server_status"]').getByText('example', { exact: true });
  await server.click({ timeout: 10000 });
  await page.locator('a[ng-click="change_page(logfile)"]').getByText('logs/latest.log', { exact: true }).click();
  const consoleInput = page.locator('input[ng-enter="console_input()"]').filter({ visible: true }).first();
  await consoleInput.fill('say migration fixture');
  await consoleInput.press('Enter');
  await page.getByText('say migration fixture', { exact: true }).filter({ visible: true }).first().waitFor();
  await page.locator(`a[ng-click="change_page('profiles')"]`).click();
  await page.locator('select[ng-model="serverprofiles.group"]').selectOption({ label: 'test' });
  const profileRow = page.getByRole('row').filter({ has: page.getByText('fixture', { exact: true }) });
  await profileRow.locator('button[translate="DOWNLOAD"]').click();
  await profileRow.locator('.icone-ok').waitFor();
  assert.equal(await fs.readFile(path.join(directory, 'data/profiles/fixture/server.jar'), 'utf8'), 'runsync');
  await page.locator(`a[ng-click="change_page('dashboard')"]`).click();
  await server.waitFor({ state: 'visible' });
  await page.goto(url + '/logout');
  await page.waitForURL('**/admin/login.html');
  await page.goto(url + '/admin/index.html');
  await page.waitForURL('**/admin/login.html');
});
