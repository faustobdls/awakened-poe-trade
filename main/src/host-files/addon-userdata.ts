import { app } from "electron";
import fs from "node:fs";
import path from "node:path";

// Own data folder for the unified addon, so it never shares settings (or the single-instance
// lock) with the original Exiled Exchange 2 or with the PoE 1 app. Imported first in main.ts.
// On the first run the existing config is copied over, so nothing has to be set up again.

const DATA_DIR_NAME = "poe-addon-poe2";

const original = app.getPath("userData");
const own = path.join(app.getPath("appData"), DATA_DIR_NAME);

try {
  const target = path.join(own, "apt-data", "config.json");
  const source = path.join(original, "apt-data", "config.json");
  if (!fs.existsSync(target) && fs.existsSync(source)) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
  }
} catch {
  // copying is a convenience; the app starts with default settings if it fails
}

app.setPath("userData", own);
