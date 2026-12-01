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

function reach(state, destination, route) {
  for (const vector of route) finishJump(state, ...vector);
  const exit = physics.nearbyExit(state);
  assert.equal(exit?.to, destination);
  return exit;
}

test('launch retains the direction and power limits and charges stamina proportional to launch power', () => {
  const state = physics.create(levels.hush);
  assert.equal(physics.launch(state, 2, 3), false);
  assert.equal(state.stamina, 100);
  const short = physics.velocity(20, -10);
  assert.deepEqual([short.vx, short.vy], [122, -61]);
  const long = physics.velocity(40, -20);
  assert.equal(long.cost, short.cost * 2);
  const { vx, vy, cost } = physics.velocity(-300, -400);
  assert.ok(vx < 0 && vy < 0);
  assert.equal(cost, physics.settings.maxJumpCost);
  assert.ok(Math.abs(Math.hypot(vx, vy) - physics.settings.maxPull * physics.settings.power) < 1e-8);
  assert.ok(physics.launch(state, 20, -10));
  assert.equal(state.stamina, 100 - short.cost);
  assert.equal(physics.launch(state, 20, -10), false);
});

test('low stamina caps launch and preview; exhausted cricket can recover at any camp', () => {
  const state = physics.create(levels.hush, levels.hush.camp, 11);
  const vector = physics.velocity(120, -60, state.stamina);
  assert.equal(vector.cost, 11);
  const before = JSON.stringify(state);
  const dots = physics.trajectory(state, 120, -60);
  assert.ok(dots.length > 2);
  assert.equal(JSON.stringify(state), before);
  assert.ok(physics.launch(state, 120, -60));
  assert.equal(state.stamina, 0);
  for (const dot of dots) {
    for (let frame = 0; frame < 8; frame++) physics.step(state);
    assert.deepEqual(dot, [state.player.x, state.player.y]);
  }

  for (const chamber of Object.values(levels)) {
    const resting = physics.create(chamber, chamber.camp, 0);
    assert.equal(physics.launch(resting, 120, -60), false);
    assert.deepEqual(physics.trajectory(resting, 120, -60), []);
    for (let frame = 0; frame < 240; frame++) physics.step(resting);
    assert.ok(Math.abs(resting.stamina - 2) < 1e-8, chamber.name);
    assert.equal(physics.launch(resting, 120, -60), false);
    assert.ok(physics.ready(resting), chamber.name);
  }
});

test('food restores stamina once per chamber visit and recovery restores a full attempt', () => {
  const state = physics.create(levels.hush, [452, 441], 25);
  physics.step(state);
  assert.equal(state.stamina, 70);
  assert.equal(state.food.find(food => food.x === 452).eaten, true);
  physics.step(state);
  assert.equal(state.stamina, 70);
  const recovered = physics.create(levels.hush);
  assert.equal(recovered.stamina, 100);
  assert.ok(recovered.food.every(food => !food.eaten));
  assert.deepEqual([recovered.player.x, recovered.player.y], levels.hush.camp);
});

test('a short jump from the starting lantern can collect food and restore jump power', () => {
  const state = physics.create(levels.hush, levels.hush.camp, 20);
  finishJump(state, 30, -32);
  assert.ok(state.food.some(food => food.eaten));
  assert.ok(state.stamina >= physics.settings.maxJumpCost);
  assert.equal(physics.velocity(145, 0, state.stamina).cost, physics.settings.maxJumpCost);
});

test('missed landings and out-of-bounds attempts can return to a standable camp', () => {
  const state = physics.create(levels.hush, [545, 575], 0);
  for (let frame = 0; frame < 90; frame++) physics.step(state);
  assert.equal(state.status, 'lost');
  assert.equal(physics.launch(state, 55, -45), false);
  const recovered = physics.create(state.level);
  physics.step(recovered);
  assert.ok(physics.ready(recovered));
  assert.equal(recovered.status, 'playing');
});

