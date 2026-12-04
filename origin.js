(function (root) {
  const surface = 340;
  const floor = 2870;
  const shaft = { left: 770, right: 1010, top: surface, bottom: floor - 158, fallSpeed: 630 };
  const landing = [890, floor - 19];
  const outfit = { to: 'suit', x: 1090, y: floor - 19, title: 'Ninja outfit' };
  const departure = { to: 'journey', x: 1500, y: floor - 66, title: 'Hush Grotto' };
  const level = {
    name: 'Surface Meadow', width: 1690, height: floor + 160, camp: [430, surface - 19], shaft,
    terrain: [
      { x: 0, y: 0, w: 30, h: floor + 160 },
      { x: 1660, y: 0, w: 30, h: floor + 160 },
      { x: 30, y: surface, w: 740, h: 382, meadow: true },
      { x: 1010, y: surface, w: 650, h: 382, meadow: true },
      { x: 320, y: surface + 382, w: 450, h: shaft.bottom - surface - 382, shaftWall: true },
      { x: 1010, y: surface + 382, w: 420, h: shaft.bottom - surface - 382, shaftWall: true },
      { x: 30, y: floor, w: 1220, h: 160 },
      { x: 1368, y: floor - 47, w: 292, h: 207 },
      { x: 1250, y: floor + 23, w: 118, h: 137 }
    ],
    food: [[1160, floor - 25], [1470, floor - 72]], exits: [outfit, departure]
  };

  function configure(state, stage) {
    state.player.suited = stage === 'suited';
    state.closedExits = new Set(stage === 'surface' ? level.exits : [state.player.suited ? outfit : departure]);
  }

  function landed(state) {
    return state.grounded && state.player.y >= landing[1];
  }

  root.NinjaOrigin = { level, surface, floor, shaft, landing, outfit, departure, configure, landed };
})(typeof module === 'object' ? module.exports : globalThis);
