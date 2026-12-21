# LBK Launcher

Electron 44 + React 19 desktop app (Windows, macOS, Linux incl. Steam Deck) that installs Ukrainian game localizations. Catalog lives in a local better-sqlite3 DB synced from Supabase; the installer downloads and extracts archives into detected game folders and wires up Steam integration. UI copy is Ukrainian, code identifiers are English. `package.json` version is currently 2.24.0.

## Commands

```bash
pnpm dev              # prebuild (bridge + spellfix) + electron-vite dev, renderer on port 5173
pnpm build            # electron-vite build → out/{main,preload,renderer}
pnpm prebuild         # pnpm build:bridge && node scripts/build-spellfix.js
pnpm type-check       # tsc --noEmit, then tsc -p for each packages/lbk-bridge-* — CI gate 1
pnpm test:unit        # pretest:unit builds the bridge, then vitest run — CI gate 2
pnpm lint             # eslint . — CI gate 3
pnpm format:check     # biome check --max-diagnostics=200 . — CI gate 4
pnpm find-unused      # knip — CI gate 5, an unused export fails the build
pnpm format           # biome check --write .
pnpm dist:win|linux|mac        # electron-builder → release/<version>/
pnpm dist:mac:local            # env-cmd + CSC_IDENTITY_AUTO_DISCOVERY=false
pnpm test:e2e         # playwright over CDP :19222 against the packaged app
pnpm build:bridge     # wireit: build packages/* (CDP ops and achievement page IIFEs, Millennium ttc index.js/webkit.js, Decky rollup) only when their inputs changed; gitignored output, fingerprints and cache in .wireit/
pnpm dev:bridge       # the same builds in watch mode; `pnpm dev` does not watch packages/
```

Each package's `wireit` block in its `package.json` lists the inputs (`files`, the lockfile, the workspace packages it reads) and `output`; a build input missing there leaves a stale bundle after `pnpm dev` / `pnpm test:unit`, so add it when a build starts reading a new file. `.github/workflows/ci.yml` runs `pnpm build:bridge` after install (the `?raw` ops import, tests and knip need the output), then gates 1–5 in that order on Node 24.22.1 / pnpm 12.28.0. `--publish never` is not in the scripts — `release.yml` appends it to `pnpm dist:*`. Husky (`prepare`) runs the CI gates locally. `.husky/pre-commit` runs lint-staged (`biome check --write --no-errors-on-unmatched` on staged `*.{js,ts,tsx,json,css,scss}`, then ESLint on staged `*.{ts,tsx}`; config in `package.json`). `.husky/pre-push` runs `build:bridge`, `build-spellfix.js`, `type-check`, `lint --quiet` (errors only), `format:check`, `find-unused`, and `vitest related` on the files changed since `origin/main` plus the tests that read the repo or the bridge bundles from disk (`reactCompiler`, `dictionary-usage`, `bundled-dependencies`, `bridge-artifacts`, `bridge-webkit-artifact`); everything when `package.json`, the lockfile or the Vitest config changed. A new test that reads repo files instead of importing them joins that list. `HUSKY=0` or `--no-verify` skips a hook.

## Architecture

Three processes plus a DB worker thread. `electron.vite.config.ts` builds **two** main-process rollup entries: `index` (`src/main/index.ts`) and `db-worker` (`src/main/db/db-worker.ts`). `better-sqlite3` and `electron-liquid-glass` are rollup externals; the ESM-only `got`, `electron-store`, `fast-vdf`, `resedit`, `p-timeout`, `p-memoize`, `p-limit` and `p-wait-for` are deliberately bundled (`externalizeDeps.exclude`) — the main build is CJS, and externalized they arrive through `require(esm)` as a namespace, so a default import hits rollup's interop (`got.stream is not a function`, `ElectronStore is not a constructor`) on first use, at runtime only. `binarykvparser` is bundled too: it ships `long` as a bundledDependency, which electron-builder drops from `app.asar` (the packaged app crashed on start). `bundled-dependencies.test.ts` fails for any dependency that ships bundledDependencies, and for any ESM-only one (no `require` condition on its root export) missing from a build's own `exclude`: the main build's for what `src/main`, `src/shared`, `src/lib` or `packages/lbk-bridge-core/src` imports, the `preload:` block's (none today, so it externalizes every dependency) for what `src/preload/index.ts` reaches through relative and `@/` value imports.

