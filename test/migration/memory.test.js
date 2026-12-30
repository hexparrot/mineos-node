const assert = require('node:assert/strict');
const fs = require('node:fs');
const fileSystem = require('fs-extra');
const path = require('node:path');
const { test } = require('node:test');
const mineos = require('../../mineos');

test('server memory falls back to the Java child of Screen when its environment is unavailable', async t => {
  const instance = new mineos.mc('memory-fixture', '/tmp');
  const readMemory = () => new Promise(resolve => instance.property('memory', (err, data) => resolve({ err, data })));
  const javaStatus = 'Name:\tjava\nPPid:\t81\nVmRSS:\t718228 kB\n';
  const processes = t.mock.method(mineos, 'server_pids_up', () => ({ 'memory-fixture': { screen: 81 } }));
  const list = t.mock.method(fileSystem, 'readdirSync', () => ['self', '80', '81', '82', '83']);
  t.mock.method(fileSystem, 'readFileSync', file => {
    switch (path.basename(path.dirname(file))) {
      case '80': return 'Name:\tjava\nPPid:\t100\n';
      case '82': return 'Name:\tbash\nPPid:\t81\n';
      case '83': return javaStatus;
      default: throw Object.assign(new Error('Process exited'), { code: 'ENOENT' });
    }
  });
  const read = t.mock.method(fs, 'readFile', (file, callback) => {
    assert.ok(file.endsWith('/83/status'), file);
    process.nextTick(callback, null, Buffer.from(javaStatus));
  });

  assert.equal((await readMemory()).data.VmRSS, '718228 kB');
  processes.mock.mockImplementation(() => ({ 'memory-fixture': { screen: 99 } }));
  assert.deepEqual(await readMemory(), { err: true, data: null });
  processes.mock.mockImplementation(() => ({ 'memory-fixture': { screen: 81, java: 83 } }));
  assert.equal((await readMemory()).data.VmRSS, '718228 kB');
  assert.equal(list.mock.callCount(), 2);
  assert.equal(read.mock.callCount(), 2);
});
