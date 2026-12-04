# Ordinary Cricket

[Play Ordinary Cricket in your browser](https://stianmyraas.github.io/CricketJump/).

An original underground exploration game. Guide a cricket from Hush Grotto to the surface through eight interconnected chambers. The main expedition targets 15–30 minutes for a first completion.

The current design brief is [NinjaCricket.md](NinjaCricket.md). [CricketJump.md](CricketJump.md) describes the earlier five-chamber proof of concept, preserved at the local Git tag `ninja-cricket-proof-of-concept`. This milestone uses Canvas 2D and fixed-step physics so it runs from disk with no build step. See the [roadmap](ROADMAP.md) for the engine decision and development phases.

## Adventure Mode

Choose **Adventure Mode → New Game** to start in Surface Meadow as a regular cricket. Walk right with **D**, **→**, or the on-screen arrow. You can also touch and hold ahead of the cricket. The opening shaft drops more than 2,400 game units to the hidden training hall. After the fall, approach the outfit stand and press **↑** to suit up. Drag back and release to cross the dojo pit, then press **↑** at the arch to begin the journey. The same key enters passages throughout the game. Away from an interaction, **↑** hops. **Adventure Mode → Continue** resumes from the training hall, the outfit stand, or your most recent underground lantern.

## Adventure stages

New Adventures follow a one-way route. Finish each challenge and press **↑** or tap the exit to continue.

Walk to the gear rack in each section and press **↑** or tap **Suit up** to start. Once the challenge is complete, stay in the same room and walk to the exit. Press **↑** or tap the passage prompt to enter the next section. The ski chute, tramway, and kite shaft have midpoint checkpoints. Use **Retry from checkpoint** or press **R** to restart from your latest checkpoint.

- **Parkour Cricket · Root Shaft.** Climb either side of rock pillars, dodge spiders and spikes, and knock loose objects into predators. The branches reconnect before the ski exit. Rest at lantern ledges along the climb.
- **Ski Cricket · Frost Chute.** Point downhill to build speed. Carve sideways to slow down, and hop over snow-covered obstacles with **Space** or a tap.
- **Chef Cricket · Ant Pantry.** Turn with **← / →**, thrust with **↑**, brake with **↓**, and throw food with **Space**. On touch, hold the field to thrust toward your finger, or tap to throw. The cricket coasts and wraps around the arena.
- **Cart Cricket · Acorn Tramway.** Ride an acorn-shell cart from left to right. Tap or press **Space** near a rail edge to jump. Hold longer for more height. Land on a higher rail to take that route. The ride builds from simple gaps to fallen timber and a faster final descent. A lantern halfway along the track saves your place.
- **Cannon Cricket · Shale Gate.** Lob seed shells over the hill and crater the dirt shielding the bunker. Land three hits on the bunker to open the gate. Set the angle and velocity with the sliders, then press **Fire**. On keyboard, use **↑/↓** for angle, **←/→** for velocity, and **Space** to fire.
- **Ninja Cricket · Spore Forge.** Drag or swipe through airborne spore pods for three waves. Leave the jagged crystals alone. Once the forge is clear, walk to the exit.
- **Angry Cricket · Resin Ramparts.** Pull back anywhere on the field and release to lob a seed. Knock blocks sideways or break their supports to start a chain reaction through the three glowing resin locks, then walk out.
- **Kite Cricket · Daybreak Shaft.** Steer upward through brambles. Tap or press **Space** to spend stamina on a boost.

The challenge layouts are seeded. **Continue** resumes the same stage and layout. Earlier Adventure saves keep their original route. **Start exploring** opens the older expedition separately.

## Test Mode

Choose **Test Mode** from the title screen to launch the opening or any Adventure chapter directly. Each test uses the same layout so you can repeat a challenge. Use **Restart section** during play or **Replay section** after a finish. Test runs leave Adventure progress and leaderboard times untouched.

## Health and recovery

The campaign gives you five health points. Predators knock you back, and spikes or water cost one point with a short grace period to jump free. An out-of-bounds fall costs one point and returns you to your last safe footing. At zero health, retry from a lantern or camp.

Stop moving near a lantern or camp to recover one health point every few seconds. Amber food restores jump stamina. Health carries between chambers and is saved with your expedition. Practice trials use their original one-hit rules.

## Try the Movement Dojo

Choose **Test Mode → Movement Dojo** from the title screen. Use **A/D** or **←/→** to walk, or hold the on-screen arrows in the dojo. Walking and crawling cost no stamina. Tap **↑** for a short hop, hold **↓** to crouch, and hold **↓** with a direction to crawl. Try crawling under the low overhang just right of the camp. The cricket stays low if there is no room to stand. Drag anywhere on the playfield and release for a full jump.

1. Jump left into the rough stone. A green marker in the trajectory shows where a wall catch will occur.
2. While sliding, pull toward the wall and down, then release to launch up and away. The aim preview follows your slide. Aim high enough to catch dry stone on the opposite side.
3. Blue wet stone won't hold a grip. Use the higher dry section or find a stable landing. Reach the training arch to finish.

The dojo is separate from the expedition save.

## Try Patrol Tunnel

Choose **Test Mode → Predator trials → Patrol Tunnel** from the title screen. Walk toward the centipede with **A/D**, **←/→**, or the on-screen arrows. When the centipede is in reach, double-click or double-tap the playfield, press **F**, or tap **Sword**. Jump past while it staggers. A swing costs 12 stamina and takes just under two seconds to recover. The centipede recovers and resumes its patrol.

You can also watch its pattern and take the overhead shelves. The aiming dots preview the terrain. Use the moving centipede itself to judge timing. Reach the far arch, then choose **Try another route** to replay. Patrol Tunnel uses separate session progress.

## Try Spider Hollow

Choose **Test Mode → Predator trials → Spider Hollow**. A hunting spider pauses when it spots you, then pursues along the floor, walls, and ceiling. Jump behind stone shelves to break line of sight. The spider checks your last visible position briefly before returning to its starting spot.

Use **F** or **Sword** to stagger it if it gets close, or reach the far arch above the hunter. Spider Hollow uses separate session progress.

## Try Web Hollow

Choose **Test Mode → Predator trials → Web Hollow** to practice the web cut or upper root route. The trial spans more than three screen widths.

- **Lower route.** Approach the hanging web, face it, and press **F** or **Sword** when the strand is in reach. The cut opens the tunnel and alerts the spider. Keep moving, or use a second strike once the sword recovers.
- **Upper route.** Climb the rough stone shelves and aim for a glowing root grip above the curtain. Follow the food and the checkpoint beacon toward the far end.

The territorial spider responds to a touched or cut strand and guards a defined stretch of the lower tunnel. Once you leave that stretch, it returns home. Re-entering the chamber restores the web.

## Try Crossing Grotto

Choose **Test Mode → Predator trials → Crossing Grotto** for a cavern that spans nearly four screen widths and has an upper route above the patrol floor.

The trial starts at a safe perch overlooking the patrol. Watch for dust and the tangle prompt, then aim a shallow jump at the glowing root beyond the predators. Catch it to collect food and aim your next jump. If the predators catch you near the perch, the game returns you there automatically after a brief pause. The overhead shelves remain an alternate route.

For a first-time playtest, ask the player to cross in whichever way they choose. Watch whether they spot the clash, retry after a miss, and replay to try the other route.

## Try Flooded Tunnels

Choose **Test Mode → Playtests → Flooded Tunnels playtest**, or enter from Hush Grotto beside the blue checkpoint. Drop down the wet shaft. The starting ledge is above jump range and the wet walls won't take a grip.

- **Drainage route:** At the bottom, go left. Hold **↓** and a direction, or tap **Crouch** and then hold the cave floor to crawl. The drain opens into Spore Well.
- **Dry climb:** Go right and use the stone ledges and exposed root. Reaching Root Gallery through this route unlocks the return passage there. Expedition discoveries persist across reloads.

Stand beside the blue beacon before dropping to activate the checkpoint. The playtest keeps its own route discoveries.

## Play on a Mac

Double-click **index.html** in Finder, or run `open index.html` from the project folder. Choose **Start exploring**.

1. Click or touch and hold away from the cricket to walk toward that spot. Release to stop. To jump, drag anywhere on the playfield opposite your target. Pull down to aim up, and release to jump. The dots preview the path. Wait for the cricket to settle between jumps.
2. Walk or jump past either outer edge to come back on the opposite side. In a scrolling chamber, keep going to the end of the cavern.
3. Land near a glowing arch and choose **Enter** to follow its passage. The **Map** records the connections you've traveled. You can take another route or return through a passage.
4. Watch the stamina meter. Bigger jumps cost more. Collect glowing amber food to regain 45 stamina. Resting at a camp lantern restores 1 stamina per second. Choose **Return to camp** if you run out or get stuck. It preserves your map.
5. Cross narrow ledges and gaps, clear rock obstacles, and avoid red spikes and green spore pools. A red cross at the end of the aiming dots marks a predicted failure. Land near a blue beacon to set a checkpoint. After a fall, choose **Retry from checkpoint** or **Return to camp**.
6. Climb Daybreak Shaft to reach the surface.

Keyboard shortcuts include **E** for passages, **M** for the map, **R** for return to camp, and **Esc** for pause or back. Use **♪** to toggle sound. On phones, portrait mode fills the screen. New Adventures use the same fixed-width view in landscape, with space on either side of the playfield.

## Try the Root Gallery playtest

Choose **Test Mode → Playtests → Root Gallery playtest**. Follow the stone shelves or aim through the glowing rings on hanging roots. The aim preview ends on a green grip marker when a jump will catch. Once hanging, pull back again to launch toward another root or a shelf. Grabbing costs no extra stamina, and the cricket recovers slowly while hanging.

Reach the Crystal Vault arch, then choose **Try another route** to restart from camp. This playtest keeps its own progress.

## Try the Spore Well playtest

Choose **Test Mode → Playtests → Spore Well playtest** from the main menu to start beside the well. Follow amber food across the broad islands, or land on the bright mushroom cap for a shortcut. A mint arrow in the jump preview marks a bounce. The mushroom reuses your incoming direction and supplies the boost without spending more stamina.

After reaching the far arch, **Try another route** puts you back at camp. Look above the pool for another way out. Routes discovered in the playtest stay in that session and your expedition keeps its saved position and map.

For a first-time playtest, let the player explore without coaching. Watch whether they notice the cap and understand the preview, retry a near miss, or choose another route after crossing.

## Try the Crystal Vault playtest

Choose **Test Mode → Playtests → Crystal Vault playtest** from the main menu. Take the upper shelves around the cracked amber crystal, or break through two barriers on the lower route and climb back up to the Daybreak Shaft arch. From camp, try a long, nearly horizontal pull to the left to break the first barrier. Look for an amber impact marker in the preview. A weaker hit bounces back.

The barriers stay open until you reset or leave the chamber. **Try another route** restarts the vault at camp after you reach the far arch. As with Spore Well, this playtest keeps its own map and progress.

## Try the Daybreak Shaft playtest

Choose **Test Mode → Playtests → Daybreak Shaft playtest** to start at the base of the final climb. Follow the stone staircase, or aim into the rising dust to ride an updraft onto a high shelf. Mint dots in the prediction show where the air lifts the cricket. The current carries you to the right without using extra stamina.

Reach the surface and choose **Try another route** to return to the base. This playtest keeps its own progress.

## Test on an iPhone

With your Mac and iPhone on the same Wi-Fi network, run this from the project folder with an available Python 3 installation:

```sh
python3 -m http.server 8000 --bind 0.0.0.0
```

In iPhone Safari, open `http://MAC_IP:8000/` using the Mac's local address shown in Wi-Fi settings. Use a trusted network because this serves the project folder to other devices on that network. Stop the server with **Ctrl+C**. For Mac-only use, bind to `127.0.0.1` and open `http://127.0.0.1:8000/`.

Progress is stored per browser and address. If the browser restricts storage when opening files from disk, use the local server. Continue resumes at the most recent expedition lantern, or at camp if the save predates lanterns.

## Implementation

Plain Canvas 2D, Pointer Events, and optional Web Audio allow the prototype to open directly from disk. The simulation runs at a fixed time step and uses the same launch rules for guidance and live play.

- `origin.js` defines the meadow, shaft, and hidden training hall. `expedition.js` builds the full campaign. `levels.js` defines the shorter practice layouts.
- `physics.js` handles movement, jump stamina, contact, and prediction.
- `combat.js` handles patrol movement, sword range, stamina, stagger, and predator contact. `spider.js` handles sight, pursuit, and surface routes.
- `art.js` renders the caverns and characters. `game.js` handles input, camera, screens, and audio.
- `progress.js` handles chamber transitions and browser storage.

## Verification

Run the simulation suite with an available Node.js 22 or newer:

```sh
node --test tests/*.test.cjs
```

For the automated browser check, start an installed Chrome with a dedicated temporary profile:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless --no-first-run --no-default-browser-check --disable-gpu \
  --user-data-dir=/tmp/cricketjump-test-chrome --remote-debugging-port=0 "file://$PWD/index.html"
```

In a second terminal, substitute the port from Chrome's **DevTools listening** line:

```sh
node tests/browser.cjs PORT
```

The test uses the first page in that Chrome instance and resets the game's save there. The simulation covers all 29 directed passages in the compact layouts, including the surface opening, and three continuous routes through those layouts. Browser coverage includes trial movement and combat, campaign passage travel and surface completion from a saved lantern, map and save behavior, and mobile-sized touch emulation. The simulation also covers hazard prediction, checkpoint recovery, all three Spore Well routes, both routes through Crystal Vault, Daybreak Shaft, and Root Gallery, and matching movement previews to live play. The expanded expedition has separate checks for bidirectional jumps across every gap, reciprocal arches, alternate routes to daylight, and lantern persistence. Physical iPhone and Mobile Safari play remain unverified.

## Earlier prototype

The local Git tag `prototype-outdoor-v0.1` preserves the original five-level outdoor build and design.

## Adventure leaderboard

Run the game and score service from the project folder with Node.js 24 or newer.

```sh
node server.cjs
```

Open `http://127.0.0.1:8000/`. Start a new Adventure to record the active play time from Surface Meadow to the surface exit. The timer pauses in menus and saves with the Adventure. After finishing, choose **Post time**, enter a public display name, and submit. The leaderboard shows the fastest 20 posted runs. Direct exploration, practice trials, and Adventure saves started before timing was added do not qualify. **New timed Adventure** starts a fresh local run after confirmation.

Scores persist in `leaderboard.sqlite`. To share the leaderboard, either host this Node service over HTTPS and serve the game from the same address, or point the `leaderboard-api` meta tag in `index.html` at the public HTTPS endpoint and set `LEADERBOARD_ORIGIN` on the server to the game's origin. `PORT`, `HOST`, and `LEADERBOARD_DB` configure the listener and SQLite file. Use one running server instance and a persistent volume for the database. GitHub Pages can host the game files, while the Node server handles scores.

Times are reported by the game client and include runs on different generated worlds. The board is suitable for casual competition. An authoritative competitive leaderboard would need independent run validation.
