import { randomUUID } from "node:crypto";
import { ChallengeSchema, type Alarm } from "../lib/types";
import { upsertAlarm } from "../lib/state";
import { bootstrap } from "../lib/plist";
import { describeRecurrence, formatHHMM, parseRecurrence, parseTime } from "../lib/time";
import { resolveSound } from "../lib/sounds";

interface Args {
  time?: string;
  recurrence?: string;
  label?: string;
  words?: number;
  sound?: string;
  device?: string;
}

function parseArgs(argv: string[]): Args {
  const out: Args = {};
  const positional: string[] = [];
  for (const arg of argv) {
    if (arg.startsWith("--label=")) out.label = arg.slice("--label=".length);
    else if (arg.startsWith("--words=")) out.words = parseInt(arg.slice("--words=".length), 10);
    else if (arg.startsWith("--sound=")) out.sound = arg.slice("--sound=".length);
    else if (arg.startsWith("--device=")) out.device = arg.slice("--device=".length);
    else if (!arg.startsWith("--")) positional.push(arg);
  }
  out.time = positional[0];
  out.recurrence = positional[1];
  return out;
}

function shortId(): string {
  return randomUUID().slice(0, 8);
}

export async function cmdSchedule(argv: string[]): Promise<number> {
  const args = parseArgs(argv);
  if (!args.time) {
    console.error("usage: alrm00r schedule <time> [recurrence] [--label=<id>] [--words=<n>] [--sound=<path>]");
    return 2;
  }

  let parsed;
  try {
    parsed = parseTime(args.time);
  } catch (e) {
    console.error((e as Error).message);
    return 2;
  }

  let recurrence;
  try {
    recurrence = parseRecurrence(args.recurrence, parsed);
  } catch (e) {
    console.error((e as Error).message);
    return 2;
  }

  const id = (args.label ?? "").trim() || shortId();
  if (!/^[a-z0-9-_]{1,32}$/i.test(id)) {
    console.error(`label must match [a-z0-9-_]{1,32}: "${id}"`);
    return 2;
  }

  if (args.sound) {
    const resolved = resolveSound(args.sound);
    if (!resolved) {
      console.error(`sound "${args.sound}" not found. try \`alrm00r sounds\` to list available.`);
      return 1;
    }
  }

  const challenge = ChallengeSchema.parse({
    type: "words",
    wordCount: args.words ?? 25,
  });

  const alarm: Alarm = {
    id,
    label: id,
    hour: parsed.hour,
    minute: parsed.minute,
    recurrence,
    enabled: true,
    challenge,
    sound: args.sound,
    outputDevice: args.device,
    createdAt: new Date().toISOString(),
  };

  upsertAlarm(alarm);
  const r = bootstrap(alarm);
  if (r.code !== 0) {
    console.error(`launchctl bootstrap failed (code ${r.code}): ${r.stderr.trim()}`);
    return 1;
  }

  console.log(`scheduled alarm "${id}" @ ${formatHHMM(alarm.hour, alarm.minute)}, ${describeRecurrence(recurrence)}`);
  console.log(`  challenge: type ${challenge.wordCount} words`);
  console.log(`  next: launchd will fire when the time hits.`);
  console.log(`  test now:  alrm00r test ${id}`);
  console.log(`  delete:    alrm00r delete ${id}`);
  return 0;
}
