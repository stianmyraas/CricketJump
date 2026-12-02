(function (root) {
  const spider = typeof module === 'object' ? require('./spider.js').NinjaSpider : NinjaSpider;
  const settings = Object.freeze({ cost: 12, reach: 74, cooldown: 1.9, flash: 0.20, stagger: 1.55, slow: 0.18 });

  function create(level) {
    if (!level.creatures?.length) return undefined;
    return {
      facing: 1, cooldown: 0, flash: 0, result: '',
      creatures: level.creatures.map(spec => ({ ...(spec.kind === 'spider' ? spider.create(spec) : spec), stagger: 0 }))
    };
  }

  function targets(state) {
    const { x, y } = state.player;
    const { facing, creatures } = state.combat;
    return creatures.filter(creature => {
      const ahead = (creature.x - x) * facing;
      return Math.abs(creature.y - y) < 45 &&
        ahead >= -creature.halfWidth && ahead - creature.halfWidth <= settings.reach &&
        spider.sees(state.player, creature, state.level.terrain, state.broken);
    });
  }

  function canStrike(state) {
    return state.status === 'playing' && state.combat && state.combat.cooldown <= 0 && state.stamina >= settings.cost;
  }

  function reachableWeb(state) {
    return state.level.terrain.find(box => {
      if (box.kind !== 'web' || state.broken.has(box)) return false;
      const y = Math.max(box.y, Math.min(box.y + box.h, state.player.y));
      const x = box.x + box.w / 2;
      const ahead = (x - state.player.x) * state.combat.facing;
      return ahead >= 0 && ahead <= settings.reach && Math.abs(y - state.player.y) < 39 &&
        spider.sees(state.player, { x: x - state.combat.facing * box.w, y }, state.level.terrain, state.broken);
    });
  }

  function strike(state) {
    if (!canStrike(state)) return false;
    const combat = state.combat;
    state.stamina -= settings.cost;
    combat.cooldown = settings.cooldown;
    combat.flash = settings.flash;
    combat.swingFacing = combat.facing;
    const hits = targets(state);
    const web = reachableWeb(state);
    if (web) {
      state.broken.add(web);
      state.webTouched = web;
    }
    for (const creature of hits) creature.stagger = settings.stagger;
    combat.result = web ? 'cut' : hits.length ? 'staggered' : 'missed';
    return true;
  }

  function moveWeaver(creature, state, signal, speedScale, dt) {
    if (signal) {
      creature.target = Math.max(creature.min, Math.min(creature.max, signal.x + signal.w / 2));
      creature.investigate = 2.5;
    }
    creature.investigate = Math.max(0, (creature.investigate || 0) - dt);
    const { player } = state;
    const intruder = player.x >= creature.min && player.x <= creature.max &&
      Math.abs(player.y - creature.y) < 75;
    creature.mode = intruder ? 'guard' : creature.investigate ? 'investigate' : 'return';
    const target = intruder ? player.x : creature.investigate ? creature.target : creature.home;
    const delta = target - creature.x;
    if (delta) creature.direction = Math.sign(delta);
    creature.x += Math.sign(delta) * Math.min(Math.abs(delta), creature.speed * speedScale * dt);
  }

  function step(state, dt) {
    const combat = state.combat;
    if (!combat || state.status !== 'playing') return;
    const player = state.player;
    if (Math.abs(player.vx) > 16) combat.facing = Math.sign(player.vx);
    combat.cooldown = Math.max(0, combat.cooldown - dt);
    combat.flash = Math.max(0, combat.flash - dt);
    const signal = state.webTouched;
    state.webTouched = undefined;
    for (const creature of combat.creatures) {
      creature.stagger = Math.max(0, creature.stagger - dt);
      const speedScale = creature.stagger ? settings.slow : 1;
      if (creature.kind === 'spider') {
        spider.step(creature, state, dt, speedScale);
      } else if (creature.kind === 'weaver') {
        moveWeaver(creature, state, signal, speedScale, dt);
      } else {
        creature.x += creature.direction * creature.speed * speedScale * dt;
        if (creature.x <= creature.min || creature.x >= creature.max) {
          creature.x = Math.max(creature.min, Math.min(creature.max, creature.x));
          creature.direction = creature.x === creature.min ? 1 : -1;
        }
      }
      if (!creature.stagger && Math.abs(player.x - creature.x) < creature.halfWidth + 15 &&
          Math.abs(player.y - creature.y) < 28) {
        state.hazard = creature.kind;
        state.status = 'lost';
        return;
      }
    }
  }

  root.NinjaCombat = { settings, create, targets, canStrike, reachableWeb, strike, step };
})(typeof module === 'object' ? module.exports : globalThis);
