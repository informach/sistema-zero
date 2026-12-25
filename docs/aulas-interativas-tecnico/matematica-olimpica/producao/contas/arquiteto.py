"""Segunda conta dos enunciados novos do Arquiteto: contar, buscar ou montar, sem a fórmula da solução."""
from fractions import Fraction
from itertools import combinations, combinations_with_replacement, count, permutations, product
from statistics import mean, median


def maior_pedaco(*tiras):
    """Corta de verdade: tira pedaços até acabar cada tira."""

    def serve(p, tira):
        while tira > 0:
            tira -= p
        return tira == 0

    return max(p for p in range(1, min(tiras) + 1) if all(serve(p, t) for t in tiras))


def pedacos(*tiras):
    """Anda pelas tiras emendadas e conta um pedaço a cada corte."""
    p = maior_pedaco(*tiras)
    return sum(1 for tira in tiras for _ in range(0, tira, p))


def garante(caixas, tanto):
    """Primeiro total que não dá para guardar sem nenhuma caixa chegar a `tanto`."""
    livres = {sum(c) for c in combinations_with_replacement(range(tanto), caixas)}
    return next(n for n in count(1) if n not in livres)


def lado(area):
    """Monta o quadrado em camadas em L (1, 3, 5...) até acabar com as peças."""
    n = 0
    while area > 0:
        area -= 2 * n + 1
        n += 1
    assert area == 0, 'sobrou ou faltou peça'
    return n


def outro_quadrado(area, conhecido):
    """Procura entre os inteiros o outro número que, vezes ele mesmo, dá a área."""
    (outro,) = [x for x in range(-area, area + 1) if x * x == area and x != conhecido]
    return outro


def zeros(conta):
    return [x for x in range(-50, 51) if conta(x) == 0]


def valores(conta):
    """Tabela de meio em meio, de −50 a 50: (resultado, x)."""
    return [(conta(Fraction(m, 2)), Fraction(m, 2)) for m in range(-100, 101)]


def metade_da_diagonal():
    """Distância do meio de AC até B. A, B e C ficam num círculo só, com centro nesse meio."""
    dobro = [(0, 0), (8, 0), (8, 6)]  # tudo em meias unidades
    centro = (4, 3)
    quadrados = {(x - centro[0]) ** 2 + (y - centro[1]) ** 2 for x, y in dobro}
    assert len(quadrados) == 1, 'os três cantos precisam estar à mesma distância'
    return Fraction(lado(quadrados.pop()), 2)


def dobra_os_lados(area):
    """Desenha um triângulo com essa área, dobra os lados e soma os trapézios da nova figura."""
    cantos = [(0, 0), (area, 0), (0, 2)]
    novo = [(2 * x, 2 * y) for x, y in cantos]
    volta = zip(novo, novo[1:] + novo[:1])
    return abs(sum(Fraction((b[0] - a[0]) * (a[1] + b[1]), 2) for a, b in volta))


def grupos_sem_a_dupla(pessoas):
    return sum(not {0, 1} <= set(g) for g in combinations(range(pessoas), 3))


def numeros(algarismos, repete=False):
    """Números de três algarismos. O zero não pode ficar na frente."""
    listas = product(algarismos, repeat=3) if repete else permutations(algarismos, 3)
    return sorted({100 * a + 10 * b + c for a, b, c in listas if a})


def figurinhas(passam):
    """Menor coleção em que a outra tem o triplo e as duas empatam depois da passagem."""
    return next((m, m + m + m) for m in count(1) if m + m + m - passam == m + passam)


FILA = ['★', '●', '■'] * 40


def proxima(figura, lugar):
    assert FILA[lugar - 1] == figura
    return next(k for k in count(lugar + 1) if FILA[k - 1] == figura)


def cartoes(simbolos, molduras):
    return len({(s, m) for s in range(simbolos) for m in range(molduras)})


def duplas(pessoas):
    return len({frozenset((a, b)) for a in range(pessoas) for b in range(pessoas) if a != b})


