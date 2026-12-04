(function (root) {
  const surface = 340;
  const floor = 2870;
  const shaft = { left: 215, right: 390, top: surface, bottom: floor - 165, fallSpeed: 630 };
  const landing = [310, floor - 19];
  const outfit = { to: 'suit', x: 450, y: floor - 19, title: 'Ninja outfit' };
  const departure = { to: 'journey', x: 186, y: floor - 94, title: 'Hush Grotto' };
  const level = {
    name: 'Surface Meadow', width: 540, vertical: true, height: floor + 160,
    camp: [105, surface - 19], shaft,
    terrain: [
      { x: 0, y: surface, w: shaft.left, h: shaft.bottom - surface, meadow: true },
      { x: shaft.right, y: surface, w: 540 - shaft.right, h: shaft.bottom - surface, meadow: true },
      { x: 0, y: floor, w: 540, h: 160 },
      { x: 106, y: floor - 75, w: 139, h: 22, kind: 'ledge' }
    ],
    food: [[415, floor - 25], [190, floor - 100]], exits: [outfit, departure]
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
