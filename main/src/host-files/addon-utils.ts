import { promises as fs } from "fs";

/**
 * Picks the log to watch when several candidates exist (e.g. standalone + Steam
 * installs, one of them old): the most recently modified one. Exiled Exchange 2's own
 * guess gives up when it finds more than one, which silently disables the log.
 */
export async function guessNewestFile(
  entries: Iterable<string>,
): Promise<string | undefined> {
  let best: { path: string; mtime: number } | null = null;
  for (const path of entries) {
    try {
      await fs.access(path, fs.constants.R_OK);
      const { mtimeMs } = await fs.stat(path);
      if (!best || mtimeMs > best.mtime) best = { path, mtime: mtimeMs };
    } catch {
      // not there or not readable: skip
    }
  }
  return best?.path;
}
