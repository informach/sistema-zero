#!/bin/sh
# Refaz os desenhos dos vídeos (curso 7 da Faísca) a partir dos modelos: sh desenhar.sh
# Depois: python -B scripts/cursos/estudio/receita_mesa_3d.py e a montagem das cinco partes.
cd "$(dirname "$0")" || exit 1
PY="${PY:-$HOME/blender-venv/Scripts/python.exe}"
export PYTHONUTF8=1 PYTHONDONTWRITEBYTECODE=1
d() { "$PY" desenhar.py desenhos "$@" 2>&1 | grep -i "manchas\|error\|line "; }
d gato:parado:0:gato gato:parado:0:gato-feliz:feliz estrela:parado:0:estrela &
d gato:andar:4:gato-anda-1 gato:andar:8:gato-anda-2 gato:andar:12:gato-anda-3 gato:andar:0:gato-anda-4 &
d gato:pular:6:gato-pula-1 gato:pular:13:gato-pula-2 gato:pular:23:gato-pula-3 &
wait
