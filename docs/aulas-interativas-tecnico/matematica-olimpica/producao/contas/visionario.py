"""Segunda conta dos enunciados novos do Visionário: contar, buscar ou montar, sem a fórmula da solução."""
from datetime import date, timedelta
from fractions import Fraction
from itertools import combinations, combinations_with_replacement, count, permutations, product
from math import cos, radians, sin
from statistics import mean, median


def cabe(caixas, tanto):
    """Totais que dá para guardar sem nenhuma caixa chegar a `tanto`."""
    return {sum(c) for c in combinations_with_replacement(range(tanto), caixas)}


def garante(caixas, tanto):
    livres = cabe(caixas, tanto)
    return next(n for n in count(1) if n not in livres)


def dois_numeros(soma, diferenca):
    """Procura de meio em meio os dois números: (menor, maior)."""
    meios = [Fraction(k, 2) for k in range(-100, 101)]
    (par,) = [(a, b) for a in meios for b in meios if a <= b and a + b == soma and b - a == diferenca]
    return par


def lado(quadradinhos):
    """Monta o quadrado em camadas em L (1, 3, 5...) até acabar com as peças."""
    n = 0
    while quadradinhos > 0:
        quadradinhos -= 2 * n + 1
        n += 1
    assert quadradinhos == 0, 'sobrou ou faltou peça'
    return n


def zeros(conta):
    return [x for x in range(-50, 51) if conta(x) == 0]


def valores(conta):
    """Tabela de meio em meio, de −50 a 50: (resultado, x)."""
    return [(conta(Fraction(m, 2)), Fraction(m, 2)) for m in range(-100, 101)]


def aneis(raio):
    """Área do círculo em anéis de largura 1. O anel que começa em k tem 2k + 1 vezes a área do primeiro."""
    return sum((k + 1) * (k + 1) - k * k for k in range(raio))


def dobra_os_lados(area):
    """Desenha um triângulo com essa área, dobra os lados e soma os trapézios da nova figura."""
    cantos = [(0, 0), (area, 0), (0, 2)]
    novo = [(2 * x, 2 * y) for x, y in cantos]
    volta = zip(novo, novo[1:] + novo[:1])
    return abs(sum(Fraction((b[0] - a[0]) * (a[1] + b[1]), 2) for a, b in volta))


def triangulo(a, b, graus):
    """Põe o triângulo na malha, com o ângulo na origem, e soma os trapézios embaixo de cada lado."""
    cantos = [(0, 0), (a, 0), (b * cos(radians(graus)), b * sin(radians(graus)))]
    volta = zip(cantos, cantos[1:] + cantos[:1])
    return abs(sum((q[0] - p[0]) * (p[1] + q[1]) / 2 for p, q in volta))


def soma_dos_dois_anteriores(a, b, posicao):
    termos = [a, b]
    while len(termos) < posicao:
        termos.append(termos[-2] + termos[-1])
    return termos[posicao - 1]


def impares(quantos):
    return sum([n for n in range(1000) if n % 2][:quantos])


def trios(pessoas, serve):
    """Grupos de três. As pessoas 0 e 1 fazem o papel de A e B."""
    return sum(serve(len({0, 1} & set(g))) for g in combinations(range(pessoas), 3))


def dados(soma):
    return sum(a + b == soma for a, b in product(range(1, 7), repeat=2))


def dois_quintos():
    """f soma: cinco vezes f(1/5) dá f(1) = 3. Procura f(1/5) e soma duas vezes."""
    quinto = next(Fraction(n, d) for d in range(1, 20) for n in range(1, 100) if sum([Fraction(n, d)] * 5) == 3)
    return quinto + quinto


def fracoes(*medidas):
    return [Fraction(m) for m in medidas]


def numeros(algarismos, repete=False):
    """Números de três algarismos. O zero não pode ficar na frente."""
    listas = product(algarismos, repeat=3) if repete else permutations(algarismos, 3)
    return {100 * a + 10 * b + c for a, b, c in listas if a}


def pares(lista):
    return sum(n % 2 == 0 for n in lista)


def colecoes(passam):
    """Menor coleção em que a outra tem o triplo e as duas empatam depois da passagem: (menor, maior)."""
    return next((m, m + m + m) for m in count(1) if m + m + m - passam == m + passam)


def antes_dela(pessoas, lugar):
    fila = list(range(1, pessoas + 1))
    return len(fila[: fila.index(lugar)])


