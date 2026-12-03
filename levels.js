(function (root) {
  const rock = (x, y, w, h = 180) => ({ x, y, w, h });
  const barrier = (x, y, w, h, threshold) => ({ x, y, w, h, kind: 'barrier', threshold });
  const ledge = (x, y, w) => ({ x, y, w, h: 24, kind: 'ledge' });
  const exit = (to, x, y, arrivalX, link) => ({ to, x, y, arrival: [arrivalX, y], link });
  const spikes = (x, y, w) => ({ x, y, w, h: 19, kind: 'spikes' });
  const pool = (x, y, w) => ({ x, y, w, h: 100, kind: 'pool' });

  const chambers = {
    hush: {
      name: 'Hush Grotto', width: 2255, camp: [315, 441],
      hint: 'The fork leads to Root Gallery or Flooded Tunnels. Spore Well lies farther east.',
      terrain: [rock(0, 460, 375), rock(375, 492, 47), rock(422, 460, 93), rock(575, 440, 256), ledge(975, 408, 146),
        ledge(1410, 342, 131), rock(1810, 428, 445), rock(1965, 368, 49, 60)],
      exits: [{ ...exit('roots', 635, 421, 702), note: 'Climb through the roots' },
        exit('well', 2135, 409, 2067),
        { ...exit('flood', 791, 421, 725), note: 'Descend the wet shaft' }],
      hazards: [spikes(508, 505, 72), spikes(828, 491, 985)],
      checkpoint: [720, 421],
      food: [[242, 436], [445, 437], [730, 417], [1041, 381], [1475, 315], [1843, 401], [2080, 402]]
    },
    roots: {
      name: 'Root Gallery', width: 1930, camp: [325, 441],
      hint: 'Climb the stone shelves or aim through glowing root tips to catch them.',
      terrain: [rock(0, 460, 565), ledge(490, 387, 143), ledge(681, 318, 156),
        ledge(882, 250, 182), rock(1090, 153, 156, 23), ledge(1115, 313, 139),
        ledge(1354, 250, 128), rock(1572, 205, 358, 380)],
      exits: [exit('hush', 145, 441, 225), exit('crystal', 1800, 186, 1720), exit('web', 405, 441, 475), { ...exit('flood', 1900, 186, 1870), unlockFrom: 'flood' }],
      hazards: [spikes(560, 463, 1014)],
      grips: [{ x: 600, y: 272, radius: 23 }, { x: 990, y: 139, radius: 23 }, { x: 1328, y: 103, radius: 23 }],
      checkpoint: [967, 231],
      food: [[253, 436], [550, 362], [600, 272], [756, 292], [959, 225], [1200, 286], [1328, 103], [1418, 223], [1650, 178]]
    },
    well: {
      name: 'Spore Well', width: 1940, camp: [630, 446],
      hint: 'Follow the amber food across the islands, or land on the bright mushroom cap.',
      terrain: [rock(0, 395, 340), rock(415, 465, 343), rock(758, 404, 257),
        rock(1133, 437, 128), ledge(1360, 359, 155), rock(1633, 389, 307), ledge(1370, 118, 200)],
      exits: [exit('hush', 490, 446, 565), exit('crystal', 175, 376, 252),
        exit('gate', 1810, 370, 1728), exit('crystal', 1492, 99, 1414, 'canopy'), exit('web', 310, 376, 244), exit('flood', 65, 376, 102)],
      spring: { x: 1035, y: 440, w: 78, speed: 880 },
      hazards: [pool(337, 496, 80), pool(1011, 483, 626)],
      checkpoint: [920, 385],
      food: [[233, 370], [320, 369], [571, 439], [720, 439], [902, 378], [1197, 410], [1430, 334], [1695, 362], [1540, 92]]
    },
    crystal: {
      name: 'Crystal Vault', width: 1850, camp: [285, 436],
      hint: 'Climb the shelves or hit cracked amber crystal from the side with a fast jump.',
      terrain: [rock(0, 455, 504), rock(654, 466, 218), rock(1031, 449, 242), rock(1446, 440, 404),
        ledge(340, 378, 145), ledge(536, 303, 128), ledge(735, 234, 159),
        ledge(1002, 208, 149), ledge(1240, 183, 150),
        ledge(1248, 347, 126), ledge(1410, 270, 123),
        barrier(350, 402, 31, 53, 385), barrier(1175, 356, 33, 93, 430)],
      exits: [exit('roots', 140, 436, 220), exit('well', 1690, 421, 1608), exit('gate', 1320, 164, 1270), exit('well', 1085, 189, 1018, 'canopy'), exit('crossing', 1785, 421, 1755)],
      hazards: [spikes(497, 497, 163), spikes(867, 495, 170), spikes(1267, 485, 186), spikes(1080, 430, 58)],
      checkpoint: [804, 215],
      food: [[216, 430], [405, 428], [415, 348], [599, 277], [804, 208], [1072, 182], [1280, 157], [745, 439], [1227, 423], [1307, 320], [1470, 243], [1518, 414]]
    },
    gate: {
      name: 'Daybreak Shaft', width: 1990, camp: [300, 441],
      hint: 'Climb the stone steps or jump into the rising air to reach the high shelf.',
      terrain: [rock(0, 460, 510), rock(510, 390, 177, 240), rock(687, 316, 155, 320),
        ledge(934, 249, 152), ledge(1195, 187, 126), ledge(1430, 142, 158), rock(1690, 112, 300, 510),
        ledge(981, 128, 124)],
      updraft: { x: 844, y: 230, w: 90, h: 214, lift: 4600, drift: 155, maxRise: 720 },
      exits: [exit('crystal', 125, 441, 205), exit('well', 432, 441, 352), exit('surface', 1860, 93, 1780)],
      hazards: [spikes(840, 470, 853)],
      checkpoint: [1013, 230],
      food: [[229, 435], [396, 435], [596, 363], [760, 289], [1013, 223], [1050, 101], [1256, 160], [1507, 116], [1740, 88]]
    }
  };
  const wall = (x, y, w, h, material) => ({ x, y, w, h, material });
  const training = {
    name: 'Movement Dojo', width: 960, camp: [365, 441],
    hint: 'Try ↑ to hop or hold ↓ and move to crawl. Pull back to jump between the walls.',
    terrain: [rock(0, 460, 960), rock(402, 407, 36, 24), wall(90, 130, 154, 330, 'rough'),
      wall(535, 255, 125, 205, 'wet'), wall(535, 156, 125, 99, 'dry'),
      rock(660, 380, 110, 80), rock(770, 303, 190)],
    exits: [{ to: 'finish', x: 604, y: 137 }],
    food: [[269, 345], [510, 225], [565, 132], [703, 353]]
  };
  const patrol = {
    name: 'Patrol Tunnel', width: 1180, camp: [226, 441],
    hint: 'Watch the patrol. Jump over it, or strike when it closes in and jump past.',
    terrain: [rock(0, 460, 1180), ledge(370, 344, 141), ledge(655, 298, 142)],
    exits: [{ to: 'finish', x: 1040, y: 441 }],
    food: [[435, 317], [723, 270], [936, 434]],
    checkpoint: [926, 441],
    creatures: [{ kind: 'centipede', x: 530, y: 439, min: 442, max: 800, direction: -1, speed: 100, halfWidth: 76 }]
  };
  const spiderHollow = {
    name: 'Spider Hollow', width: 1150, camp: [222, 441],
    hint: 'Break the spider’s line of sight behind stone shelves, or stagger it with your sword.',
    terrain: [rock(0, 460, 1150), rock(1018, 22, 132, 438),
      ledge(315, 355, 136), ledge(517, 305, 167), ledge(743, 267, 231)],
    exits: [{ to: 'finish', x: 922, y: 248 }],
    food: [[385, 330], [587, 277], [833, 242]],
    checkpoint: [810, 248],
    creatures: [{ kind: 'spider', path: [[405, 435], [994, 435], [994, 52], [385, 52]],
      home: 120, direction: -1, halfWidth: 25, speed: 214, returnSpeed: 140, sight: 268, notice: 0.38, memory: 0.85 }]
  };
  chambers.web = {
    name: 'Web Hollow', width: 3240, height: 950, camp: [290, 811],
    hint: 'Cut the web for a quick crossing, or climb the rough stone and hanging roots.',
    terrain: [
      rock(0, 830, 2225), rock(2380, 783, 246), rock(2760, 715, 480, 295),
      ledge(530, 742, 235), ledge(830, 650, 190), ledge(1095, 530, 220),
      ledge(1535, 455, 220), ledge(1820, 518, 180), ledge(2085, 614, 305),
      ledge(2440, 570, 230), ledge(2705, 600, 160),
      wall(1020, 570, 62, 166, 'rough'),
      { x: 1435, y: 510, w: 13, h: 320, kind: 'web' }
    ],
    grips: [{ x: 1390, y: 452, radius: 28 }, { x: 1738, y: 400, radius: 26 }],
    exits: [exit('roots', 135, 811, 220), exit('well', 3050, 696, 2960), exit('crossing', 550, 811, 470)],
    hazards: [pool(2221, 868, 164), spikes(2622, 833, 141)],
    checkpoint: [2110, 595],
    food: [[472, 799], [678, 715], [920, 622], [1200, 503], [1390, 452], [1665, 427],
      [1925, 490], [2155, 587], [2480, 543], [2540, 756], [2840, 687], [2150, 803]],
    creatures: [{ kind: 'weaver', x: 1710, y: 805, home: 1710, min: 1465, max: 1960,
      halfWidth: 29, direction: -1, speed: 196 }]
  };
  chambers.crossing = {
    name: 'Crossing Grotto', width: 3720, height: 1040, camp: [270, 881],
    hint: 'Watch for the spider and centipede to clash, or take the high stone shelves.',
    terrain: [rock(0, 900, 2575), rock(2815, 817, 905, 260),
      ledge(485, 805, 225), ledge(807, 723, 207), ledge(1110, 756, 213),
      ledge(1185, 638, 190), ledge(1475, 541, 230), ledge(1790, 612, 246),
      ledge(2160, 675, 205), ledge(2480, 727, 207), ledge(2805, 691, 181),
      ledge(3120, 735, 185), rock(3270, 756, 68, 61)],
    exits: [exit('web', 130, 881, 210), exit('crystal', 3535, 798, 3455)],
    hazards: [spikes(2568, 966, 255)],
    checkpoint: [2315, 656],
    retryPerch: [1210, 737],
    perchPatrolStart: 1380,
    grips: [{ x: 1748, y: 858, radius: 26 }],
    food: [[445, 871], [620, 779], [905, 694], [1163, 728], [1748, 858], [1280, 607],
      [1575, 513], [1890, 582], [2250, 649], [2480, 873], [2580, 700],
      [2890, 665], [3170, 710], [3450, 772]],
    creatures: [
      { kind: 'weaver', x: 1660, y: 875, home: 1660, min: 1290, max: 1795,
        halfWidth: 29, direction: -1, speed: 170 },
      { kind: 'centipede', x: 1060, y: 879, min: 1000, max: 2040,
        direction: 1, speed: 125, halfWidth: 76 }
    ]
  };
  chambers.flood = {
    name: 'Flooded Tunnels', width: 2220, height: 1220, camp: [280, 241],
    hint: 'The blue shaft walls are slick. After the drop, crawl left or climb the dry route to the right.',
    terrain: [
      rock(0, 260, 520, 29), wall(445, 289, 75, 549, 'wet'),
      wall(878, 170, 84, 655, 'wet'), rock(340, 600, 260, 421),
      rock(0, 1050, 1360, 250), rock(1470, 1050, 750, 250),
      ledge(980, 960, 174), ledge(1185, 865, 166), ledge(1415, 760, 182),
      ledge(1638, 655, 300), wall(1510, 730, 87, 25, 'rough')
    ],
    waterColumns: [{ x: 539, y: 289, w: 46, h: 724 }, { x: 846, y: 205, w: 26, h: 694 }],
    grips: [{ x: 1395, y: 728, radius: 25 }],
    exits: [exit('hush', 140, 241, 214), exit('well', 225, 1031, 295), exit('roots', 1815, 636, 1740)],
    hazards: [{ x: 1354, y: 1090, w: 123, h: 120, kind: 'water' }],
    checkpoint: [460, 241],
    food: [[355, 232], [485, 235], [707, 1025], [256, 1029], [1017, 932],
      [1271, 835], [1395, 728], [1480, 728], [1742, 626]]
  };
  for (const chamber of [...Object.values(chambers), training, patrol, spiderHollow]) {
    chamber.terrain.unshift(rock(0, -90, chamber.width, 112));
  }
  root.CricketLevels = chambers;
  root.NinjaTraining = training;
  root.NinjaPatrol = patrol;
  root.NinjaSpiderHollow = spiderHollow;
})(typeof module === 'object' ? module.exports : globalThis);
