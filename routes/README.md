# routes

Campaign route data for the campaign guide widget (`renderer/src/web/campaign`, `main/src/campaign`).

```
routes/
  upstream/            original English route (exile-leveling, MIT), see upstream/LICENSE
  scripts/
    sync-upstream.mjs  downloads the original into upstream/ and regenerates the bundled snapshot
```

## Where the app reads the route from

The app never talks to exile-leveling. It reads from **this repository**, in one of two modes:

| Mode | When | What it reads |
|------|------|---------------|
| `local` | default when running from source | the `routes/upstream` folder on disk (read fresh on every request) |
| `remote` | default in a packaged app | `routes/upstream` of our fork on GitHub (raw URL), cached on disk for 24h |

If the remote is unreachable or the data does not validate, the app falls back to the stale cache and then to the
snapshot bundled in `main/src/campaign/snapshot.ts`.

### Flags (environment variables)

| Variable | Meaning |
|----------|---------|
| `APT_CAMPAIGN_SOURCE` | `local` or `remote`. Overrides the default above. |
| `APT_CAMPAIGN_URL` | Base URL of the remote `routes/upstream` folder, without trailing slash. |
| `APT_CAMPAIGN_DIR` | Folder to read in `local` mode instead of `routes/upstream`. |

The default remote URL is set in `main/src/campaign/CampaignData.ts` (`DEFAULT_REMOTE_BASE_URL`).
It must be pointed at our fork once it exists.

## Updating the English route

```shell
node routes/scripts/sync-upstream.mjs
```

Commit the result. The app picks it up from the remote on its next refresh.

## Helper translation (`i18n/`)

`i18n/<lang>.json` translates the helper's INSTRUCTIONS (the connecting phrases, the hints and the widget's own labels). Names of zones, bosses, quests and items are deliberately left alone: they have to match what the game client shows.

- `terms`: English text piece (as it appears between `{fragments}` in the route, trimmed) -> translation.
- `ui`: the widget's labels.
- Anything missing falls back to English, so a partial translation is safe.
- The app downloads it from this folder (same remote/local flag as the route) through `/campaign/i18n?lang=<lang>`.
- After a route sync, `node routes/scripts/check-i18n.mjs pt-BR` lists the pieces that are not translated yet.
