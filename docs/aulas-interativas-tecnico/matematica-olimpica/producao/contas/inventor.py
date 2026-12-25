"""Segunda conta dos enunciados novos do Inventor: contar, buscar ou montar, sem a fórmula da solução."""
from datetime import date, timedelta
from fractions import Fraction
from itertools import combinations_with_replacement, count, permutations, product
from math import atan2, cos, degrees, hypot, pi, sin


def contorno(casas):
    """Lados que ficam por fora: os que não encostam em outro quadradinho."""
    return sum((x + dx, y + dy) not in casas for x, y in casas for dx, dy in ((0, 1), (1, 0), (0, -1), (-1, 0)))


def fila(n):
    return contorno({(x, 0) for x in range(n)})


def lado(quadradinhos):
    """Monta o quadrado em camadas em L (1, 3, 5...) até acabar com as peças."""
    n = 0
    while quadradinhos > 0:
        quadradinhos -= 2 * n + 1
        n += 1
    assert quadradinhos == 0, 'sobrou ou faltou peça'
    return n


def maior_pedaco(a, b):
    """Corta de verdade: tira pedaços até acabar cada tira."""

    def serve(p, tira):
        while tira > 0:
            tira -= p
        return tira == 0

    return max(p for p in range(1, min(a, b) + 1) if serve(p, a) and serve(p, b))


def sem_chegar(caixas, tanto):
    """Totais que dá para guardar sem nenhuma caixa chegar a `tanto`."""
    return {sum(c) for c in combinations_with_replacement(range(tanto), caixas)}


def garante(caixas, tanto):
    livres = sem_chegar(caixas, tanto)
    return next(n for n in count(1) if n not in livres)


def nivelar(valores):
    """Média pelas torres: cada ponto vira n partes, e a mais alta passa uma parte para a mais baixa."""
    n = len(valores)
    torres = [v * n for v in valores]
    while max(torres) > min(torres):
        torres[torres.index(max(torres))] -= 1
        torres[torres.index(min(torres))] += 1
    return Fraction(torres[0], n)


def caminhos(x, y):
    """Todos os caminhos até (x, y), cada um com os pontos por onde passa."""
    for passos in set(permutations('D' * x + 'C' * y)):
        ponto, pontos = (0, 0), {(0, 0)}
        for p in passos:
            ponto = (ponto[0] + (p == 'D'), ponto[1] + (p == 'C'))
            pontos.add(ponto)
        yield pontos


def numeros(algarismos):
    return [int(''.join(p)) for p in permutations(algarismos) if p[0] != '0']


def turma(total, a, b, dois):
    """Põe a turma em fila: primeiro quem faz A; quem faz B começa nos `dois` do fim de A."""
    faz_a, faz_b = set(range(a)), set(range(a - dois, a - dois + b))
    assert len(faz_a & faz_b) == dois
    return sum(p not in faz_a and p not in faz_b for p in range(total))


def colecoes(passam):
    """Menor coleção em que a outra tem o triplo e as duas empatam depois da passagem."""
    return next(m for m in count(1) if m + m + m - passam == m + passam)


def vistas_de_dois():
    """Menor soma de quatro torres (até 2) em que frente e lado mostram alturas 2 e 2."""
    return min(
        a + b + c + d
        for a, b, c, d in product(range(3), repeat=4)
        if (max(a, c), max(b, d), max(a, b), max(c, d)) == (2, 2, 2, 2)
    )


def angulo_de_fora(alfa, beta):
    """Desenha o triângulo com base 1 e mede, no terceiro canto, o giro de um lado para o outro."""
    a, b = alfa * pi / 180, beta * pi / 180
    # O canto de cima fica onde as duas retas se cruzam.
    x = sin(b) * cos(a) / (sin(a) * cos(b) + cos(a) * sin(b))
    y = x * sin(a) / cos(a)
    entra, sai = atan2(y, x), atan2(-y, 1 - x)
    return round(degrees(entra - sai), 9)


def area_do_triangulo(base, altura):
    """O que sobra do retângulo quando saem os dois cantos: conta em fatias finas, exata em fração."""
    fatias = 1000
    # Cada fatia tem a largura do meio dela, que diminui por igual da base até a ponta.
    return sum(
        Fraction(base) * (1 - Fraction(2 * k + 1, 2 * fatias)) * Fraction(altura, fatias) for k in range(fatias)
    )


def volta(diametro, lados=720):
    """Volta de uma figura de muitos lados que encosta no círculo."""
    pontos = [(diametro / 2 * cos(2 * pi * k / lados), diametro / 2 * sin(2 * pi * k / lados)) for k in range(lados + 1)]
    return sum(hypot(a[0] - b[0], a[1] - b[1]) for a, b in zip(pontos, pontos[1:]))


