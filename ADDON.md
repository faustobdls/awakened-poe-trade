# Addon (fork of Exiled Exchange 2)

This branch (`poe2`) adds, on top of Exiled Exchange 2 (MIT, Kvan7 and contributors):

- **Campaign guide** widget (PoE 2 acts 1-4 and Interlude): current zone, next zone, zone list of the act with visited ticks. Zone names, levels and links come from game data (`tools/build-poe2-areas.mjs` -> `renderer/src/web/campaign/poe2-areas.json`); the game log only gives the area id. There is no step-by-step text yet (no source with a compatible license).
- **Play time** widget (`/played`, `/age` answers from the game log)
- **Death counter** widget
- A settings tab **Counters** (on/off, size, language: English / pt-BR); zone tracking itself reuses Exiled Exchange 2's own `useClientLog`

Everything is kept in separate folders (`renderer/src/web/addon`, `playtime`, `deaths`,
`settings/addon.vue`) and hooked in through a few small edits:

| File | Hook |
|------|------|
| `renderer/src/web/Config.ts` | `addon` config key, creation of missing widgets, `ensureAddonConfig` |
| `renderer/src/web/overlay/widget-registry.ts` | registers the three widgets |
| `renderer/src/web/overlay/OverlayWindow.vue` | feeds each log line to the trackers, each isolated by try/catch |
| `renderer/src/web/settings/SettingsWindow.vue` | adds the Counters tab |
| `main/src/host-files/GameLogWatcher.ts` | picks the newest log when several installs exist |
| `renderer/specs/vitest.setup.ts` | `addon` in the config mock |
| `main/electron-builder.yml` | own app id/name, updater points at this fork |

**Log:** the widgets read `Client.txt`. Exiled Exchange 2 only does that when "Read client log" is on,
so the host reads it whenever one of our widgets is enabled (`addonNeedsClientLog`). With several
installs (Steam + standalone) the newest `Client.txt` is used (`main/src/host-files/addon-utils.ts`).
See `CREDITS.md` and the plan in the PoE 1 branch (`docs/UNIFIED-PLAN.md`).
Upstream contribution policy (`AI_POLICY.md`) asks for no agent-written code; this
work stays in this fork and is not meant for upstream pull requests.

Update from upstream: `git fetch ee2 && git merge ee2/master`.

## Super PoE Tools

The installer that bundles both overlays (PoE 1 and PoE 2) and picks the right one
automatically lives in [faustobdls/super-poe-tools](https://github.com/faustobdls/super-poe-tools).
