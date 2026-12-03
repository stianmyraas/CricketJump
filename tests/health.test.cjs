const test = require('node:test');
const assert = require('node:assert/strict');
const { CricketPhysics: physics } = require('../physics.js');
const { NinjaCombat: combat } = require('../combat.js');
const { CricketProgress: progress } = require('../progress.js');
const { CricketLevels } = require('../levels.js');

const floor = (x, w) => ({ x, y: 300, w, h: 240 });
const level = {
  width: 900, height: 540, camp: [120, 281], checkpoints: [[120, 281]], food: [[220, 281]],
  exits: [], terrain: [floor(0, 270), floor(430, 470)],
  hazards: [{ kind: 'spikes', x: 263, y: 390, w: 174, h: 20 }],
  creatures: [{ kind: 'centipede', x: 630, y: 281, min: 580, max: 725, direction: 1, speed: 75, halfWidth: 34 }]
};

function tick(state, seconds, walk = 0) {
  for (let i = 0; i < seconds / physics.settings.dt; i++) physics.step(state, walk);
}

test('a hazard costs one health and gives an exhausted player a jump out', () => {
  const state = physics.create(level, [350, 370], 0);
  physics.enableHealth(state);
  tick(state, 0.25);
  assert.equal(state.health, 4);
  assert.ok(state.grounded);
  assert.ok(state.stamina >= physics.settings.maxJumpCost);
  tick(state, 0.45);
  assert.equal(state.health, 4);
  assert.ok(physics.launch(state, 38, -78));
  tick(state, 1.5);
  assert.ok(state.player.x > 430 && state.grounded);
  assert.equal(state.health, 4);
});

test('lingering in a hazard eventually uses all health', () => {
  const state = physics.create(level, [350, 370]);
  physics.enableHealth(state, 2);
  tick(state, 2);
  assert.equal(state.health, 0);
  assert.equal(state.status, 'lost');
  assert.equal(state.hazard, 'spikes');
});

test('a void fall costs health and returns to the last safe foothold', () => {
  const state = physics.create(level);
  physics.enableHealth(state);
  tick(state, 0.4, 1);
  const safe = state.safeFooting;
  state.player.x = 350;
  state.player.y = 680;
  tick(state, physics.settings.dt);
  assert.equal(state.health, 4);
  assert.deepEqual([state.player.x, state.player.y], safe);
  assert.equal(state.fallRecovery, 1);
});

test('predator contact knocks the cricket away and grants a grace period', () => {
  const state = physics.create(level, [605, 281]);
  physics.enableHealth(state);
  state.combat = combat.create(level);
  combat.step(state, physics.settings.dt);
  assert.equal(state.health, 4);
  assert.ok(state.player.vx < 0 && state.player.vy < 0);
  assert.equal(state.status, 'playing');
  combat.step(state, physics.settings.dt);
  assert.equal(state.health, 4);
});

test('food restores stamina and sitting by a lantern heals gradually', () => {
  const state = physics.create(level, [220, 281], 0);
  physics.enableHealth(state, 2);
  tick(state, 0.1);
  assert.equal(state.stamina, physics.settings.foodValue);
  tick(state, 4);
  assert.equal(state.health, 2);
  state.player.x = 120;
  tick(state, 1);
  assert.equal(state.health, 2);
  tick(state, 1.5);
  assert.equal(state.health, 3);
  tick(state, 6);
  assert.equal(state.health, physics.settings.maxHealth);
});

test('saved health reloads and depleted health starts a fresh attempt', () => {
  let payload;
  const storage = { getItem: () => payload, setItem: (_, value) => { payload = value; } };
  const saved = progress.load(undefined, CricketLevels);
  saved.health = 3;
  progress.save(storage, saved);
  const state = physics.create(level);
  physics.enableHealth(state, progress.load(storage, CricketLevels).health);
  assert.equal(state.health, 3);
  physics.enableHealth(state, 0);
  assert.equal(state.health, physics.settings.maxHealth);
});
