"""Segunda conta dos enunciados novos do Visionário: contar, buscar ou montar, sem a fórmula da solução."""
from fractions import Fraction
from functools import reduce
from itertools import accumulate, combinations, combinations_with_replacement, count, cycle, islice, permutations, product
from math import ceil, cos, degrees, dist, gcd, hypot, isqrt, lcm, pi, prod, radians, sin, sqrt, tan
from statistics import mean, median, pstdev, pvariance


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
TRIPLO = (
    'Uma coleção tem o triplo de peças de outra. Passando {} peças da maior para a menor, as duas ficam iguais. '
)
TIRAS = (
    'Você tem duas tiras, de {} cm e de {} cm. Quer cortar as duas em pedaços iguais, do maior tamanho inteiro '
    'possível, sem sobra. Quantos centímetros tem cada pedaço?'
)
CODIGOS = 'Com {} letras diferentes, forme códigos de duas letras distintas. Trocar a ordem muda o código. '
MALHA = 'Numa malha, vá de (0, 0) até ({}, 2) andando só para a direita ou para cima. '
GRUPO = 'Em um grupo de {} pessoas, {} usam A, {} usam B e {} usam os dois. '

REFERENCIAS = {
    # Garantia
    **{GARANTE.format(c, t): lambda c=c, t=t: garante(c, t) for c, t in ((3, 3),)},
    'Há 5 caixas, e nenhuma pode ter 5 peças ou mais. Qual é o maior número de peças que cabe nelas?': (
        lambda: max(cabe(5, 5))
    ),
    # Equações, potências e raízes
    'Dois números somam 5. O maior passa o menor em 11. Qual é o maior?': lambda: dois_numeros(5, 11)[1],
    'Uma pessoa resolve x² = 9 e escreve só x = 3. Que solução real ficou faltando?': lambda: next(
        x for x in zeros(lambda x: x * x - 9) if x != 3
    ),
    'Qual é o maior número inteiro menor que √(16 + 16)?': lambda: max(n for n in range(33) if n * n < 16 + 16),
    '(√36 + √36)² é quantas vezes 36 + 36?': lambda: grupos(
        sum(1 for _ in product(range(lado(36) + lado(36)), repeat=2)), 36 + 36
    )[0],
    'Quanto vale √((−3)²)?': lambda: lado((-3) * (-3)),
    # Figuras
    'O raio de um círculo dobra. A área fica multiplicada por quanto?': lambda: Fraction(aneis(200), aneis(100)),
    **{AREA.format(a): lambda a=a: dobra_os_lados(a) for a in (9,)},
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
    'P(x) = x² − 6x + 9 tem uma raiz dupla. Que número é essa raiz?': lambda: sum(zeros(lambda x: x * x - 6 * x + 9)),
    'Para x real, qual é o menor valor de P(x) = x² − 10x + 25?': lambda: min(
        valores(lambda x: x * x - 10 * x + 25)
    )[0],
    'Em quantos pontos o gráfico de P(x) = x² − 12x + 36 toca o eixo x?': lambda: len(
        zeros(lambda x: x * x - 12 * x + 36)
    ),
    'Para racionais, f(x + y) = f(x) + f(y) e f(1) = 3. Quanto vale f(2/5)?': dois_quintos,
    # Sequências
    **{RECORRENCIA.format(b): lambda b=b: soma_dos_dois_anteriores(1, b, 5) for b in (3,)},
    **{IMPARES.format(n): lambda n=n: impares(n) for n in (5,)},
    'A posição 49 de um padrão é estrela. O bloco estrela, círculo, quadrado se repete sem parar. '
    'Qual é a próxima posição com estrela?': lambda: next(k for k in lugares('estrela') if k > 49),
    # Contagem e chance
    **{SEM_A_DUPLA.format(n): lambda n=n: trios(n, lambda juntos: juntos < 2) for n in (7,)},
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
    'Uma pessoa usa metade das suas peças e depois um terço do que restou. '
    'Sobram 24 peças. Quantas havia no começo?': lambda: next(n for n in count(1) if sobra(n) == 24),
    GRUPO.format(18, 10, 9, 3) + 'Quantas não usam nenhum?': lambda: nenhum(18, 10, 9, 3),
    GRUPO.format(20, 11, 10, 3) + 'Quantas usam pelo menos um dos dois?': lambda: pelo_menos_um(20, 11, 10, 3),
    GRUPO.format(22, 12, 11, 3) + 'Quantas usam só um dos dois?': lambda: um_so(22, 12, 11, 3),
    # Divisão e medidas
    **{TIRAS.format(a, b): lambda a=a, b=b: maior_pedaco(a, b) for a, b in ((18, 27),)},
    'Uma tira de 30 cm e outra de 45 cm são cortadas em pedaços iguais, do maior tamanho inteiro possível, sem sobra. '
    'Quantos pedaços saem ao todo?': lambda: pedacos(30, 45),
    'Quantos grupos completos de 7 cabem em 1063?': lambda: grupos(1063, 7)[0],
}


# Rodadas novas
def quadrados_magicos(limite=26, **fixos):
    """Todos os quadrados mágicos 3 × 3 de inteiros positivos com as casas dadas (a, b, c na linha de cima, e no centro)."""
    faixa = lambda casa: [fixos[casa]] if casa in fixos else range(1, limite)
    for a, b, c, e in product(faixa('a'), faixa('b'), faixa('c'), faixa('e')):
        s = a + b + c
        g, h, i = s - c - e, s - b - e, s - a - e
        d, f = s - a - g, s - c - i
        if min(d, f, g, h, i) > 0 and d + e + f == s and g + h + i == s:
            yield {'soma': s, 'a': a, 'b': b, 'c': c, 'd': d, 'e': e, 'f': f, 'g': g, 'h': h, 'i': i}


