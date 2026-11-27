# Unified plan: PoE 1 + PoE 2

Goal: one set of helpers (campaign guide, playtime, death counter, settings, i18n)
that works for Path of Exile 1 and 2, and is cheap to keep in sync with upstream.

Upstreams (all MIT, see CREDITS.md):
- PoE 1: SnosMe/awakened-poe-trade
- PoE 2: Kvan7/Exiled-Exchange-2 (itself a fork of the one above)

## Verified facts (from real PoE 2 `Client.txt`)

- Death, level-up and `/played` lines have the same format as PoE 1.
- Login server is `login.pathofexile2.com` (PoE 1: `login.pathofexile.com`). Handled.
- There are NO `You have entered X.` lines in PoE 2. Only
  `Generating level N area "G1_1" ...`, so zone names must come from our own data by area ID.
- Area IDs: `G1_*`..`G4_*` (acts), `C_G*_*` (second pass), `*_town`/`P*_Town`, `Hideout*`, `Map*`.

## Architecture

1. **Core** (`renderer/src/web/addon`, `deaths`, `playtime`, `campaign`, `settings/addon.vue`,
   `main/src/campaign`, `routes/*`): game-agnostic. Only talks to a small "game adapter".
2. **Per-game parts** stay in each fork: widgets, texts, campaign data (PoE 1 route from exile-leveling,
   PoE 2 areas from game data). The login-server patterns for both games are in the core.
3. **Hooks**: a handful of small edits in upstream files, listed in `poe-addon-core/docs/SYNC.md`.
   They are the only places that can conflict on a merge.
4. **Sync**: `poe-addon-core/tools/sync-upstream.ps1` fetches, merges, updates the submodule and
   runs typecheck + lint. A conflict means one hook needs a manual fix.

Sharing the core between the two forks: once both forks worked, the real overlap was
measured (parsers identical, state differing only by debug calls) and moved to the shared
`poe-addon-core` submodule.

## Phases

- [x] 0. Login regex accepts PoE 2.
- [x] Credits (CREDITS.md).
- [x] 1. Shared core extracted to `poe-addon-core` (git submodule at `renderer/src/web/addon-core`). Login server patterns for both games live in the core; per-game differences stay in each fork.
- [x] 2. PoE 2 on Exiled Exchange 2 (branch `poe2`, base `poe2-base`): campaign guide, play time, death counter, settings, pt-BR.
- [~] 3. PoE 2 guide: zones, levels, waypoints and bosses from game data (RePoE-fork). Still missing: written steps (source with a compatible license).
- [~] 4. Upstream sync script and hook list: `poe-addon-core/tools/sync-upstream.ps1`, `docs/SYNC.md`. Pending: publish the core repo and run the first real sync.

## Open decisions

- Source of PoE 2 route steps and zone names (no exile-leveling equivalent exists).
- Whether to publish the EE2 fork and the shared repo (public actions; needs the owner's OK).
- EE2 ships its own pt-BR translation; our keys must live in their own namespace.