const fromCamp = {
  hush: { roots: [[-45, -49]], well: [[135, -63]] },
  roots: { hush: [[-135, -14]], crystal: [[126, -70], [36, -84]] },
  well: { hush: [[-135, -56]], crystal: [[-135, -77]], gate: [[63, -84]] },
  crystal: { roots: [[-135, -14]], well: [[-45, -35], [135, -77]], gate: [[27, -70], [126, -77]] },
  gate: { crystal: [[-135, -14]], well: [[18, -84]], surface: [[45, -84], [126, -77]] }
};

for (const [id, level] of Object.entries(levels)) {
  for (const passage of level.exits) {
    const destination = passage.to;
    test(level.name + ' → ' + (levels[destination]?.name || 'Surface'), () => {
      const state = physics.create(level);
      const exit = reach(state, destination, fromCamp[id][destination]);
      const saved = progress.load(undefined, levels);
      saved.chamber = id;
      const arrived = progress.travel(saved, levels, exit, state.stamina, physics);
      if (destination === 'surface') {
        assert.equal(saved.finished, true);
        assert.equal(arrived, null);
      } else {
        assert.equal(saved.chamber, destination);
        assert.deepEqual([arrived.player.x, arrived.player.y], levels[destination].exits.find(next => next.to === id).arrival);
        assert.equal(arrived.stamina, state.stamina);
        assert.ok(saved.routes.has(progress.routeKey(id, destination)));
        for (let frame = 0; frame < 40; frame++) physics.step(arrived);
        assert.ok(physics.ready(arrived));
        assert.equal(physics.nearbyExit(arrived), undefined, 'arrival must avoid automatically chaining passages');
      }
    });
  }
}

const tours = {
  'higher route through the Root Gallery': [
    ['roots', [[-45, -49]]], ['crystal', [[126, -63], [63, -70]]],
    ['gate', [[45, -70], [108, -70]]], ['surface', [[81, -77], [45, -70], [54, -84]]]
  ],
  'shortcut through the Spore Well': [
    ['well', [[135, -63]]], ['gate', [[81, -84]]],
    ['surface', [[117, -70], [54, -84]]]
  ],
  'cross-link and reverse passages': [
    ['well', [[135, -63]]], ['crystal', [[-108, -70]]],
    ['roots', [[-117, -28], [-81, -84]]], ['hush', [[-81, -49]]],
    ['well', [[135, -77]]], ['crystal', [[-108, -70]]], ['well', [[27, -35]]],
    ['gate', [[135, -70]]], ['crystal', [[-63, -42]]], ['gate', [[27, -28]]],
    ['well', [[63, -42]]], ['gate', [[27, -35]]], ['surface', [[63, -70], [99, -84]]]
  ]
};

for (const [name, tour] of Object.entries(tours)) {
  test('continuous expedition through the ' + name, () => {
    const saved = progress.load(undefined, levels);
    let state = physics.create(levels.hush);
    for (const [destination, route] of tour) {
      const exit = reach(state, destination, route);
      state = progress.travel(saved, levels, exit, state.stamina, physics);
    }
    assert.equal(saved.finished, true);
  });
}

test('save and reload retains the chamber, map, sound and surface completion', () => {
  let json = 'invalid JSON';
  const storage = { getItem: () => json, setItem: (_, value) => { json = value; } };
  const saved = progress.load(storage, levels);
  assert.equal(saved.chamber, 'hush');
  assert.equal(progress.travel(saved, levels, levels.well.exits[0], 50, physics), null);
  for (const [destination] of tours['shortcut through the Spore Well']) {
    const exit = levels[saved.chamber].exits.find(exit => exit.to === destination);
    progress.travel(saved, levels, exit, 75, physics);
  }
  saved.sound = true;
  progress.save(storage, saved);
  assert.deepEqual(progress.load(storage, levels), saved);
  json = JSON.stringify({ chamber: 'constructor', visited: ['hush', 'fake'], routes: [42] });
  assert.equal(progress.load(storage, levels).chamber, 'hush');
  assert.deepEqual([...progress.load(storage, levels).visited], ['hush']);
});
