import { removeAlarm, requireAlarm } from "../lib/state";
import { bootout, deletePlistFile } from "../lib/plist";
import { clearSilence, clearSkip } from "../lib/flags";

export function cmdDelete(id: string | undefined): number {
  const result = requireAlarm(id, "alrm00r delete <id>");
  if ("code" in result) return result.code;
  bootout(result.id);
  deletePlistFile(result.id);
  clearSilence(result.id);
  clearSkip(result.id);
  removeAlarm(result.id);
  console.log(`deleted "${result.id}".`);
  return 0;
}
