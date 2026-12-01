# Cricket Jump — Underground Expedition

## Vision

Cricket Jump is an original, atmospheric 2D exploration game for mobile and desktop browsers. A green cricket wakes deep underground and searches for a way to the surface. Quiet caverns, silhouetted roots, luminous fungi, and seams of crystal give each chamber its own character. The mood draws inspiration from Hollow Knight, with original environments, art, sound, and chamber layouts.

## Movement and stamina

- Press the cricket, drag opposite the intended direction, and release. Aim upward by pulling down. Longer pulls launch harder, up to the power limit.
- The dotted trajectory uses the same physics and available stamina as the live jump. Gravity, contact, friction, bounce, and settling govern movement. Wait for the cricket to settle before launching again.
- Stamina starts at 100. A jump costs stamina in direct proportion to its launch power, up to 34 for a maximum-power jump. Low stamina limits the strongest possible jump. Pulls below the minimum launch strength spend nothing.
- Each glowing amber food pickup restores 45 stamina and can be collected once per chamber visit. Food appears near common landings and along the climbs. Settling beside a camp lantern restores only 1 stamina per second. Both cap at 100.
- Return to camp is available from play at all times, even when exhausted or stuck. It resets the current chamber and restores full stamina without losing discovered routes. Spikes, spore pools, and falls end the attempt. Settle beside a blue checkpoint beacon to activate it. After a fall, retry there with full stamina or return to the chamber camp.

## First playable expedition

The player starts in **Hush Grotto** and exits through the final opening in **Daybreak Shaft**. Move close to a marked arch and settle to enter its passage. Every underground passage works both ways. Arrival places the cricket on stable ground near the reciprocal entrance. Stamina carries through passages. Food resets on re-entry.

| Chamber | Layout and connections |
| --- | --- |
| Hush Grotto | Broken floor, a long spike trench with isolated ledges, and a rock obstacle before the far arch. Passages to Root Gallery and Spore Well. |
| Root Gallery | Rising stone shelves and three hanging root grips offer routes past the low overhang and spike trench. Passages to Hush Grotto and Crystal Vault. |
| Spore Well | Food-lined islands provide a safe crossing of the spore pool. A bounce mushroom provides a shortcut and access to a hidden upper passage into Crystal Vault. The lower passages to Hush Grotto, Crystal Vault, and Daybreak Shaft remain. |
| Crystal Vault | Upper crystal ledges bypass two breakable barriers along a lower route across spike trenches. Passages to Root Gallery, Spore Well, and Daybreak Shaft. |
| Daybreak Shaft | A broken staircase and an updraft to a higher shelf offer two approaches to the final opening. Passages to Crystal Vault and Spore Well, plus the opening to the surface. |

The Root Gallery and Crystal Vault form a higher route. Spore Well offers a shorter route to Daybreak Shaft and a cross-link into Crystal Vault. The map records visited chambers and passages traveled. The prototype saves the current chamber, discoveries, completion, and sound setting locally. Continuing after reload starts at that chamber's camp with full stamina.

## Root Gallery playtest

The stone shelves and the hanging roots offer two ways to Crystal Vault. Jumping within a glowing root ring catches the cricket and stops its momentum. The player can aim again from the grip using the same drag controls. Grabbing costs no stamina and hanging recovers one stamina per second. The jump preview marks the catch and shows where the cricket will stop. Food is available at two of the grips.

The Playtests menu opens Root Gallery directly, with a replay option after reaching the Crystal Vault arch. The playtest uses separate session progress.

## Spore Well playtest

A downward landing on the mint-green mushroom gives one additional upward boost per jump and keeps most horizontal momentum. The boost costs no stamina. A second landing on the same cap lets the cricket settle. The preview marks the exact bounce point and shows the arc after it. The upper passage is two-way and appears separately on the map once traveled.

The main menu offers a direct Spore Well playtest. After crossing, the player can repeat the crossing or continue into Daybreak Shaft. This playtest uses a session-only map, so the main expedition save is available when returning to the main menu.

## Crystal Vault playtest

The upper shelves provide a route to Daybreak Shaft that leaves the crystal barriers intact. The lower route crosses the broken floor and rejoins the upper shelves near the same exit. A fast side hit breaks cracked amber crystal and preserves some forward momentum. Small jumps and glancing hits leave it intact. The preview marks the impact using the same collision rules as live play; looking at the prediction cannot alter the chamber. The barriers reset with the chamber.

A direct playtest opens Crystal Vault from the main menu and offers immediate replay after reaching the Daybreak Shaft arch. Its progress is separate from the main expedition.

## Daybreak Shaft playtest

The staircase provides a route out of the cave without touching the wind. A visible updraft lifts the cricket and nudges it right toward a higher shelf with food. The airflow consumes no additional stamina. The jump preview shows where the cricket enters the current and how the wind changes the trajectory.

The Daybreak Shaft playtest starts at the base of the climb and offers an immediate replay from camp after reaching the surface. Expedition progress is saved separately.

## Technical direction and acceptance

- Keep the dependency-free HTML5 Canvas build playable from disk. Keep data, physics, browser input, rendering, and storage separate.
- Preserve pointer input for mouse and touch and a landscape-first layout with a usable portrait fallback.
- Verify every directed passage, complete routes to daylight, backtracking, safe arrivals, hazards and checkpoint recovery, stamina depletion and recovery, food, and saved discovery. Distinguish touch emulation from physical iPhone testing.
- Keep the repository local. The earlier outdoor prototype is preserved at the local Git tag `prototype-outdoor-v0.1`.
