(function (root) {
  const originals = typeof module === 'object' ? require('./levels.js').CricketLevels : CricketLevels;
  const span = 820;
  const floor = (x, y, w) => ({ x, y, w, h: 142 });
  const shelf = (x, y, w) => ({ x, y, w, h: 22, kind: 'ledge' });
  const hazard = (x, y, w, kind) => ({ x, y, w, h: kind === 'spikes' ? 23 : 100, kind });

  // Each letter is a screen-sized encounter. Arch and lantern clearings are built separately.
  const layouts = {
    hush: {
      size: 29, doors: { roots: 8, well: 15, flood: 22 },
      encounters: 'psrwppts', hint: 'Follow the lanterns. A sword strike buys time to pass a patrol.'
    },
    roots: {
      size: 28, doors: { hush: 3, web: 12, crystal: 21 },
      encounters: 'rwtprtrs', hint: 'Catch the glowing roots or jump across the stone shelves.'
    },
    flood: {
      size: 28, doors: { hush: 3, well: 12, web: 21 },
      encounters: 'tprswptr', hazard: 'water', hint: 'Jump over the flooded cuts and look for food on the dry shelves.'
    },
    well: {
      size: 32, doors: { hush: 3, flood: 11, crystal: 19, gate: 27 },
      encounters: 'tpwstrpw', hazard: 'pool', hint: 'Jump between dry islands and use the shelves to avoid the spiders.'
    },
    web: {
      size: 29, doors: { roots: 3, flood: 12, crossing: 21 },
      encounters: 'wcrptwrs', hint: 'Cut webs from sword range or climb over them. Watch the ground beneath each strand.'
    },
    crossing: {
      size: 30, doors: { web: 3, crystal: 12, gate: 22 },
      encounters: 'cwprswpc', hint: 'Wait for an opening or take the upper shelves above the patrols.'
    },
    crystal: {
      size: 32, doors: { roots: 3, well: 11, crossing: 19, gate: 27 },
      encounters: 'ptrcwpst', hint: 'Cross the sharp crystal beds and take cover on the higher shelves.'
    },
    gate: {
      size: 64, doors: { well: 3, crystal: 9, crossing: 15, surface: 39 },
      encounters: 'rptwsrpt', hint: 'Climb toward the daylight. Food on the shelves will fuel the final ascent.'
    }
  };

  // Floor elevations use world coordinates from the cavern ceiling, ordered by section.
  const contours = {
    hush: [[0, 610], [1, 652], [2, 682], [7, 1000], [14, 1420], [21, 950], [28, 610]],
    roots: [[0, 1200], [8, 650], [14, 420], [21, 830], [27, 1200]],
    flood: [[0, 1050], [5, 1420], [12, 1900], [17, 1720], [23, 1310], [27, 1050]],
    well: [[0, 1220], [5, 1510], [11, 1900], [18, 1500], [27, 990], [31, 1220]],
    web: [[0, 800], [7, 1240], [14, 800], [21, 550], [28, 800]],
    crossing: [[0, 960], [6, 600], [12, 890], [21, 1450], [29, 960]],
    crystal: [[0, 1000], [7, 1450], [14, 1050], [21, 600], [26, 710], [31, 1000]],
    gate: [[0, 1990], [6, 1790], [12, 1460], [19, 1840], [25, 1450], [32, 1000],
      [39, 530], [45, 880], [53, 1350], [63, 1990]]
  };
  const raisedArches = {
    hush: ['roots'], roots: ['crystal'], flood: ['web'], well: ['gate'],
    web: ['crossing'], crossing: ['crystal'], crystal: ['gate'], gate: ['surface']
  };

  function elevation(points, index) {
    for (let i = 1; i < points.length; i++) {
      const [to, high] = points[i];
      if (index > to) continue;
      const [from, low] = points[i - 1];
      return Math.round(low + (high - low) * (index - from) / (to - from));
    }
  }

  function archClimb(level, to, x, y) {
    const floors = [
      shelf(x + 130, y - 95, 115), shelf(x + 283, y - 205, 130),
      shelf(x + 128, y - 315, 114), shelf(x + 277, y - 425, 153)
    ];
    for (const board of floors) {
      level.terrain.push(board);
      level.food.push([board.x + board.w / 2, board.y - 25]);
    }
    const top = floors.at(-1);
    const arrival = [top.x + 37, top.y - 19];
    level.checkpoints.push([x + 78, y - 19], arrival);
    level.exits.push({ to, x: arrival[0] + 42, y: arrival[1], arrival });
    level.climbs.push({ to, x: x + 78, y, top: top.y, formerLanternX: x + 230 });
  }

  function patrol(kind, x, y, min, max, direction, speed) {
    return { kind, x, y, min, max, direction, speed, home: x, halfWidth: kind === 'weaver' ? 29 : 62 };
  }

  function build(id, layout) {
    const { size, doors, encounters, hint } = layout;
    const points = contours[id];
    const width = size * span;
    const level = {
      name: originals[id].name, width, height: Math.max(...points.map(([, y]) => y)) + 280, hint, terrain: [
        { x: 0, y: -90, w: width, h: 112 }
      ], exits: [], hazards: [], grips: [], food: [], checkpoints: [], creatures: [], climbs: []
    };
    const stations = new Map(Object.entries(doors).map(([to, index]) => [index, to]));
    const campIndex = id === 'hush' ? 0 : stations.keys().next().value;
    const heightAt = index => elevation(points, index);
    level.camp = [span * campIndex + 230, heightAt(campIndex) - 19];

    for (let index = 0; index < size; index++) {
      const x = index * span;
      const y = heightAt(index);
      const nextY = index === size - 1 ? heightAt(0) : heightAt(index + 1);
      const to = stations.get(index);
      const clearing = to || index === campIndex || index % 3 === 0 || index === size - 1;
      const kind = encounters[index % encounters.length];
      // The left and right banks meet the neighboring sections at the same height.
      const gap = clearing ? 106 : kind === 's' ? 155 : kind === 't' ? 220 : 185;
      const lip = 540;
      level.terrain.push(floor(x, y, lip), floor(x + lip + gap, nextY, span - lip - gap));
      level.hazards.push(hazard(x + lip - 7, Math.max(y, nextY) + 57, gap + 14, layout.hazard || 'spikes'));
      level.food.push([x + 505, y - 25], [x + 790, nextY - 25]);

      if (clearing) {
        level.food.push([x + 365, y - 25]);
        if (raisedArches[id].includes(to)) {
          archClimb(level, to, x, y);
        } else {
          const arrival = [x + 230, y - 19];
          level.checkpoints.push(arrival);
          if (to) level.exits.push({ to, x: x + 275, y: y - 19, arrival });
        }
      } else {
        const speed = 92 + (index % 5) * 13;
        if (kind === 'p' || kind === 'c') {
          level.creatures.push(patrol('centipede', x + 388, y - 21, x + 185, x + 474, -1, speed));
        } else if (kind === 'w' || kind === 'r') {
          level.creatures.push(patrol('weaver', x + 389, y - 25, x + 220, x + 478, -1, speed + 25));
        } else {
          level.creatures.push({
            kind: 'spider', path: [[x + 160, y - 27], [x + 470, y - 27],
              [x + 470, y - 180], [x + 160, y - 180]],
            home: 245, direction: -1, halfWidth: 25, speed: speed + 44,
            returnSpeed: 130, sight: 156, notice: 0.52, memory: 0.55
          });
        }
        level.terrain.push(shelf(x + 128, y - 91, 114), shelf(x + 305, y - 136, 106));
        level.food.push([x + 180, y - 116], [x + 360, y - 161]);
        if (kind === 'r') level.grips.push({ x: x + 477, y: y - 152, radius: 26 });
        if (kind === 'c') level.terrain.push({ x: x + 262, y: y - 101, w: 13, h: 101, kind: 'web' });
        if (kind === 't') {
          const mid = (y + nextY) / 2 - 55;
          level.terrain.push(shelf(x + lip + 60, mid, 100));
          level.food.push([x + lip + 110, mid - 26]);
        }
      }
    }
    return level;
  }

  root.NinjaExpedition = Object.fromEntries(Object.entries(layouts).map(([id, layout]) => [id, build(id, layout)]));
})(typeof module === 'object' ? module.exports : globalThis);
