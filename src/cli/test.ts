import { readAlarms, requireAlarm } from "../lib/state";
import { runFire } from "./fire";

export async function cmdTest(argv: string[]): Promise<number> {
  const dryRun = argv.includes("--dry-run");
  const positional = argv.filter((a) => !a.startsWith("--"));
  let alarmId = positional[0];

  if (!alarmId) {
    const file = readAlarms();
    if (file.alarms.length === 0) {
      console.error("no alarms to test. create one first: alrm00r schedule 4am");
      return 1;
    }
    alarmId = file.alarms[0].id;
    console.log(`(no id given, testing first alarm: "${alarmId}")`);
  }

  const result = requireAlarm(alarmId, "alrm00r test [<id>] [--dry-run]");
  if ("code" in result) return result.code;
  const a = result;

  if (dryRun) {
    console.log(`would fire alarm "${a.id}":`);
    console.log(`  challenge: ${a.challenge.type} ${a.challenge.wordCount} words`);
    console.log(`  sound: ${a.sound ?? "(default)"}`);
    console.log(`  device: ${a.outputDevice ?? "(default)"}`);
    return 0;
  }

  return await runFire(a.id, { isTest: true });
}
