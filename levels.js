(function (root) {
  const ground = (x, width, y = 470) => ({ x, y, w: width, h: 100 });
  const block = (x, y, w, h, kind = 'stone') => ({ x, y, w, h, kind });
  root.CricketLevels = [
    {
      name: 'Tutorial', habitat: 'Sunny meadow', hint: 'Pull the cricket away from the flower, then release. Longer pulls make bigger jumps.',
      width: 960, start: [145, 451], flower: [490, 442], stars: [1, 2],
      terrain: [ground(0, 960), block(315, 450, 52, 20)]
    }
  ];
})(typeof module === 'object' ? module.exports : globalThis);
