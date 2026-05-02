import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const isCompiled = !process.execPath.endsWith("/bun") && !process.execPath.endsWith("\\bun.exe");

function devEntryPath(): string {
  return resolve(fileURLToPath(import.meta.url), "../../index.tsx");
}

export function programArguments(args: string[]): string[] {
  if (isCompiled) {
    return [process.execPath, ...args];
  }
  return [process.execPath, "run", devEntryPath(), ...args];
}

export function programLabel(): string {
  return isCompiled ? process.execPath : `${process.execPath} run ${devEntryPath()}`;
}

export function isCompiledBinary(): boolean {
  return isCompiled;
}
