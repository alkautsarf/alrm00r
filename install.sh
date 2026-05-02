#!/usr/bin/env sh
set -e

REPO="alkautsarf/alrm00r"

case "$(uname -s)" in
  Darwin) OS="darwin" ;;
  *) echo "alrm00r is macOS-only (uses launchd, afplay, osascript)." >&2; exit 1 ;;
esac

case "$(uname -m)" in
  arm64|aarch64) ARCH="arm64" ;;
  *) echo "Unsupported architecture: $(uname -m). alrm00r ships for darwin-arm64 only." >&2; exit 1 ;;
esac

TARGET="${OS}-${ARCH}"

TAG=$(curl -sfL "https://api.github.com/repos/${REPO}/releases/latest" | grep '"tag_name"' | cut -d'"' -f4)
if [ -z "$TAG" ]; then
  echo "Failed to fetch latest release" >&2
  exit 1
fi

URL="https://github.com/${REPO}/releases/download/${TAG}/alrm00r-${TAG}-${TARGET}.tar.gz"
BINARY="alrm00r-${TARGET}"

echo "Installing alrm00r ${TAG} (${TARGET})..."

WORK_DIR=$(mktemp -d)
trap 'rm -rf "$WORK_DIR"' EXIT

curl -sfL "$URL" | tar xz -C "$WORK_DIR"

if [ -w "/usr/local/bin" ]; then
  INSTALL_DIR="/usr/local/bin"
  SHARE_DIR="/usr/local/share/alrm00r"
else
  INSTALL_DIR="${HOME}/.local/bin"
  SHARE_DIR="${HOME}/.local/share/alrm00r"
  mkdir -p "$INSTALL_DIR"
fi

mv "$WORK_DIR/$BINARY" "$INSTALL_DIR/alrm00r"
chmod +x "$INSTALL_DIR/alrm00r"

if [ -d "$WORK_DIR/sounds" ]; then
  mkdir -p "$SHARE_DIR"
  rm -rf "$SHARE_DIR/sounds"
  mv "$WORK_DIR/sounds" "$SHARE_DIR/sounds"
  echo "Installed bundled sounds to ${SHARE_DIR}/sounds"
fi

echo "Installed alrm00r to ${INSTALL_DIR}/alrm00r"

if ! command -v tmux >/dev/null 2>&1; then
  echo ""
  echo "REQUIRED: brew install tmux"
  echo "  (alrm00r renders the dismiss prompt as a tmux display-popup;"
  echo "   the alarm needs a tmux server reachable when it fires)"
fi

if ! command -v SwitchAudioSource >/dev/null 2>&1; then
  echo ""
  echo "RECOMMENDED: brew install switchaudio-osx"
  echo "  (lets alrm00r force audio out the speakers if AirPods are connected)"
fi

if ! echo "$PATH" | tr ':' '\n' | grep -qx "$INSTALL_DIR"; then
  echo ""
  echo "Add ${INSTALL_DIR} to your PATH:"
  echo "  export PATH=\"${INSTALL_DIR}:\$PATH\""
fi
