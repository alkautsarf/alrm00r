import { requireAlarm } from "../lib/state";
import { describeRecurrence, formatHHMM } from "../lib/time";
import { isLoaded, readPlistFor } from "../lib/plist";
import { plistPath } from "../lib/paths";

export function cmdShow(id: string | undefined): number {
  const result = requireAlarm(id, "alrm00r show <id>");
  if ("code" in result) return result.code;
  const a = result;
  console.log(`id:          ${a.id}`);
  console.log(`time:        ${formatHHMM(a.hour, a.minute)}`);
  console.log(`recurrence:  ${describeRecurrence(a.recurrence)}`);
  console.log(`enabled:     ${a.enabled}`);
  console.log(`loaded:      ${isLoaded(a.id)}`);
  console.log(`challenge:   ${a.challenge.type} (${a.challenge.wordCount} words)`);
  if (a.sound) console.log(`sound:       ${a.sound}`);
  if (a.outputDevice) console.log(`device:      ${a.outputDevice}`);
  console.log(`created:     ${a.createdAt}`);
  console.log(`plist:       ${plistPath(a.id)}`);
  const xml = readPlistFor(a.id);
  if (xml) {
    console.log("");
    console.log(xml);
  }
  return 0;
}
