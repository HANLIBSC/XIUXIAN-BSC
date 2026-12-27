# A Wenshan seal on BSC mainnet

[Home](../README.en.md) · [中文](SIGN.zh.md) · [Source](../src/seal65.js)

## Issue a receipt

1. Run `node start.mjs` and open the [trade preview](http://127.0.0.1:5828/#trade). Press E to escort a ship for six seconds. Wait for arrival or advance two turns with 5 after completing the escort.
2. Open **4** and inspect the text under 山河印. With no contribution the default is 入山登记, your entry into this life.
3. Select 签名并在主网验签 to sign and verify. After success you will see a block number, verification route and digest prefix. Select 导出回执 to save the JSON. Only the most recent successful receipt is retained by the game.
4. Preview keys are temporary. The first successful seal in the persistent world pins a public-key fingerprint to your lineage. Another browser, another origin or cleared site data can leave you without the original key. There is no key recovery mechanism.

## Verify independently

Run `npm ci` at the repository root. Keep your receipt outside the repository, substituting its actual path below.

```sh
npm run verify -- ../receipt.json
npm run verify -- ../receipt.json --mainnet
```

The first command checks the payload, public-key fingerprint and signature locally. The second also runs a fresh verification on a current BSC mainnet block. The new block number can differ from the previous observation. The exported `check` object is unsigned metadata. Never trust it by itself. Run `node dev/receipt/live.mjs` for a fresh round trip with an ephemeral key.

## What is signed

The [browser](../src/signDesk.ts) requests a 120-second challenge from the [receipt service](../src/seal65.js). In shared mode the service reads the current character and event from game state. The client checks the expected event and identity. It encodes the following array with compact JSON and UTF-8, hashes it with SHA-256, and signs the resulting 32 bytes with pure ML-DSA-65 using an empty context and `@noble/post-quantum`.

```text
[version, mode, 56, nativeVerifier, world, lineage, lifeId, lifeNumber,
 eventId, eventText, turn, publicKeyFingerprint, nonce, expiryMilliseconds]
```

The three game modes are `shared`, `solo` and `preview`. The shared service rechecks the challenge before and after the RPC call. A changed life or deed, expired nonce, key substitution or repeated submission invalidates the request. Previously signed receipts remain independently verifiable.

The device key has no wallet authority. Persistent mode wraps the seed with a non-exportable browser AES-GCM key in IndexedDB. Code running with control of the origin may still invoke the signer. Do not use this design for custody.

## Verification paths

1. Verify locally, require `eth_chainId` to be `0x38`, and pin a block height for the calls. Only BSC mainnet is configured.
2. Concatenate the 1,952-byte public key, 32-byte digest and 3,309-byte signature as specified by [BEP-736](https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP-736.md). Call the native verifier at `0x71` using `eth_call`.
3. Empty `0x` is never success. On that response a second read-only call with no `to` executes the bundled [Solidity verifier](https://github.com/skalenetwork/mldsa-solidity/tree/088fee22dcacfc788fbf79bcc1b62daf4f26a5cf) inside the mainnet node. This third-party implementation is unaudited. Its wrapper requires chain 56. See the [compiler entry](../dev/receipt/compile.mjs). No deployment, transaction or alternate network is involved.
4. Require an exact 32-byte word equal to 1 and an exact zero word for a deliberately changed signature at the same block. A wrong chain, empty result, unavailable node or constant success cannot issue a receipt. The route is `native` or `evm`.

RPC providers see the public key, digest, signature, call data and normal connection metadata. They do not receive private keys, the world save or the event text from this workflow. The exported file itself includes event text and a linkable public key. Share it deliberately.

**Scope.** A key signed the message. A node returned a verification result for a read-only computation. A receipt is neither a permanent blockchain record nor independent proof of gameplay, a player's identity or rights to assets. There is no transaction hash to look up. See [BNB Chain’s upgrade notice](https://docs.bnbchain.org/announce/hooke-bsc/) and [integration guide](https://docs.bnbchain.org/post-quantum/phase-0/integration/).
