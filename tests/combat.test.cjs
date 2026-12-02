const assert = require('node:assert/strict');
const test = require('node:test');
const { NinjaPatrol: level } = require('../levels.js');
const { CricketPhysics: physics } = require('../physics.js');
const { NinjaCombat: combat } = require('../combat.js');

function start() {
  const state = physics.create(level);
  state.combat = combat.create(level);
  return state;
}

function tick(state, walk = 0) {
  physics.step(state, walk);
  combat.step(state, physics.settings.dt);
}

function until(state, condition, walk = 0) {
  for (let i = 0; i < 480 && state.status === 'playing' && !condition(); i++) tick(state, walk);
  assert.ok(condition());
}

function jump(state, dx, dy) {
  assert.ok(physics.launch(state, dx, dy));
  until(state, () => physics.ready(state));
}

test('centipede patrol reverses at its boundary independently of player input', () => {
  const state = start();
  const [predator] = state.combat.creatures;
  until(state, () => predator.direction === 1);
  assert.equal(predator.x, predator.min);
  assert.equal(state.status, 'playing');
});

test('an early swing misses, costs stamina, and cannot be repeated during cooldown', () => {
  const state = start();
  assert.ok(combat.strike(state));
  assert.equal(state.stamina, 100 - combat.settings.cost);
  assert.equal(state.combat.result, 'missed');
  assert.equal(combat.strike(state), false);
  state.combat.cooldown = 0;
  state.stamina = 0;
  assert.equal(combat.strike(state), false);
});

test('a timed strike staggers the predator long enough to escape, then it resumes patrol', () => {
  const state = start();
  until(state, () => combat.targets(state).length > 0, 1);
  assert.ok(combat.strike(state));
  const [predator] = state.combat.creatures;
  assert.equal(state.combat.result, 'staggered');
  const before = predator.x;
  tick(state);
  assert.ok(Math.abs(predator.x - before) < predator.speed * physics.settings.dt);
  until(state, () => physics.ready(state));
  jump(state, 120, -90);
  jump(state, 64, -61);
  assert.equal(physics.nearbyExit(state)?.to, 'finish');
  assert.equal(predator.stagger, 0);
  assert.equal(state.combat.creatures.length, 1);
});

test('walking into the patrol fails, but the overhead shelves provide a route without combat', () => {
  const caught = start();
  until(caught, () => caught.status === 'lost', 1);
  assert.equal(caught.hazard, 'centipede');

  const bypass = start();
  for (const vector of [[54, -86], [60, -70], [45, -48]]) jump(bypass, ...vector);
  assert.equal(physics.nearbyExit(bypass)?.to, 'finish');
  assert.equal(bypass.combat.result, '');
});
