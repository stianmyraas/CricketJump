const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { createServer } = require('../server.cjs');
const { NinjaLeaderboard: scores } = require('../leaderboard.js');

test('the active timer survives save and freezes on the first completion', () => {
  const run = scores.start(randomUUID());
  scores.tick(run, 1600);
  const restored = scores.restore(JSON.parse(JSON.stringify(run)));
  scores.tick(restored, 450);
  scores.finish(restored);
  scores.tick(restored, 1000);
  scores.finish(restored);
  assert.equal(restored.finishedMs, 2050);
  assert.equal(scores.format(602050), '10:02.050');
  assert.equal(scores.restore({ ...restored, finishedMs: 99999 }), undefined);
});

test('the API ranks shared scores, retries safely, and persists across restarts', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'ninja-leaderboard-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const settings = { database: join(directory, 'scores.sqlite'), allowedOrigin: 'https://game.example' };
  let server;
  const close = () => new Promise(resolve => server.close(resolve));
  async function listen() {
    server = createServer(settings);
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    return 'http://127.0.0.1:' + server.address().port;
  }

  let base = await listen();
  t.after(() => server.listening ? close() : undefined);
  const submit = data => fetch(base + '/api/leaderboard', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: settings.allowedOrigin },
    body: JSON.stringify(data)
  });
  const slower = { version: scores.version, id: randomUUID(), name: 'Cave Cricket', timeMs: 1200000 };
  const faster = { ...slower, id: randomUUID(), name: 'Écho-2', timeMs: 900000 };
  const created = await submit(slower);
  assert.equal(created.status, 201);
  assert.equal(created.headers.get('Access-Control-Allow-Origin'), settings.allowedOrigin);
  assert.equal((await submit(faster)).status, 201);
  assert.equal((await submit(faster)).status, 200);
  assert.equal((await submit({ ...faster, timeMs: 899999 })).status, 409);
  assert.equal((await submit({ ...faster, name: '<unsafe>' })).status, 400);
  assert.equal((await submit({ ...faster, timeMs: -1 })).status, 400);
  assert.equal((await submit({ ...faster, name: 'a'.repeat(3000) })).status, 413);
  assert.equal((await fetch(base + '/scores.sqlite')).status, 404);
  assert.match(await (await fetch(base)).text(), /Ordinary Cricket/);
  assert.match(await (await fetch(base + '/cartography.js')).text(), /NinjaCartography/);

  await close();
  base = await listen();
  const { entries } = await (await fetch(base + '/api/leaderboard')).json();
  assert.deepEqual(entries, [
    { name: faster.name, timeMs: faster.timeMs },
    { name: slower.name, timeMs: slower.timeMs }
  ]);
});
