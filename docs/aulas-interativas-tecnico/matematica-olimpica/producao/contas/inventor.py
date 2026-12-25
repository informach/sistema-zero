"""Segunda conta dos enunciados do Inventor: contar, buscar ou montar, sem a fórmula da solução."""
from datetime import date, timedelta
from fractions import Fraction
from itertools import combinations, combinations_with_replacement, count, permutations, product
from math import acos, atan2, cos, degrees, hypot, inf, pi, sin

F = Fraction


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


def primeiro(serve, inicio=0, passo=1):
    """O primeiro número, de passo em passo, que passa no teste."""
    return next(n for n in count(inicio, passo) if serve(n))


def anda(onde, *passos):
    """Anda na reta de um em um."""
    for passo in passos:
        for _ in range(abs(passo)):
            onde += 1 if passo > 0 else -1
    return onde


def pintadas(partes, *cores):
    """Pinta uma barra repartida em quadradinhos; cada cor é uma fração da barra inteira."""
    barra, livre = [None] * partes, 0
    for k, (cima, baixo) in enumerate(cores):
        for _ in range(sum(p % baixo < cima for p in range(partes))):
            barra[livre], livre = k, livre + 1
    return barra


def tira(total, *fracoes):
    """Tira de cada vez uma fração do que sobrou: de cada grupo de `baixo` objetos saem `cima`."""
    fila = list(range(total))
    for cima, baixo in fracoes:
        fila = [x for k, x in enumerate(fila) if k % baixo >= cima]
    return len(fila)


def tarefa(pessoas, horas, outras):
    """Cada pessoa faz uma parte por hora: conta as horas até as outras fazerem as mesmas partes."""
    partes, feitas, t = sum(horas for _ in range(pessoas)), Fraction(0), Fraction(0)
    while feitas < partes:
        feitas += Fraction(outras, 60)
        t += Fraction(1, 60)
    return t


def bandeiras(listras, cores):
    return [b for b in product(range(cores), repeat=listras) if all(x != y for x, y in zip(b, b[1:]))]


def pilha_de(casas):
    """Soma as casas de um em um: cada par é (quantas, quanto vale)."""
    return sum(Fraction(vale) for quantas, vale in casas for _ in range(quantas))


def romano(letras):
    vale = {'M': 1000, 'D': 500, 'C': 100, 'L': 50, 'X': 10, 'V': 5, 'I': 1}
    total = 0
    for a, b in zip(letras, letras[1:] + ' '):
        total += -vale[a] if b != ' ' and vale[a] < vale[b] else vale[a]
    return total


def volta_junto(*tempos, ate=1000):
    """Momentos em que todos os sinais tocam juntos."""
    return [t for t in range(1, ate + 1) if all(t % k == 0 for k in tempos)]


def dominos(casas):
    """Maior quantidade de dominós: casa cada casa clara com uma escura vizinha."""
    claras, dono = [c for c in casas if sum(c) % 2 == 0], {}

    def tenta(c, vistas):
        for dx, dy in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            v = (c[0] + dx, c[1] + dy)
            if v in casas and v not in vistas:
                vistas.add(v)
                if v not in dono or tenta(dono[v], vistas):
                    dono[v] = c
                    return True
        return False

    return sum(tenta(c, set()) for c in claras)


def pior_caso(cores, pedido):
    """Maior quantidade que ainda não serve, mais um. `cores` e `pedido` seguem a mesma ordem."""
    falhas = [
        sum(t)
        for t in product(*(range(c + 1) for c in cores))
        if any(tirou < quer for tirou, quer in zip(t, pedido))
    ]
    return max(falhas) + 1


def casas_do(retangulo, *cantos):
    """Quadradinhos de um retângulo sem os pedaços tirados: cada pedaço é (x, y, largura, altura)."""
    w, h = retangulo
    return {
        (x, y)
        for x, y in product(range(w), range(h))
        if not any(a <= x < a + c and b <= y < b + d for a, b, c, d in cantos)
    }


def area_dos_pontos(*p):
    """Área pelos cantos, somando com sinal os pedaços até o eixo."""
    return abs(sum(Fraction((x - u) * (y + v), 2) for (x, y), (u, v) in zip(p, p[1:] + p[:1])))


def cerca(total, muro=False):
    return max(a * b for a, b in product(range(1, total), repeat=2) if (2 * a + b if muro else 2 * a + 2 * b) == total)


def giro(*pontos):
    """Ângulo, em graus, no segundo de três pontos."""
    (ax, ay), (bx, by), (cx, cy) = pontos
    u, v = (ax - bx, ay - by), (cx - bx, cy - by)
    return round(degrees(acos((u[0] * v[0] + u[1] * v[1]) / (hypot(*u) * hypot(*v)))), 6)


def direcao(graus):
    return cos(graus * pi / 180), sin(graus * pi / 180)


def de_frente(alturas):
    """Quadrados vistos de frente: as linhas vão da frente para trás."""
    return len({(x, z) for linha in alturas for x, h in enumerate(linha) for z in range(h)})


def dobra(casas):
    """Dobra a planificação: devolve quem fica de frente para quem. `casas` = {(x, y): nome}."""
    inicio = next(iter(casas))
    # Cada face guarda para onde apontam a frente, a direita e o lado de baixo.
    pos, fila = {inicio: ((0, 0, 1), (1, 0, 0), (0, 1, 0))}, [inicio]
    menos = lambda v: tuple(-k for k in v)
    while fila:
        c = fila.pop()
        f, d, b = pos[c]
        for passo, novo in (
            ((1, 0), (d, menos(f), b)),
            ((-1, 0), (menos(d), f, b)),
            ((0, 1), (b, d, menos(f))),
            ((0, -1), (menos(b), d, f)),
        ):
            v = (c[0] + passo[0], c[1] + passo[1])
            if v in casas and v not in pos:
                pos[v] = novo
                fila.append(v)
    assert len({p[0] for p in pos.values()}) == 6, 'não fecha um cubo'
    return {casas[a]: casas[b] for a in casas for b in casas if pos[a][0] == menos(pos[b][0])}


def chance(serve, *caixas):
    """Lista todos os resultados e conta os que servem."""
    todos = list(product(*caixas))
    return Fraction(sum(bool(serve(*r)) for r in todos), len(todos))


def quem(nomes, coisas, *pistas):
    """Todas as distribuições de uma coisa por pessoa que obedecem às pistas."""
    return [d for p in permutations(coisas) if all(pista(d := dict(zip(nomes, p))) for pista in pistas)]


def fecha(a, b, c):
    """Prende a vareta a numa ponta de c e gira: em algum momento a outra ponta fica a uma vareta b?"""
    longe = [hypot(c - a * cos(g * pi / 180), a * sin(g * pi / 180)) for g in range(1, 180)]
    return min(longe) < b < max(longe)


def divide(a, b):
    """Tira b de cada vez: devolve quantas vezes deu e quanto sobrou."""
    n = 0
    while a >= b:
        a, n = a - b, n + 1
    return n, a


def direita(lugar):
    """Quem senta em (x, y) olha para o centro: o lugar que fica à direita dessa pessoa."""
    x, y = lugar
    return -y, x


def melhor_das_chaves(n):
    """O menor número de testes que garante casar n chaves com n cadeados: melhor teste contra o pior azar.

    Com 5 leva meio minuto e dá 10; por isso a conta do banco compara os dois jeitos até 4.
    """
    from functools import lru_cache

    def forma(nao):
        """O mesmo quadro de “não abriu”, sem ligar para a ordem das linhas e das colunas."""
        k = len(nao)
        return min(tuple(sorted(tuple(nao[l][c] for l in ls) for c in range(k))) for ls in permutations(range(k)))

    @lru_cache(None)
    def pior(nao):
        k = len(nao)
        if sum(not any(nao[i][p[i]] for i in range(k)) for p in permutations(range(k))) <= 1:
            return 0
        melhor = inf
        for i, j in product(range(k), repeat=2):
            if nao[i][j]:
                continue
            falhou = [list(l) for l in nao]
            falhou[i][j] = 1
            abriu = [[x for c, x in enumerate(l) if c != j] for r, l in enumerate(nao) if r != i]
            ramos = [q for q in (falhou, abriu) if any(all(not q[a][p[a]] for a in range(len(q))) for p in permutations(range(len(q))))]
            melhor = min(melhor, 1 + max(pior(forma(q)) for q in ramos))
        return melhor

    return pior(forma([[0] * n for _ in range(n)]))


