# Cricket Jump — Project Specification

## Vision
Create an original, colorful, physics-based 2D game for mobile devices, inspired by the pull-and-release mechanics of Angry Birds. The player controls a cricket that jumps through natural environments, navigates obstacles, and reaches a flower. The player is the creative director; Codex handles implementation and routine technical work.

## Core gameplay
- Touch or click the cricket, drag backward to aim and set power, then release to jump in the opposite direction.
- Show a dotted predicted trajectory while aiming, using the same gravity and launch parameters as actual movement.
- Use gravity, collisions, friction, momentum and bounce. Limit launch power and prevent launching while airborne.
- Allow repeated jumps after landing and settling. Provide a restart if stuck or out of bounds.
- Reach a flower to win. Count jumps and award one to three stars using level-specific thresholds.
- Include movable and destructible obstacles; destruction should depend on impact strength.
- Provide camera tracking where needed, with readable framing and accessible touch targets.

## First playable milestone
Build a landscape-oriented prototype with a main menu, level selection, pause/restart, completion screen, and five levels:
1. Tutorial: learn aiming and jumping on flat ground.
2. Backyard: jump over a low obstacle.
3. Garden: navigate platforms and gaps.
4. Woodpile: knock down breakable blocks.
5. Forest edge: combine obstacles and precision jumps.

Use original placeholder cartoon art, a recognizable green cricket with simple aiming/jumping/landing animation, layered natural scenery, a flower goal, and optional sound effects with mute control. Save unlocked levels and best star ratings locally. Support mouse and touch input. Avoid copyrighted assets.

## Future possibilities (not required for milestone one)
Habitats: garden, forest, greenhouse, pond, swamp, cave and mountains. Mechanics: spiderwebs, wind, mushrooms, water, mud, ice, moving platforms and switches. Introduce mechanics gradually. Native iOS and Android packaging can be evaluated after gameplay is validated.

## Technical direction
- Work inside `~/dev/CricketJump`, using a separate local Git repository. Inspect existing files first and preserve prior work; do not overwrite unrelated projects.
- Recommended initial target: HTML5 browser game, using Phaser or a suitable alternative. Prefer a simple, reproducible setup and a playable local browser build. Explain engine choice briefly. Mobile Safari compatibility must be tested rather than assumed.
- Otto is a possible future runtime, not a current dependency. Its developer preview and macOS support are not confirmed. Do not invent Otto APIs or assume compatibility. Keep gameplay rules, level data, and platform-specific rendering/input reasonably separated to facilitate future adaptation.
- Keep level definitions data-driven, physics parameters configurable, and code modular. Include README, changelog, and a short roadmap. Document dependencies and exact run/test commands.
- Ask before installing software, accessing external accounts, publishing, or modifying files outside this project. Do not upload to GitHub without explicit approval.

## Implementation and acceptance
Start by inspecting the workspace and implementing a playable vertical slice with one level, then extend it to the five-level milestone. Do not stop at a plan. Test launch direction and power limits, landing/relaunch, collisions, goal detection, restart, scoring and saved progress. Check desktop and mobile-sized layouts; distinguish automated checks from actual device playtests. Fix discovered defects where practical. Report any untested behavior or blockers explicitly.

A successful first slice allows a player to open the game, drag and release the cricket, navigate an obstacle, reach the flower, see completion feedback, and restart without editing code. Provide the simplest way to open the game on the Mac. Explain options for testing on an iPhone without claiming deployment is already available.

## Working agreement
Codex should perform routine coding, file creation, testing and documentation. Ask the creator about meaningful creative choices, not routine implementation details. Make small reviewable changes and save useful milestones as local Git commits after reviewing and testing them. Never claim tests or features are complete without evidence. At each milestone, summarize what changed, what was tested, what remains, and how to play the current version in plain language.
