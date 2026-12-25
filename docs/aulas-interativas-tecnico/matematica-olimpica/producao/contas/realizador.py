"""Segunda conta dos enunciados novos do Realizador: contar, buscar ou montar, sem a fórmula da solução."""
from datetime import datetime, timedelta
from fractions import Fraction
from itertools import combinations, count, permutations, product
from math import cos, hypot, isqrt, pi, sin

REFERENCIAS = {}


def contas(enunciado, casos, conta):
    """Uma conta por enunciado inteiro: cada caso preenche as lacunas e entra na conta com os mesmos números."""
    for caso in casos:
        texto = enunciado.format(*caso)
        assert texto not in REFERENCIAS, texto
        REFERENCIAS[texto] = lambda caso=caso: conta(*caso)


def tirar(total, tanto):
    """Tira grupos de `tanto` enquanto der. Devolve quantos grupos saíram e quanto sobrou."""
    grupos = 0
    while total >= tanto:
        total -= tanto
        grupos += 1
    return grupos, total


def minutos_depois(hora, minuto, dura, cheia):
    """Anda no relógio de verdade e conta os minutos depois da hora cheia."""
    fim = datetime(2026, 1, 5, hora, minuto) + timedelta(minutes=dura)
    return (fim - datetime(2026, 1, 5, cheia)).total_seconds() / 60


def caixa_mais_cheia(pecas, caixas):
    """Guarda sempre na caixa mais vazia: é o jeito de a mais cheia ficar com o mínimo."""
    guardadas = [0] * caixas
    for _ in range(pecas):
        guardadas[guardadas.index(min(guardadas))] += 1
    return max(guardadas)


def garante(gavetas, tanto):
    """Enche sem deixar nenhuma gaveta chegar a `tanto`. A pasta seguinte dá a certeza."""
    guardadas = [0] * gavetas
    while min(guardadas) < tanto - 1:
        guardadas[guardadas.index(min(guardadas))] += 1
    return sum(guardadas) + 1


def chance(casos, serve):
    casos = list(casos)
    return Fraction(sum(map(serve, casos)), len(casos))


def cupons(com, sem):
    return ['prêmio'] * com + ['nada'] * sem


def giros():
    """Gira a seta até ela voltar a apontar para cima."""
    x, y, n = 1, 0, 1  # depois do primeiro quarto de volta
    while (x, y) != (0, 1):
        x, y, n = y, -x, n + 1
    return n


def triangulos(lados):
    """Corta uma orelha de cada vez, sempre pelo mesmo canto, até sobrar um triângulo só."""
    cantos, n = list(range(lados)), 1
    while len(cantos) > 3:
        cantos.pop(1)
        n += 1
    return n


def numero_do_pi(raio, volta=360):
    """Soma a área de fatias muito finas do círculo e compara com pi."""
    partes = 20000
    fatia = volta / 360 * 2 * pi / partes
    return round(partes * raio * raio * sin(fatia) / 2 / pi, 4)


def passos(direita, cima):
    """Anda casa por casa até o alvo."""
    x = y = n = 0
    while (x, y) != (direita, cima):
        x, y = (x + 1, y) if x < direita else (x, y + 1)
        n += 1
    return n


def jeitos(pecas):
    """Escreve todas as divisões entre A, B e C."""
    return sum(a + b + c == pecas for a, b, c in product(range(pecas + 1), repeat=3))


def quadrado_magico():
    """Monta todos os quadrados 3 × 3 de 1 a 9 com linhas, colunas e diagonais iguais."""
    somas = set()
    for q in permutations(range(1, 10)):
        linhas = [q[:3], q[3:6], q[6:], q[::3], q[1::3], q[2::3], q[::4], q[2:7:2]]
        if len({sum(x) for x in linhas}) == 1:
            somas.add(sum(q[:3]))
    assert len(somas) == 1
    return somas.pop()


def quinto(a, b):
    termos = [a, b]
    while len(termos) < 5:
        termos.append(sum(termos[-2:]))
    return termos[4]


def resto_da_divisao(a, b, c):
    """Divide x³ + ax + b por x - c, coeficiente por coeficiente."""
    dividendo = [1, 0, a, b]
    for k in range(3):
        dividendo[k + 1] += c * dividendo[k]
    return dividendo[3]


