# Addon (fork of Exiled Exchange 2)

This branch (`poe2`) adds, on top of Exiled Exchange 2 (MIT, Kvan7 and contributors):

- **Play time** widget (`/played`, `/age` answers from the game log)
- **Death counter** widget
- A settings tab **Counters** (on/off, size, language: English / pt-BR)

Everything is kept in separate folders (`renderer/src/web/addon`, `playtime`, `deaths`,
`settings/addon.vue`) and hooked in through a few small edits:

| File | Hook |
|------|------|
| `renderer/src/web/Config.ts` | `addon` config key, creation of missing widgets, `ensureAddonConfig` |
| `renderer/src/web/overlay/widget-registry.ts` | registers the two widgets |
| `renderer/src/web/overlay/OverlayWindow.vue` | feeds each log line to the two trackers |
| `renderer/src/web/settings/SettingsWindow.vue` | adds the Counters tab |
| `renderer/specs/vitest.setup.ts` | `addon` in the config mock |
| `main/electron-builder.yml` | own app id/name, updater points at this fork |

**Requires** "Read client log" in the General tab (Exiled Exchange 2 only reads
`Client.txt` when that is on).

See `CREDITS.md` and the plan in the PoE 1 branch (`docs/UNIFIED-PLAN.md`).
Upstream contribution policy (`AI_POLICY.md`) asks for no agent-written code; this
work stays in this fork and is not meant for upstream pull requests.

Update from upstream: `git fetch ee2 && git merge ee2/master`.