def azar_das_chaves(n):
    """Testa uma chave de cada vez, sem repetir o que já se sabe, em todos os casamentos: o que mais demora."""

    def testes(dono):
        livres, total = set(range(n)), 0
        for chave in range(n):
            resto = sorted(livres)
            for cadeado in resto[:-1]:
                total += 1
                if dono[chave] == cadeado:
                    break
            livres.remove(dono[chave])
        return total

    return max(testes(dono) for dono in permutations(range(n)))


DADO = range(1, 7)

REFERENCIAS = {
    'Debinha pintou 1/2 de um painel de manhã e 1/3 à tarde. Que fração do painel ela pintou?': lambda: F(sum(p is not None for p in pintadas(6, (1, 2), (1, 3))), 6),
    'Uma fita tem 36 cm. Dedé usou 1/3 dela. Depois, usou 1/4 do que sobrou. Quantos centímetros sobraram?': lambda: tira(36, (1, 3), (1, 4)),
    'Dois quintos de uma fita medem 14 cm. Quanto mede a fita toda, em centímetros?': lambda: primeiro(lambda n: n % 5 == 0 and n - tira(n, (2, 5)) == 14, 5),
    'Dedé usou metade de uma coleção e depois um terço do que sobrou. Ficaram 10 peças. Quantas peças havia no começo?': lambda: primeiro(lambda n: n % 6 == 0 and tira(n, (1, 2), (1, 3)) == 10, 6),
    'Debinha usou metade das folhas de um bloco e depois um terço do que sobrou. Que fração do bloco ficou?': lambda: F(tira(60, (1, 2), (1, 3)), 60),
    'Júlio gastou 1/4 do dinheiro num livro. Depois, gastou 2/3 do que sobrou num jogo. Ficou com R$ 15. Quantos reais ele tinha?': lambda: primeiro(lambda n: n % 12 == 0 and tira(n, (1, 4), (2, 3)) == 15, 12),
    'Um preço subiu 25%. Qual é a porcentagem de queda que leva o preço de volta ao valor de antes?': lambda: primeiro(lambda p: F(125 * (100 - p), 100) == 100),
    'Um copo tem 200 mL de mistura, e 10% é suco. Quantos mL de suco puro você põe para o suco passar a ser 20%?': lambda: primeiro(lambda x: F(20 + x, 200 + x) == F(1, 5)),
    '25% de um número é 30. Quanto é 40% desse número?': lambda: primeiro(lambda n: F(n, 4) == 30) * F(40, 100),
    'Quanto é 15% de 60?': lambda: sum(k % 100 < 15 for k in range(60 * 100)) / 100,
    'Um boné custa R$ 40 e está com 15% de desconto. Quanto ele custa agora, em reais?': lambda: sum(m % 100 >= 15 for m in range(40 * 100)) / 100,
    'De 20 sementes, 12 nasceram. Qual é a porcentagem das que nasceram?': lambda: primeiro(lambda p: F(p, 100) == F(12, 20)),
    'Uma quantidade aumentou 20% e depois diminuiu 25% do novo valor. Terminou em 450. Quanto era no começo?': lambda: primeiro(lambda n: n % 5 == 0 and tira(n + n // 5, (1, 4)) == 450, 5),
    'Um preço de R$ 100 subiu 20% e depois caiu 20% do novo valor. Quantos por cento ele ficou menor que no começo?': lambda: 100 - tira(100 + 100 // 5, (1, 5)),
    'Uma loja dá 20% de desconto e depois mais 10% sobre o preço já reduzido. Um desconto só, igual aos dois juntos, seria de quantos por cento?': lambda: 100 - tira(100, (1, 5), (1, 10)),
    'Um jogo custava 100 moedas. O preço subiu 20% e depois caiu 20%. Quantas moedas ele custa agora?': moedas,
    'Para cada 4 peças claras há 5 escuras. Se há 16 claras, quantas escuras mantêm a razão?': lambda: primeiro(lambda e: e % 5 == 0 and [4 * g for g in range(9)][e // 5] == 16),
    'Num mapa, 2 cm valem 3 km de estrada. Quantos quilômetros valem 9 cm?': lambda: sum(F(3, 2) for _ in range(9)),
    'Com 3 torneiras iguais, um tanque enche em 8 horas. Com 6 torneiras iguais a essas, ele enche em quantas horas?': lambda: tarefa(3, 8, 6),
    'Com 6 pintores, um muro fica pronto em 10 horas. Com 4 pintores no mesmo ritmo, ele fica pronto em quantas horas?': lambda: tarefa(6, 10, 4),
    'Num mapa de escala 1:5000, cada 1 cm vale 5000 cm de verdade. Duas casas ficam a 200 m uma da outra. Quantos centímetros são no mapa?': lambda: divide(200 * 100, 5000)[0],
    'Um saco de ração dá para 6 cães por 10 dias. Chegaram mais 4 cães. Todos comem igual. Para quantos dias a ração dá agora?': lambda: tarefa(6, 10, 6 + 4),
    'Para fazer tinta laranja, Dedé mistura 3 partes de amarelo com 2 de vermelho. Ele quer 20 litros de tinta. Quantos litros de amarelo ele usa?': lambda: primeiro(lambda a: F(a, 20 - a) == F(3, 2)),
    'Uma sala é um retângulo de 6 m por 5 m sem um canto de 2 m por 2 m. Qual é a área da sala, em metros quadrados?': lambda: len(casas_do((6, 5), (4, 3, 2, 2))),
    'Uma sala é um retângulo de 6 m por 5 m sem um canto de 2 m por 2 m. Quantos metros tem o contorno dela?': lambda: contorno(casas_do((6, 5), (4, 3, 2, 2))),
    'Um triângulo tem base de 8 cm e altura de 5 cm. Qual é a área dele, em centímetros quadrados?': lambda: area_dos_pontos((0, 0), (8, 0), (3, 5)),
    'Um terreno quadrado tem 144 m² de área. Quantos metros de cerca são necessários para dar a volta nele?': lambda: contorno(casas_do((primeiro(lambda n: n * n == 144),) * 2)),
    'Um quadrado tem a mesma área de um retângulo de 9 cm por 4 cm. Quantos centímetros mede o lado do quadrado?': lambda: primeiro(lambda n: n * n == len(casas_do((9, 4)))),
    'Dois quadrados iguais foram unidos por um lado inteiro. A volta da figura mede 30 cm. Quantos centímetros mede o lado de cada quadrado?': lambda: primeiro(lambda n: contorno(casas_do((2 * n, n))) == 30, 1),
    'A volta de um canteiro retangular mede 26 m. O comprimento tem 3 m a mais que a largura. Qual é a área dele, em metros quadrados?': lambda: next(len(casas_do((w + 3, w))) for w in range(1, 20) if contorno(casas_do((w + 3, w))) == 26),
    'Com 8 quadradinhos de lado 1 cm, dá para montar uma fila ou um retângulo de duas linhas. Quantos centímetros mede o contorno da fila?': lambda: fila(8),
    'Um retângulo de 3 cm por 2 cm teve todos os lados multiplicados por 3. Quantos retângulos iguais ao antigo cabem no novo?': lambda: len(casas_do((9, 6))) // len(casas_do((3, 2))),
    'Numa foto ampliada, um lado de 4 cm passou a ter 10 cm. O outro lado tinha 6 cm. Quantos centímetros ele tem agora?': lambda: primeiro(lambda x: F(x, 6) == F(10, 4)),
    'Todos os lados de um quadrado cresceram 50%. Quantos por cento a área cresceu?': lambda: F(len(casas_do((3, 3))) - len(casas_do((2, 2))), len(casas_do((2, 2)))) * 100,
    'Um paralelogramo tem base de 7 cm e altura de 4 cm. Qual é a área dele, em centímetros quadrados?': lambda: area_dos_pontos((0, 0), (7, 0), (9, 4), (2, 4)),
    'Um trapézio tem lados paralelos de 8 m e 4 m. A distância entre eles é de 3 m. Qual é a área, em metros quadrados?': lambda: area_dos_pontos((0, 0), (8, 0), (5, 3), (1, 3)),
    'A roda de um carrinho tem 40 cm de diâmetro. Use π ≈ 3. Quantos metros o carrinho anda em 10 voltas da roda?': lambda: sum(3 * 40 for _ in range(10)) / 100,
    'A roda de um triciclo anda 90 cm em 1 volta. Use π ≈ 3. Quantos centímetros tem o diâmetro da roda?': lambda: primeiro(lambda d: d + d + d == 90),
    'De um retângulo de 8 cm por 6 cm foi cortado um pedaço de 3 cm por 2 cm, no meio do lado de cima. Quantos centímetros tem a volta da figura?': lambda: contorno(casas_do((8, 6), (3, 4, 3, 2))),
    'Um quadro de 9 por 7 quadradinhos tem uma borda de 1 quadradinho em volta, por dentro. Quantos quadradinhos tem a borda?': lambda: sum(x in (0, 8) or y in (0, 6) for x, y in casas_do((9, 7))),
    'Na malha, cada quadradinho tem 1 cm². Qual é a área do quadrado inclinado, em centímetros quadrados?': lambda: area_dos_pontos((4, 0), (7, 4), (3, 7), (0, 3)),
    'Um triângulo tem base 8 cm e altura 5 cm. Quantos centímetros quadrados tem a área dele?': lambda: (
        area_do_triangulo(8, 5)
    ),
    'O desenho mostra torres de cubinhos. Quantos cubinhos faltam para completar um bloco de 3 por 2, com 2 de altura?': lambda: sum(2 - h for h in (2, 2, 1, 2, 1, 1)),
    'Na vista de cima, cada número diz a altura da torre. De frente, quantos quadrados você vê?': lambda: de_frente([[1, 2, 3], [3, 1, 1]]),
    'Um prisma tem as duas bases com 6 lados. Quantas arestas ele tem ao todo?': lambda: len({frozenset((a, b)) for a, b in product(product(range(6), range(2)), repeat=2) if (a[0] == b[0] and a[1] != b[1]) or (a[1] == b[1] and (a[0] - b[0]) % 6 == 1)}),
    'Num dado comum, as faces opostas somam 7. O 2 está em cima. Que número está embaixo?': lambda: next(f for f in DADO if f + 2 == 7),
    'Três dados estão empilhados. No topo aparece o 3. As faces opostas de cada dado somam 7. Quanto somam as 5 faces escondidas entre os dados e na mesa?': lambda: next(iter({(7 - 3) + (a + 7 - a) + (b + 7 - b) for a, b in product(DADO, repeat=2)})),
    'Um prisma tem 15 arestas. Quantos lados tem a base dele?': lambda: next(n for n in range(3, 20) if len({((k, 0), ((k + 1) % n, 0)) for k in range(n)} | {((k, 1), ((k + 1) % n, 1)) for k in range(n)} | {((k, 0), (k, 1)) for k in range(n)}) == 15),
    'Uma caixa mede 5 dm por 4 dm por 3 dm por dentro. Cada decímetro cúbico leva 1 litro. Quantos litros de água cabem?': lambda: len(list(product(range(5), range(4), range(3)))),
    'Numa base de 2 por 2, a vista de frente mostra alturas 2 e 2. A vista de lado também. Qual é o menor número de cubos que dá essas vistas?': vistas_de_dois,
    'Dividindo 38 por 7, qual é o resto?': lambda: divide(38, 7)[1],
    'Dividindo 50 por 8, qual é o resto?': lambda: divide(50, 8)[1],
    'Dividindo 95 por 12, qual é o resto?': lambda: divide(95, 12)[1],
    '30 alunos vão formar grupos iguais, sem sobrar ninguém. Cada grupo terá de 2 a 10 alunos. Quantos tamanhos de grupo dão certo?': lambda: sum(divide(30, g)[1] == 0 for g in range(2, 11)),
    'Duas fitas, uma de 36 cm e outra de 54 cm, serão cortadas em pedaços iguais, sem sobra. Quantos centímetros tem o maior pedaço possível?': lambda: maior_pedaco(36, 54),
    'Número primo tem só dois divisores: o 1 e ele mesmo. Quantos números primos há entre 20 e 30?': lambda: sum(all(divide(n, d)[1] for d in range(2, n)) for n in range(21, 30)),
    'De manhã fazia −5 °C. À tarde, a temperatura subiu 9 graus. Quanto o termômetro marcou?': lambda: anda(-5, 9),
    'O elevador está no andar −2 e desce 3 andares. Em que andar ele para?': lambda: anda(-2, -3),
    'Num jogo, Dedé tem −6 pontos e Debinha tem −2 pontos. Quantos pontos separam os dois?': lambda: abs(-6 - -2),
    'Uma tira mede 24 cm e a outra mede 36 cm. Você vai cortar as duas em pedaços iguais, sem sobra. Quantos centímetros tem o maior pedaço que serve para as duas tiras?': lambda: maior_pedaco(24, 36),
    'Uma folha de 30 cm por 45 cm vai ser cortada em quadrados iguais, os maiores possíveis, sem sobra. Quantos quadrados saem?': lambda: (lambda l: len(list(product(range(0, 30, l), range(0, 45, l)))))(maior_pedaco(30, 45)),
    'Dedé tem 36 balas de uva e 48 de coco. Ele monta sacolas iguais, com os dois sabores, sem sobrar bala. Quantas sacolas dá para montar, no máximo?': lambda: max(s for s in range(1, 37) if divide(36, s)[1] == divide(48, s)[1] == 0),
    'Três fitas medem 12 cm, 18 cm e 30 cm. Você corta todas em pedaços iguais, os maiores possíveis, sem sobra. Quantos pedaços saem ao todo?': lambda: sum(k // maior_pedaco(maior_pedaco(12, 18), 30) for k in (12, 18, 30)),
    'Qual é o primeiro número maior que 40 que deixa resto 5 na divisão por 6?': lambda: primeiro(lambda n: divide(n, 6)[1] == 5, 41),
    'Um tabuleiro de 4 por 4, pintado como o de xadrez, perdeu 3 casas claras. Cada dominó cobre 2 casas vizinhas. Quantos dominós cabem, no máximo?': lambda: dominos(casas_do((4, 4), (0, 0, 1, 1), (3, 1, 1, 1), (1, 3, 1, 1))),
    'O 84 tem vários divisores. Qual é o maior deles que também é número primo?': lambda: max(p for p in range(2, 85) if 84 % p == 0 and all(p % k for k in range(2, p))),
    'Você guarda 17 peças em 5 caixas, do jeito que quiser. Uma das caixas sempre fica com pelo menos quantas peças?': lambda: min(max(j) for j in product(range(6), repeat=5) if sum(j) == 17),
    'São 4 caixas. Quantas peças, no mínimo, garantem que alguma caixa fique com 3 peças?': lambda: garante(4, 3),
    'Uma gaveta tem 6 meias azuis e 8 pretas. No escuro, quantas meias é preciso tirar para garantir 2 azuis?': lambda: pior_caso((6, 8), (2, 0)),
    'Para garantir 4 peças numa mesma caixa, foi preciso guardar 16 peças. Quantas caixas havia?': lambda: primeiro(lambda c: garante(c, 4) == 16, 1),
    'Um estojo fechado tem 5 lápis azuis, 4 verdes e 3 vermelhos. No escuro, quantos lápis é preciso tirar para garantir um de cada cor?': lambda: pior_caso((5, 4, 3), (1, 1, 1)),
    'Uma sacola tem 5 bolas azuis, 4 verdes e 1 vermelha. No escuro, quantas bolas é preciso tirar para garantir 3 da mesma cor?': lambda: next(n for n in range(1, 11) if all(max(t) >= 3 for t in product(range(6), range(5), range(2)) if sum(t) == n)),
    'Uma gaveta tem 6 meias azuis e algumas pretas. O menor número de meias que garante uma de cada cor é 10. Quantas pretas há?': lambda: next(p for p in count(1) if next(n for n in range(1, 7 + p) if all(len(set(c)) == 2 for c in combinations("a" * 6 + "p" * p, n))) == 10),
    'Cada uma de 5 chaves abre um de 5 cadeados. Testar é pôr uma chave num cadeado. Qual é o menor número de testes que garante saber a chave de cada cadeado?': lambda: azar_das_chaves(5) if all(azar_das_chaves(k) == melhor_das_chaves(k) for k in (2, 3, 4)) else None,
    'Com 7 números inteiros quaisquer, dois deles têm sempre o mesmo resto na divisão por um certo número. Qual é o maior número que garante isso?': lambda: max(d for d in range(1, 20) if garante(d, 2) <= 7),
    'Um saco tem 6 balas de uva, 5 de limão e 4 de coco. Quantas você tira, sem olhar, para garantir 2 de uva e 1 de limão?': lambda: pior_caso((6, 5, 4), (2, 1, 0)),
    'Resolva 3x + 4 = 19.': lambda: primeiro(lambda x: x + x + x + 4 == 19),
    'Alugar uma bicicleta custa R$ 5 fixos mais R$ 3 por hora. Júlio pagou R$ 26. Por quantas horas ele alugou?': lambda: primeiro(lambda h: 5 + sum(3 for _ in range(h)) == 26),
    'Dedé tem o triplo das figurinhas de Debinha. Juntos, eles têm 40. Quantas figurinhas Debinha tem?': lambda: primeiro(lambda d: d + (d + d + d) == 40),
    'Duas bolas e um cubo pesam 13 g. Uma bola pesa 2 g a mais que o cubo. Quantos gramas pesa uma bola?': lambda: primeiro(lambda bola: bola + bola + (bola - 2) == 13),
    'Em cada rodada, Júlio perdeu 3 pontos. Foram 4 rodadas, e ele começou com 0. Com quantos pontos ele terminou?': lambda: anda(0, *[-3] * 4),
    'Quanto vale 3 + 2 × (7 − 4)?': lambda: 3 + sum(2 for _ in range(4, 7)),
    'Quanto vale 2³ + 3²?': lambda: len(list(product(range(2), repeat=3))) + len(list(product(range(3), repeat=2))),
    'Um quadrado tem área de 16 cm². Quantos centímetros mede o lado dele?': lambda: lado(16),
    'Um quadrado tem área de 50 cm². O lado não é um número inteiro. Qual inteiro está mais perto dele?': lambda: min(range(1, 50), key=lambda l: abs(l * l - 50)),
    'Um quadrado perfeito é um número vezes ele mesmo, como 25, que é 5 × 5. Quantos há de 1 até 100?': lambda: sum(any(l * l == n for l in range(1, n + 1)) for n in range(1, 101)),
    'Qual é o menor número que você soma a 40 para chegar a um quadrado perfeito?': lambda: primeiro(lambda x: any(l * l == 40 + x for l in range(20)), 1),
    'Quanto vale 2 elevado a 5?': lambda: len(list(product('ab', repeat=5))),
    'Quanto vale 3³, que se lê 3 ao cubo?': lambda: len(list(product(range(3), repeat=3))),
    'Qual é o último algarismo de 2 elevado a 10?': lambda: len(list(product('ab', repeat=10))) % 10,
    'Uma árvore tem 2 galhos. Cada galho tem 5 ramos, e cada ramo tem 5 folhas. Quantas folhas há?': lambda: len(list(product(range(2), range(5), range(5)))),
    'Na balança, duas peças iguais mais 4 unidades equilibram 14 unidades. Quanto vale cada peça?': lambda: primeiro(lambda x: x + x + 4 == 14),
    'Três peças iguais mais 2 unidades equilibram uma peça mais 14 unidades. Quanto vale cada peça?': lambda: primeiro(lambda x: x + x + x + 2 == x + 14),
    'Uma estrela pesa o mesmo que 2 luas. Uma lua pesa o mesmo que 3 bolas. Duas estrelas e uma lua pesam o mesmo que quantas bolas?': lambda: sum({'E': 2 * 3, 'L': 3}[c] for c in 'EEL'),
    'Que número somado com 7 dá 3? Em símbolos: □ + 7 = 3.': lambda: next(n for n in range(-20, 20) if anda(n, 7) == 3),
    'Um quadrado usa 9 quadradinhos e outro usa 16. Junte todos e monte um quadrado só. Quantos quadradinhos tem cada lado dele?': lambda: lado(9 + 16),
    'Um quadrado usa 36 quadradinhos e outro usa 64. Junte todos e monte um quadrado só. Quantos quadradinhos tem cada lado dele?': lambda: lado(36 + 64),
    'Um quadrado usa 25 quadradinhos e outro usa 144. Junte todos e monte um quadrado só. Quantos quadradinhos tem cada lado dele?': lambda: lado(25 + 144),
    'Um triângulo tem dois lados iguais. O ângulo entre esses dois lados mede 50°. Quanto mede cada um dos outros dois ângulos?': lambda: primeiro(lambda g: 50 + g + g == 180),
    'Duas ruas paralelas são cortadas por uma avenida. O ângulo amarelo mede 70°. Quanto mede o ângulo azul?': lambda: giro((1, 0), (0, 0), direcao(70)),
    'Duas varetas medem 5 cm e 9 cm. A terceira mede um número inteiro de centímetros, e as três fecham um triângulo. Qual é a maior medida possível para ela?': lambda: max(c for c in range(1, 40) if fecha(5, 9, c)),
    'Num triângulo, um ângulo mede 50°. Outro mede 20° a mais que ele. Quanto mede o terceiro?': lambda: primeiro(lambda x: 50 + (50 + 20) + x == 180),
    'Duas ruas paralelas são cortadas por uma avenida. Os ângulos marcados, um em cada rua, juntos formam meia-volta. Um é o dobro do outro. Quanto mede o menor?': lambda: primeiro(lambda x: x + 2 * x == 180),
    'Dois ângulos de um triângulo medem 50° e 60°. Quantos graus mede o ângulo de fora, no terceiro canto?': lambda: (
        angulo_de_fora(50, 60)
    ),
    'O raio de um círculo mede 4 cm. Quantos centímetros mede o diâmetro?': lambda: max(x for x in range(20) if abs(x - 4) <= 4),
    'Eixo de simetria é a linha de dobra em que os dois lados se encaixam. Um triângulo tem os 3 lados iguais. Quantos eixos de simetria ele tem?': lambda: sum({(2 * k - t) % 360 for t in (90, 210, 330)} == {90, 210, 330} for k in range(180)),
    'Uma pizza redonda foi cortada em 8 fatias iguais. Quantos graus tem o ângulo de cada fatia?': lambda: giro(direcao(0), (0, 0), direcao(360 / 8)),
    'Cada fatia de um círculo tem um ângulo de 60°. Quantas fatias iguais a essa completam o círculo?': lambda: primeiro(lambda n: anda(0, *[60] * n) == 360, 1),
    'O gráfico mostra como 36 alunos vão à escola. A fatia de quem vai de ônibus tem 90°. Quantos alunos vão de ônibus?': lambda: sum(k * 360 < 90 * 36 for k in range(36)),
    'Numa base de 2 por 2, a vista de frente mostra torres de 2 e 1. A vista de lado também mostra 2 e 1. Quantos cubos a construção pode ter, no máximo?': lambda: max(a + b + c + d for a, b, c, d in product(range(3), repeat=4) if (max(a, c), max(b, d), max(a, b), max(c, d)) == (2, 1, 2, 1)),
    'Um robô vai em linha reta do ponto (2, 3) até o ponto (9, 3). Quantas casas ele anda?': lambda: abs(9 - 2),
    'Um robô vai em linha reta do ponto (4, 1) até o ponto (4, 9). Quantas casas ele anda?': lambda: abs(9 - 1),
    'Um robô passa pelos pontos (1, 1), (6, 1), (6, 4) e (1, 4), nessa ordem, e volta ao começo. Quantas casas ele anda?': lambda: sum(abs(a - c) + abs(b - d) for (a, b), (c, d) in zip(((1, 1), (6, 1), (6, 4), (1, 4)), ((6, 1), (6, 4), (1, 4), (1, 1)))),
    'O robô só anda para os lados e para cima. Ele sai de (2, 1), passa por (5, 4) e termina em (9, 6). Quantas casas, no mínimo, ele anda?': lambda: sum(len(passos) for passos in (range(2, 5), range(1, 4), range(5, 9), range(4, 6))),
    'Uma bandeira tem 3 listras. Cada listra é azul, verde ou amarela, e listras vizinhas têm cores diferentes. Quantas bandeiras existem?': lambda: len(bandeiras(3, 3)),
    'Um cadeado tem 2 rodas, com números de 0 a 5. Quantas senhas têm soma 5?': lambda: sum(x + y == 5 for x, y in product(range(6), repeat=2)),
    'Uma senha de dois algarismos fica entre 60 e 80. Ela é par, e a soma dos algarismos é 9. Qual é a senha?': lambda: primeiro(lambda n: n % 2 == 0 and sum(map(int, str(n))) == 9, 61),
    'Um código tem 3 rodas, cada uma de 0 a 3. Quantos códigos têm soma 3?': lambda: sum(sum(c) == 3 for c in product(range(4), repeat=3)),
    'Um cartão leva 1 símbolo e 1 moldura. Há 6 símbolos, e dá para montar 42 cartões diferentes. Quantas molduras há?': lambda: primeiro(lambda m: len(list(product(range(6), range(m)))) == 42),
    'Um crachá tem 1 cor, 1 letra e 1 número. Há 4 cores, 3 letras e 5 números. A letra A nunca sai com o número 1. Quantos crachás existem?': lambda: sum((l, n) != ('A', 1) for c, l, n in product(range(4), 'ABC', range(1, 6))),
    'Num torneio, cada time joga uma vez com cada um dos outros. Foram 28 jogos. Quantos times participaram?': lambda: primeiro(lambda n: len(list(combinations(range(n), 2))) == 28),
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
    'Vá de A até B andando 2 passos para a direita e 1 para cima, em qualquer ordem. Quantos caminhos diferentes existem?': lambda: len(list(caminhos(2, 1))),
    'Vá de A até B andando 2 passos para a direita e 2 para cima, em qualquer ordem. Quantos caminhos diferentes existem?': lambda: len(list(caminhos(2, 2))),
    'De A até B são 3 passos para a direita e 2 para cima. A esquina com × está fechada. Quantos caminhos ainda dá para fazer?': lambda: sum((2, 1) not in pontos for pontos in caminhos(3, 2)),
    'De A até B são 4 passos para a direita e 2 para cima. Você precisa passar pela padaria, a bola verde do meio. Quantos caminhos dá para fazer?': lambda: sum((2, 1) in p for p in caminhos(4, 2)),
    'De A até B são 3 passos para a direita e 3 para cima. A esquina com × está fechada. Quantos caminhos ainda dá para fazer?': lambda: sum((1, 1) not in p for p in caminhos(3, 3)),
    'Vá de (0, 0) até (3, 2), só para a direita ou para cima. Quantos caminhos passam por (2, 1)?': lambda: sum(
        (2, 1) in pontos for pontos in caminhos(3, 2)
    ),
    'Vá de (0, 0) até (4, 2), só para a direita ou para cima. Quantos caminhos não passam por (3, 1)? Ao todo são 15.': lambda: sum((3, 1) not in pontos for pontos in caminhos(4, 2)),
    'Uma urna tem 4 bolas azuis e 5 amarelas, iguais ao toque. Qual é a chance de sair uma azul, como fração?': lambda: chance(lambda b: b == 'azul', ['azul'] * 4 + ['amarela'] * 5),
    'Uma urna tem 2 bolas azuis e 7 amarelas. Quantas azuis é preciso acrescentar para as duas cores terem a mesma chance de sair?': lambda: primeiro(lambda k: chance(lambda b: b, [1] * (2 + k) + [0] * 7) == F(1, 2)),
    'Você lança dois dados comuns e soma os pontos. Qual é a chance de a soma dar 5, como fração?': lambda: chance(lambda x, y: x + y == 5, DADO, DADO),
    'Debinha girou uma roleta 50 vezes. O vermelho saiu 15 vezes. Qual foi a porcentagem de vezes em que saiu vermelho?': lambda: primeiro(lambda p: F(p, 100) == F(15, 50)),
    'Uma sacola tem 4 fichas azuis e 6 amarelas. Tiramos uma, devolvemos e tiramos outra. Qual é a chance de as duas serem azuis? Responda com fração ou decimal.': lambda: chance(lambda x, y: x < 4 and y < 4, range(10), range(10)),
    'Uma sacola tem 3 fichas azuis e 3 amarelas. Tiramos duas, sem devolver. Qual é a chance de sair uma de cada cor? Responda com fração ou decimal.': lambda: F(sum((x < 3) != (y < 3) for x, y in permutations(range(6), 2)), len(list(permutations(range(6), 2)))),
    'Dedé joga um dado comum duas vezes. Qual é a chance de sair pelo menos um 6? Responda com fração ou decimal.': lambda: chance(lambda x, y: 6 in (x, y), DADO, DADO),
    'Você lança dois dados de cores diferentes, A e B. De quantos jeitos a soma pode dar 7?': lambda: sum(
        a + b == 7 for a, b in product(range(1, 7), repeat=2)
    ),
    'O gráfico mostra os livros lidos por quatro turmas. Quantos livros a turma B leu a mais que a turma C?': lambda: 7 * 5 - 2 * 5,
    'O gráfico mostra a temperatura de cinco dias, em graus. Qual é a diferença entre o dia mais quente e o mais frio?': lambda: max(25, 30, 15, 35, 20) - min(25, 30, 15, 35, 20),
    'Um time fez 3, 5, 4 e 8 gols em quatro jogos. Se todos os jogos tivessem o mesmo número de gols, quantos seriam em cada um?': lambda: nivelar([3, 5, 4, 8]),
    'Debinha fez 6, 9 e 8 pontos em três rodadas. Quantos pontos precisa fazer na quarta para a média das quatro ser 8?': lambda: primeiro(lambda p: nivelar([6, 9, 8, p]) == 8),
    'Um time fez 5, 9, 4 e 6 pontos em 4 partidas. Repartindo o total por igual entre as partidas, achamos a média. Qual é a média?': lambda: nivelar([5, 9, 4, 6]),
    'Em 4 dias, Dedé leu 1, 7, 3 e 7 páginas. Qual foi a média de páginas por dia? Ela pode não ser um número inteiro.': lambda: nivelar([1, 7, 3, 7]),
    'Em 3 partidas, a média de um time foi de 5 pontos. Nas duas primeiras, ele fez 4 e 3 pontos. Quantos pontos fez na terceira?': lambda: next(p for p in count() if nivelar([4, 3, p]) == 5),
    'Os pontos de três partidas foram 4, 6 e 11. Na partida seguinte, foram 103. Quanto a média aumentou?': lambda: nivelar([4, 6, 11, 103]) - nivelar([4, 6, 11]),
    'A média de 5 números é 8. Um deles sai, e a média dos outros 4 passa a ser 7. Que número saiu?': lambda: primeiro(lambda x: F(sum([8] * 5) - x, 4) == 7),
    'Em 4 partidas, a média de um time foi 6 pontos. Quantos pontos ele precisa fazer na 5ª para a média virar 7?': lambda: primeiro(lambda x: F(sum([6] * 4) + x, 5) == 7),
    'Debinha comprou um livro de R$ 12,47 e um jogo de R$ 23,58. Quanto ela gastou, em reais?': lambda: pilha_de(((1247, F(1, 100)), (2358, F(1, 100)))),
    'Dedé comprou um suco de R$ 8,40 e um pão de R$ 4,75. Ele pagou com R$ 20. Qual é o troco, em reais?': lambda: F(primeiro(lambda c: 840 + 475 + c == 2000), 100),
    'Cada lanche custa R$ 7,50. Com R$ 50, quantos lanches dá para comprar?': lambda: divide(5000, 750)[0],
    'Um pacote de 5 figurinhas custa R$ 4, e um de 12 custa R$ 9. Qual é o menor preço para levar exatamente 29 figurinhas, em reais?': lambda: min(4 * x + 9 * y for x, y in product(range(30), repeat=2) if 5 * x + 12 * y == 29),
    'De um número foi tirado 1766, e sobraram 2239. Qual era o número?': lambda: next(n for n in range(10000) if n - 1766 == 2239),
    'Uma polegada tem mais ou menos 2,5 cm. A tela de uma televisão mede 40 polegadas. Quantos centímetros são?': lambda: sum(F(5, 2) for _ in range(40)),
    'Calcule 24 × 15 separando o 15 em 10 + 5.': lambda: sum(24 for _ in range(15)),
    'Um colar segue a ordem azul, verde, verde, amarela, e recomeça. Quantas contas verdes há entre as 30 primeiras?': lambda: sum('AVVM'[k % 4] == 'V' for k in range(30)),
    'Quantos números de 1 a 50 deixam resto 1 quando divididos por 6?': lambda: sum(divide(n, 6)[1] == 1 for n in range(1, 51)),
    'Qual é o maior algarismo que pode ficar no lugar do □ para 4□2 ser divisível por 3?': lambda: max(d for d in range(10) if divide(402 + 10 * d, 3)[1] == 0),
    'Um retângulo mede 26 por 13. Divida os dois lados em dezenas e unidades. Qual é a soma das quatro áreas?': lambda: len(casas_do((26, 13))),
    'Um retângulo foi dividido em dezenas e unidades. As quatro áreas são 300, 60, 40 e 8. Quanto mede o lado maior?': lambda: next(10 * a + b for a, b, c, d in product(range(1, 10), repeat=4) if [100 * a * c, 10 * a * d, 10 * b * c, b * d] == [300, 60, 40, 8] and 10 * a + b > 10 * c + d),
    'Calcule 25 × 36 do jeito rápido: 25 é a quarta parte de 100.': lambda: sum(25 for _ in range(36)),
    'Um número é quadrado perfeito quando é um número vezes ele mesmo, como 9 = 3 × 3. Qual é o menor número que, multiplicado por 12, dá um quadrado perfeito?': lambda: primeiro(lambda k: any(n * n == 12 * k for n in range(200)), 1),
    'Uma torneira pinga 5 mL por minuto. Quantos litros ela desperdiça num dia inteiro?': lambda: F(sum(5 for _ in range(24 * 60)), 1000),
    'Que algarismo no lugar do □ deixa 5□1 divisível por 9?': lambda: primeiro(lambda d: divide(501 + 10 * d, 9)[1] == 0),
    'Uma sequência repete sempre 2, 1, 5. Qual é a soma dos 20 primeiros números?': lambda: sum((2, 1, 5)[k % 3] for k in range(20)),
    'Qual é o resto de 1123 dividido por 7?': lambda: divide(1123, 7)[1],
    'Qual é o número divisível por 7 que fica mais perto de 1090?': lambda: min((n for n in range(1050, 1130) if divide(n, 7)[1] == 0), key=lambda n: abs(n - 1090)),
    'Um número deixa resto 5 na divisão por 7. Que resto deixa o dobro dele?': lambda: next(iter({2 * n % 7 for n in range(200) if n % 7 == 5})),
    '1090 pessoas vão viajar em vans. Em cada van cabem 7. Quantas vans, no mínimo, são necessárias?': lambda: vans(1090, 7),
    '1.234 pessoas vão de van. Cada van leva 7. Quantas vans são necessárias para ninguém ficar de fora?': lambda: vans(
        1234, 7
    ),
    'Duas ruas paralelas são cortadas por uma avenida. O ângulo amarelo, na rua de cima, mede 130°. Quanto mede o ângulo azul, na rua de baixo?': lambda: giro((1, 0), (0, 0), (-1, 0)) - 130,
    'Um quadrilátero tem ângulos de 80°, 95° e 110°. Quanto mede o quarto ângulo?': lambda: primeiro(lambda g: 80 + 95 + 110 + g == giro((1, 0), (0, 0), (-1, 0)) * 2),
    'São 4 horas em ponto. Quantos graus tem o ângulo entre os dois ponteiros?': lambda: round(giro(direcao(90), (0, 0), direcao(90 - 4 * 360 / 12))),
    'Um hexágono regular tem 6 lados iguais e 6 ângulos iguais. Quanto mede cada ângulo de dentro, em graus?': lambda: giro(direcao(0), direcao(60), direcao(120)),
    'A soma dos ângulos de dentro de uma figura é 1080°. Quantos lados ela tem?': lambda: primeiro(lambda n: sum(180 for _ in range(n - 2)) == 1080, 3),
    'Um robô anda 1 metro e vira 40° para a esquerda. Ele repete isso até voltar ao começo. Quantos lados tem a figura que ele desenha?': lambda: next(n for n in range(1, 40) if hypot(sum(direcao(40 * k)[0] for k in range(n)), sum(direcao(40 * k)[1] for k in range(n))) < 1e-9),
    'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 18. Que número vai na estrela?': lambda: primeiro(lambda x: 9 + 6 + x == 18),
    'Neste quadrado mágico, toda linha, toda coluna e toda diagonal soma 21. Que número vai na estrela?': lambda: next(e for c, e in product(range(22), repeat=2) if 10 + 3 + c == 21 and c + 9 + e == 21),
    'Neste quadrado mágico, toda linha, toda coluna e toda diagonal tem a mesma soma. Que número vai na estrela?': lambda: primeiro(lambda x: 11 + x + 7 == 11 + 4 + 9),
    'Na conta A5 + 3B = 92, cada letra esconde um algarismo. Quanto vale A + B?': lambda: next(a + b for a, b in product(range(1, 10), range(10)) if 10 * a + 5 + 30 + b == 92),
    'Uma máquina dobra a entrada e soma 6. Saiu 20. Que número entrou?': lambda: primeiro(lambda x: x + x + 6 == 20),
    'No fluxograma, número par é dividido por 2, e número ímpar ganha 3. Entrou 9. Que número sai?': lambda: [n // 2 if n % 2 == 0 else n + 3 for n in range(20)][9],
    'No fluxograma, número par é dividido por 2, e número ímpar ganha 3. O número passa duas vezes. Entrou 14. Que número sai?': lambda: (lambda passa: passa[passa[14]])([n // 2 if n % 2 == 0 else n + 3 for n in range(40)]),
    'Uma máquina triplica, depois tira 6 e depois divide por 2. Saiu 9. Que número entrou?': lambda: primeiro(lambda n: F(3 * n - 6, 2) == 9),
    'Uma máquina dobra e depois tira 7. Um único número entra e sai igual. Que número é esse?': lambda: primeiro(lambda n: 2 * n - 7 == n),
    'Zappy pensou num número, somou 4, triplicou e tirou 10. Deu 20. Em que número ele pensou?': lambda: primeiro(lambda n: (n + 4) * 3 - 10 == 20),
    'Uma folha mede 48 por 18. Corte sempre o maior quadrado que couber no que sobrou. Quanto mede o lado do último quadrado?': lambda: ultimo_quadrado(48, 18),
    'Um número tem 4 centenas, 15 dezenas e 2 unidades. Qual é ele?': lambda: pilha_de(((4, 100), (15, 10), (2, 1))),
    'Um número tem 3 inteiros, 14 décimos e 5 centésimos. Qual é ele?': lambda: pilha_de(((3, 1), (14, F(1, 10)), (5, F(1, 100)))),
    'Arredonde 4738 para a centena mais próxima. Que número dá?': lambda: min(range(0, 10000, 100), key=lambda c: abs(c - 4738)),
    'Com os cartões 0, 4 e 5, sem repetir, quantas senhas de três algarismos existem? A senha pode começar com 0.': lambda: len(list(permutations('045'))),
    'Com os cartões 0, 4 e 5, sem repetir, quantos números de três algarismos existem?': lambda: len(numeros('045')),
    'Com os cartões 1, 2, 3 e 4, sem repetir, quantos números pares de três algarismos existem?': lambda: sum(int(''.join(p)) % 2 == 0 for p in permutations('1234', 3)),
    'Com os cartões 0, 1, 2 e 3, sem repetir, quantos números pares de três algarismos existem?': lambda: sum(p[0] != '0' and int(''.join(p)) % 2 == 0 for p in permutations('0123', 3)),
    'Com 0, 4 e 5, sem repetir nenhum, forme números de três algarismos. Quantos existem?': lambda: len(numeros('045')),
    'Com 0, 5 e 6, sem repetir nenhum, forme números de três algarismos. Qual é o menor?': lambda: min(numeros('056')),
    'Com 0, 6 e 7, sem repetir nenhum, forme números de três algarismos. Quantos deles são pares?': lambda: sum(
        n % 2 == 0 for n in numeros('067')
    ),
    '7 + □ = 19. Qual é o número escondido?': lambda: primeiro(lambda x: 7 + x == 19),
    '2 × □ = 14. Qual é o número escondido?': lambda: primeiro(lambda x: x + x == 14),
    '2 × □ + 3 = 21. Qual é o número escondido?': lambda: primeiro(lambda x: x + x + 3 == 21),
    '3 × □ − 4 = 20. Qual é o número escondido?': lambda: primeiro(lambda x: x + x + x - 4 == 20),
    'Um número mais o dobro dele, menos 5, dá 22. Que número é esse?': lambda: primeiro(lambda n: n + 2 * n - 5 == 22),
    'Cada cartão vermelho vale −2 pontos. Dedé estava com 4 pontos e devolveu 3 cartões vermelhos. Com quantos pontos ele ficou?': lambda: next(p for p in range(-20, 30) if anda(p, -2, -2, -2) == 4),
    'Debinha, Dedé e Zappy têm 30 figurinhas juntos. Dedé tem 2 a mais que Debinha, e Zappy tem 2 a mais que Dedé. Quantas Debinha tem?': lambda: primeiro(lambda x: x + (x + 2) + (x + 4) == 30),
    'Num desafio de 10 perguntas, cada acerto vale 5 pontos e cada erro vale −2. Júlio respondeu todas e fez 29 pontos. Quantas ele acertou?': lambda: next(a for a in range(11) if anda(0, *[5] * a, *[-2] * (10 - a)) == 29),
    'Uma coleção tem o triplo de peças da outra. Se 4 peças passam da maior para a menor, as duas ficam iguais. Quantas peças havia na coleção menor?': lambda: colecoes(4),
    'Um cubo e uma esfera pesam juntos 10 kg. Dois cubos e uma esfera pesam 14 kg. Quantos quilos pesa a esfera?': lambda: next(e for c, e in product(range(1, 15), repeat=2) if c + e == 10 and c + c + e == 14),
    'Um pote tem 30 balas, e outro tem 12. Todo dia sai 1 bala de cada pote. Depois de quantos dias o primeiro tem quatro vezes o que há no segundo?': lambda: primeiro(lambda d: 30 - d == 4 * (12 - d)),
    'O dobro de um número, menos 7, dá o mesmo que esse número mais 5. Que número é esse?': lambda: primeiro(lambda x: x + x - 7 == x + 5),
    'Na fila, Debinha é a 4ª pessoa contando da esquerda e a 5ª contando da direita. Quantas pessoas há na fila?': lambda: next(n for n in count(5) if list(range(1, n + 1))[3] == list(range(n, 0, -1))[4]),
    'Numa fila, Dedé é o 3º da esquerda, e Debinha é a 4ª da direita. Dedé está antes de Debinha, com 8 pessoas entre eles. Quantas pessoas há na fila?': lambda: primeiro(lambda n: n > 7 and len(list(range(3 + 1, n - 4 + 1))) == 8),
    'Numa fila de 10 pessoas, Dedé é o 7º da esquerda, e Debinha é a 6ª da direita. Quantas pessoas há entre os dois?': lambda: len(range(sorted((7, 10 - 6 + 1))[0] + 1, sorted((7, 10 - 6 + 1))[1])),
    'Uma rua tem 12 postes em linha reta, um a cada 5 metros. Quantos metros há do primeiro ao último poste?': lambda: anda(0, *[5] * len(list(zip(range(12), range(1, 12))))),
    'Na fila, Dedé é o quinto contando da esquerda e o sétimo contando da direita. Quantas pessoas há na fila?': lambda: (
        next(n for n in count(7) if list(range(1, n + 1))[4] == list(range(n, 0, -1))[6])
    ),
    'Uma sequência começa em 5 e aumenta sempre de 4 em 4. Qual é o 10º número dela?': lambda: [5 + sum(4 for _ in range(k)) for k in range(10)][-1],
    'A sequência é 5, 12, 19, 26, e continua de 7 em 7. Em que posição está o 40?': lambda: list(range(5, 100, 7)).index(40) + 1,
    'Uma luz azul pisca a cada 4 segundos, e uma verde, a cada 6 segundos. Elas piscaram juntas agora. Daqui a quantos segundos piscam juntas de novo?': lambda: volta_junto(4, 6)[0],
    'Um sinal toca a cada 6 minutos, e outro, a cada 9 minutos. Os dois tocaram juntos agora. Quantas vezes tocam juntos nos próximos 60 minutos?': lambda: len(volta_junto(6, 9, ate=60)),
    'Estrela, círculo e quadrado se repetem nessa ordem. Em que posição fica o 15º círculo?': lambda: [p for p in range(1, 100) if '★●■'[(p - 1) % 3] == '●'][14],
    'Agora a ordem que se repete é estrela, círculo, quadrado, círculo. Quantos círculos há entre os 50 primeiros símbolos?': lambda: ('★●■●' * 13)[:50].count('●'),
    'O bloco estrela, círculo, quadrado se repete. Na posição 35 há um círculo. Qual é a próxima posição com círculo?': lambda: next(p for p in count(36) if figura(p) == figura(35) == 'círculo'),
    'O bloco estrela, círculo, quadrado se repete. Na posição 37 há uma estrela. Qual foi a posição da estrela anterior?': lambda: next(
        p for p in range(36, 0, -1) if figura(p) == figura(37) == 'estrela'
    ),
    'Uma pirâmide tem a base quadrada. Quantos vértices ela tem?': lambda: len({(x, y, 0) for x, y in product(range(2), repeat=2)} | {(0.5, 0.5, 1)}),
    'Uma caixa mede 5 cm de comprimento, 6 cm de largura e 2 cm de altura. Qual é o volume dela, em centímetros cúbicos?': lambda: len(casas_do((5, 6))) * 2,
    'Um aquário tem 5 dm de comprimento, 4 dm de largura e 2 dm de altura. Em cada dm³ cabe 1 litro. Quantos litros cabem nele?': lambda: sum(1 for _ in product(range(5), range(4), range(2))),
    'A aresta de um cubo dobrou de tamanho. O volume ficou quantas vezes o de antes?': lambda: len(list(product(range(2), repeat=3))),
    'O fundo de um aquário mede 50 cm por 40 cm. Uma pedra afundou, e a água subiu 3 cm. Qual é o volume da pedra, em centímetros cúbicos?': lambda: len(list(product(range(50), range(40), range(3)))),
    'Um aquário mede 40 cm por 25 cm no fundo e 30 cm de altura. Ele está com água até a metade. Quantos litros de água há nele? 1 litro são 1000 cm³.': lambda: divide(sum(40 * 25 for camada in range(30) if camada < 29 - camada), 1000)[0],
    'Uma caixa mede 6 cm por 4 cm por 4 cm. Quantos cubos de 2 cm de aresta cabem nela, sem sobrar espaço?': lambda: len(list(product(range(0, 6, 2), range(0, 4, 2), range(0, 4, 2)))),
    'Um bloco mede 4 cm por 3 cm por 2 cm. Quantos centímetros quadrados de adesivo cobrem todas as faces dele?': lambda: sum((x + a, y + b, z + c) not in set(product(range(4), range(3), range(2))) for x, y, z in product(range(4), range(3), range(2)) for a, b, c in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))),
    'Na turma, 5 crianças jogam só xadrez, 4 jogam só damas e 3 jogam os dois. Quantas crianças jogam xadrez?': lambda: len(set(range(5)) | set(range(5, 5 + 3))),
    'Na turma, 10 crianças gostam de bola, 8 gostam de corda e 3 gostam dos dois. Quantas gostam de pelo menos um dos dois?': lambda: len(set(range(10)) | set(range(10 - 3, 10 - 3 + 8))),
    'A turma tem 20 crianças. 9 têm gato, 7 têm cachorro e 4 têm os dois. Quantas não têm nem gato nem cachorro?': lambda: 20 - len(set(range(9)) | set(range(9 - 4, 9 - 4 + 7))),
    'No desenho, cada número conta crianças. Quantas gostam de exatamente dois dos três esportes?': lambda: sum(n for n, onde in ((6, 'F'), (4, 'V'), (5, 'N'), (3, 'FV'), (2, 'FN'), (1, 'VN'), (2, 'FVN')) if len(onde) == 2),
    'Uma turma tem 25 crianças. 12 fazem natação, 9 fazem futebol e 8 não fazem nenhum dos dois. Quantas fazem os dois?': lambda: next(d for d in range(10) if len(set(range(12)) | set(range(12 - d, 12 - d + 9))) == 25 - 8),
    '10 crianças fazem natação, 9 fazem futebol e 8 fazem vôlei. Cada par de esportes tem 3 crianças em comum, e só 1 faz os três. Quantas crianças são ao todo?': lambda: sum(({'N': 5, 'F': 4, 'V': 3, 'NF': 2, 'NV': 2, 'FV': 2, 'NFV': 1}).values()),
    'Numa turma de 30 crianças, 20 gostam de suco e 18 gostam de leite. No mínimo, quantas gostam dos dois?': lambda: min(len(set(range(20)) & set(range(k, k + 18))) for k in range(30 - 18 + 1)),
    'Numa turma de 21, 11 jogam futebol, 11 jogam vôlei e 3 jogam os dois. Quantos não jogam nenhum?': lambda: turma(21, 11, 11, 3),
    'De 1 a 30, quantos números não são divisíveis por 2 nem por 3?': lambda: sum(n % 2 > 0 and n % 3 > 0 for n in range(1, 31)),
    'Numa turma de 40 alunos, 75% gostam de suco e 55% gostam de leite. Todo mundo gosta de pelo menos um. Quantos alunos gostam dos dois?': lambda: next(d for d in range(41) if d + (F(75, 100) * 40 - d) + (F(55, 100) * 40 - d) == 40),
    'No desenho, cada número conta crianças. Quantas gostam de futebol?': lambda: sum(n for n, onde in ((4, 'F'), (6, 'V'), (3, 'N'), (2, 'FV'), (3, 'FN'), (1, 'VN'), (1, 'FVN')) if 'F' in onde),
    'O desenho mostra 25 crianças. Falta escrever quantas gostam só de natação. Que número é?': lambda: primeiro(lambda n: 5 + 6 + 3 + 2 + 1 + 2 + n == 25),
    'Um lanche tem 1 pão e 1 suco. Há 3 pães e 4 sucos, mas o pão doce não sai com suco de limão. Quantos lanches dá para montar?': lambda: sum((p, s) != ('doce', 'limão') for p, s in product(('doce', 'sal', 'milho'), ('uva', 'caju', 'limão', 'maçã'))),
    'Com os algarismos 0, 3, 6 e 9, quantos números de dois algarismos diferentes dá para formar?': lambda: sum(len(set(str(n))) == 2 and set(str(n)) <= set('0369') for n in range(10, 100)),
    'Num passeio vão 31 crianças e 4 adultos. Cada van leva 6 pessoas. Quantas vans, no mínimo, levam todo mundo?': lambda: vans(31 + 4, 6),
    'Dedé guardou peças em 7 caixas. Em cada uma cabem 3 peças, e só a última não ficou cheia. Qual é o menor número de peças que ele pode ter?': lambda: primeiro(lambda n: vans(n, 3) == 7),
    'Há cartões com os números de 1 a 10. No escuro, quantos cartões é preciso tirar para garantir dois que somam 11?': lambda: next(n for n in range(2, 11) if all(any(x + y == 11 for x, y in combinations(c, 2)) for c in combinations(range(1, 11), n))),
    'Numa divisão por 6, qual é o maior resto que pode sobrar?': lambda: max(n % 6 for n in range(100)),
    'Dedé formou grupos de 3 fichas. Fez 8 grupos e sobraram 3 fichas. Quantos grupos completos dá para ter?': lambda: len(
        [g for g in range(3, 8 * 3 + 3 + 1, 3)]
    ),
    'De manhã fazia −3 °C. A temperatura subiu 8 graus. Quanto o termômetro marca agora?': lambda: anda(-3, 8),
    'O elevador está no andar −2. Ele desce 1 andar e depois sobe 5. Em que andar ele para?': lambda: anda(-2, -1, 5),
    'Na reta, cada inteiro está dividido em 5 partes iguais. A marca laranja está 2 partes depois do 1. Que fração é essa?': lambda: F(sum(1 for _ in range(5)) + 2, 5),
    'Uma garrafa tem 1,5 litro de suco. Cada copo leva 250 mL. Quantos copos ela enche?': lambda: divide(1000 + 500, 250)[0],
    'Debinha pedala 12 km em 1 hora, sempre no mesmo ritmo. Quantos quilômetros ela pedala em 2 horas e meia?': lambda: sum(F(12, 60) for _ in range(2 * 60 + 30)),
    'Um carro anda 90 km em 1 hora e meia, sempre no mesmo ritmo. Quantos quilômetros ele anda em 1 hora?': lambda: primeiro(lambda v: F(v) * F(3, 2) == 90),
    'Indo a 60 km por hora, uma viagem dura 3 horas. Indo a 90 km por hora, quantas horas ela dura?': lambda: tarefa(60, 3, 90),
    'Uma pista reta tem 100 m. Dedé sai de uma ponta e corre 6 m por segundo. Debinha sai da outra, na mesma hora, e corre 4 m por segundo. Em quantos segundos eles se encontram?': lambda: primeiro(lambda s: anda(0, *[6] * s) >= anda(100, *[-4] * s)),
    'A mesma fita mede 12 blocos pequenos ou 8 blocos grandes. Cada bloco grande tem 3 cm. Quantos centímetros tem um bloco pequeno?': lambda: primeiro(lambda p: sum(p for _ in range(12)) == sum(3 for _ in range(8))),
    'Uma viagem vai de 25 de junho a 6 de julho, contando o primeiro e o último dia. Quantos dias ela dura?': lambda: dias(date(2026, 6, 25), date(2026, 7, 6)),
    'Dois sinais tocam juntos agora. Um toca a cada 16 segundos, e o outro, a cada 24. Daqui a quantos segundos eles tocam juntos de novo?': lambda: volta_junto(16, 24)[0],
    'Um acampamento foi de 28 de abril a 3 de maio. Contando o primeiro e o último dia, quantos dias ele durou?': lambda: (
        dias(date(2026, 4, 28), date(2026, 5, 3))
    ),
    'Com os cartões 0, 4, 5 e 7, sem repetir, qual é o maior número ímpar de quatro algarismos?': lambda: max(n for n in numeros('0457') if n % 2),
    'Com os cartões 0, 4, 5 e 7, sem repetir, qual é o menor número par de quatro algarismos?': lambda: min(n for n in numeros('0457') if n % 2 == 0),
    'Os romanos escreviam números com letras: C vale 100, X vale 10, V vale 5 e I vale 1. Que número é CXXVII?': lambda: romano('CXXVII'),
    'Qual é o maior número de três algarismos diferentes com soma 10?': lambda: max(n for n in range(100, 1000) if sum(map(int, str(n))) == 10 and len(set(str(n))) == 3),
    'Um retângulo tem contorno de 24 cm, e os lados são números inteiros. Qual é a maior área que ele pode ter, em centímetros quadrados?': lambda: cerca(24),
}
