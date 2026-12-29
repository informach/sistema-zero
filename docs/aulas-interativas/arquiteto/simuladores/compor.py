"""Monta os três cadernos de gravação sem editar as fontes dos 156 clipes."""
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
        return [z['audioScript'] for a in ler(curso/'roteiros/curso.json')['lessons'] for z in a['parts']]
    return [z.strip() for z in texto(curso/'vozes/aulas-arquiteto.elevenlabs.txt').split('[long pause]') if z.strip()]


def montar(curso, numero, clipe, fala, doc):
    bloco = next(b for b in doc['blocks'] if b['key'] == 'faca-voce')
    missoes = bloco['content']['activity']['momentos'][2:]
    video = next(b['plannedVideo'] for b in reversed(doc['blocks'][:doc['blocks'].index(bloco)]) if 'plannedVideo' in b)
    adicionais = re.findall(r'Reserve os dados do desafio para a tentativa individual\.\n([^\n]+)', video)
    if len(adicionais) != len(missoes):
        raise ValueError(f'{curso} {numero} sem demonstração correspondente')
    sondagem = curso.name == 'matematica-olimpica' and numero in (1, 36, 37, 38)
    if sondagem:
        chamada = 'Depois da previsão, você pode resolver o desafio de entrada diretamente ou praticar por etapas no quadro. Nos dois caminhos, confira a solução do colega.'
        fala += ' ' + chamada
        clipe['planos'].append(dict(ancora=chamada, plano='detalhe'))
        clipe['eventos'].append(dict(ancora=chamada, alvo='helena', pose='apresentar'))
        clipe['duracaoEstimadaS'] += round(len(chamada.split()) / 2.3)
    if not adicionais:
        return fala
    if curso.name == 'educacao-financeira':
        pos = fala.rindex('\n\n', 0, fala.rindex('\n\n'))
    else:
        pos = fala.index('[upbeat, encouraging voice] Agora é a sua vez')
    antes, depois = fala[:pos].strip(), fala[pos:].strip()
    trecho = '[engaging, energetic, conversational voice] ' + ' Agora vamos testar uma segunda ideia. '.join(adicionais)
    config = missoes[-1]['interaction']['config']
    if config.get('write'):
        convite = 'No editor de texto, revise sua proposta e salve o documento.'
    elif config.get('lab'):
        aplicativo = config['apps'][0]
        convite = f'No desafio de {aplicativo}, registre duas versões e explique o que mudou.'
    elif isinstance(config.get('workshop'), dict):
        convite = 'Para terminar, teste sua encomenda na Oficina de Ideias e confira o prazo e o caixa.'
    elif config.get('flow'):
        convite = 'Por fim, monte a regra no fluxograma e confira todas as entradas.'
    elif config.get('workshop'):
        convite = 'No último desafio, varie os controles no simulador e compare os testes.'
    else:
        convite = 'Para terminar, investigue os avisos no navegador da atividade e cite as fontes.'
    depois += ' ' + convite
    para_gravar = '\n\n'.join((antes, trecho, depois))
    # O plano e a fala de retorno ao desafio original continuam juntos.
    for chave in ('planos', 'eventos'):
        itens = clipe[chave]
        ponto = next((i for i, item in enumerate(itens)
                      if so_fala(item['ancora']) in so_fala(depois)
                      and so_fala(item['ancora']) not in so_fala(antes)), len(itens))
        if ponto == len(itens):
            ancora = re.split(r'[.?!:]', so_fala(depois))[0]
            volta = dict(plano='medio-da-professora') if chave == 'planos' else dict(alvo='helena', pose='apresentar')
            itens.append(dict(ancora=ancora, **volta))
        for i, (momento, exemplo) in enumerate(zip(missoes, adicionais, strict=True)):
            config = momento['interaction']['config']
            alvo = 'computador-' + config['id']
            if alvo not in clipe['objetos']:
                clipe['objetos'].append(alvo)
            ancora = exemplo.split('.')[0]
            if chave == 'planos':
                novo = dict(ancora=ancora, plano='detalhe', alvo=alvo)
            else:
                acoes = ' '.join(p['say'] for p in config.get('steps', [])[:2])
                detalhe = (f"Abrir {config['apps'][0]} na mesa do Arquiteto. Mostrar {config['title']}. "
                           f"Enquadrar o controle da demonstração e executar um exemplo diferente da tarefa. "
                           f"Referência de operação para a equipe, sem narrar o gabarito — {acoes} ")
                if config.get('lab'):
                    detalhe += 'Registrar a versão, mudar um parâmetro e mostrar os resultados lado a lado em Minhas versões. '
                if config.get('flow'):
                    detalhe += 'Mostrar a entrada, seguir as setas com Um passo e manter a saída e o estado visíveis. '
                if config.get('treinoLivre'):
                    detalhe += 'Indicar o treino de digitação como opcional. '
                if config.get('montagemLivre'):
                    detalhe += 'Abrir a Oficina de peças e alternar a vista para conferir uma camada escondida. '
                novo = dict(ancora=ancora, alvo=alvo, mecanismo='aparecer',
                            detalhe=detalhe + 'Manter o efeito visível até terminar antes de mudar a cena.')
            itens.insert(ponto+i, novo)
    clipe['planos'].append(dict(ancora=convite, plano='conjunto'))
    clipe['eventos'].append(dict(ancora=convite, alvo='helena', pose='apresentar'))
    clipe['terminaEm'] = 'Casos na ordem de execução, com a primeira tarefa em destaque. O computador fica por último.'
    clipe['duracaoEstimadaS'] += round((len(so_fala(para_gravar).split()) - len(so_fala(fala).split())) / 2.3)
    return para_gravar


