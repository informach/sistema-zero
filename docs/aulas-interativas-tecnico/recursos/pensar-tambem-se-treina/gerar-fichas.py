"""Monta a ficha de cada aula (pensar-tambem-se-treina-aula-N.md) a partir do manifesto e do objetivo em modulos.md.

Uso, na raiz do repositório:

    python docs/aulas-interativas-tecnico/recursos/pensar-tambem-se-treina/gerar-fichas.py [--conferir]

A ficha não tem texto próprio: o objetivo vem de modulos.md, as partes vêm das seções do manifesto e as práticas,
as adaptações, o desafio e o resumo vêm dos blocos do manifesto, na ordem. Assim, a ficha nunca diverge da página.
Com --conferir, só diz se alguma ficha está desatualizada.
"""
import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
CURSO = Path(__file__).resolve().parents[3] / 'aulas-interativas/pais/pensar-tambem-se-treina'
BASE = 'pensar-tambem-se-treina-aula-'

modulos = (CURSO / 'modulos.md').read_text(encoding='utf-8')
objetivos = {int(n): obj for n, obj in re.findall(r'^### \[Aula (\d+) · [^\]]+\]\([^)]+\)\n\n(.+)$', modulos, flags=re.M)}


def ficha(n):
    m = json.loads((CURSO / f'{BASE}{n}.manifesto.json').read_text(encoding='utf-8'))
    saida = [f"# Aula {n}. {m['title']}", '', '**Objetivo**', '', objetivos[n], '',
             '| Parte | O que a explicação desenvolve |', '| --- | --- |']
    saida += [f"| {i}. {s['title']} | {s['objective']} |" for i, s in enumerate(m['sections'], 1)]
    for b in m['blocks']:
        c = b.get('content') or {}
        if c.get('kind') == 'rich_text':
            saida += ['', c['markdown']]
        elif c.get('kind') == 'quiz':
            saida += ['', '## Desafio rápido opcional']
            for q in c['questions']:
                saida += ['', f"**{q['prompt']}**", '']
                saida += [f"- {ch['id'].upper()}. {ch['label']}" for ch in q['choices']]
                saida += ['', f"Resposta {q['correctChoiceIds'][0].upper()}. {q['explanation']}"]
    saida += ['', f'[Roteiro completo]({BASE}{n}.roteiro.md) · [Texto de voz]({BASE}{n}.elevenlabs.txt) · '
              f'[Manifesto]({BASE}{n}.manifesto.json)']
    return '\n'.join(saida) + '\n'


diferentes = []
for n in range(1, 9):
    arq = CURSO / f'{BASE}{n}.md'
    texto = ficha(n)
    if arq.read_text(encoding='utf-8') != texto:
        diferentes.append(arq.name)
        if '--conferir' not in sys.argv:
            arq.write_text(texto, encoding='utf-8', newline='\n')
if '--conferir' in sys.argv and diferentes:
    print('fichas desatualizadas:', ', '.join(diferentes))
    sys.exit(1)
print('fichas', 'conferidas' if '--conferir' in sys.argv else 'escritas', '' if not diferentes else f"({', '.join(diferentes)})")
