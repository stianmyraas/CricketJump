const test = require('node:test');
const assert = require('node:assert/strict');
const { NinjaOrigin: origin } = require('../origin.js');
const { NinjaExpedition: levels } = require('../expedition.js');
const { CricketPhysics: physics } = require('../physics.js');
const { CricketProgress: progress } = require('../progress.js');

test('walking across the meadow drops a regular cricket safely into the dojo', () => {
  const state = physics.create(origin.level);
  origin.configure(state, 'surface');
  assert.equal(state.player.suited, false);
  assert.equal(state.closedExits.size, 2);

  let fallingTicks = 0;
  for (let tick = 0; tick < 1300 && !origin.landed(state); tick++) {
    physics.step(state, 1);
    if (!state.grounded) fallingTicks++;
  }
  assert.ok(fallingTicks * physics.settings.dt > 3.5);
  assert.ok(origin.floor - origin.surface > 2400);
  assert.ok(state.grounded);
  assert.equal(state.player.y, origin.landing[1]);
  assert.equal(state.status, 'playing');

  origin.configure(state, 'dojo');
  for (let tick = 0; tick < 220 && state.player.x < origin.outfit.x - 25; tick++) physics.step(state, 1);
  for (let tick = 0; tick < 40; tick++) physics.step(state);
  assert.equal(physics.nearbyExit(state), origin.outfit);
  physics.step(state, 1);
  assert.equal(physics.nearbyExit(state), undefined);
  assert.equal(physics.nearbyExit(state, true), origin.outfit);
  assert.ok(state.closedExits.has(origin.departure));
});

test('suiting up opens the departure arch after a safe training jump', () => {
  const state = physics.create(origin.level, [origin.outfit.x, origin.outfit.y]);
  origin.configure(state, 'suited');
  assert.equal(state.player.suited, true);
  assert.ok(state.closedExits.has(origin.outfit));
  assert.ok(physics.launch(state, -80, -64));
  for (let tick = 0; tick < 300 && !physics.ready(state); tick++) physics.step(state);
  assert.equal(state.status, 'playing');
  assert.equal(physics.nearbyExit(state), origin.departure);
});

test('adventure and direct expedition saves reload independently', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  const campaign = progress.load(storage, levels);
  campaign.chamber = 'roots';
  progress.save(storage, campaign);

  const key = 'ninja-cricket-adventure-v1';
  const adventure = progress.load(storage, levels, key);
  assert.equal(adventure.origin, 'surface');
  adventure.origin = 'suited';
  progress.save(storage, adventure, key);

  assert.equal(progress.load(storage, levels, key).origin, 'suited');
  assert.equal(progress.load(storage, levels, key).chamber, 'hush');
  assert.equal(progress.load(storage, levels).chamber, 'roots');
});
