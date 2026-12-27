# Three generations on one trade route

[Home](../README.en.md) · [中文](WORLD.zh.md) · [Controls](PLAY.en.md)

## The premise

Nanpu sits below the mountain schools. Boatmen need timber, disciples need food and the halls above the clouds observe their own rites. You arrive with one spirit stone and a finite lifetime. You can spend that stone on an empty seat and build your own school.

Imagine that a pupil writes home for medicine. You have one herb. Send it and you lose the chance to use it in an elixir. If the pupil survives, they may teach the next generation and recognize you after your rebirth. If they die in a siege, their biography remains. These are possible outcomes, with no predetermined survivor.

Another trace is easier to spot. There is a new section of stone under your feet. The ships might fly different flags now. The bridge still leads to the same island.

## Building the landscape

1. [Geography](../src/geography.js) divides space into cells 640 units wide. Nanpu and the celestial capital keep their authored landscape. The outlying provinces derive elevation, climate, center and wealth from fixed seeds and integer coordinates. Return visits reproduce the same coastline.
2. [The valley](../src/valley.ts) and [the wilderness renderer](../src/wilderness.ts) combine ridge profiles, cliffs, vegetation, settlements and architecture influenced by a sect's tradition. Nearby detail streams in. Distant meshes are simplified and recycled. Political ownership, migration and construction persist.
3. Exploration and voyages expand the known world. The scheduler visits up to 52 settlements per regular turn and catches up others on demand. Long-idle ecology uses a coarse approximation before the last 192 turns. Coordinate precision, memory and disk put practical limits on exploration.

## What changes in a turn

A turn takes about 30 seconds. The server runs without connected players. While the computer sleeps or the process is stopped, calculations pause. On return, elapsed time is applied, with periods older than 12 hours coalesced. Offline player characters do not age.

- [Settlements](../src/society.js) update rain, timber, prey, crops, food and mining. Each steward weighs local needs against preferences for irrigation, farming, building, forestry and trade.
- [Shipping](../src/cargo.js) connects cardinal neighbors. A grain difference above 12 can prompt eight grain to travel one way in exchange for four timber, subject to reserves and capacity. Both cargos leave their warehouses immediately. They arrive separately. A raid reduces delivery. A blockade returns the load even with an escort.
- [Construction](../src/cargoView.ts) shows the resulting state. Ships bring bridge materials. An eight-span crossing consumes 32 timber, 16 ore and 16 grain. Cities pay foundation costs before spending ore in three stages. A completed crossing shortens the route.
- [Sect councils](../src/sects.js) meet every four turns. They weigh troops, grain, nearby rivals, spirit veins and grudges. They recruit, fortify, take veins and attack. Committed troops cannot be in two battles at once. A sect falls when it loses its last holding.
- [Individuals](../src/lives.js) age, teach, befriend and quarrel. A person has a life ID as well as a persistent lineage. [Letters](../src/letters.js) refer to events recorded at the time. The [chronicle](../src/history.js) connects a political event to the people involved.

![The town's wall and scaffold during construction](media/city-done.png)

## The tax experiment

Simulated buys and sells are each taxed at 1%, rounded down to whole hundredths per trade. Cumulative allocations are 35% for bridge works, 15% each for creators and operations, 10% in reserve and approximately 25% for the world, including rounding remainders. Only the works share currently pays wages. A span costs eight simulated wage units. Without funds villagers can work every third turn, still subject to material requirements.

AI decisions are local and rule-based. There are no generative model calls, online model generation or oracle requests. The optional mainnet verification contacts external nodes only on request.
