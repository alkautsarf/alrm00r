import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { isCompiledBinary } from "./binary";
import { USER_SOUNDS_DIR as IMPORTED_SOUNDS_DIR, expandHome } from "./paths";

const SYSTEM_SOUNDS_DIR = "/System/Library/Sounds";
const MAC_USER_SOUNDS_DIR = `${process.env.HOME}/Library/Sounds`;
export const AUDIO_EXT_RE = /\.(mp3|aiff|aif|wav|m4a|caf)$/i;

function devSoundsDir(): string {
  return resolve(import.meta.dir, "../../sounds");
}

function brewPrefixCandidates(): string[] {
  const out: string[] = [];
  const prefixes = [process.env.HOMEBREW_PREFIX, "/opt/homebrew", "/usr/local"].filter(Boolean) as string[];
  for (const prefix of prefixes) {
    out.push(`${prefix}/share/alrm00r/sounds`);
    out.push(`${prefix}/share/alrm00r`);
  }
  return out;
}

function nearBinaryCandidates(): string[] {
  const out: string[] = [];
  try {
    const binDir = dirname(process.execPath);
    out.push(resolve(binDir, "../share/alrm00r/sounds"));
    out.push(resolve(binDir, "sounds"));
  } catch {}
  return out;
}

export function bundledSoundsDir(): string | null {
  const candidates = isCompiledBinary()
    ? [...brewPrefixCandidates(), ...nearBinaryCandidates()]
    : [devSoundsDir(), ...brewPrefixCandidates()];
  for (const c of candidates) {
    if (existsSync(c)) {
      try {
        if (statSync(c).isDirectory()) return c;
      } catch {}
    }
  }
  return null;
}

export interface SoundEntry {
  name: string;
  path: string;
  source: "bundled" | "imported" | "user" | "system" | "absolute";
}

export function userSoundsDir(): string {
  return IMPORTED_SOUNDS_DIR;
}

function readSoundsFrom(dir: string | null, source: SoundEntry["source"]): SoundEntry[] {
  if (!dir || !existsSync(dir)) return [];
  try {
    return readdirSync(dir).sort()
      .filter((f) => AUDIO_EXT_RE.test(f))
      .map((file) => ({ name: file.replace(/\.[^.]+$/, ""), path: join(dir, file), source }));
  } catch {
    return [];
  }
}

export function listSounds(): SoundEntry[] {
  const out: SoundEntry[] = [];
  const seen = new Set<string>();
  for (const entry of [
    ...readSoundsFrom(bundledSoundsDir(), "bundled"),
    ...readSoundsFrom(IMPORTED_SOUNDS_DIR, "imported"),
    ...readSoundsFrom(MAC_USER_SOUNDS_DIR, "user"),
    ...readSoundsFrom(SYSTEM_SOUNDS_DIR, "system"),
  ]) {
    if (seen.has(entry.path)) continue;
    seen.add(entry.path);
    out.push(entry);
  }
  return out;
}

export function resolveSound(input: string): string | null {
  if (!input) return null;
  if (input.startsWith("/") || input.startsWith("~/")) {
    const expanded = expandHome(input);
    return existsSync(expanded) ? expanded : null;
  }
  const all = listSounds();
  const lower = input.toLowerCase();
  const match = all.find((s) => s.name === input) ?? all.find((s) => s.name.toLowerCase() === lower);
  return match?.path ?? null;
}

export function defaultSoundPath(): string {
  const fire = resolveSound("fire-alarm");
  if (fire) return fire;
  return `${SYSTEM_SOUNDS_DIR}/Sosumi.aiff`;
}
