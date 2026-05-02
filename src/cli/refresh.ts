import { readAlarms } from "../lib/state";
import { bootstrap } from "../lib/plist";

// Re-write every alarm's plist so its ProgramArguments path matches the
// CURRENT alrm00r binary location. Run this after `brew upgrade alrm00r` to
// migrate plists that were baked against a now-deleted Cellar path.
//
// As of v0.1.3 the plist generator uses Bun.which() (the brew symlink) rather
// than process.execPath (the version-specific Cellar path), so plists written
// by v0.1.3+ survive future brew upgrades automatically. `refresh` is for
// migrating older plists once.
//
// Idempotent: re-running has no effect on already-correct plists.
export async function cmdRefresh(): Promise<number> {
  const alarms = readAlarms().alarms;
  if (alarms.length === 0) {
    console.log("no alarms to refresh.");
    return 0;
  }
  let ok = 0;
  let failed = 0;
  for (const alarm of alarms) {
    if (!alarm.enabled) {
      console.log(`skipped: ${alarm.id} (disabled)`);
      continue;
    }
    const r = bootstrap(alarm);
    if (r.code === 0) {
      console.log(`refreshed: ${alarm.id}`);
      ok++;
    } else {
      console.error(`failed:    ${alarm.id} (${r.stderr.trim() || `code ${r.code}`})`);
      failed++;
    }
  }
  console.log(`\ndone. refreshed=${ok} failed=${failed}`);
  return failed > 0 ? 1 : 0;
}
