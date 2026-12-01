const assert = require('node:assert/strict');
const test = require('node:test');
const { CricketPhysics: physics } = require('../physics.js');
const { CricketLevels: levels } = require('../levels.js');
const { CricketProgress: progress } = require('../progress.js');

function finishJump(state, dx, dy) {
  assert.equal(physics.launch(state, dx, dy), true);
  for (let i = 0; i < 420 && state.status === 'playing' && !physics.ready(state); i++) {
    physics.step(state);
  }
  assert.ok(state.status !== 'playing' || physics.ready(state), 'jump must resolve');
}

test('launch follows the inverse pull vector, with minimum and maximum power', () => {
  const state = physics.create(levels[0]);
  assert.equal(physics.launch(state, 2, 3), false);
  assert.deepEqual(physics.velocity(20, -10), { vx: 122, vy: -61 });
  const { vx, vy } = physics.velocity(-300, -400);
  assert.ok(vx < 0 && vy < 0);
  assert.ok(Math.abs(Math.hypot(vx, vy) - physics.settings.maxPull * physics.settings.power) < 1e-8);
  assert.equal(physics.launch(state, 20, -22), true);
  assert.equal(physics.launch(state, 20, -22), false);
  assert.equal(state.jumps, 1);
});

test('trajectory samples match the live simulation without changing the level', () => {
  const state = physics.create(levels[3]);
  const before = JSON.stringify(state);
  const dots = physics.trajectory(state, 120, -25);
  assert.ok(dots.length > 8);
  assert.equal(JSON.stringify(state), before);
  physics.launch(state, 120, -25);
  for (const dot of dots) {
    for (let frame = 0; frame < 8; frame++) physics.step(state);
    assert.deepEqual(dot, [state.player.x, state.player.y]);
  }
});

test('ground collision settles the cricket and allows another jump', () => {
  const state = physics.create(levels[0]);
  finishJump(state, 24, -25);
  assert.equal(state.player.y, levels[0].start[1]);
  assert.equal(state.player.vx, 0);
  assert.ok(physics.ready(state));
  finishJump(state, 24, -25);
  assert.equal(state.jumps, 2);
});

test('weak impacts bounce off wood; strong impacts break wood and slide crates', () => {
  const weak = physics.create(levels[3]);
  finishJump(weak, 70, -40);
  assert.ok(weak.player.x < 345 - physics.settings.radius);
  assert.ok(weak.crates.every(crate => !crate.broken));
  const strong = physics.create(levels[3]);
  finishJump(strong, 95, -35);
  assert.equal(strong.crates[0].broken, true);
  assert.ok(strong.crates[2].x > levels[3].crates[2].x);
  const reset = physics.create(levels[3]);
  assert.equal(reset.jumps, 0);
  assert.ok(reset.crates.every(crate => !crate.broken));
  assert.equal(reset.crates[2].x, levels[3].crates[2].x);
});

test('falling into a gap ends the attempt', () => {
  const state = physics.create(levels[2]);
  finishJump(state, 62, -36);
  assert.equal(state.status, 'lost');
  assert.equal(physics.launch(state, 60, -30), false);
});

const routes = [
  [[70, -55]],
  [[110, -72]],
  [[24, -72], [119, -72]],
  [[120, -25], [24, -72], [74, -72]],
  [[104, -72], [119, -60]]
];

levels.forEach((level, index) => {
  test(level.name + ' has a playable route to the flower', () => {
    const state = physics.create(level);
    for (const vector of routes[index]) finishJump(state, ...vector);
    assert.equal(state.status, 'won');
    assert.equal(state.jumps, routes[index].length);
  });
});

test('stars use level thresholds, preserve best results and unlock the next level', () => {
  const level = levels[1];
  assert.equal(physics.rating(level, level.stars[0]), 3);
  assert.equal(physics.rating(level, level.stars[1]), 2);
  assert.equal(physics.rating(level, level.stars[1] + 1), 1);
  let value = 'invalid JSON';
  const storage = { getItem: () => value, setItem: (_, next) => { value = next; } };
  const save = progress.load(storage);
  assert.ok(progress.unlocked(save, 0));
  assert.equal(progress.unlocked(save, 1), false);
  progress.record(save, 0, 3);
  progress.record(save, 0, 1);
  save.sound = true;
  progress.save(storage, save);
  const reloaded = progress.load(storage);
  assert.deepEqual(reloaded, { best: [3], sound: true });
  assert.ok(progress.unlocked(reloaded, 1));
  assert.equal(progress.unlocked(reloaded, 2), false);
});
