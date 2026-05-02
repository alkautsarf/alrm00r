import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync } from "node:fs";
import { programArguments } from "./binary";

const TMUX_BIN = Bun.which("tmux") ?? "tmux";

function quoteForShell(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

interface TmuxClient {
  name: string;
  session: string;
  term: string;
  activity: number;
}

function listAttachedClients(): TmuxClient[] {
  const r = spawnSync(TMUX_BIN, [
    "list-clients",
    "-F",
    "#{client_name}|#{client_session}|#{client_termname}|#{client_activity}",
  ], { encoding: "utf8" });
  if (r.status !== 0) return [];
  return (r.stdout ?? "").trim().split("\n").filter(Boolean).map((line) => {
    const [name, session, term, activity] = line.split("|");
    return {
      name: name ?? "",
      session: session ?? "",
      term: term ?? "",
      activity: parseInt(activity ?? "0", 10),
    };
  });
}

// Heuristic: pick the client most likely to be the human user.
// Prefer "human terminal" clients (ghostty, kitty, iTerm, alacritty, wezterm, warp, hyper),
// then within those pick the most recently active. Fall back to any attached client.
// Returns null if no clients attached.
function findBestClient(): TmuxClient | null {
  const clients = listAttachedClients();
  if (clients.length === 0) return null;
  const humanTerms = /ghostty|kitty|iterm|alacritty|wezterm|warp|hyper/i;
  const human = clients.filter((c) => humanTerms.test(c.term));
  const candidates = human.length > 0 ? human : clients;
  candidates.sort((a, b) => b.activity - a.activity);
  return candidates[0] ?? null;
}

// Fallback used when listAttachedClients() returns nothing (rare: tmux server up but no clients).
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

function logSpawnDecision(decision: string): void {
  try {
    const home = process.env.HOME ?? "";
    if (!home) return;
    const dir = `${home}/.alrm00r`;
    mkdirSync(dir, { recursive: true });
    appendFileSync(`${dir}/spawn-debug.log`, `${new Date().toISOString()} ${decision}\n`);
  } catch {
    // best-effort, never throw
  }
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

  // Prefer client-specific targeting (-c <client>) over session targeting (-t <session>).
  // tmux session targeting picks one of the session's clients, which can be the wrong one
  // (e.g., automation bash with very recent activity that masks the human terminal).
  // Client-specific targeting reliably hits the picked terminal regardless of activity ranking.
  // Skip targeting entirely when invoked from inside tmux — caller's client is implicit.
  const inTmux = !!process.env.TMUX;
  const client = inTmux ? null : findBestClient();
  const fallbackSession = !inTmux && !client ? findAttachedTmuxSession() : null;

  const extra: string[] = [];
  if (client) {
    extra.push("-c", client.name);
    logSpawnDecision(`alarm=${alarmId} target=client name=${client.name} session=${client.session} term=${client.term}`);
  } else if (fallbackSession) {
    extra.push("-t", fallbackSession);
    logSpawnDecision(`alarm=${alarmId} target=session name=${fallbackSession} (no clients attached, fallback)`);
  } else if (!inTmux) {
    logSpawnDecision(`alarm=${alarmId} target=none (no clients, no sessions — popup will go to default)`);
  }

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
