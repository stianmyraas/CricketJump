(function (root) {
  const colors = {
    angry: '#daa470', ninja: '#b6a0d9', cannon: '#bdaf99', cart: '#d39f7a', frost: '#a7d3ef', pantry: '#e0a570', hush: '#83ad9d', roots: '#bad183', flood: '#78b5d6', well: '#b79ad5',
    web: '#a0a9ce', crossing: '#d8a184', crystal: '#84c7cd', gate: '#d8bf84'
  };
  const sites = {
    hush: [0, 4], roots: [-1, 3], flood: [1, 3], web: [-1, 2],
    well: [1, 2], crossing: [-1, 1], crystal: [1, 1], gate: [0, 0]
  };
  const pageWidth = 4920;
  const pageHeight = 870;
  const pages = level => Math.ceil(level.vertical ? level.height / pageHeight : level.width / pageWidth);
  const pageAt = (level, point) => Math.min(pages(level) - 1, Math.max(0,
    Math.floor((level.vertical ? point[1] / pageHeight : point[0] / pageWidth))));

  function survey(level, left = 0, right = level.width, top, bottom) {
    const within = box => box.x + box.w > left && box.x < right &&
      (top === undefined || box.y + box.h > top && box.y < bottom);
    const shape = level.terrain.filter(box => within(box) && box.y >= 0);
    const ground = shape.filter(box => box.h === 142);
    const fixtures = shape.filter(box => box.h !== 142);
    const arches = level.exits.filter(exit => exit.x >= left && exit.x <= right &&
      (top === undefined || exit.y >= top && exit.y <= bottom));
    const shafts = (level.climbs || []).map(climb => {
      const supports = level.terrain.filter(box => Math.abs(box.x - climb.x) < 350 && box.y >= climb.top &&
        box.y < climb.y - 40 && (box.material || box.kind === 'ledge'));
      const start = Math.min(climb.x, ...supports.map(box => box.x));
      const end = Math.max(climb.x + 1, ...supports.map(box => box.x + box.w));
      return { x: start, y: climb.top, w: end - start, h: climb.y - climb.top };
    }).filter(within);
    const course = level.arcade ? [{ x: 57, y: 105, w: level.width - 114, h: level.height - 195 }] : [];
    const corridors = [...course, ...(level.tunnels || []), ...(level.sinks || []), ...shafts].filter(within);
    const railGaps = (level.track?.gaps || []).map(gap => ({
      x: gap.start, y: level.track.lanes[gap.lane] - 13, w: gap.end - gap.start, h: 26
    }));
    const blocks = (level.track?.blocks || []).map(block => ({
      x: block.x - 12, y: level.track.lanes[block.lane] - 14, w: 24, h: 28
    }));
    const hazards = railGaps.concat(blocks, (level.obstacles || []).map(obstacle => ({
      x: obstacle.x - obstacle.radius, y: obstacle.y - obstacle.radius, w: obstacle.radius * 2, h: obstacle.radius * 2
    })), level.hazards || []).filter(within);
    const heights = [...shape, ...corridors, ...hazards].flatMap(box => [box.y, box.y + Math.min(box.h, 120)]);
    return { ground, fixtures, arches, shafts, corridors, hazards, left, right,
      top: top ?? (level.arcade ? 0 : Math.max(0, Math.min(...heights) - 115)),
      bottom: bottom ?? (level.arcade ? level.height : Math.max(...heights) + 50) };
  }

  function place(id, level) {
    const [column, depth] = level.depth === undefined ? sites[id] : [level.column, level.depth];
    return { x: 340 + 203 * column, y: 83 + depth * 65 };
  }

  function discovered(progress, from, exit) {
    if (exit.to === 'surface') return progress.finished;
    const key = [from, exit.to].sort();
    if (exit.link) key.push(exit.link);
    return progress.routes.has(key.join(':'));
  }

  function drawTerrain(ctx, data, frame, color, miniature) {
    const x = value => frame.x + (value - data.left) * frame.w / (data.right - data.left);
    const y = value => frame.y + (value - data.top) * frame.h / (data.bottom - data.top);
    function fill(box, top, bottom, ink) {
      ctx.fillStyle = ink;
      ctx.fillRect(x(box.x), y(top), Math.max(1, x(box.x + box.w) - x(box.x)), Math.max(1, y(bottom) - y(top)));
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(frame.x, frame.y, frame.w, frame.h);
    ctx.clip();
    for (const box of data.ground) {
      const left = x(box.x);
      const width = Math.max(1, x(box.x + box.w) - left);
      const floor = y(box.y);
      const headroom = Math.max(miniature ? 6 : 9, floor - y(box.y - 108));
      ctx.fillStyle = color + (miniature ? 'a8' : '72');
      ctx.fillRect(left, floor - headroom, width, headroom + 2);
      ctx.fillStyle = color;
      ctx.fillRect(left, floor, width, miniature ? 1.5 : 2.5);
      ctx.fillStyle = color + '7a';
      ctx.fillRect(left, floor - headroom, width, 1);
    }
    for (const box of data.corridors) {
      fill(box, box.y, box.y + box.h, color + '39');
      if (!miniature) {
        ctx.strokeStyle = color + '79';
        ctx.lineWidth = 1;
        ctx.strokeRect(x(box.x), y(box.y), x(box.x + box.w) - x(box.x), y(box.y + box.h) - y(box.y));
      }
    }
    for (const box of data.fixtures) fill(box, box.y, box.y + box.h, color + 'bb');
    if (!miniature) {
      for (const box of data.hazards) fill(box, box.y, box.y + Math.min(box.h, 35), '#e2897c');
    }
    ctx.restore();
    return { x, y };
  }

  function drawOverview(ctx, chambers, progress) {
    const regions = new Map(Object.entries(chambers).map(([id, level]) => {
      const point = place(id, level);
      const frame = level.vertical ? { x: point.x - 35, y: point.y - 38, w: 70, h: 46 } :
        { x: point.x - 82, y: point.y - 31, w: 164, h: 37 };
      return [id, { level, point, frame, terrain: survey(level) }];
    }));
    function port(region, exit) {
      const { frame, terrain, level } = region;
      const height = level.vertical ? (exit.y - terrain.top) / (terrain.bottom - terrain.top) : 0.5;
      return [frame.x + frame.w * exit.x / level.width, frame.y + frame.h * height];
    }
    function passage(start, end, bend) {
      ctx.beginPath();
      ctx.moveTo(...start);
      ctx.lineTo(start[0], bend);
      ctx.lineTo(end[0], bend);
      ctx.lineTo(...end);
      ctx.stroke();
    }

    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#627980';
    for (const [index, route] of [...progress.routes].sort().entries()) {
      const [from, to, link] = route.split(':');
      const first = regions.get(from);
      const second = regions.get(to);
      if (!first || !second) continue;
      const outgoing = first.level.exits.find(exit => exit.to === to && exit.link === link);
      const incoming = second.level.exits.find(exit => exit.to === from && exit.link === link);
      if (!outgoing && !incoming) continue;
      const a = outgoing || { x: first.level.camp[0], y: first.level.camp[1] };
      const b = incoming || { x: second.level.camp[0], y: second.level.camp[1] };
      const start = port(first, a);
      const end = port(second, b);
      const lane = (index % 3 - 1) * 5;
      const bend = (Math.abs(start[1] - end[1]) < 1 ? start[1] - 27 : (start[1] + end[1]) / 2) + lane;
      passage(start, end, bend);
    }
    if (progress.visited.has('gate')) {
      const region = regions.get('gate');
      const exit = region.level.exits.find(arch => arch.to === 'surface');
      ctx.setLineDash(progress.finished ? [] : [4, 5]);
      passage(port(region, exit), [340, 16], 34);
      ctx.setLineDash([]);
    }
    for (const [id, region] of regions) {
      if (!progress.visited.has(id)) continue;
      drawTerrain(ctx, region.terrain, region.frame, colors[id], true);
      ctx.fillStyle = '#f9e1aa';
      for (const exit of region.level.exits) {
        if (discovered(progress, id, exit)) {
          const [x, y] = port(region, exit);
          ctx.fillRect(x - 2, y - 2, 4, 4);
        }
      }
    }
  }

  function drawDetail(ctx, level, id, page, player, checkpoint, progress) {
    const data = level.vertical ?
      survey(level, 0, level.width, page * pageHeight, Math.min(level.height, (page + 1) * pageHeight)) :
      survey(level, page * pageWidth, Math.min(level.width, (page + 1) * pageWidth));
    const frame = level.vertical ? { x: 213, y: 12, w: 254, h: 300 } : { x: 25, y: 18, w: 630, h: 148 };
    const view = drawTerrain(ctx, data, frame, colors[id], false);
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'center';
    for (const [index, arch] of data.arches.entries()) {
      const known = discovered(progress, id, arch) || arch.to === 'surface';
      const x = view.x(arch.x);
      const y = view.y(arch.y);
      ctx.strokeStyle = '#f3db9d';
      ctx.fillStyle = '#f3db9d';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 5, y - 6, 10, 12);
      if (known) ctx.fillRect(x - 3, y - 4, 6, 8);
      ctx.fillText(String(index + 1), x, y - 10);
    }
    for (const [point, color, size] of [
      [checkpoint, '#e3aa61', 4], [player && [player.x, player.y], '#fff4cc', 5]
    ]) {
      if (!point || point[0] < data.left || point[0] > data.right || point[1] < data.top || point[1] > data.bottom) continue;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(view.x(point[0]), view.y(point[1]), size, 0, Math.PI * 2);
      ctx.fill();
    }
    return data.arches;
  }

  root.NinjaCartography = { survey, place, pageWidth, pages, pageAt, discovered, drawOverview, drawDetail };
})(typeof module === 'object' ? module.exports : globalThis);
