(function (root) {
  const version = 'adventure-v1';
  const maxTime = 24 * 60 * 60 * 1000;
  const validId = value => typeof value === 'string' && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(value);

  function validTime(value) {
    return Number.isSafeInteger(value) && value >= 0 && value <= maxTime;
  }

  function restore(value) {
    if (!validId(value?.id) || !validTime(value?.activeMs) ||
        (value.finishedMs !== undefined && (!validTime(value.finishedMs) || value.finishedMs > value.activeMs))) return undefined;
    return { id: value.id, activeMs: value.activeMs, finishedMs: value.finishedMs, submitted: value.submitted === true };
  }

  function start(id) {
    return { id, activeMs: 0 };
  }

  function tick(run, ms) {
    if (run && run.finishedMs === undefined) run.activeMs = Math.min(maxTime, run.activeMs + Math.max(0, Math.round(ms)));
  }

  function finish(run) {
    if (run && run.finishedMs === undefined) run.finishedMs = run.activeMs;
  }

  function format(ms) {
    const seconds = Math.floor(ms / 1000);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + '.' +
      String(ms % 1000).padStart(3, '0');
  }

  function entry(value) {
    if (value?.version !== version || !validId(value.id) || !validTime(value.timeMs) || value.timeMs < 1000 ||
        typeof value.name !== 'string') return undefined;
    const name = value.name.trim().normalize('NFC');
    if (!/^[\p{L}\p{N}][\p{L}\p{N}\p{M} _-]{0,23}$/u.test(name)) return undefined;
    return { id: value.id.toLowerCase(), name, timeMs: value.timeMs, version };
  }

  root.NinjaLeaderboard = { version, start, restore, tick, finish, format, entry };
})(typeof module === 'object' ? module.exports : globalThis);