def moedas():
    preco = 100
    preco += sum(m % 5 == 0 for m in range(preco))  # 20% são 1 em cada 5
    return sum(m % 5 != 0 for m in range(preco))


def vans(pessoas, cabem):
    n = 0
    while pessoas > 0:
        pessoas -= cabem
        n += 1
    return n


def ultimo_quadrado(a, b):
    while a and b:
        a, b = max(a, b), min(a, b)
        a, ultimo = a - b, b
    return ultimo


def dezenas(total, centenas_que_ficam):
    sobra, n = total - 100 * centenas_que_ficam, 0
    while sobra:
        sobra -= 10
        n += 1
    return n


def dias(inicio, fim):
    n, dia = 1, inicio
    while dia < fim:
        dia += timedelta(days=1)
        n += 1
    return n


def figura(posicao):
    return ['estrela', 'círculo', 'quadrado'][(posicao - 1) % 3]


PERIMETRO = (
    'Com {} quadradinhos de lado 1 cm, dá para montar uma fila ou um retângulo de duas linhas. '
    'Quantos centímetros mede o contorno da fila?'
)
CORTE = (
    'Uma tira mede {} cm e a outra mede {} cm. Você vai cortar as duas em pedaços iguais, sem sobra. '
    'Quantos centímetros tem o maior pedaço que serve para as duas tiras?'
)
JUNTAR = (
    'Um quadrado usa {} quadradinhos e outro usa {}. Junte todos e monte um quadrado só. '
    'Quantos quadradinhos tem cada lado dele?'
)
MEDIA = 'Os pontos de três partidas foram {}, {} e {}. Na partida seguinte, foram {}. Quanto a média aumentou?'
COLECAO = (
    'Uma coleção tem o triplo de peças da outra. Se {} peças passam da maior para a menor, as duas ficam iguais. '
    'Quantas peças havia na coleção menor?'
)
TURMA = 'Numa turma de {}, {} jogam futebol, {} jogam vôlei e {} jogam os dois. Quantos não jogam nenhum?'

