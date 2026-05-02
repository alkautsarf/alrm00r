import { existsSync, unlinkSync, writeFileSync } from "node:fs";
import { silenceFlagPath, skipFlagPath, ensureDirs } from "./paths";

function tryUnlink(p: string): boolean {
  try {
    unlinkSync(p);
    return true;
  } catch {
    return false;
  }
}

export function setSilence(id: string): void {
  ensureDirs();
  writeFileSync(silenceFlagPath(id), `${Date.now()}\n`);
}

export function clearSilence(id: string): void {
  tryUnlink(silenceFlagPath(id));
}

export function isSilenced(id: string): boolean {
  return existsSync(silenceFlagPath(id));
}

export function setSkip(id: string): void {
  ensureDirs();
  writeFileSync(skipFlagPath(id), `${Date.now()}\n`);
}

export function consumeSkip(id: string): boolean {
  return tryUnlink(skipFlagPath(id));
}

export function clearSkip(id: string): void {
  tryUnlink(skipFlagPath(id));
}
