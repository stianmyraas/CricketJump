const test = require('node:test');
const assert = require('node:assert/strict');
const { NinjaWorld } = require('../expedition.js');
const { CricketPhysics: physics } = require('../physics.js');
const { NinjaCombat: combat } = require('../combat.js');
const { CricketProgress: progress } = require('../progress.js');

const wallClimb = [[-60, -92], [100, -92], [-60, -76], [60, -76]];
const sampleSeeds = [0, 501, 0xffffffff];

function finishJump(state, dx, dy) {
  assert.ok(physics.launch(state, dx, dy));
  for (let tick = 0; tick < 300 && state.status === 'playing' && !physics.ready(state); tick++) physics.step(state);
}

test('seeds reproduce a world, while different seeds change routes, elevations and encounters', () => {
  const first = NinjaWorld.generate(501);
  assert.deepEqual(first, NinjaWorld.generate(501));
  const second = NinjaWorld.generate(803);
  const links = world => Object.values(world).map(level => level.exits.map(exit => exit.to).sort());
  assert.notDeepEqual(links(first), links(second));
  assert.notDeepEqual(first.well.terrain, second.well.terrain);
  assert.notDeepEqual(first.hush.creatures, second.hush.creatures);
});

test('the generated graph reaches every chamber and has two separate routes to Daybreak Shaft', () => {
  for (let seed = 0; seed < 80; seed++) {
    const world = NinjaWorld.generate(seed);
    function paths(from, path = []) {
      if (from === 'gate') return [[...path, from]];
      return world[from].exits.flatMap(exit =>
        path.includes(exit.to) ? [] : paths(exit.to, [...path, from]));
    }
    const routes = paths('hush');
    assert.ok(routes.length >= 2);
    assert.ok(routes.every(route => route.length >= 4));
    assert.equal(new Set(routes.map(route => route[1])).size, 2);

    for (const [id, level] of Object.entries(world)) {
      const saved = progress.load(undefined, world);
      for (const [index, exit] of level.exits.entries()) {
        for (const other of level.exits.slice(index + 1)) {
          const distance = Math.abs(exit.x - other.x);
          assert.ok(Math.min(distance, level.width - distance) >= 4000, id + ' seed ' + seed);
        }
        if (exit.to === 'surface') {
          assert.equal(id, 'gate');
          continue;
        }
        saved.chamber = id;
        const arrival = progress.travel(saved, world, exit, 55, physics);
        assert.equal(physics.nearbyExit(arrival)?.to, id);
        assert.equal(saved.checkpoint, world[exit.to].checkpoints.find(point =>
          point[0] === arrival.player.x && point[1] === arrival.player.y));
      }
    }
  }
});

test('every sampled shaft can be climbed by wall jumps and bypassed through its lower tunnel', () => {
  for (const seed of sampleSeeds) {
    for (const level of Object.values(NinjaWorld.generate(seed))) {
      const climb = level.climbs.find(candidate => candidate.kind === 'walls');
      const state = physics.create(level, [climb.x, climb.y - 19]);
      for (const [index, [dx, dy]] of wallClimb.entries()) {
        finishJump(state, climb.mirrored ? -dx : dx, dy);
        assert.equal(state.wall?.box.material, ['rough', 'dry', 'rough', undefined][index]);
      }
      const arch = physics.nearbyExit(state);
      assert.equal(arch?.to, climb.to);

      const returning = physics.create(level, arch.arrival);
      for (let tick = 0; tick < 115; tick++) physics.step(returning, climb.mirrored ? 1 : -1);
      for (let tick = 0; tick < 390; tick++) physics.step(returning);
      assert.ok(returning.status === 'playing' && returning.grounded);
      assert.equal(returning.player.y, climb.y - 19);

      const section = Math.floor(climb.x / 820) * 820;
      const floor = physics.create(level, [section + 25, climb.y - 19]);
      for (let tick = 0; tick < 505; tick++) physics.step(floor, 1);
      assert.equal(floor.status, 'playing');
      assert.ok(floor.grounded && floor.player.x > section + 490);
    }
  }
});

test('a generated checkpoint and a discovered passage reload against the saved seed', () => {
  const seed = 501;
  const world = NinjaWorld.generate(seed);
  const saved = progress.load(undefined, world);
  saved.seed = seed;
  saved.worldVersion = 2;
  progress.travel(saved, world, world.hush.exits[0], 50, physics);
  let payload;
  const storage = { getItem: () => payload, setItem: (_, value) => { payload = value; } };
  progress.save(storage, saved);
  const restored = progress.load(storage, NinjaWorld.generate);
  assert.deepEqual(restored, saved);
});

