"""Confere os cadernos editados do Inventor sem regenerar a narração ou as cenas."""
from simuladores.compor import BASE, RAIZ, demonstracoes, ler, so_fala


def exigir(condicao, arquivo, detalhe):
    if not condicao:
        raise ValueError(f'{arquivo}: {detalhe}')


def conferir_aula(arquivo, numero, clipes):
    pacote = ler(arquivo)
    curso = arquivo.parent.name
    manifesto = BASE / pacote['manifesto']
    exigir(manifesto.parent == BASE/'cursos'/curso and manifesto.name.endswith('.manifesto.json'),
           arquivo, 'manifesto de outra coleção')
    doc = ler(manifesto)
    exigir(pacote['aula'] == numero and pacote['titulo'] == doc['title'], arquivo, 'aula ou título')
    exigir(pacote['pausaEntrePartesS'] == 3 and pacote['praticarDepoisDaParte'] == 2,
           arquivo, 'corte ou posição da prática')
    partes = pacote['partes']
    exigir([p['cena']['clipe'] for p in partes] == clipes, arquivo, 'ordem dos clipes')
    for parte in partes:
        cena = parte['cena']
        voz = so_fala(parte['voz'])
        exigir(cena['aula'] == numero and voz and cena['planos'] and cena['eventos'],
               arquivo, 'cena incompleta ou de outra aula')
        for item in cena['planos'] + cena['eventos']:
            ancora = so_fala(item['ancora'])
            exigir(ancora and ancora in voz, arquivo, f'âncora ausente em {cena["clipe"]}: {ancora}')

    missoes, exemplos = demonstracoes(doc)
    exigir(1 <= len(missoes) == len(exemplos) <= 2, arquivo, 'demonstrações incompletas')
    cena = partes[1]['cena']
    fala = so_fala(partes[1]['voz'])
    for missao, exemplo in zip(missoes, exemplos, strict=True):
        alvo = 'computador-' + missao['interaction']['config']['id']
        exigir(alvo in cena['objetos'] and so_fala(exemplo) in fala, arquivo, alvo)
        for chave in ('planos', 'eventos'):
            marcacoes = [e for e in cena[chave] if e.get('alvo') == alvo]
            exigir(len(marcacoes) == 1 and so_fala(marcacoes[0]['ancora']) in so_fala(exemplo),
                   arquivo, f'{chave} da demonstração de {alvo}')
    return manifesto, len(missoes)


def conferir(nome, aulas, total):
    pasta = BASE/'producao'/nome
    clipes = ler(RAIZ/nome/'producao-flat2d/cenas.json')['clipes']
    arquivos = sorted(pasta.glob('aula-*.json'))
    exigir(len(arquivos) == aulas, pasta, 'quantidade de aulas')
    praticas = 0
    origens = set()
    for numero, arquivo in enumerate(arquivos, 1):
        ids = [c['clipe'] for c in clipes if c['aula'] == numero]
        manifesto, quantidade = conferir_aula(arquivo, numero, ids)
        origens.add(manifesto)
        praticas += quantidade
    exigir(len(origens) == aulas and origens == set((BASE/'cursos'/nome).glob('*.manifesto.json')),
           pasta, 'manifesto repetido ou sem caderno')
    exigir(praticas == total, pasta, 'quantidade de práticas')
    print(nome, aulas, 'aulas,', len(clipes), 'clipes e', praticas, 'demonstrações')


if __name__ == '__main__':
    conferir('computacao', 15, 16)
    conferir('educacao-financeira', 13, 21)
    conferir('matematica-olimpica', 32, 40)