def condicoes_do_exemplo(numero, falas, cenas):
    # As âncoras da locução original permanecem válidas. A regra ganha contexto no mesmo plano.
    notas = {
        10: ('o mesmo dia do mês em que o dinheiro entrou.',
             'Isso vale para o exemplo do dia quinze. Para depósitos dos dias vinte e nove, trinta ou trinta e um, a contagem começa no primeiro dia do mês seguinte. Os valores e as taxas aqui são hipóteses de estudo.'),
        11: ('Grupo é o detalhe que mais engana.',
             'Na garantia ordinária do FGC há também um teto total de um milhão de reais a cada quatro anos. Vamos supor que a pessoa ainda não usou essa cobertura.'),
    }
    if numero not in notas:
        return
    ancora, frase = notas[numero]
    indice = next(i for i, voz in enumerate(falas) if ancora in voz)
    falas[indice] = falas[indice].replace(ancora, ancora + ' ' + frase, 1)
    cenas[indice]['duracaoEstimadaS'] += round(len(frase.split()) / 2.3)


def compor(conferir):
    for nome, total in [('computacao',15), ('educacao-financeira',14), ('matematica-olimpica',38)]:
        curso = RAIZ/nome
        base = ler(curso/'producao-flat2d/cenas.json')
        todos = vozes(curso)
        if len(todos) != len(base['clipes']):
            raise ValueError(f'{nome} tem falas divergentes')
        documentos = {int(re.search(r'\d+', p.name)[0]):p for p in (BASE/'cursos'/nome).glob('*.manifesto.json')}
        saida = BASE/'producao'/nome
        if not conferir:
            saida.mkdir(parents=True, exist_ok=True)
        for numero in range(1, total+1):
            caminho = documentos[numero]
            doc = ler(caminho)
            cenas = [cl for cl in base['clipes'] if cl['aula']==numero]
            falas = [f for cl,f in zip(base['clipes'], todos, strict=True) if cl['aula']==numero]
            if nome == 'educacao-financeira':
                condicoes_do_exemplo(numero, falas, cenas)
            falas[1] = montar(curso, numero, cenas[1], falas[1], doc)
            for cl, fala in zip(cenas, falas, strict=True):
                texto_falado = so_fala(fala)
                for trilha in ('planos', 'eventos'):
                    anterior = -1
                    for evento in cl[trilha]:
                        ancora = so_fala(evento['ancora'])
                        indice = texto_falado.find(ancora)
                        if indice < anterior or texto_falado.count(ancora) != 1:
                            raise ValueError(f"Âncora fora de ordem, ausente ou ambígua em {cl['clipe']}: {ancora}")
                        anterior = indice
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
    compor(parser.parse_args().check)
