(function () {
  const levels = CricketLevels;
  const physics = CricketPhysics;
  const progressRules = CricketProgress;
  const field = document.querySelector('#field');
  const ctx = field.getContext('2d');
  const overlay = document.querySelector('#overlay');
  const hud = document.querySelector('#hud');
  const hint = document.querySelector('#hint');
  const mute = document.querySelector('#mute');
  let storage;
  try { storage = window.localStorage; } catch { /* Storage may be disabled. */ }
  const progress = progressRules.load(storage);
  let screen = 'menu';
  let index = 0;
  let state = physics.create(levels[index]);
  let camera = 0;
  let aim;
  let dots = [];
  let previous = 0;
  let elapsed = 0;
  let audio;

  function tone(frequency, end, duration) {
    if (!progress.sound || !window.AudioContext) return;
    try {
      audio ||= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime;
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(end, start + duration);
      gain.gain.setValueAtTime(0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
    } catch {
      // Audio is optional on browsers that restrict playback.
    }
  }

  function syncSound() {
    mute.setAttribute('aria-pressed', String(progress.sound));
    mute.title = progress.sound ? 'Mute sound' : 'Enable sound';
  }

  function clearAim() {
    aim = undefined;
    dots = [];
  }

  function button(label, action, className = '', disabled = false) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = className;
    element.textContent = label;
    element.disabled = disabled;
    element.addEventListener('click', action);
    return element;
  }

  function stars(value) { return '★'.repeat(value) + '☆'.repeat(3 - value); }

  function renderScreen(next, focus = true) {
    screen = next;
    clearAim();
    overlay.replaceChildren();
    hud.hidden = screen !== 'playing';
    hint.hidden = screen !== 'playing';
    if (screen === 'playing') return;
    const card = document.createElement('section');
    card.className = ['menu', 'levels'].includes(screen) ? 'card' : 'card center';
    const heading = document.createElement(screen === 'menu' ? 'h1' : 'h2');
    heading.textContent = { menu: 'Cricket Jump', levels: 'Choose a level', paused: 'Paused', lost: 'Missed your landing', won: 'Flower reached!' }[screen];
    card.append(heading);
    const actions = document.createElement('div');
    actions.className = 'actions';
    const add = (label, action, primary = false) => actions.append(button(label, action, primary ? 'primary' : ''));
    const describe = (message, className = 'subtitle') => {
      const paragraph = document.createElement('p');
      paragraph.className = className;
      paragraph.textContent = message;
      card.append(paragraph);
      return paragraph;
    };
    if (screen === 'menu') {
      describe('Pull back, leap through the meadow, and land by the flower.');
      add('Play', () => start(levels.reduce((latest, _, i) => progressRules.unlocked(progress, i) ? i : latest, 0)), true);
      add('Level select', () => renderScreen('levels'));
    } else if (screen === 'levels') {
      const list = document.createElement('div');
      list.className = 'levels';
      levels.forEach((level, i) => {
        const locked = !progressRules.unlocked(progress, i);
        const item = button(level.name, () => start(i), 'level-button', locked);
        const status = document.createElement('small');
        status.textContent = locked ? 'Locked' : stars(progress.best[i] || 0);
        item.append(status);
        list.append(item);
      });
      card.append(list);
      add('Main menu', () => renderScreen('menu'));
    } else if (screen === 'paused') {
      describe(levels[index].name);
      add('Resume', () => renderScreen('playing'), true);
      add('Restart', () => start(index));
      add('Levels', () => renderScreen('levels'));
    } else if (screen === 'lost') {
      describe('Try a different angle or a shorter pull.');
      add('Restart', () => start(index), true);
      add('Levels', () => renderScreen('levels'));
    } else {
      const score = physics.rating(levels[index], state.jumps);
      describe(stars(score), 'stars').setAttribute('aria-label', score + ' out of 3 stars');
      describe(state.jumps + (state.jumps === 1 ? ' jump' : ' jumps') + ' · Best ' + stars(progress.best[index]));
      if (index + 1 < levels.length) add('Next level', () => start(index + 1), true);
      add('Replay', () => start(index), index + 1 === levels.length);
      add('Levels', () => renderScreen('levels'));
    }
    card.append(actions);
    overlay.append(card);
    if (focus) card.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  }

  function start(next) {
    index = next;
    state = physics.create(levels[index]);
    camera = 0;
    elapsed = 0;
    document.querySelector('#current-level').textContent = levels[index].habitat;
    document.querySelector('#jump-count').textContent = 'Jumps 0';
    hint.textContent = levels[index].hint;
    renderScreen('playing');
  }

  function point(event) {
    const bounds = field.getBoundingClientRect();
    return [(event.clientX - bounds.left) * 960 / bounds.width + camera, (event.clientY - bounds.top) * 540 / bounds.height];
  }

  field.addEventListener('pointerdown', event => {
    if (screen !== 'playing' || aim || !physics.ready(state) || event.button !== 0) return;
    const [x, y] = point(event);
    const targetRadius = Math.max(31, 24 * 960 / field.getBoundingClientRect().width);
    if (Math.hypot(state.player.x - x, state.player.y - y) > targetRadius) return;
    aim = { id: event.pointerId, x, y, dx: 0, dy: 0 };
    field.setPointerCapture(event.pointerId);
  });

  function updateAim(event) {
    const [x, y] = point(event);
    aim.dx = aim.x - x;
    aim.dy = aim.y - y;
  }

  field.addEventListener('pointermove', event => {
    if (aim?.id !== event.pointerId) return;
    updateAim(event);
    dots = physics.trajectory(state, aim.dx, aim.dy);
  });
  field.addEventListener('pointerup', event => {
    if (aim?.id !== event.pointerId) return;
    updateAim(event);
    if (physics.launch(state, aim.dx, aim.dy)) {
      document.querySelector('#jump-count').textContent = 'Jumps ' + state.jumps;
      tone(155, 480, 0.16);
    }
    clearAim();
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    field.addEventListener(type, event => { if (aim?.id === event.pointerId) clearAim(); });
  }

  mute.addEventListener('click', () => {
    progress.sound = !progress.sound;
    progressRules.save(storage, progress);
    syncSound();
    tone(370, 630, 0.13);
  });
  document.querySelector('#restart').addEventListener('click', () => start(index));
  document.querySelector('#pause').addEventListener('click', () => renderScreen('paused'));
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && screen === 'playing') renderScreen('paused');
    else if (event.key === 'Escape' && screen === 'paused') renderScreen('playing');
    else if (event.key.toLowerCase() === 'r' && screen === 'playing') start(index);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'playing') renderScreen('paused', false);
  });

  function frame(now) {
    if (screen === 'playing') {
      elapsed += Math.min(0.05, (now - previous) / 1000);
      while (elapsed >= physics.settings.dt) {
        physics.step(state);
        elapsed -= physics.settings.dt;
      }
      if (!aim) {
        const target = Math.max(0, Math.min(state.level.width - 960, state.player.x - 380));
        camera += (target - camera) * 0.12;
        if (Math.abs(target - camera) < 0.05) camera = target;
      }
      if (state.status === 'won') {
        progressRules.record(progress, index, physics.rating(levels[index], state.jumps));
        progressRules.save(storage, progress);
        tone(430, 920, 0.42);
        renderScreen('won');
      } else if (state.status === 'lost') {
        tone(240, 70, 0.25);
        renderScreen('lost');
      }
    }
    previous = now;
    const menu = screen === 'menu' || screen === 'levels';
    CricketArt.draw(ctx, menu ? backdrop : state, menu ? 0 : index, menu ? 0 : camera, aim, dots, now, menu);
    requestAnimationFrame(frame);
  }

  const backdrop = physics.create(levels[0]);
  syncSound();
  renderScreen('menu', false);
  requestAnimationFrame(frame);
})();
