(function (root) {
  function create(spec) {
    let length = 0;
    const rail = spec.path.slice(1).map(([x, y], i) => {
      const [startX, startY] = spec.path[i];
      const dx = x - startX;
      const dy = y - startY;
      const distance = Math.hypot(dx, dy);
      const start = length;
      length += distance;
      return { x: startX, y: startY, dx, dy, length: distance, start, end: length };
    });
    const spider = { ...spec, rail, length, position: spec.home, target: spec.home, mode: 'idle', timer: 0 };
    place(spider, spec.home);
    return spider;
  }

  function place(spider, position) {
    const segment = spider.rail.find(edge => position < edge.end) || spider.rail.at(-1);
    const fraction = (position - segment.start) / segment.length;
    spider.x = segment.x + segment.dx * fraction;
    spider.y = segment.y + segment.dy * fraction;
    spider.angle = Math.atan2(segment.dy, segment.dx);
  }

  function sees(from, to, terrain, broken) {
    return !terrain.some(box => {
      if (broken.has(box)) return false;
      let entry = 0;
      let exit = 1;
      for (const [axis, size] of [['x', 'w'], ['y', 'h']]) {
        const difference = to[axis] - from[axis];
        const low = box[axis] - from[axis];
        const high = low + box[size];
        if (!difference) {
          if (low > 0 || high < 0) return false;
          continue;
        }
        const a = low / difference;
        const b = high / difference;
        entry = Math.max(entry, Math.min(a, b));
        exit = Math.min(exit, Math.max(a, b));
        if (entry > exit) return false;
      }
      return entry < 1 && exit > 0;
    });
  }

  function nearest(spider, player) {
    let bestDistance = Infinity;
    let best = spider.position;
    for (const side of spider.rail) {
      const fraction = Math.max(0, Math.min(1,
        ((player.x - side.x) * side.dx + (player.y - side.y) * side.dy) / (side.length * side.length)));
      const distance = Math.hypot(player.x - side.x - side.dx * fraction, player.y - side.y - side.dy * fraction);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = side.start + side.length * fraction;
      }
    }
    return best;
  }

  function step(spider, state, dt, speedScale) {
    const player = state.player;
    const detected = Math.hypot(player.x - spider.x, player.y - spider.y) <= spider.sight &&
      sees(spider, player, state.level.terrain, state.broken);
    if (detected) {
      if (spider.mode === 'idle' || spider.mode === 'return') {
        spider.mode = 'alert';
        spider.timer = spider.notice;
      }
      spider.target = nearest(spider, player);
    }

    if (spider.mode === 'alert') {
      if (!detected) spider.mode = 'return';
      else if ((spider.timer -= dt) <= 0) {
        spider.mode = 'chase';
        spider.timer = spider.memory;
      }
      return;
    }
    if (spider.mode === 'chase') {
      if (detected) spider.timer = spider.memory;
      else if ((spider.timer -= dt) <= 0) spider.mode = 'return';
    }
    if (spider.mode === 'idle') return;

    const returning = spider.mode === 'return';
    const target = returning ? spider.home : spider.target;
    const remaining = target - spider.position;
    const distance = (returning ? spider.returnSpeed : spider.speed) * speedScale * dt;
    if (remaining) spider.direction = Math.sign(remaining);
    spider.position += Math.sign(remaining) * Math.min(distance, Math.abs(remaining));
    place(spider, spider.position);
    if (returning && spider.position === spider.home) spider.mode = 'idle';
  }

  root.NinjaSpider = { create, step, sees };
})(typeof module === 'object' ? module.exports : globalThis);
