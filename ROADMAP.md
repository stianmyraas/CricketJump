# Ninja Cricket roadmap

## Engine decision

Keep the existing Canvas 2D build for the movement milestone. Its fixed-step physics, shared aim simulation, chamber data, and browser input already work and run without installation. The current axis-aligned collision model is enough for the dojo. Uneven surfaces, many independently simulated creatures, and larger regions will put more pressure on collision queries, camera tracking, editing tools, and profiling.

Evaluate staying on Canvas against an engine with stronger level editing, animation, and physics support after the movement and first predator are playable. Migrating would add tooling and platform-specific export options, but would require rebuilding input, preserving deterministic aiming, porting chamber data, and rerunning platform tests. Make that decision against a working encounter and measured constraints.

## Milestones

1. **Movement.** Validate dry, rough, and wet walls in the dojo, tune the remaining materials with representative geometry, add curved and uneven landings, improve character animation, and playtest on physical iOS and Android hardware.
2. **Combat and predators.** Patrol Tunnel tests the defensive sword against a centipede patrol. Spider Hollow adds a hunter with line of sight, pursuit, and a return state. Web Hollow adds a territorial spider, a cuttable web, and a climbing bypass. Crossing Grotto adds a territorial encounter between the centipede and the web spider. Playtest the timing window before adding another creature interaction.
3. **Ecosystem.** Establish shared creature perception and rules for pursuit, retreat, and interactions between species.
4. **Opening and world architecture.** Hush Grotto now teaches movement before a first route choice. Observe first-time players on the published build before growing the introductory region. Separate camera, movement and contact handling, and world simulation as their needs grow. Build persistent chamber state on top of the existing exits, map, checkpoints, and saves. Web Hollow, Crossing Grotto, and Flooded Tunnels scroll on both axes and add loops between existing chambers. Flooded Tunnels also saves an unlockable return route and introduces a touch-accessible crawl passage.
5. **Vertical slice.** Connect distinct dry and wet chambers, a combat encounter, hidden passages, and a meaningful surface approach.
6. **Expansion.** Add regions once the vertical slice supports navigation, resource decisions, and readable predator behavior.

The supplied [design specification](NinjaCricket.md) records the full creative direction.
