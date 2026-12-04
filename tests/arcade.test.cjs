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
