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
| Root Gallery | Rising root shelves, a low overhang, and narrow ledges above spikes. Passages to Hush Grotto and Crystal Vault. |
| Spore Well | Fungal terraces around a central basin and isolated islands above spore pools. Passages to Hush Grotto, Crystal Vault, and Daybreak Shaft. |
| Crystal Vault | Upper crystal ledges and a separate lower route across spike trenches. Passages to Root Gallery, Spore Well, and Daybreak Shaft. |
| Daybreak Shaft | A steep, broken staircase above spikes leads to the final opening. Passages to Crystal Vault and Spore Well, plus the opening to the surface. |

The Root Gallery and Crystal Vault form a higher route. Spore Well offers a shorter route to Daybreak Shaft and a cross-link into Crystal Vault. The map records visited chambers and passages traveled. The prototype saves the current chamber, discoveries, completion, and sound setting locally. Continuing after reload starts at that chamber's camp with full stamina.

## Technical direction and acceptance

- Keep the dependency-free HTML5 Canvas build playable from disk. Keep data, physics, browser input, rendering, and storage separate.
- Preserve pointer input for mouse and touch and a landscape-first layout with a usable portrait fallback.
- Verify every directed passage, complete routes to daylight, backtracking, safe arrivals, hazards and checkpoint recovery, stamina depletion and recovery, food, and saved discovery. Distinguish touch emulation from physical iPhone testing.
- Keep the repository local. The earlier outdoor prototype is preserved at the local Git tag `prototype-outdoor-v0.1`.
