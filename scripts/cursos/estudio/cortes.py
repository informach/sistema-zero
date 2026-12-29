"""Folha com os quadros 1, 3, 5 e 12 depois de cada corte: mostra peça que ainda está surgindo, mão solta e fundo errado.

    python scripts/cursos/estudio/cortes.py PASTA_DO_FILME folha.jpg

A pasta é a de `gravado/filmes/<hash>`, com `aula.mp4` e `camera.json`.
"""
import json
import subprocess
import sys

pasta, folha = sys.argv[1:3]
with open(pasta + '/camera.json', encoding='utf8') as f:
    camera = json.load(f)
planos = camera if isinstance(camera, list) else next(v for v in camera.values() if isinstance(v, list))
quadros = [t + k for t in sorted({round((p.get('de') or 0) * 30) for p in planos}) for k in (1, 3, 5, 12)]
# O FFmpeg recusa uma soma comprida demais: os quadros vão em grupos.
termos = [f'eq(n\\,{q})' for q in dict.fromkeys(quadros)]
escolha = '+'.join('(' + '+'.join(termos[i:i + 24]) + ')' for i in range(0, len(termos), 24))
filtro = f"select='{escolha}',scale=480:-1,tile=8x{-(-len(quadros) // 8)}"
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', pasta + '/aula.mp4', '-vf', filtro, '-vsync', '0', '-frames:v', '1', folha], check=True)
print(len(quadros) // 4, 'cortes')
