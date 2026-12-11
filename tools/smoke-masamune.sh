#!/bin/bash
# Runs the Playwright smoke test on masamune with its persistent headless
# Chromium (~/.local/share/ms-playwright), instead of downloading Playwright's
# own build. CI installs its browser normally. Build first: npm run build.
set -euo pipefail
# shellcheck source=/dev/null
. ~/.local/share/ms-playwright/env.sh
shell=$(find ~/.local/share/ms-playwright -path '*/chromium_headless_shell-*/*/chrome-headless-shell' | sort -V | tail -1)
PW_CHROMIUM_PATH="$shell" exec npx playwright test --trace off "$@"
