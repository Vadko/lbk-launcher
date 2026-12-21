---
paths:
  - "electron-builder.config.cjs"
  - "electron.vite.config.ts"
  - "package.json"
  - "pnpm-workspace.yaml"
  - "scripts/**"
  - ".github/workflows/**"
  - ".env.example"
  - "resources/installer.nsh"
  - "resources/extensions/*.c"
  - "src/main/{auto-updater,portable-updater,changelog}.ts"
  - "e2e/helpers/launch.ts"
  - "src/shared/changelog.json"
---

# Build, release, secrets

- `resources/extensions/spellfix.{dylib,so,dll}` is compiled by `scripts/build-spellfix.js` from `resources/extensions/spellfix.c`, is gitignored (`resources/extensions/*` with a `!*.c` negation), and is a hard `extraResources` requirement — `pnpm dist:*` without a prior prebuild has nothing to copy. `pnpm build` only triggers it because `pnpm-workspace.yaml` sets `enablePrePostScripts: true`. Windows needs MSVC (`cl.exe` located via vswhere). `isUpToDate()` compares mtimes only (on macOS it also rebuilds a dylib that `lipo -archs` shows is not universal, since one `spellfix.dylib` goes into both the x64 and the arm64 build), so a stale binary survives a better-sqlite3 upgrade — delete it by hand after upgrading.
- At runtime a missing spellfix degrades gracefully: search just loses typo tolerance.
- `VITE_*` values are inlined by Vite **into the main process too** (`src/main/db/supabase-credentials.ts`, `src/main/game-detector/kurin.ts`, `src/main/index.ts`, `src/main/turnstile/page-url.ts`). Rotating the Supabase anon key silently breaks every already-shipped binary until a rebuild and release. `.env.example` lists the keys; `.env` is gitignored.
- Every platform `files` in `electron-builder.config.cjs` is the full `appFiles()` list (`out/**/*` plus exclusions: source maps, which Sentry gets during `pnpm build`, so keep `sourcemap: true`; TypeScript sources; native headers; better-sqlite3's `.node` files of other platforms and arches through `${arch}`). A platform `files` replaces the root list as the app matcher, and a list of exclusions alone makes electron-builder add `**/*` and pack the whole repo (`.env`, `src/`, earlier `release/` builds) into `app.asar`.
- `sevenZipResources()` packs only the 7-Zip binary `archive.ts` runs, per `${arch}`; a new arch target joins its list. `compression: 'store'` stays at the root, but `mac` sets `normal` and `dmg` `ULFO`, or both ship uncompressed. Changing the compression of an artifact makes the next update a nearly full download for everyone.
- `verifyUpdateCodeSignature: false` in `electron-builder.config.cjs` is deliberate (Azure Trusted Signing's root ships via a Windows Update many users lack). Do not "fix" it. Windows signing only activates when `AZURE_TENANT_ID` is set, so local `dist:win` is unsigned by design.
- Two update paths: electron-updater (when the first check of a run finds nothing newer, `removeInstalledUpdate()` deletes `pending/`, the download already installed; the copy one level up, `installer.exe` on Windows and `update.zip` on macOS, is the base of the next differential download and stays, on Windows until the uninstaller's `customUnInstall`), and a portable-only `latest.yml` poller (`src/main/portable-updater.ts`) that emits the same `update-available` event with an extra `downloadUrl`.
- `LBK_E2E=1` or `--e2e` sets `remote-debugging-port=19222` and disables Sentry and all tracking. The port is a bare literal in three places — `src/main/index.ts`, `e2e/helpers/launch.ts`, `e2e/tests/clear-cache.spec.ts` — change all of them.
- Release is tag-driven (`push: tags: v*.*.*`): draft release → per-OS build with `--publish never` → E2E on the packaged app → `gh release upload --clobber` from `release/<package.json version>`, so a version/tag mismatch uploads nothing. Linux targets are AppImage + rpm; the AUR job downloads `LBK-Launcher-linux.AppImage` by name.
