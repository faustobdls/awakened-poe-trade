import fs from 'fs/promises'

// Addon module. Upstream guessFileLocation() gives up when it finds several
// candidates (e.g. standalone + Steam install). For Client.txt we can do
// better: the one written to most recently is the game that is being played.
export async function guessMostRecentFile (entries: Iterable<string>): Promise<string | null> {
  let best: { path: string, mtimeMs: number } | null = null
  for (const path of entries) {
    try {
      await fs.access(path, fs.constants.R_OK)
      const { mtimeMs } = await fs.stat(path)
      if (best == null || mtimeMs > best.mtimeMs) {
        best = { path, mtimeMs }
      }
    } catch {}
  }
  return best?.path ?? null
}
