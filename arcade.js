(function (root) {
  const physics = typeof module === 'object' ? require('./physics.js').CricketPhysics : CricketPhysics;
  const cartFlight = 0.76;
  const cartBuffer = 0.17;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const wrap = (value, width) => (value % width + width) % width;
  const distanceX = (a, b, width) => wrap(a - b + width / 2, width) - width / 2;

  function create(level, player) {
    const mode = level.arcade;
    if (!mode) return undefined;
    const lane = level.track ?
      Number((player?.y ?? level.camp[1]) > (level.track.lanes[0] + level.track.lanes[1]) / 2) : undefined;
    return {
      mode, action: 0, jump: 0, lane, angle: -Math.PI / 2, cakes: [],
      ants: (level.ants || []).map(ant => ({ ...ant })), elapsed: 0
    };
  }

  function hopCart(state) {
    const { arcade: game, level: { track }, player } = state;
    if (track.crossovers.some(x => Math.abs(player.x - x) <= track.crossoverWindow)) {
      game.transferLane = 1 - game.lane;
    }
    game.jump = cartFlight;
    game.action = cartFlight + 0.06;
    game.queuedHop = false;
    game.takeoffs = (game.takeoffs || 0) + 1;
  }

  function cartLift(game) {
    return game.jump ? Math.sin(game.jump / cartFlight * Math.PI) * 65 : 0;
  }

  function canAct(state) {
    const game = state.arcade;
    if (!game || state.status !== 'playing' || state.closedExits.size === 0 && state.grounded) return false;
    return game.mode === 'cart' ? game.action <= cartBuffer && !game.queuedHop : !game.action;
  }

  function act(state, target) {
    const game = state.arcade;
    if (!canAct(state)) return false;
    if (game.mode === 'cart') {
      if (!game.action) {
        hopCart(state);
        return true;
      }
      game.queuedHop = true;
      return true;
    }
    if (game.mode === 'chef') {
      const { player, level } = state;
      const dx = target ? distanceX(target[0], player.x, level.width) : Math.cos(game.angle);
      const dy = target ? target[1] - player.y : Math.sin(game.angle);
      const magnitude = Math.hypot(dx, dy);
      if (!magnitude) return false;
      game.angle = Math.atan2(dy, dx);
      game.cakes.push({ x: player.x, y: player.y, vx: dx * 420 / magnitude, vy: dy * 420 / magnitude, life: 1.6 });
      game.action = 0.26;
    } else if (game.mode === 'ski') {
      game.jump = 0.72;
      game.action = 1.05;
    } else {
      if (state.stamina < 20) return false;
      state.stamina -= 20;
      game.jump = 0.52;
      game.action = 0.65;
    }
    return true;
  }

  function finish(state, exit) {
    Object.assign(state.player, { x: exit.x, y: exit.y, vx: 0, vy: 0, still: physics.settings.settleTime });
    state.grounded = true;
    state.closedExits.delete(exit);
  }

  function railY(track, lane, x) {
    const points = track.profile;
    const next = points.findIndex(([end]) => x <= end);
    if (next <= 0) return track.lanes[lane] + (next === 0 ? points[0][1] : points.at(-1)[1]);
    const [from, before] = points[next - 1];
    const [to, after] = points[next];
    const height = track.lanes[lane] + before + (after - before) * (x - from) / (to - from);
    const { dock } = track;
    const merge = clamp((x - dock.start) / (dock.x - dock.start), 0, 1);
    return height + (dock.y - height) * merge;
  }

  function rideCart(state, dt, exit) {
    const { player, arcade: game, level: { track } } = state;
    const oldX = player.x;
    const height = railY(track, game.lane, oldX);
    if (game.transferLane === undefined) {
      player.vy = (height - player.y) * 9;
      player.y += player.vy * Math.min(dt, 1 / 9);
    } else {
      const travel = 1 - game.jump / cartFlight;
      const eased = travel * travel * (3 - 2 * travel);
      const target = railY(track, game.transferLane, oldX);
      player.vy = 0;
      player.y = height + (target - height) * eased;
    }
    const grade = railY(track, game.lane, oldX + 18) - railY(track, game.lane, oldX - 18);
    const baseSpeed = 226 + clamp((oldX - 790) / 260, 0, 1) * 29 +
      clamp((oldX - 2400) / 330, 0, 1) * 8 + clamp((oldX - 3050) / 1100, 0, 1) * 63;
    player.vx = baseSpeed + clamp(grade * 3.2, -22, 24);
    player.x += player.vx * dt;
    if (oldX < track.midpoint[0] && player.x >= track.midpoint[0]) state.checkpoint = track.midpoint;

    const missingRail = track.gaps.some(gap => gap.lane === game.lane && player.x >= gap.start + 12 && player.x < gap.end - 8);
    const hitsBlock = game.transferLane === undefined && cartLift(game) < 24 && track.blocks.some(block =>
      block.lane === game.lane && Math.abs(player.x - block.x) < 16);
    const hit = missingRail && !game.jump ? 'rail' : hitsBlock ? 'timber' : '';
    if (hit && physics.damage(state, hit) && state.status === 'playing') {
      game.jump = 0.46;
      game.action = Math.max(game.action, game.jump);
    }
    if (state.status === 'playing' && player.x >= exit.x) finish(state, exit);
  }

  function step(state, input, dt) {
    const game = state.arcade;
    if (state.status !== 'playing' || state.closedExits.size === 0 && state.grounded) return;
    const { player, level } = state;
    const { width } = level;
    const [exit] = level.exits;
    game.elapsed += dt;
    game.action = Math.max(0, game.action - dt);
    const wasAirborne = game.jump > 0;
    game.jump = Math.max(0, game.jump - dt);
    if (game.mode === 'cart') {
      const landed = wasAirborne && !game.jump;
      if (landed && game.transferLane !== undefined) {
        game.lane = game.transferLane;
        game.transferLane = undefined;
        player.y = railY(state.level.track, game.lane, player.x);
      }
      game.landing = landed ? 0.18 : Math.max(0, (game.landing || 0) - dt);
      if (game.queuedHop && !game.action) hopCart(state);
    }
    state.damageGrace = Math.max(0, state.damageGrace - dt);
    state.grounded = false;
    if (game.mode === 'cart') {
      rideCart(state, dt, exit);
      return;
    }
    const steer = input.target ? clamp(distanceX(input.target[0], player.x, width) / 72, -1, 1) : input.x;
    const speed = game.mode === 'ski' ? 247 : 192;
    const directionY = input.target ? clamp((input.target[1] - player.y) / 68, -1, 1) : input.y;
    player.vx += (steer * speed - player.vx) * Math.min(1, 7 * dt);
    player.x = wrap(player.x + player.vx * dt, width);

    if (game.mode === 'chef') {
      player.vy += (directionY * speed - player.vy) * Math.min(1, 7 * dt);
      player.y = clamp(player.y + player.vy * dt, 160, level.height - 96);
      if (Math.hypot(player.vx, player.vy) > 22) game.angle = Math.atan2(player.vy, player.vx);
      for (const ant of game.ants) {
        ant.heading += Math.sin(game.elapsed * 1.1 + ant.phase) * dt * 1.05;
        ant.x = wrap(ant.x + Math.cos(ant.heading) * ant.speed * dt, width);
        ant.y += Math.sin(ant.heading) * ant.speed * dt;
        if (ant.y < 170 || ant.y > level.height - 105) {
          ant.y = clamp(ant.y, 170, level.height - 105);
          ant.heading = -ant.heading;
        }
        if (Math.hypot(distanceX(ant.x, player.x, width), ant.y - player.y) < 33) physics.damage(state, 'ant');
      }
      for (const cake of game.cakes) {
        cake.x = wrap(cake.x + cake.vx * dt, width);
        cake.y += cake.vy * dt;
        cake.life -= dt;
        const hit = game.ants.findIndex(ant => Math.hypot(distanceX(ant.x, cake.x, width), ant.y - cake.y) < 28);
        if (hit >= 0) {
          game.ants.splice(hit, 1);
          cake.life = 0;
        }
      }
      game.cakes = game.cakes.filter(cake => cake.life > 0);
      if (!game.ants.length) finish(state, exit);
      return;
    }

    const skiing = game.mode === 'ski';
    player.vy = skiing ? 285 : game.jump ? -260 : -130;
    if (!skiing) state.stamina = Math.min(100, state.stamina + 13 * dt);
    player.y += player.vy * dt;
    for (const obstacle of level.obstacles) {
      const near = Math.hypot(distanceX(obstacle.x, player.x, width), obstacle.y - player.y) < obstacle.radius + 13;
      if (near && (!skiing || !game.jump)) physics.damage(state, skiing ? 'snow' : 'bramble');
    }
    if (state.status === 'playing' && (skiing ? player.y >= exit.y : player.y <= exit.y)) finish(state, exit);
  }

  root.OrdinaryArcade = { create, act, step, railY, cartLift, canAct };
})(typeof module === 'object' ? module.exports : globalThis);
