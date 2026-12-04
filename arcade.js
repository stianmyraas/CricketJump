(function (root) {
  const physics = typeof module === 'object' ? require('./physics.js').CricketPhysics : CricketPhysics;
  const ramparts = typeof module === 'object' ? require('./ramparts.js').RampartPhysics : RampartPhysics;
  const cartBuffer = 0.15;
  const cartHold = 0.19;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const wrap = (value, width) => (value % width + width) % width;
  const distanceX = (a, b, width) => wrap(a - b + width / 2, width) - width / 2;

  function create(level, player) {
    const mode = level.arcade;
    if (!mode) return undefined;
    const lane = level.track ?
      Number((player?.y ?? level.camp[1]) > (level.track.lanes[0] + level.track.lanes[1]) / 2) : undefined;
    return {
      mode, action: 0, jump: 0, lane, onRail: Boolean(level.track), angle: -Math.PI / 2, cakes: [], crumbs: [],
      ants: (level.ants || []).map(ant => ({ ...ant })), elapsed: 0,
      sling: level.slingshot ? {
        blocks: level.slingshot.blocks.map(ramparts.create),
        shot: undefined, sparks: []
      } : undefined,
      slicing: level.slicing ? { round: 0, cut: 0, burst: 0, next: 0.6, targets: [], trails: [], sparks: [] } : undefined,
      cannon: level.battery ? {
        angle: 35, speed: 400,
        armor: level.battery.bunker.armor,
        shells: [], blasts: [], dirt: makeDirt(level)
      } : undefined
    };
  }

  function prepareSection(state) {
    const { level, player } = state;
    const [x, y] = level.camp;
    if ((!level.arcade && !level.parkour) || player.x !== x || player.y !== y) return;
    const station = { x, y };
    const start = clamp(x + (x < 125 ? 110 : -110), 44, level.width - 44);
    state.sectionWalk = { station, min: Math.min(start, x) - 32, max: Math.max(start, x) + 32 };
    player.x = start;
  }

  function nearbyOutfit(state) {
    const station = state.sectionWalk?.station;
    return station && Math.abs(state.player.x - station.x) < 37 ? station : undefined;
  }

  function suitUp(state) {
    const station = nearbyOutfit(state);
    if (!station) return false;
    Object.assign(state.player, { x: station.x, vx: 0, vy: 0, still: physics.settings.settleTime });
    state.sectionWalk = undefined;
    return true;
  }

  function exitLanding(level) {
    const [exit] = level.exits;
    const min = level.track ? level.track.dock.start - 25 : 19;
    return { min, max: level.width - 19, y: exit.y };
  }

  function ageBlasts(cannon, dt) {
    for (const blast of cannon.blasts) blast.age += dt;
    cannon.blasts = cannon.blasts.filter(blast => blast.age < 0.48);
  }

  function walkSection(state, direction, dt) {
    const { player, sectionWalk } = state;
    if (state.arcade?.cannon) ageBlasts(state.arcade.cannon, dt);
    if (state.arcade?.slicing) ageSlashes(state.arcade.slicing, dt);
    if (state.arcade?.sling && !sectionWalk.station) settleRamparts(state, dt);
    if (state.arcade?.mode === 'chef') ageCrumbs(state.arcade, dt);
    if (!state.grounded) {
      const gap = sectionWalk.y - player.y;
      const travel = 410 * dt;
      if (Math.abs(gap) <= travel) {
        player.y = sectionWalk.y;
        player.still = physics.settings.settleTime;
        state.grounded = true;
      } else {
        player.y += Math.sign(gap) * travel;
      }
      return;
    }
    const pace = state.arcade?.cannon && !sectionWalk.station ? 260 : physics.settings.walkSpeed;
    const next = clamp(player.x + direction * pace * dt, sectionWalk.min, sectionWalk.max);
    player.vx = (next - player.x) / dt;
    if (Math.abs(player.vx) > 1) player.facing = Math.sign(player.vx);
    player.x = next;
  }

  function hopCart(state) {
    const { arcade: game, player } = state;
    game.onRail = false;
    game.airTime = 0;
    game.queuedHop = 0;
    game.takeoffs = (game.takeoffs || 0) + 1;
    player.vy = -530;
  }

  function canAct(state) {
    const game = state.arcade;
    if (!game || game.slicing || game.sling || state.sectionWalk || state.status !== 'playing' || state.closedExits.size === 0 && state.grounded) return false;
    return game.mode === 'cart' ? game.onRail || game.airTime > 0.23 && !game.queuedHop : !game.action;
  }

  function act(state, target) {
    const game = state.arcade;
    if (!canAct(state)) return false;
    if (game.mode === 'cart') {
      if (game.onRail) hopCart(state);
      else game.queuedHop = cartBuffer;
      return true;
    }
    if (game.mode === 'cannon') {
      const cannon = game.cannon;
      cannon.shells.push({ angle: cannon.angle, speed: cannon.speed, age: 0 });
      game.action = 0.55;
      return true;
    }
    if (game.mode === 'chef') {
      const { player, level } = state;
      const dx = target ? distanceX(target[0], player.x, level.width) : Math.cos(game.angle);
      const dy = target ? distanceX(target[1], player.y, level.height - 256) : Math.sin(game.angle);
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
    const { player } = state;
    state.sectionWalk = exitLanding(state.level);
    state.grounded = Math.abs(player.y - exit.y) < 2;
    if (state.grounded) player.y = exit.y;
    Object.assign(player, { vx: 0, vy: 0, still: state.grounded ? physics.settings.settleTime : 0 });
    state.closedExits.delete(exit);
    state.arcade.cue = 'clear';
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

  function hasRail(track, lane, x) {
    if (!lane) return track.upper.some(([start, end]) => x >= start && x <= end);
    return !track.gaps.some(gap => x >= gap.start + 7 && x < gap.end - 7);
  }

  function landCart(state, lane) {
    const { arcade: game, level: { track }, player } = state;
    game.lane = lane;
    game.onRail = true;
    game.landing = 0.18;
    player.y = railY(track, lane, player.x);
    player.vy = 0;
    if (game.queuedHop > 0) hopCart(state);
  }

  function rideCart(state, input, dt, exit) {
    const { player, arcade: game, level: { track } } = state;
    game.landing = Math.max(0, (game.landing || 0) - dt);
    game.queuedHop = Math.max(0, (game.queuedHop || 0) - dt);
    const oldX = player.x;
    const oldY = player.y;
    const slope = railY(track, game.lane, oldX + 18) - railY(track, game.lane, oldX - 18);
    const pace = 240 + clamp((oldX - 800) / 650, 0, 1) * 26 + clamp((oldX - 4000) / 1500, 0, 1) * 60;
    if (game.onRail || !player.vx) {
      const target = pace + clamp(slope * 4, -25, 31);
      player.vx = player.vx ? player.vx + (target - player.vx) * 3 * dt : target;
    }
    player.x += player.vx * dt;
    if (oldX < track.midpoint[0] && player.x >= track.midpoint[0]) state.checkpoint = track.midpoint;

    if (game.onRail && hasRail(track, game.lane, player.x)) {
      player.y = railY(track, game.lane, player.x);
    } else {
      if (game.onRail) game.airTime = 0;
      game.onRail = false;
      game.airTime += dt;
      player.vy += (input.hold && player.vy < 0 && game.airTime < cartHold ? 480 : 1450) * dt;
      player.y += player.vy * dt;
      if (player.vy >= 0) {
        for (const lane of [0, 1]) {
          const floor = railY(track, lane, player.x);
          if (oldY <= railY(track, lane, oldX) + 0.5 && player.y >= floor && hasRail(track, lane, player.x)) {
            landCart(state, lane);
            break;
          }
        }
      }
    }
    if (player.y > railY(track, 1, player.x) + 91) {
      if (physics.damage(state, 'rail', true) && state.status === 'playing') {
        const gap = track.gaps.find(gap => player.x >= gap.start && player.x < gap.end);
        if (gap) player.x = gap.end + 8;
        game.queuedHop = 0;
        landCart(state, 1);
      }
    }
    for (const block of track.blocks) {
      const offset = player.y - railY(track, block.lane, player.x);
      if (Math.abs(player.x - block.x) < 21 && offset > -25 && offset < 13 &&
          physics.damage(state, 'timber') && state.status === 'playing' && game.onRail) {
        game.onRail = false;
        game.airTime = 0;
        player.vy = -240;
      }
    }
    if (state.status === 'playing' && player.x >= track.dock.start && game.onRail) finish(state, exit);
  }

  function blastRadius(age) {
    return craterRadius * Math.min(1, age / 0.14, (0.48 - age) / 0.12);
  }

  const dirtSize = 9;
  const craterRadius = 74;

  function makeDirt(level) {
    const columns = Math.ceil(level.width / dirtSize);
    const rows = Math.ceil(level.height / dirtSize);
    return Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, column) => {
      const x = column * dirtSize;
      const hill = Math.max(0, 1 - Math.abs(x - 670) / 410);
      const berm = Math.max(0, 1 - Math.abs(x - 1170) / 53);
      return row * dirtSize >= 437 - (437 - level.battery.ridge) * hill - 113 * berm;
    }));
  }

  function cannonPoint(level, shot, time) {
    const [x, y] = level.battery.muzzle;
    const angle = shot.angle * Math.PI / 180;
    return [x + shot.speed * Math.cos(angle) * time,
      y - shot.speed * Math.sin(angle) * time + 210 * time * time];
  }

  function aimCannon(state, angle, speed) {
    const { cannon } = state.arcade;
    cannon.angle = clamp(angle, 15, 75);
    cannon.speed = clamp(speed, 300, 820);
  }

  function cannonImpact(state, x, y) {
    const { bunker } = state.level.battery;
    if (Math.hypot(x - bunker.x, y - bunker.y) <= bunker.radius) return 'bunker';
    if (state.arcade.cannon.dirt[Math.floor(y / dirtSize)]?.[Math.floor(x / dirtSize)]) return 'dirt';
    return undefined;
  }

  function stepCannon(state, input, dt, exit) {
    const { level, arcade: { cannon } } = state;
    if (input.x || input.y) {
      aimCannon(state, cannon.angle - (input.y || 0) * 38 * dt, cannon.speed + (input.x || 0) * 240 * dt);
    }
    ageBlasts(cannon, dt);
    for (const shell of cannon.shells) {
      const end = shell.age + dt;
      // Sample each short segment so a fast shot cannot skip a dirt tile.
      for (let t = shell.age; t < end; t = Math.min(end, t + 0.005)) {
        const [x, y] = cannonPoint(level, shell, t);
        const impact = cannonImpact(state, x, y);
        if (impact || x > level.width || y > level.height) {
          shell.done = true;
          if (!impact) break;
          cannon.blasts.push({ x, y, age: 0 });
          state.arcade.cue = impact;
          if (impact === 'bunker') cannon.armor = Math.max(0, cannon.armor - 1);
          for (let row = 0; row < cannon.dirt.length; row++) {
            for (let column = 0; column < cannon.dirt[row].length; column++) {
              if (Math.hypot((column + 0.5) * dirtSize - x, (row + 0.5) * dirtSize - y) < craterRadius) {
                cannon.dirt[row][column] = false;
              }
            }
          }
          break;
        }
      }
      shell.age = end;
    }
    cannon.shells = cannon.shells.filter(shell => !shell.done);
    if (!cannon.armor) finish(state, exit);
  }

  function ageSlashes(slicing, dt) {
    for (const mark of [...slicing.trails, ...slicing.sparks]) mark.life -= dt;
    slicing.trails = slicing.trails.filter(mark => mark.life > 0);
    slicing.sparks = slicing.sparks.filter(mark => mark.life > 0);
  }

  function slice(state, from, to) {
    const slicing = state.arcade?.slicing;
    if (!slicing || state.sectionWalk || state.status !== 'playing' ||
        slicing.round >= state.level.slicing.quotas.length) return 0;
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const lengthSquared = dx * dx + dy * dy;
    if (lengthSquared < 4) return 0;
    slicing.trails.push({ from, to, life: 0.15 });
    let hits = 0;
    slicing.targets = slicing.targets.filter(target => {
      const t = clamp(((target.x - from[0]) * dx + (target.y - from[1]) * dy) / lengthSquared, 0, 1);
      if (Math.hypot(target.x - from[0] - dx * t, target.y - from[1] - dy * t) > target.radius) return true;
      hits++;
      slicing.sparks.push({ x: target.x, y: target.y, crystal: target.crystal, life: 0.42 });
      if (target.crystal) {
        state.arcade.cue = 'crystal';
        physics.damage(state, 'shard');
      } else {
        if (state.arcade.cue !== 'crystal') state.arcade.cue = 'slice';
        slicing.cut++;
      }
      return false;
    });
    if (slicing.cut >= state.level.slicing.quotas[slicing.round] && state.status === 'playing') {
      slicing.round++;
      state.arcade.cue = 'wave';
      slicing.cut = 0;
      slicing.targets = [];
      slicing.next = 0.9;
    }
    return hits;
  }

  function stepSlicing(state, dt, exit) {
    const { arcade: { slicing }, level } = state;
    ageSlashes(slicing, dt);
    if (slicing.round >= level.slicing.quotas.length) {
      finish(state, exit);
      return;
    }
    slicing.next -= dt;
    if (slicing.next <= 0) {
      const beat = slicing.burst++ + level.slicing.offset;
      const count = slicing.round ? 4 : 3;
      const crystalSlot = (beat * 3 + 1) % count;
      for (let i = 0; i < count; i++) {
        const crystal = slicing.burst > 1 && (slicing.round > 0 || beat % 2 === 1) && i === crystalSlot;
        slicing.targets.push({ x: 62 + i * (416 / (count - 1)),
          y: level.camp[1] + 22, vx: (i === 0 ? 54 : i === count - 1 ? -54 : (beat % 2 ? -38 : 38)),
          vy: -405 - ((beat * 19 + i * 57) % 100), crystal, radius: crystal ? 19 : 23 });
      }
      slicing.next = 1.85 - slicing.round * 0.15;
    }
    for (const target of slicing.targets) {
      target.x += target.vx * dt;
      target.vy += 370 * dt;
      target.y += target.vy * dt;
    }
    slicing.targets = slicing.targets.filter(target => target.y < level.camp[1] + 40);
  }

  const slingGravity = ramparts.gravity;
  const seedRadius = 10;

  function slingReady(state) {
    return Boolean(state.status === 'playing' && state.arcade?.sling && !state.arcade.sling.shot &&
      !state.sectionWalk && state.closedExits.size);
  }

  function seedAt(shot, time) {
    return [shot.x + shot.vx * time, shot.y + shot.vy * time + slingGravity * time * time / 2];
  }

  function makeSeed(state, dx, dy) {
    if (!slingReady(state)) return undefined;
    const vector = physics.velocity(dx, dy);
    if (!vector) return undefined;
    const [x, y] = state.level.slingshot.origin;
    return { x, y, vx: vector.vx, vy: vector.vy, age: 0, life: 0, impacts: 0 };
  }

  function fireSeed(state, dx, dy) {
    const shot = makeSeed(state, dx, dy);
    if (!shot) return false;
    state.arcade.sling.shot = shot;
    return true;
  }

  function seedPreview(state, dx, dy) {
    const shot = makeSeed(state, dx, dy);
    if (!shot) return [];
    const points = [];
    for (let time = 0.03; time < 2; time += 0.025) {
      const [x, y] = seedAt(shot, time);
      if (x < 0 || x > state.level.width || y + seedRadius >= state.level.slingshot.floor) break;
      if (ramparts.seedContact(state.arcade.sling.blocks, x, y, seedRadius)) {
        points.push([x, y]);
        break;
      }
      points.push([x, y]);
    }
    return points;
  }

  function rampartSparks(sling, block) {
    sling.sparks.push({ x: block.x, y: block.y, life: 0.38 });
    if (block.hp <= 0) ramparts.wakeAbove(sling.blocks, block);
  }

  function settleRamparts(state, dt) {
    const { level, arcade: { sling } } = state;
    for (const spark of sling.sparks) spark.life -= dt;
    sling.sparks = sling.sparks.filter(spark => spark.life > 0);
    ramparts.step(sling.blocks, level.width, level.slingshot.floor, dt, block => rampartSparks(sling, block));
  }

  function stepSling(state, dt, exit) {
    const { level, arcade: { sling } } = state;
    settleRamparts(state, dt);
    const shot = sling.shot;
    if (shot) {
      shot.age += dt;
      shot.life += dt;
      const [x, y] = seedAt(shot, shot.age);
      const floor = level.slingshot.floor - seedRadius;
      const speed = { x: shot.vx, y: shot.vy + slingGravity * shot.age };
      const hit = ramparts.seedContact(sling.blocks, x, y, seedRadius);
      if (hit) {
        state.arcade.cue = hit.body.kind === 'wood' ? 'wood' : 'stone';
        const rebound = ramparts.hitSeed(hit, speed, block => rampartSparks(sling, block));
        const offset = Math.max(0, seedRadius - hit.gap) + 0.7;
        Object.assign(shot, { x: x + hit.normal.x * offset, y: y + hit.normal.y * offset,
          vx: rebound.x, vy: rebound.y, age: 0, impacts: shot.impacts + 1 });
      } else if (y >= floor && speed.y > 0) {
        Object.assign(shot, { x, y: floor - 0.1, vx: speed.x * 0.74, vy: -speed.y * 0.38,
          age: 0, impacts: shot.impacts + 1 });
        if (Math.abs(shot.vx) < 60 && Math.abs(shot.vy) < 35) sling.shot = undefined;
      }
      if (x < -20 || x > level.width + 20 || shot.life > 2.6 || shot.impacts > 10) sling.shot = undefined;
    }
    if (!sling.blocks.some(block => block.kind === 'seal' && block.hp > 0)) {
      sling.shot = undefined;
      finish(state, exit);
    }
  }

  function ageCrumbs(game, dt) {
    for (const burst of game.crumbs) burst.life -= dt;
    game.crumbs = game.crumbs.filter(burst => burst.life > 0);
  }

  function step(state, input, dt) {
    const game = state.arcade;
    if (state.sectionWalk || state.status !== 'playing' || state.closedExits.size === 0 && state.grounded) return;
    const { player, level } = state;
    const { width } = level;
    const [exit] = level.exits;
    game.elapsed += dt;
    game.action = Math.max(0, game.action - dt);
    game.jump = Math.max(0, game.jump - dt);
    state.damageGrace = Math.max(0, state.damageGrace - dt);
    state.grounded = false;
    if (game.sling) {
      stepSling(state, dt, exit);
      return;
    }
    if (game.slicing) {
      stepSlicing(state, dt, exit);
      return;
    }
    if (game.mode === 'cannon') {
      stepCannon(state, input, dt, exit);
      return;
    }
    if (game.mode === 'cart') {
      rideCart(state, input, dt, exit);
      return;
    }
    if (game.mode === 'chef') {
      ageCrumbs(game, dt);
      const minY = 160;
      const extent = level.height - minY - 96;
      const wrapY = value => minY + wrap(value - minY, extent);
      const dx = input.target && distanceX(input.target[0], player.x, width);
      const dy = input.target && distanceX(input.target[1], player.y, extent);
      const steer = input.target && Math.hypot(dx, dy) > 20;
      if (steer) game.angle = Math.atan2(dy, dx);
      else game.angle += (input.x || 0) * 3.7 * dt;
      const thrust = steer || input.y < 0;
      const damping = Math.exp(-(input.y > 0 ? 5 : 0.48) * dt);
      const power = thrust ? 325 * dt : 0;
      player.vx = (player.vx + Math.cos(game.angle) * power) * damping;
      player.vy = (player.vy + Math.sin(game.angle) * power) * damping;
      const speed = Math.hypot(player.vx, player.vy);
      if (speed > 230) {
        player.vx *= 230 / speed;
        player.vy *= 230 / speed;
      }
      player.x = wrap(player.x + player.vx * dt, width);
      player.y = wrapY(player.y + player.vy * dt);
      for (const ant of game.ants) {
        ant.heading += Math.sin(game.elapsed * 1.1 + ant.phase) * dt * 1.05;
        ant.x = wrap(ant.x + Math.cos(ant.heading) * ant.speed * dt, width);
        ant.y += Math.sin(ant.heading) * ant.speed * dt;
        if (ant.y < 170 || ant.y > level.height - 105) {
          ant.y = clamp(ant.y, 170, level.height - 105);
          ant.heading = -ant.heading;
        }
        if (Math.hypot(distanceX(ant.x, player.x, width), distanceX(ant.y, player.y, extent)) < 33) physics.damage(state, 'ant');
      }
      for (const cake of game.cakes) {
        cake.x = wrap(cake.x + cake.vx * dt, width);
        cake.y = wrapY(cake.y + cake.vy * dt);
        cake.life -= dt;
        const hit = game.ants.findIndex(ant => Math.hypot(distanceX(ant.x, cake.x, width), distanceX(ant.y, cake.y, extent)) < 28);
        if (hit >= 0) {
          const [ant] = game.ants.splice(hit, 1);
          game.crumbs.push({ x: ant.x, y: ant.y, life: 0.38 });
          game.cue = 'cake';
          cake.life = 0;
        }
      }
      game.cakes = game.cakes.filter(cake => cake.life > 0);
      if (!game.ants.length) finish(state, exit);
      return;
    }

    const skiing = game.mode === 'ski';
    const oldY = player.y;
    const steer = input.target ? clamp(distanceX(input.target[0], player.x, width) / 72, -1, 1) : input.x;
    const speed = skiing ? 265 : 192;
    player.vx += (steer * speed - player.vx) * Math.min(1, (skiing ? 4 : 7) * dt);
    player.x = wrap(player.x + player.vx * dt, width);
    if (skiing) {
      const downhill = 325 - 133 * Math.abs(player.vx) / speed;
      player.vy += (downhill - player.vy) * 3.25 * dt;
    } else {
      player.vy = game.jump ? -260 : -130;
      state.stamina = Math.min(100, state.stamina + 13 * dt);
    }
    player.y += player.vy * dt;
    for (const obstacle of level.obstacles) {
      const near = Math.hypot(distanceX(obstacle.x, player.x, width), obstacle.y - player.y) < obstacle.radius + 13;
      if (near && (!skiing || !game.jump)) physics.damage(state, skiing ? 'snow' : 'bramble');
    }
    if (state.status === 'playing') {
      const [, midpoint] = level.checkpoints;
      if (midpoint && (skiing ? oldY < midpoint[1] && player.y >= midpoint[1]
        : oldY > midpoint[1] && player.y <= midpoint[1])) state.checkpoint = midpoint;
      if (skiing ? player.y >= exit.y : player.y <= exit.y) finish(state, exit);
    }
  }

  root.OrdinaryArcade = { create, act, step, railY, canAct, hasRail, blastRadius, dirtSize, cannonPoint, cannonImpact, aimCannon, prepareSection, nearbyOutfit, suitUp, walkSection, exitLanding, slice, slingReady, fireSeed, seedAt, seedPreview };
})(typeof module === 'object' ? module.exports : globalThis);
