# Wenshan · XIUXIAN-BSC

[中文](README.md) · [How to play](docs/PLAY.en.md) · [World simulation](docs/WORLD.en.md) · [Post-quantum receipts](docs/SIGN.en.md) · [Build and test](docs/BUILD.md)

![A sword rider alongside a timber convoy above the clouds](docs/media/convoy.png)

A bridge can outlive you.

Your first life begins at Nanpu. You might fly beside a cargo junk, deliver timber for an unfinished sky bridge, enter a sect and teach a young swordsman. When you return in another body, a rival may be moving grain over that bridge. Someone who once called you master may recognize you.

**Wenshan is a desktop 3D cultivation sandbox.** A cultivation sect is part school, part political power. Spirit veins fuel its growth, while food and ore constrain its ambitions. The chronicle records what actually happened in your world.

[Watch ten seconds of accelerated, silent gameplay](docs/media/gameplay.mp4)

## Play locally

Use Node.js 24 and a desktop browser with WebGL 2. Extract the [full game ZIP](https://github.com/HANLIBSC/XIUXIAN-BSC/archive/refs/heads/main.zip) or clone the repository. From the folder containing `start.mjs` run

```sh
node start.mjs
```

The first launch assembles the bundled art, sounds and compiled client into `play/index.html`, about 300 MB. There is no npm install step for players. Wait for the local address to appear, then choose an entry point.

| Entry | First steps |
| --- | --- |
| [Trade preview](http://127.0.0.1:5828/#trade) | Press E to escort a ship. After six seconds press 5 twice to advance two turns. Open the ledger with 4. Use 2 and 3 for building sites. |
| [Persistent world](http://127.0.0.1:5828/) | Enter begins a life. T opens sects, O opens letters, U opens the chronicle. |
| [Siege preview](http://127.0.0.1:5828/#battle) | Press H to follow combatants. Return to your rider and choose a side. |
| [Chronicle preview](http://127.0.0.1:5828/#annals) | Follow a founder from apprenticeship to the fall of a sect. |

Game text is in Simplified Chinese. Both guides include keys and the English guide explains Chinese actions. The local server shares one world across browser sessions on this computer. Time advances while the server runs. After suspension, the game catches up on restart. Previews are disposable.

## Economy and signatures

In-game shipments and buildings consume simulated resources. Simulated buys and sells incur 1% each. No real funds move and no Flap contracts are distributed.

An optional seal signs your entry or latest contribution with ML-DSA-65. Verification uses read-only calls to BSC mainnet only, chain ID 56. No wallet connection, deployment, transaction or permanent blockchain record is involved. The client supplies player coordinates. A valid signature does not independently establish that a player did the work. See [receipt verification and trust boundaries](docs/SIGN.en.md).

## Code and licensing

Follow the [world clock](src/session.js) to [settlements](src/society.js), [shipping and construction](src/cargo.js), [individual lives](src/lives.js) and the [3D scene](src/cargoView.ts). See [build instructions](docs/BUILD.md) for a clean build and verification.

Original code and documentation are [MIT licensed](LICENSE). Art, music, fonts, logos and third-party code have [separate terms](docs/ASSETS.md).
