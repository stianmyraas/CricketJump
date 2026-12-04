const test = require('node:test');
const assert = require('node:assert/strict');
const { NinjaWorld } = require('../expedition.js');
const { CricketPhysics: physics } = require('../physics.js');
const { CricketProgress: progress } = require('../progress.js');
const { OrdinaryArcade: arcade } = require('../arcade.js');
const dt = physics.settings.dt;
const world = NinjaWorld.generate(501, 5);

function start(level) {
  const state = physics.create(level);
  physics.enableHealth(state);
  state.arcade = arcade.create(level);
  state.closedExits = new Set(level.exits);
  return state;
}

test('each chapter has one exit and starts the next chapter at its own camp', () => {
  const saved = progress.load(undefined, world);
  for (const [id, destination] of [['hush', 'frost'], ['frost', 'pantry'], ['pantry', 'gate'], ['gate', 'surface']]) {
    const level = world[id];
    assert.equal(saved.chamber, id);
    assert.deepEqual(level.exits.map(exit => exit.to), [destination]);
    assert.equal(level.width, 540);
    const arrival = progress.travel(saved, world, level.exits[0], 60, physics);
    if (arrival) {
      assert.deepEqual([arrival.player.x, arrival.player.y], world[destination].camp);
      assert.equal(arrival.stamina, 60);
    }
  }
  assert.ok(saved.finished);
  assert.equal(saved.routes.size, 3);
});

test('a downhill run can hop past rocks, wrap at the edge and unlock the exit', () => {
  const state = start(world.frost);
  assert.equal(physics.nearbyExit(state), undefined);
  state.player.x = 532;
  for (let frame = 0; frame < 55; frame++) arcade.step(state, { x: 1, y: 0 }, dt);
  assert.ok(state.player.x < 120);
  const rock = world.frost.obstacles[0];
  state.player.x = rock.x;
  state.player.y = rock.y - 22;
  state.player.vx = 0;
  assert.ok(arcade.act(state));
  arcade.step(state, { x: 0, y: 0 }, dt);
  assert.equal(state.health, 5);
  state.player.y = world.frost.exits[0].y - 1;
  arcade.step(state, { x: 0, y: 0 }, dt);
  assert.equal(physics.nearbyExit(state)?.to, 'pantry');
});

test('Chef Cricket can throw food at every wandering ant and open the only exit', () => {
  const state = start(world.pantry);
  assert.equal(state.arcade.ants.length, 7);
  let shots = 0;
  for (let frame = 0; frame < 6000 && state.arcade.ants.length && state.status === 'playing'; frame++) {
    if (!state.arcade.action) {
      const ant = state.arcade.ants[0];
      if (arcade.act(state, [ant.x, ant.y])) shots++;
    }
    arcade.step(state, { x: 0, y: 0 }, dt);
  }
  assert.ok(shots >= 7);
  assert.equal(state.arcade.ants.length, 0);
  assert.equal(physics.nearbyExit(state)?.to, 'gate');
});

test('Kite Cricket moves upward and a charged boost reaches the surface', () => {
  const state = start(world.gate);
  state.player.y = world.gate.exits[0].y + 10;
  assert.ok(arcade.act(state));
  assert.equal(state.stamina, 80);
  for (let frame = 0; frame < 6; frame++) arcade.step(state, { x: 0, y: 0 }, dt);
  assert.equal(physics.nearbyExit(state)?.to, 'surface');
});

test('the current adventure routes the pantry through the tramway while old saves retain their route', () => {
  const current = NinjaWorld.generate(501, 6);
  const saved = progress.load(undefined, current);
  saved.chamber = 'pantry';
  const cart = progress.travel(saved, current, current.pantry.exits[0], 80, physics);
  assert.equal(saved.chamber, 'cart');
  assert.equal(cart.level.arcade, 'cart');
  assert.equal(current.cart.exits[0].to, 'gate');
  assert.equal(world.pantry.exits[0].to, 'gate');
});

