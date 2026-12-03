const fromCamp = {
  hush: { flood: [[72, -80]], roots: [[136, -40]], well: [[24, -88], [96, -88], [112, -88], [48, -80]] },
  roots: { flood: [[-88, -48]], web: [[56, -16]], hush: [[-96, -22]], crystal: [[124, -72], [48, -88], [124, -76]] },
  well: { flood: [[-112, -80]], web: [[-104, -64]], hush: [[-40, -40]], crystal: [[-96, -76]], gate: [[80, -64], [112, -88]], canopy: [[80, -64], [68, -34]] },
  crystal: { crossing: [[24, -88], [88, -80], [112, -56]], roots: [[-104, -16]], well: [[24, -70], [136, -76], [56, -82]], gate: [[24, -70], [136, -76], [136, -64]], canopy: [[24, -70], [136, -76], [26, -92]] },
  web: { crossing: [[64, -48]], roots: [[-32, -56]], well: [[24, -80], [40, -80], [96, -72], [120, -88], [112, -88], [128, -88]] },
  crossing: { web: [[-40, -40]], crystal: [[56, -88], [128, -72], [16, -88], [112, -88], [128, -48]] },
  flood: { hush: [[-40, -40]], well: [[82, -60], ['crawl', 225]], roots: [[82, -60], [56, -88], [112, -88], [104, -80]] },
  gate: { crystal: [[-128, -16]], well: [[56, -28]], surface: [[52, -78], [108, -86], [132, -90]] },
};

const tours = {
  high: [
    ['roots', fromCamp.hush.roots],
    ['crystal', [[116, -64], [100, -88], [108, -76]]],
    ['gate', [[120, -88], [128, -82]]],
    ['surface', [[100, -70], [116, -86], [120, -82]]],
  ],
  shortcut: [
    ['well', [[-128, -40]]],
    ['gate', [[88, -82], [96, -76]]],
    ['surface', [[48, -70], [128, -86], [120, -82]]],
  ],
  reverse: [
    ['well', fromCamp.hush.well],
    ['crystal', [[-72, -82]]],
    ['roots', [[-128, -76], [-136, -46], [-104, -70]]],
    ['hush', [[-124, -88], [-88, -88]]],
    ['well', [[56, -88], [104, -64], [88, -88]]],
    ['crystal', [[-72, -82]]],
    ['well', [[24, -40]]],
    ['gate', [[104, -76], [120, -76]]],
    ['crystal', [[-96, -28]]],
    ['gate', [[8, -70]]],
    ['well', [[96, -28]]],
    ['gate', [[24, -40]]],
    ['surface', [[48, -70], [128, -86], [120, -82]]],
  ],
};

const sporeWell = {
  islands: [[80, -64], [58, -56], [60, -70], [62, -60]],
  bounce: [[80, -64], [80, -30]],
  canopy: fromCamp.well.canopy,
};

const crystalVault = {
  upper: fromCamp.crystal.gate,
  lower: [[100, -15], [112, -88], [48, -82], [120, -82], [-8, -88]],
};

const daybreakShaft = {
  stairs: fromCamp.gate.surface,
  updraft: [[52, -78], [64, -78], [136, -34]],
};

const rootGallery = {
  shelves: fromCamp.roots.crystal,
  grips: [[104, -68], [100, -88], [76, -72], [90, -31]],
};

const crossingGrotto = {
  perch: [[110, -26], [96, -88], [96, -72], [56, -88]],
  lower: [[96, -88], [104, -72], [96, -88], [96, -72], [56, -88]],
  reverse: [[-136, -88], [-136, -56], [-104, -80]]
};

const expeditionClimb = [[16, -80], [38, -88], [-38, -88], [31, -94]];

module.exports = { expeditionClimb, fromCamp, tours, sporeWell, crystalVault, daybreakShaft, rootGallery, crossingGrotto };