test('low branch tunnels can be crawled through and have a reachable roof route', () => {
  const world = NinjaWorld.generate(501);
  const level = world.hush;
  const tunnel = level.tunnels.find(candidate => candidate.kind === 'crawl');
  const start = [tunnel.x - 40, tunnel.y + tunnel.h - 19];
  const walking = physics.create(level, start);
  const crawling = physics.create(level, start);
  for (let frame = 0; frame < 560; frame++) {
    physics.step(walking, 1);
    physics.step(crawling, 1, true);
  }
  assert.ok(walking.player.x < tunnel.x);
  assert.ok(crawling.player.x > tunnel.x + tunnel.w);
  const leaping = physics.create(level, start);
  finishJump(leaping, 14, -60);
  assert.ok(leaping.player.y < tunnel.y);
});

test('shallower passages are raised and deeper passages have a safe drop and escape', () => {
  for (const seed of sampleSeeds) {
    const world = NinjaWorld.generate(seed);
    assert.equal(world.hush.depth, 4);
    assert.equal(world.gate.depth, 0);
    for (const level of Object.values(world)) {
      for (const exit of level.exits) {
        if (exit.to === 'surface' || world[exit.to].depth < level.depth) {
          assert.ok(level.climbs.some(climb => climb.to === exit.to));
        }
        if (exit.to === 'surface' || world[exit.to].depth <= level.depth) continue;
        const sink = level.sinks.find(pit => pit.to === exit.to);
        const descending = physics.create(level, [sink.x - 47, sink.y - 19]);
        for (let tick = 0; tick < 180; tick++) physics.step(descending, 1);
        for (let tick = 0; tick < 80; tick++) physics.step(descending);
        assert.equal(physics.nearbyExit(descending), exit);

        const escaping = physics.create(level, exit.arrival);
        finishJump(escaping, 32, -105);
        assert.equal(escaping.status, 'playing');
        assert.equal(escaping.player.y, sink.y - 19);
      }
    }
  }
});

test('an older seeded Adventure retains its original geometry', () => {
  const seed = 501;
  const legacy = NinjaWorld.generate(seed, 1);
  const shaft = legacy.gate.climbs[0];
  const saved = { seed, chamber: 'gate', checkpoint: [shaft.x, shaft.y - 19] };
  const restored = progress.load({ getItem: () => JSON.stringify(saved) }, NinjaWorld.generate);
  assert.equal(restored.worldVersion, 1);
  assert.deepEqual(restored.checkpoint, saved.checkpoint);
  assert.equal(legacy.gate.sinks.length, 0);
  assert.ok(NinjaWorld.generate(seed, 2).gate.sinks.length > 0);
});

test('portrait Adventures shorten the cavern crossings and preserve upward routes', () => {
  for (const seed of sampleSeeds) {
    const compact = NinjaWorld.generate(seed, 3);
    const older = NinjaWorld.generate(seed, 2);
    for (const [id, level] of Object.entries(compact)) {
      assert.ok(level.width < older[id].width * 0.8);
      const shaft = level.climbs.find(climb => climb.kind === 'walls');
      const state = physics.create(level, [shaft.x, shaft.y - 19]);
      for (const [dx, dy] of wallClimb) finishJump(state, shaft.mirrored ? -dx : dx, dy);
      assert.equal(physics.nearbyExit(state)?.to, shaft.to);
      for (const arch of level.exits) {
        if (arch.to === 'surface') continue;
        const reciprocal = compact[arch.to].exits.find(candidate => candidate.to === id);
        assert.ok(reciprocal);
        const arriving = physics.create(compact[arch.to], reciprocal.arrival);
        assert.equal(physics.nearbyExit(arriving), reciprocal);
      }
    }
  }
});

test('vertical Adventures fit a single screen and wrap in both directions at the same height', () => {
  const world = NinjaWorld.generate(501, 4);
  for (const [id, level] of Object.entries(world)) {
    assert.equal(level.width, 540);
    assert.ok(level.vertical && level.height > 4 * level.width);
    for (const exit of level.exits) {
      if (exit.to === 'surface') continue;
      const reverse = world[exit.to].exits.find(arch => arch.to === id);
      assert.equal(physics.nearbyExit(physics.create(world[exit.to], reverse.arrival)), reverse);
    }
  }
  const level = world.hush;
  for (const direction of [-1, 1]) {
    const state = physics.create(level);
    for (let tick = 0; tick < 400 && !state.wraps; tick++) physics.step(state, direction);
    assert.equal(state.wraps, 1);
    assert.equal(state.player.y, level.camp[1]);
    assert.equal(Math.sign(state.player.vx), direction);
    assert.ok(direction < 0 ? state.player.x > 535 : state.player.x < 5);
  }
});