def caminhos(x, y):
    """Todos os caminhos até (x, y), cada um com os pontos por onde passa."""
    for passos in set(permutations('D' * x + 'C' * y)):
        ponto, pontos = (0, 0), {(0, 0)}
        for p in passos:
            ponto = (ponto[0] + (p == 'D'), ponto[1] + (p == 'C'))
            pontos.add(ponto)
        yield pontos


def metros_no_mapa(escala, cm):
    """Põe os centímetros de verdade em fila e fecha 1 metro a cada 100."""
    fila = sum(escala for _ in range(cm))
    metros = 0
    while fila >= 100:
        fila -= 100
        metros += 1
    assert fila == 0
    return metros


def area_do_triangulo(base, altura):
    """O que sobra do retângulo quando saem os cantos: soma de fatias finas, exata em fração."""
    fatias = 1000
    return sum(
        Fraction(base) * (1 - Fraction(2 * k + 1, 2 * fatias)) * Fraction(altura, fatias) for k in range(fatias)
    )


def turma(total, a, b, dois):
    """Põe a turma em fila: primeiro quem faz A; quem faz B começa nos `dois` do fim de A."""
    faz_a, faz_b = set(range(a)), set(range(a - dois, a - dois + b))
    assert len(faz_a & faz_b) == dois
    return faz_a, faz_b, set(range(total))


def nenhum(total, a, b, dois):
    faz_a, faz_b, todos = turma(total, a, b, dois)
    return len(todos - faz_a - faz_b)


def um_so(total, a, b, dois):
    faz_a, faz_b, _ = turma(total, a, b, dois)
    return len(faz_a ^ faz_b)


def os_dois(total, a, b, fora):
    """Testa cada tamanho do encontro até sobrar a quantidade certa de alunos de fora."""
    return next(d for d in range(min(a, b) + 1) if nenhum(total, a, b, d) == fora)


def completa(cheio, tem):
    """Quanto falta para encher: sobe de 1 em 1 até o cheio."""
    return sum(1 for _ in range(tem, cheio))


def coluna(a, b):
    """Soma de armar, da unidade para o milhar, com o vai um."""
    vai, casas = 0, []
    for x, y in zip(str(a)[::-1], str(b)[::-1]):
        vai, algarismo = divmod(int(x) + int(y) + vai, 10)
        casas.append(str(algarismo))
    return int((str(vai) if vai else '') + ''.join(casas[::-1]))


def grupos(total, tamanho):
    """Tira um grupo por vez: (grupos cheios, o que sobra)."""
    n = 0
    while total >= tamanho:
        total -= tamanho
        n += 1
    return n, total


def vans(pessoas, cabem):
    n = 0
    while pessoas > 0:
        pessoas -= cabem
        n += 1
    return n


def blocos():
    """Quantos pequenos cabem no grande, se 6 grandes cobrem os mesmos 12 pequenos."""
    return next(p for p in count(1) if sum(p for _ in range(6)) == 12)


def ponto(n):
    return f'{n:,}'.replace(',', '.')


AREA = (
    'Dois triângulos são semelhantes: têm a mesma forma. Os lados do maior são o dobro dos lados do menor. '
    'O menor tem área {}. Qual é a área do maior?'
)
SEM_A_DUPLA = 'Entre {} pessoas, quantos grupos de 3 dá para formar sem que A e B fiquem no mesmo grupo?'
CARTAO = (
    'Um cartão tem 1 símbolo e 1 moldura. Há {} símbolos e {} molduras. Quantos cartões diferentes dá para fazer?'
)
MAPA = (
    'Um mapa tem escala 1 : {0}. Cada 1 cm do mapa vale {0} cm de verdade. Quantos metros são 3 cm do mapa?'
)
CAIXA = 'Uma caixa aguenta {} kg. Já tem {} g dentro. Quantos gramas ainda cabem?'
QUOCIENTE = 'Quantos grupos inteiros de 7 cabem em {0}? Esse número é o quociente de {0} ÷ 7.'

