import pkg from "../../package.json" with { type: "json" };

export function printHelp(): void {
  console.log(`alrm00r v${pkg.version}
terminal alarm app for heavy sleepers (macOS).

USAGE
  alrm00r <command> [options]

COMMANDS
  schedule <time> [recurrence]   schedule a new alarm
  list                           list all alarms
  show <id>                      show alarm details + plist
  delete <id>                    delete an alarm (unloads + removes plist)
  disable <id>                   unload from launchd, keep config
  enable <id>                    reload into launchd
  skip <id>                      skip the next fire only
  test [<id>] [--dry-run]        fire an alarm right now to verify the flow
  config [opts]                  view/update defaults
  logs [<id>]                    fire/dismiss history
  sounds                         list / preview / import / remove sounds
                                  (sounds add <path>, sounds remove <name>)
  refresh                        re-write all plists with current binary path
                                  (run after brew upgrade alrm00r)
  fire <id>                      (internal) launchd entrypoint
  challenge <id>                 (internal) typing challenge TUI
  --version, -v                  print version
  --help, -h                     this help

EXAMPLES
  alrm00r schedule 4am
  alrm00r schedule 4:30am weekdays
  alrm00r schedule "tomorrow 5am" once
  alrm00r schedule 6am mon,wed,fri --words=15
  alrm00r schedule 7am --label=workout
  alrm00r sounds                              # list available
  alrm00r sounds add ~/my-sound.mp3           # import your own
  alrm00r sounds preview my-sound
  alrm00r config --sound=my-sound             # set as default
  alrm00r schedule 5am --sound=fire-alarm     # per alarm
  alrm00r list
  alrm00r test workout --dry-run
  alrm00r delete workout

CHALLENGE
  v1 ships type-N-words. type all words correctly to silence the alarm.
  audio keeps playing until you complete it. you cannot ctrl-c out.

DEPENDENCIES
  brew install tmux              (required, challenge renders in a tmux
                                  display-popup; tmux must be running
                                  when the alarm fires)
  brew install switchaudio-osx   (recommended, forces audio out the
                                  speakers if AirPods are connected)
`);
}
