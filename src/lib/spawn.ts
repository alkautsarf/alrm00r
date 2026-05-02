import { spawn, spawnSync } from "node:child_process";
import { programArguments } from "./binary";

const TMUX_BIN = Bun.which("tmux") ?? "tmux";

function quoteForShell(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

function findAttachedTmuxSession(): string | null {
  const r = spawnSync(TMUX_BIN, [
    "list-sessions",
    "-F",
    "#{session_name} #{?session_attached,attached,detached}",
  ], { encoding: "utf8" });
  if (r.status !== 0) return null;
  const lines = (r.stdout ?? "").trim().split("\n").filter(Boolean);
  if (lines.length === 0) return null;
  const attached = lines.find((l) => l.endsWith("attached"));
  return (attached ?? lines[0])!.split(" ")[0] ?? null;
}

function focusHostingTerminal(): void {
  if (process.platform !== "darwin") return;
  const detect = spawnSync("osascript", ["-e", `
tell application "System Events"
  set termApps to {"Ghostty", "iTerm2", "iTerm", "Terminal", "WezTerm", "kitty", "Alacritty", "Warp", "Hyper", "tabby"}
  repeat with appName in termApps
    if exists (application process appName) then
      return appName as string
    end if
  end repeat
  return ""
end tell`.trim()], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const detected = (detect.stdout ?? "").trim();
  if (!detected) return;
  spawnSync("open", ["-a", detected], { stdio: "ignore" });
  spawnSync("osascript", ["-e",
    `tell application "System Events" to set frontmost of process "${detected}" to true`,
  ], { stdio: "ignore" });
}

export interface SpawnResult {
  mode: "tmux-popup";
  code: number;
  stderr?: string;
}

export class TmuxUnavailableError extends Error {
  constructor(msg: string) {
    super(msg);
    this.name = "TmuxUnavailableError";
  }
}

export function spawnChallengePopup(alarmId: string): SpawnResult {
  const probe = spawnSync(TMUX_BIN, ["list-sessions"], { encoding: "utf8" });
  if (probe.status !== 0) {
    throw new TmuxUnavailableError(
      `no tmux server reachable (${TMUX_BIN} list-sessions failed). ` +
      `start tmux first, then re-fire the alarm. stderr: ${(probe.stderr ?? "").trim()}`
    );
  }

  const args = programArguments(["challenge", alarmId]);
  const popupCmd = args.map(quoteForShell).join(" ");

  const session = findAttachedTmuxSession();
  const extra: string[] = [];
  if (!process.env.TMUX && session) extra.push("-t", session);

  focusHostingTerminal();

  const cmd = [
    TMUX_BIN, "display-popup",
    "-E", "-B",
    "-d", process.cwd(),
    "-w", "70%",
    "-h", "60%",
    ...extra,
    popupCmd,
  ];
  const proc = spawn(cmd[0], cmd.slice(1), { stdio: "ignore", detached: true });
  proc.unref();
  return { mode: "tmux-popup", code: 0 };
}
