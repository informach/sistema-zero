"""Monta os três cadernos de gravação sem editar as fontes dos 138 clipes."""
import argparse
import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parent
RAIZ = BASE.parent


def texto(p):
    return p.read_text(encoding='utf-8-sig')


def ler(p):
    return json.loads(texto(p))


def so_fala(s):
    return ' '.join(re.sub(r'\[.*?\]', ' ', s).split())


def vozes(curso):
    if curso.name == 'matematica-olimpica':
        return [z.strip() for p in sorted((curso/'aulas').glob('*.elevenlabs.txt'))
                for z in texto(p).split('[long pause]') if z.strip()]
    if curso.name == 'educacao-financeira':
        return [z['script'] for a in ler(curso/'roteiros/curso.json')['lessons'] for z in a['parts']]
    return [z.strip() for z in texto(curso/'vozes/aulas-inventor.elevenlabs.txt').split('[long pause]') if z.strip()]


# O convite nomeia também o último laboratório obrigatório de cada aula.
FECHOS = (
    'No laboratório, mude a carga e observe qual resposta muda.',
    'Por fim, teste a garra numa pista diferente.',
    'No fluxograma, teste também o valor exato do limite.',
    'Depois, monte o cálculo no fluxograma e teste mais de uma rota.',
    'Use o fluxograma para conferir quem ficou com a mesma carga.',
    'No fluxograma, experimente sua rotina com entradas diferentes.',
    'Na rede simulada, descubra por onde a mensagem ainda consegue passar.',
    'Por fim, teste outra entrega de pacotes no simulador.',
    'No computador da missão, recupere o arquivo da nuvem e faça uma cópia para editar.',
    'No simulador, teste o que acontece ao fechar o gravador.',
    'No grupo simulado, proteja quem foi alvo da piada sem espalhar a imagem.',
    'No simulador, compare o que vai para o descarte em cada escolha.',
    'Pesquise os relatórios no navegador da missão e confira o gráfico na planilha.',
    'Teste a corrida e guarde a meta que você escolheu. Ela vai virar uma instrução na próxima aula.',
    'Por fim, escreva a sua instrução, teste a página e publique no mural simulado.',
)


def demonstracoes(doc):
    bloco = next(b for b in doc['blocks'] if b['key'] == 'faca-voce')
    missoes = bloco['content']['activity']['momentos'][2:]
    video = next(b['plannedVideo'] for b in reversed(doc['blocks'][:doc['blocks'].index(bloco)]) if 'plannedVideo' in b)
    adicionais = re.findall(r'Reserve os dados do desafio para a tentativa individual\.\n([^\n]+)', video)
    return missoes, adicionais


def montar(curso, numero, clipe, fala, doc):
    missoes, adicionais = demonstracoes(doc)
    if len(adicionais) != len(missoes) or not adicionais:
        raise ValueError(f'{curso} {numero} sem demonstração correspondente')
    if curso.name == 'educacao-financeira':
        pos = fala.rindex('\n\n', 0, fala.rindex('\n\n'))
    else:
        pos = fala.index('[upbeat, encouraging voice] Agora é a sua vez')
    antes, depois = fala[:pos].strip(), fala[pos:].strip()
    marcacao = '' if curso.name == 'educacao-financeira' else '[engaging, energetic, conversational voice] '
    trecho = marcacao + ' '.join(adicionais)
    if curso.name == 'computacao':
        depois += ' ' + FECHOS[numero-1]
    para_gravar = '\n\n'.join((antes, trecho, depois))
    # O plano e a fala de retorno ao desafio original continuam juntos.
    for chave in ('planos', 'eventos'):
        itens = clipe[chave]
        ponto = next((i for i, item in enumerate(itens)
                      if so_fala(item['ancora']) in so_fala(depois)
                      and so_fala(item['ancora']) not in so_fala(antes)), len(itens))
        if ponto == len(itens):
            itens.append({'ancora':so_fala(depois).split('.')[0], **{k:v for k,v in itens[-1].items() if k!='ancora'}})
        for i, (momento, exemplo) in enumerate(zip(missoes, adicionais, strict=True)):
            config = momento['interaction']['config']
            alvo = 'computador-' + config['id']
            if alvo not in clipe['objetos']:
                clipe['objetos'].append(alvo)
            ancora = exemplo.split('.')[0]
            if chave == 'planos':
                novo = dict(ancora=ancora, plano='detalhe', alvo=alvo)
            else:
                novo = dict(ancora=ancora, alvo=alvo, mecanismo='aparecer',
                            detalhe=f"Abrir {config['apps'][0]} na mesa do Inventor. Mostrar {config['title']}. "
                            f"Demonstrar com outros dados. {exemplo} Deixar o efeito visível antes de voltar ao primeiro desafio.")
            itens.insert(ponto+i, novo)
    clipe['duracaoEstimadaS'] += round((len(so_fala(para_gravar).split()) - len(so_fala(fala).split())) / 2.3)
    return para_gravar


def compor(conferir, destino=BASE/'producao'):
    for nome, total in [('computacao',15), ('educacao-financeira',13), ('matematica-olimpica',32)]:
        curso = RAIZ/nome
        base = ler(curso/'producao-flat2d/cenas.json')
        todos = vozes(curso)
        if len(todos) != len(base['clipes']):
            raise ValueError(f'{nome} tem falas divergentes')
        documentos = {int(re.search(r'\d+', p.name)[0]):p for p in (BASE/'cursos'/nome).glob('*.manifesto.json')}
        saida = destino/nome
        if not conferir:
            saida.mkdir(parents=True, exist_ok=True)
        for numero in range(1, total+1):
            caminho = documentos[numero]
            doc = ler(caminho)
            cenas = [cl for cl in base['clipes'] if cl['aula']==numero]
            falas = [f for cl,f in zip(base['clipes'], todos, strict=True) if cl['aula']==numero]
            falas[1] = montar(curso, numero, cenas[1], falas[1], doc)
            for cl, fala in zip(cenas, falas, strict=True):
                for evento in cl['planos']+cl['eventos']:
                    if evento.get('alvo','').startswith('computador-') and evento['ancora'] not in so_fala(fala):
                        raise ValueError(f"Âncora ausente em {cl['clipe']}")
            # Um arquivo por aula. A terceira parte, quando existe, continua após a atividade.
            pacote = dict(aula=numero, titulo=doc['title'], manifesto=caminho.relative_to(BASE).as_posix(),
                          pausaEntrePartesS=3, praticarDepoisDaParte=2, partes=[
                              dict(voz=fala, cena=cl) for fala,cl in zip(falas,cenas,strict=True)])
            alvo = saida/f'aula-{numero:02}.json'
            if conferir:
                if ler(alvo)!=pacote:
                    raise ValueError(f'Atualize {alvo} com compor.py')
            else:
                alvo.write_text(json.dumps(pacote, indent=2, ensure_ascii=False)+'\n', encoding='utf8', newline='\n')
        print(nome, total, 'aulas e',len(todos),'partes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    parser.add_argument('--destino', type=Path, default=BASE/'producao',
                        help='Pasta de saída ou de comparação para --check')
    args = parser.parse_args()
    compor(args.check, args.destino)
