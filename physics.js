(function (root) {
  'use strict';

  const settings = Object.freeze({
    dt: 1 / 120, gravity: 1120, radius: 19, maxPull: 145, minPull: 9,
    power: 6.1, bounce: 0.24, floorFriction: 0.83, settleTime: 0.09,
    breakSpeed: 480
  });
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  function create(level) {
    return {
      level, player: { x: level.start[0], y: level.start[1], vx: 0, vy: 0, still: settings.settleTime },
      crates: (level.crates || []).map(crate => ({ ...crate, vx: 0, vy: 0, broken: false })),
      jumps: 0, status: 'playing'
    };
  }

  function velocity(dx, dy) {
    const pull = Math.hypot(dx, dy);
    if (pull < settings.minPull) return null;
    const scale = settings.power * Math.min(1, settings.maxPull / pull);
    return { vx: dx * scale, vy: dy * scale };
  }

  function ready(state) {
    return state.status === 'playing' && state.player.still >= settings.settleTime;
  }

  function launch(state, dx, dy) {
    const vector = velocity(dx, dy);
    if (!ready(state) || !vector) return false;
    Object.assign(state.player, vector, { still: 0 });
    state.jumps++;
    return true;
  }

  function circleContact(player, box) {
    const dx = player.x - clamp(player.x, box.x, box.x + box.w);
    const dy = player.y - clamp(player.y, box.y, box.y + box.h);
    const distance = Math.hypot(dx, dy);
    if (distance >= settings.radius) return null;
    if (distance > 0) return [dx / distance, dy / distance, settings.radius - distance];
    return [
      [-1, 0, player.x - box.x],
      [1, 0, box.x + box.w - player.x],
      [0, -1, player.y - box.y],
      [0, 1, box.y + box.h - player.y]
    ].sort((a, b) => a[2] - b[2]).map(([nx, ny, depth]) => [nx, ny, depth + settings.radius])[0];
  }

  function moveCrates(state) {
    const { dt, gravity } = settings;
    for (const crate of state.crates) {
      if (crate.broken) continue;
      const solids = [...state.level.terrain, ...state.crates.filter(other => other !== crate && !other.broken)];
      crate.vy += gravity * dt;
      for (const [axis, cross, size, crossSize, speed] of [
        ['x', 'y', 'w', 'h', 'vx'], ['y', 'x', 'h', 'w', 'vy']
      ]) {
        crate[axis] += crate[speed] * dt;
        for (const solid of solids) {
          if (crate[cross] >= solid[cross] + solid[crossSize] || crate[cross] + crate[crossSize] <= solid[cross] ||
              crate[axis] >= solid[axis] + solid[size] || crate[axis] + crate[size] <= solid[axis]) continue;
          crate[axis] = crate[speed] > 0 ? solid[axis] - crate[size] : solid[axis] + solid[size];
          if (axis === 'y' && crate.vy > 0) crate.vx *= 0.92;
          crate[speed] = 0;
        }
      }
      if (crate.y > 730) crate.broken = true;
    }
  }

  function step(state) {
    if (state.status !== 'playing') return;
    const { dt, gravity, bounce, floorFriction, breakSpeed } = settings;
    const player = state.player;
    moveCrates(state);
    player.vy += gravity * dt;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    let onGround = false;
    for (const box of [...state.level.terrain, ...state.crates]) {
      if (box.broken) continue;
      const contact = circleContact(player, box);
      if (!contact) continue;
      const [nx, ny, depth] = contact;
      const impact = -((player.vx - (box.vx || 0)) * nx + (player.vy - (box.vy || 0)) * ny);
      if (box.kind === 'brittle' && impact >= breakSpeed) {
        box.broken = true;
        player.vx *= 0.82;
        player.vy *= 0.82;
        continue;
      }
      if (box.vx !== undefined && impact > 35) box.vx -= nx * impact * 0.7;
      player.x += nx * depth;
      player.y += ny * depth;
      if (impact > 0) {
        const rebound = impact * (impact > 80 ? 1 + bounce : 1);
        player.vx += nx * rebound;
        player.vy += ny * rebound;
      }
      if (ny < -0.65 && Math.abs(player.vy) < 45) {
        onGround = true;
        player.vx *= floorFriction;
      }
    }
    if (onGround && Math.hypot(player.vx, player.vy) < 18) {
      player.still += dt;
      if (ready(state)) player.vx = 0;
    } else {
      player.still = 0;
    }
    const [goalX, goalY] = state.level.flower;
    if (Math.hypot(player.x - goalX, player.y - goalY) < settings.radius + 17) state.status = 'won';
    else if (player.y > 620 || player.x < -90 || player.x > state.level.width + 90) state.status = 'lost';
  }

  function trajectory(state, dx, dy) {
    const preview = { ...state, player: { ...state.player }, crates: state.crates.map(crate => ({ ...crate })) };
    if (!launch(preview, dx, dy)) return [];
    const points = [];
    for (let frame = 1; frame <= 180 && preview.status === 'playing'; frame++) {
      step(preview);
      if (frame % 8 === 0) points.push([preview.player.x, preview.player.y]);
      if (ready(preview)) break;
    }
    return points;
  }

  function rating(level, jumps) {
    return jumps <= level.stars[0] ? 3 : jumps <= level.stars[1] ? 2 : 1;
  }

  root.CricketPhysics = { settings, create, launch, ready, step, trajectory, rating, velocity };
})(typeof module === 'object' ? module.exports : globalThis);
