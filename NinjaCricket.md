ORDINARY CRICKET

Game Design and Development Specification

1. Project Direction

Rename the game Ordinary Cricket.

The existing Cricket Jump game should be considered a proof of concept rather than a representation of the final game.

The long-term vision is a substantial 2D underground exploration game combining:

* Physics-based jumping.
* Precision platforming.
* Interconnected environments.
* Environmental puzzles.
* Stamina management.
* Sword combat.
* Predator avoidance.
* Dynamic ecosystems.
* Exploration and discovery.

The game draws mechanical inspiration from Angry Birds and world-design inspiration from Hollow Knight while maintaining its own original identity, characters, environments, and gameplay.

Adventure Mode opens above ground. A regular cricket wanders through a meadow, falls down a deep shaft into a hidden ninja dojo, and puts on its outfit before making a training jump into Hush Grotto.

The objective is to reach the surface in an expedition designed for a 15–30 minute first completion. Portrait phone play emphasizes height through a full-screen vertical camera, stacked ledges, and wrapping at the left and right edges. Every new Adventure generates a network of eight caverns with separate routes that converge on Daybreak Shaft. The save keeps the seed so the same arches, terrain, and encounters return when play resumes. Wall-jump shafts, crawlspaces, and overhead galleries provide alternate routes. Arches sit in separate clearings several screens apart, with platforming and predators between them. All underground passages support backtracking. The floor climbs and descends through different elevations, and selected arches sit on high shelves reached by a series of upward jumps. Lanterns at the top mark safe arrival points from the adjoining chamber.

The expedition has centipede patrols, territorial web spiders, and hunting spiders. Upper shelves offer a way around enemies, while the sword creates an opening at ground level. Ravines, spore pools, and flooded cuts interrupt both directions of travel. Lanterns mark safe checkpoints and save the expedition. Amber food is the primary way to regain jump stamina. The cricket can survive several hits. Resting at a lantern or camp restores health gradually. Surviving a hazard gives the cricket a brief chance to jump clear. The original compact challenges remain available as practice trials.

Current Adventure structure

New runs follow one route through eight challenges. The parkour cricket scales the continuous walls of the Root Shaft, the skier descends Frost Chute, the chef throws food to clear the Ant Pantry, the cart driver jumps gaps on the Acorn Tramway, the cannon operator lobs seed shells over a dirt hill to breach a bunker, the ninja slices spore pods in the forge, Angry Cricket topples barricades with a seed slingshot, and the kite rider follows an updraft to daylight. Each chapter opens a single exit when its objective is met. Earlier generated Adventures are compatible with their original layouts.

2. The Protagonist

The protagonist is a cricket dressed as a stylish ninja.

The character should have a recognizable personality and appearance rather than simply being a green physics object.

Character design

* Anthropomorphic cricket.
* Dark ninja clothing.
* Distinctive headband or scarf.
* Expressive eyes.
* Visible antennae.
* Powerful cricket hind legs.
* Small sword carried on the back.
* Agile, athletic appearance.
* Recognizable silhouette even in dark environments.

The cricket should feel vulnerable compared to the much larger creatures inhabiting the underground world, but capable of overcoming danger through agility, intelligence, and precision.

Animations

Eventually support:

* Idle breathing.
* Antenna movement.
* Walking.
* Crouching while aiming.
* Jumping.
* Falling.
* Landing.
* Wall attachment.
* Wall sliding.
* Sword attacks.
* Taking damage.
* Exhaustion.
* Eating and resting.

3. Core Movement System

Retain the drag-and-release jumping mechanic from the existing prototype.

The player pulls backward from the cricket to determine the direction and strength of the jump.

Movement capabilities

* Walking.
* Precision jumping.
* Powerful jumping.
* Horizontal jumping.
* Vertical jumping.
* Wall attachment.
* Controlled wall sliding.
* Wall-to-wall jumping.
* Falling.
* Landing on uneven surfaces.

Jumping should remain the primary movement mechanic.

The player should be able to aim another jump while attached to or sliding down a wall.

This allows the player to climb vertical shafts by jumping repeatedly between opposing walls.

Movement should reward skill and planning rather than simply holding a directional button.

4. Wall Attachment and Sliding

Wall sliding is a fundamental gameplay mechanic.

When the cricket contacts an appropriate vertical surface, it should be capable of attaching to that surface and gradually sliding downward.

