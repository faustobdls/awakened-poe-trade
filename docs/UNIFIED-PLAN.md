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
2. **Game adapter** (`addon/game-adapter.ts`): what differs per game: login-server pattern,
   area-ID convention, route data source. PoE 1 and PoE 2 each fill one in.
3. **Hooks**: a handful of small edits in upstream files (listed in `docs/HOOKS.md`, to write).
   They are the only places that can conflict on a merge.
4. **Sync**: per fork, `git fetch upstream && git rebase`/merge, then typecheck + lint.
   A conflict means one hook needs a manual fix.

Sharing the core between the two forks: start by copying (the core is small and the
forks diverge slowly). Move it to a shared repo used as a git submodule only once the
second fork works, so we do not design the split before knowing what really differs.

## Phases

- [x] 0. Login regex accepts PoE 2.
- [x] Credits (CREDITS.md).
- [ ] 1. Game adapter seam in the PoE 1 fork (this repo).
- [ ] 2. Fork Exiled Exchange 2, apply the hooks, ship settings + playtime + deaths + pt-BR.
- [ ] 3. PoE 2 guide: skeleton from real logs (zone order per act, by area ID), then
      names and steps from a source with a compatible license (to be found).
- [ ] 4. Extract the core into a shared repo (submodule) and automate upstream sync.

## Open decisions

- Source of PoE 2 route steps and zone names (no exile-leveling equivalent exists).
- Whether to publish the EE2 fork and the shared repo (public actions; needs the owner's OK).
- EE2 ships its own pt-BR translation; our keys must live in their own namespace.