def tamanho_da_fila(da_esquerda, da_direita):
    """Aumenta a fila até o mesmo lugar valer pelos dois lados."""
    return next(
        n for n in count(max(da_esquerda, da_direita)) if range(n)[da_esquerda - 1] == range(n)[-da_direita]
    )


def sobra(pecas):
    """Usa metade e depois um terço do resto."""
    pecas -= Fraction(pecas, 2)
    return pecas - Fraction(pecas, 3)


PADRAO = ['estrela', 'círculo', 'quadrado'] * 40


def lugares(figura):
    return [k for k, f in enumerate(PADRAO, 1) if f == figura]


def maior_pedaco(*tiras):
    """Corta de verdade: tira pedaços até acabar cada tira."""

    def serve(p, tira):
        while tira > 0:
            tira -= p
        return tira == 0

    return max(p for p in range(1, min(tiras) + 1) if all(serve(p, t) for t in tiras))


def pedacos(*tiras):
    """Anda pelas tiras e conta um pedaço a cada corte."""
    p = maior_pedaco(*tiras)
    return sum(1 for tira in tiras for _ in range(0, tira, p))


def caminhos(x, y):
    """Todos os caminhos até (x, y), cada um com os pontos por onde passa."""
    for passos in set(permutations('D' * x + 'C' * y)):
        ponto, pontos = (0, 0), {(0, 0)}
        for p in passos:
            ponto = (ponto[0] + (p == 'D'), ponto[1] + (p == 'C'))
            pontos.add(ponto)
        yield pontos


def parte_do_retangulo():
    """Corta o triângulo em fatias finas e compara com as mesmas fatias do retângulo."""
    fatias = 1000
    return sum(1 - Fraction(2 * k + 1, 2 * fatias) for k in range(fatias)) / fatias


def usos(total, a, b, dois):
    """Põe as pessoas em fila: primeiro quem usa A; quem usa B começa nos `dois` do fim de A."""
    usa_a, usa_b = set(range(a)), set(range(a - dois, a - dois + b))
    assert len(usa_a & usa_b) == dois
    return usa_a, usa_b, set(range(total))


def nenhum(*grupo):
    usa_a, usa_b, todos = usos(*grupo)
    return len(todos - usa_a - usa_b)


def pelo_menos_um(*grupo):
    usa_a, usa_b, _ = usos(*grupo)
    return len(usa_a | usa_b)


def um_so(*grupo):
    usa_a, usa_b, _ = usos(*grupo)
    return len(usa_a ^ usa_b)


def grupos(total, tamanho):
    """Tira um grupo por vez: (grupos cheios, o que sobra)."""
    n = 0
    while total >= tamanho:
        total -= tamanho
        n += 1
    return n, total


def precisa(total, cabem):
    """Enche uma caixa ou um veículo por vez, até ninguém ficar de fora."""
    n = 0
    while total > 0:
        total -= cabem
        n += 1
    return n


def quantos_blocos():
    """Quantos pequenos cabem no grande, se 6 grandes cobrem os mesmos 12 pequenos."""
    return next(p for p in count(1) if sum(p for _ in range(6)) == 12)


def dias(comeco, fim):
    n = 0
    while comeco < fim:
        comeco += timedelta(days=1)
        n += 1
    return n


def retangulos(quadradinhos):
    lados = range(1, quadradinhos + 1)
    return len({frozenset((a, b)) for a in lados for b in lados if a * b == quadradinhos})