REFERENCIAS = {
    # Divisão em partes iguais e garantia
    'Você tem uma tira de 12 cm e outra de 18 cm. Quer cortar as duas em pedaços iguais, sem sobra. '
    'Qual é o maior pedaço possível, em cm?': lambda: maior_pedaco(12, 18),
    'Agora as tiras têm 18 cm e 27 cm. Qual é o maior pedaço que corta as duas em partes iguais, sem sobra, em cm?': (
        lambda: maior_pedaco(18, 27)
    ),
    'Você corta uma tira de 24 cm e outra de 36 cm no maior pedaço que serve nas duas, sem sobra. '
    'Quantos pedaços ficam ao todo?': lambda: pedacos(24, 36),
    'Agora são só 2 caixas. Quantas peças garantem que alguma caixa fica com pelo menos 5?': lambda: garante(2, 5),
    'Você põe peças em 4 caixas, sem escolher a caixa. '
    'Quantas peças garantem que alguma caixa fica com pelo menos 3?': lambda: garante(4, 3),
    # Quadrados, raízes e curvas
    'Um quadrado tem área de 36 cm². Quanto mede o lado, em cm?': lambda: lado(36),
    'Um valor que resolve x² = 9 é o 3. Qual é o outro?': lambda: outro_quadrado(9, 3),
    'Quanto é √(16 + 9)?': lambda: lado(sum(1 for _ in range(16)) + sum(1 for _ in range(9))),
    'Qual é o menor valor que (x − 2)² + 5 pode ter?': lambda: min(valores(lambda x: (x - 2) ** 2 + 5))[0],
    'Com que valor de x a conta (x − 3)² + 6 dá o menor resultado?': lambda: min(
        valores(lambda x: (x - 3) ** 2 + 6)
    )[1],
    'As raízes de x² − 10x + 24 são os valores de x que fazem a conta dar 0. São duas. Qual é a maior?': lambda: max(
        zeros(lambda x: x * x - 10 * x + 24)
    ),
    'Para x = 2, a conta x² − 7x + 10 dá 0. Que outro valor de x também dá 0?': lambda: next(
        x for x in zeros(lambda x: x * x - 7 * x + 10) if x != 2
    ),
    # Figuras
    'Os pontos A (0, 0), B (4, 0) e C (4, 3) formam um triângulo. O ponto médio M fica bem no meio de AC. '
    'Qual é a distância de M até B?': metade_da_diagonal,
    **{AREA.format(a): lambda a=a: dobra_os_lados(a) for a in (18, 6, 9, 12)},
    'Um retângulo tem base 8 e altura 6. Um triângulo tem a mesma base e a mesma altura. '
    'Qual é a área do triângulo?': lambda: area_do_triangulo(8, 6),
    # Contagem
    **{SEM_A_DUPLA.format(n): lambda n=n: grupos_sem_a_dupla(n) for n in (6, 8)},
    'Use os algarismos 0, 2 e 3, sem repetir. Quantos números de três algarismos dá para formar?': lambda: len(
        numeros((0, 2, 3))
    ),
    'Use 0, 3 e 4, sem repetir, para formar números de três algarismos. Quantos deles são pares?': lambda: sum(
        n % 2 == 0 for n in numeros((0, 3, 4))
    ),
    'Use 0, 4 e 5. Agora pode repetir. Quantos números de três algarismos dá para formar?': lambda: len(
        numeros((0, 4, 5), repete=True)
    ),
    **{CARTAO.format(s, m): lambda s=s, m=m: cartoes(s, m) for s, m in ((6, 4), (2, 5), (3, 6), (4, 3))},
    'Monte códigos de 2 letras diferentes com A, B, C e D. AB e BA são códigos diferentes. '
    'Quantos códigos dá para montar?': lambda: len(set(permutations('ABCD', 2))),
    'Entre 5 pessoas, quantas duplas diferentes dá para formar? A dupla A e B é a mesma que B e A.': lambda: duplas(5),
    'Seis colegas jogam damas. Cada um joga uma vez com cada um dos outros. Quantas partidas acontecem?': (
        lambda: duplas(6)
    ),
    'Em uma malha, saia de (0, 0) e chegue a (2, 2), só para a direita ou para cima. '
    'Quantos caminhos passam por (1, 1)?': lambda: sum((1, 1) in c for c in caminhos(2, 2)),
    'Em uma malha, saia de (0, 0) e chegue a (3, 2), só para a direita ou para cima. '
    'Quantos caminhos não passam por (2, 1)?': lambda: sum((2, 1) not in c for c in caminhos(3, 2)),
    # Média e mediana
    'As medidas são 2, 4 e 9, e a média é 5. Entra uma medida bem maior: 102. Qual é a nova média?': lambda: mean(
        [Fraction(x) for x in (2, 4, 9, 102)]
    ),
    'As medidas são 3, 5 e 10, e a mediana é 5, o valor do meio. Entra o 103. Qual é a nova mediana?': lambda: median(
        [3, 5, 10, 103]
    ),
    'As medidas são 4, 6 e 11. Depois entra o 104. Quanto a média aumentou?': lambda: (
        mean([Fraction(x) for x in (4, 6, 11, 104)]) - mean([Fraction(x) for x in (4, 6, 11)])
    ),
    # Coleções, filas e turmas
    'Debinha tem o triplo das figurinhas de Dedé. Se ela der 2 a ele, os dois ficam com a mesma quantidade. '
    'Quantas Dedé tem?': lambda: figurinhas(2)[0],
    'Debinha tem o triplo das figurinhas de Dedé. Se ela der 4 a ele, os dois ficam com a mesma quantidade. '
    'Quantas Debinha tem?': lambda: figurinhas(4)[1],
    'O padrão ★ ● ■ se repete sem parar. Na posição 43 há uma ★. Em que posição aparece a próxima ★?': (
        lambda: proxima('★', 43)
    ),
    'O padrão ★ ● ■ se repete sem parar. Na posição 44 há um ●. '
    'Quantos ● há da posição 44 até a 60, contando com ele?': lambda: FILA[43:60].count('●'),
    'Em uma turma de 19 alunos, 9 jogam xadrez, 11 jogam damas e 3 jogam os dois. Quantos não jogam nenhum?': (
        lambda: nenhum(19, 9, 11, 3)
    ),
    'Em uma turma de 21 alunos, 10 jogam xadrez, 12 jogam damas e 3 jogam os dois. Quantos jogam um jogo só?': (
        lambda: um_so(21, 10, 12, 3)
    ),
    'Em uma turma de 19 alunos, 11 jogam xadrez, 9 jogam damas e 2 não jogam nenhum. Quantos jogam os dois?': (
        lambda: os_dois(19, 11, 9, 2)
    ),
    # Medidas e contas
    **{MAPA.format(ponto(e)): lambda e=e: metros_no_mapa(e, 3) for e in (6000, 2000, 3000, 4000)},
    **{CAIXA.format(k, ponto(g)): lambda k=k, g=g: completa(1000 * k, g) for k, g in (
        (6, 5650), (2, 1650), (3, 2650), (4, 3650)
    )},
    'Uma fita mede 12 blocos pequenos. A mesma fita mede 6 blocos grandes. '
    'Um bloco grande vale quantos pequenos?': blocos,
    **{f'Quanto é {ponto(a)} + {ponto(b)}?': lambda a=a, b=b: coluna(a, b) for a, b in (
        (1267, 2348), (1227, 2358), (1237, 2368), (1247, 2338)
    )},
    **{f'Quanto é {ponto(a)} − {ponto(b)}?': lambda a=a, b=b: completa(a, b) for a, b in (
        (4006, 1746), (4002, 1756), (4003, 1766), (4004, 1736)
    )},
    'A fila repete estrela, círculo, quadrado. Nas 44 primeiras figuras, quantos círculos há?': (
        lambda: ''.join('ECQ' for _ in range(44))[:44].count('C')
    ),
    'Qual é o maior resto possível em uma divisão por 6?': lambda: max(grupos(n, 6)[1] for n in range(200)),
    **{QUOCIENTE.format(ponto(n)): lambda n=n: grupos(n, 7)[0] for n in (1124, 1045, 1066, 1083)},
    **{f'Dividindo {ponto(n)} por 7, quanto sobra?': lambda n=n: grupos(n, 7)[1] for n in (1124, 1045, 1066, 1083)},
    'Há 1.234 passageiros, e cada van leva 7. Quantas vans são precisas para ninguém ficar de fora?': (
        lambda: vans(1234, 7)
    ),
}