def aditiva(um, n):
    """Só com a regra f(x + y) = f(x) + f(y): soma f(1) um passo de cada vez."""
    valor = um
    for _ in range(n - 1):
        valor += um
    return valor


def recorte(largura, altura, tira_largura, tira_altura):
    casas = set(product(range(largura), range(altura)))
    return len(casas - set(product(range(tira_largura), range(tira_altura))))


def area_com_30_graus(a, b):
    """Põe os três cantos no plano, com o segundo lado aberto em 30 graus, e soma as áreas ao longo da borda."""
    cantos = [(0, 0), (a, 0), (b * cos(pi / 6), b * sin(pi / 6))]
    return round(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(cantos, cantos[1:] + cantos[:1])) / 2, 9)


# Básico
contas('Uma loja vendeu {} centenas, {} dezenas e {} unidades de parafusos. Quantos parafusos ela vendeu?',
       [(5, 6, 2), (6, 3, 2), (2, 4, 2), (3, 5, 2)], lambda c, d, u: int(f'{c}{d}{u}'))
contas('Qual é o maior número de três algarismos que se forma com {}, {} e {}, sem repetir?',
       [(0, 5, 6), (0, 6, 7), (0, 2, 3), (0, 3, 4)],
       lambda *a: max(n for n in range(100, 1000) if sorted(str(n)) == sorted(map(str, a))))
contas('Calcule {}+{}. Comece pelas unidades.', [(1257, 2368), (1267, 2338), (1227, 2348), (1237, 2358)],
       lambda a, b: sum((int(x) + int(y)) * 10 ** k for k, (x, y) in enumerate(zip(str(a)[::-1], str(b)[::-1]))))
contas('Uma compra de três itens deu R$ {}. Dois deles custaram R$ {} e R$ {}. Quanto custou o terceiro?',
       [(20, 8, 1), (21, 8, 1), (17, 8, 1), (18, 8, 1)],
       lambda total, a, b: next(x for x in count() if a + b + x == total))
contas('Calcule {}×{}. Separe o {} em {}+{}.',
       [(25, 16, 16, 10, 6), (26, 13, 13, 10, 3), (22, 14, 14, 10, 4), (23, 15, 15, 10, 5)],
       lambda a, b, *_: sum(a for _ in range(b)))
contas('{} peças vão para caixas de {}. Quantas caixas ficam cheias?', [(1106, 7), (1123, 7), (1044, 7), (1065, 7)],
       lambda total, cabem: tirar(total, cabem)[0])
contas('Um turno começa às {}h{} e a primeira tarefa dura {} minutos. Quantos minutos depois das {}h ela termina?',
       [(9, 40, 35, 10), (9, 45, 40, 10), (9, 50, 20, 10), (9, 40, 25, 10)], minutos_depois)
contas('Qual é o maior número que divide {} e {} sem deixar resto? Ele é o máximo divisor comum (MDC).',
       [(30, 45), (36, 54), (12, 18), (18, 27)],
       lambda a, b: max(d for d in range(1, a + 1) if tirar(a, d)[1] == 0 == tirar(b, d)[1]))
contas('Uma conta de R$ {} foi dividida igualmente entre seis pessoas. Quantos reais cada uma paga?',
       [(30,), (36,), (12,), (18,)], lambda total: next(x for x in count() if sum([x] * 6) == total))
contas('Uma loja dá {}% de desconto em uma compra de R$ {}. De quantos reais é o desconto?',
       [(25, 100), (25, 120), (25, 40), (25, 60)],
       lambda taxa, total: sum(Fraction(taxa, 100) for _ in range(total)))
contas('Um piso usa {} peças claras para cada {} escuras. Com {} claras, quantas escuras são?',
       [(5, 6, 10), (6, 3, 12), (2, 4, 4), (3, 5, 6)],
       lambda claras, escuras, ha: sum(escuras for _ in range(0, ha, claras)))
contas('Uma pesquisa teve {} votos para A, {} para B e {} para C. Quantos votos ao todo?',
       [(5, 6, 3), (6, 3, 3), (2, 4, 3), (3, 5, 3)], lambda a, b, c: len('A' * a + 'B' * b + 'C' * c))
