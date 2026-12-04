const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { CricketPhysics: physics } = require('../physics.js');
const { CricketLevels: levels, NinjaPatrol, NinjaSpiderHollow } = require('../levels.js');
const { NinjaOrigin: origin } = require('../origin.js');
const { NinjaExpedition: campaign } = require('../expedition.js');
const { fromCamp, sporeWell, crystalVault, daybreakShaft, rootGallery, crossingGrotto, expeditionClimb } = require('./routes.cjs');

async function main() {
  const port = Number(process.argv[2]);
  assert.ok(port > 0, 'Pass the local Chrome DevTools port');
  const tabs = await fetch('http://127.0.0.1:' + port + '/json/list').then(response => response.json());
  const tab = tabs.find(candidate => candidate.type === 'page');
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((accept, reject) => {
    socket.addEventListener('open', accept, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let id = 0;
  const pending = new Map();
  const failures = [];
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.exceptionThrown') failures.push(message.params.exceptionDetails);
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.accept(message.result);
  });
  function send(method, params = {}) {
    return new Promise((accept, reject) => {
      pending.set(++id, { accept, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const value = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (value.exceptionDetails) throw new Error(value.exceptionDetails.exception?.description || expression);
    return value.result.value;
  }
  async function until(expression, attempts = 80) {
    for (let attempt = 0; attempt < attempts; attempt++) {
      if (await evaluate(expression)) return;
      await delay(50);
    }
    const screen = await evaluate('document.querySelector("#stage").innerText');
    assert.fail('Timed out waiting for ' + expression + '\n' + screen + '\n' + JSON.stringify(failures));
  }
  const click = label => evaluate(
    'Array.from(document.querySelectorAll("button")).find(button => button.textContent === ' +
      JSON.stringify(label) + ').click()'
  );
  const chooseAdventure = value => evaluate(`(() => {
    const select = document.querySelector('#adventure-mode');
    select.value = ${JSON.stringify(value)};
    select.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  async function pressUp() {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowUp', code: 'ArrowUp' });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowUp', code: 'ArrowUp' });
  }
  const heading = label => until('document.querySelector("#overlay h1, #overlay h2")?.textContent === ' + JSON.stringify(label));
  const file = pathToFileURL(resolve(__dirname, '../index.html')).href;
  const metrics = (width, height, mobile) => send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: mobile ? 2 : 1, mobile,
    screenOrientation: { type: width > height ? 'landscapePrimary' : 'portraitPrimary', angle: width > height ? 90 : 0 }
  });
  async function reload() {
    await evaluate('window.__cricketTestReload = true');
    await send('Page.reload');
    await until('window.__cricketTestReload !== true');
  }
  async function fieldPoint(x, y) {
    const bounds = await evaluate('document.querySelector("canvas").getBoundingClientRect().toJSON()');
    return { x: bounds.left + x * bounds.width / 960, y: bounds.top + y * bounds.height / 540 };
  }
  async function drag(start, end, touch) {
    if (touch) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
      await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...start, button: 'left', buttons: 1, clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...end, buttons: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...end, button: 'left', clickCount: 1 });
    }
  }

  async function tapField(x, y, touch) {
    const point = await fieldPoint(x, y);
    if (touch) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', buttons: 1, clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
    }
  }

  async function holdWalkToCrack(touch) {
    const point = await fieldPoint(360, 404);
    if (touch) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    } else {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', buttons: 1, clickCount: 1 });
    }
    await until('document.querySelector("#hint").textContent.startsWith("Try a short drag")');
    await delay(350);
    if (touch) {
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
    }
    await delay(120);
  }

  async function jump(state, dx, dy, touch = false, onLaunch) {
    const { x, y } = state.player;
    const { width, height } = await evaluate('({ width: document.querySelector("#field").width, height: document.querySelector("#field").height })');
    const portrait = height > width;
    const camera = Math.max(0, Math.min(state.level.width - width, x - (portrait ? width * 0.48 : 400)));
    const cameraY = Math.max(0, Math.min((state.level.height || 540) - height, y - (portrait ? height * 0.56 : 330)));
    const start = await fieldPoint((x - camera) * 960 / width, (y - cameraY) * 540 / height);
    const end = await fieldPoint((x - camera - dx) * 960 / width, (y - cameraY - dy) * 540 / height);
    await drag(start, end, touch);
    if (onLaunch) await onLaunch();
    assert.ok(physics.launch(state, dx, dy));
    let frames = 0;
    while (!physics.ready(state) && state.status === 'playing' && frames < 420) {
      physics.step(state);
      frames++;
    }
    await delay(frames * 1000 * physics.settings.dt + 450);
  }

  const label = name => until('document.querySelector("#current-level").textContent === ' + JSON.stringify(name));
  const clearSave = () => evaluate('localStorage.removeItem("cricket-jump-expedition-v1")');

  async function openPlaytest(name) {
    await click('Test Mode');
    await click('Playtests');
    await heading('Choose a playtest');
    await click(name + ' playtest');
    await label(name);
    await delay(120);
  }

  try {
    await send('Runtime.enable');
    await metrics(1280, 800, false);
    await send('Page.navigate', { url: file });
    await heading('Ordinary Cricket');
    await clearSave();
    await reload();
    await heading('Ordinary Cricket');
    await openPlaytest('Flooded Tunnels');
    const flood = physics.create(levels.flood);
    for (const vector of fromCamp.flood.roots) await jump(flood, ...vector);
    await until('!document.querySelector("#passage").hidden && document.querySelector("#passage").textContent === "Enter Root Gallery"');
    await click('Enter Root Gallery');
    await heading('You crossed Flooded Tunnels');
    await click('Continue to Root Gallery');
    await label('Root Gallery');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    console.log('Desktop Chrome: wet shaft drop, dry ledge climb, and Root Gallery shortcut');

    await openPlaytest('Hush Grotto');
    await label('Hush Grotto');
    await delay(120);
    await holdWalkToCrack(false);
    await drag(await fieldPoint(680, 215), await fieldPoint(653, 253), false);
    await until('document.querySelector("#hint").textContent.startsWith("Amber food restored")');
    await click('Return to camp');
    await delay(120);
    await holdWalkToCrack(false);
    const opening = physics.create(levels.hush, [355, 441]);
    for (const vector of [[27, -38], [62, -48]]) await jump(opening, ...vector);
    await until('document.querySelector("#hint").textContent.startsWith("Choose an arch")');
    await click('Enter Root Gallery');
    await label('Root Gallery');
    await clearSave();
    await reload();
    await heading('Ordinary Cricket');
    await click('Start exploring');
    await label('Hush Grotto');
    await delay(120);
    console.log('Desktop Chrome: opening walk, short hop, food, main jump and fork into Root Gallery');
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA' });
    await until('document.querySelector("#hint").textContent === "Wrapped to the opposite edge."');
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA' });
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    await clearSave();
    console.log('Desktop Chrome: walking off the left boundary wraps to the far side');

    await click('Test Mode');
    await click('Predator trials');
    await click('Crossing Grotto');
    await label('Crossing Grotto');
    const crossing = physics.create(levels.crossing, levels.crossing.retryPerch);
    const [first, ...through] = crossingGrotto.perch;
    await until('document.querySelector("#hint").textContent.startsWith("The predators are tangled")');
    await jump(crossing, ...first);
    await until('document.querySelector("#hint").textContent.startsWith("Root caught")');
    for (const vector of through) await jump(crossing, ...vector);
    await until('!document.querySelector("#passage").hidden && document.querySelector("#passage").textContent === "Enter Crystal Vault"');
    await click('Enter Crystal Vault');
    await heading('You crossed Crossing Grotto');
    await click('Continue to Crystal Vault');
    await label('Crystal Vault');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    console.log('Desktop Chrome: timed root catch from the perch, and Crystal Vault transition');

    await click('Test Mode');
    await click('Predator trials');
    await click('Web Hollow');
    await label('Web Hollow');
    await delay(120);
    const lowWeb = physics.create(levels.web);
    for (const vector of [[128, -88], [32, -40]]) await jump(lowWeb, ...vector);
    await until('document.querySelector("#hint").textContent.startsWith("Strand in reach")');
    await click('Sword');
    await until('document.querySelector("#hint").textContent.startsWith("Web cut")');
    await click('Return to camp');
    await delay(120);
    const highWeb = physics.create(levels.web);
    for (const vector of fromCamp.web.well) await jump(highWeb, ...vector);
    await until('!document.querySelector("#passage").hidden && document.querySelector("#passage").textContent === "Enter Spore Well"');
    await click('Enter Spore Well');
    await heading('You crossed Web Hollow');
    await click('Continue to Spore Well');
    await label('Spore Well');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    console.log('Desktop Chrome: Web Hollow sword cut, scrolling root route, and Spore Well transition');

    await click('Test Mode');
    await click('Predator trials');
    await click('Spider Hollow');
    await label('Spider Hollow');
    await delay(120);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'd', code: 'KeyD' });
    await until('document.querySelector("#hint").textContent.startsWith("Spider pursuing") || document.querySelector("#hint").textContent.startsWith("Spider in reach")');
    await heading('Lost in the dark');
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'd', code: 'KeyD' });
    await click('Return to camp');
    await delay(120);
    const spiders = physics.create(NinjaSpiderHollow);
    for (const vector of [[32, -79], [87, -89]]) await jump(spiders, ...vector);
    await until('!document.querySelector("#passage").hidden');
    await click('Leave Spider Hollow');
    await heading('You crossed Spider Hollow');
    await click('Main menu');
    console.log('Desktop Chrome: spider pursuit, contact, and shelf escape');

    await click('Test Mode');
    await click('Predator trials');
    await click('Patrol Tunnel');
    await label('Patrol Tunnel');
    await delay(120);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'd', code: 'KeyD' });
    await until('document.querySelector("#hint").textContent.startsWith("Centipede in reach")');
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'd', code: 'KeyD' });
    await tapField(450, 300, false);
    assert.equal(await evaluate('document.querySelector("#sword").disabled'), false);
    await tapField(450, 300, false);
    await until('document.querySelector("#hint").textContent.startsWith("Centipede staggered") && document.querySelector("#sword").disabled');
    await click('Return to camp');
    await delay(120);
    const patrol = physics.create(NinjaPatrol);
    for (const vector of [[54, -86], [60, -70], [45, -48]]) await jump(patrol, ...vector);
    await until('!document.querySelector("#passage").hidden');
    await click('Leave Patrol Tunnel');
    await heading('You crossed Patrol Tunnel');
    await click('Try another route');
    await label('Patrol Tunnel');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    assert.equal(await evaluate('localStorage.getItem("cricket-jump-expedition-v1")'), null);
    console.log('Desktop Chrome: centipede encounter, sword stagger, shelf bypass and replay');

    await click('Test Mode');
    await click('Movement Dojo');
    await label('Movement Dojo');
    await delay(120);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowUp', code: 'ArrowUp' });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowUp', code: 'ArrowUp' });
    await until('document.querySelector("#stamina").value < 100');
    await delay(900);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown' });
    await until('document.querySelector("#hint").textContent.startsWith("Crouched")');
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight' });
    await delay(1100);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowDown', code: 'ArrowDown' });
    assert.match(await evaluate('document.querySelector("#hint").textContent'), /^Crouched/);
    await until('!document.querySelector("#hint").textContent.startsWith("Crouched")');
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight' });
    await click('Return to camp');
    await delay(120);
    console.log('Desktop Chrome: Up-arrow hop, Down-arrow crouch, and crawl with clearance');
    await drag(await fieldPoint(365, 441), await fieldPoint(425, 533), false);
    await until('document.querySelector("#hint").textContent.startsWith("Rough stone")');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    console.log('Desktop Chrome: Ordinary Cricket title, dojo, drag launch and wall attachment');

    await openPlaytest('Root Gallery');
    const roots = physics.create(levels.roots);
    for (const [index, pull] of rootGallery.grips.entries()) {
      await jump(roots, ...pull);
      if (index < 3) await until('document.querySelector("#hint").textContent === "Root caught. Pull back to jump again."');
    }
    await until('!document.querySelector("#passage").hidden && document.querySelector("#passage").textContent === "Enter Crystal Vault"');
    await click('Enter Crystal Vault');
    await heading('You crossed Root Gallery');
    await click('Try another route');
    await label('Root Gallery');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    assert.equal(await evaluate('localStorage.getItem("cricket-jump-expedition-v1")'), null);
    console.log('Desktop Chrome: chained three root catches to Crystal Vault, replay and isolated save');

    await openPlaytest('Daybreak Shaft');
    const daybreak = physics.create(levels.gate);
    await jump(daybreak, ...daybreakShaft.updraft[0]);
    await jump(daybreak, ...daybreakShaft.updraft[1], false,
      () => until('document.querySelector("#hint").textContent === "Updraft carrying you."'));
    assert.equal(daybreak.player.y, 109);
    await jump(daybreak, ...daybreakShaft.updraft[2]);
    await until('!document.querySelector("#passage").hidden && document.querySelector("#passage").textContent === "Reach the surface"');
    await click('Reach the surface');
    await heading('You reached the surface');
    await click('Try another route');
    await label('Daybreak Shaft');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    assert.equal(await evaluate('localStorage.getItem("cricket-jump-expedition-v1")'), null);
    console.log('Desktop Chrome: Daybreak updraft, surface arrival, replay and isolated save');

    await openPlaytest('Crystal Vault');
    await drag(await fieldPoint(285, 436), await fieldPoint(185, 451), false);
    await until('document.querySelector("#hint").textContent === "Crystal shattered."');
    await click('Return to camp');
    await delay(120);
    const crystal = physics.create(levels.crystal);
    for (const pull of crystalVault.upper) await jump(crystal, ...pull);
    await until('!document.querySelector("#passage").hidden && document.querySelector("#passage").textContent === "Enter Daybreak Shaft"');
    await click('Enter Daybreak Shaft');
    await heading('You crossed Crystal Vault');
    await click('Try another route');
    await label('Crystal Vault');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    assert.equal(await evaluate('localStorage.getItem("cricket-jump-expedition-v1")'), null);
    console.log('Desktop Chrome: Crystal Vault shatter feedback, upper bypass, replay and isolated save');

    await openPlaytest('Spore Well');
    const practice = physics.create(levels.well);
    for (const pull of sporeWell.bounce) await jump(practice, ...pull);
    assert.ok(practice.springUsed);
    await until('!document.querySelector("#passage").hidden && document.querySelector("#passage").textContent === "Enter Daybreak Shaft"');
    await click('Enter Daybreak Shaft');
    await heading('You crossed Spore Well');
    await click('Try another route');
    await label('Spore Well');
    await delay(120);
    const upper = physics.create(levels.well);
    for (const pull of sporeWell.canopy) await jump(upper, ...pull);
    await until('!document.querySelector("#passage").hidden && document.querySelector("#passage").textContent === "Enter upper passage"');
    await click('Enter upper passage');
    await label('Crystal Vault');
    await click('Map');
    await heading('Cavern map');
    assert.match(await evaluate('document.querySelector(".map-paths").textContent'), /upper passage/);
    await click('Back to chamber');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    await heading('Ordinary Cricket');
    assert.equal(await evaluate('localStorage.getItem("cricket-jump-expedition-v1")'), null);
    console.log('Desktop Chrome: bounce shortcut, immediate replay, upper passage discovery, and isolated playtest progress');

    await clearSave();
    await reload();
    await heading('Ordinary Cricket');
    await click('Start exploring');
    await label('Hush Grotto');
    await until('JSON.parse(localStorage.getItem("cricket-jump-expedition-v1"))?.checkpoint?.[0] === 230');
    assert.equal(await evaluate('document.querySelector("#health").value'), 5);
    await drag(await fieldPoint(460, 273), await fieldPoint(417, 359), false);
    await until('document.querySelector("#health").value === 4');
    await drag(await fieldPoint(460, 273), await fieldPoint(492, 369), false);
    await delay(1775);
    assert.equal(await evaluate('document.querySelector("#health").value'), 4);
    assert.equal(await evaluate('document.querySelector("#hud").hidden'), false);
    await click('Return to camp');
    await until('document.querySelector("#health").value === 5');
    await jump(physics.create(campaign.hush), 70, -65);
    await until('!document.querySelector("#hud").hidden');
    const wellArch = campaign.hush.exits.find(exit => exit.to === 'well');
    const [climb] = campaign.gate.climbs;
    const climbStart = [climb.x, climb.y - 19];
    async function resumeAt(chamber, exit, visited, routes) {
      const save = { chamber, checkpoint: exit.arrival, visited, routes, sound: true };
      await evaluate('localStorage.setItem("cricket-jump-expedition-v1", ' + JSON.stringify(JSON.stringify(save)) + ')');
      await reload();
      await heading('Ordinary Cricket');
      await click('Continue exploring');
    }
    await resumeAt('hush', wellArch, ['hush'], []);
    assert.deepEqual(await evaluate(`(() => {
      document.querySelector('#passage').click();
      const curtain = document.querySelector('#passage-fade');
      return [curtain.dataset.phase, document.querySelector('#current-level').textContent];
    })()`), ['closing', 'Hush Grotto']);
    await until('document.querySelector("#passage-fade").dataset.phase === "opening" && document.querySelector("#passage-fade span").textContent === "Spore Well"');
    await until('document.querySelector("#passage-fade").hidden');
    await label('Spore Well');
    await click('Map');
    await heading('Cavern map');
    assert.match(await evaluate('document.querySelector(".map-paths").textContent'), /Hush Grotto.*Spore Well/);
    await click('Spore Well');
    await until('document.querySelector(".cavern-atlas h3")?.textContent === "Spore Well"');
    const section = await evaluate('document.querySelector(".atlas-navigation span").textContent');
    await evaluate('document.querySelector(".atlas-navigation button:last-child").click()');
    assert.notEqual(await evaluate('document.querySelector(".atlas-navigation span").textContent'), section);
    await click('World map');
    await click('Back to chamber');
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await resumeAt('hush', wellArch, ['hush'], []);
    assert.deepEqual(await evaluate(`(() => {
      document.querySelector('#passage').click();
      return [document.querySelector('#passage-fade').hidden, document.querySelector('#current-level').textContent];
    })()`), [true, 'Spore Well']);
    await send('Emulation.setEmulatedMedia', { features: [] });
    await resumeAt('gate', { arrival: climbStart }, ['hush', 'well', 'gate'], ['hush:well', 'gate:well']);
    const climbState = physics.create(campaign.gate, climbStart);
    for (const [dx, dy] of expeditionClimb) await jump(climbState, dx, dy);
    await until('!document.querySelector("#passage").hidden && document.querySelector("#passage").textContent === "Reach the surface"');
    await click('Reach the surface');
    await heading('You reached the surface');
    await click('Keep exploring');
    await label('Daybreak Shaft');
    await click('Map');
    assert.match(await evaluate('document.querySelector(".map-paths").textContent'), /Surface/);
    console.log('Desktop Chrome: expanded campaign opening jump, lantern resume, arch travel, map and surface finish');

    await clearSave();
    await metrics(844, 390, true);
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await reload();
    await heading('Ordinary Cricket');
    await click('Test Mode');
    await click('Predator trials');
    await click('Patrol Tunnel');
    await label('Patrol Tunnel');
    await tapField(450, 300, true);
    assert.equal(await evaluate('document.querySelector("#stamina").value'), 100);
    await tapField(450, 300, true);
    await until('document.querySelector("#sword").disabled && document.querySelector("#stamina").value < 100');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    console.log('Mobile-sized Chrome: double-tap swings the sword');

    await openPlaytest('Flooded Tunnels');
    await jump(physics.create(levels.flood), ...fromCamp.flood.roots[0], true);
    const crouch = await evaluate('document.querySelector("#crouch").getBoundingClientRect().toJSON()');
    await send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: crouch.x + crouch.width / 2, y: crouch.y + crouch.height / 2 }]
    });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await until('document.querySelector("#crouch").getAttribute("aria-pressed") === "true"');
    await until('document.querySelector("#hint").textContent.startsWith("Crouched")');
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [await fieldPoint(240, 351)] });
    await delay(4300);
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [await fieldPoint(65, 351)] });
    await until('!document.querySelector("#passage").hidden && document.querySelector("#passage").textContent === "Enter Spore Well"', 210);
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await click('Enter Spore Well');
    await heading('You crossed Flooded Tunnels');
    await click('Continue to Spore Well');
    await label('Spore Well');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    console.log('Mobile-sized Chrome: touch crouch and walking through the drain to Spore Well');

    await click('Test Mode');
    await click('Movement Dojo');
    await label('Movement Dojo');
    await delay(120);
    await drag(await fieldPoint(365, 441), await fieldPoint(425, 533), true);
    await until('document.querySelector("#hint").textContent.startsWith("Rough stone")');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    console.log('Mobile landscape emulation: touch aim and wall attachment');

    await click('Start exploring');
    await label('Hush Grotto');
    await delay(150);
    await jump(physics.create(campaign.hush), 70, -65, true);
    await until('!document.querySelector("#hud").hidden');
    await click('Map');
    await heading('Cavern map');
    console.log('Mobile-sized Chrome landscape: touch jump in the expanded campaign');

    for (const [width, height] of [[390, 844], [320, 568]]) {
      await metrics(width, height, true);
      await heading('Cavern map');
      await delay(100);
      assert.ok(await evaluate(`(() => {
        const stage = document.querySelector('#stage').getBoundingClientRect();
        return [...document.querySelectorAll('.card button')].every(button => {
          const bounds = button.getBoundingClientRect();
          return bounds.top >= stage.top && bounds.bottom <= stage.bottom &&
            bounds.left >= stage.left && bounds.right <= stage.right;
        });
      })()`), 'portrait controls must fit at ' + width + 'px');
    }
    await click('Back to chamber');
    await click('Return to camp');
    await delay(110);
    const start = await fieldPoint(230, 330);
    assert.equal(await evaluate(`document.elementFromPoint(${start.x}, ${start.y}).id`), 'field');
    await jump(physics.create(campaign.hush), 70, -65, true);
    await until('!document.querySelector("#hud").hidden');
    console.log('Mobile-sized Chrome portrait: map controls fit at 390px and 320px; touch jump works at 320px');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    await evaluate('localStorage.removeItem("ninja-cricket-adventure-v1")');
    await reload();
    await heading('Ordinary Cricket');
    await metrics(844, 390, true);
    assert.equal(await evaluate('document.querySelector("#adventure-mode option[value=continue]").disabled'), true);
    await chooseAdventure('new');
    await label('Surface Meadow');
    const walkRight = await evaluate('document.querySelector("#walk-controls button:last-child").getBoundingClientRect().toJSON()');
    const holdRight = async condition => {
      await send('Input.dispatchTouchEvent', {
        type: 'touchStart', touchPoints: [{ x: walkRight.x + walkRight.width / 2, y: walkRight.y + walkRight.height / 2 }]
      });
      await until(condition, 230);
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await holdRight('document.querySelector("#current-level").textContent === "Hidden Training Hall"');
    await reload();
    await heading('Ordinary Cricket');
    await chooseAdventure('continue');
    await label('Hidden Training Hall');
    await send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: walkRight.x + walkRight.width / 2, y: walkRight.y + walkRight.height / 2 }]
    });
    await delay(1630);
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await until('!document.querySelector("#passage").hidden && document.querySelector("#passage").textContent === "Suit up"');
    await pressUp();
    await reload();
    await heading('Ordinary Cricket');
    await chooseAdventure('continue');
    await label('Hidden Training Hall');
    await jump(physics.create(origin.level, [origin.outfit.x, origin.outfit.y]), -80, -64, true);
    await pressUp();
    await label('Parkour Cricket · Root Shaft');
    const adventure = JSON.parse(await evaluate('localStorage.getItem("ninja-cricket-adventure-v1")'));
    assert.equal(adventure.origin, 'complete');
    assert.equal(adventure.chamber, 'hush');
    assert.equal(adventure.worldVersion, 9);
    assert.equal(await evaluate('document.querySelector("#field").width'), 540);
    assert.equal(await evaluate('document.querySelector("#sword").hidden'), true);
    await reload();
    await heading('Ordinary Cricket');
    await chooseAdventure('continue');
    await label('Parkour Cricket · Root Shaft');
    assert.equal(JSON.parse(await evaluate('localStorage.getItem("cricket-jump-expedition-v1")')).chamber, 'hush');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    await evaluate('window.confirm = () => false');
    await chooseAdventure('new');
    await heading('Ordinary Cricket');
    assert.equal(await evaluate('document.querySelector("#adventure-mode").value'), '');
    assert.equal(await evaluate('JSON.parse(localStorage.getItem("ninja-cricket-adventure-v1")).origin'), 'complete');
    await evaluate('window.confirm = () => true');
    await chooseAdventure('new');
    await label('Surface Meadow');
    assert.equal(await evaluate('JSON.parse(localStorage.getItem("ninja-cricket-adventure-v1")).origin'), 'surface');
    console.log('Mobile-sized Chrome: surface walk, fall, dojo save, suit-up, training jump and adventure handoff');
    await evaluate('document.querySelector("#pause").click()');
    await click('Main menu');
    const adventureBeforeTests = await evaluate('localStorage.getItem("ninja-cricket-adventure-v1")');
    const titleButtons = await evaluate('Array.from(document.querySelectorAll(".card .actions button"), button => button.textContent)');
    assert.ok(titleButtons.includes('Test Mode'));
    for (const label of ['Movement Dojo', 'Predator trials', 'Playtests']) {
      assert.ok(!titleButtons.includes(label));
    }
    await click('Test Mode');
    await heading('Test Mode');
    for (const [choice, chapter] of [
      ['Opening and Training Hall', 'Surface Meadow'],
      ['Parkour Cricket · Root Shaft', 'Parkour Cricket · Root Shaft'],
      ['Ski Cricket · Frost Chute', 'Ski Cricket · Frost Chute'],
      ['Chef Cricket · Ant Pantry', 'Chef Cricket · Ant Pantry'],
      ['Cart Cricket · Acorn Tramway', 'Cart Cricket · Acorn Tramway'],
      ['Cannon Cricket · Shale Gate', 'Cannon Cricket · Shale Gate'],
      ['Ninja Cricket · Spore Forge', 'Ninja Cricket · Spore Forge'],
      ['Angry Cricket · Resin Ramparts', 'Angry Cricket · Resin Ramparts'],
      ['Kite Cricket · Daybreak Shaft', 'Kite Cricket · Daybreak Shaft']
    ]) {
      await click(choice);
      await label(chapter);
      if (choice !== 'Opening and Training Hall') {
        const hintIs = text => 'document.querySelector("#hint").textContent === ' + JSON.stringify(text);
        if (choice.startsWith('Angry')) {
          await until(`(() => {
            const field = document.querySelector('#field');
            const ctx = field.getContext('2d');
            const anchor = field.height * (field.height > field.width ? 0.56 : 0.67);
            const top = Math.min(0, (755 - field.height) / 2);
            const cameraY = Math.max(top, Math.min(Math.max(top, 755 - field.height), 656 - anchor));
            const { data } = ctx.getImageData(22, Math.round(656 - cameraY - 24), 58, 44);
            return ctx.getTransform().isIdentity && data.some((red, i) =>
              i % 4 === 0 && red === 117 && data[i + 1] === 167 && data[i + 2] === 68);
          })()`);
        }
        await until(hintIs('Walk to the gear rack.'));
        await pressUp();
        await until(hintIs('Walk to the gear rack.'));
        const key = choice.startsWith('Cannon') ? 'ArrowLeft' : 'ArrowRight';
        await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key });
        await until('!document.querySelector("#passage").hidden && document.querySelector("#passage").textContent === "Suit up"');
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key });
        await pressUp();
        await until('document.querySelector("#passage").hidden');
        if (choice.startsWith('Cannon')) {
          await until('!document.querySelector("#cannon-controls").hidden');
        }
      }
      await evaluate('document.querySelector("#pause").click()');
      await click('Choose another section');
      await heading('Test Mode');
    }
    assert.equal(await evaluate('localStorage.getItem("ninja-cricket-adventure-v1")'), adventureBeforeTests);
    console.log('Mobile-sized Chrome: all chapters available independently in Test Mode');
    const completed = { seed: 501, worldVersion: 9, origin: 'complete', finished: true, chamber: 'gate',
      visited: ['hush', 'frost', 'pantry', 'cart', 'cannon', 'ninja', 'angry', 'gate'],
      run: { id: '0e14647f-dea4-46e5-a2a6-aabc4f3fa382', activeMs: 961230, finishedMs: 961230 } };
    await evaluate(`(() => {
      CricketProgress.save = () => {};
      localStorage.setItem('ninja-cricket-adventure-v1', ${JSON.stringify(JSON.stringify(completed))});
    })()`);
    await reload();
    await heading('Ordinary Cricket');
    await chooseAdventure('continue');
    await heading('You reached the surface');
    assert.equal(await evaluate('document.querySelector("#overlay.surface-ending .finish-time").textContent'), '16:01.230');
    console.log('Mobile-sized Chrome: completed Adventure resumes at the meadow recap');
    assert.deepEqual(failures, []);
  } finally {
    socket.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
