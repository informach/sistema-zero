"""Ferramenta de consulta (não escreve nada): imprime a fala, o terminaEm e as imagens do clipe 2 das aulas pedidas
da fonte dos vídeos do Inventor.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/registros/falas.py 1,2,3
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from inventor_video import INVENTOR_VIDEO
for a in [int(x) for x in sys.argv[1].split(',')]:
    v = INVENTOR_VIDEO[a]
    print(f'##### AULA {a}: {v["objetivo"]}')
    print('  rever:', v['rever'])
    for i, c in enumerate(v['clipes']):
        print(f'  -- clipe {i+1}: {c["titulo"]} | cen={c["cenario"]} | objetos={c["objetos"]}')
        print(f'     termina: {c["terminaEm"]}')
        for s in c['segmentos']:
            l = s['linha']
            print(f'     [{s["tag"]}] {s["texto"]}')
            if l and i == 1: print(f'          IMG: {l["imagem"]} | alvo={l["alvo"]} | parado={l["parado"]}')
