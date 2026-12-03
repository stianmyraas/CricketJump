const test = require('node:test');
const assert = require('node:assert/strict');
const { NinjaExpedition: levels } = require('../expedition.js');
const { NinjaCombat: combat } = require('../combat.js');
const { CricketPhysics: physics } = require('../physics.js');
const { CricketProgress: progress } = require('../progress.js');
const { expeditionClimb } = require('./routes.cjs');

test('campaign arches are widely spaced, reciprocal, and offer multiple ways to daylight', () => {
  let predators = 0;
  for (const [id, level] of Object.entries(levels)) {
    assert.ok(level.width > 22000, id);
    predators += level.creatures.length;
    for (const [index, exit] of level.exits.entries()) {
      for (const other of level.exits.slice(index + 1)) {
        const distance = Math.abs(exit.x - other.x);
        assert.ok(Math.min(distance, level.width - distance) >= 4500, id);
      }
      if (exit.to === 'surface') continue;
      const saved = progress.load(undefined, levels);
      saved.chamber = id;
      const arrival = progress.travel(saved, levels, exit, 40, physics);
      assert.equal(arrival.level, levels[exit.to]);
      assert.equal(physics.nearbyExit(arrival)?.to, id);
      assert.deepEqual(saved.checkpoint, [arrival.player.x, arrival.player.y]);
    }
  }
  assert.ok(predators >= 150);
  for (const route of [
    ['well', 'gate', 'surface'],
    ['roots', 'crystal', 'gate', 'surface'],
    ['flood', 'web', 'crossing', 'gate', 'surface']
  ]) {
    const saved = progress.load(undefined, levels);
    let distance = 0;
    let x = levels.hush.camp[0];
    for (const destination of route) {
      const level = levels[saved.chamber];
      const exit = level.exits.find(arch => arch.to === destination);
      assert.ok(exit);
      const forward = Math.abs(exit.x - x);
      distance += Math.min(forward, level.width - forward);
      const arrival = progress.travel(saved, levels, exit, 100, physics);
      x = arrival?.player.x;
    }
    assert.ok(saved.finished);
    assert.ok(distance > 38000, 'even the route with the fewest chambers spans many screens');
  }
});

test('each campaign gap has a safe launch in both directions', () => {
  for (const level of Object.values(levels)) {
    const banks = level.terrain.filter(box => box.h === 142);
    for (let index = 0; index < banks.length; index += 2) {
      const [left, right] = banks.slice(index, index + 2);
      for (const direction of [1, -1]) {
        const [start, finish] = direction === 1 ? [left, right] : [right, left];
        const takeoff = direction === 1 ? start.x + start.w - 45 : start.x + 29;
        const farEdge = finish.x + finish.w + (direction === 1 && index + 2 < banks.length ? 120 : -9);
        const reachesBank = [-64, -73, -82, -94, -108].some(dy =>
          [30, 38, 46, 55, 64, 76, 90, 102, 116, 130].some(dx => {
            const state = physics.create(level, [takeoff, start.y - 19]);
            physics.launch(state, dx * direction, dy);
            for (let frame = 0; frame < 260 && state.status === 'playing'; frame++) {
              physics.step(state);
              const { x, y } = state.player;
              if (physics.ready(state) && x > finish.x + 9 && x < farEdge && Math.abs(y - finish.y + 19) < 1) {
                return true;
              }
            }
            return false;
          }));
        assert.ok(reachesBank, level.name + ' at ' + start.x + ' heading ' + direction);
      }
    }
  }
});

test('walking past a lantern sets a checkpoint that survives reload', () => {
  const level = levels.hush;
  const [x, y] = level.checkpoints[1];
  const state = physics.create(level, [x - 60, y], 60);
  for (let tick = 0; tick < 70; tick++) physics.step(state, 1);
  assert.equal(state.checkpoint, level.checkpoints[1]);
  const saved = progress.load(undefined, levels);
  saved.checkpoint = state.checkpoint;
  let payload;
  const storage = { getItem: () => payload, setItem: (_, value) => { payload = value; } };
  progress.save(storage, saved);
  assert.equal(progress.load(storage, levels).checkpoint, state.checkpoint);
});

test('the first hunting spider and ravine can be crossed via the upper shelf', () => {
  const state = physics.create(levels.hush, [855, 633]);
  state.combat = combat.create(state.level);
  for (const [dx, dy] of [[30, -78], [62, -79]]) {
    assert.ok(physics.launch(state, dx, dy));
    for (let tick = 0; tick < 240 && !physics.ready(state) && state.status === 'playing'; tick++) {
      physics.step(state);
      combat.step(state, physics.settings.dt);
    }
    assert.equal(state.status, 'playing');
    assert.ok(physics.ready(state));
  }
  assert.ok(state.player.x > 1560);
});

test('all raised arches can be reached from below and descended from on return', () => {
  for (const level of Object.values(levels)) {
    for (const climb of level.climbs) {
      const arch = level.exits.find(exit => exit.to === climb.to);
      const state = physics.create(level, [climb.x, climb.y - 19]);
      for (const [dx, dy] of expeditionClimb) {
        const before = state.player.y;
        assert.ok(physics.launch(state, dx, dy));
        for (let tick = 0; tick < 260 && !physics.ready(state) && state.status === 'playing'; tick++) {
          physics.step(state);
        }
        assert.equal(state.status, 'playing');
        assert.ok(state.player.y < before - 85, level.name + ' toward ' + climb.to);
      }
      assert.equal(physics.nearbyExit(state), arch);
      assert.equal(state.checkpoint, level.checkpoints.find(point => point === arch.arrival));

      const returning = physics.create(level, arch.arrival);
      for (let tick = 0; tick < 124; tick++) physics.step(returning, 1);
      for (let tick = 0; tick < 200; tick++) physics.step(returning);
      assert.equal(returning.status, 'playing');
      assert.ok(returning.grounded && Math.abs(returning.player.y - (climb.y - 19)) < 1, level.name);
    }
  }
});

test('a saved lantern is moved to its current elevation when a cavern changes', () => {
  const level = levels.flood;
  const checkpoint = level.checkpoints[0];
  const saved = { chamber: 'flood', checkpoint: [checkpoint[0], checkpoint[1] - 300] };
  assert.equal(progress.load({ getItem: () => JSON.stringify(saved) }, levels).checkpoint, checkpoint);

  const [climb] = levels.gate.climbs;
  saved.chamber = 'gate';
  saved.checkpoint = [climb.formerLanternX, climb.y - 300];
  assert.deepEqual(progress.load({ getItem: () => JSON.stringify(saved) }, levels).checkpoint, [climb.x, climb.y - 19]);
});
