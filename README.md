# Cricket Jump

Cricket Jump is an original 2D pull-and-release game. Guide a cricket through five outdoor levels to a flower. The full specification is in [CricketJump.md](CricketJump.md).

## Play on a Mac

Double-click **index.html** in the project folder, or run `open index.html` from this folder. Select **Play** to enter the tutorial or continue to the latest unlocked level. **Level select** shows locked levels and your best stars.

1. Press the green cricket. Drag down and away from the flower to aim up and toward it.
2. Follow the dotted preview and release. A longer drag makes a stronger jump, up to the power limit.
3. Wait for the cricket to settle before jumping again. Reach the flower in as few jumps as possible to earn stars and unlock the next level.

Use **Ⅱ** to pause, **↻** to restart, and **♪** to toggle sound. On a keyboard, **Esc** pauses or resumes and **R** restarts while playing. On a phone, rotate to landscape for the largest play area.

## Test on an iPhone

Start with the Mac and iPhone on the same Wi-Fi network. From the project folder, run the following using an available Python 3 installation:

```sh
python3 -m http.server 8000 --bind 0.0.0.0
```

Open `http://MAC_IP:8000/` in iPhone Safari. Replace `MAC_IP` with the Mac’s local network address, shown in its Wi-Fi settings. Use a trusted network because the development server makes this folder readable to devices on the network. Stop it with **Ctrl+C** when finished. To use the same setup only on the Mac, bind to `127.0.0.1` and open `http://127.0.0.1:8000/`.

Progress is stored per browser and address when local storage is available. If the browser restricts storage for directly opened files, use the local server to keep progress between sessions.

## Implementation

Plain Canvas 2D, Pointer Events, and Web Audio keep the build dependency-free and allow it to open directly from disk. The fixed-step physics simulation powers both live jumps and the predicted path. Sound starts muted. All artwork and sounds are generated locally in code.

- `levels.js` defines terrain, crates, start and flower positions, and star thresholds.
- `physics.js` contains configurable simulation rules for launch, collisions, landing, and goals.
- `art.js` draws the scenery and characters. `game.js` handles browser input, camera, audio, and screens.
- `progress.js` handles star ratings, unlocking, and browser storage.

## Verification

Run the simulation and persistence suite from the project directory with an available Node.js 22 or newer:

```sh
node --test tests/game.test.cjs
```

For the automated browser check, start an installed Chrome with a dedicated temporary profile in one terminal:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless --no-first-run --no-default-browser-check --disable-gpu \
  --user-data-dir=/tmp/cricketjump-test-chrome --remote-debugging-port=0 "file://$PWD/index.html"
```

In a second terminal, substitute the port from Chrome’s **DevTools listening** line:

```sh
node tests/browser.cjs PORT
```

The check uses the first page in that Chrome instance and resets its Cricket Jump save. Automated coverage includes completion routes for all five levels, desktop mouse play, touch emulation at a mobile landscape size, portrait layout checks, restart, pause, mute state, unlocking, and progress after reload. Physical device play and Mobile Safari still need verification.
