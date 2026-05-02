import { spawn, spawnSync } from "node:child_process";

export function setSystemVolume(level: number): void {
  const safe = Math.max(0, Math.min(100, Math.round(level)));
  spawnSync("osascript", [
    "-e",
    `set volume output volume ${safe} without output muted`,
  ], { stdio: "ignore" });
}

export function setOutputDevice(device: string): boolean {
  const swap = Bun.which("SwitchAudioSource");
  if (!swap) return false;
  return spawnSync(swap, ["-s", device], { stdio: "ignore" }).status === 0;
}

export interface AudioLoopHandle {
  stop(): void;
  done: Promise<void>;
}

export function startAudioLoop(soundPath: string, shouldStop: () => boolean): AudioLoopHandle {
  let stopped = false;
  let current: ReturnType<typeof spawn> | null = null;

  const done = (async () => {
    while (!stopped && !shouldStop()) {
      current = spawn("afplay", [soundPath], { stdio: "ignore" });
      await new Promise<void>((res) => {
        current?.on("exit", () => res());
        current?.on("error", () => res());
      });
      current = null;
    }
  })();

  return {
    stop() {
      stopped = true;
      try { current?.kill("SIGTERM"); } catch {}
    },
    done,
  };
}
