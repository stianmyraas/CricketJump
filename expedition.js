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

  function seededRandom(seed) {
    let state = seed >>> 0;
    return limit => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return Math.floor(state / 4294967296 * limit);
    };
  }

  function shuffle(items, random) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const other = random(i + 1);
      [copy[i], copy[other]] = [copy[other], copy[i]];
    }
    return copy;
  }

  function generate(seed, version = 2) {
    const random = seededRandom(seed);
    if (version >= 5 && version <= 9) return linearAdventure(random, version);
    const [a, b, c, d, e, f] = shuffle(Object.keys(layouts).filter(id => id !== 'hush' && id !== 'gate'), random);
    const ring = ['hush', a, b, c, 'gate', d, e, f];
    const depth = { hush: 4, [a]: 3, [b]: 2, [c]: 1, gate: 0, [d]: 1, [e]: 2, [f]: 3 };
    const column = { hush: 0, [a]: -1, [b]: -1, [c]: -1, gate: 0, [d]: 1, [e]: 1, [f]: 1 };
    const graph = Object.fromEntries(ring.map(id => [id, []]));
    function connect(from, to) {
      graph[from].push(to);
      graph[to].push(from);
    }
    ring.forEach((id, index) => connect(id, ring[(index + 1) % ring.length]));
    // These cross-connections join routes without placing daylight beside the opening.
    const links = shuffle([[a, f], [b, e], [c, d], [a, e], [b, d], [b, f], [c, e]], random);
    let shortcuts = 3 + random(2);
    for (const [from, to] of links) {
      if (!shortcuts) break;
      if (graph[from].length < 4 && graph[to].length < 4) {
        connect(from, to);
        shortcuts--;
      }
    }

    return Object.fromEntries(Object.entries(layouts).map(([id, original]) => {
      const neighbors = shuffle(graph[id], random);
      if (version === 4) return [id, verticalChamber(id, neighbors, depth, column, random)];
      const compact = version === 3;
      const size = (compact ? (id === 'gate' ? 23 : 17) : original.size) + random(3) * 2;
      const first = (compact ? 2 : 3) + random(2);
      const spacing = id === 'gate' ? (compact ? 5 : 8) : Math.floor(size / neighbors.length);
      const doors = Object.fromEntries(neighbors.map((to, index) => [to, first + spacing * index]));
      if (id === 'gate') doors.surface = compact ? 13 : 39;
      const points = contours[id];
      const sourceSize = original.size;
      const offset = id === 'hush' || id === 'gate' ? 0 : random(sourceSize - 1);
      const lift = id === 'hush' || id === 'gate' ? 0 : 145 + random(115);
      const heights = Array.from({ length: size }, (_, index) => {
        if (compact) {
          if (id === 'gate') {
            const distance = Math.abs(index - doors.surface);
            const spanToEdge = index <= doors.surface ? doors.surface : size - 1 - doors.surface;
            return Math.round(590 + distance * Math.min(1410, 105 * Math.min(doors.surface, size - 1 - doors.surface)) / spanToEdge);
          }
          if (id === 'hush' && index === 0) return 900;
          const angle = index / (size - 1) * Math.PI * 2;
          const center = 1000 + depth[id] * 128;
          const phase = id === 'hush' ? -Math.PI / 2 : offset / sourceSize * Math.PI * 2;
          const wave = Math.sin(angle + phase);
          const floor = center + wave * 440;
          return id === 'hush' ? Math.round(900 + (wave + 1) * 440) : Math.round(floor);
        }
        const sample = id === 'gate' ? Math.min(index, sourceSize - 1) :
          (offset + Math.floor(index / (size - 1) * (sourceSize - 1))) % (sourceSize - 1);
        return elevation(points, sample) + lift;
      });
      const highDoors = neighbors.filter(to => depth[to] < depth[id]);
      const candidates = version === 1 ? neighbors : highDoors;
      const highDoor = id === 'gate' ? 'surface' : candidates[random(candidates.length)];
      const mirror = random(2) === 1;
      const raised = version === 1 ?
        (id === 'gate' ? [] : neighbors.filter(to => to !== highDoor && random(3) === 0)) :
        highDoors.filter(to => to !== highDoor);
      return [id, build(id, {
        ...original, size, doors, heights, compact, shaft: highDoor, mirror, raised, depth: depth[id], column: column[id],
        lower: version === 1 ? [] : neighbors.filter(to => depth[to] > depth[id]),
        encounters: Array.from({ length: size }, () => original.encounters[random(original.encounters.length)]).join(''),
        galleryOffset: 4 + random(5),
        branches: Array.from({ length: size }, () => ['crawl', 'tunnel', null, null, null][random(5)])
      })];
    }));
  }

  function linearAdventure(random, version) {
    const withCart = version >= 6;
    const withCannon = version >= 7;
    const parkour = parkourTunnel(verticalChamber('hush', ['frost'], { hush: 4, frost: 3 }, { hush: 0 }, random));
    function course(name, mode, to, depth, height, start, end, column) {
      return { name, arcade: mode, depth, column, width: 540, height, vertical: true,
        camp: [270, start], exits: [{ to, x: 270, y: end, title: to === 'pantry' ? 'Chef Cricket' : to === 'cart' ? 'Cart Cricket' : to === 'cannon' ? 'Cannon Cricket' : to === 'gate' ? 'Kite Cricket' : 'Surface' }],
        terrain: [], hazards: [], food: [], checkpoints: [[270, start]], oneWay: true };
    }
    const frost = course('Ski Cricket · Frost Chute', 'ski', 'pantry', 3, 4250, 245, 4000, -1);
    frost.exits[0].x = 452;
    frost.checkpoints.push([270, 2150]);
    frost.obstacles = Array.from({ length: 36 }, (_, index) => ({
      x: 35 + random(470), y: 560 + 94 * index, radius: 18 + random(12)
    })).filter(obstacle => Math.abs(obstacle.y - frost.checkpoints[1][1]) > 142);
    Object.assign(frost.obstacles[0], { x: 270, radius: 18 });
    const pantry = course('Chef Cricket · Ant Pantry', 'chef', withCart ? 'cart' : 'gate', 2, 860, 440, 715, 1);
    pantry.exits[0].x = 460;
    pantry.ants = Array.from({ length: 7 }, (_, index) => ({
      x: (index * 83 + 25 + random(48)) % 540, y: index % 2 ? 240 + random(100) : 555 + random(145),
      phase: index * 1.7, heading: random(628) / 100, speed: 37 + random(26)
    }));
    Object.assign(pantry.ants[0], { x: 270, y: 327, speed: 0, practice: true });
    const gate = course('Kite Cricket · Daybreak Shaft', 'kite', 'surface', 0, 3500, 3270, 210, 0);
    gate.exits[0].x = 452;
    gate.checkpoints.push([270, 1790]);
    gate.obstacles = Array.from({ length: 27 }, (_, index) => ({
      x: 27 + random(486), y: 510 + 96 * index, radius: 18 + random(21)
    })).filter(obstacle => Math.abs(obstacle.y - gate.checkpoints[1][1]) > 142);
    if (!withCart) return { hush: parkour, frost, pantry, gate };
    const cart = course('Cart Cricket · Acorn Tramway', 'cart', withCannon ? 'cannon' : 'gate', 1, 540, 0, 0, -1);
    cart.width = 6060;
    cart.vertical = false;
    const lanes = [245, 355];
    cart.camp = [260, lanes[1]];
    const dock = { x: 5830, y: 355, start: 5700 };
    Object.assign(cart.exits[0], { x: dock.x, y: dock.y });
    const midpoint = [2360, lanes[1]];
    cart.checkpoints = [cart.camp, midpoint];
    cart.track = {
      lanes, midpoint, dock,
      profile: [[0, 0], [480, 0], [940, 58], [1120, 20], [1500, -28], [1840, 0],
        [2110, 38], [2360, 0], [2600, -50], [2910, 35], [3335, -20],
        [3690, 32], [4020, -35], [4350, 35], [4690, 18], [5060, -51],
        [5310, 26], [5690, 52], [5830, 0], [6060, 0]],
      upper: [[1190, 1540], [2900, 3220], [4400, 4730], [5270, 5490]],
      blocks: [[980, 1], [1535, 1], [2140, 1], [3030, 0], [3470, 1], [4710, 1], [5325, 0]]
        .map(([x, lane]) => ({ x, lane })),
      gaps: [[690, 786], [1310, 1420], [1780, 1920], [2675, 2810],
        [3170, 3280], [3720, 3860], [4170, 4300], [4940, 5070], [5480, 5620]]
        .map(([start, end]) => ({ start, end, lane: 1 }))
    };
    if (!withCannon) return { hush: parkour, frost, pantry, cart, gate };
    const cannon = course('Cannon Cricket · Shale Gate', 'cannon', 'gate', 1, 495, 429, 429, 1);
    if (version >= 8) Object.assign(cannon.exits[0], { to: 'ninja', title: 'Ninja Cricket' });
    cannon.width = 1320;
    cannon.camp[0] = 90;
    cannon.checkpoints = [cannon.camp];
    cannon.exits[0].x = 1250;
    cannon.battery = {
      muzzle: [105, 398],
      bunker: { x: 1250, y: 403, radius: 38, armor: 3 },
      ridge: 232 + random(24)
    };
    if (version === 7) return { hush: parkour, frost, pantry, cart, cannon, gate };
    const ninja = course('Ninja Cricket · Spore Forge', 'slice', 'gate', 1, 785, 680, 680, -1);
    ninja.exits[0].x = 462;
    ninja.slicing = { quotas: [4, 5, 6], offset: random(5) };
    if (version === 8) return { hush: parkour, frost, pantry, cart, cannon, ninja, gate };
    Object.assign(ninja.exits[0], { to: 'angry', title: 'Angry Cricket' });
    const angry = course('Angry Cricket · Resin Ramparts', 'sling', 'gate', 1, 755, 656, 656, 1);
    angry.camp[0] = 131;
    angry.checkpoints = [angry.camp];
    angry.exits[0].x = 500;
    angry.slingshot = {
      origin: [132, 594], floor: 674,
      blocks: [
        { x: 260, y: 617, w: 44, h: 57, kind: 'wood' },
        { x: 304, y: 645, w: 30, h: 29, kind: 'seal' },
        { x: 257, y: 584, w: 78, h: 33, kind: 'stone' },
        { x: 359, y: 595, w: 29, h: 79, kind: 'wood' },
        { x: 351, y: 564, w: 44, h: 31, kind: 'seal' },
        { x: 348, y: 534, w: 55, h: 30, kind: 'wood' },
        { x: 426, y: 623, w: 78, h: 51, kind: 'stone' },
        { x: 434, y: 585, w: 32, h: 38, kind: 'wood' },
        { x: 467, y: 602, w: 29, h: 21, kind: 'seal' },
        { x: 424, y: 552, w: 77, h: 33, kind: 'stone' }
      ]
    };
    return { hush: parkour, frost, pantry, cart, cannon, ninja, angry, gate };
  }

  function parkourTunnel(original) {
    const bottom = original.camp[1] + 19;
    const top = 215;
    const camp = [205, bottom - 19];
    const level = {
      ...original, name: 'Parkour Cricket · Root Shaft', parkour: true, unarmed: true, oneWay: true, camp,
      hint: 'Climb either side of the rock pillars. Knock loose stones into predators.',
      terrain: [floor(0, bottom, original.width)],
      exits: [{ to: 'frost', x: 450, y: top - 19, title: 'Ski Cricket' }],
      checkpoints: [camp, [426, top - 19]], creatures: [], hazards: [], grips: [],
      food: [], climbs: [], props: [], branches: [], tunnels: [{ x: 84, y: top, w: 291, h: bottom - top }]
    };
    let left = true;
    for (let y = bottom - 650; y > top + 260; y -= 590) {
      const lip = left ? 84 : 321;
      level.terrain.push(shelf(lip, y, 54));
      level.checkpoints.push([lip + 27, y - 19]);
      level.food.push([lip + 27, y - 26]);
      left = !left;
    }
    for (const [index, depth] of [470, 1130, 1850].entries()) {
      const base = bottom - depth;
      const y = base - 310;
      const center = { x: 207, y, w: 46, h: 310, material: index % 2 ? 'roots' : 'rough' };
      level.terrain.push(center);
      level.branches.push(center);
      const left = index % 2 === 0;
      const lip = left ? 36 : 429;
      level.terrain.push(shelf(lip, base - 182, 38));
      const spikeX = left ? 143 : 309;
      level.terrain.push(shelf(spikeX - 9, y + 151, 33));
      level.hazards.push(hazard(spikeX, y + 139, 15, 'spikes'));
      const ledgeX = left ? 253 : 132;
      level.terrain.push(shelf(ledgeX, base + 72, 78));
      const stone = [ledgeX + 39, base + 72 - 14];
      level.props.push({ x: stone[0], y: stone[1], radius: 14, kind: index === 1 ? 'seed' : 'stone' });
      const lane = left ? [275, 346] : [112, 180];
      level.creatures.push({
        kind: 'spider', path: [[lane[0], base - 46], [lane[1], base - 46], [lane[1], y + 45], [lane[0], y + 45]],
        home: 43, direction: 1, halfWidth: 17, speed: 133, returnSpeed: 96, sight: 105, notice: 0.49, memory: 0.37
      });
      for (const x of [188, 272]) level.food.push([x, y + 78], [x, y + 228]);
    }
    // Recesses widen the passages beside each pillar before the routes reconnect.
    const alcoves = level.branches.map(branch => [branch.y - 100, branch.y + branch.h + 95]).reverse();
    let edge = top;
    level.terrain.push({ x: 0, y: top - 30, w: 84, h: 30, material: 'rough' });
    function walls(from, to, pocket) {
      const left = pocket ? 36 : 84;
      const right = pocket ? 467 : 375;
      level.terrain.push(
        { x: 0, y: from, w: left, h: to - from, material: 'rough' },
        { x: right, y: from, w: 540 - right, h: to - from, material: 'roots' }
      );
    }
    for (const [start, finish] of alcoves) {
      walls(edge, start, false);
      walls(start, finish, true);
      level.tunnels.push({ x: 36, y: start, w: 431, h: finish - start });
      edge = finish;
    }
    walls(edge, bottom, false);
    level.props.push({ x: 285, y: bottom - 16, radius: 16, kind: 'seed' });
    for (let y = bottom - 110; y > top - 30; y -= 123) {
      level.food.push([103, y], [356, y - 60]);
    }
    return level;
  }

  function verticalChamber(id, neighbors, depths, columns, random) {
    const width = 540;
    const tiers = 20 + random(5);
    const rise = 111 + random(8);
    const summit = 515;
    const bottom = summit + tiers * rise;
    const level = {
      name: originals[id].name, depth: depths[id], column: columns[id], width, height: bottom + 160, vertical: true,
      hint: 'Climb the ledges. Cross either edge to wrap around the shaft.',
      camp: [270, bottom - 19], terrain: [floor(0, bottom, width)], exits: [], checkpoints: [],
      hazards: [], creatures: [], grips: [], food: [], climbs: [], tunnels: [], sinks: []
    };
    const upward = neighbors.filter(to => depths[to] < depths[id]);
    const downward = neighbors.filter(to => depths[to] > depths[id]);
    const across = neighbors.filter(to => depths[to] === depths[id]);
    const destinations = [...downward, ...across, ...upward];
    const first = id === 'hush' ? 6 : 2;
    const last = id === 'gate' ? tiers - 6 : tiers - 2;
    const stations = new Map(destinations.map((to, index) => [
      first + Math.round(index * (last - first) / Math.max(1, destinations.length - 1)), to
    ]));

    // Stagger the platforms in short switchbacks, keeping both wrapping edges open.
    const wings = random(2) ? [42, 180, 318] : [318, 180, 42];
    for (let step = 1; step < tiers; step++) {
      const x = id === 'gate' && step === tiers - 1 ? 180 : wings[(step - 1) % wings.length];
      const y = bottom - step * rise;
      const to = stations.get(step);
      level.terrain.push(shelf(x, y, 180));
      if (to || step % 4 === 0) {
        const arrival = [x + 69, y - 19];
        level.checkpoints.push(arrival);
        if (to) level.exits.push({ to, x: x + 109, y: y - 19, arrival });
      } else if (step % 3 === 0) {
        level.creatures.push(patrol('centipede', x + 95, y - 20, x + 40, x + 144, step % 2 ? -1 : 1, 49 + random(31)));
      }
      if (!to && step % 5 === 0) {
        level.hazards.push(hazard(x + 157, y - 8, 20, 'spikes'));
      }
      level.food.push([x + 43, y - 25], [x + 137, y - 25]);
    }
    level.checkpoints.push(level.camp);
    if (id === 'gate') {
      const mirrored = random(2) === 1;
      level.terrain.push(shelf(mirrored ? 290 : 18, summit, 232));
      tunnelShaft(level, 'surface', 0, summit, mirrored);
    }
    return level;
  }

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

  function tunnelShaft(level, to, x, y, mirrored) {
    const point = offset => x + (mirrored ? 540 - offset : offset);
    const leftEdge = (offset, width) => point(mirrored ? offset + width : offset);
    const wall = (offset, top, width, bottom, material) =>
      ({ x: leftEdge(offset, width), y: y + top, w: width, h: bottom - top, material });
    level.terrain.push(
      wall(12, -330, 72, -102, 'rough'),
      wall(375, -205, 140, -102, 'rough'),
      wall(375, -304, 140, -205, 'dry'),
      { ...shelf(leftEdge(242, 36), y - 53, 36), h: 9 }
    );
    const arrival = [point(424), y - 323];
    level.food.push([point(109), y - 115], [point(350), y - 235], [point(405), y - 328]);
    level.checkpoints.push([point(205), y - 19], arrival);
    level.exits.push({ to, x: point(451), y: arrival[1], arrival });
    level.climbs.push({ to, kind: 'walls', x: point(205), y, top: y - 304, mirrored });
  }

  function recessedPassage(level, to, x, y, lip) {
    const bottom = y + 146;
    level.terrain.push(
      floor(x, y, 142), floor(x + 142, bottom, 244), floor(x + 386, y, lip - 386),
      shelf(x + 151, y + 73, 75), shelf(x + 305, y + 73, 75)
    );
    const arrival = [x + 252, bottom - 19];
    level.checkpoints.push([x + 95, y - 19], arrival);
    level.exits.push({ to, x: arrival[0] + 31, y: arrival[1], arrival });
    level.sinks.push({ to, x: x + 142, y, w: 244, h: 146, kind: 'descent' });
    level.food.push([x + 255, bottom - 25]);
  }

  function branchTunnel(level, x, y, kind) {
    const height = kind === 'crawl' ? 52 : 115;
    level.terrain.push(shelf(x + 148, y - height, 197), shelf(x + 365, y - height - 62, 114));
    level.food.push([x + 198, y - height - 25], [x + 427, y - height - 87]);
    level.tunnels.push({ x: x + 148, y: y - height, w: 197, h: height, kind });
  }

  function highGallery(level, x, heights) {
    const [west, , east] = heights;
    const top = Math.min(...heights) - 240;
    const westSteps = [shelf(x + 80, west - 82, 113), shelf(x + 245, west - 171, 125)];
    const eastSteps = [
      shelf(x + 2 * span + 436, east - 162, 99),
      shelf(x + 2 * span + 270, east - 251, 122)
    ];
    const spans = [shelf(x + 412, top, 606), shelf(x + 1115, top - 45, 2 * span + 255 - 1115)];
    level.terrain.push(...westSteps, ...eastSteps, ...spans);
    level.food.push(...[...westSteps, ...eastSteps, ...spans].map(ledge => [ledge.x + ledge.w / 2, ledge.y - 25]));
    level.tunnels.push({ x: spans[0].x, y: top, w: spans[0].w, h: 113, kind: 'gallery' });
    level.tunnels.push({ x: spans[1].x, y: top - 45, w: spans[1].w, h: 113, kind: 'gallery' });
  }

  function patrol(kind, x, y, min, max, direction, speed) {
    return { kind, x, y, min, max, direction, speed, home: x, halfWidth: kind === 'weaver' ? 29 : 62 };
  }

  function build(id, layout) {
    const { size, doors, encounters, hint, heights, branches } = layout;
    const points = contours[id];
    const width = size * span;
    const level = {
      name: originals[id].name, depth: layout.depth, column: layout.column, width, height: Math.max(...(heights || points.map(([, y]) => y))) + 280, hint, terrain: [
        { x: 0, y: -90, w: width, h: 112 }
      ], exits: [], hazards: [], grips: [], food: [], checkpoints: [], creatures: [], climbs: [], tunnels: [], sinks: []
    };
    const stations = new Map(Object.entries(doors).map(([to, index]) => [index, to]));
    const campIndex = id === 'hush' ? 0 : stations.keys().next().value;
    const heightAt = index => heights?.[index] ?? elevation(points, index);
    const campOffset = layout.lower?.includes(stations.get(campIndex)) ? 95 : 230;
    level.camp = [span * campIndex + campOffset, heightAt(campIndex) - 19];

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
      const descent = to && layout.lower?.includes(to);
      if (!descent) level.terrain.push(floor(x, y, lip));
      level.terrain.push(floor(x + lip + gap, nextY, span - lip - gap));
      level.hazards.push(hazard(x + lip - 7, Math.max(y, nextY) + 57, gap + 14, layout.hazard || 'spikes'));
      if (layout.compact && Math.abs(y - nextY) >= 67 && kind !== 't') {
        const middle = Math.round((y + nextY) / 2);
        level.terrain.push(shelf(x + lip + Math.round(gap / 2) - 34, middle, 68));
        level.food.push([x + lip + Math.round(gap / 2), middle - 25]);
      }
      level.food.push([x + 505, y - 25], [x + 790, nextY - 25]);

      if (clearing) {
        level.food.push([x + 365, y - 25]);
        if (descent) {
          recessedPassage(level, to, x, y, lip);
        } else if (to && to === layout.shaft) {
          tunnelShaft(level, to, x, y, layout.mirror);
        } else if ((layout.raised || raisedArches[id]).includes(to)) {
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
        if (branches?.[index] && kind !== 'c') {
          branchTunnel(level, x, y, branches[index]);
        } else {
          level.terrain.push(shelf(x + 128, y - 91, 114), shelf(x + 305, y - 136, 106));
          level.food.push([x + 180, y - 116], [x + 360, y - 161]);
        }
        if (kind === 'r') level.grips.push({ x: x + 477, y: y - 152, radius: 26 });
        if (kind === 'c') level.terrain.push({ x: x + 262, y: y - 101, w: 13, h: 101, kind: 'web' });
        if (kind === 't') {
          const mid = (y + nextY) / 2 - 55;
          level.terrain.push(shelf(x + lip + 60, mid, 100));
          level.food.push([x + lip + 110, mid - 26]);
        }
      }
    }
    if (layout.galleryOffset !== undefined) {
      // Only occupy stretches without arches so the upper and lower paths stay independent.
      let nextGallery = layout.galleryOffset;
      for (let index = nextGallery; index + 2 < size - 1; index++) {
        if (index < nextGallery || [index, index + 1, index + 2].some(section => stations.has(section))) continue;
        highGallery(level, index * span, [heightAt(index), heightAt(index + 1), heightAt(index + 2)]);
        nextGallery = index + 9;
      }
    }
    return level;
  }

  root.NinjaWorld = { generate };
  root.NinjaExpedition = Object.fromEntries(Object.entries(layouts).map(([id, layout]) => [id, build(id, layout)]));
})(typeof module === 'object' ? module.exports : globalThis);
