"""Consulta (não escreve nada): imprime a fala, o terminaEm e as imagens dos clipes das aulas pedidas da fonte dos
vídeos do Realizador.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/registros/falas.py 1,2,3
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from realizador_video import REALIZADOR_VIDEO, montar  # noqa: E402
for a in [int(x) for x in sys.argv[1].split(',')]:
    v = REALIZADOR_VIDEO[a]
    print(f'##### AULA {a}: {v["objetivo"]}')
    print('  rever:', v['rever'])
    for i, c in enumerate(v['clipes']):
        fala, _ = montar(c)
        print(f'  -- clipe {i + 1}: {c["titulo"]} | cen={c["cenario"]} | {len(fala.split())} palavras')
        print(f'     termina: {c["terminaEm"]}')
        for s in c['segmentos']:
            l = s['linha']
            print(f'     [{s["tag"]}] {s["texto"]}')
            if l:
                print(f'          IMG: {l["imagem"]} | alvo={l["alvo"]} | pausa={l["pausaS"]}')
