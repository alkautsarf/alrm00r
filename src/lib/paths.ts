import { homedir } from "node:os";
import { join } from "node:path";
import { mkdirSync } from "node:fs";

export const HOME = homedir();
export const ALRM_DIR = join(HOME, ".alrm00r");
export const USER_SOUNDS_DIR = join(ALRM_DIR, "sounds");
export const ALARMS_FILE = join(ALRM_DIR, "alarms.json");
export const CONFIG_FILE = join(ALRM_DIR, "config.json");
export const LOGS_FILE = join(ALRM_DIR, "logs.json");
export const FIRE_LOGS_DIR = join(HOME, "Library", "Logs");
export const LAUNCH_AGENTS_DIR = join(HOME, "Library", "LaunchAgents");

export const PLIST_LABEL_PREFIX = "dev.elpabl0.alrm00r";

export function plistLabel(id: string): string {
  return `${PLIST_LABEL_PREFIX}.${id}`;
}

export function plistPath(id: string): string {
  return join(LAUNCH_AGENTS_DIR, `${plistLabel(id)}.plist`);
}

export function silenceFlagPath(id: string): string {
  return join(ALRM_DIR, `silence.${id}.flag`);
}

export function skipFlagPath(id: string): string {
  return join(ALRM_DIR, `skip.${id}.flag`);
}

export function fireStdoutPath(id: string): string {
  return join(FIRE_LOGS_DIR, `alrm00r-${id}.out.log`);
}

export function fireStderrPath(id: string): string {
  return join(FIRE_LOGS_DIR, `alrm00r-${id}.err.log`);
}

export function ensureDirs(): void {
  mkdirSync(ALRM_DIR, { recursive: true });
  mkdirSync(USER_SOUNDS_DIR, { recursive: true });
  mkdirSync(LAUNCH_AGENTS_DIR, { recursive: true });
  mkdirSync(FIRE_LOGS_DIR, { recursive: true });
}

export function expandHome(p: string): string {
  if (p.startsWith("~/") || p === "~") return p.replace(/^~/, HOME);
  return p;
}
