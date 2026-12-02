
## v1.14.8

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.14.7...v1.14.8)

### 🩹 Fixes

- **release:** Gate the release push through main's required scan ([d34d02b](https://github.com/TouchFlows/buzzcasting-utils/commit/d34d02b))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.14.7

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.14.6...v1.14.7)

### 🩹 Fixes

- **release:** Keep changelogen from creating the release tag ([11f947c](https://github.com/TouchFlows/buzzcasting-utils/commit/11f947c))

### ✅ Tests

- **release:** Lock in the release-tag guards, and track the pnpm settings ([d7ddc9c](https://github.com/TouchFlows/buzzcasting-utils/commit/d7ddc9c))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.14.6

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.14.5...v1.14.6)

### 🩹 Fixes

- **types:** Stop publishing a Window.__bc augmentation ([2514414](https://github.com/TouchFlows/buzzcasting-utils/commit/2514414))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.14.5

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.14.4...v1.14.5)

### 🩹 Fixes

- **utils:** Share one SI-prefix table and stop throwing at import time ([e866a56](https://github.com/TouchFlows/buzzcasting-utils/commit/e866a56))

### 📖 Documentation

- **release:** Write down the consumer age-gate rule ([eca98e0](https://github.com/TouchFlows/buzzcasting-utils/commit/eca98e0))

### 📦 Build

- Regenerate dist for the per-module declaration output ([dfeeff1](https://github.com/TouchFlows/buzzcasting-utils/commit/dfeeff1))

### 🏡 Chore

- **ci:** Repin the secret-scan guard to v4.2.2 ([26b2136](https://github.com/TouchFlows/buzzcasting-utils/commit/26b2136))
- **ci:** Pin the guard-pin workflow to v4.2.2 ([872fdfe](https://github.com/TouchFlows/buzzcasting-utils/commit/872fdfe))
- **ci:** Pin the guard to v4.2.3 and watch its 06:17 slot ([5f90097](https://github.com/TouchFlows/buzzcasting-utils/commit/5f90097))
- **lint:** Make eslint runnable and gate on correctness, not whitespace ([ddf83fc](https://github.com/TouchFlows/buzzcasting-utils/commit/ddf83fc))

### 🤖 CI

- Scan the commits each push publishes ([181d290](https://github.com/TouchFlows/buzzcasting-utils/commit/181d290))
- Pin the shared secret scan to b07003a ([721538a](https://github.com/TouchFlows/buzzcasting-utils/commit/721538a))
- Bump the guard pin to adf3628 and check it stays current ([bbd17bd](https://github.com/TouchFlows/buzzcasting-utils/commit/bbd17bd))
- Bump the shared secret-scan pin to c1cf66a ([9cfea89](https://github.com/TouchFlows/buzzcasting-utils/commit/9cfea89))
- Bump the shared guard pin to ccb1418 ([2d0379f](https://github.com/TouchFlows/buzzcasting-utils/commit/2d0379f))
- Bump the shared secret-scan pin to buzzcasting-storage 4.2.0 ([e5a93ad](https://github.com/TouchFlows/buzzcasting-utils/commit/e5a93ad))
- Bump the shared secret-scan pin to b376f07 ([14f2dcc](https://github.com/TouchFlows/buzzcasting-utils/commit/14f2dcc))
- Pin the shared secret scan to the v4.2.1 release ([16e1464](https://github.com/TouchFlows/buzzcasting-utils/commit/16e1464))
- Gate on lint and align the workflows with the current actions ([7ae1b1a](https://github.com/TouchFlows/buzzcasting-utils/commit/7ae1b1a))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.14.4

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.14.3...v1.14.4)

### 🩹 Fixes

- **sanitize:** Stop three throws on ordinary payloads ([bfc8242](https://github.com/TouchFlows/buzzcasting-utils/commit/bfc8242))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.14.3

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.14.2...v1.14.3)

### 🩹 Fixes

- **formatContent:** Print nothing for a payload without a title ([d75fcc6](https://github.com/TouchFlows/buzzcasting-utils/commit/d75fcc6))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.14.2

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.14.0...v1.14.2)

### 🩹 Fixes

- Export ISlideLayout from the package - it existed but was never wired up ([04ecb65](https://github.com/TouchFlows/buzzcasting-utils/commit/04ecb65))
- Stop synthesizing a broken "default" avatar placeholder ([31fcfd8](https://github.com/TouchFlows/buzzcasting-utils/commit/31fcfd8))
- OIDC Trusted Publishing - upgrade npm, add repository field ([29aee6c](https://github.com/TouchFlows/buzzcasting-utils/commit/29aee6c))

### 📖 Documentation

- Note Trusted Publisher link is now configured on npmjs.com ([e2c8384](https://github.com/TouchFlows/buzzcasting-utils/commit/e2c8384))

### 🏡 Chore

- Bump vitest/fast-uri/js-yaml to close Dependabot dev-dependency alerts ([d69102a](https://github.com/TouchFlows/buzzcasting-utils/commit/d69102a))
- Migrate to pnpm ([08323df](https://github.com/TouchFlows/buzzcasting-utils/commit/08323df))
- Use pnpm in the release script, not npm ([0f366f5](https://github.com/TouchFlows/buzzcasting-utils/commit/0f366f5))

### 🤖 CI

- Add CI, move npm publish into a tag-triggered release workflow ([0c8993d](https://github.com/TouchFlows/buzzcasting-utils/commit/0c8993d))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.14.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.13.6...v1.14.0)

### 🚀 Enhancements

- Add unified IGraph shape + series/cloud normalizers for graph-widget ([4aad6f9](https://github.com/TouchFlows/buzzcasting-utils/commit/4aad6f9))
- Add EVENTS.UNSUBSCRIBE ([19ddfa7](https://github.com/TouchFlows/buzzcasting-utils/commit/19ddfa7))

### 🩹 Fixes

- DeepMerge missing return, two EVENTS enum typos; add architecture docs ([431a4e2](https://github.com/TouchFlows/buzzcasting-utils/commit/431a4e2))
- Remove unused EVENTS.HIDE_LABELS enum member ([64b85df](https://github.com/TouchFlows/buzzcasting-utils/commit/64b85df))

### 🏡 Chore

- **release:** V1.13.7 ([165b70b](https://github.com/TouchFlows/buzzcasting-utils/commit/165b70b))
- **release:** V1.13.8 ([df3811a](https://github.com/TouchFlows/buzzcasting-utils/commit/df3811a))
- Deps ([c240704](https://github.com/TouchFlows/buzzcasting-utils/commit/c240704))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.13.8

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.13.7...v1.13.8)

## v1.13.7

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.13.6...v1.13.7)

## v1.13.6

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.13.3...v1.13.6)

### 🏡 Chore

- **release:** V1.13.3 ([24a8d72](https://github.com/TouchFlows/buzzcasting-utils/commit/24a8d72))
- **release:** V1.13.4 ([011c916](https://github.com/TouchFlows/buzzcasting-utils/commit/011c916))
- **release:** V1.13.5 ([47d2a86](https://github.com/TouchFlows/buzzcasting-utils/commit/47d2a86))
- Deps ([8ee2409](https://github.com/TouchFlows/buzzcasting-utils/commit/8ee2409))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.13.5

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.13.4...v1.13.5)

## v1.13.4

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.13.3...v1.13.4)

## v1.13.3

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.13.0...v1.13.3)

## v1.13.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.12.3...v1.13.0)

### 🚀 Enhancements

- Markdown docs ([65632f3](https://github.com/TouchFlows/buzzcasting-utils/commit/65632f3))

### 🏡 Chore

- **release:** V1.12.3 ([60c715a](https://github.com/TouchFlows/buzzcasting-utils/commit/60c715a))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.12.3

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.12.2...v1.12.3)

### 🏡 Chore

- **release:** V1.12.2 ([acbee59](https://github.com/TouchFlows/buzzcasting-utils/commit/acbee59))
- Vite to 8.0, add docs generation ([b770eca](https://github.com/TouchFlows/buzzcasting-utils/commit/b770eca))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.12.2

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.12.0...v1.12.2)

### 🏡 Chore

- **release:** V1.12.0 ([8877d8e](https://github.com/TouchFlows/buzzcasting-utils/commit/8877d8e))
- **release:** V1.12.1 ([50cf9fb](https://github.com/TouchFlows/buzzcasting-utils/commit/50cf9fb))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.12.1

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.12.0...v1.12.1)

## v1.12.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.11.0...v1.12.0)

### 🚀 Enhancements

- Interfaces update ([cf5b15f](https://github.com/TouchFlows/buzzcasting-utils/commit/cf5b15f))

### 🏡 Chore

- **release:** V1.11.0 ([716b26e](https://github.com/TouchFlows/buzzcasting-utils/commit/716b26e))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.11.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.10.2...v1.11.0)

### 🚀 Enhancements

- Add content formatting + deps ([c4c705e](https://github.com/TouchFlows/buzzcasting-utils/commit/c4c705e))

### 🏡 Chore

- **release:** V1.10.2 ([1ca7b6f](https://github.com/TouchFlows/buzzcasting-utils/commit/1ca7b6f))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.10.2

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.10.0...v1.10.2)

### 🩹 Fixes

- Change K abbreviation to k, plus improved emoji regex ([b996204](https://github.com/TouchFlows/buzzcasting-utils/commit/b996204))

### 🏡 Chore

- **release:** V1.10.0 ([cfa4942](https://github.com/TouchFlows/buzzcasting-utils/commit/cfa4942))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.10.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.9.6...v1.10.0)

### 🚀 Enhancements

- Adding logging custom levels thru broadcast channel ([dc28f66](https://github.com/TouchFlows/buzzcasting-utils/commit/dc28f66))

### 🏡 Chore

- **release:** V1.9.6 ([0715ae0](https://github.com/TouchFlows/buzzcasting-utils/commit/0715ae0))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.9.6

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.9.5...v1.9.6)

### 🩹 Fixes

- Broadcast channel for logging ([90a73c5](https://github.com/TouchFlows/buzzcasting-utils/commit/90a73c5))

### 🏡 Chore

- **release:** V1.9.5 ([8dbd023](https://github.com/TouchFlows/buzzcasting-utils/commit/8dbd023))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.9.5

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.9.4...v1.9.5)

### 🩹 Fixes

- Log ([9bee4f7](https://github.com/TouchFlows/buzzcasting-utils/commit/9bee4f7))

### 🏡 Chore

- **release:** V1.9.4 ([9cccbb1](https://github.com/TouchFlows/buzzcasting-utils/commit/9cccbb1))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.9.4

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.9.3...v1.9.4)

### 🩹 Fixes

- CreateLogger ([deb4943](https://github.com/TouchFlows/buzzcasting-utils/commit/deb4943))

### 🏡 Chore

- **release:** V1.9.3 ([b6aa0d6](https://github.com/TouchFlows/buzzcasting-utils/commit/b6aa0d6))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.9.3

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.9.2...v1.9.3)

### 🩹 Fixes

- Interface export errors ([323c366](https://github.com/TouchFlows/buzzcasting-utils/commit/323c366))

### 🏡 Chore

- **release:** V1.9.2 ([ef8bd8d](https://github.com/TouchFlows/buzzcasting-utils/commit/ef8bd8d))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.9.2

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.9.1...v1.9.2)

## v1.9.1

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.9.0...v1.9.1)

### 🩹 Fixes

- Interface refactor ([8a9a953](https://github.com/TouchFlows/buzzcasting-utils/commit/8a9a953))

### 🏡 Chore

- **release:** V1.9.0 ([c4aff16](https://github.com/TouchFlows/buzzcasting-utils/commit/c4aff16))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.9.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.8.10...v1.9.0)

### 🚀 Enhancements

- New and updated interfaces, worker logging ([764d260](https://github.com/TouchFlows/buzzcasting-utils/commit/764d260))

### 🏡 Chore

- **release:** V1.8.10 ([5e4cbf8](https://github.com/TouchFlows/buzzcasting-utils/commit/5e4cbf8))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.8.10

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.8.8...v1.8.10)

## v1.8.8

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.8.7...v1.8.8)

### 🩹 Fixes

- Interfaces ([fb5a062](https://github.com/TouchFlows/buzzcasting-utils/commit/fb5a062))

### 🏡 Chore

- **release:** V1.8.7 ([e0f2aee](https://github.com/TouchFlows/buzzcasting-utils/commit/e0f2aee))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.8.7

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.8.6...v1.8.7)

### 🩹 Fixes

- Globe interface ([fc7645f](https://github.com/TouchFlows/buzzcasting-utils/commit/fc7645f))

### 🏡 Chore

- **release:** V1.8.6 ([efb7771](https://github.com/TouchFlows/buzzcasting-utils/commit/efb7771))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.8.6

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.8.5...v1.8.6)

### 🩹 Fixes

- Added formatting functions, update of interface ([e0a9449](https://github.com/TouchFlows/buzzcasting-utils/commit/e0a9449))

### 🏡 Chore

- **release:** V1.8.5 ([c433d26](https://github.com/TouchFlows/buzzcasting-utils/commit/c433d26))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.8.5

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.8.4...v1.8.5)

### 🩹 Fixes

- Remove window.BuzzCasting from sanitize ([7d582d7](https://github.com/TouchFlows/buzzcasting-utils/commit/7d582d7))

### 🏡 Chore

- **release:** V1.8.4 ([88452b0](https://github.com/TouchFlows/buzzcasting-utils/commit/88452b0))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.8.4

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.8.3...v1.8.4)

### 🏡 Chore

- **release:** V1.8.3 ([1373925](https://github.com/TouchFlows/buzzcasting-utils/commit/1373925))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.8.3

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.8.2...v1.8.3)

### 🩹 Fixes

- Interface IStorage ([fb1d2af](https://github.com/TouchFlows/buzzcasting-utils/commit/fb1d2af))

### 🏡 Chore

- **release:** V1.8.2 ([f706f96](https://github.com/TouchFlows/buzzcasting-utils/commit/f706f96))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.8.2

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.8.1...v1.8.2)

### 🩹 Fixes

- Sanitize & remove settings/options ([05108aa](https://github.com/TouchFlows/buzzcasting-utils/commit/05108aa))

### 🏡 Chore

- **release:** V1.8.1 ([f9a2228](https://github.com/TouchFlows/buzzcasting-utils/commit/f9a2228))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.8.1

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.8.0...v1.8.1)

### 🩹 Fixes

- Added events for updates ([03ede60](https://github.com/TouchFlows/buzzcasting-utils/commit/03ede60))

### 🏡 Chore

- **release:** V1.8.0 ([93aebad](https://github.com/TouchFlows/buzzcasting-utils/commit/93aebad))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.8.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.7.0...v1.8.0)

### 🚀 Enhancements

- Widget settings and options moved from buzzcasting-app ([72217dd](https://github.com/TouchFlows/buzzcasting-utils/commit/72217dd))

### 🏡 Chore

- **release:** V1.7.0 ([dc83d43](https://github.com/TouchFlows/buzzcasting-utils/commit/dc83d43))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.7.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.6.9...v1.7.0)

### 🚀 Enhancements

- Interface simprovements ([9e7fa5e](https://github.com/TouchFlows/buzzcasting-utils/commit/9e7fa5e))

### 🩹 Fixes

- ILayoutSlide / ApiResponse ([4030e09](https://github.com/TouchFlows/buzzcasting-utils/commit/4030e09))

### 🏡 Chore

- **release:** V1.6.9 ([6b51d8f](https://github.com/TouchFlows/buzzcasting-utils/commit/6b51d8f))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.6.9

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.6.8...v1.6.9)

### 🩹 Fixes

- IQuery widget obligatory ([8637f13](https://github.com/TouchFlows/buzzcasting-utils/commit/8637f13))

### 🏡 Chore

- **release:** V1.6.8 ([e9dc048](https://github.com/TouchFlows/buzzcasting-utils/commit/e9dc048))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.6.8

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.6.7...v1.6.8)

### 🩹 Fixes

- Added event enum vals ([1ad69fa](https://github.com/TouchFlows/buzzcasting-utils/commit/1ad69fa))

### 🏡 Chore

- **release:** V1.6.7 ([0fe8c03](https://github.com/TouchFlows/buzzcasting-utils/commit/0fe8c03))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.6.7

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.6.6...v1.6.7)

### 🏡 Chore

- **release:** V1.6.6 ([8fded19](https://github.com/TouchFlows/buzzcasting-utils/commit/8fded19))
- Deps ([427654e](https://github.com/TouchFlows/buzzcasting-utils/commit/427654e))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.6.6

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.6.5...v1.6.6)

### 🩹 Fixes

- Dynamics linkedin kpi interface ([7358753](https://github.com/TouchFlows/buzzcasting-utils/commit/7358753))

### 🏡 Chore

- **release:** V1.6.5 ([7e6bca0](https://github.com/TouchFlows/buzzcasting-utils/commit/7e6bca0))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.6.5

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.6.4...v1.6.5)

### 🩹 Fixes

- Locale param optional in IQuery ([cba6fae](https://github.com/TouchFlows/buzzcasting-utils/commit/cba6fae))

### 🏡 Chore

- **release:** V1.6.4 ([793dd92](https://github.com/TouchFlows/buzzcasting-utils/commit/793dd92))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.6.4

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.6.3...v1.6.4)

### 🩹 Fixes

- Layout:update interface & storage options : locale ([dfd3b21](https://github.com/TouchFlows/buzzcasting-utils/commit/dfd3b21))

### 🏡 Chore

- **release:** V1.6.3 ([b47adbe](https://github.com/TouchFlows/buzzcasting-utils/commit/b47adbe))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.6.3

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.6.2...v1.6.3)

### 🩹 Fixes

- Locale in card options ([4b41094](https://github.com/TouchFlows/buzzcasting-utils/commit/4b41094))

### 🏡 Chore

- **release:** V1.6.2 ([0d5845f](https://github.com/TouchFlows/buzzcasting-utils/commit/0d5845f))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.6.2

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.6.1...v1.6.2)

### 🏡 Chore

- **release:** V1.6.1 ([eabd4c1](https://github.com/TouchFlows/buzzcasting-utils/commit/eabd4c1))
- Deps ([ea6518f](https://github.com/TouchFlows/buzzcasting-utils/commit/ea6518f))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.6.1

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.6.0...v1.6.1)

### 🩹 Fixes

- Title in formatContent may be null ([89b4959](https://github.com/TouchFlows/buzzcasting-utils/commit/89b4959))

### 🏡 Chore

- **release:** V1.6.0 ([61cd9f2](https://github.com/TouchFlows/buzzcasting-utils/commit/61cd9f2))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.6.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.5.6...v1.6.0)

### 🚀 Enhancements

- Hwa & await-element functions ([40e0af1](https://github.com/TouchFlows/buzzcasting-utils/commit/40e0af1))

### 🏡 Chore

- **release:** V1.5.6 ([8cad8e2](https://github.com/TouchFlows/buzzcasting-utils/commit/8cad8e2))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.5.6

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.5.5...v1.5.6)

### 🩹 Fixes

- Added images in dexie storage ([ba254e7](https://github.com/TouchFlows/buzzcasting-utils/commit/ba254e7))
- More event names in enum ([9b67f6e](https://github.com/TouchFlows/buzzcasting-utils/commit/9b67f6e))

### 🏡 Chore

- **release:** V1.5.5 ([6b6bfe1](https://github.com/TouchFlows/buzzcasting-utils/commit/6b6bfe1))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.5.5

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.5.4...v1.5.5)

### 🩹 Fixes

- Image events ([efdd5bf](https://github.com/TouchFlows/buzzcasting-utils/commit/efdd5bf))

### 🏡 Chore

- **release:** V1.5.4 ([5568799](https://github.com/TouchFlows/buzzcasting-utils/commit/5568799))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.5.4

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.5.3...v1.5.4)

### 🩹 Fixes

- IQuery - widget must be set ([c8425b5](https://github.com/TouchFlows/buzzcasting-utils/commit/c8425b5))

### 🏡 Chore

- **release:** V1.5.3 ([a2b35b2](https://github.com/TouchFlows/buzzcasting-utils/commit/a2b35b2))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.5.3

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.5.2...v1.5.3)

### 🩹 Fixes

- IQuery interface ([5d7c8cd](https://github.com/TouchFlows/buzzcasting-utils/commit/5d7c8cd))

### 🏡 Chore

- **release:** V1.5.2 ([997fdc1](https://github.com/TouchFlows/buzzcasting-utils/commit/997fdc1))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.5.2

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.5.1...v1.5.2)

### 🩹 Fixes

- IApiResponse added ([4017e82](https://github.com/TouchFlows/buzzcasting-utils/commit/4017e82))

### 🏡 Chore

- **release:** V1.5.1 ([ec0a160](https://github.com/TouchFlows/buzzcasting-utils/commit/ec0a160))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.5.1

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.5.0...v1.5.1)

### 🩹 Fixes

- IResponse interface - added IImages ([530d0e1](https://github.com/TouchFlows/buzzcasting-utils/commit/530d0e1))

### 🏡 Chore

- **release:** V1.5.0 ([dad3cc2](https://github.com/TouchFlows/buzzcasting-utils/commit/dad3cc2))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.5.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.4.1...v1.5.0)

### 🚀 Enhancements

- Reorg interfaces ([a3b9f73](https://github.com/TouchFlows/buzzcasting-utils/commit/a3b9f73))

### 🏡 Chore

- **release:** V1.4.1 ([72feec4](https://github.com/TouchFlows/buzzcasting-utils/commit/72feec4))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.4.1

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.4.0...v1.4.1)

### 🩹 Fixes

- Slide events ([5ea416a](https://github.com/TouchFlows/buzzcasting-utils/commit/5ea416a))

### 🏡 Chore

- **release:** V1.4.0 ([8e770b5](https://github.com/TouchFlows/buzzcasting-utils/commit/8e770b5))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.4.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.15...v1.4.0)

### 🚀 Enhancements

- Images enum ([67ad386](https://github.com/TouchFlows/buzzcasting-utils/commit/67ad386))

### 🏡 Chore

- **release:** V1.3.15 ([ae857b1](https://github.com/TouchFlows/buzzcasting-utils/commit/ae857b1))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.15

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.14...v1.3.15)

### 🩹 Fixes

- Minify interface, events enum ([54967ee](https://github.com/TouchFlows/buzzcasting-utils/commit/54967ee))

### 🏡 Chore

- **release:** V1.3.14 ([625c364](https://github.com/TouchFlows/buzzcasting-utils/commit/625c364))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.14

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.13...v1.3.14)

### 🩹 Fixes

- Interface file ([2a91494](https://github.com/TouchFlows/buzzcasting-utils/commit/2a91494))

### 🏡 Chore

- **release:** V1.3.13 ([0cc6e46](https://github.com/TouchFlows/buzzcasting-utils/commit/0cc6e46))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.13

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.12...v1.3.13)

### 🩹 Fixes

- Animations in ICloudOptions ([d33d1b5](https://github.com/TouchFlows/buzzcasting-utils/commit/d33d1b5))

### 🏡 Chore

- **release:** V1.3.12 ([bfbba8c](https://github.com/TouchFlows/buzzcasting-utils/commit/bfbba8c))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.12

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.11...v1.3.12)

### 🩹 Fixes

- ICloudOptions ([f524f00](https://github.com/TouchFlows/buzzcasting-utils/commit/f524f00))

### 🏡 Chore

- **release:** V1.3.11 ([fa125be](https://github.com/TouchFlows/buzzcasting-utils/commit/fa125be))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.11

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.10...v1.3.11)

### 🩹 Fixes

- Utils , deps ([b685860](https://github.com/TouchFlows/buzzcasting-utils/commit/b685860))

### 🏡 Chore

- **release:** V1.3.10 ([04cbb12](https://github.com/TouchFlows/buzzcasting-utils/commit/04cbb12))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.10

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.9...v1.3.10)

### 🩹 Fixes

- ISeriesOptions add label ([2b7847c](https://github.com/TouchFlows/buzzcasting-utils/commit/2b7847c))

### 🏡 Chore

- **release:** V1.3.9 ([157123b](https://github.com/TouchFlows/buzzcasting-utils/commit/157123b))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.9

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.8...v1.3.9)

### 🩹 Fixes

- Inttostring check type ([3551395](https://github.com/TouchFlows/buzzcasting-utils/commit/3551395))

### 🏡 Chore

- **release:** V1.3.8 ([050d3dd](https://github.com/TouchFlows/buzzcasting-utils/commit/050d3dd))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.8

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.7...v1.3.8)

### 🏡 Chore

- **release:** V1.3.7 ([29e6338](https://github.com/TouchFlows/buzzcasting-utils/commit/29e6338))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.7

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.6...v1.3.7)

### 🩹 Fixes

- Interfaces & htmlparser ([3e6b94d](https://github.com/TouchFlows/buzzcasting-utils/commit/3e6b94d))

### 🏡 Chore

- **release:** V1.3.6 ([566af08](https://github.com/TouchFlows/buzzcasting-utils/commit/566af08))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.6

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.5...v1.3.6)

### 🩹 Fixes

- Change interfaces remove .d from filename ([26e8a68](https://github.com/TouchFlows/buzzcasting-utils/commit/26e8a68))

### 🏡 Chore

- **release:** V1.3.5 ([ebb1c6b](https://github.com/TouchFlows/buzzcasting-utils/commit/ebb1c6b))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.5

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.4...v1.3.5)

### 🏡 Chore

- **release:** V1.3.4 ([9cad8fa](https://github.com/TouchFlows/buzzcasting-utils/commit/9cad8fa))
- Deps ([4b283db](https://github.com/TouchFlows/buzzcasting-utils/commit/4b283db))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.4

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.3...v1.3.4)

### 🩹 Fixes

- Missing IQuery, IDynamis, IQuery exports ([5e457fd](https://github.com/TouchFlows/buzzcasting-utils/commit/5e457fd))

### 🏡 Chore

- **release:** V1.3.3 ([f4ad666](https://github.com/TouchFlows/buzzcasting-utils/commit/f4ad666))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.3

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.2...v1.3.3)

### 🩹 Fixes

- IResponse ([79294b7](https://github.com/TouchFlows/buzzcasting-utils/commit/79294b7))

### 🏡 Chore

- **release:** V1.3.2 ([31a2612](https://github.com/TouchFlows/buzzcasting-utils/commit/31a2612))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.2

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.1...v1.3.2)

## v1.3.1

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.3.0...v1.3.1)

### 🏡 Chore

- **release:** V1.3.0 ([f651f4f](https://github.com/TouchFlows/buzzcasting-utils/commit/f651f4f))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.3.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.2.0...v1.3.0)

### 🚀 Enhancements

- Interfaces for comon data structures ([a5d4496](https://github.com/TouchFlows/buzzcasting-utils/commit/a5d4496))

### 🏡 Chore

- **release:** V1.2.0 ([e12da5c](https://github.com/TouchFlows/buzzcasting-utils/commit/e12da5c))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.2.0

[compare changes](https://github.com/TouchFlows/buzzcasting-utils/compare/v1.1.0...v1.2.0)

### 🚀 Enhancements

- Utility functions, interfaces and enums ([ef41e8f](https://github.com/TouchFlows/buzzcasting-utils/commit/ef41e8f))

### 🩹 Fixes

- Uniq type checking ([e9deff6](https://github.com/TouchFlows/buzzcasting-utils/commit/e9deff6))

### 🏡 Chore

- **release:** V1.1.0 ([aa01c20](https://github.com/TouchFlows/buzzcasting-utils/commit/aa01c20))
- Deps ([c3005d0](https://github.com/TouchFlows/buzzcasting-utils/commit/c3005d0))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

## v1.1.0


### 🚀 Enhancements

- Utility functions, interfaces and enums ([ef41e8f](https://github.com/TouchFlows/buzzcasting-utils/commit/ef41e8f))

### ❤️ Contributors

- Mark Tamis ([@marktamis](https://github.com/marktamis))

