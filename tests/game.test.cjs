const assert = require('node:assert/strict');
const test = require('node:test');
const { CricketPhysics: physics } = require('../physics.js');
const { CricketLevels: levels } = require('../levels.js');
const { CricketProgress: progress } = require('../progress.js');
const { fromCamp, tours, sporeWell, crystalVault, daybreakShaft, rootGallery } = require('./routes.cjs');

function finishJump(state, dx, dy) {
  assert.equal(physics.launch(state, dx, dy), true);
  for (let i = 0; i < 420 && state.status === 'playing' && !physics.ready(state); i++) {
    physics.step(state);
  }
  assert.ok(state.status !== 'playing' || physics.ready(state), 'jump must resolve');
}

function reach(state, destination, route) {
  for (const [dx, dy] of route) {
    if (dx === 'crawl') {
      const direction = Math.sign(dy - state.player.x);
      for (let frame = 0; frame < 2400 && (dy - state.player.x) * direction > 1; frame++) {
        physics.step(state, direction, true);
      }
      for (let frame = 0; frame < 80 && !physics.ready(state); frame++) physics.step(state, 0, true);
    } else {
      finishJump(state, dx, dy);
    }
  }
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
  const state = physics.create(levels.hush, [445, 441], 25);
  physics.step(state);
  assert.equal(state.stamina, 70);
  assert.equal(state.food.find(food => food.x === 445).eaten, true);
  physics.step(state);
  assert.equal(state.stamina, 70);
  const recovered = physics.create(levels.hush);
  assert.equal(recovered.stamina, 100);
  assert.ok(recovered.food.every(food => !food.eaten));
  assert.deepEqual([recovered.player.x, recovered.player.y], levels.hush.camp);
});

