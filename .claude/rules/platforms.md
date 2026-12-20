---
paths:
  - "src/main/index.ts"
  - "src/main/installer/**"
  - "src/main/game-detector/**"
  - "src/main/{game-launcher,liquid-glass}.ts"
  - "src/main/utils/{platform,host-exec,open-external,registry,os-version,wine}.ts"
  - "src/main/utils/*-launcher.ts"
  - "src/main/steam-process/**"
  - "src/main/wine/**"
---

# Platform branches

Use the helpers in `src/main/utils/platform.ts` (`isWindows` / `isLinux` / `isMacOS` / `getPlatform` / `isPortable` / `forCurrentOS`), not bare `process.platform`. `getPlatform()` can return `'unknown'`, which is why `forCurrentOS` uses an `in` check rather than truthiness.

- **Windows**: read the registry through `registry-js` (`enumerateKeysSafe`, plus `getRegistryString()` in `src/main/utils/registry.ts` for one value), never by spawning `reg.exe`: `reg query` stdout comes through the OEM code page, which has no «І», so Cyrillic install paths would not survive it. The native module is built on install (`allowBuilds` in `pnpm-workspace.yaml`) and is a no-op off Windows. Build `dist:win` only on Windows: off Windows the install leaves a host-OS stub `registry.node`, `npmRebuild: false` packs it as is, and the app crashes on start.
- **Linux/Steam Deck**: `src/main/index.ts` appends Chromium switches (`no-sandbox`, `disable-gpu-sandbox`, `enable-gamepad-extensions`, `VaapiVideoDecoder`, `ignore-gpu-blocklist`) and deletes `GTK_IM_MODULE` / `QT_IM_MODULE` in a top-level `if (isLinux())` block that sits **above the bulk of the imports** and long before `app.whenReady()` — moving it later silently breaks Gaming Mode. `runProton({ protonPath, filePath, args })` prefers the bundled `resources/umu/umu-run`; the installer window renders in Game Mode only with gamescope plus `STEAM_MULTIPLE_XWAYLANDS=1` and `PROTON_VERB=waitforexitandrun`. Extraction prefers a system 7z. Started from a Steam shortcut or in Game Mode, LBK inherits the overlay's `LD_PRELOAD`: every child it starts goes through `getCleanEnv()` (`src/main/utils/host-exec.ts`; used by `spawnOnHost`/`execFileOnHost`, 7z, native installers and the Decky installer) — except `runProton()`, which passes the environment through on purpose because umu clears `LD_PRELOAD` itself under gamescope.
- **The Proton prefix is a throwaway**: `~/lbk-proton-prefixes/<sanitized translit installer basename>`, `rmSync`'d ~1 s after the installer exits. A `steamapps/compatdata/<appId>` prefix is reused and kept only when an appmanifest resolves from the *Proton build's* own folder (`findSteamAppId(dirname(protonPath))`) and that compatdata dir already exists — so assume nothing written into the prefix survives.
- **Flatpak sandbox**: on Linux the app may run inside one, so anything launching an external process (Steam, Heroic, Lutris, host `flatpak`) must route through `flatpak-spawn --host`. The helpers live in `src/main/utils/host-exec.ts`: `isFlatpak()`, `execFileOnHost()` (buffered output, timeout) and `spawnOnHost()` (detached and unref'd; `flatpak-spawn` drops the sandbox env, so its `env` is passed as `--env=K=V`), plus `system32()` for Windows tool paths. A bare `spawn('steam', …)` silently fails for every Flatpak/Steam Deck user.
- **macOS**: builds are **per-arch dmg + zip for x64 and arm64 — not a universal binary**. Liquid Glass is gated on Darwin ≥ 25 (macOS 26). Installs must run `resignMacBundles()` (`src/main/installer/mac-codesign.ts`): replacing `Contents/MacOS/*` or `Info.plist` makes the kernel SIGKILL the game, so the bundle is `xattr -cr`'d and ad-hoc signed with `--preserve-metadata=entitlements,flags` and deliberately **not** `--deep`. A signing failure sets `hasInstallError: true` rather than failing the install.
- **Open http(s) links through `openExternalUrl()`** (`src/main/utils/open-external.ts`), never `shell.openExternal` directly: on Linux it resolves the browser itself (xdg-settings → Flatpak → native binary, cached) because SteamOS's xdg-open hands the URL to the Discover store. It also rejects `file:`/`javascript:`/`data:`/`vbscript:` and returns `{ success, error }` rather than throwing. Bare `shell.openExternal` is reserved for launcher protocol URLs (`epic://`, `uplay://`, `steam://`).