contas('De {} colegas, {} usam o aplicativo A e os outros usam o B. Quantos usam o B?',
       [(11, 5), (9, 6), (6, 2), (8, 3)], lambda total, a: len(set(range(total)) - set(range(a))))
contas('Cada camiseta tem um tecido e uma cor. Há {} tecidos e {} cores. Quantas camisetas diferentes dá para fazer?',
       [(5, 6), (6, 3), (2, 4), (3, 5)], lambda a, b: len(set(product(range(a), range(b)))))
contas('Quantas duplas diferentes dá para formar com {} pessoas?', [(7,), (8,), (4,), (5,)],
       lambda n: len({frozenset(d) for d in permutations(range(n), 2)}))
contas('Você guarda {} peças em {} caixas. Em pelo menos uma caixa ficam quantas peças, no mínimo?',
       [(6, 5), (7, 6), (3, 2), (4, 3)], caixa_mais_cheia)
contas('Um sorteio tem {} cupons com prêmio e {} sem prêmio. Todos têm a mesma chance. '
       'Qual é a chance de sair um com prêmio? Responda em fração.',
       [(5, 6), (6, 3), (2, 4), (3, 5)], lambda com, sem: chance(cupons(com, sem), lambda c: c == 'prêmio'))
contas('Um dado comum foi lançado e saiu um número par. Qual é a chance de ter saído o {}?', [(6,)],
       lambda face: chance([f for f in range(1, 7) if f % 2 == 0], lambda f: f == face))
contas('Uma máquina dobra o número e depois soma {}. Entra o {}. Que número sai?',
       [(6, 5), (3, 6), (4, 2), (5, 3)], lambda soma, entra: len([0] * entra + [0] * entra + [0] * soma))
contas('Um trajeto tem {} passos para a direita e {} para cima, sem voltas. Quantos passos são ao todo?',
       [(3, 2), (4, 2), (2, 2)], passos)
contas('O ponto ({},{}) anda três casas para a direita. Qual é a nova coordenada horizontal (x)?',
       [(5, 6), (6, 3), (2, 4), (3, 5)], lambda x, y: list(range(x, 100))[3])
contas('Uma seta aponta para cima e gira um quarto de volta por vez, sempre para o mesmo lado. '
       'Depois de quantos giros ela volta a apontar para cima?', [()], giros)
contas('O preço de x cópias, em reais, é f(x)={}x. Quanto custam {} cópias, ou seja, quanto vale f({})?',
       [(3, 5, 5), (3, 6, 6), (3, 2, 2), (3, 3, 3)], lambda preco, n, _: sum(preco for _ in range(n)))
contas('Uma entrega de x quilômetros custa f(x)={}x+{} reais. Quanto custa a de {} km, ou seja, quanto vale f({})?',
       [(2, 5, 6, 6), (2, 6, 3, 3), (2, 2, 4, 4), (2, 3, 5, 5)],
       lambda km, taxa, n, _: list(range(taxa, 1000, km))[n])
contas('Resolva {}x+{}={}. Quanto vale x?', [(3, 5, 23), (3, 6, 15), (3, 2, 14), (3, 3, 18)],
       lambda a, b, c: next(x for x in count() if a * x + b == c))
contas('Qual número positivo, multiplicado por ele mesmo, dá {}? Ele é a raiz quadrada de {}.',
       [(25, 25), (36, 36), (4, 4), (9, 9)], lambda n, _: next(x for x in count(1) if x * x == n))
contas('P(x)=x²−{}x+{}. Quanto vale P({}), ou seja, a conta com x igual a {}?',
       [(5, 6, 1, 1), (6, 3, 1, 1), (2, 4, 1, 1), (3, 5, 1, 1)],
       lambda a, b, x, _: (x - a) * x + b)
contas('Uma progressão aritmética (PA) começa em {} e soma sempre {}. Qual é o décimo termo?',
       [(5, 3), (6, 3), (2, 3), (3, 3)], lambda a, passo: list(range(a, 1000, passo))[9])
