import { readLogs } from "../lib/state";

export function cmdLogs(id: string | undefined, limit = 30): number {
  const events = readLogs({ alarmId: id, limit });
  if (events.length === 0) {
    console.log(id ? `no logs for "${id}".` : "no logs yet.");
    return 0;
  }
  for (const e of events) {
    const dur = e.durationMs ? `  (${(e.durationMs / 1000).toFixed(1)}s)` : "";
    const note = e.note ? `  ${e.note}` : "";
    console.log(`${e.ts}  ${e.alarmId.padEnd(14)} ${e.event.padEnd(8)}${dur}${note}`);
  }
  return 0;
}
