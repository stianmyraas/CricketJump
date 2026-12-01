(function (root) {
  const rock = (x, y, w, h = 160) => ({ x, y, w, h });
  const ledge = (x, y, w) => ({ x, y, w, h: 24, kind: 'ledge' });
  const exit = (to, x, y, arrivalX) => ({ to, x, y, arrival: [arrivalX, y] });

  const chambers = {
    hush: {
      name: 'Hush Grotto', width: 1120, camp: [315, 441],
      hint: 'Pull down and away from your target. Collect glowing amber food to refill stamina.',
      terrain: [rock(0, 460, 515), rock(575, 440, 545)],
      exits: [exit('roots', 130, 441, 207), exit('well', 935, 421, 858)],
      food: [[242, 436], [395, 437], [452, 437], [730, 417], [985, 417]]
    },
    roots: {
      name: 'Root Gallery', width: 1180, camp: [325, 441],
      hint: 'Jump from shelf to shelf to follow the roots upward.',
      terrain: [rock(0, 460, 875, 180), ledge(485, 390, 160), ledge(676, 318, 175), rock(875, 247, 305, 393)],
      exits: [exit('hush', 145, 441, 225), exit('crystal', 1020, 228, 940)],
      food: [[253, 436], [553, 363], [758, 289], [979, 223]]
    },
    well: {
      name: 'Spore Well', width: 1180, camp: [630, 446],
      hint: 'Collect amber food to recharge. Resting at the lantern is slow.',
      terrain: [rock(0, 395, 340), rock(415, 465, 343), rock(758, 404, 422)],
      exits: [exit('hush', 490, 446, 565), exit('crystal', 175, 376, 252), exit('gate', 1030, 385, 952)],
      food: [[233, 370], [320, 369], [571, 439], [720, 439], [870, 378]]
    },
    crystal: {
      name: 'Crystal Vault', width: 1140, camp: [285, 436],
      hint: 'The high arch leads up. The lower tunnels lead back into the cavern network.',
      terrain: [rock(0, 455, 1140), ledge(340, 378, 145), ledge(510, 307, 145), ledge(675, 236, 165)],
      exits: [exit('roots', 140, 436, 220), exit('well', 1010, 436, 930), exit('gate', 765, 217, 690)],
      food: [[216, 430], [415, 348], [574, 278], [760, 208], [896, 429]]
    },
    gate: {
      name: 'Daybreak Shaft', width: 1200, camp: [300, 441],
      hint: 'Climb toward the light. The final opening leads to the surface.',
      terrain: [rock(0, 460, 510, 190), rock(510, 390, 177, 260), rock(687, 316, 165, 334), rock(852, 242, 348, 408)],
      exits: [exit('crystal', 125, 441, 205), exit('well', 432, 441, 352), exit('surface', 1030, 223, 950)],
      food: [[229, 435], [396, 435], [596, 363], [760, 289], [947, 215]]
    }
  };
  for (const chamber of Object.values(chambers)) {
    chamber.terrain.unshift(rock(0, -90, chamber.width, 112));
  }
  root.CricketLevels = chambers;
})(typeof module === 'object' ? module.exports : globalThis);
