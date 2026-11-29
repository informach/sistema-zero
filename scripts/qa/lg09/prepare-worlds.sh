#!/usr/bin/env bash
set -euo pipefail
mkdir -p .cache/lg09
(cd packages/molda-cenarios && bun run dev:oficina) > .cache/lg09/oficina.log 2>&1 &
oficina_pid=$!
trap 'kill "$oficina_pid" 2>/dev/null || true' EXIT
ready=0
for attempt in $(seq 1 120); do
  if curl -sf http://127.0.0.1:4541/ >/dev/null; then ready=1; break; fi
  if ! kill -0 "$oficina_pid" 2>/dev/null; then cat .cache/lg09/oficina.log; exit 1; fi
  sleep 1
done
if [ "$ready" != 1 ]; then cat .cache/lg09/oficina.log; exit 1; fi
(cd packages/molda-cenarios && node playground/mundo-2km/preparar-cenario.mjs)
(cd packages/studio && JOGO_E_PASTA=output/cenarios-reforma/mundo-2km JOGO_E_VERSOES=regioes bun playground/cenarios-integration/preparar-jogo-e.ts)
test -s output/cenarios-reforma/mundo-2km/regioes.html
test -s output/cenarios-reforma/mundo-2km/regioes.project.json
