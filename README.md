# alrm00r

> Terminal alarm clock for heavy sleepers. Loud sound + typing challenge to dismiss.

A macOS CLI alarm app inspired by [Alarmy](https://alar.my). When the alarm fires, it cranks the volume to 100, blasts an NFPA T3 fire-alarm tone, and overlays a `tmux` popup with a typing challenge that you cannot Ctrl-C out of. The audio doesn't stop until you type N words correctly.

Built with Bun + OpenTUI + React. Scheduled via macOS `launchd`. Rendered as a `tmux display-popup` overlay (no new windows, no Terminal.app spawn).

## Requirements

- macOS (uses `launchd`, `afplay`, `osascript`)
- `tmux` (must be running, with at least one session, when the alarm fires)
- Recommended: `switchaudio-osx` (force audio to laptop speakers if AirPods are connected)

## Install

### Homebrew (recommended)

```bash
brew tap alkautsarf/tap
brew install alrm00r
brew install tmux                 # required
brew install switchaudio-osx      # recommended: see notes below
```

### Upgrading

After `brew upgrade alrm00r`, plists scheduled by versions before v0.1.3 may point at the deleted Cellar path. Run once to migrate:

```bash
alrm00r refresh
```

v0.1.3+ schedules use the brew symlink and survive upgrades automatically; `refresh` is only needed once after upgrading from older versions.

### Curl (no brew)

```bash
curl -sfL https://raw.githubusercontent.com/alkautsarf/alrm00r/main/install.sh | sh
```

### From source

```bash
git clone https://github.com/alkautsarf/alrm00r.git
cd alrm00r
bun install
bun run src/index.tsx --help
```

## Usage

```bash
alrm00r schedule 4am                    # daily 4am
alrm00r schedule 4:30am weekdays
alrm00r schedule "tomorrow 5am" once
alrm00r schedule 6am mon,wed,fri --words=15
alrm00r schedule 7am --label=workout

alrm00r list                            # show all alarms
alrm00r show workout                    # details + plist
alrm00r test workout                    # fire it right now
alrm00r test workout --dry-run          # preview without firing

alrm00r disable workout                 # unload from launchd, keep config
alrm00r enable workout                  # reload
alrm00r skip workout                    # skip just the next fire
alrm00r delete workout                  # remove entirely

alrm00r config --sound=/path/to/sound.mp3 --words=15 --volume=100
alrm00r logs                            # fire/dismiss history
```

## Concept

```
launchd schedules → fires `alrm00r fire <id>`
  ↓
volume → 100, output → speakers
  ↓
picks the human-terminal tmux client (ghostty/kitty/iTerm/etc.), opens popup via `tmux display-popup -E -c <client>` running `alrm00r challenge <id>`
  ↓
audio loops (afplay) until silence flag exists
  ↓
user types the words correctly → silence flag written → audio stops → popup closes
```

The challenge is the only way to silence the alarm. Ctrl-C, SIGTERM, SIGHUP are all trapped inside the popup. If you somehow kill the popup (force-detach tmux, etc.), the audio keeps blaring. Reattach tmux and run `alrm00r challenge <id>` again to re-open the dismiss prompt.

If `tmux` isn't running when launchd fires the alarm, the daemon logs an error and the alarm doesn't dismiss properly. Keep a tmux session running; the popup overlays whatever pane your client is attached to.

## Why this exists

Standard alarms don't work for some of us. Phone in another room, tap-to-snooze too easy, audio routes to AirPods you forgot about, and you go right back to sleep. alrm00r is built for the worst case: forces audio out the laptop speakers, makes the user actually do something cognitively to dismiss it, and refuses to give up.

## Audio dependencies

`brew install switchaudio-osx` is recommended (not required). Without it, alrm00r still cranks system volume to 100 but cannot force audio out the MacBook speakers. If you have AirPods connected (even in case), the audio may route there silently. With `SwitchAudioSource`, alrm00r switches output to "MacBook Pro Speakers" right before the audio loop.

## Sounds

alrm00r ships with one default sound: `fire-alarm`: the [NFPA T3 fire-alarm pattern](https://en.wikipedia.org/wiki/Temporal_pattern_3) (3 beeps + pause, looped, 68s). It's been mandated for US fire alarms since 1996 specifically because it wakes people up.

```bash
alrm00r sounds                          # list bundled + imported + user + system
alrm00r sounds preview fire-alarm       # audition before scheduling
alrm00r sounds add ~/my-sound.mp3       # import your own (copied to ~/.alrm00r/sounds/)
alrm00r sounds add ~/x.mp3 --name=siren # custom name on import
alrm00r sounds remove my-sound          # remove an imported sound
alrm00r config --sound=my-sound         # set as default
alrm00r schedule 5am --sound=fire-alarm # per alarm override
```

`--sound=<name>` resolves in this order: bundled (only `fire-alarm` ships), then imported (`~/.alrm00r/sounds/`), then `~/Library/Sounds/` (your macOS user sounds), then `/System/Library/Sounds/` (built-in macOS, e.g. `--sound=Glass`). You can also pass an absolute path.

## State

Everything lives in `~/.alrm00r/`:

- `alarms.json`: alarm definitions
- `config.json`: defaults (sound, device, volume)
- `logs.json`: fire/dismiss history
- `silence.<id>.flag`: written by the TUI on completion
- `skip.<id>.flag`: written by `alrm00r skip <id>`

`launchd` plists live in `~/Library/LaunchAgents/dev.elpabl0.alrm00r.<id>.plist`. Runtime logs go to `~/Library/Logs/alrm00r-<id>.{out,err}.log`.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## License

MIT, see [LICENSE](./LICENSE).