While sliding, the player can aim and launch another jump.

This creates opportunities for:

* Climbing vertical tunnels.
* Escaping predators.
* Navigating narrow passages.
* Crossing large caverns.
* Reaching hidden entrances.
* Avoiding environmental hazards.

Different wall materials must affect the cricket’s ability to attach and slide.

Surface properties

Surface	Behavior
Dry stone	Normal wall sliding
Rough stone	Increased traction
Tree roots	Good traction
Loose soil	Reduced traction
Smooth crystal	Faster sliding
Moss	Variable traction
Damp stone	Extremely fast sliding
Wet stone	Effectively impossible to climb using ordinary wall jumps
Sticky resin	Strong attachment with restricted movement

Surface behavior should be controlled by reusable material properties rather than hard-coded individually into every level.

5. Damp and Flooded Environments

Certain underground regions should be extremely damp.

In these environments, the cricket slides down walls so rapidly that the player cannot realign and execute another jump quickly enough to climb them normally.

This is an intentional environmental restriction, not merely an increase in difficulty.

Players must discover alternative methods of navigation, such as:

* Dry patches.
* Exposed roots.
* Horizontal platforms.
* Bouncing mushrooms.
* Alternative tunnels.
* Environmental objects.
* Hidden passages.

Wet vertical shafts may allow downward travel while preventing upward travel, creating natural one-way routes through the world.

The player must learn to recognize environmental conditions and plan accordingly.

6. Stamina System

The cricket has a limited stamina reserve.

Stamina introduces resource management and encourages efficient movement.

Proposed initial behavior

* Small jumps consume little stamina.
* Powerful jumps consume more stamina.
* Walking consumes no stamina.
* Falling consumes no stamina.
* Wall attachment may consume stamina.
* Sword attacks may consume stamina.
* Food restores stamina.
* Safe resting areas restore stamina.

Jump stamina consumption should be proportional to launch power.

The player should not be able to repeatedly perform maximum-power jumps without consequences.

Display stamina through a clear HUD element.

Stamina values must be configurable for playtesting and balancing.

Avoid situations where exhaustion permanently traps the player without a recovery or restart option.

7. Sword and Combat

The ninja cricket carries a sword.

Combat should complement exploration rather than replace it.

The sword primarily provides a means of defending against predators and creating opportunities to escape.

Sword capabilities

* Strike nearby creatures.
* Temporarily slow predators.
* Stagger attacking enemies.
* Interrupt certain attacks.
* Repel vulnerable enemies.
* Potentially defeat certain smaller enemies.
* Cut through selected environmental obstacles.

Larger predators should generally remain dangerous even after being struck.

For example, striking a large centipede may temporarily slow it, giving the cricket enough time to escape.

The player should not automatically become capable of killing every creature in the environment.

Combat should involve timing, positioning, and risk.

8. Predator Behavior

Predators must have different behavioral patterns.

Avoid designing every enemy to simply chase the player.

Each species should have its own recognizable behavior, movement patterns, strengths, and weaknesses.

Behavioral categories

Aggressive predators

* Detect the cricket.
* Actively pursue it.
* Attempt to intercept or attack.
* May abandon pursuit after losing sight of the cricket.

Territorial predators

* Guard a specific area.
* Attack when the cricket enters their territory.
* Generally remain near their nest or territory.
* May be avoided through alternative routes.

Patrolling creatures

* Follow predictable movement patterns.
* May largely ignore the cricket.
* Create moving environmental hazards.
* Require the player to time their movements.

Ambush predators

* Remain hidden or stationary.
* Attack when the cricket approaches.
* Encourage observation and careful navigation.

Neutral creatures

* Move through the environment independently.
* Do not normally attack the cricket.
* May react defensively if disturbed.

9. Proposed Creature Species

These are initial creature concepts that can be expanded during development.

Centipede

* Large, elongated creature.
* Follows a repeating patrol route.
* Does not necessarily actively pursue the cricket.
* Can occupy substantial portions of a tunnel.
* Requires careful timing to pass.
* Sword strikes temporarily slow or stagger it.
* May interact with other creatures along its route.

Hunting Spider

* Aggressive predator.
* Detects and pursues the cricket.
* Can navigate walls and ceilings.
* Forces the player to escape through precision jumping.
* May retreat or lose interest under certain conditions.

Web Spider