test('only a jump at a blue crossover changes rails', () => {
  const level = NinjaWorld.generate(501, 6).cart;
  for (const crossover of level.track.crossovers) {
    for (const lane of [0, 1]) {
      const state = start(level);
      state.arcade.lane = lane;
      state.player.x = crossover;
      state.player.y = arcade.railY(level.track, lane, crossover);
      arcade.step(state, { x: 0, y: lane === 0 ? 1 : -1 }, dt);
      assert.equal(state.arcade.lane, lane);
      assert.ok(arcade.act(state));
      assert.equal(state.arcade.transferLane, 1 - lane);
      for (let frame = 0; frame < 98; frame++) arcade.step(state, { x: 0, y: 0 }, dt);
      assert.equal(state.arcade.lane, 1 - lane);
      assert.equal(state.arcade.transferLane, undefined);
      assert.equal(state.health, 5);
    }
  }
  const missed = start(level);
  missed.player.x = level.track.crossovers[0] - level.track.crossoverWindow - 10;
  assert.ok(arcade.act(missed));
  assert.equal(missed.arcade.transferLane, undefined);
});

test('hitting an open gap costs health', () => {
  const state = start(NinjaWorld.generate(501, 6).cart);
  const gap = state.level.track.gaps.find(gap => gap.lane === state.arcade.lane);
  state.player.x = gap.start + 13;
  arcade.step(state, { x: 0, y: 0 }, dt);
  assert.equal(state.health, 4);
  assert.ok(state.arcade.jump > 0);
});

test('timed hops clear the whole tramway and the halfway save resumes on the rails', () => {
  for (const seed of [0, 22, 501]) {
    const levels = NinjaWorld.generate(seed, 6);
    const level = levels.cart;
    const state = start(level);
    let hops = 0;
    for (let frame = 0; frame < 2800 && state.closedExits.size && state.status === 'playing'; frame++) {
      const jumpGap = level.track.gaps.some(gap => gap.lane === state.arcade.lane &&
        gap.start - state.player.x >= 0 && gap.start - state.player.x < 30);
      const jumpBlock = level.track.blocks.some(block => block.lane === state.arcade.lane &&
        block.x - state.player.x >= 0 && block.x - state.player.x < 60);
      if ((jumpGap || jumpBlock) && !state.arcade.action && arcade.act(state)) hops++;
      arcade.step(state, { x: 0, y: 0 }, dt);
    }
    assert.ok(hops >= 5);
    assert.equal(state.health, 5);
    assert.equal(physics.nearbyExit(state)?.to, 'gate');
    assert.equal(state.checkpoint, level.track.midpoint);
    const payload = { seed, worldVersion: 6, origin: 'complete', chamber: 'cart', checkpoint: state.checkpoint };
    const restored = progress.load({ getItem: () => JSON.stringify(payload) }, NinjaWorld.generate);
    assert.deepEqual(restored.checkpoint, level.track.midpoint);
    assert.equal(arcade.create(level, { y: restored.checkpoint[1] }).lane, level.track.lanes.indexOf(restored.checkpoint[1]));
  }
});

test('the side-scrolling course keeps old halfway saves and rolls toward the dock', () => {
  const seed = 501;
  const level = NinjaWorld.generate(seed, 6).cart;
  const legacy = { seed, worldVersion: 6, chamber: 'cart', checkpoint: [162, 2360] };
  const restored = progress.load({ getItem: () => JSON.stringify(legacy) }, NinjaWorld.generate);
  assert.deepEqual(restored.checkpoint, level.track.midpoint);
  const state = start(level);
  const from = state.player.x;
  arcade.step(state, { x: -1, y: 0 }, dt);
  assert.ok(state.player.x > from);
  assert.ok(level.width > level.height);
  const exit = level.exits[0];
  assert.equal(arcade.railY(level.track, 0, exit.x), exit.y);
  assert.equal(arcade.railY(level.track, 1, exit.x), exit.y);
});

test('cart jumps buffer near landing and the finale accelerates', () => {
  const level = NinjaWorld.generate(501, 6).cart;
  const state = start(level);
  arcade.step(state, { x: 0, y: 0 }, dt);
  const openingSpeed = state.player.vx;
  assert.ok(arcade.act(state));
  assert.equal(arcade.act(state), false);
  state.arcade.jump = 0.06;
  state.arcade.action = 0.12;
  assert.ok(arcade.act(state));
  assert.equal(state.arcade.takeoffs, 1);
  for (let frame = 0; frame < 17; frame++) arcade.step(state, { x: 0, y: 0 }, dt);
  assert.equal(state.arcade.takeoffs, 2);
  assert.equal(state.arcade.queuedHop, false);
  state.player.x = 4080;
  arcade.step(state, { x: 0, y: 0 }, dt);
  assert.ok(state.player.vx > openingSpeed + 70);
});
