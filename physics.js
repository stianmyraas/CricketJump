(function (root) {
  'use strict';

  const materials = typeof module === 'object' ? require('./materials.js').NinjaMaterials : NinjaMaterials;
  const settings = Object.freeze({
    dt: 1 / 120, gravity: 1120, radius: 19, maxPull: 145, minPull: 9,
    power: 6.1, bounce: 0.24, floorFriction: 0.83, settleTime: 0.09,
    walkSpeed: 115, crawlSpeed: 58, crouchRadius: 11, hopPull: 39, wallLaunchMin: 25,
    maxStamina: 100, maxJumpCost: 34, restRate: 1, foodValue: 45,
    maxHealth: 5, damageGrace: 1.6, healInterval: 2.4
  });
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  function create(level, start = level.camp, stamina = settings.maxStamina) {
    return {
      level, player: { x: start[0], y: start[1], vx: 0, vy: 0, still: settings.settleTime },
      stamina, grounded: true, broken: new Set(),
      props: level.props?.map(prop => ({ ...prop, vx: 0, vy: 0, spin: 0 })), food: level.food.map(([x, y]) => ({ x, y, eaten: false })), status: 'playing'
    };
  }

  function enableHealth(state, health = settings.maxHealth) {
    state.health = Number.isInteger(health) && health > 0 ? Math.min(health, settings.maxHealth) : settings.maxHealth;
    state.safeFooting = [state.player.x, state.player.y];
    state.damageGrace = 0;
    state.healTime = 0;
  }

  function damage(state, kind, force = false) {
    if (state.health === undefined) {
      state.status = 'lost';
    } else {
      if (!force && state.damageGrace > 0) return false;
      state.health = Math.max(0, state.health - 1);
      state.healTime = 0;
      state.damageGrace = settings.damageGrace;
      if (!state.health) state.status = 'lost';
    }
    state.hazard = kind;
    return true;
  }

  function recoverFall(state) {
    damage(state, 'fall', true);
    if (state.status === 'lost') return;
    const [x, y] = state.safeFooting;
    Object.assign(state.player, { x, y, vx: 0, vy: 0, still: settings.settleTime, crouched: false });
    state.grounded = true;
    state.wall = state.grip = state.releasedGrip = undefined;
    state.stamina = Math.max(state.stamina, settings.maxJumpCost);
    state.fallRecovery = (state.fallRecovery || 0) + 1;
  }

  function velocity(dx, dy, stamina = settings.maxStamina) {
    const pull = Math.hypot(dx, dy);
    const affordable = settings.maxPull * stamina / settings.maxJumpCost;
    const strength = Math.min(pull, settings.maxPull, affordable);
    if (strength < settings.minPull) return null;
    const scale = settings.power * strength / pull;
    return { vx: dx * scale, vy: dy * scale, cost: settings.maxJumpCost * strength / settings.maxPull };
  }

  function ready(state) {
    return state.status === 'playing' && (Boolean(state.wall) || state.player.still >= settings.settleTime);
  }

  function launchVector(state, dx, dy) {
    if (state.player.crouched && !canStand(state)) return null;
    const vector = velocity(dx, dy, state.stamina);
    return vector && (!state.wall || vector.vx * state.wall.normal >= settings.wallLaunchMin) ? vector : null;
  }

  function launch(state, dx, dy, fromGround = false) {
    const vector = launchVector(state, dx, dy);
    if ((!ready(state) && !(fromGround && state.grounded && state.status === 'playing')) || !vector) return false;
    changeStance(state, false);
    const { vx, vy, cost } = vector;
    Object.assign(state.player, { vx, vy, still: 0 });
    if (vx) state.player.facing = Math.sign(vx);
    state.grounded = false;
    state.wall = undefined;
    state.releasedGrip = state.grip;
    state.grip = undefined;
    state.stamina = Math.max(0, state.stamina - cost);
    state.springUsed = false;
    state.updraftUsed = false;
    return true;
  }

  function hop(state) {
    if (!state.grounded || state.player.crouched) return false;
    return launch(state, clamp(state.player.vx / settings.power, -18, 18), -settings.hopPull, true);
  }

  function bodyRadius(player) {
    return player.crouched ? settings.crouchRadius : settings.radius;
  }

  function canStand(state) {
    const standing = { x: state.player.x, y: state.player.y - (settings.radius - settings.crouchRadius) };
    return !state.level.terrain.some(box => !state.broken.has(box) && circleContact(standing, box, settings.radius));
  }

  function changeStance(state, crouch) {
    const { player } = state;
    if (Boolean(player.crouched) === crouch || (!crouch && !canStand(state))) return;
    const foot = player.y + bodyRadius(player);
    player.crouched = crouch;
    player.y = foot - bodyRadius(player);
  }

  function circleContact(player, box, radius = bodyRadius(player)) {
    const dx = player.x - clamp(player.x, box.x, box.x + box.w);
    const dy = player.y - clamp(player.y, box.y, box.y + box.h);
    const distance = Math.hypot(dx, dy);
    if (distance >= radius) return null;
    if (distance > 0) return [dx / distance, dy / distance, radius - distance];
    return [
      [-1, 0, player.x - box.x],
      [1, 0, box.x + box.w - player.x],
      [0, -1, player.y - box.y],
      [0, 1, box.y + box.h - player.y]
    ].sort((a, b) => a[2] - b[2]).map(([nx, ny, depth]) => [nx, ny, depth + radius])[0];
  }

  function wrapAcross(state) {
    const { player, level } = state;
    if (player.x >= 0 && player.x < level.width) return false;
    const enteringFromRight = player.x < 0;
    player.x = ((player.x % level.width) + level.width) % level.width;
    state.wraps = (state.wraps || 0) + 1;

    const solids = level.terrain.filter(box => !state.broken.has(box));
    const embedded = solids.filter(box => player.y >= box.y && circleContact(player, box));
    if (!embedded.length) return true;

    const { x, y } = player;
    const radius = bodyRadius(player);
    const openings = embedded.flatMap(box => [
      { x, y: box.y - radius },
      { x: enteringFromRight ? box.x - radius : box.x + box.w + radius, y }
    ]).filter(point => point.x >= 0 && point.x < level.width &&
      !solids.some(box => circleContact(point, box, radius)) &&
      !level.hazards?.some(box => circleContact(point, box, radius)));
    const above = openings.filter(point => point.x === x).sort((a, b) => b.y - a.y);
    const safe = above[0] || openings.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    if (safe) Object.assign(player, safe);
    else [player.x, player.y] = level.camp;
    return true;
  }

  function stepProps(state, radius) {
    const { player, level } = state;
    const { dt, gravity } = settings;
    for (const prop of state.props) {
      prop.vy += gravity * dt;
      prop.x += prop.vx * dt;
      prop.y += prop.vy * dt;
      for (const box of level.terrain) {
        if (state.broken.has(box)) continue;
        const contact = circleContact(prop, box, prop.radius);
        if (!contact) continue;
        const [nx, ny, depth] = contact;
        prop.x += nx * depth;
        prop.y += ny * depth;
        const impact = -(prop.vx * nx + prop.vy * ny);
        if (impact > 0) {
          const bounce = impact > 70 ? 1.36 : 1;
          prop.vx += nx * impact * bounce;
          prop.vy += ny * impact * bounce;
        }
        if (ny < -0.7) prop.vx *= 0.976;
      }
      prop.spin += prop.vx * dt / prop.radius;
      const dx = prop.x - player.x;
      const dy = prop.y - player.y;
      const distance = Math.hypot(dx, dy);
      if (distance >= radius + prop.radius) continue;
      const nx = distance ? dx / distance : (player.facing || 1);
      const ny = distance ? dy / distance : 0;
      const overlap = radius + prop.radius - distance;
      player.x -= nx * overlap * 0.40;
      player.y -= ny * overlap * 0.40;
      prop.x += nx * overlap * 0.60;
      prop.y += ny * overlap * 0.60;
      const impact = (player.vx - prop.vx) * nx + (player.vy - prop.vy) * ny;
      if (impact > 0) {
        prop.vx += nx * impact * 0.83;
        prop.vy += ny * impact * 0.83;
        player.vx -= nx * impact * 0.43;
        player.vy -= ny * impact * 0.43;
      }
    }
  }

  function step(state, walk = 0, crouch = false) {
    if (state.status !== 'playing') return;
    const { dt, gravity, bounce, floorFriction } = settings;
    if (state.damageGrace > 0) state.damageGrace = Math.max(0, state.damageGrace - dt);
    const player = state.player;
    if (state.grip) {
      state.gripFlash = Math.max(0, (state.gripFlash || 0) - dt);
      state.stamina = Math.min(settings.maxStamina, state.stamina + settings.restRate * dt);
      return;
    }
    if (state.grounded) changeStance(state, crouch);
    const radius = bodyRadius(player);
    const heldWall = state.wall;
    let wall = heldWall;
    if (heldWall) player.vy = heldWall.material.slide;
    if (walk && state.grounded) {
      player.facing = Math.sign(walk);
      player.vx = walk * (player.crouched ? settings.crawlSpeed : settings.walkSpeed);
    }
    const previousX = player.x;
    const previousFoot = player.y + radius;
    const draft = state.level.updraft;
    state.inUpdraft = Boolean(draft && player.x >= draft.x && player.x < draft.x + draft.w &&
      player.y >= draft.y && player.y < draft.y + draft.h);
    if (state.inUpdraft) {
      state.updraftUsed = true;
      player.vy = Math.max(-draft.maxRise, player.vy + (gravity - draft.lift) * dt);
      player.vx += draft.drift * dt;
    } else {
      if (!heldWall) player.vy += gravity * dt;
      const shaft = state.level.shaft;
      if (shaft && player.x >= shaft.left && player.x <= shaft.right &&
          player.y >= shaft.top && player.y < shaft.bottom) {
        player.vy = Math.min(player.vy, shaft.fallSpeed);
      }
    }
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    const wrapped = wrapAcross(state);
    if (wrapped) wall = undefined;
    let onGround = false;
    const spring = state.level.spring;
    const foot = player.y + radius;
    if (!wrapped && spring && player.vy > 0 && previousFoot <= spring.y && foot >= spring.y) {
      const fraction = (spring.y - previousFoot) / (foot - previousFoot);
      const crossingX = previousX + (player.x - previousX) * fraction;
      if (crossingX >= spring.x && crossingX <= spring.x + spring.w) {
        player.y = spring.y - radius;
        if (state.springUsed) {
          player.vy = 0;
          player.vx *= floorFriction;
          onGround = true;
        } else {
          player.vy = -spring.speed;
          player.vx *= 0.88;
          state.springUsed = true;
          state.springFlash = 0.28;
        }
      }
    }
    if (state.springFlash > 0) state.springFlash -= dt;
    if (state.fracture?.life > 0) state.fracture = { ...state.fracture, life: state.fracture.life - dt };
    for (const box of state.level.terrain) {
      if (state.broken.has(box)) continue;
      const contact = circleContact(player, box);
      if (!contact) continue;
      const [nx, ny, depth] = contact;
      const impact = -(player.vx * nx + player.vy * ny);
      if (box.kind === 'web') {
        state.webTouched = box;
        player.x += nx * depth;
        player.y += ny * depth;
        player.vx *= 0.12;
        player.vy *= 0.55;
        continue;
      }
      const material = materials[box.material];
      if (material?.slide != null && Math.abs(nx) > 0.97 && impact > 0 && !onGround) {
        player.x += nx * depth;
        player.vx = 0;
        player.vy = material.slide;
        wall = { box, material, normal: Math.sign(nx) };
        continue;
      }
      if (box.kind === 'barrier' && Math.abs(nx) > 0.65 && impact >= box.threshold) {
        state.broken.add(box);
        state.fracture = { x: player.x + nx * -radius, y: player.y, life: 0.34 };
        player.vx *= 0.81;
        continue;
      }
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
    if (state.props?.length) stepProps(state, radius);
    const released = state.releasedGrip;
    if (released && Math.hypot(player.x - released.x, player.y - released.y) > released.radius) {
      state.releasedGrip = undefined;
    }
    if (!onGround) {
      const grip = state.level.grips?.find(candidate => candidate !== released &&
        Math.hypot(player.x - candidate.x, player.y - candidate.y) <= candidate.radius);
      if (grip) {
        state.grip = grip;
        state.gripFlash = 0.24;
        Object.assign(player, { x: grip.x, y: grip.y, vx: 0, vy: 0, still: settings.settleTime });
        onGround = true;
      }
    }
    state.grounded = onGround && !state.grip;
    state.wall = !onGround && wall && player.y >= wall.box.y && player.y < wall.box.y + wall.box.h
      ? wall : undefined;
    if (state.wall && state.level.parkour) {
      state.stamina = Math.min(settings.maxStamina, state.stamina + 22 * dt);
    }
    if (onGround && Math.hypot(player.vx, player.vy) < 18) {
      player.still += dt;
      if (ready(state)) player.vx = 0;
    } else {
      player.still = 0;
    }
    if (player.y > (state.level.height || 540) + 80 || player.y < -400) {
      recoverFall(state);
      return;
    }
    const hazard = state.level.hazards?.find(box => circleContact(player, box));
    if (hazard) {
      const hit = damage(state, hazard.kind);
      if (state.status === 'lost') return;
      // Surviving a hazard leaves the cricket at the surface, ready to jump clear.
      player.y = hazard.y - radius;
      player.vy = 0;
      player.vx = hit ? 0 : player.vx * floorFriction;
      player.still = settings.settleTime;
      state.grounded = true;
      state.wall = state.grip = undefined;
      if (hit) state.stamina = Math.max(state.stamina, settings.maxJumpCost);
      return;
    }
    if (state.health !== undefined && state.grounded && (!player.crouched || canStand(state)) && state.level.terrain.some(box =>
      !state.broken.has(box) && player.x >= box.x + radius && player.x <= box.x + box.w - radius &&
      Math.abs(player.y + radius - box.y) < 1)) {
      state.safeFooting = [player.x, player.y + radius - settings.radius];
    }
    if (state.level.checkpoints ? state.grounded : ready(state)) {
      const { retryPerch, checkpoint } = state.level;
      for (const beacon of state.level.checkpoints || [retryPerch, checkpoint]) {
        if (beacon && Math.hypot(player.x - beacon[0], player.y - beacon[1]) < 48) state.checkpoint = beacon;
      }
    }
    const [campX, campY] = state.level.camp;
    const resting = ready(state) && (Math.hypot(player.x - campX, player.y - campY) < 58 ||
      state.checkpoint && Math.hypot(player.x - state.checkpoint[0], player.y - state.checkpoint[1]) < 58);
    if (resting) state.stamina = Math.min(settings.maxStamina, state.stamina + settings.restRate * dt);
    if (state.health !== undefined) {
      if (resting && state.grounded && !state.damageGrace && state.health < settings.maxHealth) {
        state.healTime += dt;
        if (state.healTime >= settings.healInterval) {
          state.health++;
          state.healTime = 0;
        }
      } else {
        state.healTime = 0;
      }
    }
    for (const food of state.food) {
      if (!food.eaten && state.stamina < settings.maxStamina - 5 &&
          Math.hypot(player.x - food.x, player.y - food.y) < radius + 13) {
        food.eaten = true;
        state.stamina = Math.min(settings.maxStamina, state.stamina + settings.foodValue);
      }
    }
  }

  function nearbyExit(state, allowWalking = false) {
    if (!ready(state) && !(allowWalking && state.status === 'playing' && state.grounded)) return undefined;
    const { x, y } = state.player;
    return state.level.exits.find(exit => !state.closedExits?.has(exit) && Math.hypot(x - exit.x, y - exit.y) < 57);
  }

  function trajectory(state, dx, dy, fromGround = false) {
    const preview = { ...state, props: state.props?.map(prop => ({ ...prop })), health: undefined, broken: new Set(state.broken), player: { ...state.player }, food: state.food.map(food => ({ ...food })) };
    if (!launch(preview, dx, dy, fromGround)) return [];
    const points = [];
    for (let frame = 1; frame <= 360 && preview.status === 'playing'; frame++) {
      const hadBounce = preview.springUsed;
      const wraps = preview.wraps;
      const beforeX = preview.player.x;
      const beforeY = preview.player.y;
      const brokenBefore = preview.broken.size;
      const inUpdraft = preview.inUpdraft;
      step(preview);
      if (preview.status === 'lost') {
        points.push([preview.player.x, preview.player.y, true]);
      } else if (preview.wraps !== wraps) {
        const edge = beforeX < preview.level.width / 2 ? 1 : preview.level.width - 1;
        points.push([edge, beforeY, 'wrap'], [preview.player.x, preview.player.y, 'wrap']);
      } else if (preview.wall) {
        points.push([preview.player.x, preview.player.y, 'wall']);
      } else if (preview.grip) {
        points.push([preview.player.x, preview.player.y, 'grip']);
      } else if (!hadBounce && preview.springUsed) {
        points.push([preview.player.x, preview.player.y, 'bounce']);
      } else if (preview.broken.size > brokenBefore) {
        points.push([preview.fracture.x, preview.fracture.y, 'fracture']);
      } else if (!inUpdraft && preview.inUpdraft) {
        points.push([preview.player.x, preview.player.y, 'updraft']);
      } else if (frame % 8 === 0) {
        const point = [preview.player.x, preview.player.y];
        if (preview.inUpdraft) point.push('airflow');
        points.push(point);
      }
      if (ready(preview)) break;
    }
    return points;
  }

  root.CricketPhysics = { settings, create, enableHealth, damage, launch, ready, step, trajectory, velocity, launchVector, nearbyExit, hop };
})(typeof module === 'object' ? module.exports : globalThis);