* Territorial predator.
* Guards its web and surrounding area.
* Generally remains within its territory.
* Webs restrict the cricket’s movement.
* May be avoided through alternative tunnels.

Ants

* Move along established paths.
* Transport food and resources.
* May defend their colony when disturbed.
* Can create moving obstacles.
* May interact with predators and other ants.

Beetles

* Slow-moving creatures.
* May have armored shells.
* Can block passages.
* Some may be neutral unless provoked.

Burrowing Predators

* Remain concealed beneath soil.
* React to nearby movement.
* May ambush the cricket.
* Create hazards in otherwise safe-looking environments.

10. Dynamic Underground Ecosystem

Creatures should exist independently of the player.

Predators and other insects should be capable of interacting with one another.

The underground world should feel like an ecosystem rather than a collection of enemies waiting for the player.

Potential interactions include:

* Predators hunting other creatures.
* Territorial disputes.
* Competition over food.
* Creatures blocking each other’s paths.
* Smaller creatures fleeing larger predators.
* Ants defending their colony.
* Predators abandoning their patrols to pursue prey.
* Creatures temporarily distracting one another.

These interactions can create opportunities for the cricket.

For example:

A spider encounters a centipede and becomes distracted. The cricket uses that opportunity to cross a previously dangerous tunnel.

Creature interactions should follow consistent rules rather than relying entirely on scripted events.

Use reusable AI systems that can support additional species later.

11. World Structure

The final game should feature a large, interconnected underground world.

The existing five-level prototype is not the intended scale of the finished game.

The world should eventually contain many interconnected chambers distributed across multiple underground regions.

World design principles

* Chambers may be much larger than the visible screen.
* The camera follows the cricket.
* Chambers can have multiple entrances and exits.
* Different exits lead to different chambers.
* Players can backtrack.
* Multiple routes can lead toward the surface.
* Hidden tunnels connect distant areas.
* Shortcuts reward exploration.
* Some routes are more dangerous than others.
* Environmental conditions influence which routes are accessible.
* The world should feel geographically connected.

Avoid traditional linear progression in which every level has exactly one entrance and one exit.

The player should feel that they are exploring a real underground world.

12. Underground Regions

The Deep Caverns

The starting region.

* Dark stone.
* Narrow passages.
* Basic jumping challenges.
* Introduction to wall sliding.
* Relatively simple creature behavior.

Crystal Caverns

* Glowing crystals.
* Smooth, slippery surfaces.
* Large vertical chambers.
* Fragile crystal formations.
* Environmental hazards.

Fungal Forest

* Bioluminescent mushrooms.
* Large fungal structures.
* Bouncing mushroom platforms.
* Food sources.
* Dense environmental obstacles.

Flooded Tunnels

* Water.
* Damp stone.
* Extremely slippery walls.
* Waterfalls.
* One-way vertical passages.
* Alternative climbing routes.

Ant Colony

* Networks of tunnels.
* Active ant populations.
* Food storage areas.
* Territorial behavior.
* Creature interactions.

Spider Territory

* Large webs.
* Territorial spiders.
* Aggressive hunting spiders.
* Dangerous open chambers.
* Stealth and timing opportunities.

Root Network

* Giant tree roots.
* Vertical climbing.
* Organic platforms.
* Increasing natural light.
* Signs that the surface is approaching.

The Surface

The ultimate destination.

The transition from the dark underground world to daylight should provide a meaningful sense of accomplishment.

13. Exploration and Progression

Progression should be based on discovery rather than traditional level completion.

Potential features include:

* Discoverable world map.
* Unexplored chambers.
* Hidden passages.
* Checkpoints.
* Safe resting areas.
* Food sources.
* Alternative routes.
* Environmental puzzles.
* Optional discoveries.
* Unlockable shortcuts.

The player should frequently face meaningful navigation decisions.

For example:

* Take a short but dangerous route through spider territory.
* Take a longer route with food and resting opportunities.
* Explore a hidden tunnel.
* Attempt a difficult vertical climb.
* Descend into a flooded region that may prevent backtracking.

The world should reward curiosity and experimentation.

14. Visual Direction

Create an atmospheric, immersive underground world with its own artistic identity.

Visual elements may include:

* Layered cavern backgrounds.
* Foreground silhouettes.
* Bioluminescent mushrooms.
* Glowing crystals.
* Underground waterfalls.
* Dust particles.
* Falling debris.
* Giant roots.
* Insect colonies.
* Spiderwebs.
* Pools of water.
* Light filtering through cracks.

