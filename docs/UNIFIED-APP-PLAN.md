# Plan: one installer, automatic PoE 1 / PoE 2 detection

Goal: the user installs once. The app notices which game is open (Path of Exile or
Path of Exile 2) and shows the right overlay: price check, campaign guide, play time,
death counter.

## Why not merge the two apps into one

Measured between SnosMe/awakened-poe-trade and Kvan7/Exiled-Exchange-2:
634 files differ, about 247k lines added and 82k removed. Trade parsing, item data,
stat matchers, shortcuts and the main process all diverged. A true single codebase
means maintaining our own fork of both, and every upstream update becomes a manual
port. That throws away the cheap sync we built (`poe-addon-core`, `sync-upstream.ps1`).

## Chosen approach: launcher + both apps in one installer

```
Installer (NSIS, one .exe)
 |- Launcher (small tray app, always running)
 |- PoE 1 app   (this fork, branch master)
 `- PoE 2 app   (this fork, branch poe2)
```

- The launcher watches for the game window. Title `Path of Exile` -> start the PoE 1 app.
  Title `Path of Exile 2` -> start the PoE 2 app. Game closed -> stop the overlay.
- Only one overlay runs at a time. Both register global hotkeys and attach to the game
  window, so running both would clash.
- Both apps stay as they are today, so upstream syncs keep working.
- Cost: the installer is about twice the size of a single app.

## Phases

### 0. Verify facts on the real machine (needs the games open)
- Exact window titles and process names of both games (the titles above are the
  assumption; the overlay library already attaches by title, so they should hold).
- What happens with both games open at once (launcher picks the focused one).
- Output: a short note in this file.

### 1. Separate the two apps' data
- The PoE 2 app uses `%APPDATA%\exiled-exchange-2`, the same folder as the original
  Exiled Exchange 2. Give it its own `userData` name, and optionally offer to import
  the existing config on first run.
- Give each app its own single-instance lock so the launcher can run one while the
  other is stopped without conflicts.

### 2. Launcher
- New small repository `poe-addon-launcher` (Electron tray app, MIT, same credits file).
- Detection loop every 1-2 s from the window list (no memory reading, no game input,
  so it stays inside the GGG terms we already follow).
- Starts and stops the child app, shows the current game in the tray menu,
  has a manual override ("force PoE 1" / "force PoE 2") and "start with Windows".
- Handles: game started before the launcher, game closed, game crashed, app crashed
  (restart once, then show a tray message).

### 3. Build pipeline
- Script `build-unified.ps1`: build both apps with electron-builder `--dir`
  (unpacked), build the launcher, then package all three into one NSIS installer
  (apps as `extraResources`). Same Windows flags as today
  (`CSC_IDENTITY_AUTO_DISCOVERY=false`, `signAndEditExecutable=false`), so the
  installer is unsigned and Windows SmartScreen will warn.
- Installer outputs to a folder we choose; nothing is published without approval.

### 4. Tests
- Unit: detection function (titles, both games, none).
- Manual matrix: PoE 1 only, PoE 2 only, switching between them, both open,
  launcher started late, closing the game, uninstall leaves user data intact.
- Check that price check, campaign guide, play time and death counter work in each.

### 5. Updates and sync
- Upstream sync is unchanged: run `sync-upstream.ps1` in each fork, then
  `build-unified.ps1`.
- Version of the bundle = launcher version plus the two app versions, shown in the tray.

### 6. Release (needs approval)
- GitHub release with the installer and updated `CREDITS.md`.

## Risks

- Window titles differ from the assumption (phase 0 catches it).
- Antivirus or SmartScreen flags the unsigned installer.
- Two Electron runtimes make disk use and updates heavier.
- Launcher polling must stay cheap.

## Decision needed

Confirm the launcher approach (above) versus the single merged app (not recommended,
see top). With a yes, work starts at phase 0 and 1.

---

Status: built. The launcher and the release pipeline are in
[faustobdls/super-poe-tools](https://github.com/faustobdls/super-poe-tools).
