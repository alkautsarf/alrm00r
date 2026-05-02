import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const isCompiled = !process.execPath.endsWith("/bun") && !process.execPath.endsWith("\\bun.exe");

function devEntryPath(): string {
  return resolve(fileURLToPath(import.meta.url), "../../index.tsx");
}

// Resolve the most stable path to the alrm00r binary for use in launchd plists.
// `process.execPath` returns the version-specific brew Cellar path
// (e.g. /opt/homebrew/Cellar/alrm00r/0.1.2/bin/alrm00r) which gets DELETED on
// every `brew upgrade` — orphaning all existing plists and silently breaking
// scheduled alarms. `Bun.which("alrm00r")` does a PATH lookup and returns the
// brew symlink (/opt/homebrew/bin/alrm00r) which survives upgrades.
// Falls back to process.execPath if alrm00r isn't on PATH (e.g., very first
// run before brew links the binary).
function stableBinaryPath(): string {
  return Bun.which("alrm00r") ?? process.execPath;
}

export function programArguments(args: string[]): string[] {
  if (isCompiled) {
    return [stableBinaryPath(), ...args];
  }
  return [process.execPath, "run", devEntryPath(), ...args];
}

export function programLabel(): string {
  return isCompiled ? process.execPath : `${process.execPath} run ${devEntryPath()}`;
}

export function isCompiledBinary(): boolean {
  return isCompiled;
}
