(function (root) {
  const originals = typeof module === 'object' ? require('./levels.js').CricketLevels : CricketLevels;
  const span = 820;
  const floor = (x, y, w) => ({ x, y, w, h: 142 });
  const shelf = (x, y, w) => ({ x, y, w, h: 22, kind: 'ledge' });
  const hazard = (x, y, w, kind) => ({ x, y, w, h: kind === 'spikes' ? 23 : 100, kind });

  // Each letter is a screen-sized encounter. Arch and lantern clearings are built separately.
  const layouts = {
    hush: {
      size: 29, base: 610, doors: { roots: 8, well: 15, flood: 22 },
      encounters: 'psrwppts', hint: 'Follow the lanterns. A sword strike buys time to pass a patrol.'
    },
    roots: {
      size: 28, base: 640, doors: { hush: 3, web: 12, crystal: 21 },
      encounters: 'rwtprtrs', hint: 'Catch the glowing roots or jump across the stone shelves.'
    },
    flood: {
      size: 28, base: 670, doors: { hush: 3, well: 12, web: 21 },
      encounters: 'tprswptr', hazard: 'water', hint: 'Jump over the flooded cuts and look for food on the dry shelves.'
    },
    well: {
      size: 32, base: 610, doors: { hush: 3, flood: 11, crystal: 19, gate: 27 },
      encounters: 'tpwstrpw', hazard: 'pool', hint: 'Jump between dry islands and use the shelves to avoid the spiders.'
    },
    web: {
      size: 29, base: 650, doors: { roots: 3, flood: 12, crossing: 21 },
      encounters: 'wcrptwrs', hint: 'Cut webs from sword range or climb over them. Watch the ground beneath each strand.'
    },
    crossing: {
      size: 30, base: 690, doors: { web: 3, crystal: 12, gate: 22 },
      encounters: 'cwprswpc', hint: 'Wait for an opening or take the upper shelves above the patrols.'
    },
    crystal: {
      size: 32, base: 635, doors: { roots: 3, well: 11, crossing: 19, gate: 27 },
      encounters: 'ptrcwpst', hint: 'Cross the sharp crystal beds and take cover on the higher shelves.'
    },
    gate: {
      size: 64, base: 920, doors: { well: 3, crystal: 9, crossing: 15, surface: 39 },
      encounters: 'rptwsrpt', hint: 'Climb toward the daylight. Food on the shelves will fuel the final ascent.'
    }
  };

  function patrol(kind, x, y, min, max, direction, speed) {
    return { kind, x, y, min, max, direction, speed, home: x, halfWidth: kind === 'weaver' ? 29 : 62 };
  }

  function build(id, layout) {
    const { size, base, doors, encounters, hint } = layout;
    const width = size * span;
    const level = {
      name: originals[id].name, width, height: base + 365, hint, terrain: [
        { x: 0, y: -90, w: width, h: 112 }
      ], exits: [], hazards: [], grips: [], food: [], checkpoints: [], creatures: []
    };
    const stations = new Map(Object.entries(doors).map(([to, index]) => [index, to]));
    const campIndex = id === 'hush' ? 0 : stations.keys().next().value;
    const heightAt = index => {
      if (id === 'gate') return 150 + Math.abs(index - doors.surface) * 770 /
        (index <= doors.surface ? doors.surface : size - doors.surface);
      return base + [0, 42, 72, 32, -20, -64, -38][index % 7];
    };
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
        level.checkpoints.push([x + 230, y - 19]);
        level.food.push([x + 365, y - 25]);
        if (to) level.exits.push({ to, x: x + 275, y: y - 19, arrival: [x + 230, y - 19] });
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
