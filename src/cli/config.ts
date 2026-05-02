import { readConfig, writeConfig } from "../lib/state";
import { ConfigSchema } from "../lib/types";
import { resolveSound } from "../lib/sounds";

export function cmdConfig(argv: string[]): number {
  let cfg = readConfig();
  let changed = false;
  for (const arg of argv) {
    if (arg.startsWith("--sound=")) {
      const value = arg.slice("--sound=".length);
      const resolved = resolveSound(value);
      if (!resolved) {
        console.error(`sound "${value}" not found. try \`alrm00r sounds\` to list available.`);
        return 1;
      }
      cfg = { ...cfg, sound: value };
      changed = true;
    } else if (arg.startsWith("--device=")) {
      cfg = { ...cfg, outputDevice: arg.slice("--device=".length) };
      changed = true;
    } else if (arg.startsWith("--words=")) {
      cfg = {
        ...cfg,
        defaultChallenge: { ...cfg.defaultChallenge, wordCount: parseInt(arg.slice("--words=".length), 10) },
      };
      changed = true;
    } else if (arg.startsWith("--volume=")) {
      cfg = { ...cfg, volumeLevel: parseInt(arg.slice("--volume=".length), 10) };
      changed = true;
    } else if (arg === "--no-force-volume") {
      cfg = { ...cfg, forceVolume: false };
      changed = true;
    } else if (arg === "--force-volume") {
      cfg = { ...cfg, forceVolume: true };
      changed = true;
    } else if (arg !== "config") {
      console.error(`unknown option: ${arg}`);
      return 2;
    }
  }
  if (changed) {
    cfg = ConfigSchema.parse(cfg);
    writeConfig(cfg);
    console.log("config updated.");
  }
  console.log(JSON.stringify(cfg, null, 2));
  return 0;
}
