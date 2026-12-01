const fromCamp = {
  hush: { roots: [[-136, -16]], well: [[16, -88], [136, -88], [120, -88], [24, -88]] },
  roots: { hush: [[-96, -22]], crystal: [[124, -72], [48, -88], [124, -76]] },
  well: { hush: [[-40, -40]], crystal: [[-96, -76]], gate: [[80, -64], [112, -88]], canopy: [[80, -64], [68, -34]] },
  crystal: { roots: [[-104, -16]], well: [[24, -70], [136, -76], [56, -82]], gate: [[24, -70], [136, -76], [136, -64]], canopy: [[24, -70], [136, -76], [26, -92]] },
  gate: { crystal: [[-128, -16]], well: [[56, -28]], surface: [[52, -78], [108, -86], [132, -90]] },
};

const tours = {
  high: [
    ['roots', [[-136, -16]]],
    ['crystal', [[116, -64], [100, -88], [108, -76]]],
    ['gate', [[120, -88], [128, -82]]],
    ['surface', [[100, -70], [116, -86], [120, -82]]],
  ],
  shortcut: [
    ['well', [[16, -88], [136, -88], [120, -88], [24, -88]]],
    ['gate', [[88, -82], [96, -76]]],
    ['surface', [[48, -70], [128, -86], [120, -82]]],
  ],
  reverse: [
    ['well', [[16, -88], [136, -88], [120, -88], [24, -88]]],
    ['crystal', [[-72, -82]]],
    ['roots', [[-128, -76], [-136, -46], [-104, -70]]],
    ['hush', [[-124, -88], [-88, -88]]],
    ['well', [[32, -82], [136, -82], [120, -76], [40, -76]]],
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

module.exports = { fromCamp, tours, sporeWell, crystalVault, daybreakShaft, rootGallery };