**`dependencies` holds only what `app.asar` must carry as `node_modules`**: the packages the main or preload build externalizes (electron-vite externalizes exactly `dependencies`, minus `exclude`). What only the renderer uses, and the `exclude` list above, is a devDependency, or it ships twice; a library main imports too (`xstate`, `i18next`, …) stays in `dependencies`. A package left in `dependencies` needs its peers there too, which no check sees before the packaged app starts; main therefore loads its page itself (`loadMainPage()` in `src/main/window.ts`) and never imports `src/lib/electron-router-dom.ts`, which would pull React in. The bundled packages' licences ship as `licenses.md` in `out/main` and `out/renderer` (Vite's `build.license`).

**Only `@` is aliased in the main and preload builds.** `@renderer`, `@components`, `@store` and `@resources` exist solely in the renderer build even though `tsconfig.json` declares all five, and vite does not read tsconfig paths — a value import through one of them from main/preload passes `pnpm type-check` and then fails at build. Use `@/...` outside the renderer.

The whole app body lives inside the single-instance-lock `else` branch of `src/main/index.ts` (`if (!gotTheLock) { app.quit() } else { … }`). Put new app wiring inside it, or it runs in the doomed second instance too.

## Area rules

The details of each area live in `.claude/rules/<name>.md`. Claude Code loads a file by itself when a path in its `paths` frontmatter is read or edited; read it yourself before planning a change in that area.

- `ipc`: preload, IPC handlers, `appEvents`, resources.
- `database-sync`: SQLite, migrations, search, sync, counters, likes, discounts, reviews requests, Turnstile.
- `installer`: install, uninstall, backups, downloads, achievement strings.
- `game-detection`: store detectors and launchers (Steam, GOG, Epic, Battle.net).
- `steam-bridge`: Steam ops, restarts, launch options, the LBK Bridge packages.
- `plugin-hosts`: Millennium and Decky install, updates, setup UI.
- `platforms`: Windows, Linux / Steam Deck, Flatpak, macOS signing, opening links.
- `wine`: CrossOver bottles on macOS, the Windows build under Wine.
- `main-process`: events, polling, caches, process listing, zod parsing of untrusted JSON.
- `renderer`: React Query / XState / Zustand split, persistence, React Compiler.
- `renderer-reviews`: review writes, events, notices, the reviews tab.
- `renderer-ui`: gamepad contract, colours, icons, action phases, sounds, avatars.
- `i18n`: dictionaries, languages, the remount on a language switch.
- `build-release`: spellfix, electron-builder, signing, updates, release workflow.

Keep this file and every rules file under 40,000 characters (`wc -m`): Claude Code warns about a longer CLAUDE.md and loads only the start of a longer rules file. Put a new fact in the rules file of its area, and here only when it holds for the whole repo. A module that moves out of a rule's `paths` takes the glob with it.

Rules that cross areas:

- **Handlers never throw across IPC.** Return `{ success, error }`, or `null` / `[]` for a read; register with `handleOr()` (`ipc`).
- **Data main keeps current for the page is a resource** (`ResourceMap`), not a new channel and store (`ipc`). Server state is React Query, flows are XState, client state is Zustand, and nothing is built on top of them (`renderer`).
- **Sync is cursor-based**: the watermark is the server's own newest timestamp, never the local clock (`database-sync`).
- **"Is a translation installed"** is read through `useInstalledTranslations.ts` only, since Workshop installs live in another store (`renderer`).
- **Steam goes through the bridge's named ops and `restartSteamOrchestrated()`**, never an eval or a kill of your own (`steam-bridge`).
- **External processes** on Linux go through `spawnOnHost()` / `execFileOnHost()`, http(s) links through `openExternalUrl()`, and OS checks through `src/main/utils/platform.ts` (`platforms`).
- **New interactive UI needs `data-gamepad-*`**, or the Steam Deck cannot reach it (`renderer-ui`).