REFERENCIAS = {
    'Um jogo custava 100 moedas. O preço subiu 20% e depois caiu 20%. Quantas moedas ele custa agora?': moedas,
    **{PERIMETRO.format(n): lambda n=n: fila(n) for n in (8, 10, 12, 4)},
    'Um triângulo tem base 8 cm e altura 5 cm. Quantos centímetros quadrados tem a área dele?': lambda: (
        area_do_triangulo(8, 5)
    ),
    'Numa base de 2 por 2, a vista de frente mostra alturas 2 e 2. A vista de lado também. '
    'Qual é o menor número de cubos que dá essas vistas?': vistas_de_dois,
    **{CORTE.format(a, b): lambda a=a, b=b: maior_pedaco(a, b) for a, b in ((24, 36), (30, 45), (36, 54), (12, 18))},
    **{
        f'Qual é o menor número de peças que garante pelo menos {m} numa das {k} caixas?': lambda k=k, m=m: garante(k, m)
        for k, m in ((4, 5), (6, 3), (2, 4))
    },
    'Nenhuma caixa pode ficar com 6 peças. São 5 caixas. Quantas peças dá para guardar, no máximo?': lambda: max(
        sem_chegar(5, 6)
    ),
    'Um quadrado tem área de 16 cm². Quantos centímetros mede o lado dele?': lambda: lado(16),
    'Um quadrado tem área de 25 cm². Quantos centímetros mede o lado dele?': lambda: lado(25),
    'Um quadrado cheio usa 36 quadradinhos. Quantos quadradinhos tem cada lado?': lambda: lado(36),
    'Um quadrado tem área de 4 cm². Quantos centímetros mede o lado dele?': lambda: lado(4),
    **{JUNTAR.format(a, b): lambda a=a, b=b: lado(a + b) for a, b in ((9, 16), (36, 64), (25, 144))},
    'Dois ângulos de um triângulo medem 50° e 60°. Quantos graus mede o ângulo de fora, no terceiro canto?': lambda: (
        angulo_de_fora(50, 60)
    ),
    'O diâmetro de um círculo dobrou. A volta do círculo ficou quantas vezes a de antes?': lambda: volta(6) / volta(3),
    'Com 6 letras, forme códigos de duas letras diferentes. AB e BA são códigos diferentes. Quantos são?': lambda: sum(
        a != b for a, b in product('ABCDEF', repeat=2)
    ),
    'Com 7 letras, forme duplas de letras diferentes. AB e BA são a mesma dupla. Quantas são?': lambda: len(
        {frozenset(d) for d in product('ABCDEFG', repeat=2) if len(set(d)) == 2}
    ),
    'Com 8 letras, forme códigos de duas letras diferentes. AB e BA são códigos diferentes. Quantos são?': lambda: sum(
        a != b for a, b in product('ABCDEFGH', repeat=2)
    ),
    'Com 4 letras, forme duplas de letras diferentes. AB e BA são a mesma dupla. Quantas são?': lambda: len(
        {frozenset(d) for d in product('ABCD', repeat=2) if len(set(d)) == 2}
    ),
    'Vá de (0, 0) até (3, 2), só para a direita ou para cima. Quantos caminhos passam por (2, 1)?': lambda: sum(
        (2, 1) in pontos for pontos in caminhos(3, 2)
    ),
    'Vá de (0, 0) até (4, 2), só para a direita ou para cima. Quantos caminhos não passam por (3, 1)? '
    'Ao todo são 15.': lambda: sum((3, 1) not in pontos for pontos in caminhos(4, 2)),
    'Você lança dois dados de cores diferentes, A e B. De quantos jeitos a soma pode dar 7?': lambda: sum(
        a + b == 7 for a, b in product(range(1, 7), repeat=2)
    ),
    'Um time fez 5, 9, 4 e 6 pontos em 4 partidas. Repartindo o total por igual entre as partidas, achamos a média. '
    'Qual é a média?': lambda: nivelar([5, 9, 4, 6]),
    'Em 4 dias, Dedé leu 1, 7, 3 e 7 páginas. Qual foi a média de páginas por dia? '
    'Ela pode não ser um número inteiro.': lambda: nivelar([1, 7, 3, 7]),
    'Em 3 partidas, a média de um time foi de 5 pontos. Nas duas primeiras, ele fez 4 e 3 pontos. '
    'Quantos pontos fez na terceira?': lambda: next(p for p in count() if nivelar([4, 3, p]) == 5),
    **{
        MEDIA.format(a, b, c, d): lambda a=a, b=b, c=c, d=d: nivelar([a, b, c, d]) - nivelar([a, b, c])
        for a, b, c, d in ((4, 6, 11, 103), (5, 7, 12, 88), (6, 8, 13, 69))
    },
    '300 é igual a 1 centena e quantas dezenas?': lambda: dezenas(300, 1),
    '1.234 pessoas vão de van. Cada van leva 7. Quantas vans são necessárias para ninguém ficar de fora?': lambda: vans(
        1234, 7
    ),
    'Uma folha mede 48 por 18. Corte sempre o maior quadrado que couber no que sobrou. '
    'Quanto mede o lado do último quadrado?': lambda: ultimo_quadrado(48, 18),
    'Com 0, 4 e 5, sem repetir nenhum, forme números de três algarismos. Quantos existem?': lambda: len(numeros('045')),
    'Com 0, 5 e 6, sem repetir nenhum, forme números de três algarismos. Qual é o menor?': lambda: min(numeros('056')),
    'Com 0, 6 e 7, sem repetir nenhum, forme números de três algarismos. Quantos deles são pares?': lambda: sum(
        n % 2 == 0 for n in numeros('067')
    ),
    **{COLECAO.format(n): lambda n=n: colecoes(n) for n in (4, 5, 6, 2)},
    'Na fila, Dedé é o quinto contando da esquerda e o sétimo contando da direita. Quantas pessoas há na fila?': lambda: (
        next(n for n in count(7) if list(range(1, n + 1))[4] == list(range(n, 0, -1))[6])
    ),
    'O bloco estrela, círculo, quadrado se repete. Na posição 35 há um círculo. '
    'Qual é a próxima posição com círculo?': lambda: next(p for p in count(36) if figura(p) == figura(35) == 'círculo'),
    'O bloco estrela, círculo, quadrado se repete. Na posição 37 há uma estrela. '
    'Qual foi a posição da estrela anterior?': lambda: next(
        p for p in range(36, 0, -1) if figura(p) == figura(37) == 'estrela'
    ),
    **{TURMA.format(*t): lambda t=t: turma(*t) for t in ((21, 11, 11, 3), (26, 12, 12, 3), (28, 13, 9, 3))},
    'Numa divisão por 6, qual é o maior resto que pode sobrar?': lambda: max(n % 6 for n in range(100)),
    'Dedé formou grupos de 3 fichas. Fez 8 grupos e sobraram 3 fichas. Quantos grupos completos dá para ter?': lambda: len(
        [g for g in range(3, 8 * 3 + 3 + 1, 3)]
    ),
    'Uma fita mede 12 blocos pequenos. A mesma fita mede 6 blocos grandes. '
    'Quantos blocos pequenos cabem num bloco grande?': lambda: next(p for p in count(1) if sum([p] * 6) == 12),
    'Um acampamento foi de 28 de abril a 3 de maio. Contando o primeiro e o último dia, quantos dias ele durou?': lambda: (
        dias(date(2026, 4, 28), date(2026, 5, 3))
    ),
}