test('a short jump from the starting lantern can collect food and restore jump power', () => {
  const state = physics.create(levels.hush, levels.hush.camp, 20);
  finishJump(state, 32, -47);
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

test('spikes and spore pools stop jumps and mark the prediction endpoint', () => {
  for (const [chamber, dx, dy, kind] of [['hush', 30, -80, 'spikes'], ['well', -120, -60, 'pool']]) {
    const state = physics.create(levels[chamber]);
    const endpoint = physics.trajectory(state, dx, dy).at(-1);
    assert.equal(endpoint[2], true);
    assert.equal(state.status, 'playing');
    finishJump(state, dx, dy);
    assert.equal(state.status, 'lost');
    assert.equal(state.hazard, kind);
    assert.deepEqual(endpoint.slice(0, 2), [state.player.x, state.player.y]);
  }
});

test('each checkpoint activates on a safe ledge and can restart after a fall', () => {
  for (const level of Object.values(levels)) {
    const state = physics.create(level, level.checkpoint, 8);
    assert.equal(state.checkpoint, undefined);
    physics.step(state);
    assert.deepEqual(state.checkpoint, level.checkpoint);
    assert.ok(physics.ready(state));
    state.player.y = (level.height || 540) + 81;
    physics.step(state);
    assert.equal(state.status, 'lost');
    const recovered = physics.create(level, state.checkpoint);
    physics.step(recovered);
    assert.ok(physics.ready(recovered));
    assert.equal(recovered.stamina, 100);
  }
});

for (const [id, level] of Object.entries(levels)) {
  for (const passage of level.exits) {
    const destination = passage.to;
    test(level.name + ' → ' + (levels[destination]?.name || 'Surface') + (passage.link ? ' via upper passage' : ''), () => {
      const state = physics.create(level);
      const exit = reach(state, destination, fromCamp[id][passage.link || destination]);
      assert.equal(exit, passage);
      const saved = progress.load(undefined, levels);
      saved.chamber = id;
      if (passage.unlockFrom) saved.routes.add(progress.routeKey(id, passage.unlockFrom, passage.link));
      const arrived = progress.travel(saved, levels, exit, state.stamina, physics);
      if (destination === 'surface') {
        assert.equal(saved.finished, true);
        assert.equal(arrived, null);
      } else {
        assert.equal(saved.chamber, destination);
        assert.deepEqual([arrived.player.x, arrived.player.y], levels[destination].exits.find(next => next.to === id && next.link === passage.link).arrival);
        assert.equal(arrived.stamina, state.stamina);
        assert.ok(saved.routes.has(progress.routeKey(id, destination, passage.link)));
        for (let frame = 0; frame < 40; frame++) physics.step(arrived);
        assert.ok(physics.ready(arrived));
        assert.equal(saved.chamber, destination);
        const nearby = physics.nearbyExit(arrived);
        if (nearby) assert.equal(nearby.to, id, 'only the reciprocal passage can be available on arrival');
      }
    });
  }
}

test('Spore Well has a food-lined island route and a shorter single-bounce crossing', () => {
  const safe = physics.create(levels.well);
  const landings = [];
  for (const [dx, dy] of sporeWell.islands) {
    finishJump(safe, dx, dy);
    assert.equal(safe.springUsed, false);
    landings.push(safe.player.y);
  }
  assert.deepEqual(landings, [385, 418, 340, 370]);
  assert.equal(physics.nearbyExit(safe)?.to, 'gate');
  assert.ok(safe.food.some(food => food.eaten));

  const fast = physics.create(levels.well);
  assert.equal(reach(fast, 'gate', sporeWell.bounce).link, undefined);
  assert.equal(fast.springUsed, true);
  assert.ok(sporeWell.bounce.length < sporeWell.islands.length);
});

test('prediction marks the actual mushroom rebound and the bounce spends no stamina', () => {
  const state = physics.create(levels.well);
  finishJump(state, ...sporeWell.canopy[0]);
  state.food = [];
  const [dx, dy] = sporeWell.canopy[1];
  const points = physics.trajectory(state, dx, dy);
  const predicted = points.find(point => point[2] === 'bounce');
  assert.ok(predicted);
  assert.equal(state.springUsed, false);
  assert.ok(physics.launch(state, dx, dy));
  const charged = state.stamina;
  for (let frame = 0; frame < 420 && !state.springUsed; frame++) physics.step(state);
  assert.deepEqual(predicted, [state.player.x, state.player.y, 'bounce']);
  assert.equal(state.stamina, charged);
  assert.ok(state.player.vy < 0);
  for (let frame = 0; frame < 420 && !physics.ready(state); frame++) physics.step(state);
  assert.equal(physics.nearbyExit(state)?.link, 'canopy');
});

test('a vertical mushroom rebound can settle on the cap rather than looping forever', () => {
  const { x, w, y } = levels.well.spring;
  const state = physics.create(levels.well, [x + w / 2, y - physics.settings.radius]);
  finishJump(state, 0, -40);
  assert.equal(state.springUsed, true);
  assert.equal(state.player.y, y - physics.settings.radius);
  assert.ok(physics.ready(state));
});

test('Crystal Vault supports an upper bypass and a lower route through both crystal barriers', () => {
  const upper = physics.create(levels.crystal);
  reach(upper, 'gate', crystalVault.upper);
  assert.equal(upper.broken.size, 0);

  const lower = physics.create(levels.crystal);
  reach(lower, 'gate', crystalVault.lower);
  assert.equal(lower.broken.size, 2);
  assert.equal(physics.create(levels.crystal).broken.size, 0);
});

test('only a strong side hit breaks crystal, and the aim preview marks the same impact', () => {
  const weak = physics.create(levels.crystal);
  assert.ok(physics.trajectory(weak, 60, -12).every(point => point[2] !== 'fracture'));
  finishJump(weak, 60, -12);
  assert.equal(weak.broken.size, 0);
  assert.ok(weak.player.x < 350 - physics.settings.radius);

  const strong = physics.create(levels.crystal);
  const predicted = physics.trajectory(strong, 100, -15).find(point => point[2] === 'fracture');
  assert.ok(predicted);
  assert.equal(strong.broken.size, 0, 'aiming leaves live terrain intact');
  finishJump(strong, 100, -15);
  assert.equal(strong.broken.size, 1);
  assert.deepEqual(predicted, [strong.fracture.x, strong.fracture.y, 'fracture']);
  assert.ok(strong.player.x > 381);
});

test('Daybreak Shaft reaches the surface via stairs or via the updraft shelf', () => {
  const stairs = physics.create(levels.gate);
  for (const pull of daybreakShaft.stairs) {
    finishJump(stairs, ...pull);
    assert.equal(stairs.updraftUsed, false);
  }
  assert.equal(physics.nearbyExit(stairs)?.to, 'surface');

  const wind = physics.create(levels.gate);
  finishJump(wind, ...daybreakShaft.updraft[0]);
  finishJump(wind, ...daybreakShaft.updraft[1]);
  assert.equal(wind.updraftUsed, true);
  assert.equal(wind.player.y, 128 - physics.settings.radius);
  finishJump(wind, ...daybreakShaft.updraft[2]);
  assert.equal(physics.nearbyExit(wind)?.to, 'surface');
});

test('updraft preview matches the entry and the current does not spend stamina or trap a stationary cricket', () => {
  const state = physics.create(levels.gate);
  finishJump(state, ...daybreakShaft.updraft[0]);
  state.food = [];
  const [dx, dy] = daybreakShaft.updraft[1];
  const points = physics.trajectory(state, dx, dy);
  const entry = points.find(point => point[2] === 'updraft');
  assert.ok(entry);
  assert.ok(points.some(point => point[2] === 'airflow'));
  assert.equal(state.updraftUsed, false);
  assert.ok(physics.launch(state, dx, dy));
  const charged = state.stamina;
  for (let i = 0; i < 360 && !state.inUpdraft; i++) physics.step(state);
  assert.deepEqual(entry, [state.player.x, state.player.y, 'updraft']);
  for (let i = 0; i < 360 && state.inUpdraft; i++) physics.step(state);
  assert.equal(state.inUpdraft, false);
  assert.equal(state.stamina, charged);

  const draft = levels.gate.updraft;
  const stalled = physics.create(levels.gate, [draft.x + draft.w / 2, draft.y + 60]);
  stalled.player.still = 0;
  for (let i = 0; i < 600 && stalled.status === 'playing' && !physics.ready(stalled); i++) physics.step(stalled);
  assert.ok(physics.ready(stalled) || stalled.status === 'lost');
  assert.equal(stalled.inUpdraft, false);
  assert.ok(stalled.player.x < draft.x || stalled.player.x >= draft.x + draft.w);
});

test('Root Gallery offers a stone route and a chain across all three hanging roots', () => {
  const stone = physics.create(levels.roots);
  for (const pull of rootGallery.shelves) {
    finishJump(stone, ...pull);
    assert.equal(stone.grip, undefined);
  }
  assert.equal(physics.nearbyExit(stone)?.to, 'crystal');

  const vine = physics.create(levels.roots);
  for (const [index, pull] of rootGallery.grips.entries()) {
    finishJump(vine, ...pull);
    assert.equal(vine.grip, levels.roots.grips[index]);
  }
  assert.equal(physics.nearbyExit(vine)?.to, 'crystal');
});

test('a root catch ends the preview at the grip, safely holds, and allows relaunch', () => {
  const state = physics.create(levels.roots);
  state.food = [];
  const [dx, dy] = rootGallery.grips[0];
  const predicted = physics.trajectory(state, dx, dy).at(-1);
  assert.equal(predicted[2], 'grip');
  assert.equal(state.grip, undefined);
  assert.ok(physics.launch(state, dx, dy));
  const paid = state.stamina;
  for (let i = 0; i < 420 && !state.grip; i++) physics.step(state);
  assert.equal(state.stamina, paid);
  assert.deepEqual(predicted, [state.player.x, state.player.y, 'grip']);

  state.stamina = 0;
  assert.equal(physics.launch(state, 100, -88), false);
  assert.equal(state.grip, levels.roots.grips[0]);
  for (let i = 0; i < 360; i++) physics.step(state);
  assert.ok(state.stamina > 2 && state.stamina < 4);
  assert.deepEqual(predicted, [state.player.x, state.player.y, 'grip']);

  state.stamina = 100;
  assert.ok(physics.launch(state, ...rootGallery.grips[1]));
  for (let i = 0; i < 420 && !physics.ready(state); i++) physics.step(state);
  assert.equal(state.grip, levels.roots.grips[1]);
});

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
  for (const [destination] of tours.shortcut) {
    const exit = levels[saved.chamber].exits.find(exit => exit.to === destination);
    progress.travel(saved, levels, exit, 75, physics);
  }
  saved.visited.add('crystal');
  saved.routes.add(progress.routeKey('crystal', 'well'));
  saved.routes.add(progress.routeKey('crystal', 'well', 'canopy'));
  saved.sound = true;
  progress.save(storage, saved);
  assert.deepEqual(progress.load(storage, levels), saved);
  json = JSON.stringify({ chamber: 'constructor', visited: ['hush', 'fake'], routes: [42] });
  assert.equal(progress.load(storage, levels).chamber, 'hush');
  assert.deepEqual([...progress.load(storage, levels).visited], ['hush']);
});

