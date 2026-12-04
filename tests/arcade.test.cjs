const test = require('node:test');
const assert = require('node:assert/strict');
const { NinjaWorld } = require('../expedition.js');
const { CricketPhysics: physics } = require('../physics.js');
const { CricketProgress: progress } = require('../progress.js');
const { OrdinaryArcade: arcade } = require('../arcade.js');
const { RampartPhysics: ramparts } = require('../ramparts.js');
const dt = physics.settings.dt;
const world = NinjaWorld.generate(501, 5);

function start(level) {
  const state = physics.create(level);
  physics.enableHealth(state);
  state.arcade = arcade.create(level);
  state.closedExits = new Set(level.exits);
  return state;
}

function walkToExit(state) {
  assert.equal(physics.nearbyExit(state), undefined);
  assert.equal(arcade.act(state), false);
  const [exit] = state.level.exits;
  const direction = Math.sign(exit.x - state.player.x);
  for (let frame = 0; frame < 900 && !physics.nearbyExit(state); frame++) {
    arcade.walkSection(state, direction, dt);
  }
  return physics.nearbyExit(state);
}

test('each challenge has a gear rack that requires walking before suiting up', () => {
  const levels = NinjaWorld.generate(501, 9);
  for (const level of Object.values(levels)) {
    const state = start(level);
    arcade.prepareSection(state);
    const x = state.player.x;
    assert.equal(arcade.suitUp(state), false);
    assert.equal(arcade.act(state), false);
    if (state.arcade) arcade.step(state, { x: 0, y: 0 }, dt);
    assert.equal(state.player.x, x);
    const direction = Math.sign(level.camp[0] - x);
    for (let frame = 0; frame < 115; frame++) arcade.walkSection(state, direction, dt);
    assert.ok(arcade.suitUp(state));
    assert.deepEqual([state.player.x, state.player.y], level.camp);
    assert.ok(!state.sectionWalk);
    if (state.arcade && !state.arcade.slicing && !state.arcade.sling) assert.equal(arcade.canAct(state), true);
  }
  const cart = levels.cart;
  const resumed = physics.create(cart, cart.track.midpoint);
  arcade.prepareSection(resumed);
  assert.equal(resumed.sectionWalk, undefined);
});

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
  assert.equal(walkToExit(state)?.to, 'pantry');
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
  assert.equal(walkToExit(state)?.to, 'gate');
});

