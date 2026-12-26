"""Prática após os vídeos, com dois momentos ou com um terceiro (o desafio), nos cursos de Faísca, Explorador, Construtor, Inventor, Arquiteto, Visionário e Realizador."""
import json
import sys
from copy import deepcopy
from projeto import TARGETS

NOMES = (('como-no-video', 'Como no vídeo'), ('outro-caso', 'Agora outro caso'), ('desafio', 'Agora um desafio'))


def ler(nome, band):
    return json.loads((TARGETS[band] / 'roteiros' / nome).read_text(encoding='utf-8'))


def incluir_pratica(manifesto, numero, band='faisca'):
    aula = ler('faca-voce.json', band)[numero - 1]
    momentos = []
    if not 2 <= len(aula['casos']) <= len(NOMES):
        raise ValueError(f'aula {numero}: a prática tem dois ou três momentos')
    for (chave, titulo), caso in zip(NOMES, aula['casos']):
        dados = dict(mechanic={'faisca': 'aula_financas', 'explorador': 'aula_exp_financas', 'construtor': 'aula_ct_financas', 'inventor': 'aula_ct_financas', 'arquiteto': 'aula_ct_financas', 'visionario': 'aula_ct_financas', 'realizador': 'aula_ct_financas'}[band], cena=caso['cena'])
        solucao = {k: caso[k] for k in ('inicio', 'fim', 'previsao', 'revisao', 'variacao', 'ajuste', 'excesso', 'tente', 'explanation') if k in caso}
        rodada = dict(version=1, kind='faisca_game', prompt=caso['prompt'], hints=caso['hints'],
                      config=dict(**dados, depois=caso['depois'], **caso.get('config', {})), solution=dict(**dados, **solucao))
        momentos.append(dict(key=chave, title=titulo, rever=caso['rever'], interaction=rodada))
    chave = 'faca-voce'
    remover = ['ponte-1', 'ponte-2']
    if band == 'realizador':
        remover += ['faca-voce-explorar', 'faca-voce-aplicar']
    if band == 'faisca' and numero == 1:
        remover.append('consulta')
    manifesto['retireBlockKeys'] = remover
    # A ponte de um terceiro vídeo nunca foi publicada: sai do manifesto sem precisar de aposentadoria.
    fora = remover + [chave] + [b['key'] for b in manifesto['blocks'] if b['key'].startswith('ponte-')]
    manifesto['blocks'] = [b for b in manifesto['blocks'] if b['key'] not in fora]
    manifesto['sections'] = [s for s in manifesto['sections'] if s['key'] != chave]
    for secao in manifesto['sections']:
        secao['blockKeys'] = [k for k in secao['blockKeys'] if k not in fora]
    conteudo = dict(kind='interactive', title='Faça você', instructions='Use o quadro e teste sua ideia. Você pode ouvir ou pedir uma dica.' if band != 'faisca' else 'Brinque com Debinha. Você pode tocar ou pedir uma dica.',
                    hints=[], required=True, activity=dict(type='faisca-game', momentos=momentos))
    if band == 'inventor':
        conteudo['instructions'] = 'Faça uma previsão, teste no quadro e explique o resultado. A previsão não vale nota.'
    if band == 'arquiteto':
        conteudo['instructions'] = 'Registre sua previsão, confira os dados e teste uma mudança. Justifique a conclusão. A previsão inicial é livre.'
    if band == 'visionario':
        conteudo['instructions'] = 'Faça uma previsão livre e teste os dados. Calcule o efeito de uma mudança e justifique a decisão. Use a calculadora se quiser.'
    if band == 'realizador':
        conteudo['instructions'] = 'Teste uma previsão, confira o quadro e calcule o efeito de uma mudança. Consulte o exemplo e a calculadora quando quiser. Use apenas os dados do caso.'
    manifesto['blocks'].append(dict(key=chave, content=conteudo))
    manifesto['sections'].append(dict(key=chave, title='Faça você', objective=aula['objetivo'],
        intent='application', blockKeys=[chave], workspaceKey=None, externalTool=None, pendingMedia=[],
        completion=dict(version=1, blockIds=[chave])))


def falas_da_tela(aulas):
    """O que o Ouvir das peças e da legenda diz (aula-exp-financas.tsx): nomes, respostas e o próximo passo."""
    falas = ['Toque num cartão e depois no grupo dele.', 'Toque no grupo para colocar o cartão.',
             'Toque ou arraste. Para devolver, toque de novo.', 'Compare os valores e toque na sua resposta.']
    for aula in aulas:
        for caso in aula['casos']:
            config, painel = caso['config'], caso['config']['painel']
            if painel['tipo'] == 'quadro':
                falas.extend(f'Toque em {nome} para abrir a próxima coluna.' for nome in painel['colunas'][1:])
            falas.extend([*painel.get('itens', []), *painel.get('opcoes', []), *config['respostas']])
    return falas


def gerar(conferir, band):
    aulas = ler('faca-voce.json', band)
    falas = []
    for i, (_, pratica) in enumerate(zip(ler('curso.json', band)['lessons'], aulas, strict=True), 1):
        arquivo = TARGETS[band] / 'nativo' / f'aula-{i}.manifesto.json'
        original = json.loads(arquivo.read_text(encoding='utf-8'))
        novo = deepcopy(original)
        incluir_pratica(novo, i, band)
        if conferir and original != novo:
            raise ValueError(f'Atualize {arquivo}')
        if not conferir:
            arquivo.write_text(json.dumps(novo, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        for c in pratica['casos']:
            if band == 'realizador':
                falas.append(c['config']['apoio'])
            if band in ('visionario', 'realizador'):
                rev = c['config']['revisao']
                falas.extend([c['variacao'],rev['pergunta'],rev['modelo']])
            if band == 'arquiteto':
                rev = c['config']['revisao']
                falas.append(c['variacao'])
                falas.extend([rev['pergunta'], ' ou '.join(rev['opcoes']) + '.'])
            if band in ('inventor', 'arquiteto', 'visionario', 'realizador'):
                prev = c['config']['previsao']
                falas.extend([prev['pergunta'], ' ou '.join(prev['opcoes']) + '.'])
            if band != 'faisca':
                falas.extend(c['config']['leituras'])
                falas.extend(c['config']['painel'].get('narracao', []))
            falas.extend([c['prompt'], *c['hints'], c['rever'], c['ajuste'], *([c['excesso']] if 'excesso' in c else []),
                          c['depois'], c['tente'], c['explanation']])
    if band == 'explorador':
        falas.extend(falas_da_tela(aulas))
    voz = TARGETS[band] / 'vozes' / f'aulas-{band}.elevenlabs.txt'
    texto = '\n\n'.join(dict.fromkeys(falas)) + '\n'
    if conferir and texto != voz.read_text(encoding='utf-8'):
        raise ValueError(f'Atualize {voz}')
    if not conferir:
        voz.write_text(texto, encoding='utf-8')


if __name__ == '__main__':
    gerar('--check' in sys.argv, 'realizador' if '--realizador' in sys.argv else 'visionario' if '--visionario' in sys.argv else 'arquiteto' if '--arquiteto' in sys.argv else 'inventor' if '--inventor' in sys.argv else 'construtor' if '--construtor' in sys.argv else 'explorador' if '--explorador' in sys.argv else 'faisca')