test('movement course can be completed by sliding and jumping between opposing walls', () => {
  const { NinjaTraining } = require('../levels.js');
  const state = physics.create(NinjaTraining);
  const pulls = [[-60, -92], [100, -92], [-60, -76], [60, -76]];
  const surfaces = ['rough', 'dry', 'rough', undefined];
  for (const [index, pull] of pulls.entries()) {
    const before = state.wall;
    const prediction = physics.trajectory(state, ...pull).at(-1);
    assert.equal(state.wall, before);
    finishJump(state, ...pull);
    assert.equal(state.wall?.box.material, surfaces[index]);
    if (state.wall) {
      assert.deepEqual(prediction, [state.player.x, state.player.y, 'wall']);
      assert.equal(physics.launch(state, -state.wall.normal * 40, -70), false);
      const height = state.player.y;
      const stamina = state.stamina;
      for (let i = 0; i < 10; i++) physics.step(state);
      assert.ok(Math.abs(state.player.y - height - state.wall.material.slide * 10 * physics.settings.dt) < 1e-6);
      assert.ok(state.stamina >= stamina - 1e-6);
    }
  }
  assert.equal(physics.nearbyExit(state)?.to, 'finish');
});

test('wet stone rejects attachment and grounded walking costs no stamina', () => {
  const { NinjaTraining } = require('../levels.js');
  const state = physics.create(NinjaTraining, [465, 441], 65);
  for (let i = 0; i < 30; i++) physics.step(state, 1);
  assert.ok(state.player.x > 480);
  assert.equal(state.stamina, 65);
  const wet = physics.create(NinjaTraining, [485, 320], 100);
  wet.grounded = false;
  Object.assign(wet.player, { vx: 400, vy: 10, still: 0 });
  for (let i = 0; i < 14; i++) {
    physics.step(wet);
    assert.equal(wet.wall, undefined);
  }
  assert.ok(wet.player.vx < 0);
});

