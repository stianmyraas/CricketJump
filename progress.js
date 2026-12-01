(function (root) {
  const key = 'cricket-jump-progress-v1';

  function load(storage) {
    try {
      const saved = JSON.parse(storage.getItem(key));
      return {
        best: saved && Array.isArray(saved.best)
          ? saved.best.map(value => Number.isInteger(value) && value >= 1 && value <= 3 ? value : 0)
          : [],
        sound: saved?.sound === true
      };
    } catch {
      return { best: [], sound: false };
    }
  }

  function save(storage, progress) {
    try {
      storage.setItem(key, JSON.stringify(progress));
    } catch {
      // The active session still retains progress when storage is unavailable.
    }
  }

  function record(progress, index, stars) {
    progress.best[index] = Math.max(progress.best[index] || 0, stars);
  }

  function unlocked(progress, index) {
    return index === 0 || Boolean(progress.best[index - 1]);
  }

  root.CricketProgress = { load, save, record, unlocked };
})(typeof module === 'object' ? module.exports : globalThis);
