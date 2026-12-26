"""Para escrever uma aula da apostila: o texto da aula de hoje e os jogos da biblioteca.

    python ler.py aulas construtor 9-12        o que cada parte da aula conta, sem as marcas de voz
    python ler.py jogos construtor fração      os jogos com essa palavra no título ou na pergunta
    python ler.py jogos construtor basico:     todos os títulos de um nível
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[5]
sys.stdout.reconfigure(encoding='utf-8')


def aulas(faixa, trecho):
    de, ate = (int(x) for x in (trecho.split('-') * 2)[:2])
    curso = json.loads((RAIZ / f'docs/aulas-interativas/{faixa}/matematica-olimpica/curso-editorial.json').read_text('utf8'))
    for a in curso['aulas'][de - 1 : ate]:
        print(f'\n######## Aula {a["numero"]} · {a["titulo"]} · assunto: {a["assunto"]}')
        print('Erro comum:', a['erro'])
        for p in a['partes']:
            print(f'\n== {p["titulo"]} ({p["key"]})')
            print(re.sub(r'\[[^\]]*\] ?', '', p['fala']))
        for u in a.get('unidades') or []:
            print('  exemplo:', *[f'{x["pergunta"]} → {x["resolucao"]}' for x in (u.get('exemplo'), u.get('segundoExemplo')) if x])


def textos(o):
    if isinstance(o, str):
        yield o
    elif isinstance(o, dict):
        for v in o.values():
            yield from textos(v)
    elif isinstance(o, list):
        for v in o:
            yield from textos(v)


def jogos(faixa, busca):
    pasta = RAIZ / f'docs/aulas-interativas/{faixa}/bibliotecas/matematica-olimpica/importacao'
    todos = []
    for f in sorted(pasta.glob(f'matematica-{faixa}-*.json')):
        nivel = re.match(rf'matematica-{faixa}-(\w+)-\d+', f.stem)[1]
        for x in json.loads(f.read_text('utf8')).get('activities', []):
            todos.append((nivel, x['content']['title'], ' '.join(textos(x['content']))))
    vezes = Counter((n, t) for n, t, _ in todos)
    achados = 0
    for n, t, tudo in todos:
        if vezes[n, t] > 1 or re.search(r'Desafio \d+$', t):
            continue  # o nome repetido ou só com número não serve de convite
        if busca == f'{n}:' or (busca[-1] != ':' and busca.lower() in tudo.lower()):
            pergunta = next((s for s in textos(json.loads(json.dumps(tudo))) if s), '')
            m = re.search(re.escape(busca.lower()), pergunta.lower())
            print(f'{n} | {t}' + (f' | …{pergunta[max(0, m.start() - 60) : m.end() + 60]}…' if m else ''))
            achados += 1
            if achados >= 40 and busca[-1] != ':':
                print('(só os 40 primeiros)')
                break


if __name__ == '__main__':
    {'aulas': aulas, 'jogos': jogos}[sys.argv[1]](*sys.argv[2:4])
