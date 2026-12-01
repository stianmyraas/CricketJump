(function (root) {
  const ground = (x, width, y = 470) => ({ x, y, w: width, h: 100 });
  const block = (x, y, w, h, kind = 'stone') => ({ x, y, w, h, kind });
  root.CricketLevels = [
    {
      name: 'Tutorial', habitat: 'Sunny meadow', hint: 'Pull the cricket down and left, then release. Longer pulls make bigger jumps.',
      width: 960, start: [145, 451], flower: [490, 442], stars: [1, 2],
      terrain: [ground(0, 960), block(315, 450, 52, 20)]
    },
    {
      name: 'Backyard', habitat: 'Backyard', hint: 'Pull down and left to leap over the stone.',
      width: 1080, start: [125, 451], flower: [850, 442], stars: [2, 3],
      terrain: [ground(0, 1080), block(400, 395, 82, 75)]
    },
    {
      name: 'Garden', habitat: 'Garden', hint: 'Use the raised beds as stepping stones. Aim for the grassy tops.',
      width: 1490, start: [130, 451], flower: [1295, 422], stars: [2, 4],
      terrain: [ground(0, 295), ground(442, 215, 401), ground(800, 210, 360), ground(1160, 330, 450)]
    },
    {
      name: 'Woodpile', habitat: 'Woodpile', hint: 'Hit cracked wood with a fast jump. Darker crates can slide.',
      width: 1280, start: [125, 451], flower: [1045, 442], stars: [2, 4],
      terrain: [ground(0, 1280), block(685, 405, 105, 65)],
      crates: [
        block(345, 416, 48, 54, 'brittle'), block(345, 362, 48, 54, 'brittle'),
        block(393, 421, 60, 49, 'movable')
      ]
    },
    {
      name: 'Forest edge', habitat: 'Forest edge', hint: 'Take shorter jumps on the narrow ledges. Use the dots to place your landing.',
      width: 1670, start: [140, 451], flower: [1470, 375], stars: [2, 4],
      terrain: [
        ground(0, 310), block(240, 427, 56, 43), ground(450, 160, 395),
        ground(750, 135, 353), ground(1030, 172, 433), ground(1350, 320, 403)
      ],
      crates: [block(516, 353, 44, 42, 'brittle'), block(1110, 391, 48, 42, 'movable')]
    }
  ];
})(typeof module === 'object' ? module.exports : globalThis);
