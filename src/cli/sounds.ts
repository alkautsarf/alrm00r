import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, statSync, unlinkSync } from "node:fs";
import { basename, extname, join, resolve as resolvePath } from "node:path";
import { AUDIO_EXT_RE, listSounds, resolveSound, bundledSoundsDir, userSoundsDir } from "../lib/sounds";
import { ensureDirs, expandHome } from "../lib/paths";

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

export async function cmdSounds(argv: string[]): Promise<number> {
  const sub = argv[0];
  if (!sub || sub === "list" || sub.startsWith("--")) return listCmd();
  if (sub === "preview" || sub === "play") return previewCmd(argv[1]);
  if (sub === "add" || sub === "import") return addCmd(argv.slice(1));
  if (sub === "remove" || sub === "rm") return removeCmd(argv[1]);
  if (sub === "where") {
    const dir = bundledSoundsDir();
    console.log(`bundled:  ${dir ?? "(not found)"}`);
    console.log(`imported: ${userSoundsDir()}`);
    return 0;
  }
  console.error(`unknown subcommand: ${sub}`);
  console.error("usage: alrm00r sounds [list|preview <name>|add <path>|remove <name>|where]");
  return 2;
}

function listCmd(): number {
  const all = listSounds();
  if (all.length === 0) {
    console.log("no sounds found.");
    return 0;
  }
  console.log("");
  let lastSource = "";
  for (const s of all) {
    if (s.source !== lastSource) {
      if (lastSource) console.log("");
      const label = {
        bundled: "[bundled]   default sounds shipped with alrm00r",
        imported: `[imported]  sounds you've added (${userSoundsDir()})`,
        user: "[user]      ~/Library/Sounds (your macOS user sounds)",
        system: "[system]    /System/Library/Sounds (built-in macOS)",
        absolute: "[absolute]",
      }[s.source];
      console.log(label);
      lastSource = s.source;
    }
    let sizeStr = "";
    try {
      const stat = statSync(s.path);
      sizeStr = ` (${fmtSize(stat.size)})`;
    } catch {}
    console.log(`  ${s.name.padEnd(28)}${sizeStr}`);
  }
  console.log("");
  console.log("set default:  alrm00r config --sound=<name>");
  console.log("per alarm:    alrm00r schedule 4am --sound=<name>");
  console.log("preview:      alrm00r sounds preview <name>");
  console.log("import own:   alrm00r sounds add /path/to/sound.mp3 [--name=<name>]");
  return 0;
}

async function previewCmd(name: string | undefined): Promise<number> {
  if (!name) {
    console.error("usage: alrm00r sounds preview <name>");
    return 2;
  }
  const path = resolveSound(name);
  if (!path) {
    console.error(`no sound matched "${name}". try: alrm00r sounds`);
    return 1;
  }
  console.log(`previewing ${path} (Ctrl-C to stop)`);
  const r = spawnSync("afplay", [path], { stdio: "inherit" });
  return r.status ?? 0;
}

function addCmd(argv: string[]): number {
  let path: string | undefined;
  let name: string | undefined;
  for (const a of argv) {
    if (a.startsWith("--name=")) name = a.slice("--name=".length);
    else if (!a.startsWith("--")) path = a;
  }
  if (!path) {
    console.error("usage: alrm00r sounds add <path> [--name=<name>]");
    return 2;
  }
  const expanded = path.startsWith("~/") ? expandHome(path) : resolvePath(path);
  if (!existsSync(expanded)) {
    console.error(`file not found: ${expanded}`);
    return 1;
  }
  const ext = extname(expanded);
  if (!AUDIO_EXT_RE.test(ext)) {
    console.error(`unsupported audio format: ${ext}. supported: mp3, aiff, aif, wav, m4a, caf`);
    return 1;
  }
  ensureDirs();
  const finalName = (name ?? basename(expanded, ext)).replace(/[^a-zA-Z0-9-_]/g, "-");
  if (!finalName) {
    console.error(`could not derive a valid name from "${expanded}"; pass --name=<name>`);
    return 1;
  }
  const dest = join(userSoundsDir(), `${finalName}${ext.toLowerCase()}`);
  copyFileSync(expanded, dest);
  console.log(`imported "${finalName}" from ${expanded}`);
  console.log(`use it: alrm00r config --sound=${finalName}`);
  return 0;
}

function removeCmd(name: string | undefined): number {
  if (!name) {
    console.error("usage: alrm00r sounds remove <name>");
    return 2;
  }
  const all = listSounds();
  const match = all.find((s) => s.source === "imported" && s.name === name);
  if (!match) {
    console.error(`no imported sound named "${name}". (only sounds you added via 'sounds add' can be removed.)`);
    return 1;
  }
  unlinkSync(match.path);
  console.log(`removed "${name}".`);
  return 0;
}
