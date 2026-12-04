(function () {
  const trials = { ...CricketLevels, dojo: NinjaTraining, patrol: NinjaPatrol, spiders: NinjaSpiderHollow };
  const physics = CricketPhysics;
  const progressRules = CricketProgress;
  const field = document.querySelector('#field');
  const stage = field.parentElement;
  const checkpointNotice = document.querySelector('#checkpoint-notice');
  const ctx = field.getContext('2d');
  const overlay = document.querySelector('#overlay');
  const crouchButton = document.querySelector('#crouch');
  let touchCrouch = false;
  const arcadeAction = document.querySelector('#arcade-action');
  const cannonControls = document.querySelector('#cannon-controls');
  const cannonAngle = document.querySelector('#cannon-angle');
  const cannonPower = document.querySelector('#cannon-power');
  const cannonAngleValue = document.querySelector('#cannon-angle-value');
  const cannonPowerValue = document.querySelector('#cannon-power-value');
  const cannonFire = document.querySelector('#cannon-fire');
  const sword = document.querySelector('#sword');
  const hud = document.querySelector('#hud');
  const hint = document.querySelector('#hint');
  const mute = document.querySelector('#mute');
  const camp = document.querySelector('#camp');
  const passage = document.querySelector('#passage');
  const transitionCurtain = document.querySelector('#passage-fade');
  const transitionTitle = transitionCurtain.querySelector('span');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const touchScreen = matchMedia('(pointer: coarse)');
  const arcadeSounds = {
    cake: [380, 570, 0.11], dirt: [145, 65, 0.14], bunker: [320, 115, 0.2],
    slice: [435, 740, 0.09], crystal: [730, 195, 0.15], wave: [370, 740, 0.21],
    wood: [230, 95, 0.12], stone: [355, 105, 0.14], clear: [360, 720, 0.28]
  };
  const healthPanel = document.querySelector('#health-panel');
  const healthMeter = document.querySelector('#health');
  const healthValue = document.querySelector('#health-value');
  const staminaMeter = document.querySelector('#stamina');
  const staminaValue = document.querySelector('#stamina-value');
  const currentLevel = document.querySelector('#current-level');
  let storage;
  try { storage = window.localStorage; } catch { /* Storage may be disabled. */ }
  const currentAdventureVersion = 9;
  const adventureKey = 'ninja-cricket-adventure-v1';
  let adventureWorld;
  let adventure = progressRules.load(storage, (seed, version) => {
    adventureWorld = seed === undefined ? NinjaExpedition : NinjaWorld.generate(seed, version);
    return adventureWorld;
  }, adventureKey);
  const leaderboard = NinjaLeaderboard;
  const leaderboardUrl = document.querySelector('meta[name="leaderboard-api"]').content ||
    (location.protocol === 'file:' ? '' : '/api/leaderboard');
  adventure.run = leaderboard.restore(adventure.run);
  let lastRunSave = 0;
  const directExpedition = progressRules.load(storage, NinjaExpedition);
  let expedition = directExpedition;
  let progress = expedition;
  let playtestRoom;
  let sectionTest;
  let sectionTestWorld;
  let trialExit;
  const playtestTargets = { dojo: 'finish', patrol: 'finish', spiders: 'finish', web: 'well', crossing: 'crystal', hush: 'well', flood: 'roots', roots: 'crystal', well: 'gate', crystal: 'gate', gate: 'surface' };
  let screen = 'menu';
  let state = physics.create(NinjaExpedition[progress.chamber]);
  let camera = { x: 0, y: 0 };
  let portrait = false;
  const walkControls = document.querySelector('#walk-controls');
  const walkKeys = new Set();
  let walkTouch = 0;
  let cartButtonDown = false;
  let walkPointer;
  let lastSwordTap;
  let aim;
  let dots = [];
  let previous = 0;
  let elapsed = 0;
  let audio;
  let activeExit;
  let shownStamina;
  let wrapNotice = 0;
  let retryAt = 0;
  let passageFade;
  let checkpointNoticeUntil = 0;
  let damageUntil = 0;

  function inOrigin() {
    return state.level === NinjaOrigin.level;
  }

  function saveExpedition() {
    progressRules.save(storage, expedition, expedition === adventure ? adventureKey : undefined);
  }

  function activeLevels() {
    if (sectionTest) return sectionTestWorld;
    if (progress === adventure) return adventureWorld;
    return progress === expedition ? NinjaExpedition : trials;
  }

  function tone(frequency, end, duration, delay = 0) {
    if (!progress.sound || !window.AudioContext) return;
    try {
      audio ||= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + delay;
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

  function button(label, action, className = '') {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = className;
    element.textContent = label;
    element.addEventListener('click', action);
    return element;
  }

  function drawExpeditionMap(card, chambers) {
    const cartography = NinjaCartography;
    const panel = document.createElement('div');
    panel.className = 'cavern-atlas';
    card.append(panel);
    function canvas(width, height) {
      const image = document.createElement('canvas');
      image.width = width;
      image.height = height;
      image.setAttribute('aria-hidden', 'true');
      return image;
    }
    function visibleName(id, arch) {
      if (arch.to === 'surface') return 'Surface';
      return cartography.discovered(progress, id, arch) ? chambers[arch.to].name : 'Undiscovered passage';
    }
    function showDetail(id, page, focus) {
      const level = chambers[id];
      const player = id === progress.chamber ? state.player : undefined;
      const checkpoint = player ? state.checkpoint || progress.checkpoint : undefined;
      const last = cartography.pages(level) - 1;
      const image = canvas(680, level.vertical ? 325 : 180);
      const arches = cartography.drawDetail(image.getContext('2d'), level, id, page, player, checkpoint, progress);
      const header = document.createElement('h3');
      header.textContent = level.name;
      const navigation = document.createElement('div');
      navigation.className = 'atlas-navigation';
      const overview = button('World map', () => showOverview(id));
      const prior = button('←', () => showDetail(id, page - 1, 'prior'));
      const next = button('→', () => showDetail(id, page + 1, 'next'));
      const count = document.createElement('span');
      count.textContent = (page + 1) + ' / ' + (last + 1);
      count.setAttribute('aria-label', 'Map section ' + count.textContent);
      prior.setAttribute('aria-label', 'Previous map section');
      next.setAttribute('aria-label', 'Next map section');
      prior.disabled = page === 0;
      next.disabled = page === last;
      navigation.append(overview, prior, count, next);
      const legend = document.createElement('p');
      legend.className = 'atlas-legend';
      const entries = arches.map((arch, index) => (index + 1) + ' ' + visibleName(id, arch));
      if (player) entries.push('Pale dot · You', 'Amber dot · Lantern');
      legend.textContent = entries.join('  •  ');
      panel.replaceChildren(header, image, navigation, legend);
      if (focus) {
        const target = focus === 'prior' && !prior.disabled ? prior : focus === 'next' && !next.disabled ? next : overview;
        target.focus({ preventScroll: true });
      }
    }

    function showOverview(focusId) {
      const map = document.createElement('div');
      map.className = 'depth-map';
      map.setAttribute('role', 'group');
      map.setAttribute('aria-label', 'World map with the surface above the caverns. Select a visited cavern to inspect its terrain.');
      const image = canvas(680, 380);
      cartography.drawOverview(image.getContext('2d'), chambers, progress);
      map.append(image);
      const surface = document.createElement('span');
      surface.className = 'depth-marker destination';
      surface.textContent = 'Surface';
      surface.style.left = '50%';
      surface.style.top = '4.2%';
      map.append(surface);
      let focusTarget;
      const ordered = Object.entries(chambers).sort(([a, first], [b, second]) =>
        cartography.place(a, first).y - cartography.place(b, second).y);
      for (const [id, level] of ordered) {
        const point = cartography.place(id, level);
        const known = progress.visited.has(id);
        const marker = known ? button(level.name, () => {
          const position = id === progress.chamber ? [state.player.x, state.player.y] : level.camp;
          showDetail(id, cartography.pageAt(level, position), 'overview');
        }) : document.createElement('span');
        marker.className = 'depth-marker';
        marker.style.left = (point.x * 100 / 680) + '%';
        marker.style.top = ((point.y + (known ? 11 : -8)) * 100 / 380) + '%';
        if (id === progress.chamber) marker.setAttribute('aria-current', 'location');
        if (!known) {
          marker.classList.add('unknown');
          marker.textContent = '?';
          marker.setAttribute('aria-label', 'Undiscovered cavern');
        }
        if (id === focusId) focusTarget = marker;
        map.append(marker);
      }
      panel.replaceChildren(map);
      focusTarget?.focus({ preventScroll: true });
    }

    showOverview();
  }

  function renderMap(card) {
    const chapters = sectionTest || progress === expedition;
    const chambers = chapters ? activeLevels() : CricketLevels;
    if (chapters) {
      drawExpeditionMap(card, chambers);
    } else {
      const list = document.createElement('ul');
      list.className = 'map-legend';
      for (const [id, chamber] of Object.entries(chambers)) {
        const row = document.createElement('li');
        row.textContent = progress.visited.has(id) ? chamber.name : 'Undiscovered chamber';
        list.append(row);
      }
      card.append(list);
    }
    const paths = document.createElement('p');
    paths.className = 'map-paths';
    const discovered = [...progress.routes].map(route => {
      const [first, second, link] = route.split(':');
      if (chambers[first].oneWay) {
        const forward = chambers[first].exits.some(exit => exit.to === second);
        return (forward ? chambers[first].name : chambers[second].name) + ' → ' +
          (forward ? chambers[second].name : chambers[first].name);
      }
      const name = chambers[first].name + ' ↔ ' + chambers[second].name;
      return link ? name + ' (upper passage)' : name;
    });
    if (progress.finished) discovered.push(chambers.gate.name + ' → Surface');
    if (chapters) paths.classList.add('atlas-accessible-routes');
    paths.textContent = discovered.length ? discovered.join(' · ') : 'Passages appear here as you travel through them.';
    card.append(paths);
  }

  async function scoreRequest(options) {
    if (!leaderboardUrl) throw new Error('The leaderboard needs a running score server.');
    const response = await fetch(leaderboardUrl, { ...options, signal: AbortSignal.timeout(8000) });
    if (!response.headers.get('Content-Type')?.includes('application/json')) {
      throw new Error('The leaderboard server is unavailable.');
    }
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'The leaderboard server is unavailable.');
    return result;
  }

  function renderLeaderboard(card) {
    const run = adventure.run;
    const status = document.createElement('p');
    status.className = 'subtitle';
    status.setAttribute('role', 'status');
    const list = document.createElement('ol');
    list.className = 'leaderboard-list';

    async function refresh() {
      status.textContent = 'Loading scores…';
      try {
        const { entries } = await scoreRequest();
        list.replaceChildren(...entries.map(entry => {
          const row = document.createElement('li');
          const time = document.createElement('span');
          time.textContent = leaderboard.format(entry.timeMs);
          row.append(entry.name, time);
          return row;
        }));
        status.textContent = entries.length ? 'Fastest 20 Adventure finishes' : 'No finishes posted yet.';
      } catch {
        status.textContent = 'Leaderboard unavailable. Your Adventure save is stored in this browser.';
      }
    }

    if (run?.finishedMs !== undefined && !run.submitted) {
      const form = document.createElement('form');
      form.className = 'leaderboard-form';
      const label = document.createElement('label');
      label.textContent = 'Display name';
      const name = document.createElement('input');
      name.name = 'display-name';
      name.maxLength = 24;
      name.required = true;
      name.disabled = !leaderboardUrl;
      label.append(name);
      const submit = document.createElement('button');
      submit.textContent = 'Post time';
      submit.disabled = !leaderboardUrl;
      const feedback = document.createElement('p');
      feedback.className = 'subtitle';
      feedback.setAttribute('role', 'status');
      feedback.textContent = 'Your finish time is ' + leaderboard.format(run.finishedMs) + '. Your display name will appear on the leaderboard.';
      form.append(label, submit, feedback);
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const entry = leaderboard.entry({ id: run.id, name: name.value, timeMs: run.finishedMs, version: leaderboard.version });
        if (!entry) {
          feedback.textContent = 'Use 1–24 letters, numbers, spaces, underscores, or hyphens. Start with a letter or number.';
          return;
        }
        submit.disabled = true;
        try {
          await scoreRequest({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entry) });
          run.submitted = true;
          if (adventure.run === run) progressRules.save(storage, adventure, adventureKey);
          form.remove();
          await refresh();
          if (status.textContent.startsWith('Fastest')) status.textContent = 'Time posted. Fastest 20 Adventure finishes';
        } catch (error) {
          feedback.textContent = 'Could not post your time. ' + error.message;
          submit.disabled = false;
        }
      });
      card.append(form);
    }
    card.append(status, list);
    refresh();
  }

  function hasAdventureSave() {
    return adventure.started || adventure.origin !== 'surface' || Boolean(adventure.run);
  }

  function newAdventure() {
    if (hasAdventureSave() &&
        !window.confirm('Start a new Adventure? This replaces your local Adventure save. Scores already posted stay on the leaderboard.')) return;
    const sound = adventure.sound;
    const [seed] = crypto.getRandomValues(new Uint32Array(1));
    adventureWorld = NinjaWorld.generate(seed, currentAdventureVersion);
    adventure = progressRules.load(undefined, adventureWorld, adventureKey);
    adventure.seed = seed;
    adventure.worldVersion = currentAdventureVersion;
    adventure.sound = sound;
    startExpedition(adventure);
  }

  function adventureDropdown() {
    const select = document.createElement('select');
    select.id = 'adventure-mode';
    select.setAttribute('aria-label', 'Adventure Mode');
    const prompt = new Option('Adventure Mode', '', true, true);
    prompt.disabled = true;
    const fresh = new Option('New Game', 'new');
    const resume = new Option('Continue', 'continue');
    resume.disabled = !hasAdventureSave();
    select.append(prompt, fresh, resume);
    select.addEventListener('change', () => {
      const action = select.value;
      select.value = '';
      if (action === 'new') newAdventure();
      if (action === 'continue' && hasAdventureSave()) startExpedition(adventure);
    });
    return select;
  }

  function testWorld() {
    sectionTestWorld ||= NinjaWorld.generate(501, currentAdventureVersion);
    return sectionTestWorld;
  }

  function startSectionTest(section) {
    const sound = sectionTest ? progress.sound : expedition.sound;
    sectionTest = section;
    playtestRoom = undefined;
    progress = progressRules.load(undefined, testWorld());
    progress.sound = sound;
    syncSound();
    if (section === 'intro') {
      enterOrigin();
      return;
    }
    progress.chamber = section;
    progress.visited = new Set([section]);
    const level = sectionTestWorld[section];
    const next = physics.create(level);
    next.checkpoint = level.camp;
    loadState(next);
  }

  function renderScreen(next, focus = true) {
    if (screen === 'playing' && progress === adventure && adventure.run) saveExpedition();
    screen = next;
    if (screen === 'menu' || screen === 'section-tests') {
      field.parentElement.classList.remove('vertical-room');
      progress = expedition;
      playtestRoom = undefined;
      sectionTest = undefined;
      syncSound();
    }
    clearAim();
    walkKeys.clear();
    walkTouch = 0;
    cartButtonDown = false;
    walkPointer = undefined;
    lastSwordTap = undefined;
    overlay.replaceChildren();
    const ending = screen === 'won' && progress === adventure;
    overlay.classList.toggle('surface-ending', ending);
    if (ending) {
      stage.classList.add('vertical-room');
      resizeField();
    }
    damageUntil = 0;
    checkpointNotice.textContent = '';
    stage.classList.remove('damage-recent');
    const playing = screen === 'playing';
    hud.hidden = !playing;
    crouchButton.hidden = !playing || inOrigin() || state.level.parkour ||
      (!state.level.tunnels?.length && !['dojo', 'flood'].includes(progress.chamber));
    sword.hidden = !playing || !state.combat || !!state.level.unarmed;
    syncSectionControls(playing);
    hint.hidden = !playing;
    camp.hidden = !playing || inOrigin();
    camp.textContent = sectionTest ? 'Restart section' : 'Return to camp';
    document.querySelector('#map').hidden = inOrigin();
    passage.hidden = true;
    activeExit = undefined;
    if (playing) {
      updateHud();
      return;
    }
    const card = document.createElement('section');
    card.className = screen === 'menu' ? 'card' : 'card center';
    const heading = document.createElement(screen === 'menu' ? 'h1' : 'h2');
    heading.textContent = {
      menu: 'Ordinary Cricket', 'section-tests': 'Test Mode', 'test-complete': 'Section complete', leaderboard: 'Leaderboard', playtests: 'Choose a playtest', predators: 'Predator trials', map: 'Cavern map', paused: 'Paused',
      lost: 'Lost in the dark', crossed: playtestRoom === 'dojo' ? 'Training complete' : playtestRoom === 'gate' ? 'You reached the surface'
        : playtestRoom ? 'You crossed ' + activeLevels()[playtestRoom].name : '', won: 'You reached the surface'
    }[screen];
    card.append(heading);

    const actions = document.createElement('div');
    actions.className = 'actions';
    const add = (label, action, primary = false) => actions.append(button(label, action, primary ? 'primary' : ''));
    const describe = message => {
      const paragraph = document.createElement('p');
      paragraph.className = 'subtitle';
      paragraph.textContent = message;
      card.append(paragraph);
    };
    if (screen === 'menu') {
      describe('One cricket. A different challenge in every cavern.');
      actions.append(adventureDropdown());
      add(directExpedition.visited.size > 1 || directExpedition.finished || directExpedition.checkpoint ? 'Continue exploring' : 'Start exploring',
        () => startExpedition(directExpedition));
      add('Test Mode', () => renderScreen('section-tests'));
      add('Leaderboard', () => renderScreen('leaderboard'));
    } else if (screen === 'section-tests') {
      const choices = document.createElement('div');
      choices.className = 'playtest-actions section-test-grid';
      choices.append(button('Opening and Training Hall', () => startSectionTest('intro')));
      for (const [id, level] of Object.entries(testWorld())) {
        choices.append(button(level.name, () => startSectionTest(id)));
      }
      card.append(choices);
      add('Movement Dojo', () => startPlaytest('dojo'));
      add('Predator trials', () => renderScreen('predators'));
      add('Playtests', () => renderScreen('playtests'));
      add('Main menu', () => renderScreen('menu'));
    } else if (screen === 'test-complete') {
      add('Replay section', () => startSectionTest(sectionTest), true);
      add('Choose another section', () => renderScreen('section-tests'));
    } else if (screen === 'leaderboard') {
      renderLeaderboard(card);
      if (adventure.finished || (adventure.origin !== 'surface' && !adventure.run)) {
        add('New timed Adventure', newAdventure);
      }
      add('Main menu', () => renderScreen('menu'));
    } else if (screen === 'predators') {
      add('Patrol Tunnel', () => startPlaytest('patrol'));
      add('Spider Hollow', () => startPlaytest('spiders'));
      add('Web Hollow', () => startPlaytest('web'));
      add('Crossing Grotto', () => startPlaytest('crossing'));
      add('Back to Test Mode', () => renderScreen('section-tests'));
    } else if (screen === 'playtests') {
      const choices = document.createElement('div');
      choices.className = 'playtest-actions';
      for (const room of Object.keys(playtestTargets).filter(room => !['web', 'crossing'].includes(room) && playtestTargets[room] !== 'finish')) {
        choices.append(button(activeLevels()[room].name + ' playtest', () => startPlaytest(room)));
      }
      card.append(choices);
      add('Back to Test Mode', () => renderScreen('section-tests'));
    } else if (screen === 'crossed') {
      describe('Try another way through the chamber.');
      add('Try another route', () => startPlaytest(playtestRoom), true);
      const destination = trialExit || playtestTargets[playtestRoom];
      if (destination !== 'surface' && destination !== 'finish') {
        add('Continue to ' + activeLevels()[destination].name, () => {
          renderScreen('playing');
          traverse(true);
        });
      }
      add('Main menu', () => renderScreen('menu'));
    } else if (screen === 'map') {
      renderMap(card);
      add('Back to chamber', () => renderScreen('playing'), true);
    } else if (screen === 'paused') {
      describe(currentLevel.textContent);
      add('Resume', () => renderScreen('playing'), true);
      if (!inOrigin() && state.checkpoint?.some((coordinate, i) => coordinate !== state.level.camp[i])) {
        add('Retry from checkpoint', retry);
      }
      if (sectionTest) {
        add('Restart section', recover);
        add('Choose another section', () => renderScreen('section-tests'));
      } else {
        if (!inOrigin()) add('Return to camp', recover);
        add('Main menu', () => renderScreen('menu'));
      }
    } else if (screen === 'lost') {
      const reason = state.hazard === 'weaver' ? 'The web spider caught you in its territory.'
        : state.hazard === 'spider' ? 'The hunting spider caught you.'
        : state.hazard === 'centipede' ? 'The centipede caught you.'
        : state.hazard === 'spikes' ? 'Sharp crystals caught the cricket.'
        : state.hazard === 'water' ? 'The current swept the cricket away.'
        : state.hazard === 'pool' ? 'The cricket fell into a spore pool.'
        : state.hazard === 'shard' ? 'The brittle crystals shattered into the forge.'
        : state.hazard === 'ant' ? 'The ants crowded the pantry.'
        : state.hazard === 'snow' ? 'The cricket crashed on the slope.'
        : state.hazard === 'rail' ? 'The acorn cart came off the rails.'
        : state.hazard === 'timber' ? 'The cart hit fallen timber.'
        : state.hazard === 'bramble' ? 'The kite caught on the brambles.' : 'The cricket missed a landing.';
      describe(retryAt ? reason + ' Back to the perch in a moment.' : reason);
      if (state.checkpoint) add('Retry from checkpoint', retry, true);
      add(sectionTest ? 'Restart section' : 'Return to camp', recover, !state.checkpoint);
      if (sectionTest) add('Choose another section', () => renderScreen('section-tests'));
    } else {
      if (progress === adventure) {
        describe('You step back into the meadow as dawn lights the grass.');
        if (adventure.run?.finishedMs !== undefined) {
          const time = document.createElement('p');
          time.className = 'finish-time';
          time.textContent = leaderboard.format(adventure.run.finishedMs);
          time.setAttribute('aria-label', 'Adventure time ' + time.textContent);
          card.append(time);
          add(adventure.run.submitted ? 'Leaderboard' : 'Post time', () => renderScreen('leaderboard'), true);
        }
        describe(progress.visited.size + ' of ' + Object.keys(activeLevels()).length + ' sections cleared');
      } else {
        describe(progress.visited.size + ' of ' + Object.keys(activeLevels()).length + ' chambers explored.');
      }
      if (progress !== adventure && !state.level.oneWay) add('Keep exploring', recover, true);
      add('Main menu', () => renderScreen('menu'));
    }
    card.append(actions);
    overlay.append(card);
    if (focus) card.querySelector('button, select')?.focus({ preventScroll: true });
  }

  function cameraTarget() {
    const xAnchor = state.level.track ? field.width * 0.24 : portrait ? field.width * 0.48 : 400;
    const falling = inOrigin() && progress.origin === 'surface' && state.player.y > NinjaOrigin.surface;
    const yAnchor = state.arcade?.mode === 'ski' ? field.height * 0.30
      : state.arcade?.mode === 'kite' ? field.height * 0.70
      : portrait ? field.height * (falling ? 0.42 : 0.56)
      : state.arcade && state.level.vertical ? field.height * 0.67 : 330;
    const top = portrait && inOrigin() ? Math.min(0, NinjaOrigin.surface - field.height * 0.6)
      : Math.min(0, ((state.level.height || 540) - field.height) / 2);
    return {
      x: state.level.vertical ? 0 : Math.max(0, Math.min(state.level.width - field.width, state.player.x - xAnchor)),
      y: Math.max(top, Math.min(Math.max(top, (state.level.height || 540) - field.height), state.player.y - yAnchor))
    };
  }

  function resizeField() {
    const bounds = field.getBoundingClientRect();
    portrait = bounds.height > bounds.width;
    const vertical = field.parentElement.classList.contains('vertical-room');
    const ending = screen === 'won' && progress === adventure;
    const width = ending ? NinjaOrigin.level.width : vertical ? state.level.width : portrait ? 540 : 960;
    const height = portrait || vertical ? Math.round(width * bounds.height / bounds.width) : 540;
    if (field.width === width && field.height === height) return;
    field.width = width;
    field.height = height;
    clearAim();
    walkPointer = undefined;
    camera = cameraTarget();
  }

  function syncSectionControls(playing) {
    const arcadeActive = playing && state.arcade && !state.sectionWalk;
    walkControls.hidden = !playing || (!state.sectionWalk &&
      (state.level.track || ['cannon', 'slice', 'sling'].includes(state.arcade?.mode) ||
      !(inOrigin() || progress.chamber === 'dojo' || state.level.parkour || state.combat || state.arcade)));
    cannonControls.hidden = !arcadeActive || state.arcade.mode !== 'cannon';
    arcadeAction.hidden = !arcadeActive || ['cannon', 'slice', 'sling'].includes(state.arcade.mode);
    if (!arcadeAction.hidden) arcadeAction.textContent = { ski: 'Hop', cart: 'Jump', chef: 'Throw', cannon: 'Fire', kite: 'Boost' }[state.arcade.mode];
  }

  function loadState(next, restoreHealth = false) {
    state = next;
    field.parentElement.classList.toggle('vertical-room', Boolean(state.level.vertical));
    resizeField();
    if (sectionTest && state.level.checkpoints) {
      physics.enableHealth(state);
    } else if (progress === expedition && state.level.checkpoints) {
      physics.enableHealth(state, restoreHealth ? undefined : expedition.health);
      if (expedition.health !== state.health) {
        expedition.health = state.health;
        saveExpedition();
      }
    }
    healthPanel.hidden = state.health === undefined;
    state.combat = NinjaCombat.create(state.level);
    state.arcade = OrdinaryArcade.create(state.level, state.player);
    state.closedExits = new Set(state.level.exits.filter(exit => state.arcade || !progressRules.isOpen(progress, exit)));
    OrdinaryArcade.prepareSection(state);
    touchCrouch = false;
    crouchButton.setAttribute('aria-pressed', 'false');
    camera = cameraTarget();
    wrapNotice = 0;
    retryAt = 0;
    elapsed = 0;
    if (inOrigin()) {
      NinjaOrigin.configure(state, progress.origin);
      currentLevel.textContent = progress.origin === 'surface' ? state.level.name : 'Hidden Training Hall';
    } else {
      currentLevel.textContent = state.level.name;
    }
    renderScreen('playing');
  }

  function startPlaytest(chamber) {
    if (progress === expedition) progress = progressRules.load(undefined, trials);
    playtestRoom = chamber;
    trialExit = undefined;
    progress.chamber = chamber;
    progress.visited.add(chamber);
    progress.sound = expedition.sound;
    const level = activeLevels()[chamber];
    if (level.retryPerch) loadPerch(level);
    else recover();
  }

  function startExpedition(selected) {
    progress = expedition = selected;
    syncSound();
    if (selected === adventure) {
      if (adventure.origin === 'surface' && !adventure.run && crypto.randomUUID) {
        adventure.run = leaderboard.start(crypto.randomUUID());
      }
      adventure.started = true;
      lastRunSave = adventure.run?.activeMs || 0;
      saveExpedition();
    }
    if (selected === adventure && adventure.finished) {
      renderScreen('won');
    } else if (selected === adventure && adventure.origin !== 'complete') {
      enterOrigin();
    } else {
      resumeExpedition();
    }
  }

  function enterOrigin() {
    const start = progress.origin === 'suited' ? [NinjaOrigin.outfit.x, NinjaOrigin.outfit.y] :
      progress.origin === 'dojo' ? NinjaOrigin.landing : undefined;
    loadState(physics.create(NinjaOrigin.level, start));
  }

  function advanceOrigin(exit) {
    if (exit === NinjaOrigin.outfit) {
      progress.origin = 'suited';
      NinjaOrigin.configure(state, progress.origin);
      tone(295, 690, 0.3);
      updateHud();
    } else if (sectionTest) {
      renderScreen('test-complete');
    } else {
      progress.origin = 'complete';
      tone(280, 435, 0.3);
      resumeExpedition();
    }
    if (progress === expedition) saveExpedition();
  }

  function resumeExpedition() {
    const level = activeLevels()[expedition.chamber];
    const next = physics.create(level, expedition.checkpoint);
    next.checkpoint = expedition.checkpoint;
    loadState(next);
  }

  function recover() {
    if (sectionTest) {
      startSectionTest(sectionTest);
      return;
    }
    if (inOrigin() && progress === adventure && adventure.origin !== 'complete') {
      enterOrigin();
      return;
    }
    loadState(physics.create(activeLevels()[progress.chamber]), state.status === 'lost');
  }

  function loadPerch(level) {
    const next = physics.create(level, level.retryPerch);
    next.checkpoint = level.retryPerch;
    loadState(next);
    const patrol = state.combat.creatures.find(creature => creature.kind === 'centipede');
    patrol.x = level.perchPatrolStart;
  }

  function retry() {
    const { level, checkpoint } = state;
    if (level.retryPerch && checkpoint === level.retryPerch) {
      loadPerch(level);
      return;
    }
    const next = physics.create(level, checkpoint);
    next.checkpoint = checkpoint;
    loadState(next, true);
  }

  function nearbyInteraction(allowWalking = false) {
    return state.sectionWalk?.station ? OrdinaryArcade.nearbyOutfit(state) : physics.nearbyExit(state, allowWalking);
  }

  function startPassageFade(arrive) {
    if (reducedMotion.matches || document.hidden) {
      arrive();
      return;
    }
    clearAim();
    walkKeys.clear();
    walkTouch = 0;
    walkPointer = undefined;
    cartButtonDown = false;
    passageFade = { arrive, since: performance.now() };
    transitionTitle.textContent = '';
    transitionCurtain.dataset.phase = 'closing';
    transitionCurtain.style.opacity = '0';
    transitionCurtain.hidden = false;
  }

  function updatePassageFade(now, finish = false) {
    if (!passageFade) return;
    const fade = passageFade;
    if (fade.arrive) {
      const progress = Math.max(0, (now - fade.since) / 190);
      if (!finish && progress < 1) {
        transitionCurtain.style.opacity = String(progress * progress * (3 - 2 * progress));
        return;
      }
      const arrive = fade.arrive;
      fade.arrive = undefined;
      fade.since = now;
      transitionCurtain.style.opacity = '1';
      transitionCurtain.dataset.phase = 'opening';
      arrive();
      transitionTitle.textContent = screen === 'playing' ? currentLevel.textContent : '';
    }
    const progress = (now - fade.since) / 390;
    if (finish || progress >= 1) {
      passageFade = undefined;
      transitionCurtain.hidden = true;
      delete transitionCurtain.dataset.phase;
      return;
    }
    transitionCurtain.style.opacity = String(1 - progress * progress * (3 - 2 * progress));
  }

  function traverse(continueFromPlaytest = false, exit = nearbyInteraction()) {
    if (screen !== 'playing' || aim || passageFade?.arrive || !exit) return;
    if (exit === state.sectionWalk?.station) {
      if (OrdinaryArcade.suitUp(state)) {
        walkPointer = undefined;
        walkKeys.clear();
        walkTouch = 0;
        tone(295, 690, 0.3);
        updateHud();
      }
      return;
    }
    if (inOrigin() && exit === NinjaOrigin.outfit) {
      advanceOrigin(exit);
      return;
    }
    startPassageFade(() => arriveThroughPassage(exit, continueFromPlaytest));
  }

  function arriveThroughPassage(exit, continueFromPlaytest) {
    if (inOrigin()) {
      advanceOrigin(exit);
      return;
    }
    if (sectionTest) {
      renderScreen('test-complete');
      return;
    }
    if (exit.to === 'finish') {
      renderScreen('crossed');
      return;
    }
    if (playtestRoom && progress.chamber === playtestRoom && exit.to !== 'surface' && !continueFromPlaytest &&
        (exit.to === playtestTargets[playtestRoom] || (playtestRoom === 'flood' && exit.to === 'well'))) {
      trialExit = exit.to;
      renderScreen('crossed');
      return;
    }
    const next = progressRules.travel(progress, activeLevels(), exit, state.stamina, physics);
    if (exit.to === 'surface' && progress === adventure) leaderboard.finish(adventure.run);
    if (progress === expedition) saveExpedition();
    if (exit.to === 'surface') {
      if (progress === adventure) {
        tone(330, 410, 0.25);
        tone(440, 520, 0.31, 0.15);
        tone(660, 720, 0.55, 0.31);
      } else {
        tone(330, 820, 0.45);
      }
      renderScreen(playtestRoom === 'gate' ? 'crossed' : 'won');
    } else {
      tone(280, 185, 0.22);
      if (progress === expedition) next.checkpoint = expedition.checkpoint;
      loadState(next);
    }
  }

  function openingHint() {
    const touch = touchScreen.matches;
    if (state.arcade?.sling) {
      const left = state.arcade.sling.blocks.filter(block => block.kind === 'seal' && block.hp > 0).length;
      return left + (left === 1 ? ' resin lock left.' : ' resin locks left.') + ' Aim at timber supports. Drag back and release to fire.';
    }
    if (state.arcade?.slicing) {
      const { round, cut } = state.arcade.slicing;
      const quotas = state.level.slicing.quotas;
      return 'Wave ' + (round + 1) + '/' + quotas.length + ' · Pods ' + cut + '/' + quotas[round] +
        '. Swipe through glowing pods. Avoid jagged crystals.';
    }
    if (state.arcade?.mode === 'cannon') {
      const armor = state.arcade.cannon.armor;
      return 'Bunker armor ' + armor + '/3. Clear the dirt shielding it. ' +
        (touch ? 'Set angle and velocity, then tap Fire.' : '↑/↓ Angle · ←/→ Velocity · Space Fire');
    }
    if (state.arcade?.mode === 'chef') {
      const ants = state.arcade.ants;
      if (ants.some(ant => ant.practice)) return touch
        ? 'Tap the lone ant ahead to throw. Hold the field to move.'
        : 'Try a throw at the lone ant ahead. Space throws, ←/→ turns, ↑ thrusts.';
      return ants.length + (ants.length === 1 ? ' ant left. ' : ' ants left. ') +
        (touch ? 'Hold to steer. Tap to throw.' : 'Turn with ←/→, thrust with ↑, and throw with Space.');
    }
    if (state.level.track) {
      const { x } = state.player;
      if (x < 760) return touch ? 'Tap near the first rail gap to jump.' : 'Press Space near the first rail gap to jump.';
      if (x < 1290) return 'Hold your jump to reach the high rail.';
      if (state.checkpoint && Math.abs(x - state.level.track.midpoint[0]) < 120) return 'Checkpoint';
      return '';
    }
    if (state.arcade?.mode === 'ski') return state.player.y < 820
      ? (touch ? 'Tap Hop to clear the first rock. Hold either side to carve and slow down.'
        : 'Press Space to hop over the first rock. Steer with ←/→ to carve and slow down.')
      : 'Carve to slow down through the rocks.';
    if (state.arcade?.mode === 'kite') return state.player.y < 620 ? 'Daylight ahead. Steer toward the landing.'
      : touch ? 'Hold either side to steer. Tap Boost to pass the brambles.'
        : 'Steer with ←/→ and press Space to boost past the brambles.';

    if (inOrigin()) {
      if (progress.origin === 'surface') return state.player.y > NinjaOrigin.surface + 20 ?
        (state.player.y > NinjaOrigin.floor - 740 ? 'A warm light flickers far below.' : 'The meadow disappears above.') : 'Hold right or touch and hold ahead to walk.';
      if (progress.origin === 'dojo') return 'Walk to the lit stand and put on your climbing gear.';
      return 'Drag back and release to jump the training pit. The tunnel beyond begins your climb.';
    }
    if (state.level.parkour && state.player.y > state.level.camp[1] - 410) {
      return 'Release a jump toward the near wall, then pull back again to spring to the other side.';
    }
    const climb = state.level.climbs?.find(chamber =>
      Math.abs(state.player.x - (chamber.x + 125)) < 255 && state.player.y >= chamber.top - 30);
    if (climb) {
      const destination = climb.to === 'surface' ? 'Surface' : activeLevels()[climb.to].name;
      return climb.kind === 'walls' ?
        destination + ' is above. Jump into the rough wall, then jump off toward the opposite side.' :
        destination + ' is above. Follow the ledges and collect amber food as you climb.';
    }
    const descent = state.level.sinks?.find(pit =>
      state.player.x > pit.x - 75 && state.player.x < pit.x + pit.w + 75);
    if (descent) return activeLevels()[descent.to].name + ' lies deeper. Drop between the ledges to reach its arch.';
    const crawlspace = state.level.tunnels?.find(tunnel => tunnel.kind === 'crawl' &&
      state.player.x >= tunnel.x - 110 && state.player.x <= tunnel.x + tunnel.w + 110 &&
      state.player.y > tunnel.y - 35);
    if (crawlspace) return 'Crouch to crawl under the low roof, or jump onto the ledge above.';
    if (state.level !== CricketLevels.hush || progress.visited.size !== 1) return state.level.hint;
    const { x } = state.player;
    if (x < 343) return 'Hold the ground to the right to walk. You can also use the arrow keys.';
    if (x < 422) return 'Try a short drag anywhere to hop the crack. On a keyboard, press ↑ while walking.';
    if (x < 515) {
      const food = state.food.find(pickup => pickup.x === 445);
      if (food?.eaten) return 'Amber food restored stamina. Pull farther down and left to clear the wider gap.';
      if (state.stamina < 95) return 'Touch the glowing amber food to refill your stamina.';
    }
    if (x < 575) return 'Pull farther down and left, then release to jump the wider gap.';
    if (x < 832) return 'Choose an arch: Root Gallery climbs upward. Flooded Tunnels drops into water.';
    return state.level.hint;
  }

  function updateHud() {
    if (state.health !== undefined && healthMeter.value !== state.health) {
      healthMeter.value = state.health;
      healthValue.textContent = state.health + ' / ' + physics.settings.maxHealth;
    }
    const percent = Math.ceil(state.stamina);
    if (percent !== shownStamina) {
      shownStamina = percent;
      staminaMeter.value = percent;
      staminaValue.textContent = percent + '%';
    }
    if (aim && !state.arcade?.sling && (aim.stamina !== state.stamina || aim.playerX !== state.player.x || aim.playerY !== state.player.y)) {
      refreshAim();
    }
    const exit = nearbyInteraction();
    syncSectionControls(true);
    if (exit !== activeExit || (exit && passage.hidden)) {
      activeExit = exit;
      passage.hidden = !exit;
      if (exit) {
        passage.textContent = exit === NinjaOrigin.outfit || exit === state.sectionWalk?.station ? 'Suit up'
          : exit === NinjaOrigin.departure ? 'Begin the journey'
          : exit.to === 'surface' ? 'Reach the surface'
          : exit.to === 'finish' ? (state.combat ? 'Leave ' + state.level.name : 'Finish training')
          : exit.link ? 'Enter upper passage' : 'Enter ' + (exit.title || activeLevels()[exit.to].name);
      }
    }
    if (state.sectionWalk) {
      const message = state.sectionWalk.station
        ? exit ? 'Press ↑ or tap Suit up to start.' : 'Walk to the gear rack.'
        : !state.grounded ? 'Landing.' : exit ? 'The exit is open.' : 'Walk to the exit.';
      if (hint.textContent !== message) hint.textContent = message;
      return;
    }
    if (state.arcade) {
      arcadeAction.disabled = (!state.level.track && !OrdinaryArcade.canAct(state)) || Boolean(exit);
      if (state.arcade.cannon) {
        const { angle, speed } = state.arcade.cannon;
        cannonAngle.value = Math.round(angle);
        cannonPower.value = Math.round(speed);
        cannonAngleValue.value = cannonAngle.value + '°';
        cannonPowerValue.value = cannonPower.value;
        cannonFire.disabled = arcadeAction.disabled;
        cannonControls.hidden = Boolean(exit);
      }
      const message = exit ? 'The exit is open.' : openingHint();
      if (hint.textContent !== message) hint.textContent = message;
      return;
    }
    const canStrike = NinjaCombat.canStrike(state);
    if (state.combat) sword.disabled = !canStrike;
    const target = canStrike ? NinjaCombat.targets(state)[0] : undefined;
    const creatures = state.combat?.creatures;
    const nearby = state.level.checkpoints ? creatures?.filter(creature =>
      Math.abs(creature.x - state.player.x) < 390 && Math.abs(creature.y - state.player.y) < 190) : creatures;
    const predator = nearby?.find(creature => creature.stagger > 0) || target || nearby?.[0];
    const name = predator?.kind === 'weaver' ? 'Web spider' : predator?.kind === 'spider' ? 'Spider' : 'Centipede';
    const clash = state.combat?.clash;
    const closeToClash = clash && Math.abs(state.player.x - clash.guard.x) < 540 &&
      Math.abs(state.player.y - clash.guard.y) < 220;
    const message = wrapNotice > 0 ? 'Wrapped to the opposite edge.'
      : state.grip && state.level.retryPerch ? 'Root caught. Jump again to keep moving.'
      : closeToClash ? 'The predators are tangled. Aim for the glowing root beyond them.'
      : state.level.retryPerch && state.player.y < 780 && Math.abs(state.player.x - state.level.retryPerch[0]) < 125
        ? 'Watch from the perch. Wait for the clash, or take the upper shelves.'
      : state.combat?.flash && state.combat.result === 'cut' ? 'Web cut. Move before the spider reaches the strand.'
      : canStrike && NinjaCombat.reachableWeb(state) ? 'Strand in reach. Double-click or double-tap to cut it.'
      : predator?.mode === 'investigate' ? 'The web spider is checking the strand.'
      : predator?.mode === 'guard' && !predator.stagger ? 'The spider guards this stretch. Get above it or leave its territory.'
      : predator?.stagger > 0 ? name + ' staggered. Jump past!'
      : target ? name + ' in reach. Double-click or double-tap, then jump past.'
      : predator?.mode === 'alert' ? 'The spider spotted you.'
      : predator?.mode === 'chase' ? 'Spider pursuing. Break its line of sight.'
      : predator?.mode === 'return' ? 'The spider lost sight of you.'
      : state.fracture?.life > 0 ? 'Crystal shattered.'
      : state.inUpdraft ? 'Updraft carrying you.'
      : state.player.crouched ? 'Crouched. Hold a direction or touch the ground to crawl.'
      : state.wall ? state.wall.material.name + ' · Pull into the wall to jump away.'
      : state.grip ? 'Root caught. Pull back to jump again.'
      : state.damageGrace && ['spikes', 'pool', 'water'].includes(state.hazard) ? 'Hurt. Jump clear while you have time.'
      : state.healTime > 0 ? 'Resting at the lantern is restoring health.'
      : !physics.velocity(0, -20, state.stamina) ? 'Stamina depleted. Rest at a lantern or return to camp.'
      : openingHint();
    if (hint.textContent !== message) hint.textContent = message;
  }

  function point(event) {
    const bounds = field.getBoundingClientRect();
    return [(event.clientX - bounds.left) * field.width / bounds.width + camera.x, (event.clientY - bounds.top) * field.height / bounds.height + camera.y];
  }

  const walkDelay = 170;
  const dragThreshold = 6;
  const doubleTapDelay = 320;
  const doubleTapRadius = 24;

  field.addEventListener('pointerdown', event => {
    if (screen !== 'playing' || (state.arcade?.mode === 'cannon' && !state.sectionWalk) || aim || walkPointer || event.button !== 0) return;
    if (state.arcade?.sling && !state.sectionWalk) {
      if (!OrdinaryArcade.slingReady(state)) return;
      const [x, y] = point(event);
      aim = { id: event.pointerId, x, y, dx: 0, dy: 0 };
      field.setPointerCapture(event.pointerId);
      return;
    }
    const [x, y] = point(event);
    const bounds = field.getBoundingClientRect();
    const targetRadius = Math.max(31, 24 * field.width / bounds.width);
    walkPointer = {
      id: event.pointerId, started: performance.now(),
      x: Math.max(8, Math.min(state.level.width - 8, x)), y,
      clientX: event.clientX, clientY: event.clientY,
      scaleX: field.width / bounds.width, scaleY: field.height / bounds.height,
      canWalk: Math.hypot(state.player.x - x, state.player.y - y) > targetRadius
    };
    field.setPointerCapture(event.pointerId);
    if (state.level.track && !state.sectionWalk) arcadeInteract();
  });

  function updateGesture(event) {
    if (state.arcade?.sling && aim?.id === event.pointerId) {
      const [x, y] = point(event);
      aim.dx = aim.x - x;
      aim.dy = aim.y - y;
      return;
    }
    if (state.arcade?.slicing && !state.sectionWalk && walkPointer?.id === event.pointerId) {
      const next = point(event);
      OrdinaryArcade.slice(state, [walkPointer.x, walkPointer.y], next);
      [walkPointer.x, walkPointer.y] = next;
      return;
    }
    if (state.arcade || state.sectionWalk) {
      if (walkPointer?.id === event.pointerId) {
        if (Math.hypot(event.clientX - walkPointer.clientX, event.clientY - walkPointer.clientY) > dragThreshold) {
          walkPointer.moved = true;
        }
        [walkPointer.x, walkPointer.y] = point(event);
      }
      return;
    }
    if (walkPointer?.id === event.pointerId) {
      const dx = walkPointer.clientX - event.clientX;
      const dy = walkPointer.clientY - event.clientY;
      if ((inOrigin() && !state.player.suited) || Math.hypot(dx, dy) < dragThreshold) return;
      aim = walkPointer;
      walkPointer = undefined;
      lastSwordTap = undefined;
    }
    if (aim?.id !== event.pointerId) return;
    aim.dx = (aim.clientX - event.clientX) * aim.scaleX;
    aim.dy = (aim.clientY - event.clientY) * aim.scaleY;
    refreshAim();
  }

  function refreshAim() {
    aim.stamina = state.stamina;
    aim.playerX = state.player.x;
    aim.playerY = state.player.y;
    dots = physics.trajectory(state, aim.dx, aim.dy, true);
  }

  field.addEventListener('pointermove', updateGesture);
  field.addEventListener('pointerup', event => {
    updateGesture(event);
    if (walkPointer?.id === event.pointerId) {
      const now = performance.now();
      const shortPress = now - walkPointer.started < walkDelay && !walkPointer.moved;
      walkPointer = undefined;
      if (state.sectionWalk) return;
      if (state.arcade) {
        if (shortPress && !state.level.track) arcadeInteract(point(event));
        return;
      }
      if (!shortPress || !state.combat) {
        lastSwordTap = undefined;
        return;
      }
      const { clientX: x, clientY: y, pointerType } = event;
      const previousTap = lastSwordTap;
      if (previousTap && pointerType === previousTap.pointerType &&
          now - previousTap.time <= doubleTapDelay &&
          Math.hypot(x - previousTap.x, y - previousTap.y) <= doubleTapRadius) {
        lastSwordTap = undefined;
        swingSword();
      } else {
        lastSwordTap = { x, y, pointerType, time: now };
      }
      return;
    }
    if (aim?.id !== event.pointerId) return;
    const launched = state.arcade?.sling ? OrdinaryArcade.fireSeed(state, aim.dx, aim.dy)
      : physics.launch(state, aim.dx, aim.dy, true);
    if (launched) tone(135, 280, 0.16);
    clearAim();
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    field.addEventListener(type, event => {
      if (aim?.id === event.pointerId) clearAim();
      if (walkPointer?.id === event.pointerId) {
        walkPointer = undefined;
        lastSwordTap = undefined;
      }
    });
  }

  for (const control of walkControls.querySelectorAll('button')) {
    control.addEventListener('pointerdown', event => {
      control.setPointerCapture(event.pointerId);
      walkTouch = Number(control.dataset.walk);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      control.addEventListener(type, () => { walkTouch = 0; });
    }
  }

  window.addEventListener('blur', () => {
    walkKeys.clear();
    walkTouch = 0;
    cartButtonDown = false;
    walkPointer = undefined;
    lastSwordTap = undefined;
  });
  window.addEventListener('keyup', event => walkKeys.delete(event.key.toLowerCase()));

  function swingSword() {
    if (screen === 'playing' && !aim && NinjaCombat.strike(state)) {
      const staggered = state.combat.result === 'staggered';
      tone(staggered ? 510 : 290, 110, 0.15);
      updateHud();
    }
  }

  crouchButton.addEventListener('click', () => {
    touchCrouch = !touchCrouch;
    crouchButton.setAttribute('aria-pressed', String(touchCrouch));
  });
  sword.addEventListener('click', swingSword);
  mute.addEventListener('click', () => {
    if (sectionTest) {
      progress.sound = !progress.sound;
      syncSound();
      return;
    }
    expedition.sound = !expedition.sound;
    progress.sound = expedition.sound;
    saveExpedition();
    syncSound();
    tone(370, 630, 0.13);
  });
  function arcadeInteract(target) {
    if (screen !== 'playing' || !OrdinaryArcade.act(state, target)) return;
    if (!state.arcade.queuedHop) tone(215, 430, 0.11);
  }

  function arcadeInput() {
    if (state.level.track) return { hold: walkKeys.has(' ') || walkKeys.has('arrowup') || !!walkPointer || cartButtonDown };
    const left = walkKeys.has('arrowleft') || walkKeys.has('a');
    const right = walkKeys.has('arrowright') || walkKeys.has('d');
    const up = walkKeys.has('arrowup') || walkKeys.has('w');
    const down = walkKeys.has('arrowdown') || walkKeys.has('s');
    if (state.arcade.mode === 'cannon') return { x: Number(right) - Number(left), y: Number(down) - Number(up) };
    const target = walkPointer && (walkPointer.moved || performance.now() - walkPointer.started >= walkDelay) ?
      [walkPointer.x, walkPointer.y] : undefined;
    return { x: walkTouch || Number(right) - Number(left), y: Number(down) - Number(up), target };
  }

  for (const control of [cannonAngle, cannonPower]) {
    control.addEventListener('input', () => {
      if (screen !== 'playing' || !state.arcade?.cannon) return;
      const { angle, speed } = state.arcade.cannon;
      OrdinaryArcade.aimCannon(state, control === cannonAngle ? cannonAngle.valueAsNumber : angle,
        control === cannonPower ? cannonPower.valueAsNumber : speed);
    });
  }
  cannonFire.addEventListener('click', () => arcadeInteract());

  arcadeAction.addEventListener('pointerdown', event => {
    if (!state.level.track) return;
    arcadeAction.setPointerCapture(event.pointerId);
    cartButtonDown = true;
    arcadeInteract();
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    arcadeAction.addEventListener(event, () => { cartButtonDown = false; });
  }
  arcadeAction.addEventListener('click', event => {
    if (!state.level.track || event.detail === 0) arcadeInteract();
  });
  camp.addEventListener('click', recover);
  passage.addEventListener('click', () => traverse());
  document.querySelector('#map').addEventListener('click', () => renderScreen('map'));
  document.querySelector('#pause').addEventListener('click', () => renderScreen('paused'));
  window.addEventListener('keydown', event => {
    if (passageFade?.arrive) {
      event.preventDefault();
      return;
    }
    const key = event.key.toLowerCase();
    if ((event.target === cannonAngle || event.target === cannonPower) && key.startsWith('arrow')) return;
    if (screen === 'playing' && state.arcade && !state.sectionWalk) {
      if (key === ' ' || key === 'arrowup') {
        event.preventDefault();
        const exit = nearbyInteraction(true);
        if (!event.repeat && exit && key === 'arrowup') traverse(false, exit);
        else if (key === 'arrowup' && ['chef', 'cannon'].includes(state.arcade.mode)) walkKeys.add(key);
        else {
          if (state.level.track) walkKeys.add(key);
          if (!event.repeat) arcadeInteract();
        }
        return;
      }
      if (key === 'w' || key === 's') {
        walkKeys.add(key);
        return;
      }
    }
    if (screen === 'playing' && ['arrowleft', 'arrowright', 'arrowdown', 'a', 'd'].includes(key)) {
      event.preventDefault();
      walkKeys.add(key);
      return;
    }
    if (screen === 'playing' && key === 'arrowup') {
      event.preventDefault();
      if (event.repeat || aim) return;
      const exit = nearbyInteraction(true);
      if (exit) traverse(false, exit);
      else if (!state.sectionWalk && (!inOrigin() || state.player.suited) && !touchCrouch && !walkKeys.has('arrowdown') && physics.hop(state)) {
        tone(165, 235, 0.12);
      }
      return;
    }
    if (event.repeat) return;
    if (key === 'escape' && screen === 'playing') renderScreen('paused');
    else if (key === 'escape' && ['paused', 'map'].includes(screen)) renderScreen('playing');
    else if (key === 'm' && screen === 'map') renderScreen('playing');
    else if (key === 'm' && screen === 'playing' && !inOrigin()) renderScreen('map');
    else if (key === 'r' && ['playing', 'lost'].includes(screen)) state.checkpoint ? retry() : recover();
    else if (key === 'e' && screen === 'playing') traverse();
    else if (key === 'f') swingSword();
  });
  window.addEventListener('pagehide', () => {
    updatePassageFade(performance.now(), true);
    if (progress === adventure && adventure.run) saveExpedition();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    updatePassageFade(performance.now(), true);
    if (screen === 'playing') renderScreen('paused', false);
  });

  function walkInput() {
    if (aim) return 0;
    if (walkPointer) {
      if (!walkPointer.canWalk || performance.now() - walkPointer.started < walkDelay) return 0;
      const gap = walkPointer.x - state.player.x;
      return Math.abs(gap) <= 7 ? 0 : Math.sign(gap) * Math.min(1, Math.abs(gap) / 22);
    }
    const left = walkKeys.has('arrowleft') || walkKeys.has('a');
    const right = walkKeys.has('arrowright') || walkKeys.has('d');
    return walkTouch || Number(right) - Number(left);
  }

  function frame(now) {
    updatePassageFade(now);
    if (screen === 'lost' && retryAt && now >= retryAt && !document.hidden) retry();
    if (screen === 'playing' && !passageFade?.arrive) {
      const delta = Math.min(0.05, (now - previous) / 1000);
      if (!document.hidden && progress === adventure && adventure.run) {
        leaderboard.tick(adventure.run, Math.min(50, Math.floor(now) - Math.floor(previous)));
        if (adventure.run.activeMs >= lastRunSave + 5000) {
          lastRunSave = adventure.run.activeMs;
          saveExpedition();
        }
      }
      elapsed += delta;
      wrapNotice = Math.max(0, wrapNotice - delta);
      const checkpointBefore = state.checkpoint;
      const healthBefore = healthMeter.value;
      const wraps = state.wraps;
      const falls = state.fallRecovery;
      while (elapsed >= physics.settings.dt) {
        const bounced = state.springUsed;
        const brokenBefore = state.broken.size;
        const inUpdraft = state.inUpdraft;
        const heldRoot = state.grip;
        if (state.sectionWalk) {
          OrdinaryArcade.walkSection(state, walkInput(), physics.settings.dt);
        } else if (state.arcade) {
          const takeoffs = state.arcade.takeoffs;
          const landing = state.arcade.landing;
          OrdinaryArcade.step(state, arcadeInput(), physics.settings.dt);
          if (state.arcade.takeoffs !== takeoffs) tone(190, 395, 0.11);
          if (state.arcade.landing > (landing || 0)) tone(116, 78, 0.08);
        } else {
          physics.step(state, walkInput(), touchCrouch || walkKeys.has('arrowdown'));
          NinjaCombat.step(state, physics.settings.dt);
        }
        if (!bounced && state.springUsed) tone(215, 690, 0.22);
        if (state.broken.size > brokenBefore) tone(570, 135, 0.17);
        if (!inUpdraft && state.inUpdraft) tone(180, 390, 0.3);
        if (!heldRoot && state.grip) tone(330, state.level.retryPerch ? 720 : 240, 0.12);
        elapsed -= physics.settings.dt;
      }
      if (inOrigin() && progress.origin === 'surface' && NinjaOrigin.landed(state)) {
        progress.origin = 'dojo';
        currentLevel.textContent = 'Hidden Training Hall';
        NinjaOrigin.configure(state, progress.origin);
        tone(160, 240, 0.18);
        if (progress === expedition) saveExpedition();
      }
      if (state.arcade?.cue) {
        tone(...arcadeSounds[state.arcade.cue]);
        state.arcade.cue = undefined;
      }
      if (state.checkpoint && state.checkpoint !== checkpointBefore &&
          state.level.checkpoints?.some((point, index) => index > 0 && point === state.checkpoint)) {
        checkpointNotice.textContent = 'Checkpoint reached';
        checkpointNoticeUntil = now + 1450;
        tone(340, 540, 0.22);
      }
      if (checkpointNotice.textContent && now > checkpointNoticeUntil) checkpointNotice.textContent = '';
      if (state.health < healthBefore && state.status === 'playing') {
        tone(235, 105, 0.14);
        damageUntil = now + 180;
        clearAim();
      }
      stage.classList.toggle('damage-recent', !reducedMotion.matches && now < damageUntil);
      if (progress === expedition) {
        const newCheckpoint = state.checkpoint && expedition.checkpoint !== state.checkpoint;
        const healthChanged = state.health !== undefined && expedition.health !== state.health;
        if (newCheckpoint) expedition.checkpoint = state.checkpoint;
        if (healthChanged) expedition.health = state.health;
        if (newCheckpoint || healthChanged) saveExpedition();
      }
      if (state.wraps !== wraps || state.fallRecovery !== falls) {
        camera = cameraTarget();
        if (state.wraps !== wraps) wrapNotice = 0.9;
        clearAim();
      }

      if (!aim) {
        const target = cameraTarget();
        for (const axis of ['x', 'y']) {
          camera[axis] += (target[axis] - camera[axis]) * 0.12;
          if (Math.abs(target[axis] - camera[axis]) < 0.05) camera[axis] = target[axis];
        }
      }
      if (state.status === 'lost') {
        tone(190, 75, 0.25);
        if (state.level.retryPerch && state.checkpoint === state.level.retryPerch &&
            ['weaver', 'centipede'].includes(state.hazard) && state.player.x < 2050) retryAt = now + 720;
        renderScreen('lost');
      } else {
        updateHud();
      }
    }
    previous = now;
    const menu = screen === 'menu' || screen === 'section-tests';
    const ending = screen === 'won' && progress === adventure;
    if (ending) {
      CricketArt.draw(ctx, meadowEnding, 'origin', 0, undefined, [], now, false, undefined,
        NinjaOrigin.surface - field.height * 0.48, undefined, field.width, field.height);
    } else {
      CricketArt.draw(ctx, menu ? backdrop : state, menu ? 'hush' : inOrigin() ? 'origin' : progress.chamber,
        menu ? 0 : camera.x, aim, dots, now, menu, activeExit, menu ? 0 : camera.y,
        walkPointer?.canWalk && now - walkPointer.started >= walkDelay ? walkPointer : undefined, field.width, field.height);
    }
    requestAnimationFrame(frame);
  }

  const backdrop = physics.create(CricketLevels.hush);
  const meadowEnding = physics.create(NinjaOrigin.level, [456, NinjaOrigin.surface - 19]);
  NinjaOrigin.configure(meadowEnding, 'surface');
  syncSound();
  renderScreen('menu', false);
  resizeField();
  new ResizeObserver(resizeField).observe(field);
  requestAnimationFrame(frame);
})();