test('airborne horizontal wrapping keeps velocity and lands on the opposite side', () => {
  const level = { width: 960, camp: [480, 400], terrain: [], exits: [], food: [] };
  for (const [x, vx, expected] of [[958, 600, 3], [2, -600, 957]]) {
    const state = physics.create(level, [x, 300]);
    Object.assign(state.player, { vx, vy: -120, still: 0 });
    physics.step(state);
    assert.equal(state.player.x, expected);
    assert.equal(state.player.vx, vx);
    assert.equal(state.player.vy, -120 + physics.settings.gravity * physics.settings.dt);
    assert.equal(state.wraps, 1);
    assert.equal(state.status, 'playing');
  }
});

test('wrapping onto a taller receiving floor puts the cricket above solid rock', () => {
  const state = physics.create(levels.gate, [2, 428]);
  Object.assign(state.player, { vx: -600, vy: 0, still: 0 });
  physics.step(state);
  assert.equal(state.wraps, 1);
  assert.equal(state.player.x, levels.gate.width - 3);
  assert.equal(state.player.y, 112 - physics.settings.radius);
  assert.equal(state.player.vx, -600);
  assert.equal(state.status, 'playing');
});

test('grounded walking can wrap and the aim preview marks both edges', () => {
  const state = physics.create(levels.hush, [1, 441]);
  for (let i = 0; i < 4 && !state.wraps; i++) physics.step(state, -1);
  assert.equal(state.wraps, 1);
  assert.ok(state.player.x > state.level.width - 7);

  const aimed = physics.create(levels.hush, [100, 441]);
  const marks = physics.trajectory(aimed, -90, -64).filter(point => point[2] === 'wrap');
  assert.equal(marks.length, 2);
  assert.equal(marks[0][0], 1);
  assert.ok(marks[1][0] > aimed.level.width - 10);
  assert.equal(aimed.wraps, undefined);
});

test('the up-arrow hop is short, uses jump stamina, and cannot repeat in the air', () => {
  const state = physics.create(levels.hush);
  const startY = state.player.y;
  assert.ok(physics.hop(state));
  assert.equal(physics.hop(state), false);
  assert.ok(state.stamina < 100);
  let highest = startY;
  for (let i = 0; i < 180 && !physics.ready(state); i++) {
    physics.step(state);
    highest = Math.min(highest, state.player.y);
  }
  assert.ok(highest < startY - 15 && highest > startY - 38);
  assert.equal(state.player.y, startY);
  assert.ok(physics.ready(state));
});

