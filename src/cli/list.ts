import { readAlarms } from "../lib/state";
import { describeRecurrence, formatHHMM } from "../lib/time";
import { isLoaded } from "../lib/plist";

export function cmdList(): number {
  const file = readAlarms();
  if (file.alarms.length === 0) {
    console.log("no alarms scheduled.");
    console.log("create one: alrm00r schedule 4am");
    return 0;
  }
  for (const a of file.alarms) {
    const loaded = isLoaded(a.id);
    const status = a.enabled && loaded ? "live" : a.enabled ? "stale" : "disabled";
    console.log(
      `${a.id.padEnd(14)} ${formatHHMM(a.hour, a.minute).padEnd(6)} ${describeRecurrence(a.recurrence).padEnd(28)} [${status}]  type ${a.challenge.wordCount} words`
    );
  }
  return 0;
}