contas('Some os {} primeiros números ímpares: 1 + 3 + 5 + ... A soma de n ímpares dá n × n. Quanto dá aqui?',
       [(7,), (8,), (4,), (5,)], lambda n: sum([x for x in range(100) if x % 2][:n]))
contas('Um polígono convexo tem {} lados. De um canto só, trace uma reta até cada um dos outros cantos. '
       'Em quantos triângulos ele fica dividido?', [(8,), (9,), (5,), (6,)], triangulos)
contas('A área de um círculo é π × raio × raio. Com raio {}, que número fica multiplicando o π?',
       [(5,), (6,), (2,), (3,)], numero_do_pi)
contas('Um cabo vai do alto de um poste de {} m até o chão, a {} m do pé do poste. Quantos metros mede o cabo esticado?',
       [(15, 20), (18, 24), (6, 8), (9, 12)], hypot)
contas('Saindo do ponto (0,0,0), qual é a distância em linha reta até o ponto ({},{},{})?', [(2, 3, 6)],
       lambda x, y, z: hypot(hypot(x, y), z))

# Intermediário
contas('Calcule {}−{}. Confira somando de volta.', [(4005, 1766), (4006, 1736), (4002, 1746), (4003, 1756)],
       lambda a, b: next(d for d in count() if b + d == a))
contas('Um evento começa às {}h{} e dura {} minutos. Quantos minutos depois das {}h ele termina?',
       [(9, 45, 85, 10), (9, 45, 90, 10), (9, 45, 70, 10), (9, 45, 75, 10)], minutos_depois)
contas('Um serviço de R$ {} sobe {}%. Depois tem {}% de desconto sobre o novo preço. Quantos reais ele custa agora?',
       [(500, 20, 25), (600, 20, 25), (200, 20, 25), (300, 20, 25)],
       lambda preco, sobe, desce: Fraction(preco) * Fraction(100 + sobe, 100) * Fraction(100 - desce, 100))
contas('Dois triângulos têm a mesma forma. Cada lado do maior mede {} vezes o lado do menor. '
       'O menor tem área {}. Qual é a área do maior?', [(2, 15), (2, 18), (2, 6), (2, 9)],
       # Em cada fileira k do triângulo maior cabem 2k + 1 cópias do menor.
       lambda vezes, area: sum((2 * k + 1) * area for k in range(vezes)))
contas('De um retângulo de {} por {} foi recortado um pedaço de {} por {}. Que área sobrou?',
       [(8, 8, 3, 2), (9, 5, 3, 2), (5, 6, 3, 2), (6, 7, 3, 2)], recorte)
contas('As medidas são {}, {} e {}. Qual é a mediana, isto é, a do meio quando elas estão em ordem?',
       [(12, 5, 7), (13, 6, 8), (9, 2, 4), (5, 10, 3)],
       lambda *m: next(x for x in m if sum(y < x for y in m) == sum(y > x for y in m)))
contas('{} pessoas usam A, {} usam B e {} usam os dois. Quantas pessoas usam pelo menos um?',
       [(12, 12, 3), (13, 9, 3), (9, 10, 3), (10, 11, 3)],
       lambda a, b, dois: len(set(range(a)) | set(range(a - dois, a - dois + b))))
contas('Cada camiseta tem um tecido e uma cor. Há {} tecidos e {} cores, e só uma combinação está em falta. '
       'Quantas camisetas diferentes dá para fazer?', [(5, 6), (6, 3), (2, 4), (3, 5)],
       lambda a, b: len(set(product(range(a), range(b))) - {(0, 0)}))
contas('Distribua {} objetos iguais entre as caixas A, B e C. Pode haver caixa vazia. De quantos jeitos dá para fazer?',
       [(5,), (6,), (2,), (3,)], jeitos)
contas('Distribua {} peças iguais entre as caixas A, B e C. Pode haver caixa vazia. De quantos jeitos dá para fazer?',
       [(5,), (6,), (2,), (3,)], jeitos)
contas('Um armário tem {} gavetas. Quantas pastas é preciso guardar, no mínimo, '
       'para ter certeza de que alguma gaveta fica com quatro ou mais?', [(5,), (6,), (2,), (3,)],
       lambda gavetas: garante(gavetas, 4))
