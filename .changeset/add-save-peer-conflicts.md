---
"pnpm": patch
---

`pnpm add --save-peer` now fails with `ERR_PNPM_CONFIG_CONFLICT_PEER_CANNOT_BE_PROD_DEP` when combined with `--save-prod`, and with `ERR_PNPM_CONFIG_CONFLICT_PEER_CANNOT_BE_OPTIONAL_DEP` when combined with `--save-optional`, as in pnpm 11. It used to save the package to both `peerDependencies` and `dependencies` or `optionalDependencies`.
