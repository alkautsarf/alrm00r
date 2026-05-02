import { requireAlarm } from "../lib/state";
import { setSkip } from "../lib/flags";

export function cmdSkip(id: string | undefined): number {
  const result = requireAlarm(id, "alrm00r skip <id>");
  if ("code" in result) return result.code;
  setSkip(result.id);
  console.log(`will skip the next fire of "${result.id}".`);
  return 0;
}