test('crouching keeps the feet planted and crawling clears the dojo overhang', () => {
  const { NinjaTraining } = require('../levels.js');
  const standing = physics.create(NinjaTraining);
  for (let step = 0; step < 150; step++) physics.step(standing, 1);
  assert.ok(standing.player.x < 402);

  const crawler = physics.create(NinjaTraining);
  const startFoot = crawler.player.y + physics.settings.radius;
  physics.step(crawler, 0, true);
  assert.equal(crawler.player.y + physics.settings.crouchRadius, startFoot);
  assert.equal(physics.hop(crawler), false);
  for (let step = 0; step < 116; step++) physics.step(crawler, 1, true);
  assert.ok(crawler.player.x > 402 && crawler.player.x < 438);
  assert.ok(Math.abs(crawler.player.vx) < physics.settings.walkSpeed);
  physics.step(crawler);
  assert.equal(crawler.player.crouched, true);
  assert.equal(physics.launch(crawler, 45, -65), false);

  for (let step = 0; step < 160; step++) physics.step(crawler, 1);
  assert.ok(crawler.player.x > 438 + physics.settings.radius);
  assert.equal(crawler.player.crouched, false);
  assert.equal(crawler.player.y + physics.settings.radius, startFoot);
});


test('Flooded Tunnels has a one-way drop and a crouch-only drain', () => {
  const state = physics.create(levels.flood);
  assert.ok(state.player.y < 260);
  finishJump(state, ...fromCamp.flood.roots[0]);
  assert.equal(state.player.y, 1031);
  assert.ok(physics.launch(state, 0, -145));
  let highest = state.player.y;
  for (let frame = 0; frame < 420 && !physics.ready(state); frame++) {
    physics.step(state);
    highest = Math.min(highest, state.player.y);
    assert.equal(state.wall, undefined);
  }
  assert.ok(highest > 620);
  for (let frame = 0; frame < 650; frame++) physics.step(state, -1);
  assert.ok(state.player.x >= 600, 'standing cannot pass the drain roof');
  const exit = reach(state, 'well', [['crawl', 225]]);
  assert.equal(exit.to, 'well');
  assert.ok(state.player.crouched);
});

test('the dry climb unlocks the return route in Root Gallery across save and reload', () => {
  const rootExit = levels.roots.exits.find(exit => exit.to === 'flood');
  const saved = progress.load(undefined, levels);
  saved.chamber = 'roots';
  assert.equal(progress.isOpen(saved, rootExit), false);
  assert.equal(progress.travel(saved, levels, rootExit, 100, physics), null);
  const atGate = physics.create(levels.roots, [rootExit.x, rootExit.y]);
  atGate.closedExits = new Set([rootExit]);
  assert.equal(physics.nearbyExit(atGate), undefined);

  saved.chamber = 'flood';
  saved.visited.add('flood');
  const climbed = physics.create(levels.flood);
  const arch = reach(climbed, 'roots', fromCamp.flood.roots);
  assert.ok(progress.travel(saved, levels, arch, climbed.stamina, physics));
  assert.equal(progress.isOpen(saved, rootExit), true);
  let payload;
  const storage = { setItem: (_key, data) => { payload = data; }, getItem: () => payload };
  progress.save(storage, saved);
  const restored = progress.load(storage, levels);
  assert.equal(progress.isOpen(restored, rootExit), true);
  assert.ok(progress.travel(restored, levels, rootExit, 100, physics));
});


test('Hush Grotto teaches a short hop, rewards it with food, and offers two routes at one fork', () => {
  const level = levels.hush;
  const state = physics.create(level);
  for (let step = 0; step < 48; step++) physics.step(state, 1);
  for (let step = 0; step < 20; step++) physics.step(state);
  assert.ok(state.player.x > 343 && state.player.x < 375);
  finishJump(state, 27, -38);
  assert.ok(state.food.find(food => food.x === 445).eaten);
  assert.equal(state.stamina, 100);
  finishJump(state, 68, -54);
  assert.ok(state.player.x > 694 && state.player.x < 733);
  assert.equal(state.player.y, 421);
  for (const [direction, destination] of [[-1, 'roots'], [1, 'flood']]) {
    const branch = { ...state, player: { ...state.player }, food: state.food.map(food => ({ ...food })) };
    for (let step = 0; step < 65; step++) physics.step(branch, direction);
    for (let step = 0; step < 25; step++) physics.step(branch);
    assert.equal(physics.nearbyExit(branch)?.to, destination);
  }
});

test('a drag can become a jump after a hold has already started walking', () => {
  const state = physics.create(levels.hush);
  for (let frame = 0; frame < 14; frame++) physics.step(state, 1);
  assert.ok(state.grounded);
  assert.equal(physics.ready(state), false);
  const preview = physics.trajectory(state, 55, -55, true);
  assert.ok(preview.length > 0);
  assert.ok(physics.launch(state, 55, -55, true));
  assert.equal(physics.launch(state, 55, -55, true), false);
  for (let frame = 0; frame < 8; frame++) physics.step(state);
  assert.deepEqual(preview[0], [state.player.x, state.player.y]);
});
