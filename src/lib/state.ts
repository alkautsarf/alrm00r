import { appendFileSync, existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { join } from "node:path";
import { ALARMS_FILE, ALRM_DIR, CONFIG_FILE, LOGS_FILE, ensureDirs } from "./paths";
import {
  type Alarm,
  type AlarmsFile,
  AlarmsFileSchema,
  type Config,
  ConfigSchema,
  type LogEvent,
  LogEventSchema,
} from "./types";

function atomicWrite(path: string, data: string): void {
  const tmp = join(ALRM_DIR, `.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`);
  writeFileSync(tmp, data, { encoding: "utf8", mode: 0o644 });
  renameSync(tmp, path);
}

export function readAlarms(): AlarmsFile {
  ensureDirs();
  if (!existsSync(ALARMS_FILE)) {
    return { version: 1, alarms: [] };
  }
  const raw = JSON.parse(readFileSync(ALARMS_FILE, "utf8"));
  return AlarmsFileSchema.parse(raw);
}

export function writeAlarms(file: AlarmsFile): void {
  ensureDirs();
  AlarmsFileSchema.parse(file);
  atomicWrite(ALARMS_FILE, JSON.stringify(file, null, 2) + "\n");
}

export function findAlarm(id: string): Alarm | undefined {
  return readAlarms().alarms.find((a) => a.id === id);
}

export function requireAlarm(id: string | undefined, usage: string): Alarm | { code: number } {
  if (!id) {
    console.error(`usage: ${usage}`);
    return { code: 2 };
  }
  const a = findAlarm(id);
  if (!a) {
    console.error(`no alarm with id "${id}"`);
    return { code: 1 };
  }
  return a;
}

export function upsertAlarm(alarm: Alarm): void {
  const file = readAlarms();
  const idx = file.alarms.findIndex((a) => a.id === alarm.id);
  if (idx >= 0) file.alarms[idx] = alarm;
  else file.alarms.push(alarm);
  writeAlarms(file);
}

export function removeAlarm(id: string): boolean {
  const file = readAlarms();
  const before = file.alarms.length;
  file.alarms = file.alarms.filter((a) => a.id !== id);
  if (file.alarms.length === before) return false;
  writeAlarms(file);
  return true;
}

const DEFAULT_CONFIG: Config = ConfigSchema.parse({});

export function readConfig(): Config {
  ensureDirs();
  if (!existsSync(CONFIG_FILE)) return DEFAULT_CONFIG;
  try {
    const raw = JSON.parse(readFileSync(CONFIG_FILE, "utf8"));
    return ConfigSchema.parse(raw);
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function writeConfig(cfg: Config): void {
  ensureDirs();
  ConfigSchema.parse(cfg);
  atomicWrite(CONFIG_FILE, JSON.stringify(cfg, null, 2) + "\n");
}

// Logs are append-only NDJSON: one JSON object per line. Cheap appends,
// trivial recovery from a partial write (drop the bad last line on read).
export function appendLog(event: LogEvent): void {
  ensureDirs();
  LogEventSchema.parse(event);
  appendFileSync(LOGS_FILE, JSON.stringify(event) + "\n");
}

export function readLogs(filter?: { alarmId?: string; limit?: number }): LogEvent[] {
  if (!existsSync(LOGS_FILE)) return [];
  const lines = readFileSync(LOGS_FILE, "utf8").split("\n").filter(Boolean);
  const arr: LogEvent[] = [];
  for (const line of lines) {
    try {
      arr.push(JSON.parse(line) as LogEvent);
    } catch {}
  }
  const filtered = filter?.alarmId ? arr.filter((e) => e.alarmId === filter.alarmId) : arr;
  return filter?.limit ? filtered.slice(-filter.limit) : filtered;
}
