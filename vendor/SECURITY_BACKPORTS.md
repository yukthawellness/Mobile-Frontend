# Temporary security backports

These local packages preserve the current Expo SDK dependency graph while upstream releases are pending:

- `braces` is based on 3.0.3 with the nesting-depth fix from upstream commit `d0d575e55e74a4e0218e5248fafb79efc3e54ebb`. The stringify recursion deliberately preserves the published parent behavior, and `maxDepth` is floored to an integer.
- `node-forge` is based on 1.4.0 with the nested `DigestAlgorithm` element-count fix from upstream commit `ceba34402e329f0365134f23fe19898756527d65`.

Both packages retain their upstream licenses. `npm run test:security-overrides` covers depth boundaries, direct AST walkers, stringify compatibility, and the upstream RSA forgery vector. Replace these local overrides with official patched releases after reviewing their changelogs and rerunning the release suite.