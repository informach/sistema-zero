"""Alinha o pré-requisito das missões da Vila das Moedas ao título atual de cada parte de vídeo.

Uso, na raiz do repositório:
    python docs/aulas-interativas/explorador/educacao-financeira/producao-flat2d/alinhar_prerequisitos_vila.py [--check]

As bibliotecas de jogos (../bibliotecas/educacao-financeira/importacao/*-jogos-03.biblioteca.json) copiam o conteúdo das fontes históricas
*-parte-01.biblioteca.json e *-parte-02.biblioteca.json, que guardam a frase "Assista à parte de vídeo “...”
do curso de educação financeira.". O gerador completo não refaz mais essas fontes no Explorador, então, quando o
título de uma parte muda em roteiros/curso.json, a frase fica velha. Este script troca só o título dentro dessa
frase, achando a parte pela chave da missão (bibliotecas/<nível>.json e experiencias/atividades-experimentais.json).
Depois rode bibliotecas/gerar-vila.ts para refazer os jogos-03.
"""
import json
import re
import sys
from pathlib import Path

CURSO = Path(__file__).resolve().parent.parent
RAIZ = CURSO.parents[3]
CHECK = '--check' in sys.argv
FRASE = re.compile(r'Assista à parte de vídeo “([^”]+)”')

titulos = {p['key']: p['title'] for a in json.loads((CURSO / 'roteiros/curso.json').read_text(encoding='utf-8'))['lessons'] for p in a['parts']}
parte_da_missao = {}
for nivel in ('basico', 'intermediario', 'avancado'):
    for a in json.loads((CURSO.parent / 'bibliotecas/educacao-financeira' / f'{nivel}.json').read_text(encoding='utf-8'))['activities']:
        parte_da_missao[a['key']] = a['prerequisiteVideoPart']
for a in json.loads((RAIZ / 'docs/aulas-interativas-tecnico/educacao-financeira/experiencias/atividades-experimentais.json').read_text(encoding='utf-8')):
    if a['ageBand'] == 'explorador':
        parte_da_missao[a['key']] = a['prerequisiteVideoPart']


def trocar(valor, titulo):
    if isinstance(valor, str):
        return FRASE.sub(lambda m: f'Assista à parte de vídeo “{titulo}”', valor)
    if isinstance(valor, list):
        return [trocar(v, titulo) for v in valor]
    if isinstance(valor, dict):
        return {k: trocar(v, titulo) for k, v in valor.items()}
    return valor


fora = []
for arquivo in sorted((CURSO.parent / 'bibliotecas/educacao-financeira/importacao').glob('educacao-financeira-explorador-*-parte-0[12].biblioteca.json')):
    texto = arquivo.read_text(encoding='utf-8')
    manifesto = json.loads(texto)
    for atividade in manifesto['activities']:
        parte = parte_da_missao.get(atividade['key'])
        if parte and FRASE.search(json.dumps(atividade, ensure_ascii=False)):
            atividade['content'] = trocar(atividade['content'], titulos[parte])
    novo = json.dumps(manifesto, ensure_ascii=False, indent=2) + ('\n' if texto.endswith('\n') else '')
    if json.loads(novo) != json.loads(texto):
        fora.append(arquivo.relative_to(RAIZ).as_posix())
        if not CHECK:
            arquivo.write_bytes(novo.encode('utf-8'))
if CHECK and fora:
    print('Pré-requisitos fora do título atual:', *fora, sep='\n  ')
    raise SystemExit(1)
print(f'{len(fora)} fonte(s) da Vila atualizada(s).' if not CHECK else 'Pré-requisitos da Vila em dia com os títulos das partes.')
