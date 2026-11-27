# Credits and acknowledgments

This project is a gameplay-support overlay for Path of Exile and Path of Exile 2.
It stands on the work of other people. Thank you.

It does **not** read game memory, does **not** automate inputs, and only reads the
game's own `Client.txt` log, like the projects below.

## Code this project is built on (MIT)

| Project | Author | Use here |
|---------|--------|----------|
| [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade) | Alexander Drozdov (SnosMe) | Base application: Electron main process, Vue renderer, widget system, overlay, settings, `Client.txt` watcher. This repository is a fork of it. |
| [exile-leveling](https://github.com/HeartofPhos/exile-leveling) | HeartofPhos | Source of the Path of Exile 1 campaign route (`routes/upstream`, copied unchanged with its MIT license). Pinned commit in `routes/upstream/SOURCE.txt`. |
| [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2) | Kvan7 and contributors | Base for the Path of Exile 2 side (a fork of Awakened PoE Trade for PoE 2). Its layout and approach guide the PoE 2 port. |
| [RePoE (PoE 2 fork)](https://github.com/repoe-fork) | RePoE-fork contributors | `world_areas.json` (PoE 2 area ids, names, levels, links) used to build the PoE 2 campaign data. Repository license not stated; only factual game data is kept. |

## Projects studied as reference (MIT, no code copied unless stated)

| Project | Author | Why we looked at it |
|---------|--------|---------------------|
| [poe-leveling-overlay](https://github.com/Tysktillan/poe-leveling-overlay) | Tysktillan | Ideas for a PoE 2 leveling overlay driven by `Client.txt`. |

Other community tools consulted only for ideas (no code or data taken): Lailloken UI,
ExileXP, and the public leveling guides from Maxroll, Mobalytics and Grindout.
Their guide text is copyrighted, so it is never copied into this project.

## Data and game content

- Path of Exile and Path of Exile 2 are trademarks of Grinding Gear Games.
  This project is not affiliated with or endorsed by Grinding Gear Games.
- Zone, boss, quest and item names belong to Grinding Gear Games.
- The upstream project also thanks: libuiohook, RePoE, poeprices.info and poe.ninja
  (see the original README).

## Our own additions

Everything under these paths was written for this project, always kept apart from
upstream code so upstream updates stay easy to merge:

- `renderer/src/web/addon`, `campaign`, `playtime`, `deaths`, `settings/addon.vue`
- `main/src/campaign`
- `routes/i18n`, `routes/scripts`
- `renderer/public/data/pt-BR` (Brazilian Portuguese interface)

## Licenses

Each upstream keeps its own MIT license: see `LICENSE` (Awakened PoE Trade) and
`routes/upstream/LICENSE` (exile-leveling). Keep those notices when redistributing.
