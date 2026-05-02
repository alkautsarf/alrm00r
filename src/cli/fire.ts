import { findAlarm, readConfig, appendLog } from "../lib/state";
import { isSilenced, consumeSkip, clearSilence, setSilence } from "../lib/flags";
import {
  setSystemVolume,
  setOutputDevice,
  startAudioLoop,
} from "../lib/audio";
import { spawnChallengePopup } from "../lib/spawn";
import { bootout } from "../lib/plist";
import { removeAlarm } from "../lib/state";
import { resolveSound } from "../lib/sounds";

interface RunFireOpts {
  isTest?: boolean;
}

export async function runFire(id: string, opts: RunFireOpts = {}): Promise<number> {
  const alarm = findAlarm(id);
  if (!alarm) {
    console.error(`alarm "${id}" not found`);
    return 1;
  }

  if (!opts.isTest && !alarm.enabled) {
    console.log(`alarm "${id}" disabled, skipping fire.`);
    return 0;
  }

  if (!opts.isTest && consumeSkip(id)) {
    appendLog({ alarmId: id, event: "skip", ts: new Date().toISOString() });
    console.log(`skip flag consumed for "${id}", not firing.`);
    return 0;
  }

  const config = readConfig();
  const requestedSound = alarm.sound ?? config.sound;
  const sound = resolveSound(requestedSound);
  if (!sound) {
    console.error(`sound not found: "${requestedSound}". try \`alrm00r sounds\` to list available sounds.`);
    appendLog({ alarmId: id, event: "fire", ts: new Date().toISOString(), note: `sound missing: ${requestedSound}` });
    return 1;
  }

  const device = alarm.outputDevice ?? config.outputDevice;
  setOutputDevice(device);
  if (config.forceVolume) setSystemVolume(config.volumeLevel);

  clearSilence(id);
  const startTs = Date.now();
  appendLog({
    alarmId: id,
    event: opts.isTest ? "test" : "fire",
    ts: new Date(startTs).toISOString(),
  });

  // Start audio first (afplay launches in <50ms) so the user gets sound
  // immediately. The popup spawn does several sync osascript calls that
  // can take 200-500ms; queue it after.
  const loop = startAudioLoop(sound, () => isSilenced(id));
  spawnChallengePopup(id);

  const silenceTick = setInterval(() => {
    if (isSilenced(id)) loop.stop();
  }, 250);

  let volumeTick: ReturnType<typeof setInterval> | null = null;
  if (config.forceVolume) {
    volumeTick = setInterval(() => {
      if (isSilenced(id)) return;
      setSystemVolume(config.volumeLevel);
      setOutputDevice(device);
    }, 2000);
  }

  await loop.done;
  clearInterval(silenceTick);
  if (volumeTick) clearInterval(volumeTick);

  const dur = Date.now() - startTs;
  appendLog({ alarmId: id, event: "dismiss", ts: new Date().toISOString(), durationMs: dur });
  clearSilence(id);

  if (!opts.isTest && alarm.recurrence.kind === "once") {
    bootout(id);
    removeAlarm(id);
  }

  console.log(`alarm "${id}" silenced after ${(dur / 1000).toFixed(1)}s.`);
  return 0;
}

export async function cmdFire(argv: string[]): Promise<number> {
  const id = argv[0];
  if (!id) {
    console.error("usage: alrm00r fire <id>");
    return 2;
  }
  try {
    return await runFire(id, { isTest: false });
  } catch (e) {
    appendLog({ alarmId: id, event: "fire", ts: new Date().toISOString(), note: `error: ${(e as Error).message}` });
    console.error(`fire failed: ${(e as Error).message}`);
    setSilence(id);
    return 1;
  }
}
