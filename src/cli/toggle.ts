import { requireAlarm, upsertAlarm } from "../lib/state";
import { bootout, bootstrap } from "../lib/plist";

export function cmdDisable(id: string | undefined): number {
  const result = requireAlarm(id, "alrm00r disable <id>");
  if ("code" in result) return result.code;
  bootout(result.id);
  upsertAlarm({ ...result, enabled: false });
  console.log(`disabled "${result.id}".`);
  return 0;
}

export function cmdEnable(id: string | undefined): number {
  const result = requireAlarm(id, "alrm00r enable <id>");
  if ("code" in result) return result.code;
  const enabled = { ...result, enabled: true };
  upsertAlarm(enabled);
  const r = bootstrap(enabled);
  if (r.code !== 0) {
    console.error(`launchctl bootstrap failed (code ${r.code}): ${r.stderr.trim()}`);
    return 1;
  }
  console.log(`enabled "${result.id}".`);
  return 0;
}