The cricket should appear small relative to the environment.

Different regions should have distinctive color palettes, lighting, atmosphere, and environmental characteristics.

The game should gradually become brighter as the player approaches the surface.

Avoid copying characters, artwork, maps, or other protected creative assets from existing games.

15. Audio Direction

Eventually incorporate:

* Atmospheric underground music.
* Dripping water.
* Distant insect sounds.
* Footsteps.
* Jumping sounds.
* Sword strikes.
* Predator movement.
* Environmental echoes.
* Region-specific ambience.

Audio should help communicate danger and environmental conditions.

16. Technical Architecture

The current HTML game is a functional proof of concept.

Before expanding it substantially, inspect the existing architecture and determine whether it can support the intended scale.

Do not assume that HTML must remain the permanent technology.

However, do not migrate to another engine without explaining the benefits, disadvantages, and expected development costs.

The architecture should separate:

* Player movement.
* Jump physics.
* Collision handling.
* Surface material properties.
* Wall attachment.
* Stamina.
* Combat.
* Creature AI.
* Creature interactions.
* World management.
* Chamber transitions.
* Camera management.
* Environmental hazards.
* Rendering.
* Audio.
* User interface.
* Save system.
* World map.
* Level data.

New chambers, creatures, and environmental materials should be addable without rewriting the core game systems.

Design chambers using reusable, data-driven definitions wherever practical.

Support future expansion into a substantial interconnected world.

17. Development Roadmap

Phase 1 — Movement Foundation

* Rename the game Ninja Cricket.
* Preserve the existing prototype.
* Improve the cricket character.
* Implement wall attachment.
* Implement wall sliding.
* Implement wall jumping.
* Implement surface-dependent traction.
* Refine stamina consumption.
* Verify desktop and mobile controls.

Phase 2 — Combat and Predators

* Implement sword attacks.
* Implement temporary enemy slowing and staggering.
* Introduce a patrolling centipede.
* Introduce an aggressive hunting spider.
* Introduce a territorial predator.
* Implement enemy detection and behavior states.

Phase 3 — Ecosystem

* Allow creatures to detect one another.
* Implement predator and prey relationships.
* Implement territorial interactions.
* Allow creatures to interrupt their normal behavior.
* Create opportunities for the player to exploit creature interactions.

Phase 4 — World Architecture

* Implement reusable chamber definitions.
* Support multiple entrances and exits.
* Support backtracking.
* Implement persistent world state.
* Implement camera scrolling.
* Implement checkpoints.
* Implement a discoverable map.

Phase 5 — Vertical Slice

Build a small but representative interconnected underground region containing:

* Multiple large chambers.
* Vertical shafts.
* Dry and wet walls.
* Alternative routes.
* Food and resting areas.
* Multiple predator types.
* Predator interactions.
* Sword combat.
* Environmental hazards.
* Hidden passages.

The vertical slice should demonstrate the intended gameplay experience before developing the full world.

Phase 6 — World Expansion

Expand the validated gameplay systems into a substantial underground world with multiple regions, many interconnected chambers, and meaningful exploration.

Do not prioritize the number of chambers over the quality of the underlying mechanics.

18. Instructions for Codex

Act as the lead software developer.

I am the creator and creative director.

Your responsibilities include:

* Programming.
* Technical architecture.
* File creation.
* Documentation.
* Automated testing.
* Debugging.
* Performance optimization.
* Local Git version control.

Minimize manual technical work required from me.

Before beginning:

1. Inspect the existing Cricket Jump project.
2. Verify its current functionality.
3. Preserve the working prototype in Git.
4. Update the foundational game design document.
5. Identify architectural changes required for Ninja Cricket.
6. Establish a development roadmap.
7. Begin implementing Phase 1.

Do not attempt to build the entire final game in one development pass.

Develop substantial, testable milestones.

After each milestone:

* Explain what was implemented.
* Explain how to playtest it.
* Report actual test results.
* Identify unfinished features.
* Identify known bugs.
* Save working changes in Git.

Never claim that something has been tested unless it actually has been.

Do not publish the project or install additional software without my approval.

Future integration with Otto may be evaluated when its developer preview becomes available. Do not assume Otto compatibility or make the current development dependent on its release.

The objective is not simply to produce another small demonstration. The objective is to establish the technical and gameplay foundation for a complete, substantial indie video game.