test('Kite Cricket moves upward and a charged boost reaches the surface', () => {
  const state = start(world.gate);
  state.player.y = world.gate.exits[0].y + 10;
  assert.ok(arcade.act(state));
  assert.equal(state.stamina, 80);
  for (let frame = 0; frame < 6; frame++) arcade.step(state, { x: 0, y: 0 }, dt);
  assert.equal(walkToExit(state)?.to, 'surface');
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

test('the cart lands on a higher rail only if its physical jump reaches it', () => {
  const level = NinjaWorld.generate(501, 6).cart;
  const takeoff = 1110;
  const run = hold => {
    const state = start(level);
    state.player.x = takeoff;
    state.player.y = arcade.railY(level.track, 1, takeoff);
    assert.ok(arcade.act(state));
    for (let frame = 0; frame < 140 && !state.arcade.onRail; frame++) arcade.step(state, { hold }, dt);
    assert.equal(state.health, 5);
    return state.arcade.lane;
  };
  assert.equal(run(false), 1);
  assert.equal(run(true), 0);
});

test('rolling off a broken rail drops the cart before costing health', () => {
  const state = start(NinjaWorld.generate(501, 6).cart);
  const gap = state.level.track.gaps[0];
  state.player.x = gap.start + 8;
  state.player.y = arcade.railY(state.level.track, 1, state.player.x);
  arcade.step(state, { hold: false }, dt);
  assert.equal(state.health, 5);
  assert.equal(state.arcade.onRail, false);
  for (let frame = 0; frame < 100 && state.health === 5; frame++) arcade.step(state, { hold: false }, dt);
  assert.equal(state.health, 4);
  assert.ok(state.arcade.onRail);
});

test('timed hops clear the whole tramway and the halfway save resumes on the rails', () => {
  for (const seed of [0, 22, 501]) {
    const levels = NinjaWorld.generate(seed, 6);
    const level = levels.cart;
    const state = start(level);
    let hops = 0;
    for (let frame = 0; frame < 3400 && state.closedExits.size && state.status === 'playing'; frame++) {
      const jumpGap = level.track.gaps.some(gap => gap.lane === state.arcade.lane &&
        gap.start - state.player.x >= 0 && gap.start - state.player.x < 24);
      const jumpBlock = level.track.blocks.some(block => block.lane === state.arcade.lane &&
        block.x - state.player.x >= 0 && block.x - state.player.x < 62);
      if ((jumpGap || jumpBlock) && state.arcade.onRail && arcade.act(state)) hops++;
      arcade.step(state, { x: 0, y: 0 }, dt);
    }
    assert.ok(hops >= 5);
    assert.equal(state.health, 5);
    assert.ok(state.player.x >= level.track.dock.start && state.player.x < level.track.dock.x - 57);
    assert.equal(walkToExit(state)?.to, 'gate');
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

test('a buffered jump waits for contact with the rail', () => {
  const state = start(NinjaWorld.generate(501, 6).cart);
  arcade.step(state, { hold: false }, dt);
  assert.ok(arcade.act(state));
  assert.equal(arcade.act(state), false);
  const apex = state.player.y;
  for (let frame = 0; frame < 82; frame++) arcade.step(state, { hold: false }, dt);
  assert.ok(state.player.y < apex);
  assert.ok(arcade.act(state));
  assert.equal(state.arcade.takeoffs, 1);
  for (let frame = 0; frame < 18; frame++) arcade.step(state, { hold: false }, dt);
  assert.equal(state.arcade.takeoffs, 2);
});

test('skiing accelerates downhill and carving controls speed', () => {
  const straight = start(world.frost);
  const turning = start(world.frost);
  for (let frame = 0; frame < 84; frame++) {
    arcade.step(straight, { x: 0, y: 0 }, dt);
    arcade.step(turning, { x: 1, y: 0 }, dt);
  }
  assert.ok(straight.player.vy > turning.player.vy + 80);
});

test('Chef Cricket rotates, thrusts, and coasts with momentum across the arena edge', () => {
  const state = start(world.pantry);
  state.arcade.ants = [{ x: 35, y: 600, heading: 0, phase: 0, speed: 0 }];
  for (let frame = 0; frame < 50; frame++) arcade.step(state, { x: 1, y: 0 }, dt);
  assert.ok(Math.abs(state.arcade.angle) < 0.1);
  for (let frame = 0; frame < 48; frame++) arcade.step(state, { x: 0, y: -1 }, dt);
  assert.ok(state.player.vx > 100);
  state.player.x = 535;
  for (let frame = 0; frame < 10; frame++) arcade.step(state, { x: 0, y: 0 }, dt);
  assert.ok(state.player.x < 25 && state.player.vx > 95);
});

test('version 7 Adventures place Cannon Cricket between the tramway and the kite', () => {
  const current = NinjaWorld.generate(501, 7);
  const old = NinjaWorld.generate(501, 6);
  assert.equal(current.cart.exits[0].to, 'cannon');
  assert.equal(current.cannon.exits.length, 1);
  assert.equal(current.cannon.exits[0].to, 'gate');
  assert.equal(old.cart.exits[0].to, 'gate');
});

test('Cannon Cricket craters the hill and clears the bunker to open its only exit', () => {
  for (const seed of [1, 501, 997]) {
    const state = start(NinjaWorld.generate(seed, 7).cannon);
    const { cannon } = state.arcade;
    const countDirt = () => cannon.dirt.flat().filter(Boolean).length;
    const shoot = ignoredTarget => {
      assert.ok(arcade.act(state, ignoredTarget));
      for (let frame = 0; frame < 600 && state.arcade.cannon.shells.length; frame++) arcade.step(state, {}, dt);
      assert.equal(cannon.shells.length, 0);
    };
    const originalDirt = countDirt();
    const { bunker } = state.level.battery;
    shoot([bunker.x, bunker.y]);
    assert.equal(cannon.armor, 3);
    assert.ok(countDirt() < originalDirt);
    const afterHill = countDirt();
    arcade.aimCannon(state, 45, 692);
    shoot();
    assert.ok(countDirt() < afterHill);
    assert.equal(cannon.armor, 3);
    assert.equal(physics.nearbyExit(state), undefined);
    for (const armor of [2, 1, 0]) {
      shoot();
      assert.equal(cannon.armor, armor);
    }
    assert.deepEqual([state.player.x, state.player.y], state.level.camp);
    assert.equal(walkToExit(state)?.to, 'gate');
    assert.equal(state.health, 5);
    assert.equal(start(state.level).arcade.cannon.dirt.flat().filter(Boolean).length, originalDirt);
  }
});

test('keyboard aiming adjusts the cannon trajectory and can fire without a touch target', () => {
  const state = start(NinjaWorld.generate(501, 7).cannon);
  for (let frame = 0; frame < 60; frame++) arcade.step(state, { x: -1, y: -1 }, dt);
  const { cannon } = state.arcade;
  assert.equal(Math.round(cannon.angle), 54);
  assert.equal(cannon.speed, 300);
  assert.ok(arcade.act(state));
  const [shot] = cannon.shells;
  const trajectory = arcade.cannonPoint(state.level, shot, 1);
  arcade.aimCannon(state, 75, 820);
  assert.deepEqual(arcade.cannonPoint(state.level, shot, 1), trajectory);
});


test('Spore Forge links Cannon Cricket to the kite in new Adventures', () => {
  const seed = 501;
  const current = NinjaWorld.generate(seed, 8);
  assert.equal(current.cannon.exits[0].to, 'ninja');
  assert.equal(current.ninja.exits[0].to, 'gate');
  assert.equal(NinjaWorld.generate(seed, 7).cannon.exits[0].to, 'gate');
  const payload = { seed, worldVersion: 8, chamber: 'ninja', checkpoint: current.ninja.camp };
  const restored = progress.load({ getItem: () => JSON.stringify(payload) }, NinjaWorld.generate);
  assert.equal(restored.chamber, 'ninja');
  assert.deepEqual(restored.checkpoint, current.ninja.camp);
});

test('swipes cut spores across all waves, crystals hurt, and the player walks out', () => {
  const state = start(NinjaWorld.generate(501, 8).ninja);
  const { slicing } = state.arcade;
  assert.equal(arcade.act(state), false);
  const slash = target => arcade.slice(state, [target.x - 30, target.y], [target.x + 30, target.y]);
  const crystal = { x: 450, y: 410, radius: 19, crystal: true };
  slicing.targets = [crystal];
  assert.equal(arcade.slice(state, [450, 410], [450, 410]), 0);
  assert.equal(slash(crystal), 1);
  assert.equal(state.health, 4);
  assert.equal(slicing.cut, 0);
  for (let frame = 0; frame < 3000 && !state.sectionWalk; frame++) {
    arcade.step(state, {}, dt);
    for (const pod of slicing.targets.filter(target => !target.crystal && target.y < 607)) {
      const unsafe = slicing.targets.some(target => target.crystal &&
        Math.abs(target.x - pod.x) < 55 && Math.abs(target.y - pod.y) < 22);
      if (!unsafe && slicing.targets.includes(pod)) slash(pod);
    }
  }
  assert.equal(slicing.round, 3);
  assert.equal(state.health, 4);
  assert.deepEqual([state.player.x, state.player.y], state.level.camp);
  assert.equal(walkToExit(state)?.to, 'gate');
});


test('Resin Ramparts is on the new route and can be cleared by dropping barricades', () => {
  const level = NinjaWorld.generate(501, 9).angry;
  const state = start(level);
  const { sling } = state.arcade;
  const locks = () => sling.blocks.filter(block => block.kind === 'seal' && block.hp > 0).length;
  assert.equal(NinjaWorld.generate(501, 9).ninja.exits[0].to, 'angry');
  assert.equal(NinjaWorld.generate(501, 8).ninja.exits[0].to, 'gate');
  assert.equal(arcade.fireSeed(state, 0, 0), false);
  for (let i = 0; i < 120; i++) arcade.step(state, {}, dt);
  assert.deepEqual(sling.blocks.map(block => block.y - block.h / 2), level.slingshot.blocks.map(block => block.y));

  for (const [dy, remaining] of [[17, 2], [-15, 0]]) {
    assert.ok(arcade.seedPreview(state, 100, dy).length > 2);
    assert.ok(arcade.fireSeed(state, 100, dy));
    assert.equal(arcade.fireSeed(state, 100, dy), false);
    for (let i = 0; i < 300; i++) arcade.step(state, {}, dt);
    assert.equal(locks(), remaining);
  }
  assert.equal(sling.blocks[2].hp, 2);
  assert.ok(sling.blocks[2].y - sling.blocks[2].h / 2 > level.slingshot.blocks[2].y);
  assert.ok(Math.abs(sling.blocks[9].angle) > 0.15);
  assert.ok(sling.blocks[9].x > level.slingshot.blocks[9].x + sling.blocks[9].w / 2 + 5);
  assert.deepEqual([state.player.x, state.player.y], level.camp);
  assert.equal(walkToExit(state)?.to, 'gate');
});


test('seed impacts transfer momentum and spin according to material mass and contact point', () => {
  const hit = (kind, offset) => {
    const body = ramparts.create({ x: 100, y: 100, w: 40, h: 40, kind });
    const contact = ramparts.seedContact([body], 94, 120 + offset, 10);
    const rebound = ramparts.hitSeed(contact, { x: 165, y: 0 }, () => {});
    assert.ok(rebound.x < 165);
    return body;
  };
  const wood = hit('wood', -15);
  const stone = hit('stone', -15);
  assert.ok(wood.vx > stone.vx && stone.vx > 0);
  assert.ok(wood.spin > 0);
  assert.ok(hit('wood', 15).spin < 0);
  assert.equal(wood.hp, 1);
  ramparts.step([wood], 540, 674, dt, () => {});
  assert.ok(wood.angle > 0 && wood.x > 120);
});


test('ski and kite checkpoints give a clear restart and persist in Adventure saves', () => {
  for (const seed of [1, 501, 997]) {
    const levels = NinjaWorld.generate(seed, 9);
    for (const [id, direction] of [['frost', 1], ['gate', -1]]) {
      const level = levels[id];
      const [x, y] = level.checkpoints[1];
      assert.ok(level.obstacles.every(obstacle => Math.abs(y - obstacle.y) > 142));
      const state = start(level);
      Object.assign(state.player, { x, y: y - direction * 0.5, vy: direction * 130 });
      arcade.step(state, { x: 0, y: 0 }, dt);
      assert.equal(state.checkpoint, level.checkpoints[1]);
      const save = { seed, worldVersion: 9, chamber: id, checkpoint: state.checkpoint };
      const restored = progress.load({ getItem: () => JSON.stringify(save) }, NinjaWorld.generate);
      assert.deepEqual(restored.checkpoint, [x, y]);
      state.player.y = y;
      for (let i = 0; i < 35; i++) arcade.step(state, { x: 0, y: 0 }, dt);
      assert.equal(state.health, 5);
    }
  }
});

test('the pantry’s practice ant can be hit from the starting position', () => {
  const state = start(NinjaWorld.generate(501, 9).pantry);
  assert.ok(state.arcade.ants[0].practice);
  assert.ok(arcade.act(state));
  for (let i = 0; i < 48; i++) arcade.step(state, { x: 0, y: 0 }, dt);
  assert.equal(state.arcade.ants.length, 6);
  assert.equal(state.arcade.cue, 'cake');
  assert.equal(state.health, 5);
});
