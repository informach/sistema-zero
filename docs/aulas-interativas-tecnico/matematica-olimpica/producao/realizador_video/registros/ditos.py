"""Consulta (não escreve nada): diz se um número é dito nos clipes de uma aula do Realizador, com a mesma régua do
checar.py. Serve para escolher números de jogo que os vídeos não falam.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/registros/ditos.py 32 16,18,20
"""
import sys
from pathlib import Path
P = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(P.parent))
sys.path.insert(0, str(P))
from realizador_video import REALIZADOR_VIDEO, montar  # noqa: E402
from checar import diz_o_numero, normal  # noqa: E402
aula = int(sys.argv[1])
for n in [int(x) for x in sys.argv[2].split(',')]:
    ditos = [i + 1 for i, c in enumerate(REALIZADOR_VIDEO[aula]['clipes']) if diz_o_numero(normal(montar(c)[0]), n)]
    print(aula, n, 'DITO nos clipes' if ditos else 'livre', ditos)
