import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import {
  ensureDirs,
  fireStderrPath,
  fireStdoutPath,
  plistLabel,
  plistPath,
} from "./paths";
import { programArguments } from "./binary";
import type { Alarm } from "./types";
import { recurrenceToWeekdays } from "./time";

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function calendarBlock(hour: number, minute: number, weekday: number | null): string {
  const lines = [
    `      <key>Hour</key><integer>${hour}</integer>`,
    `      <key>Minute</key><integer>${minute}</integer>`,
  ];
  if (weekday !== null) {
    lines.push(`      <key>Weekday</key><integer>${weekday}</integer>`);
  }
  return ["    <dict>", ...lines, "    </dict>"].join("\n");
}

function calendarOnce(date: Date): string {
  return [
    "    <dict>",
    `      <key>Year</key><integer>${date.getFullYear()}</integer>`,
    `      <key>Month</key><integer>${date.getMonth() + 1}</integer>`,
    `      <key>Day</key><integer>${date.getDate()}</integer>`,
    `      <key>Hour</key><integer>${date.getHours()}</integer>`,
    `      <key>Minute</key><integer>${date.getMinutes()}</integer>`,
    "    </dict>",
  ].join("\n");
}

export function buildPlist(alarm: Alarm): string {
  const args = programArguments(["fire", alarm.id]);
  const argsXml = args
    .map((a) => `    <string>${escapeXml(a)}</string>`)
    .join("\n");

  let calendarSection: string;
  if (alarm.recurrence.kind === "once") {
    calendarSection = `  <key>StartCalendarInterval</key>\n  <array>\n${calendarOnce(new Date(alarm.recurrence.date))}\n  </array>`;
  } else {
    const weekdays = recurrenceToWeekdays(alarm.recurrence);
    if (weekdays === null) {
      calendarSection = `  <key>StartCalendarInterval</key>\n  <dict>\n    <key>Hour</key><integer>${alarm.hour}</integer>\n    <key>Minute</key><integer>${alarm.minute}</integer>\n  </dict>`;
    } else {
      const blocks = weekdays.map((d) => calendarBlock(alarm.hour, alarm.minute, d)).join("\n");
      calendarSection = `  <key>StartCalendarInterval</key>\n  <array>\n${blocks}\n  </array>`;
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${plistLabel(alarm.id)}</string>
  <key>ProgramArguments</key>
  <array>
${argsXml}
  </array>
${calendarSection}
  <key>RunAtLoad</key>
  <false/>
  <key>StandardOutPath</key>
  <string>${escapeXml(fireStdoutPath(alarm.id))}</string>
  <key>StandardErrorPath</key>
  <string>${escapeXml(fireStderrPath(alarm.id))}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    <key>HOME</key>
    <string>${escapeXml(process.env.HOME ?? "")}</string>
  </dict>
</dict>
</plist>
`;
}

export function writePlist(alarm: Alarm): string {
  ensureDirs();
  const path = plistPath(alarm.id);
  writeFileSync(path, buildPlist(alarm), { encoding: "utf8", mode: 0o644 });
  return path;
}

export function deletePlistFile(id: string): void {
  const p = plistPath(id);
  if (existsSync(p)) unlinkSync(p);
}

function uid(): number {
  return process.getuid?.() ?? 0;
}

function launchctl(...args: string[]): { code: number; stdout: string; stderr: string } {
  const r = spawnSync("launchctl", args, { encoding: "utf8" });
  return {
    code: r.status ?? -1,
    stdout: r.stdout ?? "",
    stderr: r.stderr ?? "",
  };
}

export function bootstrap(alarm: Alarm): { code: number; stderr: string } {
  const path = writePlist(alarm);
  bootout(alarm.id);
  const r = launchctl("bootstrap", `gui/${uid()}`, path);
  return { code: r.code, stderr: r.stderr };
}

export function bootout(id: string): { code: number; stderr: string } {
  const path = plistPath(id);
  if (!existsSync(path)) return { code: 0, stderr: "" };
  const r = launchctl("bootout", `gui/${uid()}/${plistLabel(id)}`);
  return { code: r.code, stderr: r.stderr };
}

export function kickstart(id: string): { code: number; stderr: string } {
  const r = launchctl("kickstart", `gui/${uid()}/${plistLabel(id)}`);
  return { code: r.code, stderr: r.stderr };
}

export function kill(id: string, sig = "SIGTERM"): { code: number; stderr: string } {
  const r = launchctl("kill", sig, `gui/${uid()}/${plistLabel(id)}`);
  return { code: r.code, stderr: r.stderr };
}

export function listLoaded(): string[] {
  const r = spawnSync("launchctl", ["list"], { encoding: "utf8" });
  if (r.status !== 0) return [];
  const out = r.stdout ?? "";
  return out
    .split("\n")
    .map((l) => l.trim().split(/\s+/).pop() ?? "")
    .filter((l) => l.startsWith(`${plistLabel("")}`.replace(/\.$/, "")));
}

export function isLoaded(id: string): boolean {
  const label = plistLabel(id);
  const r = spawnSync("launchctl", ["print", `gui/${uid()}/${label}`], { encoding: "utf8" });
  return r.status === 0;
}

export function readPlistFor(id: string): string | null {
  const p = plistPath(id);
  if (!existsSync(p)) return null;
  return readFileSync(p, "utf8");
}