contas('Um sorteio tem {} cupons com prêmio e {} sem prêmio. Saem dois cupons, sem devolver o primeiro. '
       'Qual é a chance de os dois terem prêmio?', [(5, 6), (6, 3), (2, 4), (3, 5)],
       lambda com, sem: chance(combinations(cupons(com, sem), 2), lambda d: set(d) == {'prêmio'}))
contas('Uma moeda comum é lançada duas vezes. Qual é a chance de sair cara pelo menos uma vez?', [()],
       lambda: chance(product(['cara', 'coroa'], repeat=2), lambda d: 'cara' in d))
contas('Numa malha de ruas, quantos caminhos diferentes têm {} passos para a direita e {} para cima, em qualquer ordem?',
       [(3, 2), (4, 2), (2, 2)], lambda x, y: len(set(permutations('D' * x + 'C' * y))))
contas('Uma roda gira um quarto de volta por passo, sempre para o mesmo lado. Depois de {} passos, '
       'quantos quartos ela está à frente do começo? Responda de 0 a 3.', [(15,), (16,), (12,), (13,)],
       lambda passos: tirar(passos, 4)[1])
contas('Uma máquina dobra o número e depois soma {}. Saiu {}. Que número entrou?',
       [(6, 16), (3, 15), (4, 8), (5, 11)], lambda soma, saiu: next(n for n in count() if n + n + soma == saiu))
contas('O plano A custa R$ {} mais R$ {} por uso. O B custa R$ {} mais R$ {} por uso. '
       'Com quantos usos os dois custam o mesmo?', [(5, 2, 11, 1), (6, 2, 9, 1), (2, 2, 6, 1), (3, 2, 8, 1)],
       lambda a, pa, b, pb: next(n for n in count() if a + pa * n == b + pb * n))
contas('Dois ingressos inteiros e um reduzido custam R$ {}. Um inteiro e um reduzido custam R$ {}. '
       'Quanto custa o inteiro?', [(27, 16), (24, 15), (14, 8), (19, 11)],
       lambda tres, dois: next(i for i in range(dois + 1) if i + i + (dois - i) == tres))
contas('Qual é a raiz quadrada de {}? Ela é o número positivo que, multiplicado por ele mesmo, dá {}.',
       [(100, 100), (144, 144), (16, 16), (36, 36)], lambda n, _: next(x for x in count(1) if x * x == n))
contas('A raiz quadrada de {} fica entre dois números inteiros seguidos. Qual é o menor deles?',
       [(26,), (37,), (5,), (10,)], isqrt)
contas('Quanto vale x³+{}x+{} quando x é {}? Esse é o resto da divisão por x−{}.',
       [(5, 6, 2, 2), (6, 3, 2, 2), (2, 4, 2, 2), (3, 5, 2, 2)], lambda a, b, x, _: resto_da_divisao(a, b, x))
contas('Para números inteiros, vale f(x+y)=f(x)+f(y). Se f(1)={}, quanto vale f({})?',
       [(5, 6), (6, 3), (2, 4), (3, 5)], aditiva)
contas('Um quadrado mágico 3×3 usa os números de 1 a 9, uma vez cada. Todas as linhas têm a mesma soma. Qual é ela?',
       [()], quadrado_magico)
contas('Uma sequência começa com {} e {}. Cada termo seguinte é a soma dos dois anteriores. Qual é o quinto termo?',
       [(1, 5), (1, 6), (1, 2), (1, 3)], quinto)
contas('Uma fatia de círculo tem raio {} e ângulo de {}°. A área é um número vezes π. Qual é esse número?',
       [(10, 90), (12, 90), (4, 90), (6, 90)], numero_do_pi)
contas('Um triângulo tem lados {} e {}, com um ângulo de 30° entre eles. O seno de 30° é 0,5. Qual é a área?',
       [(10, 12), (12, 6), (4, 8), (6, 10)], area_com_30_graus)
contas('Um ponto anda t na direção x, {}t na direção y e {}t na direção z. Quando x + y + z = {}, quanto vale t?',
       [(2, 3, 30), (2, 3, 36), (2, 3, 12), (2, 3, 18)],
       lambda a, b, soma: next(t for t in count() if t + a * t + b * t == soma))
