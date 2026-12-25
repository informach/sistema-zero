"""Deixa a lista de falas do Zappy (texto pronto, áudio pendente) igual ao que está escrito nos jogos.

Só texto: não grava áudio nem gasta crédito. Compara a pergunta, as pistas e a explicação de cada etapa.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/nomes/vozes.py [--conferir]
"""
import hashlib
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

AQUI = Path(__file__).resolve().parent
AULAS = AQUI.parents[4] / 'docs/aulas-interativas'
CONFERIR = '--conferir' in sys.argv
# A leitura dos sinais é a mesma do gerador; ele não é importado porque refaz o acervo ao carregar.
fonte = (AQUI.parent / 'gerar_conteudo.py').read_text(encoding='utf8')
mundo = {'re': re}
exec(re.search(r'^def speech\(.*?(?=^\S)', fonte, re.S | re.M).group(0), mundo)
fala = mundo['speech']
pendencias = 0

for pasta in sorted(AULAS.glob('*/matematica-olimpica/vozes/zappy')):
    arquivo = pasta / 'catalogo.json'
    if not arquivo.exists():
        continue
    faixa = pasta.relative_to(AULAS).parts[0]
    antes = arquivo.read_bytes().decode('utf8')
    lista = json.loads(antes)
    jogo, guardado = defaultdict(list), defaultdict(list)
    for p in sorted((AULAS / faixa / 'bibliotecas/matematica-olimpica/importacao').glob('*.json')):
        dado = json.loads(p.read_bytes())
        for a in dado.get('activities', []) if isinstance(dado, dict) else []:
            for v in a.get('content', {}).get('variants', []):
                for passo in v['steps']:
                    i = passo['workspace'].get('interaction')
                    if not i:
                        continue
                    falas = [('pergunta', i['prompt'])] + [('pista', h) for h in i['hints']]
                    if i.get('solution', {}).get('explanation'):
                        falas.append(('correcao-depois-da-tentativa', i['solution']['explanation']))
                    for funcao, texto in falas:
                        jogo[(a['key'], passo['key'], funcao)].append(fala(texto))
    lugar = lambda o: (o['atividade'], o['etapa'], o['funcao'])
    for r in lista:
        for o in r['ocorrencias']:
            guardado[lugar(o)].append(r['texto'])
    trocar = {k for k in guardado if k in jogo and set(guardado[k]) != set(jogo[k])}
    por_texto = {r['texto']: r for r in lista}
    onde = {}
    for n, r in enumerate(lista):
        for o in r['ocorrencias']:
            onde.setdefault(lugar(o), n)
        r['ocorrencias'] = [o for o in r['ocorrencias'] if lugar(o) not in trocar]
    novas = defaultdict(list)
    for k in sorted(trocar, key=lambda k: onde[k]):
        for texto in dict.fromkeys(jogo[k]):
            if texto not in por_texto:
                por_texto[texto] = {'id': hashlib.sha256(texto.encode()).hexdigest()[:18], 'personagem': 'Zappy',
                                    'texto': texto, 'roteiro': '[engaging, conversational voice] ' + texto,
                                    'estado': 'texto-pronto-audio-pendente', 'ocorrencias': []}
                novas[onde[k]].append(por_texto[texto])
            por_texto[texto]['ocorrencias'].append({'atividade': k[0], 'etapa': k[1], 'funcao': k[2]})
    final = []
    for n, r in enumerate(lista):
        final += [r] * bool(r['ocorrencias']) + novas[n]
    print(faixa, '| lugares com fala antiga:', len(trocar), '| falas:', len(lista), '->', len(final))
    pendencias += len(trocar)
    if CONFERIR or not trocar:
        continue
    vivos = {r['id'] for r in final}
    for r in lista:
        p = pasta / 'textos' / f"{r['id']}.elevenlabs.txt"
        if r['id'] not in vivos and p.exists():
            assert p.read_bytes().decode('utf8').strip() == r['roteiro'].strip(), p
            p.unlink()
    for r in final:
        p = pasta / 'textos' / f"{r['id']}.elevenlabs.txt"
        if not p.exists():
            p.write_bytes((r['roteiro'] + '\n').encode('utf8'))
    arquivo.write_bytes((json.dumps(final, ensure_ascii=False, indent=2) + ('\n' if antes.endswith('\n') else '')).encode('utf8'))

sys.exit(1 if CONFERIR and pendencias else 0)
