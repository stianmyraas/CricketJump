(function () {
  const palettes = [
    ['#91d3b4', '#e4e4ac', '#8bbf9b', '#629b80', '#365b3d'],
    ['#8dc7d4', '#f0dfb1', '#a3c49c', '#669886', '#435936'],
    ['#9ecbd1', '#f9dfa2', '#a3be8c', '#658d73', '#455f38'],
    ['#e5aa83', '#f9df9d', '#c5a274', '#8e8d66', '#60513a'],
    ['#91bda4', '#d5dbae', '#769f87', '#4f7c67', '#364d37']
  ];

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

  function scenery(ctx, camera, palette, theme) {
    const [sky, horizon, distant, near] = palette;
    const gradient = ctx.createLinearGradient(0, 0, 0, 500);
    gradient.addColorStop(0, sky);
    gradient.addColorStop(1, horizon);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 960, 540);
    ellipse(ctx, 762 - camera * 0.05, 145, 61, 61, '#fff1bc');
    for (let i = 0; i < 7; i++) {
      const x = i * 208 - camera * 0.15;
      const y = 93 + (i % 3) * 35;
      ellipse(ctx, x, y, 49, 12, '#fff9db88');
      ellipse(ctx, x + 17, y - 9, 29, 13, '#fff9db88');
    }
    for (const [depth, color, y] of [[0.22, distant, 339], [0.39, near, 424]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 540);
      for (let x = 0; x <= 960; x += 12) {
        const offset = x + camera * depth;
        ctx.lineTo(x, y + Math.sin(offset / 156) * 39 + Math.cos(offset / 78) * 15);
      }
      ctx.lineTo(960, 540);
      ctx.fill();
    }
    for (let i = 0; i < 24; i++) {
      const x = i * 88 - camera * 0.58;
      const y = 453 + Math.sin(i * 2) * 16;
      const height = (theme === 4 ? 110 : 48) + (i % 4) * 14;
      line(ctx, near, 7, [[x, y], [x + 5, y - height]]);
      ellipse(ctx, x + 3, y - height, 22 + i % 3 * 5, height * 0.38, distant, 0.15);
    }
  }

  function terrain(ctx, box, color) {
    const { x, y, w, h, kind } = box;
    ctx.fillStyle = kind ? '#7e7660' : color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, [7, 7, 2, 2]);
    ctx.fill();
    ctx.fillStyle = kind ? '#c7b795' : '#b2c969';
    ctx.beginPath();
    ctx.roundRect(x, y, w, Math.min(h, 9), [6, 6, 0, 0]);
    ctx.fill();
    for (let i = 16; i < w - 10; i += 27) {
      ellipse(ctx, x + i, y + 14 + i % 18, 3 + i % 5, 2, '#f8e7af28', -0.4);
      if (!kind) line(ctx, '#d1dc83', 2, [[x + i, y + 1], [x + i - 3, y - i % 8]]);
    }
  }

  function crate(ctx, box) {
    const { x, y, w, h, kind } = box;
    ctx.fillStyle = '#61402e';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = kind === 'brittle' ? '#cf9a5a' : '#a77c4c';
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
    for (let i = 9; i < h - 4; i += 10) line(ctx, '#80502f', 1, [[x + 4, y + i], [x + w - 4, y + i]]);
    line(ctx, '#eed194', 4, [[x + 5, y + h - 5], [x + w - 5, y + 5]]);
    if (kind === 'brittle') line(ctx, '#6d4630', 2, [[x + w * 0.5, y + 3], [x + w * 0.37, y + h * 0.45], [x + w * 0.59, y + h * 0.55], [x + w * 0.48, y + h - 3]]);
  }

  function flower(ctx, x, y, time) {
    const sway = Math.sin(time / 550) * 4;
    ellipse(ctx, x, y, 25 + sway, 25 + sway, '#fff4ae44');
    line(ctx, '#456c39', 5, [[x, y + 29], [x - 4, y + 14], [x + sway, y]]);
    ellipse(ctx, x - 10, y + 20, 10, 4, '#a6c65f', 0.5);
    ellipse(ctx, x + 7, y + 16, 9, 4, '#a6c65f', -0.6);
    for (let petal = 0; petal < 6; petal++) {
      const angle = petal * Math.PI / 3 + time / 2700;
      ellipse(ctx, x + sway + Math.cos(angle) * 12, y + Math.sin(angle) * 12, 10, 7, '#ffb585', angle);
    }
    ellipse(ctx, x + sway, y, 8, 8, '#f8de70');
    ellipse(ctx, x + sway - 2, y - 2, 2, 2, '#fff6be');
  }

  function cricket(ctx, player, pose) {
    const airborne = pose === 'air';
    const squash = pose === 'aim' ? 0.83 : pose === 'land' ? 0.88 : 1;
    const facing = player.vx < -16 ? -1 : 1;
    ctx.save();
    ctx.translate(player.x, player.y + (1 - squash) * 17);
    ctx.rotate(airborne ? Math.max(-0.5, Math.min(0.5, player.vy / 1100)) * facing : 0);
    ctx.scale(facing, squash);
    line(ctx, '#284b2e', 5, [[-10, 4], [-20, airborne ? 7 : -2], [-11, 15], [-24, 17]]);
    line(ctx, '#284b2e', 4, [[5, 8], [9, 16], [17, 16]]);
    ellipse(ctx, -4, 0, 19, 12, '#315a34', -0.12);
    ellipse(ctx, -6, -2, 17, 9, '#75a744', -0.18);
    ellipse(ctx, -9, -2, 12, 5, '#aaca58', -0.25);
    line(ctx, '#456c37', 1.4, [[-18, 2], [-8, -3], [2, -5]]);
    ellipse(ctx, 11, -6, 11, 12, '#9fca55');
    ellipse(ctx, 15, -9, 5.2, 6.1, '#f9f4c7');
    ellipse(ctx, 17, -9, 2.5, 3.5, '#263c2b');
    line(ctx, '#315333', 2, [[11, -15], [13, -24], [21, -29]]);
    line(ctx, '#315333', 2, [[7, -15], [5, -23], [1, -28]]);
    ctx.restore();
  }

  function draw(ctx, state, theme, camera, aim, dots, time, menu) {
    const palette = palettes[theme % palettes.length];
    scenery(ctx, camera, palette, theme);
    ctx.save();
    ctx.translate(-camera, 0);
    for (const box of state.level.terrain) terrain(ctx, box, palette[4]);
    for (const box of state.crates) if (!box.broken) crate(ctx, box);
    const [goalX, goalY] = state.level.flower;
    flower(ctx, menu ? 822 : goalX, menu ? 379 : goalY, time);
    if (menu) {
      ctx.save();
      ctx.translate(707, 343);
      ctx.scale(3.1, 3.1);
      cricket(ctx, { x: 0, y: Math.sin(time / 460) * 2, vx: 80, vy: -160 }, 'air');
      ctx.restore();
    } else {
      if (aim) {
        const { x, y } = state.player;
        const length = Math.hypot(aim.dx, aim.dy) || 1;
        const scale = Math.min(1, CricketPhysics.settings.maxPull / length);
        line(ctx, '#fff1b4bd', 3, [[x, y], [x - aim.dx * scale, y - aim.dy * scale]]);
        dots.forEach(([px, py], index) => ellipse(ctx, px, py, Math.max(2, 4 - index * 0.12), Math.max(2, 4 - index * 0.12), '#fff7cf'));
      }
      const pose = aim ? 'aim' : state.player.still && state.player.still < CricketPhysics.settings.settleTime ? 'land'
        : Math.abs(state.player.vy) > 32 ? 'air' : 'idle';
      cricket(ctx, state.player, pose);
    }
    ctx.restore();
  }

  globalThis.CricketArt = { draw };
})();