## Conventions

- **Named exports.** Components are function declarations, `export function Name(props: NameProps)`, with a local non-exported `interface NameProps`. `memo` wraps a named function, `export const Name = memo(function Name(props: NameProps) { … })`, so DevTools keeps the name. `React.FC` is banned (`@typescript-eslint/no-restricted-types`), and so is the default `React` import (`no-restricted-imports`), since the JSX runtime is automatic: import `memo`, `Fragment` and hooks by name, and write React types through the global namespace (`React.ReactNode`, `React.MouseEvent`), because a named import of an event type would shadow the DOM one. The only default exports in the tree are `src/renderer/components/MainContent/Gallery.tsx` and the three plugin entries their toolchains require (`packages/lbk-bridge-decky/src/index.tsx`, `packages/lbk-bridge-millennium/frontend/index.tsx`, `packages/lbk-bridge-millennium/webkit/index.tsx` — ttc's webkit wrapper calls only the default export, so a named one still builds and does nothing in Steam). No re-exports and no barrel files: import every symbol from the module that defines it (`@/main/game-detector/store-cache`, `shared/types`, …), and remember knip fails the build on an export nobody imports.
- Hooks and stores: one `use*` export per file, file named after the export.
- **One component per file; split by responsibility as you write.** A `.tsx` file declares one component. A sub-component, hook or helper with a job of its own goes into its own file beside it, named after its export, even when only that one file uses it. Several declarations share a file only when they are small private parts of the one thing it exports: a guard, a formatter, a local type. The same holds outside React: a module that has grown a second responsibility is split, and a helper that a second file needs moves to a shared module instead of being copied. `max-lines` (400) is the ceiling, not the signal to split.
- `import type` for type-only imports (`consistent-type-imports`, a warn). In `src/shared/types.ts` and `src/preload/index.ts` the `import type` of `BannerData` / `GameBannersResult` / `ImpressionType` from `@/main/db/banners-api` is load-bearing rather than stylistic: that module value-imports `getSupabaseClient`, so downgrading it to a value import drags the main-process Supabase client into the renderer and preload bundles.
- No `any` (ESLint error). No `var`, no duplicate imports (both errors).
- Escape hatches are `/* eslint-disable rule -- reason */` with the reason after `--`. There are zero `@ts-ignore`, `@ts-expect-error` and `biome-ignore` in `src`; keep it that way.
- ESLint warns past 400 lines in a file (`max-lines`, blank lines and comments not counted; off for the generated `database.types.ts` and the four dictionaries). Split a growing module by responsibility rather than letting it pass that, and keep new files under it. The files over it were already over 400 on main; `src/shared/types.ts` dropped under it once its Steam-bridge and plugin-host methods moved to `SteamPluginHostAPI` and the reviews methods to `GameReviewsAPI` (installer and updater ones are `InstallerAPI` and `UpdaterAPI`, the resources port `ResourcesAPI`); a new group of methods gets its own interface the same way.
- Every `if`/`else` uses a block statement — `style/useBlockStatements` is Biome's only enabled lint rule (`preset: none`).
- Formatting: 2-space indent, 90 columns, single quotes, es5 trailing commas, always semicolons.
- Console logs carry a bracketed module tag: `[Main]`, `[Installer]`, `[Database]`, `[Migrations]`, `[SyncManager]`, `[Steam]`, `[Downloader]`, `[Proton]`, `[App]`, `[Store]`, `[useGames]`, `[Analytics]`. `console.error` in main is also captured as a Sentry event (`captureConsoleIntegration`), so a player's own choice or lost connection is logged below it: the install path logs its outcome once, in `handleInstallationError()` (`CancelledByPlayerError`, a cancelled download or a declined installer, at log, an `offline` `NetworkError` at warn, everything else at error), and a failed download attempt is a warning, because `src/main/index.ts` calls `initLogger()` before `Sentry.init`: Sentry then wraps the logger's methods and sees the caller's arguments. Called after it, `initLogger()` would replace Sentry's hook and every main-process error would stay out of Sentry.
- Prefer an existing dependency over a hand-rolled helper — check `package.json` (and npm) before writing one. What already covers the usual cases:
  - `@mobily/ts-belt` is the utility library: `G.isObject` / `G.isString` / `G.isArray` instead of hand-written `isRecord` guards, `F.debounce` / `F.throttle` / `F.makeControlledDebounce` / `F.makeControlledThrottle` / `F.once` / `F.memoize` instead of `setTimeout` bookkeeping, `A` / `D` / `pipe` for collections. `F.throttle` fires the first call at once and drops the rest of the window (no trailing call).
  - Shared helpers, one home each: `errorMessage()` / `errnoCode()` (`src/shared/errors.ts`) instead of `instanceof Error` ternaries and `as NodeJS.ErrnoException` casts; `sha256()` / `sha256File()` / `sha256FileSync()` (`src/main/utils/hash.ts`); `readFileOrNull()`, `readTextOrNull()`, `readlinkOrNull()`, `realpathOrNull()`, `isPathInside()`, `isSameFile()`, `missingFiles()`, `pruneDir()` (`src/main/utils/fs-safe.ts`); `copyFileAtomic()` / `replaceDirAtomic()` next to `writeFileAtomic()`; `sendToRenderer()` (`src/main/window.ts`) for main → renderer pushes. For an async "or fallback" read write `await p.catch(() => fallback)`. Versions: `compareVersions()` (`src/shared/version.ts`, `semver` with `coerce`). File writes that must not tear: `writeFileAtomic()`. `.tar.gz`: `tar` (node-tar). `KEY=value` files such as os-release: `util.parseEnv`. Binary KeyValues: `binarykvparser`.
  - Branching on a closed string union is a `Record<Union, …>` table (or an exhaustive `switch` with no `default:`), so a new member is a compile error; a table where most members share one value is `Partial<Record<…>>` with a `??` default instead (the failure texts in `feedbackFailureMessage.ts`, `reviewRefusalMessage.ts` and `pickerNotice.ts`); per-OS code goes through `forCurrentOS()` tables (`steam-launcher.ts`, `steam-process/`) or the Millennium drivers. `ts-pattern` (`match(…).exhaustive()`) is kept for decisions over several fields at once (`deliveryFromBadge()` in `plugin-host/support.ts`; in the renderer `failureStep()` in `SteamPluginSetup/millenniumSetup.ts`, `outcomeStep()` in `millenniumUninstallMachine.ts`, `deckyOffer()` in `utils/pluginHostOffer.ts` and the Decky rows of `pluginHostEntries()`), not for guard clauses or single-union lookups.
- Domain types come from Supabase codegen: `Game`, `Platform`, `BannerType`, `FeedbackType` and `InstallPath` are derived from `src/lib/database.types.ts`. You cannot add a platform by editing `src/shared/types.ts`; the Supabase enum (`install_source`) must be regenerated first. There is no `types:generate` script — the file is generated out-of-band.
- Ukrainian copy: a translation entry is «переклад», the Steam Workshop area is «майстерня». **Never write «айтем»** in strings, comments or copy. Install/uninstall/backup copy uses «українізатор» and the catalog/filters use «переклад» — keep each area as it is, do not mass-rename between them. Identifiers, filenames and data attributes stay English.
- Git commits: plain messages. No AI co-author or attribution trailers.

## Comments

Everyone here reads TS faster than prose about TS. **Default to no comment** — write one only for what the code can't say: a workaround and what breaks without it, a business or regulatory rule, a non-obvious ordering or idempotency constraint.

Never narrate a function body — no step-by-step, no `// Step 1:`, no `// loop over users` above a loop. No JSDoc restating the signature; types carry it. No divider or changelog comments, no commented-out code. TODOs need an issue number.

Comments that do exist stay to **one line**; never write a multi-line comment block.

**Comments are always written in English**, regardless of surrounding Ukrainian UI copy — this applies to `//` and `/* */` comments, JSDoc, and `eslint-disable` reasons alike. This is unrelated to the UI-copy rule above: user-facing Ukrainian strings (JSX text, store copy, error messages shown to the user) stay Ukrainian as always; only comments must be English.

## Testing and verification

- `pnpm test:unit` is `environment: 'node'`, `include: ['src/**/*.test.ts', 'packages/*/src/**/*.test.ts']` (no `.tsx`), and only aliases `@`; `pretest:unit` runs `pnpm build:bridge` because the ops and artifact tests read the built bundles. Suites live next to the main-process code (plus `src/shared/facet-counts.test.ts` and `version.test.ts`, and the bridge core's own in `packages/lbk-bridge-core/src/`: protocol, bridge, achievements, achievement text, the achievements page module with its navigation watcher and the Decky page injector, driven through a fake CDP socket); the built bridge bundles are checked from `src/main/utils/` (`bridge-artifacts.test.ts`, `bridge-webkit-artifact.test.ts`, `steam-bridge-ops.test.ts`); `src/renderer/store/useSubscriptionsStore.test.ts` drives the real store (stubbed `window`, mocked settings store and sounds) for the list caps; the other renderer ones cover pure helpers in `src/renderer/utils/` (`steamPluginHost`, `steamBridge`, `pluginHostOffer` with `pluginHostEntries`, `installOptions`, `installSuccess`, `resourceOf`; host-state builders in `pluginHost.fixture.ts`; the gamepad focus helpers `isTextInput`, `selectGamepadTarget`, `clearGamepadSelected`, `getTopDialog`, `selectEntryAction` and `revealEntry` against the stubbed `document` and element classes of `gamepadDom.fixture.ts`, since there is no DOM, with the real `useGamepadModeStore`, whose hand-over `useGamepadModeStore.test.ts` covers) and the setup-flow machines plus `millenniumSetup.ts` in `components/Modal/SteamPluginSetup/` (`createActor(machine.provide({ actors }))` with fake timers). Test-only data lives in `*.fixture.ts` next to the tests that import it (`pluginHost.fixture.ts`, `packages/lbk-bridge-core/src/steam-beta-achievements.fixture.ts`, recorded from the Steam beta with account data and achievement text replaced); production code never imports a fixture. **There are no component or hook tests** — do not assume this command covers UI changes. Testing a component requires editing `vitest.config.ts` (jsdom, `.tsx` glob, `@renderer`/`@components`/`@store` aliases).
- **A change the player can see is checked in the running app before it is called done**; type-check, lint and unit tests never render the renderer. Start `pnpm dev --remoteDebuggingPort 19333` (electron-vite's flag, which pnpm appends to `electron-vite dev`) and drive it with Playwright's `chromium.connectOverCDP('http://127.0.0.1:19333')` on the page at `http://localhost:5173/…`: read the DOM, click by role and text, run JS in the renderer, screenshot the window. One instance at a time: a second one beside a running dev, even with its own userData, cleans the real Steam and Millennium folders at startup and migrates the real `lbk.db`, so stop the running dev (`electron-vite dev` and its Electron) first. What a check covers:
  - The behaviour the change is for, on real data and the way a player reaches it: the page with its data loaded, the action and where it leads, every tab and state it has, not only that it renders.
  - What the change can break nearby: a shared component in each of its users, the catalog a filter feeds, the gamepad's reach of new controls (`data-gamepad-*`, scrolling inside `data-gamepad-main-content`).
  - Anything that lays out from measurements (a virtualized list, a scroll margin, a sticky offset) live: it can look right in code and render nothing, as the ratings table did while its scroll element arrived only on a render that never came.
  - The renderer console and the dev log stay free of new errors during the run.
  - A check that changes persisted state saves it first (`window.storeStorage.getItem('lbk-settings')`) and restores it after (`setItem` and a reload); one that writes to the server uses the test translation.
  - What could not be checked is named in the report with the reason, never passed over.
- Write table cases as `it.each` rows rather than a run of `expect`s or a loop in one `it`; the first column names the case (a label, or the input or expected error itself when it reads as one), and each rejection case gets its own row so a failure names it.
- `pnpm test:e2e` needs a packaged app at `release/<package.json version>/` — bump the version without re-packaging and it fails with "Release directory not found". Port 19222 must be free; on Linux you need a display.
- **E2E is strictly serial.** `e2e/playwright.config.ts` pins `workers: 1` (with `retries: 1`, `trace: 'on-first-retry'`) and every spec launches its own packaged app in `beforeAll`, all bound to the same hard-coded CDP port — `launchApp()` force-kills whatever holds it. Never add `fullyParallel` or `test.describe.configure({ mode: 'parallel' })`; a second instance cannot get a port.
- **E2E selects on visible text read by key and on ARIA**, e.g. `getByPlaceholder(t('gameSearch.placeholder'))`, `getByText(t('filterBar.filters'))`, `` `button[title="${t('sidebarNav.settings')}"]` ``, `getByRole('dialog', { name: t('settings.title') })`, `.drag-region`, `[data-nav-group="game-list"]`. There is not one `data-testid` in `src` or `e2e/tests`. Rewording a message is safe; renaming its key, dropping the settings gear's `title`, or `Modal.tsx`'s `aria-labelledby` (a `useId` per dialog, so stacked dialogs keep their own names) breaks e2e, which runs on every PR (`e2e.yml` also calls `ci.yml`).
- `test/games.json` is a **dev-only hot-reload catalog override** watched by `games-repository.ts`, not a vitest fixture.
- `pnpm type-check` does not cover `e2e/` (own tsconfig, never invoked) and does not cover `electron.vite.config.ts`: `tsconfig.json` includes only `src`, and the referenced `tsconfig.node.json` lists `vite.config.ts` (which does not exist) and `vitest.config.ts` — and project references are not built by a bare `tsc --noEmit`. Verify before relying on either being checked.

## Do not

- Do not write user-visible text as a literal — not in JSX, main-process messages, notifications, errors or tray menus. Add the key to `uk.ts`, `en.ts`, `be.ts` and `pl.ts` in `packages/lbk-i18n/src/` and call `t('…')`, even for one word. Tests and e2e read it by key too.
- Do not add a `games` column without all five edits — `pnpm type-check` catches only two of them.
- Do not write a games-listing query without `VISIBLE_GAMES_SQL`.
- Do not put a read or a search on the DB worker — it handles writes only.
- Do not assume a migration ran on a fresh install; it runs on the second launch.
- Do not call `window.electronAPI.checkForUpdates()` — `check-for-updates` has no main handler. `ipcMain.on('windows: restore')` in `window-controls.ts` has a typo'd name no preload code invokes.
- Do not use `localStorage` in LBK's renderer, or `React.lazy` (used nowhere — the cold-start strategy is `isOpen`-gated modals, `useIdleEffect`, `ShaderWarmup`, and deferred image decode).
- Do not edit `localconfig.vdf` while Steam is running, and do not replace the atomic tmp+rename write.
- Do not skip `resignMacBundles()` on macOS installs.
- Do not move the Linux Chromium switches lower in `src/main/index.ts`.
- Do not rewrite or trim `src/shared/changelog.json` — it is append-only. Add the entry for version N **before** tag `vN` is cut: `src/main/changelog.ts` fetches the file as it existed at that tag, so a later commit is invisible forever. It currently holds 2.22.0, 2.23.0 and 2.24.0 (2.23.1 has no entry), so the practical history starts at 2.22.0. `changelog.ts` returns `undefined` on a failed fetch, so its `lru-cache` stores nothing and the next `update-available` (every 30 min) retries.
- Do not edit files not covered by tooling and assume CI caught it: Biome sees only `src/**` (minus `src/lib/database.types.ts`), `packages/**` plus `electron.vite.config.ts`, `vitest.config.ts`, `package.json` and `tsconfig*.json` (`e2e/` and `scripts/` are unformatted), and ESLint ignores every `*.js`/`*.cjs`/`*.mjs` (so `rollup.config.js` and `build.mjs` in `packages/` are unlinted).