REFERENCIAS.update({
    'Dividindo 40 por 6, qual é o resto?': lambda: len(range(40))-6*max(k for k in range(40) if 6*k<=40),
    'São 10 horas agora. Que horas o relógio vai marcar daqui a 100 horas? Responda de 0 a 23.': lambda: next((h for h in islice(cycle(range(24)),10+100,None)),0),
    'Dividido por 12, um número deixa resto 5. Que resto ele deixa na divisão por 4?': lambda: {n%4 for n in range(500) if n%12==5}.pop(),
    'Qual é o maior número de três algarismos que deixa resto 3 na divisão por 7?': lambda: max(n for n in range(100,1000) if n%7==3),
    '7 livros vão para 3 prateleiras. Em qualquer arrumação, sempre há uma prateleira com pelo menos quantos livros?': lambda: min(max(a,b,7-a-b) for a in range(8) for b in range(8-a)),
    'Num grupo de 25 pessoas, sempre há pelo menos quantas que fazem aniversário no mesmo mês?': lambda: next(k for k in range(1,26) if 12*k>=25),
    'Há 5 caixas. Quantos livros garantem que alguma caixa tenha 3 ou mais?': lambda: next(n for n in range(1,99) if -(-n//5)>=3),
    '30 alunos tiraram notas inteiras de 0 a 10. Sempre há pelo menos quantos com a mesma nota?': lambda: next(k for k in range(1,31) if len(range(0,11))*k>=30),
    'Um baralho tem 4 naipes, com 13 cartas cada. No mínimo, quantas cartas você tira para ter certeza de 5 do mesmo naipe?': lambda: next(n for n in range(1,99) if max(0,-(-n//4))>=5),
    'No mínimo, quantas pessoas garantem que 3 delas fazem aniversário no mesmo mês?': lambda: next(n for n in range(1,99) if -(-n//12)>=3),
    'Uma gaveta escura tem 10 meias pretas e 10 brancas. No mínimo, quantas você tira para ter certeza de 2 brancas?': lambda: next(n for n in range(1,21) if max(0,n-10)>=2),
    'Você escolhe números diferentes de 1 a 20. No mínimo, quantos garantem dois com diferença 10?': lambda: next(k for k in range(1,21) if all(any(x+10 in s for x in s) for s in map(set,combinations(range(1,21),k)))),
    'Você escolhe números inteiros quaisquer. No mínimo, quantos garantem dois com diferença múltipla de 6?': lambda: next(k for k in range(1,9) if all(len({x%6 for x in s})<k for s in combinations(range(18),k))),
    'Três números inteiros seguidos somam 72. Qual é o maior deles?': lambda: next(n+2 for n in range(99) if n+n+1+n+2==72),
    '5x − 8 = 2x + 13. Quanto vale x?': lambda: next(x for x in range(-99,99) if 5*x-8==2*x+13),
    'x/3 + x/4 = 14. Quanto vale x?': lambda: next(x for x in range(999) if Fraction(x,3)+Fraction(x,4)==14),
    'Uma mãe tem o triplo da idade do filho. Em 12 anos, terá o dobro. Quantos anos o filho tem hoje?': lambda: next(x for x in range(1,99) if 3*x+12==2*(x+12)),
    'x + y = 10, y + z = 14 e x + z = 12. Quanto vale x + y + z?': lambda: next(x+y+z for x in range(20) for y in range(20) for z in range(20) if x+y==10 and y+z==14 and x+z==12),
    'Para qual valor de k a equação x² − 6x + k = 0 tem uma raiz só?': lambda: next(k for k in range(100) if 36-4*k==0),
    'Para quantos números inteiros k a equação x² + kx + 4 = 0 não tem raiz real?': lambda: sum(1 for k in range(-50,51) if k*k-16<0),
    'Um boato começa com 3 pessoas. A cada hora, dobra o número de pessoas que sabem. Quantas sabem depois de 5 horas?': lambda: reduce(lambda p,_: p+p,range(5),3),
    'Quanto é 2¹⁰ ÷ 2⁷?': lambda: Fraction(1024,128),
    'A cada 3 horas, metade de um remédio sai do corpo. De 800 mg, quantos mg restam depois de 12 horas?': lambda: reduce(lambda p,_: p/2,range(12//3),800),
    'Quantos algarismos tem o número 2¹⁰ × 5¹⁰?': lambda: len(str(2**10*5**10)),
    '√50 fica mais perto de que número inteiro?': lambda: min(range(20),key=lambda n:abs(n-sqrt(50))),
    '√45 = k√5. Quanto vale k?': lambda: next(k for k in range(1,9) if k*k*5==45),
    'Quanto vale 16 elevado a 3/4?': lambda: next(n for n in range(99) if n**4==16**3),
    'Quanto é (√7 + √3) × (√7 − √3)?': lambda: round((sqrt(7)+sqrt(3))*(sqrt(7)-sqrt(3)),9),
    'Um triângulo tem ângulos de x, x + 20 e x + 40 graus. Quanto vale x?': lambda: next(x for x in range(180) if x+x+20+x+40==180),
    'Num triângulo retângulo, um ângulo agudo é o dobro do outro. Quantos graus tem o menor?': lambda: next(x for x in range(90) if x+2*x+90==180),
    'Dois ângulos lado a lado formam uma linha reta. Um é 4 vezes o outro. Quantos graus tem o menor?': lambda: next(x for x in range(180) if x+4*x==180),
    'Os ângulos de dentro de um polígono somam 1.260°. Quantos lados ele tem?': lambda: next(n for n in range(3,99) if (n-2)*180==1260),
    'Quantos graus tem cada canto de dentro de um octógono regular (8 lados)?': lambda: Fraction((8-2)*180,8),
    'Num triângulo retângulo, a hipotenusa mede 13 cm, e um cateto, 5 cm. Quanto mede o outro cateto, em cm?': lambda: next(x for x in range(99) if x*x+5*5==13*13),
    'Uma escada de 2,5 m alcança 2,4 m de altura num muro. A quantos metros do muro está o pé dela?': lambda: next(Fraction(x,10) for x in range(99) if x*x+24*24==25*25),
    'Uma tela mede 8 cm por 15 cm. Quantos centímetros tem a diagonal dela?': lambda: next(x for x in range(99) if x*x==8*8+15*15),
    'Num triângulo retângulo, a altura até a hipotenusa separa dois pedaços, de 2 e de 8. Quanto mede essa altura?': lambda: next(h for h in range(1,99) if h*h==2*8),
    'Três ruas paralelas cortam duas avenidas. Numa, os quarteirões medem 4 e 6. Na outra, o que fica ao lado do 4 mede 10. Quanto mede o seguinte?': lambda: Fraction(6,4)*10,
    'Uma tela retangular é cortada ao meio, e cada metade tem a mesma forma da tela. O lado maior é k vezes o menor. Quanto vale k²?': lambda: next(q for q in range(1,99) if abs(2/sqrt(q)-sqrt(q))<1e-9),
    'Um triângulo tem base 12 e altura 8. Um quadrado cabe dentro dele, com um lado na base e dois cantos nos outros lados. Quanto mede o lado do quadrado?': lambda: next(Fraction(k,10) for k in range(99) if 12*(8-Fraction(k,10))/8==Fraction(k,10)),
    'Uma roda tem raio de 7 cm. O contorno dela mede k × π cm. Quanto vale k?': lambda: 7+7,
    'Uma pizza tem 40 cm de diâmetro, e outra tem 20 cm. A área da maior é quantas vezes a da menor?': lambda: Fraction(20*20,10*10),
    'A área de um círculo é 64π cm². O contorno dele mede k × π cm. Quanto vale k?': lambda: next(2*r for r in range(99) if r*r==64),
    'Uma pista em forma de anel tem raio de dentro 5 e raio de fora 7. A área é k × π. Quanto vale k?': lambda: 7**2-5**2,
    'Um arco de 60° fica num círculo de raio 9. O comprimento do arco é k × π. Quanto vale k?': lambda: Fraction(60,360)*2*9,
    'π radianos são 180°. Quantos graus são π/3 radianos?': lambda: round(degrees(pi/3),6),
    'Uma figura foi ampliada: cada lado ficou 3 vezes maior. A área ficou quantas vezes maior?': lambda: len(list(product(range(3),repeat=2))),
    'Uma maquete usa a escala 1 : 50. Uma parede tem 40 cm na maquete. Quantos metros ela tem de verdade?': lambda: Fraction(40*50,100),
    'Uma maquete usa a escala 1 : 10. Uma caixa ocupa 2 cm³ na maquete. Quantos cm³ ela ocupa de verdade?': lambda: 2*len(list(product(range(10),repeat=3))),
    'Um logotipo de área 9 foi ampliado sem deformar. A nova área é 144. Os lados ficaram quantas vezes maiores?': lambda: next(k for k in range(1,99) if 9*k*k==144),
    'Uma maquete tem escala 1:20. O volume do prédio é quantas vezes o da maquete?': lambda: prod([20]*3),
    'Um ponto está em (4, 6). A figura toda cresce 2,5 vezes a partir da origem (0, 0). Qual é o novo x do ponto?': lambda: Fraction(5,2)*4,
    'f(x) = 2x + 1 e g(x) = x². Quanto vale f(g(3))?': lambda: (lambda f,g: f(g(3)))(lambda x:x+x+1, lambda x:x*x),
    'Em g(x) = 5/(2x + 6), qual é o único valor de x que não pode entrar?': lambda: next(x for x in range(-50,50) if 2*x+6==0),
    'Qual é o menor valor que f(x) = (x + 4)² + 6 pode ter?': lambda: min((x+4)**2+6 for x in range(-50,50)),
    'Se f(x) = 2x + 1, para qual x temos f(x) = 13?': lambda: next(x for x in range(99) if 2*x+1==13),
    'Uma vela tem 20 cm e queima 2 cm por hora. Outra tem 14 cm e queima 1 cm por hora. Depois de quantas horas ficam iguais?': lambda: next(h for h in range(11) if 20-2*h==14-h),
    'Num gráfico de notas, a reta de tendência é y = 2,5x + 10, com x em horas de estudo. Quem estuda 4 horas a mais tem quantos pontos a mais, pela reta?': lambda: (Fraction(5,2)*(3+4)+10)-(Fraction(5,2)*3+10),
    'P(x) = x² − 6x + k, e P(2) = 0. Quanto vale k?': lambda: next(k for k in range(-50,50) if 2*2-6*2+k==0),
    'Dividido por x − 2, o polinômio x³ + kx + 4 deixa resto 20. Quanto vale k?': lambda: next(k for k in range(-50,50) if 2**3+2*k+4==20),
    'As raízes de x³ − 7x + 6 são 1, 2 e mais uma. Qual é a terceira?': lambda: next(x for x in range(-50,50) if x**3-7*x+6==0 and x not in (1,2)),
    'Qual é o resto da divisão de x¹⁰⁰ por x + 1?': lambda: reduce(lambda a,_: -a,range(100),1),
    'Uma PA começa em 20 e tem razão −3. Qual é o décimo termo?': lambda: list(range(20,-99,-3))[9],
    'Numa PA, o 5º termo é 17 e o 9º é 33. Qual é o 1º?': lambda: next(a for a in range(-99,99) for r in range(1,50) if a+4*r==17 and a+8*r==33),
    'Uma PA começa com 3, 6, 9… Quanto dá a soma dos 10 primeiros termos?': lambda: sum(range(3,31,3)),
    'Uma lista começa 3, 5, 9, 17. Cada número é o dobro do anterior menos 1. Qual é o próximo?': lambda: reduce(lambda a,_: 2*a-1,range(4),3),
    'Uma sequência começa em 100 e diminui 7 a cada termo. Em que posição aparece o primeiro termo negativo?': lambda: next(k+1 for k in range(99) if 100-7*k<0),
    'Uma escada tem 6 degraus. Você sobe 1 ou 2 degraus por passo. De quantos jeitos dá para chegar ao topo?': lambda: sum(1 for n in range(1,7) for p in product((1,2),repeat=n) if sum(p)==6),
    'Quanto dá 1 + 3 + 5 + … + 19?': lambda: sum(range(1,20,2)),
    'Quanto dá 2 + 4 + 6 + … + 16?': lambda: sum(range(2,17,2)),
    'Quanto dá 21 + 23 + 25 + … + 39?': lambda: sum(range(21,40,2)),
    'Helena está num grupo de 6 pessoas. De quantas duplas diferentes ela pode fazer parte?': lambda: sum(0 in d for d in combinations(range(6),2)),
    'São 8 times. Cada time joga duas vezes com cada um dos outros. Quantos jogos há ao todo?': lambda: 2*len(list(combinations(range(8),2))),
    'Numa festa, cada pessoa apertou a mão de todas as outras uma vez. Foram 36 apertos. Quantas pessoas havia?': lambda: next(n for n in range(2,99) if len(list(combinations(range(n),2)))==36),
    '6 objetos iguais vão para as caixas A, B e C. Nenhuma fica vazia. De quantos jeitos dá para repartir?': lambda: sum(1 for a,b,c in product(range(1,7),repeat=3) if a+b+c==6),
    'x + y + z = 7, com x, y e z inteiros maiores que zero. Quantas soluções existem?': lambda: sum(1 for t in product(range(1,8),repeat=3) if sum(t)==7),
    '4 objetos iguais vão para 4 caixas diferentes. Pode haver caixas vazias. De quantos jeitos dá para repartir?': lambda: sum(1 for t in product(range(5),repeat=4) if sum(t)==4),
    'Um grupo tem 5 alunos e 4 professores. Quantas equipes de 4 pessoas têm pelo menos um professor?': lambda: sum(1 for c in combinations(range(9),4) if any(x>=5 for x in c)),
    '10 pessoas vão se dividir em duas equipes de 5. As equipes não têm nome. De quantos jeitos isso pode ser feito?': lambda: len({frozenset([frozenset(c),frozenset(range(10))-frozenset(c)]) for c in combinations(range(10),5)}),
    'Uma urna tem 3 peças A e 5 peças B, com a mesma chance de sair. Qual é a chance de sair uma peça A? Responda com uma fração.': lambda: Fraction(sum(p=='A' for p in 'AAABBBBB'),8),
    'Um dado comum é lançado. Qual é a chance de sair um número maior que 4? Responda com uma fração.': lambda: Fraction(sum(f>4 for f in range(1,7)),6),
    'Um dado foi lançado, e saiu um número par. Qual é a chance de ele ser maior que 3? Responda com uma fração.': lambda: Fraction(sum(f>3 for f in (2,4,6)),3),
    'Um dado foi lançado, e saiu um número maior que 2. Qual é a chance de ele ser par? Responda com uma fração.': lambda: Fraction(sum(f%2==0 for f in (3,4,5,6)),4),
    'Uma urna tem 4 peças A e 4 peças B. Sai uma, ela volta, e sai outra. Qual é a chance de as duas serem A? Responda com uma fração.': lambda: Fraction(sum(x<4 and y<4 for x,y in product(range(8),repeat=2)),64),
    'Uma urna tem 4 peças A e 4 peças B. Saem duas, sem voltar. Qual é a chance de serem de tipos diferentes? Responda com uma fração.': lambda: Fraction(sum((x<4)!=(y<4) for x,y in permutations(range(8),2)),56),
    'Uma rifa tem 100 números a R$ 5 cada. O prêmio é de R$ 300. Em média, quantos reais se perdem por número comprado?': lambda: 5-Fraction(300,100),
    'Dois dados foram lançados, e a soma deu 8. Qual é a chance de um deles ser 6? Responda com uma fração.': lambda: (lambda P: Fraction(sum(6 in p for p in P),len(P)))([p for p in product(range(1,7),repeat=2) if sum(p)==8]),
    'Numa escola, 40% dos alunos são do 1º ano, e metade deles almoça ali. Dos outros, 30% almoçam ali. Quantos por cento da escola almoçam ali?': lambda: Fraction(40,100)*Fraction(50,100)*100+Fraction(60,100)*Fraction(30,100)*100,
    'Num triângulo retângulo, os catetos medem 12 e 5. Qual é a tangente do ângulo em frente ao cateto 12?': lambda: Fraction(12,5),
    'Num triângulo retângulo, os catetos medem 8 e 15. Qual é o cosseno do ângulo em frente ao cateto 8? Responda com uma fração.': lambda: Fraction(15,isqrt(8**2+15**2)),
    'O seno de um ângulo agudo é 20/29. Qual é a tangente dele? Responda com uma fração.': lambda: Fraction(20,isqrt(29**2-20**2)),
    'A altura da maré é h(t) = 3 + 2 × sen(πt/6), em metros, com t em horas. Qual é a maior altura?': lambda: round(max(3+2*sin(pi*t/60) for t in range(241)),6),
    'A altura da maré é h(t) = 3 + 2 × sen(πt/6), em metros, com t em horas. De quantas em quantas horas a onda se repete?': lambda: next(T for T in range(1,99) if all(abs(sin(pi*(t+T)/6)-sin(pi*t/6))<1e-9 for t in range(24))),
    'A altura da maré é h(t) = 3 + 2 × sen(πt/6), em metros, com t em horas. Em que hora acontece a primeira maré alta?': lambda: next(t for t in range(24) if abs(3+2*sin(pi*t/6)-5)<1e-9),
    'Uma roda-gigante vai de 2 m até 22 m de altura. A que altura fica o centro dela, em metros?': lambda: next(c for c in range(99) if c-2==22-c),
    'Uma piscina mede 10 m por 5 m, com 1,4 m de fundo. Quantos mil litros cabem nela? Use 1 m³ = 1.000 litros.': lambda: Fraction(10*5*14,10),
    'Uma pilha reta de 30 cartas ocupa 90 cm³. As cartas são empurradas, e a pilha fica torta. Quantos cm³ ela ocupa agora?': lambda: sum(Fraction(90,30) for _ in range(30)),
    'As três medidas de uma caixa dobram. O volume fica quantas vezes maior?': lambda: len(list(product(range(2),repeat=3))),
    'Um tanque de 40 cm por 25 cm tem água. Uma pedra entra, fica coberta, e a água sobe 3 cm. Qual é o volume da pedra, em cm³?': lambda: 40*25*3,
    'Uma pilha de moedas tem volume 90 cm³. Empurrada, ela fica torta, com a mesma altura. Qual é o volume agora, em cm³?': lambda: sum(10 for _ in range(9)),
    'Um prisma tem 10 de altura. A base é um triângulo retângulo com lados 3, 4 e 5. Qual é o volume?': lambda: Fraction(3*4,2)*10,
    'Uma lata tem raio 5 cm e altura 20 cm. Quantos litros cabem nela? Use π ≈ 3,14 e 1 litro = 1.000 cm³.': lambda: Fraction(314,100)*25*20/1000,
    'Qual é a distância do ponto (1, 2, 2) até a origem (0, 0, 0)?': lambda: dist((1,2,2),(0,0,0)),
    'O plano 2x + y + z = 10 passa pelo ponto (1, 2, z). Quanto vale z?': lambda: next(z for z in range(-50,50) if 2*1+2+z==10),
    'Se f(x) = x² − 1, quanto vale f(−3)?': lambda: (-3)*(-3)-1,
    'Um imposto cobra 10% só do que passa de R$ 2.000. Quem ganha R$ 3.500 paga quantos reais?': lambda: Fraction(10*len(range(2000,3500)),100),
    'Se f(x) = 3x, quanto vale f(−4)?': lambda: (-4)+(-4)+(-4),
    'A água custa R$ 4 por m³ até 10 m³ e R$ 6 por m³ que passar disso. Quantos reais custam 15 m³?': lambda: sum(4 if k<=10 else 6 for k in range(1,16)),
    'O gráfico de f passa pelo ponto (1, 4). O de g(x) = f(x − 2) + 3 é o mesmo desenho em outro lugar. Quanto vale g(3)?': lambda: (lambda f:(lambda g:g(3))(lambda x:f(x-2)+3))(lambda x:4-Fraction((x-1)**2,2)),
    'Uma função cumpre f(x + y) = f(x) × f(y), e f(1) = 2. Quanto vale f(5)?': lambda: reduce(lambda a,_: a*2,range(5),1),
    'Uma função cumpre f(x + 2) = f(x) + 5, e f(1) = 3. Quanto vale f(9)?': lambda: reduce(lambda a,_: a+5,range(1,9,2),3),
    'Uma função se repete a cada 6: f(x + 6) = f(x). Se f(2) = 9, quanto vale f(50)?': lambda: {x:9 for x in range(2,99,6)}[50],
    '24 das 40 pessoas votaram em A. Quantos por cento são?': lambda: next(p for p in range(101) if p*40==24*100),
    'Num gráfico de setores, a opção A tem 60%. Quantos graus tem o setor de A?': lambda: Fraction(60*360,100),
    'As notas foram 12, 15, 15, 18 e 30. Qual é a média?': lambda: mean([12,15,15,18,30]),
    'As notas foram 12, 15, 15, 18 e 30. Qual é a mediana?': lambda: median([12,15,15,18,30]),
    'O eixo de um gráfico começa em 90. As barras são 92 e 96, e uma parece 3 vezes a outra. Qual foi o aumento de verdade, em %? Use uma casa decimal.': lambda: round(Fraction(96-92,92)*100,1),
    'De 400 pessoas sorteadas, 120 usam bicicleta. A cidade tem 50 mil pessoas. Pela pesquisa, quantas usam bicicleta?': lambda: Fraction(120,400)*50000,
    'Quatro salários são de R$ 2.000 e um é de R$ 22.000. Quanto a média passa da mediana, em reais?': lambda: mean([2000]*4+[22000])-median([2000]*4+[22000]),
    'Num estacionamento há carros e motos. São 20 veículos e 58 rodas. Quantos carros há?': lambda: next(c for c in range(21) if 4*c+2*(20-c)==58),
    'Dois números somam 50, e um é o quádruplo do outro. Qual é o maior?': lambda: next(4*x for x in range(51) if x+4*x==50),
    '3x + 2y = 16 e x − y = 2. Quanto vale x?': lambda: next(x for x in range(20) for y in range(20) if 3*x+2*y==16 and x-y==2),
    'São 30 notas, só de R$ 5 e de R$ 20. O total é R$ 330. Quantas notas são de R$ 20?': lambda: next(x for x in range(31) if 20*x+5*(30-x)==330),
    'Um barco anda 24 km a favor da correnteza em 2 h. Volta contra ela em 3 h. Qual é a velocidade da correnteza, em km/h?': lambda: next(r for r in range(1,20) for b in range(1,40) if (b+r)*2==24 and (b-r)*3==24),
    '2 cadernos e 3 canetas custam R$ 32. 4 cadernos e 1 caneta custam R$ 44. Quanto custa um caderno, em reais?': lambda: next(x for x in range(99) for y in range(99) if 2*x+3*y==32 and 4*x+y==44),
    'Uma máquina dobra o número que entra e depois soma 3. Saiu 17. Que número entrou?': lambda: next(x for x in range(99) if x+x+3==17),
    'Uma máquina dobra o número que entra e depois soma 3. Que número sai igual ao que entrou?': lambda: next(x for x in range(-50,50) if 2*x+3==x),
    'A máquina A dobra e depois soma 3. A máquina B soma 3 e depois dobra. Com a mesma entrada, quanto a B dá a mais?': lambda: {2*(x+3)-(2*x+3) for x in range(-9,9)}.pop(),
    'A água custa R$ 5 por m³ até 10 m³. O que passa disso custa R$ 8 por m³. Quanto custam 14 m³, em reais?': lambda: sum(5 if k<=10 else 8 for k in range(1,15)),
    'A água custa R$ 5 por m³ até 10 m³. O que passa disso custa R$ 8 por m³. A conta foi R$ 106. Quantos m³ foram gastos?': lambda: next(n for n in range(99) if sum(5 if k<=10 else 8 for k in range(1,n+1))==106),
    'Um estacionamento cobra R$ 12 pela 1ª hora e R$ 5 por hora a mais. Hora começada conta inteira. Quanto custam 3h20, em reais?': lambda: 12+5*(ceil(Fraction(200,60))-1),
    'f(x) = x² + 1 se x é zero ou mais. f(x) = 1 − x se x é negativo. Quanto vale f(2) + f(−2)?': lambda: (lambda f: f(2)+f(-2))(lambda x: x*x+1 if x>=0 else 1-x),
    'Quantas palavras diferentes se formam com as letras A, A, B e C, usando todas?': lambda: len(set(permutations('AABC'))),
    'O histograma mostra o tempo de ônibus de 40 pessoas. Quantos por cento levam 20 minutos ou mais?': lambda: Fraction(12+8,6+14+12+8)*100,
    'A tabela mostra 9 idades: à esquerda, a dezena; à direita, as unidades. Qual é a mediana?': lambda: median([12,15,18,20,23,27,31,34,36]),
    'No gráfico, a caixa guarda a metade central das notas. Quanto mede a caixa, do começo ao fim dela?': lambda: 45-20,
    'Um terreno quadrado tem área de 169 m². Quantos metros tem o lado?': lambda: next(x for x in range(99) if sum(x for _ in range(x))==169),
    '√72 = k√2. Quanto vale k?': lambda: next(k for k in range(99) if k*k*2==72),
    'Um cubo tem volume de 343 cm³. Quantos centímetros tem a aresta?': lambda: next(x for x in range(99) if x*x*x==343),
    'Quanto √9 + √16 dá a mais que √(9 + 16)?': lambda: isqrt(9)+isqrt(16)-isqrt(9+16),
    'Quanto vale √0,09?': lambda: next(Fraction(k,10) for k in range(99) if Fraction(k,10)**2==Fraction(9,100)),
    'Quanto vale a raiz cúbica de −27?': lambda: next(n for n in range(-9,9) if n**3==-27),
    '1/√2 = √2/k. Quanto vale k?': lambda: round(sqrt(2)*sqrt(2),9),
    '√x = 3√2. Quanto vale x?': lambda: next(x for x in range(1,99) if abs(sqrt(x)-3*sqrt(2))<1e-9),
    'Um código tem três algarismos. O do meio é 7. O primeiro é o dobro do último. Os três somam 16. Qual é o código?': lambda: next(100*a+70+c for a in range(1,10) for c in range(10) if a==2*c and a+7+c==16),
    'Uma cidade tem 3,2 × 10⁵ habitantes. Escreva esse número por inteiro.': lambda: int(Fraction(32,10)*10*10*10*10*10),
    'Quantos números de três algarismos, maiores que 500, têm todos os algarismos pares?': lambda: sum(all(d in '02468' for d in str(n)) for n in range(501,1000)),
    'Uma senha tem três algarismos diferentes e não começa com zero. Quantas senhas existem?': lambda: sum(len(set(str(n)))==3 for n in range(100,1000)),
    'Um mol tem 6,02 × 10²³ partículas. Quantos algarismos tem esse número escrito por inteiro?': lambda: len(str(602*10**21)),
    'Um vírus mede 1,2 × 10⁻⁷ m. Quantos deles, em fila, cobrem 6 × 10⁻⁵ m?': lambda: Fraction(6,10**5)/Fraction(12,10**8),
    '(3 × 10⁴) × (5 × 10³) = 1,5 × 10ⁿ. Qual é o valor de n?': lambda: next(n for n in range(30) if Fraction(15,10)*10**n==30000*5000),
    'Quanto é 4,1 × 10⁶ − 9,5 × 10⁵? Escreva por inteiro.': lambda: 4100000-950000,
    'O saldo de uma conta era de −35 reais. Depois de um depósito, passou a 120 reais. De quantos reais foi o depósito?': lambda: next(d for d in range(500) if -35+d==120),
    '□ + □ + 14 = 50. O mesmo número vai nos dois quadrados. Qual é ele?': lambda: next(x for x in range(99) if x+x+14==50),
    'Uma balança está em equilíbrio. De um lado há 3 caixas iguais e 4 kg. Do outro, 1 caixa e 18 kg. Quantos quilos tem cada caixa?': lambda: next(x for x in range(99) if 3*x+4==x+18),
    '△ + □ = 17 e △ + △ + □ = 25. Quanto vale o □?': lambda: next(q for t in range(30) for q in range(30) if t+q==17 and 2*t+q==25),
    'Uma corrida custa R$ 12 fixos mais R$ 2 por quilômetro. O total foi R$ 78. Quantos quilômetros andou?': lambda: next(x for x in range(99) if 12+2*x==78),
    '2x + 3(x − 4) = 23. Quanto vale x?': lambda: next(x for x in range(99) if 2*x+3*(x-4)==23),
    '3n − 8 = n + 14. Quanto vale n?': lambda: next(n for n in range(99) if 3*n-8==n+14),
    '(x − 1)/2 + (x + 1)/3 = 4. Quanto vale x?': lambda: next(x for x in range(99) if Fraction(x-1,2)+Fraction(x+1,3)==4),
    'Helena dá a Júlio tantas fichas quantas ele tem. Depois, Júlio dá a Helena tantas quantas ela tem agora. Cada um termina com 16. Com quantas Helena começou?': lambda: next(h for h in range(1,32) if (lambda j:h>j and (h-j)*2==16 and 2*j-(h-j)==16)(32-h)),
    'As torneiras A e B enchem um tanque em 6 horas. B e C, em 10 horas. A e C, em 7,5 horas. Em quantas horas as três enchem juntas?': lambda: 1/((Fraction(1,6)+Fraction(1,10)+1/Fraction(15,2))/2),
    'Um galão tem 10 litros de suco puro. Você tira 2 litros, completa com água e mistura. Faz isso 2 vezes. Quantos litros de suco puro ficam?': lambda: 10*Fraction(8,10)**2,
    'Helena é a 8ª da fila, contando da frente. Contando de trás, ela é a 13ª. Quantas pessoas há na fila?': lambda: next(n for n in range(8,99) if list(range(n,0,-1)).index(8)+1==13),
    'Numa fila de 30 pessoas, Júlio é o 12º, contando da frente. Que lugar ele ocupa, contando de trás?': lambda: list(range(30,0,-1)).index(12)+1,
    'Dedé é o 5º da fila. Debinha está mais atrás, e há 7 pessoas entre os dois. Que lugar ela ocupa?': lambda: next(d for d in count(6) if len(range(6,d))==7),
    'As páginas de um livro vão de 1 a 120. Quantos algarismos são usados para numerar todas?': lambda: len(''.join(str(p) for p in range(1,121))),
    'Numa fila de 10 pessoas, Helena é a 8ª da esquerda, e Júlio é o 7º da direita. Quantas pessoas há entre os dois?': lambda: abs(8-(10+1-7))-1,
    'Uma mesa redonda tem 12 cadeiras iguais, de 1 a 12, em ordem. Que cadeira fica bem em frente à 5?': lambda: (5-1+12//2)%12+1,
    'Numa fila de 10 pessoas, Dedé tem à direita o dobro de pessoas que tem à esquerda. Em que lugar da esquerda ele está?': lambda: next(p for p in range(1,11) if 10-p==2*(p-1)),
    'Numa mesa redonda, as cadeiras iguais são numeradas em ordem, a partir de 1. A cadeira 7 fica bem em frente à 18. Quantas cadeiras há?': lambda: next(n for n in range(18,99,2) if (7-1+n//2)%n+1==18),
    'Numa escola com 240 alunos, 3/8 vão a pé. Quantos alunos vão a pé?': lambda: sum(1 for k in range(240) if k%8<3),
    'O tanque estava com 2/5 da gasolina. Com mais 35 litros, ficou com 3/4. Quantos litros cabem no tanque?': lambda: next(x for x in range(1,999) if Fraction(2,5)*x+35==Fraction(3,4)*x),
    'Uma torneira enche o tanque em 3 horas. Outra enche em 6 horas. Com as duas abertas, em quantas horas o tanque enche?': lambda: next(Fraction(t,60) for t in range(1,999) if Fraction(t,180)+Fraction(t,360)==1),
    'São 2 litros de suco com 10% de polpa. Quantos litros de polpa pura é preciso juntar para chegar a 25%?': lambda: next(Fraction(k,100) for k in range(300) if (Fraction(2,10)+Fraction(k,100))/(2+Fraction(k,100))==Fraction(1,4)),
    'Uma cidade de 500 mil habitantes teve 60 casos de uma doença. Quantos casos são por 100 mil habitantes?': lambda: Fraction(60*100000,500000),
    'Um carro faz 12 km por litro na cidade e 15 km por litro na estrada. Quantos litros gasta em 60 km de cidade e 60 km de estrada?': lambda: Fraction(60,12)+Fraction(60,15),
    'Um carro andou 120 km com 9 litros, na cidade e na estrada. Quantos km fez por litro, em média? Use uma casa depois da vírgula.': lambda: round(120/9,1),
    'Um preço subiu 20% e depois caiu 20%. No fim, ficou quantos por cento abaixo do começo?': lambda: 100-Fraction(100)*120/100*80/100,
    'Some 1/2 + 1/4 + 1/8 + 1/16 e continue, sempre com a metade da parcela de antes. De que número a soma se aproxima cada vez mais?': lambda: round(sum(Fraction(1,2**k) for k in range(1,60)),9),
    'O número 0,272727… repete o 27 sem parar. Que fração é igual a ele? Escreva com os menores números.': lambda: Fraction(27,99),
    'Quadrados de palito ficam colados em fila. O 1º usa 4 palitos, e cada novo usa mais 3. Quantos palitos há em 10 quadrados?': lambda: 4+sum(3 for _ in range(9)),
    'Quadrados de palito ficam colados em fila. O 1º usa 4 palitos, e cada novo usa mais 3. Com 61 palitos, quantos quadrados saem?': lambda: next(n for n in range(1,99) if 4+3*(n-1)==61),
    'Bolinhas formam triângulos: 1, 3, 6, 10… Quantas bolinhas tem o 8º triângulo?': lambda: sum(range(1,9)),
    '1/7 = 0,142857142857… Que algarismo está na 100ª casa depois da vírgula?': lambda: (10**100//7)%10,
    '12 pontos estão numa roda, de 0 a 11. Você sai do 0 e pula sempre 5 pontos. Depois de quantos pulos volta ao 0 pela primeira vez?': lambda: next(k for k in range(1,99) if 5*k%12==0),
    'Quanto dá 1 + 2 − 3 + 4 + 5 − 6 + 7 + 8 − 9 + …, seguindo assim até + 100?': lambda: sum((-n if n%3==0 else n) for n in range(1,101)),
    'Uma máquina escreve 123123123… e para no 100º algarismo. Quanto dá a soma de todos os algarismos?': lambda: sum(int(d) for d in ("123"*50)[:100]),
    'A cada 3 peças claras há 5 escuras. São 40 peças ao todo. Quantas são claras?': lambda: next(3*k for k in range(99) if 3*k+5*k==40),
    '6 torneiras iguais enchem uma piscina em 4 horas. Em quantas horas 8 torneiras enchem?': lambda: next(h for h in range(1,99) if 8*h==6*4),
    'Num mapa, 1 cm vale 200.000 cm. Duas cidades ficam a 7 cm no mapa. Quantos quilômetros há entre elas?': lambda: Fraction(7*200000,100*1000),
    'Um mapa tem escala 1:25.000. Um caminho de 6 km mede quantos centímetros no mapa?': lambda: Fraction(6*100000,25000),
    'Uma planta tem escala 1:1.000. Um terreno ocupa 6 cm² nela. Quantos m² ele tem de verdade?': lambda: 6*Fraction(1000,100)**2,
    'Num mapa-múndi, uma ilha perto do polo aparece com comprimento e largura 2 vezes maiores que o certo. A área dela aparece quantas vezes maior?': lambda: len(list(product(range(2),repeat=2))),
    'Um piso mede 480 cm por 360 cm. Quantos centímetros tem o lado da maior placa quadrada que cobre tudo sem cortar?': lambda: max(d for d in range(1,361) if 480%d==0 and 360%d==0),
    'Um piso mede 480 cm por 360 cm. As placas quadradas têm 120 cm de lado. Quantas são precisas?': lambda: sum(1 for x in range(0,480,120) for y in range(0,360,120)),
    'Dois números têm mdc 6, e o produto deles é 432. Qual é o mmc deles?': lambda: {lcm(a,b) for a in range(1,433) for b in range(1,433) if a*b==432 and gcd(a,b)==6}.pop(),
    'Duas pessoas saem juntas numa pista. Uma dá a volta em 90 s, e a outra, em 120 s. Quando voltam a se encontrar na saída, quantas voltas deu a mais rápida?': lambda: next(k for k in range(1,99) if 90*k%120==0),
    'Três luzes piscam juntas agora. Elas repetem a cada 4, 6 e 10 segundos. Em quantos segundos piscam juntas de novo?': lambda: next(t for t in range(1,999) if t%4==t%6==t%10==0),
    'Dois sinais tocam juntos agora. Um repete a cada 12 s, e o outro, a cada 18 s. Contando este toque, quantas vezes tocam juntos em 10 minutos?': lambda: sum(t%12==0 and t%18==0 for t in range(0,601)),
    'Dois números positivos somam 60, e o maior divisor comum deles é 6. Quantos pares existem? 6 e 54 é o mesmo par que 54 e 6.': lambda: sum(1 for a in range(1,31) if gcd(a,60-a)==6),
    'O maior divisor comum de 2⁶ − 1 e 2⁴ − 1 é 2² − 1. Qual é o maior divisor comum de 2¹⁵ − 1 e 2¹⁰ − 1?': lambda: gcd(2**15-1,2**10-1),
    'Um restaurante tem 5 entradas, 4 pratos e 3 sobremesas. Quantas refeições dá para montar, com um item de cada?': lambda: len(list(product(range(5),range(4),range(3)))),
    'Um código tem 2 letras e depois 1 algarismo. As 26 letras e os 10 algarismos podem se repetir. Quantos códigos existem?': lambda: sum(1 for _ in product(range(26),range(26),range(10))),
    'De A até B há 4 estradas, e de B até C há 3. Há também 2 estradas diretas de A até C. De quantos jeitos dá para ir de A até C?': lambda: len([(i,j) for i in range(4) for j in range(3)]+list(range(2))),
    'Uma bandeira tem 3 faixas. Há 4 cores, e faixas vizinhas não podem ter a mesma cor. Quantas bandeiras existem?': lambda: sum(a!=b and b!=c for a,b,c in product(range(4),repeat=3)),
    'Um código tem 3 algarismos, de 0 a 9. Dois vizinhos não podem ser iguais. Quantos códigos existem?': lambda: sum(1 for a,b,c in product(range(10),repeat=3) if a!=b and b!=c),
    'Um cadeado tem 3 rodas, de 0 a 9. Testar um código leva 1 segundo. Em quantos minutos dá para testar todos? Arredonde para cima.': lambda: ceil(Fraction(len(list(product(range(10),repeat=3))),60)),
    'Uma senha tem 4 algarismos. Os 3 primeiros são ímpares, e o último é par. Pode repetir. Quantas senhas existem?': lambda: sum(1 for p in product(range(10),repeat=4) if all(x%2 for x in p[:3]) and p[3]%2==0),
    'Um caminho vai de (1, 2) até (5, 5), só para a direita e para cima, um passo por vez. Quantos passos ele tem?': lambda: len(range(1,5))+len(range(2,5)),
    'Um ponto começa em (3, 4), anda 5 para a esquerda e 6 para baixo. Qual é o y dele agora?': lambda: 4-sum(1 for _ in range(6)),
    'Na grade, quantos caminhos diferentes vão de (0, 0) até (3, 1), só para a direita e para cima?': lambda: len(set(permutations('DDDC'))),
    'De (0, 0) até (3, 3), só para a direita e para cima. Quantos caminhos passam pelo ponto (1, 1)?': lambda: sum(1 for p in product("DC",repeat=6) if p.count("D")==3 and p[:2].count("D")==1),
    'Quantos sinais diferentes têm 2 traços e 3 pontos, em qualquer ordem?': lambda: len(set(permutations("--..."))),
    'Um terreno em L é um retângulo de 8 m por 6 m sem um canto de 3 m por 2 m. Qual é a área dele, em m²?': lambda: sum(not(x>=5 and y<2) for x in range(8) for y in range(6)),
    'O lado de um quadrado aumentou 10%. Quantos por cento a área aumentou?': lambda: sum(1 for _ in product(range(11),repeat=2))-100,
    'Um retângulo tem perímetro de 30 cm, e um lado é o dobro do outro. Qual é a área dele, em cm²?': lambda: next(2*x*x for x in range(30) if x+x+2*x+2*x==30),
    'Hexágonos regulares se encaixam em volta de um ponto, sem deixar espaço. Quantos se encontram ali?': lambda: next(k for k in range(1,9) if k*Fraction((6-2)*180,6)==360),
    'Uma foto de 30 por 20 ganha uma moldura de largura 5 em toda a volta. Qual é a área só da moldura?': lambda: sum(1 for x in range(40) for y in range(30) if not (5<=x<35 and 5<=y<25)),
    'Um retângulo tem área 36 e lados inteiros. Qual é o menor contorno possível?': lambda: min(2*(a+36//a) for a in range(1,37) if 36%a==0),
    'Num quadrado, o contorno e a área são o mesmo número. Quanto mede o lado?': lambda: next(x for x in range(1,99) if 4*x==x*x),
    'O ponto (3, 2) é refletido no eixo y. Qual é o x do novo ponto?': lambda: round((-(3+2j).conjugate()).real),
    'O ponto (4, 1) gira 90° em volta da origem, no sentido contrário ao do relógio. Qual é o x do novo ponto?': lambda: round(((4+1j)*1j).real),
    'O ponto (2, 5) gira 180° em volta da origem. Qual é o y do novo ponto?': lambda: round(((2+5j)*1j*1j).imag),
    'O ponto (2, 4) é ampliado 3 vezes a partir da origem. Qual é o y do novo ponto?': lambda: 4+4+4,
    'Qual é a distância entre os pontos (−2, 1) e (3, 13)?': lambda: dist((-2,1),(3,13)),
    'Você sai de (0, 3), encosta no eixo x e vai até (8, 3). Quanto mede o caminho mais curto?': lambda: min(hypot(x/100,3)+hypot(8-x/100,3) for x in range(801)),
    'Um círculo tem centro em (1, 1) e passa por (4, 5). Quanto mede o raio?': lambda: dist((1,1),(4,5)),
    'Um cubo de 3 por 3 por 3 cubinhos foi pintado por fora. Quantos cubinhos têm 3 faces pintadas?': lambda: sum(sum(v in (0,2) for v in p)==3 for p in product(range(3),repeat=3)),
    'Um cubo de 3 por 3 por 3 cubinhos foi pintado por fora. Quantos cubinhos têm só 2 faces pintadas?': lambda: sum(sum(v in (0,2) for v in p)==2 for p in product(range(3),repeat=3)),
    'Um cubo de 4 por 4 por 4 cubinhos foi pintado por fora. Quantos cubinhos têm só 2 faces pintadas?': lambda: sum(sum(v in (0,3) for v in p)==2 for p in product(range(4),repeat=3)),
    'Um cubo de 4 por 4 por 4 cubinhos foi pintado por fora. Quantos cubinhos ficaram sem tinta?': lambda: sum(sum(v in (0,3) for v in p)==0 for p in product(range(4),repeat=3)),
    'Três cubos de aresta 2 são colados em fila. Qual é a área de fora da peça?': lambda: 2*(6*2+6*2+2*2),
    'Uma caixa sem tampa tem fundo de 10 por 10 e altura 5. Qual é a área de papelão, sem sobras?': lambda: 10*10+2*10*5+2*10*5,
    'Um cubo 4 por 4 por 4 foi pintado por fora e cortado em cubinhos. Quantos cubinhos têm só 1 face pintada?': lambda: sum(1 for p in product(range(4),repeat=3) if sum(c in (0,3) for c in p)==1),
    'Um cubo de aresta 3 ganha um furo quadrado de 1 por 1, de uma face até a outra. Qual é a área total, contando o lado de dentro?': lambda: 6*9-2*1+4*(1*3),
    '28 pessoas usam o aplicativo A ou o B. 17 usam o A e 15 usam o B. Quantas usam os dois?': lambda: next(x for x in range(16) if (17-x)+x+(15-x)==28),
    'Numa turma de 36 pessoas, 21 leem, 19 jogam e 9 fazem os dois. Quantas não fazem nenhum?': lambda: 36-len(set(range(21))|set(range(12,31))),
    '12 pessoas só leem, 8 só jogam, 3 fazem os dois e 2 não fazem nada. Quantos por cento dessas pessoas leem?': lambda: Fraction(100*(12+3),12+8+3+2),
    'Três clubes têm 10, 8 e 7 pessoas. Três pessoas estão nos 3 clubes, e as outras, em um só. Quantas pessoas há ao todo?': lambda: len({("m",k) for k in range(3)}|{(c,k) for c,n in zip("abc",(10,8,7)) for k in range(n-3)}),
    'Uma prova vale peso 2, e a outra, peso 3. As notas foram 6 e 8, nessa ordem. Qual é a média?': lambda: Fraction(6*2+8*3,2+3),
    'A variância é a média dos quadrados das distâncias até a média. Qual é a variância de 5, 7 e 9? Use uma casa decimal.': lambda: round(pvariance([5,7,9]),1),
    'O desvio padrão é a raiz da variância. Qual é o desvio padrão de 2, 4, 4, 4, 5, 5, 7 e 9?': lambda: pstdev([2,4,4,4,5,5,7,9]),
    'De 30 pessoas, 15 usam A, 12 usam B e 10 usam C. São 5 em A e B, 4 em A e C, 3 em B e C, e 2 nos três. Quantas não usam nenhum?': lambda: 30-(15+12+10-5-4-3+2),
    'Quanto é 47 × 12? Separe o 12 em 10 + 2.': lambda: sum(47 for _ in range(12)),
    'Cada ingresso custa R$ 18,50. Quantos reais custam 12 ingressos?': lambda: sum(Fraction(1850,100) for _ in range(12)),
    'Uma foto tem 1.920 por 1.080 pontos. Quantos milhões de pontos são? Responda com uma casa depois da vírgula.': lambda: round(1920*1080/1000000,1),
    '(x + 3)(x + 2) = x² + □x + 6. Que número vai no □?': lambda: (1+3)*(1+2)-1-6,
    'Um carro vai a 60 km/h e volta pelo mesmo caminho a 40 km/h. Qual é a velocidade média da viagem toda, em km/h?': lambda: Fraction(240)/(Fraction(120,60)+Fraction(120,40)),
    'Há 6 litros de suco com 60% de polpa. Quantos litros de suco com 30% de polpa é preciso juntar para ficar com 40%?': lambda: next(x for x in range(99) if 60*6+30*x==40*(6+x)),
    'Um bloco de metal de 5 kg tem 80% de cobre. Quantos quilos de outro metal é preciso juntar para o cobre ficar em 50%?': lambda: next(x for x in range(99) if 2*Fraction(80*5,100)==5+x),
    'Um salário subiu 10%, e os preços subiram 25%. O salário compra quantos por cento a menos que antes?': lambda: 100-Fraction(110,125)*100,
    'Um número deixa resto 7 na divisão por 12. Que resto ele deixa na divisão por 4?': lambda: list({n%4 for n in range(7,5000,12)})[0],
    'Qual é o resto de 3¹⁰⁰ na divisão por 8?': lambda: 3**100%8,
    'Em grupos de 3, sobram 2 pessoas. Em grupos de 5, sobram 3. Em grupos de 7, sobram 2. Qual é o menor número de pessoas?': lambda: next(n for n in range(1,999) if n%3==2 and n%5==3 and n%7==2),
    'Há 22 palitos na mesa. Na sua vez, cada um tira 1, 2 ou 3. Quem tira o último ganha. Quantos você tira primeiro para garantir a vitória?': lambda: next(k for k in (1,2,3) if not reduce(lambda g,n:g+[any(not g[n-j] for j in (1,2,3) if n>=j)],range(1,30),[False])[22-k]),
    'Um arquivo de 1,5 GB é baixado a 12 MB por segundo. Quantos segundos leva? Use 1 GB = 1.000 MB.': lambda: next(t for t in range(999) if 12*t>=1500),
    'Um carro anda a 72 km/h. Quantos metros ele anda em 1 segundo?': lambda: Fraction(72*1000,60*60),
    'Uma cidade tem 90 mil habitantes em 45 km². Quantos habitantes há, em média, em cada km²?': lambda: next(x for x in range(9999) if 45*x==90000),
    '0,000008 = 8 × 10ⁿ. Qual é o valor de n?': lambda: next(n for n in range(-12,12) if Fraction(8)*Fraction(10)**n==Fraction(8,1000000)),
    'Cada passageiro pode levar 23 kg. Três malas pesam 8,4 kg, 9,25 kg e 5.900 g. De quantos gramas passou?': lambda: 8400+9250+5900-23000,
    'Uma foto ocupa 4 MB. Quantas fotos cabem em 2 TB? Use 1 TB = 1.000.000 MB.': lambda: next(n for n in range(0,10**6,1000) if 4*n==2*10**6),
    'Um vídeo tem 1h45 de duração. Em quantos minutos ele termina na velocidade 1,25×?': lambda: Fraction(105*100,125),
    'Uma torneira pinga 1 gota por segundo. 20 gotas fazem 1 mL. Quantos litros se perdem em 1 dia?': lambda: Fraction(24*60*60,20*1000),
    '5 impressoras imprimem 5 pôsteres em 5 minutos. Quantas impressoras imprimem 100 pôsteres em 100 minutos?': lambda: Fraction(100)/(Fraction(100)/5),
    'A Terra dá uma volta de 360° em 24 horas. Quantos graus ela gira em 1 hora?': lambda: next(x for x in range(99) if 24*x==360),
    'A cada 15° para leste, o relógio adianta 1 hora. Duas cidades estão a 45° uma da outra. Quantas horas de diferença há entre elas?': lambda: next(h for h in range(24) if 15*h==45),
    'Um terreno mede 120 m por 75 m. Quantos hectares ele tem? Use 1 ha = 10.000 m².': lambda: Fraction(120*75,10000),
    'Um ano tem 365 dias. Qual é o maior número de domingos que ele pode ter?': lambda: max(sum(1 for d in range(365) if (d+s)%7==0) for s in range(7)),
    'Use 0, 3, 4 e 8, uma vez cada. Qual é o maior número ímpar de quatro algarismos?': lambda: max(int(''.join(p)) for p in permutations('0348') if int(p[3])%2 and p[0]!='0'),
    'Use 0, 3, 5 e 8, uma vez cada. Qual é o menor múltiplo de 5 com quatro algarismos?': lambda: min(int(''.join(p)) for p in permutations('0358') if p[0]!='0' and p[3] in '05'),
    'Apague dois algarismos de 73924, sem mudar a ordem dos outros. Qual é o maior número que pode sobrar?': lambda: max(int(''.join(p)) for p in combinations('73924',3)),
    'Dois números inteiros e positivos somam 15. Qual é o maior produto que eles podem ter?': lambda: max(a*(15-a) for a in range(1,15)),
    'Uma encomenda pesa 3,75 kg. Outra pesa 1,8 kg. Quantos quilos as duas pesam juntas?': lambda: Fraction(375,100)+Fraction(18,10),
    'Um fone custava R$ 80 e subiu 25%. Quantos reais ele custa agora?': lambda: Fraction(80)*125/100,
    'Numa escola, 20% dos alunos iam de bicicleta. Agora são 25%. Quantos pontos percentuais a mais?': lambda: sum(1 for k in range(1,101) if 20<k<=25),
    'O grupo da bicicleta tinha 20 alunos e agora tem 25. De quantos por cento foi o aumento?': lambda: next(p for p in range(200) if 20*(100+p)==25*100),
    'A medida 0,00420 m tem quantos algarismos significativos?': lambda: len('000420'.lstrip('0')),
    'Um sinal de rádio anda 3 × 10⁸ m por segundo. Uma sonda está a 7,5 × 10¹¹ m. Quantos segundos o sinal leva até ela?': lambda: Fraction(75*10**10,3*10**8),
    'O desemprego foi de 12% para 9%. Comparada com o começo, a queda foi de quantos por cento?': lambda: next(p for p in range(101) if 12*(100-p)==9*100),
    'Um país produz 8,4 × 10¹² reais por ano e tem 2,1 × 10⁸ pessoas. Quantos reais dá por pessoa? Escreva por inteiro.': lambda: Fraction(84*10**11,21*10**7),
    '(x + 4)² = x² + □x + 16. Que número vai no □?': lambda: (1+4)**2-1-16,
    'Quanto é 15% de 260?': lambda: Fraction(15*260,100),
    'Com 20% de desconto, uma mochila sai por R$ 240. Quantos reais ela custava antes?': lambda: next(p for p in range(1000) if p*80==240*100),
    'Uma ação valia R$ 200. Subiu 10% e depois caiu 10%. Quantos reais ela vale agora?': lambda: Fraction(200)*110/100*90/100,
    'Quanto é 99²? Use (100 − 1)².': lambda: sum(99 for _ in range(99)),
    'Quanto é 47 × 53? Use (50 − 3) × (50 + 3).': lambda: sum(47 for _ in range(53)),
    '(2x + 3)(x − 5) = 2x² + □x − 15. Que número vai no □?': lambda: (2+3)*(1-5)-2+15,
    '(x + 4)² − (x − 1)² = 65. Quanto vale x?': lambda: next(x for x in range(-50,50) if (x+4)**2-(x-1)**2==65),
    'Quanto é 97 × 103? Use (100 − 3) × (100 + 3).': lambda: 97*103,
    'Um passeio leva 1.000 pessoas. Cada ônibus tem 44 lugares. Quantos ônibus são precisos?': lambda: next(n for n in range(99) if 44*n>=1000),
    '1.000 figurinhas são divididas em partes iguais entre 7 pessoas. Quantas sobram?': lambda: len(range(1000))-7*max(k for k in range(500) if 7*k<=1000),
    'De 1 a 100, quantos números deixam resto 1 na divisão por 3?': lambda: sum(n%3==1 for n in range(1,101)),
    'Qual é o resto de 2¹⁰ dividido por 7?': lambda: (2**10)%7,
    'Qual é o último algarismo de 7²⁰²⁶?': lambda: 7**2026%10,
    'Dividido por 9, um número deixa resto 4. Outro deixa resto 7. Que resto deixa a soma deles?': lambda: {(9*a+4+9*b+7)%9 for a in range(9) for b in range(9)}.pop(),
    'Qual é o menor número maior que 1 que deixa resto 1 na divisão por 2, por 3 e por 5?': lambda: next(n for n in range(2,999) if all(n%d==1 for d in (2,3,5))),
    'De 2 em 2, 3 em 3, 4 em 4, 5 em 5 ou 6 em 6, sempre sobra 1 cadeira. De 7 em 7, não sobra nenhuma. Qual é o menor número de cadeiras?': lambda: next(n for n in range(7,9999,7) if all(n%d==1 for d in range(2,7))),
    'Num quadrado mágico, cada linha, coluna e diagonal soma 15. O centro é 5, e um canto é 8. Que número fica no canto oposto?': lambda: {m['i'] for m in quadrados_magicos(a=8,e=5)}.pop(),
    'O centro de um quadrado mágico é 9. Quanto soma cada linha?': lambda: {m['soma'] for m in quadrados_magicos(e=9)}.pop(),
    'O centro de um quadrado mágico é 8. Na linha de cima estão 5, 12 e mais um número. Qual é ele?': lambda: {m['c'] for m in quadrados_magicos(a=5,b=12,e=8)}.pop(),
    'Num quadrado mágico, a linha de cima é 5, 12 e 7, e o centro é 8. Que número fica logo abaixo do 7?': lambda: {m['f'] for m in quadrados_magicos(a=5,b=12,c=7,e=8)}.pop(),
    'Quanto é 98 × 15? Pense no 98 como 100 − 2.': lambda: 98*15,
    'Numa planilha, a célula A2 tem 35 e a B2 tem 24. A célula C2 tem a fórmula = A2 * B2. Que número aparece em C2?': lambda: 35*24,
    'Quantas senhas de 3 casas usam só os números 1 e 2? Eles podem se repetir.': lambda: len(list(product('12',repeat=3))),
    'Trocando de lugar as letras de OVO, quantas palavras diferentes dá para formar? Elas não precisam existir.': lambda: len(set(permutations('OVO'))),
    'Você põe em fila 3 fichas azuis e 2 rosas. As da mesma cor são iguais. Quantas filas diferentes dá para montar?': lambda: len(set(permutations('AAARR'))),
    'A está em (1, 2) e B está em (4, 6). Qual é a distância de A até B em linha reta?': lambda: dist((1,2),(4,6)),
    'M(5, 4) é o ponto médio de AB. A está em (2, 1). Qual é o x de B?': lambda: 2*5-2,
    'Chegaram 6 mensagens em 5 dias. Em qualquer caso, sempre há um dia com pelo menos quantas mensagens?': lambda: ceil(Fraction(6,5)),
    'Escolha 8 números inteiros quaisquer. Sempre há pelo menos quantos com o mesmo resto na divisão por 3?': lambda: ceil(Fraction(8,3)),
    'Quantas pessoas é preciso reunir para ter certeza de duas nascidas no mesmo dia do mês, de 1 a 31?': lambda: 31+1,
    'Uma prova só dá nota A, B ou C. Quantos alunos garantem que 6 tirem a mesma nota?': lambda: 3*(6-1)+1,
    'Dois dados foram lançados, e a soma deu 4. Qual é a chance de os dois números serem iguais? Responda com uma fração.': lambda: Fraction(sum(a==b for a in range(1,7) for b in range(1,7) if a+b==4),sum(1 for a in range(1,7) for b in range(1,7) if a+b==4)),
    '24 alunos estudam inglês, e 10 deles também estudam espanhol. Um aluno de inglês é sorteado. Qual é a chance de ele estudar espanhol? Responda com uma fração.': lambda: Fraction(10,24),
    'De 100 mensagens, 30 são spam. Um filtro marca 24 das 30 que são spam e 6 das 70 que não são. Uma mensagem foi marcada. Qual é a chance de ela ser spam?': lambda: Fraction(24,24+6),
    'Um fluxograma pergunta: n é par? No “sim”, ele divide n por 2. No “não”, ele faz 3 × n + 1. Com n = 7, que número sai?': lambda: (lambda n: n//2 if n%2==0 else 3*n+1)(7),
    'Um monte tem 15 peças. Você tira 2 de cada vez, até não dar mais. Quantas peças sobram?': lambda: 15%2,
    'Os números 1, 2, 3, 4 e 5 estão no quadro. Você apaga dois e escreve a soma deles, até sobrar um só. Que número sobra?': lambda: sum(range(1,6)),
    'Um programa começa com n = 20. Enquanto n é maior que 3, ele tira 3 de n. Que valor de n ele mostra no fim?': lambda: next(n for n in range(20,-9,-3) if not n>3),
    'Um programa pede um número, soma 5, dobra o resultado e mostra 34. Que número entrou?': lambda: next(x for x in range(99) if 2*(x+5)==34),
    'Numa planilha, a célula B2 tem a fórmula = 3 * A2 + 8 e mostra 50. Que número está na célula A2?': lambda: next(x for x in range(99) if 3*x+8==50),
    'Qual é o grau de (x² + 1)(x³ − x)? O grau é o maior expoente depois da multiplicação.': lambda: 2+3,
    'Multiplique (x + 2)(x² − 5x + 1). Que número fica na frente do x²?': lambda: (lambda p,q: sum(p[i]*q[2-i] for i in range(2)))([2,1],[1,-5,1]),
    'Quanto dá 1 + 2 + 3 + … + 10?': lambda: sum(range(1,11)),
    'Um programa começa com s = 0. Para k de 1 até 6, ele soma 2 × k em s. Quanto vale s no fim?': lambda: sum(2*k for k in range(1,7)),
    'Um programa começa com n = 3 e repete 4 vezes: dobra n e tira 1. Quanto vale n no fim?': lambda: reduce(lambda n,_:2*n-1,range(4),3),
    'Para n inteiro, 2ⁿ é maior que n² sempre, a partir de um certo n. Qual é esse primeiro n?': lambda: 1+max(n for n in range(60) if not 2**n>n*n),
    'A área de um círculo é 49π. Qual é o raio dele?': lambda: sqrt(49),
    'O raio de um círculo fica 3 vezes maior. A volta dele fica quantas vezes maior?': lambda: Fraction(2*3,2*1),
    'Um círculo de raio 5 cm está dentro de um quadrado e encosta nos 4 lados. Quantos cm² tem o quadrado?': lambda: (2*5)**2,
    'Um arco de 60° fica num círculo de raio 12 cm. O arco mede k × π cm. Quanto vale k?': lambda: Fraction(60,360)*2*12,
    'De um quadrado de lado 10 cm sai o maior círculo possível. Quantos cm² sobram? Use π ≈ 3,14.': lambda: Fraction(100)-Fraction(314,100)*25,
    'Num triângulo retângulo, o lado maior mede 20 cm, e um ângulo mede 30°. Quantos cm mede o cateto em frente a ele?': lambda: round(20*sin(radians(30)),9),
    'Os raios do sol fazem 45° com o chão. A sombra de um poste mede 12 m. Quantos metros tem o poste?': lambda: round(12*tan(radians(45)),9),
    'Um losango tem lado de 10 cm e um ângulo de 30°. Quantos cm² ele tem?': lambda: round(10*10*sin(radians(30)),9),
    'Dois lados de um triângulo medem 5 e 16 e formam um ângulo de 120°. Quanto mede o lado em frente a esse ângulo?': lambda: round(sqrt(25+256-2*5*16*cos(radians(120))),9),
    'Uma caixa tem 2 camadas de cubos. Cada camada tem 3 fileiras de 4 cubos. Quantos cubos há?': lambda: 2*3*4,
    'De um cubo de 3 por 3 por 3 cubinhos saíram os cubinhos de todos os cantos. Quantos cubinhos ficaram?': lambda: sum(1 for p in product(range(3),repeat=3) if not all(v in(0,2) for v in p)),
    'Um cubo de 3 por 3 por 3 cubinhos perde um cubinho de canto. Quantos quadradinhos aparecem por fora agora?': lambda: (lambda s:sum((x+a,y+b,z+c) not in s for x,y,z in s for a,b,c in [(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]))(set(product(range(3),repeat=3))-{(2,2,2)}),
    'Quatro cubos colados formam um L: 3 em fila e 1 ao lado da ponta. Quantos quadradinhos aparecem por fora, contando os de baixo?': lambda: (lambda s:sum((x+a,y+b,z+c) not in s for x,y,z in s for a,b,c in [(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]))({(0,0,0),(1,0,0),(2,0,0),(0,1,0)}),
    'Quatro torres de cubos formam um quadrado. No fundo, da esquerda para a direita, elas têm 2 e 3 cubos. Na frente, têm 3 e 1. Quantos quadradinhos mostra a vista de frente?': lambda: max(2,3)+max(3,1),
    'Num mapa cilíndrico comum, a África e a Groenlândia parecem iguais. A África tem 30 milhões de km², e a Groenlândia, 2 milhões. A África é quantas vezes maior?': lambda: Fraction(30,2),
    'No mapa cilíndrico, toda volta do globo ganha a largura do Equador. Na latitude 60°, a volta de verdade é metade da do Equador. Quantas vezes a largura aparece esticada?': lambda: round(1/cos(radians(60)),9),
    'Um fluxograma divide n por 2 quando n é par e faz 3 × n + 1 quando é ímpar. Ele repete até n chegar a 1. Começando em 6, quantas vezes ele repete?': lambda: next(i for i,n in enumerate(accumulate(range(99),lambda n,_:n//2 if n%2==0 else 3*n+1,initial=6)) if n==1),
    'Um programa troca o número pela soma dos seus algarismos e repete enquanto ele for maior que 9. Começando em 987.654, que número ele mostra no fim?': lambda: 987654%9 or 9,
    'Um programa desenha uma figura fechada: repete 9 vezes “ande 5 e gire um pouco”, sempre o mesmo giro. Quantos graus tem cada giro?': lambda: Fraction(360,9),
    'Um programa desenha uma estrela: repete 5 vezes “ande 10 e gire 144°”. Quantas voltas inteiras a seta dá até fechar?': lambda: Fraction(5*144,360),
    'Bolas de raio 2 cm vão numa caixa de 8 × 8 × 12 cm, em fileiras e camadas alinhadas. Quantas bolas cabem?': lambda: (8//4)*(8//4)*(12//4),
    'Uma planilha testa caixas sem tampa feitas de uma folha de 20 × 20 cm. Ela corta um quadrado de lado x em cada canto e dobra. Com x inteiro, que x dá o maior volume?': lambda: max(range(1,10),key=lambda x:x*(20-2*x)**2),
    'Uma pirâmide de altura 9 cm tem base quadrada de lado 12 cm. Um corte paralelo à base passa a 3 cm da ponta. Quantos cm mede o lado do corte?': lambda: Fraction(3,9)*12,
    'Um cubo ganha outro colado em cada um dos 4 lados, formando uma cruz deitada. Quantas faces aparecem por fora, contando as de baixo?': lambda: (lambda s:sum((x+a,y+b,z+c) not in s for x,y,z in s for a,b,c in [(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]))({(0,0,0),(1,0,0),(-1,0,0),(0,1,0),(0,-1,0)}),
    'Um bloco de 3 × 4 × 5 cubinhos foi pintado por fora. Quantos cubinhos ficaram sem tinta?': lambda: sum(1 for x,y,z in product(range(3),range(4),range(5)) if 0<x<2 and 0<y<3 and 0<z<4),
    'Um cubo foi pintado por fora e cortado em 125 cubinhos iguais. Quantos cubinhos têm exatamente 2 faces pintadas?': lambda: sum(1 for p in product(range(5),repeat=3) if sum(v in(0,4) for v in p)==2),
    'Quatro torres de cubos formam um quadrado. De frente, as colunas têm 2 e 3 cubos. De lado, a fileira do fundo tem 3 e a da frente tem 1. Quantos cubos há, no máximo?': lambda: max(sum(v) for v in [v for v in product(range(4),repeat=4) if [max(v[0],v[2]),max(v[1],v[3])]==[2,3] and [max(v[0],v[1]),max(v[2],v[3])]==[3,1]]),
    'Numa base de 2 por 2, as colunas têm 2 e 3 cubos de frente. De lado, a fileira do fundo tem 3 e a da frente tem 1. Uma casa pode ficar vazia. Qual é o menor número de cubos que dá essas vistas?': lambda: min(sum(v) for v in [v for v in product(range(4),repeat=4) if [max(v[0],v[2]),max(v[1],v[3])]==[2,3] and [max(v[0],v[1]),max(v[2],v[3])]==[3,1]]),
    'No mapa de Mercator, 1 cm no Equador vale 400 km. Na latitude 60°, ele estica a largura 2 vezes. Um navio anda 10 cm no mapa, sempre a 60°. Quantos km são?': lambda: Fraction(10*400,2),
    'Dois dados são lançados. Qual é a chance de o maior número ser 4? Responda com uma fração.': lambda: Fraction(sum(max(a,b)==4 for a in range(1,7) for b in range(1,7)),36),
    'Você lança uma moeda. Se der cara, lança um dado. Se der coroa, lança outra moeda. Qual é a chance de sair 6 no dado? Responda com uma fração.': lambda: Fraction(1,2)*Fraction(1,6),
    'Uma fábrica tem duas máquinas. A 1ª faz 60% das peças, e 2% delas saem com defeito. A 2ª faz o resto, e 5% saem com defeito. Que porcentagem das peças tem defeito?': lambda: (Fraction(60,100)*2+Fraction(40,100)*5),
    'Um prêmio está atrás de uma de 3 portas. Você escolhe uma. O apresentador, que sabe onde ele está, abre outra porta, vazia. Trocando de porta, qual é a chance de ganhar? Responda com uma fração.': lambda: Fraction(sum(p!=0 for p in range(3)),3),
    'Numa planilha, a coluna A tem os ganhos 100, 50 e 0. A coluna B tem as chances 0,2, 0,3 e 0,5. A célula C1 soma A * B de cada linha. Que número ela mostra?': lambda: 100*Fraction(2,10)+50*Fraction(3,10),
    'A chance de um celular de R$ 2.000 ser roubado num ano é 5%. O seguro custa R$ 160 por ano e paga o celular. Em média, quantos reais a empresa ganha por cliente?': lambda: 160-Fraction(5,100)*2000,
    'Um cubo de 10 × 10 × 10 cubinhos foi pintado por fora. Quantos cubinhos têm pelo menos uma face pintada?': lambda: sum(1 for p in product(range(10),repeat=3) if any(v in(0,9) for v in p)),
    'Um cubo foi pintado por fora e cortado em cubinhos iguais. 96 deles têm só 1 face pintada. Quantos cubinhos há ao todo?': lambda: next(n for n in range(3,50) if 6*(n-2)**2==96)**3,
    'Na latitude 45°, o mapa de Mercator multiplica a largura e a altura por √2. Por quanto ele multiplica a área?': lambda: round(sqrt(2)*sqrt(2),9),
    'Um mapa cilíndrico guarda as áreas. Na latitude 60°, ele multiplica a largura por 2. Por quanto ele multiplica a altura? Responda com uma fração.': lambda: Fraction(1,2),
})
