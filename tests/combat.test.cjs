const assert = require('node:assert/strict');
const test = require('node:test');
const { NinjaPatrol: level, NinjaSpiderHollow, CricketLevels } = require('../levels.js');
const { CricketPhysics: physics } = require('../physics.js');
const { NinjaCombat: combat } = require('../combat.js');

function start(chamber = level) {
  const state = physics.create(chamber);
  state.combat = combat.create(chamber);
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


test('hunting spider alerts, pursues, loses sight behind a shelf, and returns home', () => {
  const state = start(NinjaSpiderHollow);
  const [spider] = state.combat.creatures;
  const tickAI = () => combat.step(state, physics.settings.dt);
  assert.equal(spider.mode, 'idle');
  Object.assign(state.player, { x: 330, y: 435 });
  tickAI();
  assert.equal(spider.mode, 'alert');
  assert.equal(spider.position, spider.home);
  for (let i = 0; i < 60; i++) tickAI();
  assert.equal(spider.mode, 'chase');
  assert.ok(spider.position < spider.home);
  Object.assign(state.player, { x: 555, y: 276 });
  for (let i = 0; i < 20; i++) tickAI();
  assert.equal(spider.mode, 'chase');
  for (let i = 0; i < 105; i++) tickAI();
  assert.equal(spider.mode, 'return');
  for (let i = 0; i < 200; i++) tickAI();
  assert.equal(spider.mode, 'idle');
  assert.equal(spider.position, spider.home);
});

test('the spider follows its authored wall and ceiling route when it can see a target', () => {
  const state = start(NinjaSpiderHollow);
  const [spider] = state.combat.creatures;
  const { NinjaSpider } = require('../spider.js');
  state.level = { ...state.level, terrain: [] };
  state.combat.creatures[0] = NinjaSpider.create({ ...NinjaSpiderHollow.creatures[0], home: 570, sight: 600 });
  const hunter = state.combat.creatures[0];
  Object.assign(state.player, { x: 833, y: 65 });
  for (let i = 0; i < 420 && state.status === 'playing'; i++) combat.step(state, physics.settings.dt);
  assert.equal(hunter.y, 52);
  assert.ok(hunter.position > spider.rail[1].end);
});

test('Spider Hollow can be crossed above the hunter, but walking toward it is dangerous', () => {
  const danger = start(NinjaSpiderHollow);
  until(danger, () => danger.status === 'lost', 1);
  assert.equal(danger.hazard, 'spider');

  const bypass = start(NinjaSpiderHollow);
  for (const vector of [[32, -79], [87, -89]]) jump(bypass, ...vector);
  assert.equal(physics.nearbyExit(bypass)?.to, 'finish');
});

test('the sword can stagger the hunter and a stone shelf blocks attacks through it', () => {
  const state = start(NinjaSpiderHollow);
  const [spider] = state.combat.creatures;
  Object.assign(state.player, { x: 435, y: 435 });
  assert.ok(combat.strike(state));
  assert.ok(spider.stagger > 0);

  Object.assign(state.player, { x: 435, y: 340 });
  Object.assign(spider, { x: 470, y: 375 });
  state.level = { ...state.level, terrain: [{ x: 442, y: 348, w: 18, h: 16 }] };
  assert.deepEqual(combat.targets(state), []);
});


test('an intact strand stops a low approach and alerts the territorial spider', () => {
  const level = CricketLevels.web;
  const state = start(level);
  const [weaver] = state.combat.creatures;
  assert.equal(weaver.x, weaver.home);
  Object.assign(state.player, { x: 1408, y: 760, vx: 600, vy: 0, still: 0 });
  until(state, () => weaver.mode === 'investigate');
  assert.ok(state.player.x < 1435);
  assert.equal(state.broken.size, 0);
  for (let i = 0; i < 560; i++) combat.step(state, physics.settings.dt);
  assert.ok(weaver.x >= weaver.min);
  assert.equal(weaver.x, weaver.home);
});

test('Web Hollow supports a cut route, a root bypass, and backtracking from the east', () => {
  const { fromCamp } = require('./routes.cjs');
  const level = CricketLevels.web;

  const lower = start(level);
  for (const vector of [[128, -88], [32, -40]]) jump(lower, ...vector);
  assert.ok(combat.strike(lower));
  assert.equal(lower.combat.result, 'cut');
  assert.equal(lower.broken.size, 1);
  for (const vector of [[88, -88], [120, -56], [96, -80]]) jump(lower, ...vector);
  assert.equal(physics.nearbyExit(lower)?.to, 'well');

  const upper = start(level);
  let touchedRoot = false;
  for (const vector of fromCamp.web.well) {
    jump(upper, ...vector);
    touchedRoot ||= Boolean(upper.grip);
  }
  assert.ok(touchedRoot);
  assert.equal(upper.broken.size, 0);
  assert.equal(physics.nearbyExit(upper)?.to, 'well');

  const back = start(level);
  const arrival = level.exits.find(exit => exit.to === 'well').arrival;
  Object.assign(back.player, { x: arrival[0], y: arrival[1] });
  for (const vector of [[-32, -88], [-80, -72], [-136, -88], [-104, -64]]) jump(back, ...vector);
  assert.equal(physics.nearbyExit(back)?.to, 'roots');
});


test('territorial spider and centipede clash without the player and separate afterwards', () => {
  const state = start(CricketLevels.crossing);
  const [guard, patrol] = state.combat.creatures;
  const originalDirection = patrol.direction;
  until(state, () => Boolean(state.combat.clash));
  assert.deepEqual([state.combat.clash.guard, state.combat.clash.patrol], [guard, patrol]);
  const positions = [guard.x, patrol.x];
  for (let i = 0; i < 90; i++) tick(state);
  assert.deepEqual([guard.x, patrol.x], positions);
  until(state, () => !state.combat.clash);
  assert.equal(patrol.direction, -originalDirection);
  assert.ok(guard.retreat > 0);
  assert.ok(patrol.rematch > 0);
  assert.equal(state.status, 'playing');
});

test('Crossing Grotto can be crossed during the clash or above it, and backtracked', () => {
  const { fromCamp, crossingGrotto } = require('./routes.cjs');
  const level = CricketLevels.crossing;
  const lower = start(level);
  const [approach, across, ...onward] = crossingGrotto.lower;
  const early = start(level);
  jump(early, ...approach);
  assert.ok(physics.launch(early, ...across));
  until(early, () => early.status === 'lost');
  assert.ok(['weaver', 'centipede'].includes(early.hazard));

  jump(lower, ...approach);
  until(lower, () => Boolean(lower.combat.clash));
  assert.ok(physics.launch(lower, ...across));
  let usedOpening = false;
  until(lower, () => {
    const clash = lower.combat.clash;
    if (clash && lower.player.x > clash.guard.x && lower.player.y > 821) usedOpening = true;
    return physics.ready(lower);
  });
  assert.ok(usedOpening);
  for (const vector of onward) jump(lower, ...vector);
  assert.equal(physics.nearbyExit(lower)?.to, 'crystal');

  const upper = start(level);
  for (const vector of fromCamp.crossing.crystal) jump(upper, ...vector);
  assert.equal(physics.nearbyExit(upper)?.to, 'crystal');

  const east = level.exits.find(exit => exit.to === 'crystal').arrival;
  const reverse = start(level);
  Object.assign(reverse.player, { x: east[0], y: east[1] });
  for (const vector of crossingGrotto.reverse) jump(reverse, ...vector);
  assert.equal(physics.nearbyExit(reverse)?.to, 'web');
});


test('Crossing Grotto perch activates a checkpoint and makes the root shortcut timing meaningful', () => {
  const { crossingGrotto } = require('./routes.cjs');
  const level = CricketLevels.crossing;
  const [first, ...onward] = crossingGrotto.perch;
  const fromPerch = () => {
    const state = start(level);
    [state.player.x, state.player.y] = level.retryPerch;
    state.combat.creatures.find(creature => creature.kind === 'centipede').x = level.perchPatrolStart;
    tick(state);
    assert.equal(state.checkpoint, level.retryPerch);
    return state;
  };

  const early = fromPerch();
  assert.ok(physics.launch(early, ...first));
  until(early, () => early.status === 'lost');
  assert.equal(early.hazard, 'weaver');

  const timed = fromPerch();
  until(timed, () => Boolean(timed.combat.clash));
  const preview = physics.trajectory(timed, ...first);
  assert.deepEqual(preview.at(-1), [1748, 858, 'grip']);
  jump(timed, ...first);
  assert.equal(timed.grip, level.grips[0]);
  assert.ok(timed.gripFlash > 0);
  assert.ok(timed.food.find(food => food.x === 1748).eaten);
  for (const vector of onward) jump(timed, ...vector);
  assert.equal(physics.nearbyExit(timed)?.to, 'crystal');
});

test('the extended sword reaches a predator beyond the old range, with a clear cutoff', () => {
  const state = start();
  const [predator] = state.combat.creatures;
  predator.x = state.player.x + predator.halfWidth + 113;
  assert.deepEqual(combat.targets(state), []);
  predator.x = state.player.x + predator.halfWidth + 105;
  assert.equal(combat.targets(state)[0], predator);
  assert.ok(combat.strike(state));
  assert.ok(predator.stagger > 0);
});