GARANTE = 'Há {} caixas. Qual é o menor número de peças que garante uma caixa com pelo menos {} peças, em qualquer distribuição?'
AREA = (
    'Dois triângulos são semelhantes. Os lados do maior são o dobro dos lados do menor. '
    'O menor tem área {}. Qual é a área do maior?'
)
RECORRENCIA = 'Uma sequência começa com 1 e {}. Depois, cada termo é a soma dos dois anteriores. Qual é o 5º termo?'
IMPARES = (
    'Somando os primeiros números ímpares, forma-se um quadrado: 1 + 3 = 2² e 1 + 3 + 5 = 3². '
    'Quanto dá a soma dos {} primeiros?'
)
SEM_A_DUPLA = 'Entre {} pessoas, A e B não podem ficar no mesmo grupo. Quantos grupos de três podem ser formados?'
TRIANGULO = 'Dois lados de um triângulo medem {} e formam 30°. Qual é a área?'
TRIPLO = (
    'Uma coleção tem o triplo de peças de outra. Passando {} peças da maior para a menor, as duas ficam iguais. '
)
FILA = 'Há {} pessoas em fila. Uma está no {}º lugar, contando da esquerda. Quantas estão antes dela?'
TIRAS = (
    'Você tem duas tiras, de {} cm e de {} cm. Quer cortar as duas em pedaços iguais, do maior tamanho inteiro '
    'possível, sem sobra. Quantos centímetros tem cada pedaço?'
)
CODIGOS = 'Com {} letras diferentes, forme códigos de duas letras distintas. Trocar a ordem muda o código. '
MALHA = 'Numa malha, vá de (0, 0) até ({}, 2) andando só para a direita ou para cima. '
GRUPO = 'Em um grupo de {} pessoas, {} usam A, {} usam B e {} usam os dois. '
CAIXAS = 'Cada caixa guarda no máximo {} peças. Quantas caixas você precisa para guardar {} peças?'

