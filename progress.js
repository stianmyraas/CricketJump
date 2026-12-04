(function (root) {
  const key = 'cricket-jump-expedition-v1';
  const start = 'hush';
  const routeKey = (a, b, link) => [...[a, b].sort(), ...(link ? [link] : [])].join(':');

  function load(storage, levels, saveKey = key) {
    let saved;
    try {
      saved = JSON.parse(storage.getItem(saveKey));
    } catch {
      // Storage can be unavailable on local files or in private mode.
    }
    const seed = Number.isInteger(saved?.seed) && saved.seed >= 0 && saved.seed <= 0xffffffff ? saved.seed : undefined;
    const worldVersion = [2, 3, 4, 5, 6, 7, 8, 9].includes(saved?.worldVersion) ? saved.worldVersion : 1;
    if (typeof levels === 'function') levels = levels(seed, worldVersion);
    const known = id => typeof id === 'string' && Object.hasOwn(levels, id);
    const chamber = known(saved?.chamber) ? saved.chamber : start;
    const visited = new Set([start, chamber, ...(Array.isArray(saved?.visited) ? saved.visited.filter(known) : [])]);
    const validRoutes = new Set(Object.entries(levels).flatMap(([id, level]) =>
      level.exits.filter(exit => known(exit.to) && visited.has(id) && visited.has(exit.to))
        .map(exit => routeKey(id, exit.to, exit.link))));
    const routes = new Set(Array.isArray(saved?.routes) ? saved.routes.filter(route => validRoutes.has(route)) : []);
    // Lanterns keep their horizontal landmarks when a chamber's elevation changes.
    const level = levels[chamber];
    const savedX = saved?.checkpoint?.[0];
    const climb = level.climbs?.find(candidate => candidate.formerLanternX === savedX);
    const savedY = saved?.checkpoint?.[1];
    const formerCartCheckpoint = level.track &&
      (savedX === level.track.midpoint[0] || savedY === level.track.midpoint[0] && [162, 378].includes(savedX));
    const parkourLantern = level.parkour && Number.isFinite(savedY) &&
      level.checkpoints.filter(([, y]) => y >= savedY).sort((a, b) => a[1] - b[1])[0];
    const checkpoint = level.checkpoints?.find(([x, y]) => x === savedX && y === savedY) ||
      parkourLantern || (formerCartCheckpoint ? level.track.midpoint : undefined) ||
      (!level.vertical && level.checkpoints?.find(([x]) => x === (climb?.x ?? savedX))) || undefined;
    const origin = ['dojo', 'suited', 'complete'].includes(saved?.origin) ? saved.origin : 'surface';
    return { chamber, visited, routes, checkpoint, origin, seed, worldVersion, health: saved?.health, started: saved?.started === true, run: saved?.run, finished: saved?.finished === true, sound: saved?.sound === true };
  }

  function save(storage, progress, saveKey = key) {
    const { visited, routes } = progress;
    try {
      storage.setItem(saveKey, JSON.stringify({ ...progress, visited: [...visited], routes: [...routes] }));
    } catch {
      // Exploration continues with in-memory progress.
    }
  }

  function isOpen(progress, exit) {
    return !exit.unlockFrom || progress.routes.has(routeKey(progress.chamber, exit.unlockFrom, exit.link));
  }

  function travel(progress, levels, exit, stamina, physics) {
    const here = levels[progress.chamber];
    if (!here.exits.includes(exit) || !isOpen(progress, exit)) return null;
    if (exit.to === 'surface') {
      progress.finished = true;
      return null;
    }
    const destination = levels[exit.to];
    const arrival = here.oneWay ? destination.camp :
      destination.exits.find(candidate => candidate.to === progress.chamber && candidate.link === exit.link).arrival;
    progress.routes.add(routeKey(progress.chamber, exit.to, exit.link));
    progress.chamber = exit.to;
    progress.checkpoint = destination.checkpoints?.find(([x, y]) => x === arrival[0] && y === arrival[1]);
    progress.visited.add(exit.to);
    return physics.create(destination, arrival, stamina);
  }

  root.CricketProgress = { load, save, travel, routeKey, isOpen };
})(typeof module === 'object' ? module.exports : globalThis);
