const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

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
  async function until(expression) {
    for (let attempt = 0; attempt < 80; attempt++) {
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
  async function playTutorial(touch) {
    await click('Tutorial☆☆☆');
    await until('!document.querySelector("#hud").hidden');
    await delay(100);
    const start = await fieldPoint(145, 451);
    const end = await fieldPoint(75, 506);
    if (touch) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
      await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...start, button: 'left', buttons: 1, clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...end, buttons: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...end, button: 'left', clickCount: 1 });
    }
    await heading('Flower reached!');
    assert.equal(await evaluate('document.querySelector(".stars").textContent'), '★★★');
  }

  try {
    await send('Runtime.enable');
    await metrics(1280, 800, false);
    await send('Page.navigate', { url: file });
    await heading('Cricket Jump');
    await evaluate('localStorage.removeItem("cricket-jump-progress-v1")');
    await reload();
    await heading('Cricket Jump');
    await click('Level select');
    await heading('Choose a level');
    assert.equal(await evaluate('document.querySelectorAll(".level-button:disabled").length'), 4);
    await playTutorial(false);
    await click('Replay');
    await until('document.querySelector("#jump-count").textContent === "Jumps 0"');
    await evaluate('document.querySelector("#pause").click()');
    await heading('Paused');
    await click('Resume');
    await evaluate('document.querySelector("#restart").click()');
    await until('!document.querySelector("#hud").hidden');
    await evaluate('document.querySelector("#mute").click()');
    await until('document.querySelector("#mute").getAttribute("aria-pressed") === "true"');
    await reload();
    await heading('Cricket Jump');
    assert.equal(await evaluate('document.querySelector("#mute").getAttribute("aria-pressed")'), 'true');
    await click('Level select');
    assert.equal(await evaluate('document.querySelectorAll(".level-button:disabled").length'), 3);
    assert.equal(await evaluate('document.querySelector(".level-button small").textContent'), '★★★');
    console.log('Desktop Chrome: mouse win, score, replay, pause/resume, restart, mute and persistence');

    await evaluate('localStorage.removeItem("cricket-jump-progress-v1")');
    await metrics(844, 390, true);
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await reload();
    await heading('Cricket Jump');
    await click('Level select');
    await playTutorial(true);
    console.log('Mobile-sized Chrome landscape: touch drag and tutorial win');

    for (const [width, height] of [[390, 844], [320, 568]]) {
      await metrics(width, height, true);
      if (width === 390) await click('Levels');
      await heading('Choose a level');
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
    assert.deepEqual(failures, []);
    console.log('Mobile-sized Chrome portrait: level controls fit at 390px and 320px');
  } finally {
    socket.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
