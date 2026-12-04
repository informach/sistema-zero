set -euo pipefail
bridge_path=packages/studio/src/official-extensions/multiplayer/bridge/window.ts
mkdir -p .cache/mp21-window-control
cp "$bridge_path" .cache/mp21-window-control/fixed.ts
trap 'cp .cache/mp21-window-control/fixed.ts "$bridge_path"' EXIT
git fetch --depth=1 origin 75421fb48eb24f24d0525d1cba75bdac9ad01882
git show "75421fb48eb24f24d0525d1cba75bdac9ad01882:$bridge_path" > "$bridge_path"
set +e
(cd packages/studio && PLAYWRIGHT_JSON_OUTPUT_FILE="$GITHUB_WORKSPACE/.cache/mp21-window-control/red.json" node node_modules/@playwright/test/cli.js test --config e2e/multiplayer-bridge.config.ts --project=chromium --grep 'globais|sintéticos' --reporter=json --output="$GITHUB_WORKSPACE/.cache/mp21-window-control/results")
red_status=$?
set -e
cp .cache/mp21-window-control/fixed.ts "$bridge_path"
if [ "$red_status" -ne 1 ]; then echo "Expected two semantic failures in the previous bridge"; exit 1; fi
node --input-type=module -e 'import fs from "node:fs";const r=JSON.parse(fs.readFileSync(".cache/mp21-window-control/red.json","utf8"));const t=JSON.stringify(r).replace(/\\u001b\[[0-9;]*m/g,"");if(r.stats.unexpected!==2||!t.includes("Expected: true")||!t.includes("Received: false"))throw new Error("Negative control did not fail for the expected semantics");console.log("Previous bridge rejected by both new browser regressions")'
