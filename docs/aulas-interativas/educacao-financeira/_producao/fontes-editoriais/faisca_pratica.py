"""Prática das seis aulas, depois dos dois vídeos. Gera apenas as aulas da Faísca."""
import json
import sys
from copy import deepcopy
from projeto import TARGETS

PASTA = TARGETS['faisca']
NOMES = (('como-no-video', 'Como no vídeo'), ('outro-caso', 'Agora outro caso'))


def ler(nome):
    return json.loads((PASTA / 'roteiros' / nome).read_text(encoding='utf-8'))


def incluir_pratica(manifesto, numero):
    aula = ler('faca-voce.json')[numero - 1]
    momentos = []
    for (chave, titulo), caso in zip(NOMES, aula['casos'], strict=True):
        dados = dict(mechanic='aula_financas', cena=caso['cena'])
        solucao = {k: caso[k] for k in ('inicio', 'fim', 'ajuste', 'excesso', 'tente', 'explanation') if k in caso}
        rodada = dict(version=1, kind='faisca_game', prompt=caso['prompt'], hints=caso['hints'],
                      config=dict(**dados, depois=caso['depois']), solution=dict(**dados, **solucao))
        momentos.append(dict(key=chave, title=titulo, rever=caso['rever'], interaction=rodada))
    chave = 'faca-voce'
    remover = ['ponte-1', 'ponte-2']
    manifesto['retireBlockKeys'] = remover
    manifesto['blocks'] = [b for b in manifesto['blocks'] if b['key'] not in remover + [chave]]
    manifesto['sections'] = [s for s in manifesto['sections'] if s['key'] != chave]
    for secao in manifesto['sections']:
        secao['blockKeys'] = [k for k in secao['blockKeys'] if k not in remover]
    conteudo = dict(kind='interactive', title='Faça você', instructions='Brinque com Debinha. Você pode tocar ou pedir uma dica.',
                    hints=[], required=True, activity=dict(type='faisca-game', momentos=momentos))
    manifesto['blocks'].append(dict(key=chave, content=conteudo))
    manifesto['sections'].append(dict(key=chave, title='Faça você', objective=aula['objetivo'],
        intent='application', blockKeys=[chave], workspaceKey=None, externalTool=None, pendingMedia=[],
        completion=dict(version=1, blockIds=[chave])))


def gerar(conferir):
    aulas = ler('faca-voce.json')
    falas = []
    for i, (_, pratica) in enumerate(zip(ler('curso.json')['lessons'], aulas, strict=True), 1):
        arquivo = PASTA / 'nativo' / f'aula-{i}.manifesto.json'
        original = json.loads(arquivo.read_text(encoding='utf-8'))
        novo = deepcopy(original)
        incluir_pratica(novo, i)
        if conferir and original != novo:
            raise ValueError(f'Atualize {arquivo}')
        if not conferir:
            arquivo.write_text(json.dumps(novo, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        for c in pratica['casos']:
            falas.extend([c['prompt'], *c['hints'], c['rever'], c['ajuste'], *([c['excesso']] if 'excesso' in c else []),
                          c['depois'], c['tente'], c['explanation']])
    voz = PASTA / 'vozes' / 'aulas-faisca.elevenlabs.txt'
    texto = '\n\n'.join(dict.fromkeys(falas)) + '\n'
    if conferir and texto != voz.read_text(encoding='utf-8'):
        raise ValueError(f'Atualize {voz}')
    if not conferir:
        voz.write_text(texto, encoding='utf-8')


if __name__ == '__main__':
    gerar('--check' in sys.argv)
