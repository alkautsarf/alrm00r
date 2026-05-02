# Changelog

All notable changes to alrm00r are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.3] - 2026-05-03

### Fixed
- Plists no longer break on `brew upgrade`. The plist generator was baking `process.execPath` into `ProgramArguments`, which on brew-installed binaries resolves to the version-specific Cellar path (e.g. `/opt/homebrew/Cellar/alrm00r/0.1.2/bin/alrm00r`). Every `brew upgrade` deletes the old Cellar, leaving plists pointing at a dead binary and silently breaking all scheduled alarms. Fix: prefer `Bun.which("alrm00r")` (the brew symlink at `/opt/homebrew/bin/alrm00r`) which survives upgrades. Falls back to `process.execPath` when alrm00r isn't on PATH yet.

### Added
- `alrm00r refresh` subcommand. Re-writes every alarm's plist with the current binary path. Idempotent. Run once after `brew upgrade` (or after moving the binary) to migrate plists baked by older versions.

## [0.1.2] - 2026-05-03

### Fixed
- Popup now reliably opens on the human user's terminal even when other tmux clients are attached (e.g., automation bash sessions). Previously the daemon targeted the popup at the session name (`-t main`), which let tmux pick whichever client had the most recent activity — often an automation client that masked the user's terminal. The popup process spawned correctly but rendered to a client the user wasn't watching, leaving an undismissable audio loop. Now the daemon enumerates attached clients via `tmux list-clients`, prefers human-terminal types (ghostty, kitty, iTerm, alacritty, wezterm, warp, hyper) ranked by recent activity, and targets via `-c <client>` for client-specific delivery. Falls back to `-t <session>` only when no clients are reachable. Spawn decisions are logged to `~/.alrm00r/spawn-debug.log` for future debugging.

## [0.1.1] - 2026-05-02

### Fixed
- Bundled `fire-alarm` sound is now discoverable when installed via the brew tap. The formula installs sounds into `<prefix>/share/alrm00r/sounds/` (matching the runtime resolver), and the resolver also falls back to `<prefix>/share/alrm00r/` for layouts that drop the `sounds/` subdir.

## [0.1.0] - 2026-05-02

Initial release.

### Added
- Schedule alarms via `launchd` with flexible recurrence: `daily`, `weekdays`, `weekends`, `mon,wed,fri`, `once`. Time parsing via `chrono-node` (`4am`, `4:30am`, `tomorrow 5am`, etc.).
- Tmux popup typing-challenge dismiss flow. The challenge renders inside `tmux display-popup` overlaying the user's current pane. SIGINT/SIGTERM/SIGQUIT/SIGHUP trapped so the user cannot Ctrl-C out.
- NFPA T3 fire-alarm sound bundled by default. `alrm00r sounds add <path>` imports custom sounds, `sounds remove`, `sounds preview`, `sounds list`. Resolution falls through bundled → imported (`~/.alrm00r/sounds/`) → `~/Library/Sounds/` → `/System/Library/Sounds/`.
- Volume forcing: daemon cranks system volume to 100 on fire and re-cranks every 2s while the audio loop runs, so the user can't lower it without completing the challenge. Popup also re-cranks on render.
- Audio output device override via `SwitchAudioSource` (recommended dependency). Forces audio to `MacBook Pro Speakers` if AirPods are connected.
- Full CLI surface: `schedule`, `list`, `show`, `delete`, `disable`, `enable`, `skip`, `test [--dry-run]`, `config`, `logs`, `sounds`, plus internal `fire` and `challenge` commands invoked by launchd / tmux.
- State persists in `~/.alrm00r/`: `alarms.json`, `config.json`, `logs.json` (NDJSON, append-only). Plist files at `~/Library/LaunchAgents/dev.elpabl0.alrm00r.<id>.plist`.
- `bun build --compile` + adhoc resign in CI to work around the macOS 26 (Tahoe) Mach-O signature loader. Brew tap formula auto-published on tag push.

[0.1.3]: https://github.com/alkautsarf/alrm00r/releases/tag/v0.1.3
[0.1.2]: https://github.com/alkautsarf/alrm00r/releases/tag/v0.1.2
[0.1.1]: https://github.com/alkautsarf/alrm00r/releases/tag/v0.1.1
[0.1.0]: https://github.com/alkautsarf/alrm00r/releases/tag/v0.1.0
