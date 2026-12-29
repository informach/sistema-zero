#!/bin/sh
# Gera os personagens da mesa 3D e publica no Estúdio. Uso: sh gerar.sh [nomes...]
#   PY=caminho do python com o bpy (5.2.3)
cd "$(dirname "$0")" || exit 1
PY="${PY:-$HOME/blender-venv/Scripts/python.exe}"
export PYTHONUTF8=1 PYTHONDONTWRITEBYTECODE=1
for n in ${*:-gato estrela peixe lampada sapo cachorro passaro robo foguete}; do
  "$PY" "$n.py" 2>&1 | grep -i "triângulos\|error\|line " &
done
wait
bun ../../scripts/gen-cena-ready-models.ts