REFERENCIAS = {
    # Garantia
    **{GARANTE.format(c, t): lambda c=c, t=t: garante(c, t) for c, t in ((3, 3), (6, 6))},
    'Há 5 caixas, e nenhuma pode ter 5 peças ou mais. Qual é o maior número de peças que cabe nelas?': (
        lambda: max(cabe(5, 5))
    ),
    # Equações, potências e raízes
    'Dois números somam 5. O maior passa o menor em 11. Qual é o maior?': lambda: dois_numeros(5, 11)[1],
    'Dois números somam 8,5. O maior passa o menor em 2,5. Qual é o maior?': lambda: dois_numeros(
        Fraction(17, 2), Fraction(5, 2)
    )[1],
    'Uma pessoa resolve x² = 9 e escreve só x = 3. Que solução real ficou faltando?': lambda: next(
        x for x in zeros(lambda x: x * x - 9) if x != 3
    ),
    'Quantas soluções reais tem a equação x² = 16?': lambda: len(zeros(lambda x: x * x - 16)),
    'Some todas as soluções reais de x² = 36. Quanto dá?': lambda: sum(zeros(lambda x: x * x - 36)),
    'Qual é o maior número inteiro menor que √(16 + 16)?': lambda: max(n for n in range(33) if n * n < 16 + 16),
    '(√36 + √36)² é quantas vezes 36 + 36?': lambda: grupos(
        sum(1 for _ in product(range(lado(36) + lado(36)), repeat=2)), 36 + 36
    )[0],
    'Quanto vale √((−3)²)?': lambda: lado((-3) * (-3)),
    # Figuras
    'O raio de um círculo dobra. A área fica multiplicada por quanto?': lambda: Fraction(aneis(200), aneis(100)),
    **{AREA.format(a): lambda a=a: dobra_os_lados(a) for a in (9, 12, 15, 18)},
    **{TRIANGULO.format(m): lambda m=m: triangulo(m, m, 30) for m in (6, 8, 10, 12)},
    'Dois lados de um triângulo medem 5 e 7. Qual é a maior área que ele pode ter?': lambda: max(
        triangulo(5, 7, g) for g in range(1, 180)
    ),
    'Um triângulo e um retângulo têm a mesma base e a mesma altura. '
    'A área do triângulo é que fração da área do retângulo?': parte_do_retangulo,
    # Funções e polinômios
    'Para x real, qual é o menor valor de (x − 3)² + 5?': lambda: min(valores(lambda x: (x - 3) ** 2 + 5))[0],
    'Para qual x real a expressão (x − 4)² + 2 tem o menor valor?': lambda: min(
        valores(lambda x: (x - 4) ** 2 + 2)
    )[1],
    'Para x real, qual é o maior valor de 7 − (x − 5)²?': lambda: max(valores(lambda x: 7 - (x - 5) ** 2))[0],
    'Para x real, qual é o menor valor de x² − 12x + 40?': lambda: min(valores(lambda x: x * x - 12 * x + 40))[0],
    'P(x) = x² − 3x + 5. Quanto vale P(−2)?': lambda: dict((x, y) for y, x in valores(lambda x: x * x - 3 * x + 5))[-2],
    'P(x) = x² − 6x + 1. Quanto vale P(−1)?': lambda: dict((x, y) for y, x in valores(lambda x: x * x - 6 * x + 1))[-1],
    'P(x) = x² − 6x + 9 tem uma raiz dupla. Que número é essa raiz?': lambda: sum(zeros(lambda x: x * x - 6 * x + 9)),
    'Para x real, qual é o menor valor de P(x) = x² − 10x + 25?': lambda: min(
        valores(lambda x: x * x - 10 * x + 25)
    )[0],
    'Em quantos pontos o gráfico de P(x) = x² − 12x + 36 toca o eixo x?': lambda: len(
        zeros(lambda x: x * x - 12 * x + 36)
    ),
    'Para racionais, f(x + y) = f(x) + f(y) e f(1) = 3. Quanto vale f(2/5)?': dois_quintos,
    # Sequências
    **{RECORRENCIA.format(b): lambda b=b: soma_dos_dois_anteriores(1, b, 5) for b in (3, 4, 5, 6)},
    **{IMPARES.format(n): lambda n=n: impares(n) for n in (5, 6, 7, 8)},
    'A posição 49 de um padrão é estrela. O bloco estrela, círculo, quadrado se repete sem parar. '
    'Qual é a próxima posição com estrela?': lambda: next(k for k in lugares('estrela') if k > 49),
    'A posição 51 de um padrão é quadrado. O bloco estrela, círculo, quadrado se repete desde a posição 1. '
    'Quantos quadrados há nas posições de 1 a 51?': lambda: PADRAO[:51].count('quadrado'),
    'A posição 52 de um padrão é estrela. O bloco estrela, círculo, quadrado se repete desde a posição 1. '
    'Em que posição fica a 20ª estrela?': lambda: lugares('estrela')[19],
    # Contagem e chance
    **{SEM_A_DUPLA.format(n): lambda n=n: trios(n, lambda juntos: juntos < 2) for n in (7, 8, 10)},
    'Entre 9 pessoas, estão A e B. Quantos grupos de três têm uma das duas, mas não as duas juntas?': lambda: trios(
        9, lambda juntos: juntos == 1
    ),
    'Dois dados justos são lançados. A chance de a soma dar 7 é quantas vezes a chance de a soma dar 2?': (
        lambda: Fraction(dados(7), dados(2))
    ),
    'Com 0, 3 e 4, forme números de três algarismos sem repetir nenhum. Quantos existem?': lambda: len(
        numeros((0, 3, 4))
    ),
    'Com 0, 4 e 5, forme números de três algarismos. Os algarismos podem repetir. Quantos existem?': lambda: len(
        numeros((0, 4, 5), repete=True)
    ),
    'Com 0, 5 e 6, forme números pares de três algarismos sem repetir nenhum. Quantos existem?': lambda: pares(
        numeros((0, 5, 6))
    ),
    'Com 0, 6 e 7, forme números pares de três algarismos. Os algarismos podem repetir. Quantos existem?': (
        lambda: pares(numeros((0, 6, 7), repete=True))
    ),
    CODIGOS.format(5) + 'Quantos códigos existem?': lambda: len(set(permutations('ABCDE', 2))),
    CODIGOS.format(6) + 'Quantos códigos usam a letra A?': lambda: sum('A' in c for c in permutations('ABCDEF', 2)),
    'Com 7 letras diferentes, forme pares de letras distintas. AB e BA são o mesmo par. Quantos pares existem?': (
        lambda: len({frozenset(c) for c in permutations('ABCDEFG', 2)})
    ),
    CODIGOS.format(8) + 'Quantos códigos não usam a letra A?': lambda: sum(
        'A' not in c for c in permutations('ABCDEFGH', 2)
    ),
    MALHA.format(2) + 'Quantos caminhos evitam o ponto (1, 1)?': lambda: sum((1, 1) not in c for c in caminhos(2, 2)),
    MALHA.format(3) + 'Quantos caminhos passam pelo ponto (2, 1)?': lambda: sum((2, 1) in c for c in caminhos(3, 2)),
    MALHA.format(4) + 'Quantos caminhos evitam o ponto (3, 1)?': lambda: sum((3, 1) not in c for c in caminhos(4, 2)),
    'Com 12 quadradinhos, quantos retângulos diferentes dá para montar, sem buraco? 3 × 4 e 4 × 3 contam como um só.': (
        lambda: retangulos(12)
    ),
    # Média e mediana
    'As medidas são 4, 6 e 11. Entra mais uma: 104. Quanto a média sobe?': lambda: (
        mean(fracoes(4, 6, 11, 104)) - mean(fracoes(4, 6, 11))
    ),
    'As medidas são 5, 7 e 12. Entra mais uma: 105. Qual é a mediana nova?': lambda: median([5, 7, 12, 105]),
    'As medidas são 6, 8 e 13. Entra mais uma: 106. Quanto a mediana sobe?': lambda: (
        median([6, 8, 13, 106]) - median([6, 8, 13])
    ),
    # Coleções, filas e conjuntos
    TRIPLO.format(3) + 'Quantas peças havia na menor?': lambda: colecoes(3)[0],
    TRIPLO.format(4) + 'Quantas peças havia na maior?': lambda: colecoes(4)[1],
    TRIPLO.format(5) + 'Quantas peças há nas duas juntas?': lambda: sum(colecoes(5)),
    TRIPLO.format(6) + 'Com quantas peças cada uma ficou?': lambda: colecoes(6)[0] + 6,
    **{FILA.format(n, k): lambda n=n, k=k: antes_dela(n, k) for n, k in ((14, 5), (15, 6), (16, 9))},
    'Uma pessoa é a quinta da esquerda e a sétima da direita na mesma fila. Quantas pessoas há na fila?': (
        lambda: tamanho_da_fila(5, 7)
    ),
    'Uma pessoa usa metade de 60 peças e depois um terço do que restou. '
    'Que fração das 60 peças sobra? Use uma fração exata.': lambda: Fraction(sobra(60), 60),
    'Uma pessoa usa metade das suas peças e depois um terço do que restou. '
    'Sobram 24 peças. Quantas havia no começo?': lambda: next(n for n in count(1) if sobra(n) == 24),
    GRUPO.format(18, 10, 9, 3) + 'Quantas não usam nenhum?': lambda: nenhum(18, 10, 9, 3),
    GRUPO.format(20, 11, 10, 3) + 'Quantas usam pelo menos um dos dois?': lambda: pelo_menos_um(20, 11, 10, 3),
    GRUPO.format(22, 12, 11, 3) + 'Quantas usam só um dos dois?': lambda: um_so(22, 12, 11, 3),
    GRUPO.format(24, 13, 12, 5) + 'Quantas não usam nenhum?': lambda: nenhum(24, 13, 12, 5),
    # Divisão e medidas
    **{TIRAS.format(a, b): lambda a=a, b=b: maior_pedaco(a, b) for a, b in ((18, 27), (24, 36))},
    'Uma tira de 30 cm e outra de 45 cm são cortadas em pedaços iguais, do maior tamanho inteiro possível, sem sobra. '
    'Quantos pedaços saem ao todo?': lambda: pedacos(30, 45),
    'Uma sala mede 36 dm por 54 dm. O chão será coberto com placas quadradas iguais e inteiras, as maiores possíveis. '
    'Quantos decímetros tem o lado de cada placa?': lambda: maior_pedaco(36, 54),
    **{CAIXAS.format(c, n): lambda c=c, n=n: precisa(n, c) for c, n in ((3, 10), (4, 17), (5, 26), (6, 37))},
    'Numa divisão por 4, o quociente ficou 7 e o resto ficou 4. Qual é o quociente certo?': lambda: grupos(
        sum([4] * 7) + 4, 4
    )[0],
    'Numa divisão por 5, o quociente ficou 6 e o resto ficou 5. Qual número foi dividido?': lambda: next(
        n for n in count(5) if grupos(n - 5, 5) == (6, 0)
    ),
    'Qual é o maior resto possível numa divisão por 6?': lambda: max(grupos(n, 6)[1] for n in range(200)),
    **{f'Quantos grupos completos de 7 cabem em {n}?': lambda n=n: grupos(n, 7)[0] for n in (1063, 1084, 1105, 1126)},
    'Há 1.234 passageiros, e cada veículo tem 7 lugares. Quantos veículos são necessários para levar todos?': (
        lambda: precisa(1234, 7)
    ),
    'Uma fita mede 12 blocos pequenos. A mesma fita mede 6 blocos grandes, sem espaço e sem sobreposição. '
    'Quantos blocos pequenos cabem em um bloco grande?': quantos_blocos,
    'Uma viagem começou em 28 de abril e terminou em 3 de maio. Quantos dias se passaram do começo ao fim?': (
        lambda: dias(date(2026, 4, 28), date(2026, 5, 3))
    ),
}
