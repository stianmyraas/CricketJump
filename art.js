(function () {
  const palettes = {
    origin: ['#141a26', '#27313a', '#354650', '#cfb184'],
    hush: ['#111d2b', '#213c44', '#31515a', '#779696'],
    roots: ['#231c26', '#483438', '#574448', '#af8b6d'],
    well: ['#17192e', '#302745', '#4b3b62', '#a495c7'],
    crystal: ['#121b35', '#233454', '#385077', '#8bbadb'],
    flood: ['#0e212e', '#224657', '#345c6a', '#92c3cb'],
    crossing: ['#211724', '#48303b', '#5d414a', '#bb9880'],
    web: ['#171a2a', '#363247', '#4b435b', '#9f92b2'],
    gate: ['#222c30', '#414945', '#576357', '#b0b69a']
  };
  const portalColors = {
    hush: '#a6cbc5', roots: '#efbd8d', well: '#d1a9f0', crystal: '#a3dcea', gate: '#d0dfac', web: '#e4c9ee', crossing: '#ffd6a2', flood: '#a8e9fb', surface: '#ffe5a1'
  };
  const fract = value => value - Math.floor(value);
  const noise = seed => fract(Math.sin(seed * 78.233 + 9.03) * 43758.5453);

  function ellipse(ctx, x, y, rx, ry, color, angle = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fill();
  }

  function line(ctx, color, width, points) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
  }

  function glow(ctx, x, y, radius, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function scenery(ctx, camera, id, time, cameraY, width, height) {
    const [dark, wall, rock, trim] = palettes[id];
    const backdrop = ctx.createLinearGradient(0, 0, 0, height);
    backdrop.addColorStop(0, dark);
    backdrop.addColorStop(0.63, wall);
    backdrop.addColorStop(1, dark);
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);
    glow(ctx, width * 0.63 - camera * 0.25, height * 0.57, 400, trim + '24');

    for (const [depth, color, midpoint, jagged] of [
      [0.18, rock + '64', 135, 93], [0.38, dark + 'd8', 62, 103], [0.68, '#0c131c', 4, 65]
    ]) {
      const offset = camera * depth;
      const first = Math.floor(offset / 38);
      ctx.beginPath();
      ctx.moveTo(first * 38 - offset, 0);
      for (let i = first; i < first + 28; i++) {
        ctx.lineTo(i * 38 - offset, midpoint + Math.sin(i * 0.69) * 18 + noise(i + depth) * jagged);
      }
      ctx.lineTo(1026, 0);
      ctx.fillStyle = color;
      ctx.fill();
    }

    const firstDetail = Math.floor(camera * 0.45 / 54);
    for (let i = firstDetail; i < firstDetail + 20; i++) {
      const x = i * 54 - camera * 0.45;
      const y = 90 + ((noise(i * 4) * height - cameraY * 0.32) % height + height) % height;
      line(ctx, rock + '70', 1 + noise(i) * 2, [[x, y], [x - 18, y + 40], [x + 8, y + 87]]);
      if (i % 3 === 0) {
        const drift = Math.sin(time / 1700 + i) * 11;
        ellipse(ctx, x + drift, y + drift / 2, 1.7, 1.7, trim + '9c');
      }
    }

    if (id === 'roots' || id === 'gate') {
      for (let i = 0; i < 11; i++) {
        const x = i * 114 - camera * 0.62;
        const tip = 92 + noise(i + 6) * 114;
        ctx.strokeStyle = i % 2 ? '#754e47' : '#503934';
        ctx.lineWidth = 2 + noise(i) * 8;
        ctx.beginPath();
        ctx.moveTo(x + 20, 38);
        ctx.bezierCurveTo(x - 30, 91, x + 48, tip - 32, x + 12, tip);
        ctx.stroke();
        line(ctx, '#70504a', 2, [[x + 12, 89], [x - 4, 108], [x - 10, 132]]);
      }
    }
  }

  function originScenery(ctx, camera, cameraY, time, width) {
    const horizon = NinjaOrigin.surface - cameraY;
    if (horizon < 0) return;
    const sky = ctx.createLinearGradient(0, -cameraY, 0, horizon);
    sky.addColorStop(0, '#536c91');
    sky.addColorStop(1, '#e7ba80');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, horizon);
    const sun = width * 0.81 - camera * 0.12;
    glow(ctx, sun, 100 - cameraY, 105, '#fff0b389');
    ellipse(ctx, sun, 100 - cameraY, 37, 37, '#f9dfa4');
    for (const [depth, color, crest] of [[0.19, '#768780', 226], [0.38, '#5d7669', 267], [0.59, '#475e50', 299]]) {
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      for (let x = 0; x <= width + 12; x += 12) {
        const hill = (x + camera * depth) / 110;
        ctx.lineTo(x, crest - cameraY + Math.sin(hill) * 20 + Math.cos(hill * 0.46) * 14);
      }
      ctx.lineTo(width, horizon);
      ctx.fillStyle = color;
      ctx.fill();
    }
    for (let i = 0; i < 7; i++) {
      const x = (i * 183 + 95) - camera * 0.23 + Math.sin(time / 2100 + i) * 12;
      ellipse(ctx, x, 145 + noise(i) * 38 - cameraY, 6, 1.2, '#ffdfae');
    }
  }

  function dojoDetails(ctx, state, time) {
    const { outfit, floor } = NinjaOrigin;
    ctx.save();
    ctx.translate(0, floor - 870);
    ctx.fillStyle = '#262633';
    ctx.fillRect(31, 748, 479, 122);
    for (const x of [42, 197, 350, 491]) {
      ctx.fillStyle = '#664839';
      ctx.fillRect(x, 747, 14, 123);
      ctx.fillStyle = '#967050';
      ctx.fillRect(x + 2, 747, 3, 123);
    }
    ctx.fillStyle = '#82583d';
    ctx.fillRect(31, 744, 479, 13);
    for (const x of [84, 291, 483]) lantern(ctx, x, 802, time);
    ctx.restore();
    const { x, y } = outfit;
    line(ctx, '#ae7951', 4, [[x - 24, y + 18], [x + 24, y + 18]]);
    line(ctx, '#976543', 4, [[x, y + 17], [x, y - 25]]);
    if (!state.player.suited) {
      glow(ctx, x, y - 9, 100, '#f5b5656d');
      ctx.fillStyle = '#ad7355';
      ctx.fillRect(x - 13, y - 16, 26, 29);
      line(ctx, '#d15058', 5, [[x - 15, y - 20], [x + 16, y - 20], [x + 23, y - 11]]);
      line(ctx, '#efd0a4', 4, [[x - 8, y - 15], [x, y + 9], [x + 8, y - 15]]);
    }
  }

  function deepShaft(ctx, cameraY, height, time) {
    const { left, right, top, bottom } = NinjaOrigin.shaft;
    const rim = ctx.createLinearGradient(0, top, 0, bottom);
    rim.addColorStop(0, '#414749');
    rim.addColorStop(0.38, '#182638');
    rim.addColorStop(0.83, '#111827');
    rim.addColorStop(1, '#44332f');
    ctx.fillStyle = rim;
    ctx.fillRect(left, top, right - left, bottom - top);
    const first = Math.max(1, Math.floor((cameraY - top) / 100));
    for (let i = first; top + i * 100 < Math.min(bottom, cameraY + height + 100); i++) {
      const y = top + i * 100;
      const side = i % 2 ? left : right;
      const dir = i % 2 ? 1 : -1;
      line(ctx, '#6c626473', 4, [[side, y - 24], [side + dir * (20 + noise(i) * 24), y + 8], [side + dir * 10, y + 48]]);
      if (i % 5 === 0) glow(ctx, side + dir * 18, y, 56, '#a7cae752');
      if (i % 3 !== 0) {
        const drift = (time / 85 + i * 19) % 65;
        ellipse(ctx, left + 45 + noise(i + 12) * 150, y + drift, 1.3, 3.6, '#bdd7dd87');
      }
    }
  }

  function terrain(ctx, box, theme) {
    const { x, y, w, h, kind } = box;
    const [dark, , rock, trim] = theme;
    const gradient = ctx.createLinearGradient(0, y, 0, y + Math.min(h, 155));
    gradient.addColorStop(0, rock);
    gradient.addColorStop(1, dark);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, kind ? [5, 6, 10, 12] : [8, 7, 2, 2]);
    ctx.fill();
    line(ctx, trim + '9c', 2, [[x + 7, y + 1], [x + w - 7, y + 1]]);
    for (let dx = 14; dx < w - 10; dx += 23) {
      const n = noise((x + dx) * 0.21 + y);
      const dy = 7 + n * Math.min(40, h - 10);
      line(ctx, trim + '2e', 1.5, [[x + dx - 5, y + dy + 3], [x + dx, y + dy], [x + dx + 8, y + dy + 2]]);
    }
  }

  function mushroom(ctx, x, y, size, color) {
    line(ctx, '#aaa6aa', Math.max(1, size * 0.2), [[x, y], [x + size * 0.2, y - size]]);
    ellipse(ctx, x + size * 0.2, y - size, size * 0.64, size * 0.26, color, -0.16);
    ellipse(ctx, x + size * 0.03, y - size * 1.07, size * 0.10, size * 0.06, '#fff8edaa');
  }

  function crystals(ctx, x, y, size, color) {
    for (let i = 0; i < 3; i++) {
      const height = size * [0.62, 1, 0.76][i];
      const left = x + i * size * 0.22;
      const tip = left + (i - 0.6) * size * 0.24;
      ctx.fillStyle = i === 1 ? color : color + '99';
      ctx.beginPath();
      ctx.moveTo(left - size * 0.09, y);
      ctx.lineTo(tip - size * 0.09, y - height * 0.79);
      ctx.lineTo(tip, y - height);
      ctx.lineTo(tip + size * 0.15, y - height * 0.77);
      ctx.lineTo(left + size * 0.18, y);
      ctx.fill();
      line(ctx, '#f4f9fc66', 1, [[tip, y - height], [left + size * 0.04, y - 2]]);
    }
  }

  function portal(ctx, exit, time, active, title) {
    const { x, y, to } = exit;
    const color = portalColors[to] || '#f4d7a0';
    const surface = to === 'surface';
    glow(ctx, x, y - 9, surface ? 119 : 68, color + (active ? '80' : '39'));
    ctx.beginPath();
    ctx.moveTo(x - 32, y + 18);
    ctx.lineTo(x - 32, y - 9);
    ctx.bezierCurveTo(x - 32, y - 59, x + 32, y - 59, x + 32, y - 9);
    ctx.lineTo(x + 32, y + 18);
    ctx.closePath();
    const mist = ctx.createLinearGradient(x, y - 50, x, y + 18);
    mist.addColorStop(0, surface ? color : '#0d1523');
    mist.addColorStop(1, surface ? '#b5af77' : color + '42');
    ctx.fillStyle = mist;
    ctx.fill();
    ctx.strokeStyle = color + (active ? 'ff' : 'ae');
    ctx.lineWidth = 3;
    ctx.stroke();
    ellipse(ctx, x, y - 27 + Math.sin(time / 650) * 2, 3, 6, color);
    if (exit.link && !active) return;
    ctx.font = 'bold 15px system-ui';
    ctx.textAlign = 'center';
    const labelWidth = ctx.measureText(title).width + 18;
    ctx.fillStyle = '#0c131dee';
    ctx.beginPath();
    ctx.roundRect(x - labelWidth / 2, y - 76, labelWidth, 23, 6);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillText(title, x, y - 60);
    if (exit.note) {
      ctx.font = '12px system-ui';
      ctx.fillStyle = '#f0ddaf';
      ctx.fillText(exit.note, x, y - 83);
    }
  }

  function lantern(ctx, x, y, time) {
    const pulse = Math.sin(time / 430) * 4;
    glow(ctx, x, y - 6, 75 + pulse, '#ffcb6a66');
    line(ctx, '#665646', 3, [[x, y + 18], [x, y - 23], [x - 11, y - 23]]);
    ctx.fillStyle = '#f3cd7c';
    ctx.fillRect(x - 17, y - 21, 12, 14);
    line(ctx, '#af834d', 2, [[x - 17, y - 7], [x - 5, y - 7]]);
  }

  function slingerVest(ctx, x, y) {
    ellipse(ctx, x, y, 16, 9, '#b85d32', -0.18);
    line(ctx, '#e89150', 3, [[x - 12, y - 3], [x - 3, y - 7], [x + 9, y - 7]]);
    line(ctx, '#653b2c', 4, [[x - 6, y - 7], [x + 4, y + 7]]);
    ellipse(ctx, x + 6, y + 5, 5, 4, '#633b29');
    ellipse(ctx, x + 5, y + 3, 2, 2, '#ffd182');
  }

  function slingerCap(ctx, x, y) {
    ellipse(ctx, x, y, 12, 7, '#754530', 0.08);
    ellipse(ctx, x - 3, y - 2, 6, 3, '#bd7846', -0.25);
    line(ctx, '#d68b4e', 3, [[x - 10, y + 2], [x + 6, y + 4], [x + 15, y + 3]]);
  }

  function cricket(ctx, player, pose, time, outfit = true, parkour = false) {
    const suited = outfit === true;
    const slinger = outfit === 'slinger';
    const airborne = pose === 'air';
    const crawling = player.crouched && pose === 'walk';
    const walking = pose === 'walk';
    const squash = player.crouched ? 0.56 : pose === 'aim' ? 0.83 : pose === 'land' ? 0.88 : 1;
    const facing = player.facing || (player.vx < -16 ? -1 : 1);
    const stride = walking ? time / (crawling ? 97 : 69) : 0;
    const sweep = Math.sin(stride) * (crawling ? 6 : 10);
    const bob = walking ? -Math.abs(Math.sin(stride)) * (crawling ? 1.5 : 3.5) : 0;
    ctx.save();
    ctx.translate(player.x, player.y + bob + (player.crouched ? 1 : (1 - squash) * 17));
    ctx.rotate(airborne ? Math.max(-0.5, Math.min(0.5, player.vy / 1100)) * facing : 0);
    ctx.scale(facing * (player.crouched ? 1.05 : 1), squash);
    if (walking) {
      const lift = Math.max(0, Math.cos(stride)) * 5;
      const otherLift = Math.max(0, -Math.cos(stride)) * 5;
      line(ctx, '#1d412e', 4, [[-6, 6], [-15 - sweep * 0.5, 11], [-23 - sweep, 16 - otherLift]]);
      line(ctx, '#416847', 5, [[-10, 4], [-19 + sweep * 0.5, 2], [-18 + sweep, 16 - lift]]);
      line(ctx, '#355a39', 4, [[6, 8], [11 - sweep * 0.4, 13], [18 - sweep, 17 - otherLift]]);
    } else {
      line(ctx, '#284b2e', 5, [[-10, 4], [-20, airborne ? 7 : -2], [-11, 15], [-24, 17]]);
      if (pose === 'grip') line(ctx, '#284b2e', 4, [[5, 7], [19, -2], [12, -14]]);
      else line(ctx, '#284b2e', 4, [[5, 8], [9, 16], [17, 16]]);
    }
    ellipse(ctx, -4, 0, 19, 12, '#315a34', -0.12);
    ellipse(ctx, -6, -2, 17, 9, '#75a744', -0.18);
    ellipse(ctx, -9, -2, 12, 5, '#aaca58', -0.25);
    line(ctx, '#456c37', 1.4, [[-18, 2], [-8, -3], [2, -5]]);
    if (suited) {
      line(ctx, '#1b2639', 8, [[-20, 4], [3, -11]]);
      line(ctx, '#d2b18a', 2, [[-20, 4], [-15, 1]]);
      ellipse(ctx, -5, 3, 14, 8, '#223047', -0.15);
    }
    if (slinger) slingerVest(ctx, -6, 1);
    if (parkour) {
      ellipse(ctx, -6, 2, 13, 8, '#bc7750', -0.17);
      line(ctx, '#f1c18a', 3, [[-13, -5], [-7, 7], [-1, 6]]);
    }
    ellipse(ctx, 11, -6, 11, 12, suited ? '#202d42' : '#648847');
    ellipse(ctx, 13, -8, 8.5, 4.3, '#a6cb66');
    ellipse(ctx, 16, -8, 3.5, 3.4, '#fff6cd');
    ellipse(ctx, 17, -8, 1.7, 2.6, '#202b38');
    if (suited) {
      line(ctx, '#bb5156', 4, [[2, -13], [14, -15], [20, -13]]);
      line(ctx, '#bb5156', 3, [[4, -12], [-9, -15], [-22, -10 + (airborne ? -4 : 0)]]);
    }
    if (slinger) slingerCap(ctx, 12, -16);
    if (parkour) line(ctx, '#e0ab72', 3, [[4, -13], [16, -15], [22, -13]]);
    line(ctx, '#6c8d53', 2, [[11, -16], [13, -24], [21, -29]]);
    line(ctx, '#6c8d53', 2, [[7, -16], [5, -23], [1, -28]]);
    ctx.restore();
  }

  function hazard(ctx, box, time, camera) {
    const { x, y, w, h, kind } = box;
    if (kind === 'spikes') {
      ctx.fillStyle = '#782f45';
      ctx.fillRect(x, y + h - 4, w, 9);
      const count = Math.ceil(w / 17);
      for (let i = 0; i < count; i++) {
        const left = x + i * w / count;
        if (left < camera - 20 || left > camera + 960) continue;
        const right = left + w / count;
        ctx.beginPath();
        ctx.moveTo(left, y + h);
        ctx.lineTo(left + (right - left) * 0.62, y);
        ctx.lineTo(right, y + h);
        ctx.fillStyle = i % 2 ? '#eaa195' : '#d67b89';
        ctx.fill();
      }
      return;
    }
    const liquid = ctx.createLinearGradient(0, y, 0, y + h);
    liquid.addColorStop(0, kind === 'water' ? '#75cada' : '#9ab86b');
    liquid.addColorStop(0.15, kind === 'water' ? '#315f74' : '#506440');
    liquid.addColorStop(1, '#192732');
    ctx.fillStyle = liquid;
    ctx.fillRect(x, y, w, h);
    for (let offset = 10; offset < w - 5; offset += 22) {
      const pulse = (time / 60 + offset) % 19;
      ellipse(ctx, x + offset, y - pulse, 2 + pulse * 0.12, 2, '#d5e9a256');
    }
  }

  function checkpointMarker(ctx, beacon, active, time) {
    if (!beacon) return;
    const [x, y] = beacon;
    const color = active ? '#aef7ed' : '#578f9e';
    glow(ctx, x, y - 5, active ? 49 + Math.sin(time / 330) * 3 : 28, color + '56');
    line(ctx, '#35454d', 4, [[x, y + 18], [x, y - 17]]);
    ellipse(ctx, x, y - 15, 6, 8, color);
    ellipse(ctx, x, y - 17, 2, 3, '#eafffb');
  }

  function springMushroom(ctx, spring, flash, time) {
    const { x, y, w } = spring;
    const middle = x + w / 2;
    const squash = flash > 0.18 ? 6 : 0;
    const capY = y + squash;
    glow(ctx, middle, y - 4, 91 + Math.sin(time / 440) * 7, flash > 0 ? '#bfffd8b5' : '#9bf0be61');
    line(ctx, '#c2b78e', 13, [[middle - 5, y + 47], [middle + 5, y + 27], [middle, capY + 9]]);
    ellipse(ctx, middle, capY + 6, w / 2, 12, flash > 0 ? '#d0ffe2' : '#83d6ae');
    ellipse(ctx, middle, capY + 12, w * 0.43, 5, '#426c60');
    for (const offset of [-25, -13, 5, 22]) {
      ellipse(ctx, middle + offset, capY + 2 + Math.abs(offset) * 0.08, 3, 2, '#f0fff1');
    }
  }

  function crystalBarrier(ctx, box) {
    const { x, y, w, h } = box;
    const center = x + w / 2;
    glow(ctx, center, y + h / 2, 52, '#ffd58052');
    ctx.fillStyle = '#ad754a';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, [7, 4, 2, 2]);
    ctx.fill();
    ctx.fillStyle = '#e5b775';
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 10);
    ctx.lineTo(center, y);
    ctx.lineTo(x + w - 4, y + 13);
    ctx.lineTo(x + w - 4, y + h - 5);
    ctx.lineTo(x + 4, y + h - 5);
    ctx.closePath();
    ctx.fill();
    line(ctx, '#704540', 2.5, [[center + 2, y + 5], [center - 5, y + h * 0.31],
      [center + 6, y + h * 0.46], [center - 3, y + h * 0.64], [center + 5, y + h - 6]]);
    line(ctx, '#fff0b8', 1.5, [[x + 5, y + 17], [x + 5, y + h * 0.42]]);
  }

  function crystalFragments(ctx, fracture) {
    if (!(fracture?.life > 0)) return;
    const { x, y, life } = fracture;
    const age = (0.34 - life) / 0.34;
    ctx.save();
    ctx.globalAlpha = life / 0.34;
    for (let i = 0; i < 9; i++) {
      const angle = i * Math.PI * 2 / 9;
      const distance = (18 + i * 2) * age;
      ellipse(ctx, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance + 19 * age * age,
        2.8, 1.2, '#ffe1aa', angle);
    }
    ctx.restore();
  }

  function updraft(ctx, draft, time, active) {
    const { x, y, w, h } = draft;
    const center = x + w / 2;
    const plume = ctx.createLinearGradient(0, y, 0, y + h);
    plume.addColorStop(0, '#d0eddd00');
    plume.addColorStop(0.26, active ? '#c4ebd35a' : '#c4ebd32f');
    plume.addColorStop(0.75, '#d0eddd26');
    plume.addColorStop(1, '#d0eddd08');
    ctx.fillStyle = plume;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w * 0.88, y + h);
    ctx.lineTo(x + w * 0.12, y + h);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 13; i++) {
      const travel = (time * (0.085 + (i % 3) * 0.035) + i * 37) % h;
      const px = x + 10 + ((i * 29) % (w - 20)) + Math.sin(travel / 22 + i) * 4;
      const py = y + h - travel;
      line(ctx, i % 3 ? '#d9f4e47a' : '#f6e9be9e', 1.6, [[px - 2, py + 10], [px, py + 4], [px + 2, py]]);
    }
    for (const offset of [64, 132]) {
      line(ctx, '#e8f6d8d2', 2, [[center - 7, y + offset + 6], [center, y + offset], [center + 7, y + offset + 6]]);
    }
  }

  function hangingRoot(ctx, grip, active, time) {
    const { x, y, radius } = grip;
    const seed = noise(x);
    ctx.strokeStyle = '#603d38';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 46 * seed, 18);
    ctx.bezierCurveTo(x + 46, y * 0.25, x - 39, y - 49, x, y - 7);
    ctx.stroke();
    ctx.strokeStyle = '#ad795b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 46 * seed + 3, 23);
    ctx.bezierCurveTo(x + 47, y * 0.27, x - 34, y - 50, x + 1, y - 7);
    ctx.stroke();
    const pulse = Math.sin(time / 570 + seed * 4) * 2;
    glow(ctx, x, y, active ? 58 : 37 + pulse, active ? '#daf8a787' : '#c9f28c58');
    ctx.strokeStyle = active ? '#f0ffbfb9' : '#d3eea27d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ellipse(ctx, x, y - 8, 9, 4, '#d9eca0', -0.45);
    ellipse(ctx, x + 3, y - 9, 4, 2, '#f5ffcb', -0.45);
  }

  function drawCentipede(ctx, creature, time) {
    const { x, y, direction, halfWidth, stagger } = creature;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(direction, 1);
    const pace = stagger ? 0.014 : 0.085;
    for (let i = 0; i < 10; i++) {
      const px = -halfWidth + 9 + i * (2 * halfWidth - 28) / 9;
      const py = Math.sin(x * pace + i * 0.8) * 3;
      const stride = Math.sin(time / (stagger ? 160 : 68) + i * 1.4) * (stagger ? 3 : 7);
      line(ctx, '#db8847', 2.5, [[px - 3, py + 2], [px + stride, py + 12], [px + stride + 5, 20]]);
      ellipse(ctx, px, py, 10.5, 9.5, i % 2 ? '#a65239' : '#c66c43');
      ellipse(ctx, px + 1, py - 3, 7, 2.3, '#ecaa65');
    }
    const head = halfWidth - 13;
    ellipse(ctx, head, -2, 14, 11, '#702e36');
    ellipse(ctx, head + 6, -5, 2.8, 3, '#ffe3a5');
    line(ctx, '#edaa62', 2, [[head + 7, -10], [head + 13, -19], [head + 22, -24]]);
    line(ctx, '#c87850', 2, [[head + 2, -11], [head + 7, -24], [head + 15, -28]]);
    ctx.restore();
    if (stagger) {
      glow(ctx, x, y - 12, 45, '#fce4a74d');
      for (let i = 0; i < 3; i++) {
        const angle = time / 160 + i * Math.PI * 2 / 3;
        ellipse(ctx, x + Math.cos(angle) * 25, y - 25 + Math.sin(angle) * 5, 3, 3, '#fff0b6');
      }
    }
  }

  function drawSpider(ctx, spider, time) {
    const { x, y, angle, direction, mode, stagger } = spider;
    const alert = ['alert', 'chase', 'guard', 'investigate'].includes(mode);
    if (alert || stagger) glow(ctx, x, y, 49, stagger ? '#ffe0a25e' : '#ff645b56');
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(direction, 1);
    for (let i = 0; i < 4; i++) {
      const anchor = -13 + i * 7;
      const stride = Math.sin(time / (mode === 'chase' ? 52 : 115) + i * 2) * (stagger || mode === 'idle' ? 2 : 6);
      for (const side of [-1, 1]) {
        line(ctx, '#ad746f', 2.8, [[anchor, side * 5], [anchor + (i - 1.5) * 5, side * 15],
          [anchor + stride + (i - 1.5) * 8, side * 19]]);
      }
    }
    ellipse(ctx, -9, 0, 16, 11, '#453346');
    ellipse(ctx, -13, -3, 8, 3, '#885163');
    ellipse(ctx, 11, 0, 9, 8, '#644453');
    for (const eye of [-4, 4]) ellipse(ctx, 16, eye, 2.4, 2.4, alert ? '#ff9a80' : '#f2cb9a');
    ctx.restore();
  }

  function drawClash(ctx, clash, time) {
    const x = (clash.guard.x + clash.patrol.x) / 2;
    const y = (clash.guard.y + clash.patrol.y) / 2;
    glow(ctx, x, y - 6, 80, '#f4ba855e');
    for (let i = 0; i < 7; i++) {
      const angle = time / 119 + i * Math.PI * 2 / 7;
      const radius = 16 + ((time / 8 + i * 17) % 43);
      const dx = Math.cos(angle) * radius;
      const dy = Math.sin(angle) * radius * 0.42;
      line(ctx, '#f6d3a0', 2.2, [[x + dx, y - 10 + dy], [x + dx * 1.25, y - 10 + dy * 1.4]]);
    }
  }

  function drawSword(ctx, state) {
    const { flash, swingFacing } = state.combat;
    if (!flash) return;
    const { x, y } = state.player;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(swingFacing, 1);
    ctx.globalAlpha = flash / NinjaCombat.settings.flash;
    ctx.strokeStyle = '#fff2c4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(7, 0, NinjaCombat.settings.reach - 9, -0.63, 0.43);
    ctx.stroke();
    ctx.restore();
  }

  function webCurtain(ctx, box) {
    const x = box.x + box.w / 2;
    const bottom = box.y + box.h;
    line(ctx, '#e1d2ee', 2, [[x, box.y], [x, bottom]]);
    for (let y = box.y + 12; y < bottom; y += 25) {
      const width = 14 + noise(y) * 23;
      line(ctx, '#c7b7d478', 1.3, [[x - width, y - 19], [x, y], [x + width, y - 12]]);
      line(ctx, '#f1daf9a1', 1, [[x - width / 2, y - 10], [x, y + 6], [x + width / 2, y - 6]]);
    }
  }

  function waterfall(ctx, column, time, cameraY, height) {
    const { x, y, w, h } = column;
    const wash = ctx.createLinearGradient(x, 0, x + w, 0);
    wash.addColorStop(0, '#97dbed05');
    wash.addColorStop(0.38, '#a1e5ef55');
    wash.addColorStop(1, '#92cbe215');
    ctx.fillStyle = wash;
    ctx.fillRect(x, y, w, h);
    for (let i = 0; i < 20; i++) {
      const drop = y + ((time * (0.19 + i % 3 * 0.09) + i * 73) % h);
      if (drop < cameraY - 24 || drop > cameraY + height + 20) continue;
      const side = x + 3 + ((i * 13) % (w - 6));
      line(ctx, '#b7edfc72', 1.2, [[side, drop], [side - 1.5, Math.min(y + h, drop + 19)]]);
    }
  }

  function climbLight(ctx, climb, theme, time) {
    const x = climb.x + 165;
    const light = ctx.createLinearGradient(0, climb.top - 86, 0, climb.y);
    light.addColorStop(0, climb.to === 'surface' ? '#ffe5a170' : theme[3] + '38');
    light.addColorStop(1, theme[3] + '00');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(x - 30, climb.top - 86);
    ctx.lineTo(x + 72, climb.top - 86);
    ctx.lineTo(x + 210, climb.y);
    ctx.lineTo(x - 161, climb.y);
    ctx.fill();
    for (let i = 0; i < 11; i++) {
      const y = climb.y - ((time / 40 + i * 59) % (climb.y - climb.top));
      ellipse(ctx, x + (noise(i) - 0.5) * 180, y, 1.8, 2.4, theme[3] + '9c');
    }
  }

  function drawRails(ctx, track, left, right, lane, time) {
    const rail = (index, x) => OrdinaryArcade.railY(track, index, x) + 19;
    const runs = [
      track.upper,
      track.gaps.map((gap, i) => [i ? track.gaps[i - 1].end : 0, gap.start])
        .concat([[track.gaps.at(-1).end, track.dock.x + 180]])
    ];
    for (const [laneIndex, segments] of runs.entries()) {
      for (const [from, to] of segments) {
        if (from > right || to < left) continue;
        const start = Math.max(left, from);
        const end = Math.min(right, to);
        for (let x = Math.ceil(start / 29) * 29; x <= end; x += 29) {
          const y = rail(laneIndex, x);
          line(ctx, '#704d3b', 8, [[x - 8, y + 2], [x + 9, y + 9]]);
          if (laneIndex && x % 58 === 0) {
            line(ctx, '#50372f', 4, [[x - 10, y + 9], [x + 5, y + 57]]);
            line(ctx, '#50372f', 4, [[x + 10, y + 9], [x - 5, y + 57]]);
          }
        }
        const points = [[start, rail(laneIndex, start)]];
        for (let x = start + 16; x < end; x += 16) points.push([x, rail(laneIndex, x)]);
        points.push([end, rail(laneIndex, end)]);
        line(ctx, '#2b2428', 9, points);
        line(ctx, laneIndex === lane ? '#f1d29a' : '#ba9c78', 3, points);
      }
    }
    for (const gap of track.gaps) {
      if (gap.start < left || gap.start > right) continue;
      const y = rail(gap.lane, gap.start - 14);
      glow(ctx, gap.start - 14, y - 18, 25, '#f6d79564');
      line(ctx, '#e8cb92', 3, [[gap.start - 20, y], [gap.start - 20, y - 21], [gap.start - 9, y - 15]]);
    }
    for (const block of track.blocks) {
      if (block.x < left - 26 || block.x > right + 26) continue;
      const y = rail(block.lane, block.x);
      line(ctx, '#462b29', 16, [[block.x - 15, y - 7], [block.x + 12, y - 35]]);
      line(ctx, '#b37a52', 11, [[block.x - 15, y - 9], [block.x + 10, y - 35]]);
      line(ctx, '#e6b17d', 2, [[block.x - 13, y - 13], [block.x + 8, y - 35]]);
    }
    const [x, y] = track.midpoint;
    if (x >= left && x <= right) lantern(ctx, x, y - 35, time);
  }

  function drawAcornCart(ctx, player, arcade, time, occupied = true) {
    const { x } = player;
    const y = player.y;
    ellipse(ctx, x, y + 14, 32, 8, '#1e192773');
    if (arcade.landing > 0) {
      const travel = (0.18 - arcade.landing) * 180;
      for (let i = 0; i < 5; i++) ellipse(ctx, x - 24 - travel - i * 5,
        player.y + 17 - noise(i) * travel, 2, 2, '#ffe4a1');
    }
    for (const offset of [-19, 19]) {
      ellipse(ctx, x + offset, y + 11, 9, 8, '#25242b');
      ellipse(ctx, x + offset, y + 11, 3.3, 3.3, '#c79460');
      const angle = time / 70;
      line(ctx, '#9c795d', 1.5, [[x + offset, y + 11],
        [x + offset + Math.cos(angle) * 6, y + 11 + Math.sin(angle) * 6]]);
    }
    ellipse(ctx, x, y - 1, 31, 12, '#633d31');
    if (occupied) cricket(ctx, { ...player, y: y - 14, vy: 0, facing: 1 }, 'air', time, false);
    ctx.fillStyle = '#9f5f38';
    ctx.beginPath();
    ctx.moveTo(x - 31, y - 5);
    ctx.quadraticCurveTo(x, y + 4, x + 31, y - 5);
    ctx.quadraticCurveTo(x + 22, y + 14, x - 17, y + 9);
    ctx.closePath();
    ctx.fill();
    line(ctx, '#e0a673', 3, [[x - 30, y - 5], [x, y + 1], [x + 29, y - 5]]);
    ellipse(ctx, x + 21, y + 1, 2.5, 2.5, '#f0cc8b');
  }

  const clampCartPitch = velocity => Math.max(-0.19, Math.min(0.19, velocity / 1400));

  function drawTramway(ctx, state, cameraX, cameraY, time, width, height, walkTarget) {
    const { level, arcade, player } = state;
    const mist = ctx.createLinearGradient(0, 0, 0, height);
    mist.addColorStop(0, '#211c2b');
    mist.addColorStop(0.55, '#49342e');
    mist.addColorStop(1, '#211e2a');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, width, height);
    for (let i = Math.floor(cameraX * 0.32 / 123) - 1; i < (cameraX * 0.32 + width) / 123 + 1; i++) {
      const x = i * 123 - cameraX * 0.32;
      ellipse(ctx, x, height * 0.45, 28 + noise(i) * 36, height * 0.44, '#241f2c5d', noise(i + 8) * 0.32);
      if (i % 2) glow(ctx, x + 12, height * (0.22 + noise(i + 3) * 0.48), 36, '#aa79673d');
    }
    ctx.save();
    ctx.translate(-cameraX, -cameraY);
    drawRails(ctx, level.track, Math.max(0, cameraX - 35), Math.min(level.width, cameraX + width + 35), arcade.lane, time);
    arcadeDecks(ctx, state);
    const [exit] = level.exits;
    if (!state.closedExits.has(exit)) portal(ctx, exit, time, true, exit.title);
    if (state.sectionWalk) {
      const parkedX = state.sectionWalk.station ? level.camp[0] + 43 : level.track.dock.start;
      const parkedY = OrdinaryArcade.railY(level.track, arcade.lane, parkedX);
      drawAcornCart(ctx, { x: parkedX, y: parkedY }, arcade, time, false);
      drawArcadeWalker(ctx, state, time, walkTarget);
      ctx.restore();
      return;
    }
    if (state.damageGrace > 0) ctx.globalAlpha = 0.55 + 0.25 * Math.sin(time / 75);
    const ahead = OrdinaryArcade.railY(level.track, arcade.lane, player.x + 18);
    const behind = OrdinaryArcade.railY(level.track, arcade.lane, player.x - 18);
    const pivot = player.y;
    ctx.translate(player.x, pivot);
    ctx.rotate(arcade.onRail ? Math.atan2(ahead - behind, 36) * 0.75 : clampCartPitch(player.vy));
    ctx.translate(-player.x, -pivot);
    drawAcornCart(ctx, player, arcade, time);
    ctx.restore();
  }

  function drawCannon(ctx, state, cameraY, time, width, height, walkTarget) {
    const { level, arcade: { cannon }, player } = state;
    const wall = ctx.createLinearGradient(0, 0, 0, height);
    wall.addColorStop(0, '#141f2d');
    wall.addColorStop(0.56, '#3b4246');
    wall.addColorStop(1, '#20242b');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(0, -cameraY);
    for (let row = 85; row < 760; row += 62) {
      line(ctx, '#d0c1a631', 4, [[0, row], [33 + noise(row) * 22, row + 13], [67, row + 38]]);
      line(ctx, '#d0c1a631', 4, [[width, row], [width - 47 - noise(row + 9) * 23, row + 13], [width - 75, row + 40]]);
    }
    const [exit] = level.exits;
    const { bunker, muzzle } = level.battery;
    const sealed = state.closedExits.has(exit);
    const tile = OrdinaryArcade.dirtSize;
    for (let row = 0; row < cannon.dirt.length; row++) {
      for (let column = 0; column < cannon.dirt[row].length; column++) {
        if (!cannon.dirt[row][column]) continue;
        ctx.fillStyle = !cannon.dirt[row - 1]?.[column] ? '#a88258'
          : noise(row * 101 + column) < 0.25 ? '#654c3c' : '#765941';
        ctx.fillRect(column * tile, row * tile, tile, tile);
      }
    }
    ctx.fillStyle = '#343a45';
    ctx.beginPath();
    ctx.roundRect(bunker.x - 38, bunker.y - 35, 76, 69, [11, 11, 2, 2]);
    ctx.fill();
    line(ctx, '#b8afa0', 3, [[bunker.x - 36, bunker.y - 19], [bunker.x + 36, bunker.y - 19]]);
    for (let i = 0; i < bunker.armor; i++) {
      ellipse(ctx, bunker.x - 17 + i * 17, bunker.y + 2, 5, 6, i < cannon.armor ? '#ffbd7a' : '#565158');
    }
    if (!sealed) {
      line(ctx, '#151a20', 6, [[bunker.x - 22, bunker.y - 30], [bunker.x - 5, bunker.y - 16],
        [bunker.x - 13, bunker.y + 8], [bunker.x + 14, bunker.y + 26]]);
    }
    arcadeDecks(ctx, state);
    if (!sealed) portal(ctx, exit, time, true, exit.title);
    for (const shell of cannon.shells) {
      const [x, y] = OrdinaryArcade.cannonPoint(level, shell, shell.age);
      const tail = OrdinaryArcade.cannonPoint(level, shell, Math.max(0, shell.age - 0.045));
      line(ctx, '#c3e3a866', 3, [[x, y], tail]);
      ellipse(ctx, x, y, 11, 7, '#d8c995', Math.atan2(y - tail[1], x - tail[0]));
    }
    for (const blast of cannon.blasts) {
      const radius = OrdinaryArcade.blastRadius(blast.age);
      if (radius <= 0) continue;
      glow(ctx, blast.x, blast.y, radius, '#eadf9bd2');
      ctx.strokeStyle = '#ffedc9';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(blast.x, blast.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    const angle = -cannon.angle * Math.PI / 180;
    line(ctx, '#84906d', 20, [muzzle, [muzzle[0] + Math.cos(angle) * 36, muzzle[1] + Math.sin(angle) * 36]]);
    ellipse(ctx, muzzle[0], muzzle[1] + 15, 28, 18, '#7b653f');
    if (state.sectionWalk) {
      drawArcadeWalker(ctx, state, time, walkTarget);
    } else {
      cricket(ctx, player, 'idle', time, false);
      for (let t = 0.08; t < 0.58; t += 0.055) {
        const [px, py] = OrdinaryArcade.cannonPoint(level, cannon, t);
        if (OrdinaryArcade.cannonImpact(state, px, py)) break;
        ellipse(ctx, px, py, 3, 3, '#f0dba9a6');
      }
    }
    ctx.restore();
  }

  function drawArcade(ctx, state, cameraY, time, width, height, walkTarget) {
    const { level, arcade, player } = state;
    const skiing = arcade.mode === 'ski';
    const cooking = arcade.mode === 'chef';
    const backdrop = ctx.createLinearGradient(0, 0, 0, height);
    backdrop.addColorStop(0, skiing ? '#354c65' : cooking ? '#33232c' : '#394a60');
    backdrop.addColorStop(1, skiing ? '#829cae' : cooking ? '#654536' : '#172433');
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(0, -cameraY);
    for (let i = Math.max(0, Math.floor(cameraY / 72)); i < (cameraY + height) / 72 + 1; i++) {
      const y = i * 72;
      const x = 32 + noise(i + 4) * (width - 64);
      line(ctx, skiing ? '#c2d7dc67' : cooking ? '#bc906b4b' : '#afc9d049', 2,
        [[x - 12, y - 3], [x + 1, y - 9], [x + 15, y - 1]]);
      if (!cooking) {
        for (const side of [12, width - 12]) {
          ellipse(ctx, side, y, 25, 42, skiing ? '#667e98' : '#192736', 0.3);
        }
      }
    }
    if (arcade.mode === 'kite') {
      const [exit] = level.exits;
      if (exit.y > cameraY - 220 && exit.y < cameraY + height + 160) {
        glow(ctx, exit.x, exit.y - 35, 145, '#ffdc9b75');
      }
      for (let i = 0; i < 8; i++) {
        const x = 48 + noise(i + 78) * (width - 96);
        const y = cameraY + ((noise(i + 14) * (height + 65) - time * 0.075) % (height + 65) + height + 65) % (height + 65);
        line(ctx, '#f4dda746', 1.3, [[x, y], [x + 4, y - 17]]);
      }
    }
    if (skiing || arcade.mode === 'kite') {
      for (const [x, y] of level.checkpoints.slice(1)) {
        if (y < cameraY - 80 || y > cameraY + height + 80) continue;
        for (const edge of [x - 78, x + 78]) {
          line(ctx, '#a78f6b', 3, [[edge, y + 10], [edge, y - 15]]);
          lantern(ctx, edge, y - 20, time);
        }
      }
    }
    for (const obstacle of level.obstacles || []) {
      if (obstacle.y < cameraY - 45 || obstacle.y > cameraY + height + 45) continue;
      if (skiing) {
        ellipse(ctx, obstacle.x + 4, obstacle.y + 8, obstacle.radius + 8, obstacle.radius * 0.64, '#24394d70');
        ellipse(ctx, obstacle.x, obstacle.y, obstacle.radius, obstacle.radius * 0.75, '#2c4052', -0.24);
        ellipse(ctx, obstacle.x - 3, obstacle.y - 7, obstacle.radius * 0.78, obstacle.radius * 0.43, '#d5e4e5', -0.24);
      } else {
        for (let i = 0; i < 7; i++) {
          const angle = i * Math.PI * 2 / 7;
          const x = obstacle.x + Math.cos(angle) * obstacle.radius;
          const y = obstacle.y + Math.sin(angle) * obstacle.radius;
          line(ctx, '#915958', 4, [[obstacle.x, obstacle.y], [x, y]]);
          ellipse(ctx, x, y, 4, 3, '#e4a097');
        }
      }
    }
    for (const ant of arcade.ants) {
      ctx.save();
      ctx.translate(ant.x, ant.y);
      ctx.rotate(ant.heading);
      if (ant.practice) glow(ctx, 0, 0, 39, '#f3d9a678');
      for (const x of [-13, -4, 7]) {
        line(ctx, '#382631', 3, [[x - 8, -16], [x, -8], [x, 8], [x - 8, 16]]);
      }
      ellipse(ctx, -13, 0, 11, 8, '#52333d');
      ellipse(ctx, 0, 0, 8, 7, '#6d434b');
      ellipse(ctx, 10, 0, 8, 7, '#885452');
      line(ctx, '#c48f77', 2, [[12, 0], [23, -10]]);
      line(ctx, '#c48f77', 2, [[12, 0], [23, 10]]);
      ctx.restore();
    }
    for (const cake of arcade.cakes) {
      ellipse(ctx, cake.x, cake.y + 2, 9, 6, '#cf8151');
      ellipse(ctx, cake.x, cake.y - 2, 9, 4, '#f1d59a');
      ellipse(ctx, cake.x, cake.y - 4, 3, 2, '#b7575a');
    }
    for (const crumb of arcade.crumbs) {
      const distance = (0.38 - crumb.life) * 105;
      ctx.save();
      ctx.globalAlpha = crumb.life / 0.38;
      for (let i = 0; i < 7; i++) {
        const theta = i * Math.PI * 2 / 7;
        ellipse(ctx, crumb.x + Math.cos(theta) * distance, crumb.y + Math.sin(theta) * distance,
          3, 2, i % 2 ? '#edaf73' : '#f5d9ad', theta);
      }
      ctx.restore();
    }
    arcadeDecks(ctx, state);
    const [exit] = level.exits;
    if (!state.closedExits.has(exit)) portal(ctx, exit, time, true, exit.title);
    if (state.sectionWalk) {
      drawArcadeWalker(ctx, state, time, walkTarget);
      ctx.restore();
      return;
    }
    ctx.save();
    if (state.damageGrace > 0) ctx.globalAlpha = 0.55 + 0.25 * Math.sin(time / 75);
    const lift = skiing && arcade.jump ? Math.sin(arcade.jump / 0.72 * Math.PI) * 24 : 0;
    const x = player.x;
    const y = player.y - lift;
    if (skiing) {
      ctx.translate(x, y);
      ctx.rotate(-player.vx / 360);
      ctx.translate(-x, -y);
      for (const offset of [-9, 9]) line(ctx, '#e9ad66', 5, [[x + offset, y - 4], [x + offset + 3, y + 24]]);
    } else if (cooking) {
      ctx.translate(x, y);
      ctx.rotate(arcade.angle);
      ctx.translate(-x, -y);
    } else {
      line(ctx, '#d4cdb0', 1.5, [[x, y], [x - 24, y - 48], [x + 22, y - 48], [x, y]]);
      ctx.fillStyle = '#db8c78';
      ctx.beginPath();
      ctx.moveTo(x, y - 69);
      ctx.lineTo(x + 30, y - 51);
      ctx.lineTo(x, y - 33);
      ctx.lineTo(x - 30, y - 51);
      ctx.fill();
    }
    cricket(ctx, { ...player, y, vx: cooking ? 0 : player.vx, vy: cooking ? 0 : player.vy, facing: 1 }, 'air', time, false);
    if (cooking) {
      for (const offset of [-7, 0, 7]) ellipse(ctx, x + 9 + offset, y - 19, 6, 6, '#f1e5ce');
      line(ctx, '#e3c9a5', 4, [[x + 1, y - 15], [x + 17, y - 15]]);
    }
    ctx.restore();
    ctx.restore();
  }

  function drawSporeForge(ctx, state, cameraY, time, width, height, walkTarget) {
    const { level, arcade: { slicing }, player } = state;
    const fog = ctx.createLinearGradient(0, 0, 0, height);
    fog.addColorStop(0, '#302449');
    fog.addColorStop(0.58, '#192e3e');
    fog.addColorStop(1, '#292339');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(0, -cameraY);
    for (let i = 0; i < 20; i++) {
      const x = 25 + noise(i * 7 + 191) * (width - 50);
      const y = 270 + noise(i * 13 + 43) * 430;
      ellipse(ctx, x, y + Math.sin(time / 1200 + i) * 7, 1.5, 1.5, '#9fdccc63');
    }
    for (const x of [20, width - 20]) {
      for (let row = 120; row < 775; row += 96) {
        line(ctx, '#514462', 8, [[x, row + 45], [x + (x < 40 ? 9 : -9), row], [x, row - 27]]);
      }
    }
    arcadeDecks(ctx, state);
    const [exit] = level.exits;
    if (!state.closedExits.has(exit)) portal(ctx, exit, time, true, exit.title);
    if (state.sectionWalk) drawArcadeWalker(ctx, state, time, walkTarget);
    else cricket(ctx, player, 'idle', time, true);

    for (const target of slicing.targets) {
      const { x, y, crystal } = target;
      if (crystal) {
        glow(ctx, x, y, 37, '#ed78815e');
        ctx.fillStyle = '#eb8c92';
        ctx.beginPath();
        ctx.moveTo(x - 18, y - 3);
        ctx.lineTo(x - 8, y - 21);
        ctx.lineTo(x + 2, y - 12);
        ctx.lineTo(x + 13, y - 17);
        ctx.lineTo(x + 18, y + 6);
        ctx.lineTo(x + 2, y + 19);
        ctx.lineTo(x - 14, y + 11);
        ctx.closePath();
        ctx.fill();
        line(ctx, '#703e6c', 3, [[x - 8, y - 15], [x + 2, y + 3], [x + 10, y - 9], [x + 4, y + 14]]);
      } else {
        glow(ctx, x, y, 44, '#73e8c896');
        ellipse(ctx, x, y, 23, 16, '#367b77', -0.28);
        ellipse(ctx, x - 1, y - 4, 20, 11, '#a4ebca', -0.28);
        line(ctx, '#4da99b', 2, [[x - 14, y + 4], [x - 3, y - 4], [x + 12, y - 7]]);
        ellipse(ctx, x - 5, y - 7, 4, 3, '#f6f6cb');
      }
    }
    for (const mark of slicing.trails) {
      ctx.globalAlpha = mark.life / 0.15;
      line(ctx, '#dbfff3', 4, [mark.from, mark.to]);
    }
    for (const mark of slicing.sparks) {
      ctx.globalAlpha = mark.life / 0.42;
      const travel = (0.42 - mark.life) * 125;
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7;
        ellipse(ctx, mark.x + Math.cos(angle) * travel, mark.y + Math.sin(angle) * travel,
          3.5, 2, mark.crystal ? '#ff9a9c' : '#ccffe0', angle);
      }
    }
    ctx.restore();
  }

  function drawResinRamparts(ctx, state, cameraY, time, width, height, walkTarget, aim) {
    const { level, arcade: { sling }, player } = state;
    const [x, y] = level.slingshot.origin;
    const backdrop = ctx.createLinearGradient(0, 0, 0, height);
    backdrop.addColorStop(0, '#292337');
    backdrop.addColorStop(1, '#594132');
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(0, -cameraY);
    for (let i = 0; i < 10; i++) {
      const px = 29 + i * 57;
      line(ctx, '#6e524b88', 6, [[px, 340], [px + 12, 414], [px - 6, 488]]);
      if (i % 3 === 1) glow(ctx, px + 25, 542, 75, '#eda55f31');
    }
    arcadeDecks(ctx, state);
    for (const block of sling.blocks) {
      if (block.hp <= 0) continue;
      const { x: bx, y: by, w, h, kind } = block;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(block.angle);
      const left = -w / 2;
      const top = -h / 2;
      const color = kind === 'wood' ? '#b88257' : kind === 'seal' ? '#f5b263' : '#858092';
      if (kind === 'seal') glow(ctx, 0, 0, 32, '#ffb3568c');
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(left, top, w, h, 4);
      ctx.fill();
      ctx.strokeStyle = '#322833';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (kind === 'seal') {
        ellipse(ctx, 0, 0, 9, 9, '#72432e');
        ellipse(ctx, 0, 0, 4, 5, '#ffe4a6');
      } else {
        const cracked = kind === 'stone' && block.hp === 1;
        line(ctx, cracked ? '#514251' : '#f1d0a26b', cracked ? 3 : 2, cracked ?
          [[left + 5, top], [w * 0.1, -h * 0.05], [-w * 0.09, h * 0.2], [w / 2 - 4, h / 2]] :
          [[left + 5, top + 6], [w / 2 - 5, top + 6]]);
      }
      ctx.restore();
    }
    for (const spark of sling.sparks) {
      const travel = (0.38 - spark.life) * 105;
      ctx.globalAlpha = spark.life / 0.38;
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7;
        ellipse(ctx, spark.x + Math.cos(angle) * travel, spark.y + Math.sin(angle) * travel, 3, 2, '#ffcb98', angle);
      }
    }
    ctx.globalAlpha = 1;
    const [exit] = level.exits;
    if (!state.closedExits.has(exit)) portal(ctx, exit, time, true, exit.title);
    line(ctx, '#a67c60', 8, [[x - 18, y - 11], [x, y + 37], [x + 18, y - 11]]);
    line(ctx, '#79583f', 9, [[x, y + 33], [x, level.slingshot.floor - 4]]);
    if (state.sectionWalk) {
      drawArcadeWalker(ctx, state, time, walkTarget);
    } else {
      cricket(ctx, player, 'idle', time, 'slinger');
      if (aim) {
        const scale = Math.min(1, CricketPhysics.settings.maxPull / (Math.hypot(aim.dx, aim.dy) || 1));
        const pouch = [x - aim.dx * scale * 0.45, y - aim.dy * scale * 0.45];
        line(ctx, '#f3c08c', 3, [[x - 18, y - 11], pouch, [x + 18, y - 11]]);
        ellipse(ctx, pouch[0], pouch[1], 9, 8, '#ead3a0');
        OrdinaryArcade.seedPreview(state, aim.dx, aim.dy).forEach(([px, py], i) => {
          if (i % 3 === 0) ellipse(ctx, px, py, 3, 3, '#ffe4a69a');
        });
      } else if (sling.shot) {
        const [px, py] = OrdinaryArcade.seedAt(sling.shot, sling.shot.age);
        ellipse(ctx, px, py, 10, 8, '#ead3a0', time / 110);
      } else {
        line(ctx, '#f3c08c', 3, [[x - 18, y - 11], [x, y], [x + 18, y - 11]]);
        ellipse(ctx, x, y, 9, 8, '#ead3a0');
      }
    }
    ctx.restore();
  }

  const gearColors = {
    sling: '#daa470', slice: '#b6a0d9', ski: '#8ac7de', chef: '#f7e6c1', cart: '#d4a16b', cannon: '#aebd84', kite: '#c195c1', parkour: '#dd9165'
  };

  function gearRack(ctx, state) {
    const [x, y] = state.level.camp;
    const ready = Boolean(state.sectionWalk?.station);
    const color = gearColors[state.level.arcade || 'parkour'];
    if (ready) glow(ctx, x, y - 34, 75, color + '69');
    line(ctx, '#847363', 5, [[x - 19, y + 17], [x - 19, y - 58],
      [x + 19, y - 58], [x + 19, y + 17]]);
    line(ctx, ready ? color : '#a39a8c', 4, [[x, y - 57], [x, y - 46],
      [x - 14, y - 36], [x + 14, y - 36], [x, y - 46]]);
    if (ready && state.level.slingshot) {
      slingerVest(ctx, x, y - 20);
      slingerCap(ctx, x, y - 42);
    } else if (ready) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x - 13, y - 33, 26, 25, [4, 4, 7, 7]);
      ctx.fill();
      line(ctx, '#272b33', 3, [[x - 8, y - 29], [x + 8, y - 15]]);
    }
  }

  function stageDeck(ctx, min, max, y, color) {
    ctx.fillStyle = '#28242c';
    ctx.fillRect(min, y + 18, max - min, 19);
    line(ctx, color, 3, [[min, y + 18], [max, y + 18]]);
    for (let x = min + 10; x < max; x += 34) {
      line(ctx, color + '60', 2, [[x, y + 22], [x + 4, y + 31]]);
    }
  }

  function arcadeDecks(ctx, state) {
    const { level } = state;
    const { min, max, y } = OrdinaryArcade.exitLanding(level);
    const color = gearColors[level.arcade];
    const [x, campY] = level.camp;
    if (level.battery && !state.closedExits.size) {
      stageDeck(ctx, min, max, y, color);
    } else {
      const center = x + (x < 125 ? 55 : -55);
      stageDeck(ctx, center - 97, center + 97, campY, color);
      if (!level.battery) stageDeck(ctx, min, max, y, color);
    }
    gearRack(ctx, state);
  }

  function drawArcadeWalker(ctx, state, time, walkTarget) {
    const { player, sectionWalk } = state;
    if (walkTarget && state.grounded) {
      const x = Math.max(sectionWalk.min, Math.min(sectionWalk.max, walkTarget.x));
      ellipse(ctx, x, player.y + 17, 8, 2, '#ffe6a9');
    }
    const pose = !state.grounded ? 'air' : Math.abs(player.vx) > 1 ? 'walk' : 'idle';
    const outfit = !sectionWalk.station && (state.level.slingshot ? 'slinger' : true);
    cricket(ctx, player, pose, time, outfit);
  }

  function draw(ctx, state, id, camera, aim, dots, time, menu, activeExit, cameraY = 0, walkTarget, width = 960, height = 540) {
    if (!menu && state.arcade) {
      if (state.level.track) drawTramway(ctx, state, camera, cameraY, time, width, height, walkTarget);
      else if (state.level.battery) drawCannon(ctx, state, cameraY, time, width, height, walkTarget);
      else if (state.level.slingshot) drawResinRamparts(ctx, state, cameraY, time, width, height, walkTarget, aim);
      else if (state.level.slicing) drawSporeForge(ctx, state, cameraY, time, width, height, walkTarget);
      else drawArcade(ctx, state, cameraY, time, width, height, walkTarget);
      return;
    }
    const theme = palettes[id] || palettes.hush;
    scenery(ctx, camera, palettes[id] ? id : 'hush', time, cameraY, width, height);
    if (id === 'origin') originScenery(ctx, camera, cameraY, time, width);
    ctx.save();
    ctx.translate(-camera, -cameraY);
    if (id === 'origin') {
      deepShaft(ctx, cameraY, height, time);
      dojoDetails(ctx, state, time);
    }
    for (const tunnel of [...(state.level.tunnels || []), ...(state.level.sinks || [])]) {
      if (tunnel.x + tunnel.w < camera || tunnel.x > camera + 960) continue;
      const tunnelShadow = ctx.createLinearGradient(0, tunnel.y, 0, tunnel.y + tunnel.h);
      tunnelShadow.addColorStop(0, '#0e1723f5');
      tunnelShadow.addColorStop(1, '#0e172350');
      ctx.fillStyle = tunnelShadow;
      ctx.fillRect(tunnel.x, tunnel.y, tunnel.w, tunnel.h);
      for (const x of [tunnel.x + 16, tunnel.x + tunnel.w - 17]) {
        line(ctx, theme[2], 6, [[x, tunnel.y + 18], [x + 7, tunnel.y + tunnel.h * 0.73], [x + 3, tunnel.y + tunnel.h]]);
      }
    }
    for (const climb of state.level.climbs || []) {
      if (climb.x >= camera - 430 && climb.x <= camera + 960) climbLight(ctx, climb, theme, time);
    }
    for (const column of state.level.waterColumns || []) waterfall(ctx, column, time, cameraY, height);
    if (state.level.updraft) updraft(ctx, state.level.updraft, time, state.inUpdraft);
    for (const box of state.level.terrain) {
      if (state.broken.has(box) || box.x + box.w < camera - 35 || box.x > camera + width + 35 || box.y + box.h < cameraY - 40 || box.y > cameraY + height + 40) continue;
      if (box.kind === 'web') {
        webCurtain(ctx, box);
        continue;
      }
      if (box.kind === 'barrier') {
        crystalBarrier(ctx, box);
        continue;
      }
      terrain(ctx, box, box.meadow ? ['#282a28', '#5a5937', '#5d593a', '#a1a66a'] : theme);
      if (box.meadow) {
        for (let x = box.x + 12; x < box.x + box.w - 5; x += 11) {
          const blade = 6 + noise(x) * 15;
          line(ctx, '#829453', 1.7, [[x, box.y], [x - 4 + Math.sin(time / 410 + x) * 4, box.y - blade]]);
        }
        continue;
      }
      const wall = NinjaMaterials[box.material];
      if (wall) {
        if (state.level.parkour) {
          const start = Math.max(1, Math.floor((cameraY - box.y) / 118));
          for (let layer = start; box.y + layer * 118 < Math.min(box.y + box.h, cameraY + height + 30); layer++) {
            const y = box.y + layer * 118;
            line(ctx, '#b2a2893a', 2.5, [[box.x + 7, y - 12], [box.x + box.w * 0.43, y + 5],
              [box.x + box.w - 5, y - 9]]);
          }
        }
        for (const x of [box.x + 3, box.x + box.w - 3]) {
          line(ctx, wall.color, 4, [[x, box.y + 7], [x, box.y + box.h - 6]]);
          if (wall.slide === null) {
            for (let y = box.y + 20; y < box.y + box.h - 8; y += 30) {
              const offset = Math.sin(time / 310 + y) * 4;
              ellipse(ctx, x, y + offset, 2, 5, '#9be8ff');
            }
          }
        }
      }
      for (let offset = 35 + 89 * Math.max(0, Math.floor((camera - box.x - 65) / 89));
        offset < Math.min(box.w - 25, camera + 990 - box.x); offset += 89) {
        const x = box.x + offset;
        const seed = noise(x + box.y);
        if (id === 'crystal' || seed > 0.67) {
          crystals(ctx, x, box.y, 9 + seed * 19, id === 'crystal' ? '#8ed5ea' : theme[3]);
        } else if (id === 'well' || seed > 0.35) {
          mushroom(ctx, x, box.y, 7 + seed * 13, id === 'well' ? '#bc97d8' : theme[3]);
        }
      }
    }

    for (const prop of state.props || []) {
      if (prop.x < camera - 36 || prop.x > camera + width + 36 ||
          prop.y < cameraY - 36 || prop.y > cameraY + height + 36) continue;
      const { x, y, radius } = prop;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(prop.spin);
      ellipse(ctx, 0, 0, radius, radius * 0.94, prop.kind === 'seed' ? '#9e7350' : '#87928b');
      ellipse(ctx, -radius * 0.29, -radius * 0.33, radius * 0.58, radius * 0.3,
        prop.kind === 'seed' ? '#d1a777' : '#bec5af', -0.35);
      line(ctx, '#3b4148a3', 1.8, [[-radius * 0.6, radius * 0.13], [radius * 0.16, radius * 0.32],
        [radius * 0.59, -radius * 0.15]]);
      ctx.restore();
    }

    for (const box of state.level.hazards || []) {
      if (box.x + box.w >= camera - 20 && box.x <= camera + 980) hazard(ctx, box, time, camera);
    }
    if (state.level.spring) springMushroom(ctx, state.level.spring, state.springFlash, time);
    if (state.combat) {
      for (const creature of state.combat.creatures) {
        if (creature.x < camera - 120 || creature.x > camera + 1080) continue;
        if (creature.kind === 'spider' || creature.kind === 'weaver') drawSpider(ctx, { angle: 0, ...creature }, time);
        else drawCentipede(ctx, creature, time);
      }
    }
    if (state.combat?.clash) drawClash(ctx, state.combat.clash, time);
    crystalFragments(ctx, state.fracture);
    for (const grip of state.level.grips || []) hangingRoot(ctx, grip, state.grip === grip, time);
    for (const beacon of state.level.checkpoints || [state.level.retryPerch, state.level.checkpoint]) {
      if (!beacon || beacon[0] < camera - 60 || beacon[0] > camera + 1020) continue;
      checkpointMarker(ctx, beacon, state.checkpoint === beacon, time);
    }
    if (state.grip && state.gripFlash > 0) {
      const { x, y } = state.grip;
      const phase = 1 - state.gripFlash / 0.24;
      ctx.save();
      ctx.globalAlpha = 1 - phase;
      for (let i = 0; i < 7; i++) {
        const angle = i * 2 * Math.PI / 7;
        ellipse(ctx, x + Math.cos(angle) * (16 + phase * 27),
          y + Math.sin(angle) * (16 + phase * 27), 2.5, 2.5, '#ffe4a3');
      }
      ctx.restore();
    }
    lantern(ctx, ...state.level.camp, time);
    if (!menu && state.level.parkour) gearRack(ctx, state);
    for (const exit of state.level.exits) {
      if (state.closedExits?.has(exit) || exit.to === 'suit') continue;
      const title = exit.title || (exit.to === 'finish' ? 'Training exit' : exit.link ? 'Upper passage' : CricketLevels[exit.to]?.name || 'Surface');
      portal(ctx, exit, time, exit === activeExit, title);
    }
    for (const food of state.food) {
      if (food.eaten || food.x < camera - 40 || food.x > camera + 1000) continue;
      const y = food.y + Math.sin(time / 460 + food.x) * 3;
      glow(ctx, food.x, y, 36, '#ffbc658c');
      ellipse(ctx, food.x - 4, y + 1, 5, 7, '#d98c45', -0.45);
      ellipse(ctx, food.x + 4, y + 1, 5, 7, '#eca24d', 0.45);
      ellipse(ctx, food.x, y - 2, 6, 8, '#ffd17b');
      ellipse(ctx, food.x - 1, y - 4, 2, 3, '#fff1bc', 0.4);
    }

    if (menu) {
      const menuX = width < 700 ? width * 0.51 : 725;
      const menuY = height < 700 ? 352 : height * 0.38;
      glow(ctx, menuX, menuY - 22, 180, '#95c39342');
      ctx.save();
      ctx.translate(menuX, menuY);
      ctx.scale(3.25, 3.25);
      cricket(ctx, { x: 0, y: Math.sin(time / 460) * 2, vx: 80, vy: -160 }, 'air', time);
      ctx.restore();
    } else {
      if (walkTarget) {
        ctx.strokeStyle = '#f6e8bfa0';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(walkTarget.x, walkTarget.y, 8, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      glow(ctx, state.player.x, state.player.y, 66, '#b8ca9246');
      if (aim) {
        const { x, y } = state.player;
        const vector = CricketPhysics.launchVector(state, aim.dx, aim.dy);
        if (vector) line(ctx, '#e1d7a4bc', 3, [[x, y], [x - vector.vx / CricketPhysics.settings.power, y - vector.vy / CricketPhysics.settings.power]]);
        dots.forEach(([px, py, marker], i) => {
          if (marker === true) {
            line(ctx, '#ff8e88', 3, [[px - 6, py - 6], [px + 6, py + 6]]);
            line(ctx, '#ff8e88', 3, [[px - 6, py + 6], [px + 6, py - 6]]);
            return;
          }
          if (marker === 'wrap') {
            const inward = px < state.level.width / 2 ? 1 : -1;
            line(ctx, '#e8da9e', 2, [[px + inward * 9, py - 5], [px + inward * 3, py],
              [px + inward * 9, py + 5]]);
            return;
          }
          if (marker === 'bounce') {
            ellipse(ctx, px, py, 9, 9, '#416b60');
            line(ctx, '#c9ffe2', 2, [[px - 4, py + 2], [px, py - 3], [px + 4, py + 2]]);
            return;
          }
          if (marker === 'updraft') {
            ellipse(ctx, px, py, 8, 8, '#41686b');
            line(ctx, '#d8fbee', 2, [[px - 3, py + 2], [px, py - 3], [px + 3, py + 2]]);
            return;
          }
          if (marker === 'grip' || marker === 'wall') {
            ellipse(ctx, px, py, 9, 9, '#536a42');
            line(ctx, '#ecffba', 2, [[px - 4, py - 3], [px - 4, py + 2], [px, py + 5],
              [px + 4, py + 2], [px + 4, py - 3]]);
            return;
          }
          if (marker === 'fracture') {
            ellipse(ctx, px, py, 8, 8, '#654941');
            line(ctx, '#ffdc94', 2, [[px - 5, py], [px + 1, py], [px - 1, py - 4], [px + 5, py]]);
            return;
          }
          const radius = Math.max(2, 4 - i * 0.12);
          ellipse(ctx, px, py, radius, radius, marker === 'airflow' ? '#b7efe2' : '#f6e8bf');
        });
      }
      const pose = state.wall || state.grip ? 'grip' : aim ? 'aim'
        : state.grounded && Math.abs(state.player.vx) > 16 ? 'walk'
        : state.player.still && state.player.still < CricketPhysics.settings.settleTime ? 'land'
        : Math.abs(state.player.vy) > 32 ? 'air' : 'idle';
      ctx.save();
      if (state.damageGrace > 0) ctx.globalAlpha = 0.72 + 0.18 * Math.sin(time / 87);
      const parkour = state.level.parkour && !state.sectionWalk?.station || id === 'origin' && state.player.suited;
      cricket(ctx, state.player, pose, time, !state.sectionWalk?.station && !parkour && state.player.suited !== false, parkour);
      ctx.restore();
      if (state.combat) drawSword(ctx, state);
    }
    ctx.restore();
  }

  globalThis.CricketArt = { draw };
})();
