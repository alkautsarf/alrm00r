import pkg from "../package.json" with { type: "json" };
import { printHelp } from "./cli/help";
import { cmdSchedule } from "./cli/schedule";
import { cmdList } from "./cli/list";
import { cmdShow } from "./cli/show";
import { cmdDelete } from "./cli/delete";
import { cmdDisable, cmdEnable } from "./cli/toggle";
import { cmdSkip } from "./cli/skip";
import { cmdConfig } from "./cli/config";
import { cmdLogs } from "./cli/logs";
import { cmdTest } from "./cli/test";
import { cmdFire } from "./cli/fire";
import { cmdChallenge } from "./cli/challenge";
import { cmdSounds } from "./cli/sounds";
import { cmdRefresh } from "./cli/refresh";

async function main(): Promise<number> {
  const argv = process.argv.slice(2);

  if (argv.length === 0 || argv[0] === "--help" || argv[0] === "-h" || argv[0] === "help") {
    printHelp();
    return 0;
  }
  if (argv[0] === "--version" || argv[0] === "-v") {
    console.log(`alrm00r v${pkg.version}`);
    return 0;
  }

  const cmd = argv[0];
  const rest = argv.slice(1);

  switch (cmd) {
    case "schedule":
      return cmdSchedule(rest);
    case "list":
    case "ls":
      return cmdList();
    case "show":
      return cmdShow(rest[0]);
    case "delete":
    case "rm":
      return cmdDelete(rest[0]);
    case "disable":
      return cmdDisable(rest[0]);
    case "enable":
      return cmdEnable(rest[0]);
    case "skip":
      return cmdSkip(rest[0]);
    case "test":
      return cmdTest(rest);
    case "config":
      return cmdConfig(rest);
    case "logs":
      return cmdLogs(rest[0]);
    case "sounds":
      return cmdSounds(rest);
    case "refresh":
      return cmdRefresh();
    case "fire":
      return cmdFire(rest);
    case "challenge":
      return cmdChallenge(rest);
    default:
      console.error(`unknown command: ${cmd}`);
      printHelp();
      return 2;
  }
}

main().then(
  (code) => process.exit(code ?? 0),
  (err) => {
    console.error(err?.stack ?? err);
    process.exit(1);
  }
);
