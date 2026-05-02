import { createCliRenderer } from "@opentui/core";
import { createRoot } from "@opentui/react";
import { findAlarm, readConfig } from "../lib/state";
import { ChallengeApp } from "../challenge/app";
import { setOutputDevice, setSystemVolume } from "../lib/audio";

function trapSignals() {
  const handler = () => {
    // ignore; only completion can dismiss the alarm
  };
  process.on("SIGINT", handler);
  process.on("SIGTERM", handler);
  process.on("SIGQUIT", handler);
  process.on("SIGHUP", handler);
}

export async function cmdChallenge(argv: string[]): Promise<number> {
  const id = argv[0];
  if (!id) {
    console.error("usage: alrm00r challenge <id>");
    return 2;
  }
  const alarm = findAlarm(id);
  if (!alarm) {
    console.error(`no alarm with id "${id}"`);
    return 1;
  }

  trapSignals();

  const config = readConfig();
  const device = alarm.outputDevice ?? config.outputDevice;
  setOutputDevice(device);
  setSystemVolume(config.volumeLevel);

  const renderer = await createCliRenderer({ exitOnCtrlC: false });
  await new Promise<void>((resolve) => {
    createRoot(renderer).render(
      <ChallengeApp
        alarm={alarm}
        onComplete={() => resolve()}
      />
    );
  });
  return 0;
}