test('Daybreak Shaft can be reached from the stack and climbed to daylight', () => {
  for (const seed of sampleSeeds) {
    const level = NinjaWorld.generate(seed, 4).gate;
    const shaft = level.climbs[0];
    const lastLedge = level.terrain.filter(box => box.kind === 'ledge' && box.w === 180).at(-1);
    const facing = shaft.mirrored ? 1 : -1;
    const approach = physics.create(level, [270 - 40 * facing, lastLedge.y - 19]);
    finishJump(approach, 26 * facing, -91);
    assert.equal(approach.player.y, shaft.y - 19);
    assert.ok(Math.abs(approach.player.x - shaft.x) < 65);

    const state = physics.create(level, [shaft.x, shaft.y - 19]);
    for (const [dx, dy] of wallClimb) finishJump(state, shaft.mirrored ? -dx : dx, dy);
    assert.equal(physics.nearbyExit(state)?.to, 'surface');
  }
});

test('Parkour Cricket can climb the reconnecting branches from camp to the ski exit', () => {
  const level = NinjaWorld.generate(501, 6).hush;
  assert.equal(level.name, 'Parkour Cricket · Root Shaft');
  assert.equal(level.branches.length, 3);
  assert.equal(level.creatures.length, 3);
  assert.equal(level.exits.length, 1);

  const state = physics.create(level);
  physics.enableHealth(state);
  state.combat = combat.create(level);
  const pulls = [[42, -125], [-8, -125], [-42, -125], [20, -125], [-24, -125],
    [30, -125], [-118, -94], [65, -125], [-42, -125], [20, -125], [-118, -103], [65, -125], [-76, -103]];
  function step() {
    physics.step(state);
    combat.step(state, physics.settings.dt);
  }
  for (const [dx, dy] of pulls) {
    if (state.wall && state.stamina < 45) {
      for (let tick = 0; tick < 240 && state.wall && state.stamina < 46; tick++) step();
    }
    assert.ok(physics.launch(state, dx, dy));
    for (let tick = 0; tick < 340 && !physics.ready(state) && state.status === 'playing'; tick++) step();
  }
  assert.equal(state.health, 5);
  assert.equal(physics.nearbyExit(state)?.to, 'frost');

  const left = physics.create(level);
  const first = level.branches[0];
  let insideLeft = false;
  for (const [dx, dy] of [[42, -125], [-118, -113], [76, -125], [-16, -125], [-20, -125], [12, -125], [30, -125]]) {
    finishJump(left, dx, dy);
    if (left.player.y > first.y && left.player.y < first.y + first.h && left.player.x < first.x) insideLeft = true;
  }
  assert.ok(insideLeft);
  assert.ok(left.player.y < first.y, 'the left route reconnects above the pillar');
});

test('loose seeds move on impact and moving rocks stagger predators', () => {
  const level = NinjaWorld.generate(501, 6).hush;
  const state = physics.create(level);
  physics.enableHealth(state);
  state.combat = combat.create(level);
  const seed = state.props.at(-1);
  const before = seed.x;
  const layoutBefore = level.props.at(-1).x;
  const previewBefore = { ...seed };
  physics.trajectory(state, 90, -20);
  assert.deepEqual(seed, previewBefore);
  for (let tick = 0; tick < 145; tick++) physics.step(state, 1);
  assert.ok(seed.x > before + 30);
  assert.ok(Math.abs(seed.spin) > 1);
  assert.equal(level.props.at(-1).x, layoutBefore);

  const spider = state.combat.creatures[0];
  state.props[0] = { x: spider.x, y: spider.y, radius: 14, vx: 160, vy: 0 };
  combat.step(state, physics.settings.dt);
  assert.ok(spider.stagger > 0);
  assert.equal(combat.canStrike(state), false);
});

test('older Root Shaft lanterns resume on a nearby ledge in the Parkour tunnel', () => {
  const seed = 501;
  const level = NinjaWorld.generate(seed, 6).hush;
  const old = { seed, worldVersion: 6, chamber: 'hush', checkpoint: [387, 607] };
  const resumed = progress.load({ getItem: () => JSON.stringify(old) }, NinjaWorld.generate);
  assert.ok(level.checkpoints.some(point => point[0] === resumed.checkpoint[0] && point[1] === resumed.checkpoint[1]));
  assert.ok(resumed.checkpoint[1] >= old.checkpoint[1] && resumed.checkpoint[1] - old.checkpoint[1] < 900);
});
