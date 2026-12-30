const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const { test } = require('node:test');
const { authenticate_shadow: authenticate } = require('../../auth');

const username = 'fixture-player';
const password = 'mineos-fixture';
const passwordHash = require('sha512crypt-node').sha512crypt(password, 'fixturesalt');
const passwdEntry = (name, hash) => `${name}:${hash}:1200:1200::/home/player:/bin/sh\n`;
const login = (name, secret) => new Promise(resolve => authenticate(name, secret, resolve));

function mockShadow(t, error, contents) {
  t.mock.method(fs, 'readFile', (path, encoding, callback) => {
    assert.equal(path, '/etc/shadow');
    assert.equal(encoding, 'utf8');
    process.nextTick(callback, error, contents);
  });
}

test('system passwd lookup authenticates the exact account using its stored hash', async t => {
  mockShadow(t, Object.assign(new Error('Permission denied'), { code: 'EACCES' }));
  let output = passwdEntry(username, passwordHash);
  const lookup = t.mock.method(childProcess, 'execFile', (file, args, options, callback) => {
    assert.equal(file, '/usr/bin/getent');
    assert.deepEqual(args, ['passwd', requestedName]);
    process.nextTick(callback, null, output);
  });
  let requestedName = username;
  assert.equal(await login(username, password), username);
  assert.equal(await login(username, 'incorrect'), false);

  const legacyPassword = 'legacy';
  output = passwdEntry(username, require('apache-crypt')(legacyPassword, 'ab'));
  assert.equal(await login(username, legacyPassword), username);
  assert.equal(await login(username, 'incorrect'), false);

  output = passwdEntry(username, passwordHash);
  requestedName = '1200';
  assert.equal(await login(requestedName, password), false);
  assert.equal(await login('-s', password), false);
  assert.equal(lookup.mock.callCount(), 5);
});

test('system passwd rejects locked accounts, malformed records, and lookup errors', async t => {
  mockShadow(t, null, 'another-user:*:20000:0:99999:7:::\n');
  let error;
  let output;
  t.mock.method(childProcess, 'execFile', (file, args, options, callback) => {
    process.nextTick(callback, error, output);
  });
  for (const field of ['x', '*', '!', '', '!' + passwordHash, '$6$malformed']) {
    output = passwdEntry(username, field);
    assert.equal(await login(username, password), false);
  }
  output = `${username}:${passwordHash}\n`;
  assert.equal(await login(username, password), false);
  output = passwdEntry(username, passwordHash);
  error = new Error('Account lookup failed');
  assert.equal(await login(username, password), false);
});

test('a readable shadow record handles rootless login and takes precedence over passwd', async t => {
  let stored = passwordHash;
  t.mock.method(fs, 'readFile', (path, encoding, callback) => {
    assert.equal(path, '/etc/shadow');
    process.nextTick(callback, null, `${username}:${stored}:20000:0:99999:7:::\n`);
  });
  const lookup = t.mock.method(childProcess, 'execFile', () => {
    assert.fail('passwd lookup should not run when a shadow record exists');
  });
  assert.equal(await login(username, password), username);
  assert.equal(await login(username, 'incorrect'), false);
  stored = '!' + passwordHash;
  assert.equal(await login(username, password), false);
  assert.equal(lookup.mock.callCount(), 0);
});
