"""Segunda conta dos enunciados novos do Arquiteto: contar, buscar ou montar, sem a fórmula da solução."""
from fractions import Fraction
from itertools import combinations, combinations_with_replacement, count, permutations, product
from math import atan2, cos, degrees, dist, pi, radians, sin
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


def grupos(total, tamanho):
    """Tira um grupo por vez: (grupos cheios, o que sobra)."""
    n = 0
    while total >= tamanho:
        total -= tamanho
        n += 1
    return n, total


def ponto(n):
    return f'{n:,}'.replace(',', '.')


DEZ = Fraction(10)


def busca(serve, inicio=-1000):
    """Primeiro inteiro que cumpre o que a pergunta diz, testando de 1 em 1."""
    return next(n for n in count(inicio) if serve(n))


def unico(casos):
    """Testa vários casos e só aceita se todos derem o mesmo resultado."""
    (valor,) = set(casos)
    return valor


def par(serve):
    """Procura, entre os inteiros de −30 a 30, o único par que cumpre as condições."""
    (achado,) = [(x, y) for x, y in product(range(-30, 31), repeat=2) if serve(x, y)]
    return achado


def juntas(ate, *passos):
    """Marca na linha do tempo cada batida e guarda os instantes em que todos batem."""
    return set.intersection(*(set(range(p, ate + 1, p)) for p in passos))


def maior_divisor(lista):
    lista = list(lista)
    return max(d for d in range(1, max(lista) + 1) if all(n % d == 0 for n in lista))


def mais_cheia(pecas, caixas):
    """Põe cada peça na caixa mais vazia e olha a mais cheia no fim."""
    dentro = [0] * caixas
    for _ in range(pecas):
        dentro[dentro.index(min(dentro))] += 1
    return max(dentro)


def entre(fila, da_esquerda, da_direita):
    pessoas = list(range(fila))
    a, b = pessoas[da_esquerda - 1], pessoas[-da_direita]
    return sum(a < p < b for p in pessoas)


def completa_letras(igual):
    """Número do □ que faz os dois lados darem o mesmo para vários valores de x."""
    (n,) = [n for n in range(-100, 101) if all(igual(x, n) for x in range(-6, 7))]
    return n


def fatora(do_x, solto):
    """Procura os dois números que fazem (x + a)(x + b) dar x² + do_x·x + solto para todo x testado."""

    def serve(a, b):
        return all((x + a) * (x + b) == x * x + do_x * x + solto for x in range(-6, 7))

    return unico(p for p in combinations_with_replacement(range(-30, 31), 2) if serve(*p))


def palitos(quadrados):
    """Desenha os quadrados lado a lado e conta cada palito uma vez só."""
    todos = set()
    for x in range(quadrados):
        todos |= {('deitado', x, 0), ('deitado', x, 1), ('em pé', x, 0), ('em pé', x + 1, 0)}
    return len(todos)


def dizima(repete):
    """Procura a fração cuja divisão, casa por casa, repete esses algarismos."""
    casas = repete * 12
    for baixo in count(2):
        for cima in range(1, baixo):
            if f'{cima * 10 ** len(casas) // baixo:0{len(casas)}}' == casas:
                return Fraction(cima, baixo)


def abertura(meio, a, b):
    """Mede em graus o ângulo de a até b, com a ponta em `meio`."""
    volta = degrees(atan2(b[1] - meio[1], b[0] - meio[0]) - atan2(a[1] - meio[1], a[0] - meio[0])) % 360
    return round(min(volta, 360 - volta), 6)


def na_roda(graus, raio=1):
    return raio * cos(radians(graus)), raio * sin(radians(graus))


def canto(lados):
    """Desenha o polígono regular e mede um canto de dentro."""
    a, meio, b = (na_roda(360 * k / lados) for k in range(3))
    return abertura(meio, a, b)


def visto_da_borda(arco):
    """Mede o ângulo de três pontos da borda que olham para o mesmo arco."""
    medidas = {abertura(na_roda(p), na_roda(0), na_roda(arco)) for p in (arco + 20, arco + 90, arco + 150)}
    return unico(medidas)


def esquina(graus):
    """Desenha a avenida e as duas ruas. Na 2ª rua, mede: a mesma posição, a vizinha e a de dentro, do mesmo lado."""
    rua_1, rua_2 = (0, 0), na_roda(graus, 5)
    adiante = na_roda(graus, 9)
    assert abertura(rua_1, (1, 0), adiante) == graus
    direita, esquerda = (rua_2[0] + 1, rua_2[1]), (rua_2[0] - 1, rua_2[1])
    return abertura(rua_2, direita, adiante), abertura(rua_2, esquerda, adiante), abertura(rua_2, direita, rua_1)


def area(*cantos):
    """Soma os trapézios debaixo de cada lado."""
    volta = zip(cantos, cantos[1:] + cantos[:1])
    return abs(sum(Fraction(b[0] - a[0]) * (a[1] + b[1]) / 2 for a, b in volta))


def amplia(tamanho, vezes):
    """Desenha um triângulo com essa área, multiplica cada lado e mede de novo."""
    cantos = ((0, 0), (tamanho, 0), (0, 2))
    assert area(*cantos) == tamanho
    return area(*((vezes * x, vezes * y) for x, y in cantos))


def circulo(raio):
    """Área em pedaços de π: soma os anéis de largura 1, que valem 1, 3, 5…"""
    return sum(2 * k + 1 for k in range(raio))


def arco(raio, graus):
    """Anda pela beirada em um milhão de passinhos retos e diz quantas vezes π andou."""
    passos = 1_000_000
    return passos * dist(na_roda(0, raio), na_roda(graus / passos, raio)) / pi


def cubinhos(a, b, c):
    return len(set(product(range(a), range(b), range(c))))


def pintados(*medidas, faces):
    """Conta os cubinhos que encostam no lado de fora em exatamente `faces` lados."""
    return sum(
        sum((x == 0) + (x == m - 1) for x, m in zip(cubo, medidas)) == faces
        for cubo in product(*(range(m) for m in medidas))
    )


def piramide(prisma):
    """Três pirâmides iguais enchem o prisma de mesma base e mesma altura."""
    return busca(lambda v: v + v + v == prisma)


def so_a(total, a, b, dois):
    faz_a, faz_b, _ = turma(total, a, b, dois)
    return len(faz_a - faz_b)


def chance(casos, serve):
    casos = list(casos)
    return Fraction(sum(serve(c) for c in casos), len(casos))


def usa(pecas, *partes):
    """Reparte o que há em `parte` montes e tira um deles, uma vez para cada parte."""
    monte = list(range(pecas))
    for parte in partes:
        assert len(monte) % parte == 0
        monte = [p for k, p in enumerate(monte) if k % parte]
    return len(monte)


def rende(valor, por_cento, vezes):
    """Muda o valor de agora, uma vez de cada vez."""
    for _ in range(vezes):
        valor += Fraction(valor * por_cento, 100)
    return valor


def de_fora(a, b, c):
    """Prolonga cada lado depois do canto, mede o ângulo até o lado seguinte e soma os três."""

    def fora(antes, meio, depois):
        adiante = (2 * meio[0] - antes[0], 2 * meio[1] - antes[1])
        return abertura(meio, adiante, depois)

    return round(fora(a, b, c) + fora(b, c, a) + fora(c, a, b), 3)


def por_fora(*medidas):
    """Conta as faces dos cubinhos que não encostam em outro cubinho."""
    cubos = set(product(*(range(m) for m in medidas)))
    vizinhos = [p for p in product((-1, 0, 1), repeat=3) if sum(map(abs, p)) == 1]
    return sum(tuple(map(sum, zip(cubo, p))) not in cubos for cubo in cubos for p in vizinhos)


def encontro(em_cima):
    """Desenha o triângulo de dois lados iguais, procura onde as linhas do meio se cruzam e mede o ângulo de baixo."""
    topo, esquerda, direita = (0, 0), na_roda(270 - em_cima / 2), na_roda(270 + em_cima / 2)
    baixo, alto = esquerda[1], 0
    for _ in range(60):
        y = (baixo + alto) / 2
        if abertura(esquerda, direita, (0, y)) < abertura(esquerda, (0, y), topo):
            baixo = y
        else:
            alto = y
    return round(abertura((0, y), esquerda, direita), 3)


AREA = (
    'Dois triângulos são semelhantes: têm a mesma forma. Os lados do maior são o dobro dos lados do menor. '
    'O menor tem área {}. Qual é a área do maior?'
)
SEM_A_DUPLA = 'Entre {} pessoas, quantos grupos de 3 dá para formar sem que A e B fiquem no mesmo grupo?'
MAPA = (
    'Um mapa tem escala 1 : {0}. Cada 1 cm do mapa vale {0} cm de verdade. Quantos metros são 3 cm do mapa?'
)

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
    **{AREA.format(a): lambda a=a: dobra_os_lados(a) for a in (18,)},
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
    **{MAPA.format(ponto(e)): lambda e=e: metros_no_mapa(e, 3) for e in (6000,)},
    'A fila repete estrela, círculo, quadrado. Nas 44 primeiras figuras, quantos círculos há?': (
        lambda: ''.join('ECQ' for _ in range(44))[:44].count('C')
    ),
    # Divisão, restos e encontros
    'Dividindo 47 por 6, qual é o resto?': lambda: grupos(47, 6)[1],
    'Qual é o menor número que, somado a 100, dá um múltiplo de 7?': lambda: busca(lambda n: (100 + n) % 7 == 0, 0),
    'O número 73□ divide por 3 e também por 4, sem sobra. Que algarismo vai no □?': (
        lambda: busca(lambda d: (730 + d) % 3 == 0 and (730 + d) % 4 == 0, 0)
    ),
    'Quantos divisores tem o 36? Divisor é todo número que divide 36 sem sobra.': (
        lambda: sum(36 % d == 0 for d in range(1, 37))
    ),
    'Um número deixa resto 2 na divisão por 5. Você faz o triplo dele e soma 1. Qual é o resto agora, também por '
    '5?': lambda: unico((3 * n + 1) % 5 for n in range(2, 200, 5)),
    'Qual é o maior número que divide 36 e 54 sem sobra? Ele se chama máximo divisor comum (MDC).': (
        lambda: maior_pedaco(36, 54)
    ),
    'Há 48 canetas e 36 lápis. Você monta o maior número de kits iguais, sem sobrar nada. Quantos lápis vão em '
    'cada kit?': lambda: len(range(0, 36, maior_pedaco(48, 36))),
    'Qual é o menor número, maior que zero, que se divide por 2, 3, 4, 5 e 6 sem sobra?': (
        lambda: busca(lambda n: all(n % d == 0 for d in (2, 3, 4, 5, 6)), 1)
    ),
    'Um número dividido por 12 deixa resto 5. E dividido por 4, que resto esse número deixa?': (
        lambda: unico(n % 4 for n in range(5, 500, 12))
    ),
    'Duas luzes piscam juntas agora. Uma pisca a cada 8 segundos e a outra a cada 12. Daqui a quantos segundos '
    'elas piscam juntas de novo?': lambda: min(juntas(500, 8, 12)),
    'Duas luzes piscam juntas agora. Uma pisca a cada 8 segundos e a outra a cada 12. Nos próximos 2 minutos, '
    'quantas vezes elas piscam juntas, sem contar agora?': lambda: len(juntas(120, 8, 12)),
    'Três ônibus saem juntos agora. Um sai a cada 4 minutos, outro a cada 6 e outro a cada 10. Daqui a quantos '
    'minutos os três saem juntos de novo?': lambda: min(juntas(500, 4, 6, 10)),
    'Duas engrenagens giram juntas. A pequena tem 24 dentes e a grande, 36. Quantas voltas a pequena dá até as '
    'duas voltarem à posição do começo?': lambda: busca(lambda voltas: voltas * 24 % 36 == 0, 1),
    'Some dois números ímpares seguidos: 5 + 7, 7 + 9, 9 + 11… Qual é o maior número que divide todas essas '
    'somas?': lambda: maior_divisor(i + i + 2 for i in range(5, 99, 2)),
    'O número A deixa resto 3 na divisão por 7. O número B deixa resto 5. Que resto deixa A × B?': (
        lambda: unico(a * b % 7 for a in range(3, 80, 7) for b in range(5, 80, 7))
    ),
    'Um número deixa resto 4 na divisão por 7. Que resto deixa o quadrado dele?': (
        lambda: unico(n * n % 7 for n in range(4, 200, 7))
    ),
    '777 é múltiplo de 3. Qual é o número primo maior que 10 que também divide 777 sem sobra?': (
        lambda: busca(lambda p: 777 % p == 0 and all(p % d for d in range(2, p)), 11)
    ),
    'De 1 a 99, quantos números deixam resto 1 na divisão por 3 e também na divisão por 4?': (
        lambda: sum(n % 3 == 1 and n % 4 == 1 for n in range(1, 100))
    ),
    'As luzes acendem nesta ordem: verde, azul, amarelo, azul. Depois a ordem se repete. Nas 50 primeiras luzes, '
    'quantas são azuis?': lambda: ('verde azul amarelo azul '.split() * 13)[:50].count('azul'),
    'Qual é o último algarismo de 2⁵⁰?': lambda: 2**50 % 10,
    'Qual é o último algarismo de 3²⁰²⁵?': lambda: pow(3, 2025, 10),
    'Dois sinos tocam juntos às 8h. Um toca a cada 24 minutos e o outro, a cada 36. Das 8h às 14h, quantas vezes '
    'eles tocam juntos, contando as 8h?': lambda: len(juntas(360, 24, 36)) + 1,
    'Um piso mede 84 cm por 60 cm. Ele será coberto com quadrados iguais, sem cortar nenhum. Qual é o maior lado '
    'possível, em centímetros?': lambda: maior_pedaco(84, 60),
    'Um número entre 100 e 150 é múltiplo de 8, de 10 e de 12. Qual é ele?': (
        lambda: busca(lambda n: n % 8 == n % 10 == n % 12 == 0, 101)
    ),
    'Pegue um número de dois algarismos, troque a ordem e tire o menor do maior: 72 − 27, 83 − 38, 41 − 14. Qual '
    'é o maior número que divide todos esses resultados?': (
        lambda: maior_divisor(abs(n - int(str(n)[::-1])) for n in range(10, 100))
    ),
    'Um número maior que 3 deixa resto 3 por 5 e também por 8. Qual é o menor número assim?': (
        lambda: busca(lambda n: n % 5 == 3 and n % 8 == 3, 4)
    ),
    'De 1 a 100, quantos números deixam resto 2 na divisão por 7?': lambda: sum(n % 7 == 2 for n in range(1, 101)),
    'Qual é o resto de 1 + 2 + 3 + … + 20 na divisão por 9?': lambda: sum(range(1, 21)) % 9,
    'Um número entre 100 e 130 deixa resto 1 na divisão por 4, por 5 e por 6. Que número é?': (
        lambda: busca(lambda n: n % 4 == n % 5 == n % 6 == 1, 101)
    ),
    'A e B são algarismos. O número AB mais o número BA dá 132. Quanto dá A + B?': (
        lambda: unico(a + b for a, b in product(range(1, 10), repeat=2) if int(f'{a}{b}') + int(f'{b}{a}') == 132)
    ),
    # Garantia, filas e quadrados mágicos
    'São 25 bolinhas em 6 potes. De qualquer jeito, o pote mais cheio tem pelo menos quantas?': (
        lambda: mais_cheia(25, 6)
    ),
    'Numa sala há 40 pessoas. Pelo menos quantas fazem aniversário no mesmo mês, com certeza?': (
        lambda: mais_cheia(40, 12)
    ),
    'Uma gaveta tem 10 meias azuis e 10 pretas, misturadas. No escuro, quantas meias você tira para ter certeza '
    'de um par da mesma cor?': lambda: garante(2, 2),
    'Um saco tem muitas balas de 3 sabores. Sem olhar, quantas você tira para ter certeza de 3 do mesmo sabor?': (
        lambda: garante(3, 3)
    ),
    'Você guarda bolinhas em 6 caixas. Quantas bolinhas, no mínimo, garantem que alguma caixa tenha pelo menos 4?': (
        lambda: garante(6, 4)
    ),
    'Num grupo, com certeza 3 pessoas fazem aniversário no mesmo mês. Quantas pessoas, no mínimo, tem esse grupo?': (
        lambda: garante(12, 3)
    ),
    'Um saco tem 8 fichas azuis, 5 verdes e 2 rosas. Sem olhar, quantas você tira para ter certeza de ter uma de '
    'cada cor?': lambda: max(8 + 5 + 2 - falta for falta in (8, 5, 2)) + 1,
    'Você guarda 13 peças em 6 caixas. De qualquer jeito, a caixa mais cheia tem pelo menos quantas?': (
        lambda: mais_cheia(13, 6)
    ),
    'Num quadrado mágico 3 × 3, você usa os números de 1 a 9, um em cada casa. As linhas têm todas a mesma soma. '
    'Qual é a soma de cada linha?': (
        lambda: unico(sum(p[:3]) for p in permutations(range(1, 10)) if sum(p[:3]) == sum(p[3:6]) == sum(p[6:]))
    ),
    'Neste quadrado mágico, toda linha, coluna e diagonal dá a mesma soma. A linha do meio é 1, 5 e 9. A '
    'primeira começa com 6 e 7. Que número falta nela?': lambda: busca(lambda n: 6 + 7 + n == 1 + 5 + 9),
    'Neste quadrado mágico, toda linha, coluna e diagonal soma 0. A primeira linha começa com 3 e −4. Que número '
    'falta nela?': lambda: busca(lambda n: 3 - 4 + n == 0),
    'Numa fila de 12 pessoas, Dedé é o 5º contando da direita. Quantas pessoas estão à esquerda dele?': (
        lambda: list(range(12))[-5]
    ),
    'Numa fila de 20 pessoas, Dedé é o 5º da esquerda. Debinha está à direita dele, com 6 pessoas entre os dois. '
    'Qual é o lugar dela, contando da esquerda?': lambda: list(range(1, 21))[4 + 6 + 1],
    'Uma cerca reta tem 30 m, com um poste a cada 5 m e um poste em cada ponta. Quantos postes são?': (
        lambda: len(range(0, 31, 5))
    ),
    'Numa fila de 16 pessoas, Debinha está no lugar 3 contando da esquerda. Dedé está no lugar 4 contando da '
    'direita. Quantas pessoas há entre os dois?': lambda: entre(16, 3, 4),
    'Numa fila de 20 pessoas, Debinha é a 12ª contando da esquerda. Dedé é o 14º contando da direita. Quantas '
    'pessoas há entre os dois?': lambda: len(range(20 - 14 + 2, 12)),
    'Debinha é a 5ª da fila contando da esquerda e a 9ª contando da direita. Dedé é o último, na ponta direita. '
    'Quantas pessoas há entre os dois?': lambda: entre(busca(lambda n: n - 9 + 1 == 5), 5, 1),
    # Equações, sistemas e problemas
    '5x − 8 = 2x + 7. Quanto vale x?': lambda: busca(lambda x: 5 * x - 8 == 2 * x + 7),
    'x² = 49, e x é positivo. Quanto vale x?': lambda: lado(49),
    '2x² = 72, e x é positivo. Quanto vale x?': lambda: busca(lambda x: 2 * x * x == 72, 0),
    'Três números pares seguidos somam 48. Qual é o maior deles?': (
        lambda: busca(lambda n: n % 2 == 0 and (n - 4) + (n - 2) + n == 48)
    ),
    'Dois números somam 10. O maior tem 2 a mais que o menor. Qual é o maior?': (
        lambda: busca(lambda n: n + (n - 2) == 10)
    ),
    'x + y = 5 e x − y = 9. Quanto vale y?': lambda: par(lambda x, y: x + y == 5 and x - y == 9)[1],
    'Um número tem dois algarismos, que somam 12. O das dezenas é o dobro do das unidades. Que número é?': (
        lambda: busca(lambda n: n // 10 + n % 10 == 12 and n // 10 == 2 * (n % 10), 10)
    ),
    'Um pai e um filho têm 50 anos juntos. Daqui a 5 anos, o pai terá o triplo da idade do filho. Quantos anos o '
    'filho tem hoje?': lambda: busca(lambda filho: 50 - filho + 5 == 3 * (filho + 5), 0),
    'Qual número positivo, vezes ele mesmo, dá 144?': lambda: lado(144),
    'Que número negativo, vezes ele mesmo, dá 49?': lambda: outro_quadrado(49, 7),
    '3x² = 75. Quanto vale o x positivo?': lambda: busca(lambda x: 3 * x * x == 75, 0),
    'Um tapete quadrado tem 2,25 m² de área. Quantos metros mede o lado?': (
        lambda: busca(lambda dm: dm * dm == 225, 0) / Fraction(10)
    ),
    'f(x) = 3x − 5. Para qual x a função dá 10?': lambda: busca(lambda x: 3 * x - 5 == 10),
    'Duas máquinas recebem o mesmo número x. A f faz 2x + 6. A g faz x + 10. Para qual x as duas dão o mesmo '
    'resultado?': lambda: busca(lambda x: 2 * x + 6 == x + 10),
    'Duas máquinas recebem o mesmo número x. A f faz 3x − 2. A g faz x + 8. Para qual x as duas dão o mesmo '
    'resultado?': lambda: busca(lambda x: 3 * x - 2 == x + 8),
    'x² = 5x, e x não é 0. Quanto vale x?': lambda: busca(lambda x: x and x * x == 5 * x),
    '2x² − 32 = 0. Quanto vale o x positivo?': lambda: busca(lambda x: 2 * x * x - 32 == 0, 0),
    'x + y = 16 e x − y = 4. Quanto vale x?': lambda: par(lambda x, y: x + y == 16 and x - y == 4)[0],
    'No estacionamento há 14 veículos, entre carros e motos. Ao todo são 44 rodas. Quantos são os carros?': (
        lambda: busca(lambda carros: 4 * carros + 2 * (14 - carros) == 44, 0)
    ),
    '2x + y = 17 e x + y = 11. Quanto vale y?': lambda: par(lambda x, y: 2 * x + y == 17 and x + y == 11)[1],
    'Dois ingressos inteiros e uma meia-entrada custam R$ 25. Um inteiro e uma meia-entrada custam R$ 15. Quanto '
    'custa o inteiro?': lambda: par(lambda x, y: 2 * x + y == 25 and x + y == 15)[0],
    'Cada caneta custa R$ 2 e cada lápis, R$ 3. Helena comprou 8 peças e gastou R$ 19. Quantos lápis ela comprou?': (
        lambda: par(lambda x, y: 2 * x + 3 * y == 19 and x + y == 8)[1]
    ),
    'Um barco anda 18 km/h a favor da correnteza e 12 km/h contra ela. Qual é a velocidade da correnteza, em '
    'km/h?': lambda: par(lambda b, c: b + c == 18 and b - c == 12)[1],
    'Três números seguidos somam 51. Qual é o número do meio?': lambda: busca(lambda n: (n - 1) + n + (n + 1) == 51),
    'Na função y = 3x − 2, para qual x o y vale 13?': lambda: busca(lambda x: 3 * x - 2 == 13),
    'Uma bola é chutada para cima. Depois de t segundos, a altura é 30t − 5t², em metros. Depois de quantos '
    'segundos ela volta ao chão?': lambda: busca(lambda t: 30 * t - 5 * t * t == 0, 1),
    'As retas y = x + 2 e y = 8 − x se cruzam em um ponto. Qual é o x dele?': lambda: busca(lambda x: x + 2 == 8 - x),
    'x² + 5x = 0. Uma solução é x = 0. Qual é a outra?': lambda: min(zeros(lambda x: x * x + 5 * x)),
    'x² − 10x + 21 = 0 tem duas soluções. Qual é a maior?': lambda: max(zeros(lambda x: x * x - 10 * x + 21)),
    'Dois números somam 10. Multiplicados, dão 21. Quanto dá a soma dos quadrados deles?': (
        lambda: unico(x * x + y * y for x, y in product(range(11), repeat=2) if x + y == 10 and x * y == 21)
    ),
    'A soma de dois números é 40. Um deles aumenta 7 e o outro diminui 12. Qual é a nova soma?': (
        lambda: unico(a + 7 + (40 - a) - 12 for a in range(41))
    ),
    '5x + 5y = 35. Quanto vale x + y?': (
        lambda: unico(x + y for x, y in product(range(-20, 21), repeat=2) if 5 * x + 5 * y == 35)
    ),
    # Contas com letras, máquinas e sequências
    'Quanto vale x² − 5x quando x = −3?': lambda: -3 * (-3 - 5),
    'Quanto vale a² − b² quando a = 3 e b = −2?': lambda: (3 - -2) * (3 + -2),
    'Uma bola é jogada para cima. Depois de t segundos, a altura é 20t − 5t², em metros. Qual é a altura aos 3 '
    'segundos?': lambda: 5 * 3 * (4 - 3),
    'Quanto vale x³ + 6x + 4 quando x = 2?': lambda: (2 * 2 + 6) * 2 + 4,
    'Quanto vale a² + 2ab + b² quando a = 3 e b = −1?': lambda: (3 - 1) ** 2,
    'Quanto vale x² − 4x quando x = −3?': lambda: -3 * (-3 - 4),
    'Um aplicativo de transporte cobra R$ 6 fixos e mais R$ 2,50 por quilômetro. Quantos reais custa uma viagem '
    'de 8 km?': lambda: 6 + sum(Fraction(5, 2) for _ in range(8)),
    'Uma reta passa por (0, 1) e por (2, 7). Quando o x aumenta 1, quanto o y aumenta?': (
        lambda: busca(lambda a: 0 * a + 1 == 1 and 2 * a + 1 == 7)
    ),
    'Uma máquina dobra o número e depois soma 4. Entrou o 6. Que número sai?': lambda: 6 + 6 + 4,
    'Uma máquina multiplica o número por 3 e depois tira 5. Entrou o −2. Que número sai?': lambda: -2 - 2 - 2 - 5,
    'Uma máquina dobra o número e depois soma 7. Saiu 1. Que número entrou?': lambda: busca(lambda n: n + n + 7 == 1),
    'f(x) = 2x + 6. Quanto vale f(−4)?': lambda: -4 - 4 + 6,
    'Uma máquina dobra o número e depois soma 4. Saiu 16. Que número entrou?': lambda: busca(lambda n: n + n + 4 == 16),
    'Uma máquina triplica o número e depois tira 4. Saiu 11. Que número entrou?': (
        lambda: busca(lambda n: n + n + n - 4 == 11)
    ),
    'Uma máquina divide o número por 2 e depois soma 5. Saiu 3. Que número entrou?': (
        lambda: busca(lambda n: Fraction(n, 2) + 5 == 3)
    ),
    'A sequência 5, 8, 11, 14… aumenta sempre de 3 em 3. Em que lugar está o 62?': (
        lambda: list(range(5, 200, 3)).index(62) + 1
    ),
    'Quanto dá 1 + 3 + 5 + … + 39, a soma dos 20 primeiros números ímpares?': lambda: sum(range(1, 40, 2)),
    'Uma sequência começa em 5 e aumenta de 4 em 4. Qual é o 10º número?': lambda: list(range(5, 200, 4))[9],
    'Numa sequência, o número da posição n é 3 × n + 2. Qual é o 20º número?': (
        lambda: [3 * n + 2 for n in range(1, 21)][-1]
    ),
    '1, 1, 2, 3, 5, 8, □. Cada número nasce dos dois que vêm antes. Que número vai no □?': lambda: 8 + 5,
    '1 quadrado usa 4 palitos. 2 quadrados lado a lado usam 7, e 3 usam 10. Quantos palitos usam 10 quadrados?': (
        lambda: palitos(10)
    ),
    '3 × (x + 4) = 3x + □. Que número vai no □?': lambda: completa_letras(lambda x, n: 3 * (x + 4) == 3 * x + n),
    'x × (x + 6) = x² + □x. Que número vai no □?': lambda: completa_letras(lambda x, n: x * (x + 6) == x * x + n * x),
    '(x + 3) × (x + 5) = x² + □x + 15. Que número vai no □?': (
        lambda: completa_letras(lambda x, n: (x + 3) * (x + 5) == x * x + n * x + 15)
    ),
    '(x + 6)² − 36 = x² + □x. Que número vai no □?': (
        lambda: completa_letras(lambda x, n: (x + 6) ** 2 - 36 == x * x + n * x)
    ),
    'x² − 49 = (x + 7)(x − □). Que número vai no □?': (
        lambda: completa_letras(lambda x, n: x * x - 49 == (x + 7) * (x - n))
    ),
    'x² + 9x + 20 = (x + a)(x + b), com a menor que b. Quanto vale b?': lambda: fatora(9, 20)[1],
    '(x + 2) × (x + 7) = x² + 9x + □. Que número vai no □?': (
        lambda: completa_letras(lambda x, n: (x + 2) * (x + 7) == x * x + 9 * x + n)
    ),
    '(x − 2) × (x + 6) = x² + □x − 12. Que número vai no □?': (
        lambda: completa_letras(lambda x, n: (x - 2) * (x + 6) == x * x + n * x - 12)
    ),
    '(x + 4)² = x² + □x + 16. Que número vai no □?': (
        lambda: completa_letras(lambda x, n: (x + 4) ** 2 == x * x + n * x + 16)
    ),
    '(x + 5)² = x² + □x + 25. Que número vai no □?': (
        lambda: completa_letras(lambda x, n: (x + 5) ** 2 == x * x + n * x + 25)
    ),
    'Quanto é 7 × 98? Pense em 7 × (100 − 2).': lambda: sum(98 for _ in range(7)),
    'Quanto é 45² − 35²? Dá para fazer sem calcular os quadrados.': lambda: 45 * 45 - 35 * 35,
    'Quanto é 2.025² − 2.024²? Dá para fazer sem calcular os quadrados.': lambda: 2025 * 2025 - 2024 * 2024,
    'Quanto é 51²? Faça de cabeça, com 50 + 1.': lambda: 51 * 51,
    'Quanto é 98 × 102? Faça de cabeça, com 100 − 2 e 100 + 2.': lambda: 98 * 102,
    'Quanto é 99²? Faça de cabeça, com 100 − 1.': lambda: 99 * 99,
    # Potências, raízes, dízimas e números com sinal
    'Quanto é 2 elevado a 6? São 6 fatores iguais a 2, multiplicados.': lambda: len(set(product((0, 1), repeat=6))),
    '2⁵ × 2³ = 2 elevado a quanto?': lambda: busca(lambda n: 2**n == 2**5 * 2**3, 0),
    'Quanto é 5⁰ + 5¹?': lambda: Fraction(5, 5) + 5,
    'Quanto é 2⁻³? Responda com uma fração.': lambda: Fraction(1) / 2 / 2 / 2,
    'Elevar um número a 1/2 é o mesmo que achar a raiz quadrada dele. Quanto é 25 elevado a 1/2?': lambda: lado(25),
    '4.500.000 = 4,5 × 10 elevado a quanto? Esse jeito curto de escrever se chama notação científica.': (
        lambda: busca(lambda n: 45 * 10**n == 45_000_000, 0)
    ),
    'Quanto é 3,2 × 10⁴, escrito por inteiro?': lambda: 32 * 10 * 10 * 10,
    '0,001 = 10 elevado a quanto?': lambda: busca(lambda n: DEZ**n == Fraction(1, 1000), -20),
    '0,00045 = 4,5 × 10 elevado a quanto?': (
        lambda: busca(lambda n: Fraction(9, 2) * DEZ**n == Fraction(45, 100_000), -20)
    ),
    'A luz anda cerca de 300.000 km em um segundo. Isso é 3 × 10 elevado a que número?': (
        lambda: busca(lambda n: 3 * 10**n == 300_000, 0)
    ),
    '0,0000001 é 10 elevado a que número?': lambda: busca(lambda n: DEZ**n == Fraction(1, 10_000_000), -20),
    'Que fração é igual a 0,444…, com o 4 sem fim?': lambda: dizima('4'),
    'Que fração é igual a 0,272727…, com o 27 sem fim?': lambda: dizima('27'),
    'Escreva 0,777… como uma fração. O 7 se repete sem fim.': lambda: dizima('7'),
    'x = 0,333…, com o 3 sem fim. Quanto é 10x − x?': lambda: 10 * dizima('3') - dizima('3'),
    '5 ÷ 11 = 0,454545… Qual é o algarismo da 20ª casa depois da vírgula?': lambda: 5 * 10**20 // 11 % 10,
    'A distância da Terra ao Sol é de cerca de 1,5 × 10⁸ km. São quantos milhões de quilômetros?': (
        lambda: 15 * 10**7 // 10**6
    ),
    '(2 × 10³) × (4 × 10⁵) = 8 × 10 elevado a quanto?': lambda: busca(lambda n: 2000 * 400_000 == 8 * 10**n, 0),
    'Um fio de cabelo tem 8 × 10⁻⁵ m de largura. Uma bactéria tem 2 × 10⁻⁶ m. O fio é quantas vezes mais largo?': (
        lambda: Fraction(8, 10**5) / Fraction(2, 10**6)
    ),
    '√30 é o número que, vezes ele mesmo, dá 30. Ele fica entre dois inteiros seguidos. Qual é o menor dos dois?': (
        lambda: max(n for n in range(30) if n * n <= 30)
    ),
    '(6 × 10⁸) ÷ (3 × 10⁵) = 2 × 10ⁿ. Quanto vale n?': lambda: busca(lambda n: 2 * 10**n * 3 * 10**5 == 6 * 10**8, 0),
    'Quanto é 8 elevado a 2/3? O 3 de baixo pede a raiz cúbica, e o 2 de cima pede o quadrado.': (
        lambda: busca(lambda n: n**3 == 8**2, 0)
    ),
    '−7 + □ = 4. Que número vai no □?': lambda: busca(lambda n: -7 + n == 4),
    '5 + □ = −3. Que número vai no □?': lambda: busca(lambda n: 5 + n == -3),
    '−2,5 + □ = 1. Que número vai no □?': lambda: next(x for _, x in valores(lambda x: x) if x - Fraction(5, 2) == 1),
    'Quanto é −9 − (−4)?': lambda: busca(lambda n: n + -4 == -9),
    '1/2 + □ = 5/6. Que fração vai no □?': (
        lambda: next(Fraction(n, 6) for n in range(7) if Fraction(1, 2) + Fraction(n, 6) == Fraction(5, 6))
    ),
    '−4 + 7 + □ = 0. Que número vai no □?': lambda: busca(lambda n: -4 + 7 + n == 0),
    'De manhã fazia −3 °C. A temperatura subiu 11 graus e depois caiu 5. Que temperatura ficou?': lambda: -3 + 11 - 5,
    # Ângulos e polígonos
    'Um triângulo tem ângulos de 40° e 65°. Quantos graus tem o terceiro?': (
        lambda: busca(lambda a: 40 + 65 + a == 180, 0)
    ),
    'Um triângulo retângulo tem um ângulo de 28°. Quantos graus tem o outro ângulo agudo, menor que 90°?': (
        lambda: busca(lambda a: 28 + 90 + a == 180, 0)
    ),
    'Os ângulos de um triângulo medem x, 2x e 3x. Quantos graus tem o maior?': (
        lambda: 3 * busca(lambda x: x + 2 * x + 3 * x == 180, 0)
    ),
    'Uma avenida corta duas ruas paralelas. Com a primeira rua ela faz um ângulo de 70°. Quantos graus tem o '
    'ângulo na mesma posição da outra rua?': lambda: esquina(70)[0],
    'Uma avenida corta duas ruas paralelas. Com a primeira rua ela faz um ângulo de 70°. Na outra rua, quantos '
    'graus tem o ângulo vizinho ao da mesma posição?': lambda: esquina(70)[1],
    'Duas ruas são paralelas, e uma avenida cruza as duas. Entre as ruas, um ângulo mede 65°. Quanto mede o '
    'outro, do mesmo lado da avenida?': lambda: esquina(65)[2],
    'Um polígono regular, com lados e ângulos iguais, tem 8 lados. Quanto somam os ângulos de dentro dele?': (
        lambda: 8 * canto(8)
    ),
    'Um hexágono regular tem 6 lados iguais e 6 ângulos iguais. Quanto mede cada ângulo de dentro?': lambda: canto(6),
    'Num polígono, os ângulos de dentro somam 1.260°. Quantos lados ele tem?': (
        lambda: busca(lambda n: round(n * canto(n), 6) == 1260, 3)
    ),
    'Num polígono regular, cada ângulo de dentro mede 150°. Quantos lados ele tem?': (
        lambda: busca(lambda n: canto(n) == 150, 3)
    ),
    'Quantos graus somam os ângulos de dentro de um hexágono, a figura de 6 lados?': lambda: 6 * canto(6),
    'Um pentágono regular tem 5 lados e 5 ângulos iguais. Quantos graus tem cada ângulo de dentro?': lambda: canto(5),
    'Um robô anda 1 m, gira 40° e repete até fechar a figura. Quantos lados ela tem?': (
        lambda: busca(lambda n: n * 40 % 360 == 0, 1)
    ),
    'Num círculo, o ângulo do centro mede 80°. O ponto P fica na borda e olha para o mesmo arco. Quanto mede o '
    'ângulo em P?': lambda: visto_da_borda(80),
    'Um triângulo isósceles tem dois lados iguais. O ângulo entre eles mede 40°. Quanto mede cada um dos outros '
    'dois?': lambda: busca(lambda a: 40 + a + a == 180, 0),
    'A linha azul passa pelo centro do círculo e vai de borda a borda. O ponto P fica na borda. Quanto mede o '
    'ângulo em P?': lambda: visto_da_borda(180),
    # Pitágoras, semelhança, círculos e plano
    'Um triângulo retângulo tem catetos de 18 cm e 24 cm. Quantos centímetros mede a hipotenusa?': (
        lambda: dist((18, 0), (0, 24))
    ),
    'Um triângulo retângulo tem catetos de 20 cm e 21 cm. Quantos centímetros mede a hipotenusa?': (
        lambda: dist((20, 0), (0, 21))
    ),
    'Uma escada de 17 m está apoiada em um muro. O pé dela fica a 8 m do muro. A que altura ela encosta, em '
    'metros?': lambda: busca(lambda h: dist((8, 0), (0, h)) == 17, 0),
    'A diagonal de um quadrado mede √50 cm. Quantos centímetros mede o lado?': (
        lambda: busca(lambda n: n * n + n * n == 50, 0)
    ),
    'O corte é paralelo à base do triângulo. De um lado, os pedaços medem 4 e 2. Do outro, o de cima mede 6. '
    'Quanto mede o de baixo?': lambda: busca(lambda n: Fraction(6, 6 + n) == Fraction(4, 4 + 2), 0),
    'Na mesma hora, um muro de 3 m faz sombra de 4 m, e um prédio faz sombra de 20 m. Qual é a altura do prédio, '
    'em metros?': lambda: busca(lambda h: Fraction(h, 20) == Fraction(3, 4), 0),
    'Dois triângulos são semelhantes: têm a mesma forma. Um tem catetos 3 e 4. No outro, o cateto menor mede 9. '
    'Quanto mede o maior?': lambda: busca(lambda n: Fraction(9, n) == Fraction(3, 4), 1),
    'Dois triângulos são semelhantes, e os lados estão na razão 2 : 5. O menor tem área 12. Qual é a área do '
    'maior?': lambda: amplia(12, Fraction(5, 2)),
    'Um círculo tem raio 6. A área dele é quantas vezes π?': lambda: circulo(6),
    'Um círculo tem raio de 5 cm. O contorno dele mede quantas vezes π, em cm?': lambda: arco(5, 360),
    'Um disco de raio 10 cm tem um furo no meio, de raio 6 cm. A área que sobra é quantas vezes π?': (
        lambda: circulo(10) - circulo(6)
    ),
    'O raio de um círculo triplica. A área fica quantas vezes maior?': lambda: circulo(3) / circulo(1),
    'Um setor é uma fatia do círculo. Este tem raio 12 e ângulo de 90°. A área dele é quantas vezes π?': (
        lambda: circulo(12) * Fraction(90, 360)
    ),
    'Uma fatia de pizza tem raio 6 e ângulo de 60°. A área dela é quantas vezes π?': (
        lambda: circulo(6) * Fraction(60, 360)
    ),
    'Num círculo de raio 9, o arco é a beirada de uma fatia de 120°. Quantas vezes π mede esse arco?': (
        lambda: arco(9, 120)
    ),
    'Num círculo de raio 10, uma fatia tem área 20π. Quantos graus tem o ângulo dela?': (
        lambda: busca(lambda g: circulo(10) * Fraction(g, 360) == 20, 0)
    ),
    'Um círculo encosta nos quatro lados de um quadrado de lado 10. A área do círculo é quantas vezes π?': (
        lambda: circulo(5)
    ),
    'Uma praça tem a forma de um anel. O raio de fora mede 5 m, e o de dentro, 3 m. A área do anel é quantas '
    'vezes π?': lambda: circulo(5) - circulo(3),
    'O ponto (6, 4) anda 3 casas para a direita. Qual é o novo x, o primeiro número?': lambda: list(range(6, 99))[3],
    'O ponto (2, 5) anda 5 casas para a esquerda. Qual é o novo x, o primeiro número?': (
        lambda: list(range(2, -99, -1))[5]
    ),
    'O ponto (3, 6) desce 8 casas. Qual é o novo y, o segundo número?': lambda: list(range(6, -99, -1))[8],
    'O ponto (4, 3) é refletido no eixo y, a linha em pé, como num espelho. Qual é o x do reflexo?': (
        lambda: busca(lambda x: abs(x) == 4 and x != 4)
    ),
    'Qual é a distância em linha reta de (0, 0) até (5, 12)?': lambda: dist((0, 0), (5, 12)),
    'Qual é a distância em linha reta de (−3, 2) até (5, 8)?': lambda: dist((-3, 2), (5, 8)),
    'Um ponto fica no eixo x, à direita do zero. Ele está a 5 de distância de (0, 4). Qual é o x dele?': (
        lambda: busca(lambda x: dist((x, 0), (0, 4)) == 5, 0)
    ),
    'Um triângulo tem cantos em (1, 1), (4, 1) e (4, 5). Qual é o perímetro, a volta inteira dele?': (
        lambda: dist((1, 1), (4, 1)) + dist((4, 1), (4, 5)) + dist((4, 5), (1, 1))
    ),
    'Numa planta, 1 cm vale 50 cm de verdade. Uma parede tem 6 cm na planta. Quantos metros ela tem de verdade?': (
        lambda: metros_no_mapa(50, 6)
    ),
    'Numa maquete, cada 1 cm vale 250 cm de verdade (escala 1:250). Um prédio tem 10 m. Quantos centímetros ele '
    'tem na maquete?': lambda: busca(lambda cm: cm * 250 == 10 * 100, 0),
    'Uma foto de 4 cm por 6 cm é ampliada. O lado de 4 cm vira 10 cm. Quanto mede agora o lado de 6 cm?': (
        lambda: busca(lambda n: Fraction(n, 6) == Fraction(10, 4), 0)
    ),
    'O lado de um quadrado mede 3 cm e dobra. A área fica quantas vezes maior?': lambda: amplia(9, 2) / 9,
    'Uma figura tem área 5. Todos os lados dela triplicam. Qual é a nova área?': lambda: amplia(5, 3),
    'Dois quadrados têm áreas 9 e 36. O lado do maior é quantas vezes o lado do menor?': (
        lambda: lado(36) / Fraction(lado(9))
    ),
    'Uma figura tem área 8. Todos os lados ficam 1,5 vez maiores, ou seja, são multiplicados por 1,5. Qual é a '
    'nova área?': lambda: amplia(8, Fraction(3, 2)),
    'Um mapa tem escala 1 : 50.000. Duas cidades ficam a 12 km uma da outra. Quantos centímetros há entre elas '
    'no mapa?': lambda: busca(lambda cm: cm * 50_000 == 12 * 100_000, 0),
    'Numa planta de escala 1 : 200, uma sala tem 6 cm² de área. Quantos metros quadrados ela tem de verdade?': (
        lambda: 6 * metros_no_mapa(200, 1) ** 2
    ),
    'Um retângulo mede 8 por 6. Qual é a distância de um canto até a diagonal que não passa por ele?': (
        lambda: min(dist((8 * Fraction(k, 1000), 6 - 6 * Fraction(k, 1000)), (0, 0)) for k in range(1001))
    ),
    # Áreas e volumes
    'Um paralelogramo tem base de 8 cm e altura de 5 cm. Qual é a área, em cm²?': (
        lambda: area((0, 0), (8, 0), (11, 5), (3, 5))
    ),
    'Um triângulo tem base de 10 cm e altura de 6 cm. Qual é a área, em cm²?': lambda: area((0, 0), (10, 0), (3, 6)),
    'Um trapézio tem lados paralelos de 10 cm e 6 cm e altura de 4 cm. Qual é a área, em cm²?': (
        lambda: area((0, 0), (10, 0), (7, 4), (1, 4))
    ),
    'Um losango tem diagonais de 8 cm e 6 cm. Qual é a área, em cm²?': lambda: area((4, 0), (8, 3), (4, 6), (0, 3)),
    'Um jardim mede 9 m por 6 m. Por dentro, um caminho de 1 m de largura acompanha toda a borda. Qual é a área '
    'do caminho, em m²?': lambda: sum(x in (0, 8) or y in (0, 5) for x, y in product(range(9), range(6))),
    'Um triângulo tem cantos em (0, 0), (6, 0) e (9, 4). Qual é a área dele?': lambda: area((0, 0), (6, 0), (9, 4)),
    'Um retângulo tem área 36, e os lados são números inteiros. Qual é o menor perímetro, a volta inteira, que '
    'ele pode ter?': lambda: min(2 * (a + b) for a, b in product(range(1, 37), repeat=2) if a * b == 36),
    'Um bloco mede 6 de comprimento, 4 de largura e 2 de altura. Quantos cubinhos de lado 1 cabem nele?': (
        lambda: cubinhos(6, 4, 2)
    ),
    'Um cubo tem volume de 125 cm³. Quantos centímetros mede cada aresta, a borda do cubo?': (
        lambda: busca(lambda n: cubinhos(n, n, n) == 125, 1)
    ),
    'Um prisma reto tem base de 6 cm² e altura de 10 cm. Qual é o volume, em cm³?': lambda: sum(6 for _ in range(10)),
    'Um cilindro tem base de 20 cm² e altura de 7 cm. Qual é o volume, em cm³?': lambda: sum(20 for _ in range(7)),
    'Uma barraca é um prisma. A frente é um triângulo com 2 m de base e 1,5 m de altura. Ela tem 3 m de '
    'comprimento. Quantos m³ cabem nela?': lambda: 3 * area((0, 0), (2, 0), (1, Fraction(3, 2))),
    'Uma lata é um cilindro. O fundo tem 50 cm² e a altura é 12 cm. Quantos litros cabem nela?': (
        lambda: Fraction(sum(50 for _ in range(12)), 1000)
    ),
    'Uma caixa-d’água mede 2 m por 1 m por 1 m. Quantos litros cabem nela?': lambda: cubinhos(20, 10, 10),
    'Um prisma tem 60 cm³. Uma pirâmide tem a mesma base e a mesma altura dele. Qual é o volume da pirâmide, em '
    'cm³?': lambda: piramide(60),
    'Uma caixa mede 50 cm × 40 cm × 30 cm por dentro. Quantos litros cabem nela? Um cubo de 10 cm de lado guarda '
    '1 litro.': lambda: cubinhos(5, 4, 3),
    'Um cubo de 1 metro de lado guarda quantos litros? Um cubo de 10 cm de lado guarda 1 litro.': (
        lambda: cubinhos(10, 10, 10)
    ),
    'Um cubo tem 5 cm de lado por dentro. Quantos mililitros (mL) cabem nele? Um cubinho de 1 cm guarda 1 mL.': (
        lambda: cubinhos(5, 5, 5)
    ),
    'Um tanque mede 2 m × 1 m no fundo. A água está a 1,5 m de altura. Quantos litros de água há nele? 1 m³ tem '
    '1.000 litros.': lambda: cubinhos(20, 10, 15),
    'O fundo de um aquário mede 60 cm × 30 cm. A água está a 25 cm de altura. Quantos litros de água há nele?': (
        lambda: Fraction(sum(60 * 30 for _ in range(25)), 1000)
    ),
    'Um bloco tem 3 cubinhos de comprimento, 2 de largura e 2 de altura. Olhando bem de cima, quantos cubinhos '
    'aparecem?': lambda: cubinhos(3, 2, 1),
    'Uma caixa tem todas as medidas dobradas. O volume fica quantas vezes maior?': lambda: cubinhos(2, 2, 2),
    'Um bloco de 5 × 4 × 3 cubinhos é pintado por fora e desmontado. Quantos cubinhos não têm nenhuma tinta?': (
        lambda: pintados(5, 4, 3, faces=0)
    ),
    'Um cubo de 3 × 3 × 3 cubinhos é pintado por fora e depois desmontado. Quantos cubinhos têm só uma face '
    'pintada?': lambda: pintados(3, 3, 3, faces=1),
    'Um cubo de 3 × 3 × 3 cubinhos é pintado por fora e depois desmontado. Quantos cubinhos têm exatamente duas '
    'faces pintadas?': lambda: pintados(3, 3, 3, faces=2),
    'Um cubo de 3 × 3 × 3 cubinhos é pintado por fora e depois desmontado. Quantos cubinhos têm três faces '
    'pintadas?': lambda: pintados(3, 3, 3, faces=3),
    'Agora o cubo tem 4 × 4 × 4 cubinhos. Ele é pintado por fora e desmontado. Quantos cubinhos ficam sem '
    'nenhuma tinta?': lambda: pintados(4, 4, 4, faces=0),
    # Contar sem repetir nem esquecer
    'Quantas duplas diferentes dá para formar com 8 pessoas?': lambda: duplas(8),
    'Quantas duplas diferentes dá para formar com 4 pessoas?': lambda: duplas(4),
    'Quantas diagonais tem um octógono, a figura de 8 lados?': (
        lambda: sum((b - a) % 8 not in (1, 7) for a, b in combinations(range(8), 2))
    ),
    'Num torneio, cada time joga uma vez com cada um dos outros. Foram 15 jogos. Quantos times há?': (
        lambda: busca(lambda n: duplas(n) == 15, 2)
    ),
    'Quantos trios diferentes dá para formar com 5 pessoas?': lambda: len(set(combinations(range(5), 3))),
    'Você vai guardar 2 bolas iguais em três caixas: A, B e C. Uma caixa pode ficar vazia. De quantas maneiras '
    'dá para guardar?': lambda: sum(a + b + c == 2 for a, b, c in product(range(3), repeat=3)),
    'Você vai guardar 3 bolas iguais em três caixas: A, B e C. Uma caixa pode ficar vazia. De quantas maneiras '
    'dá para guardar?': lambda: sum(a + b + c == 3 for a, b, c in product(range(4), repeat=3)),
    'Você reparte 5 balas iguais entre 3 crianças. Cada uma ganha pelo menos 1. De quantos jeitos dá para '
    'repartir?': lambda: sum(a + b + c == 5 for a, b, c in product(range(1, 6), repeat=3)),
    'Uma equipe terá 3 pessoas, escolhidas entre 7. Júlio é uma das 7 e tem que entrar. Quantas equipes dá para '
    'formar?': lambda: sum('J' in g for g in combinations('JABCDEF', 3)),
    'Uma senha tem 3 algarismos, de 0 a 9, todos diferentes. Quantas senhas existem?': (
        lambda: len(set(permutations(range(10), 3)))
    ),
    'Quantos números de dois algarismos são ímpares e têm os algarismos diferentes?': (
        lambda: sum(n % 2 == 1 and n // 10 != n % 10 for n in range(10, 100))
    ),
    'Quantos números de 4 algarismos você forma com 1, 2, 3 e 4, usando cada um uma vez?': (
        lambda: len(set(permutations('1234')))
    ),
    'Um código tem 1 vogal e depois 2 algarismos diferentes, de 0 a 9. Quantos códigos existem?': (
        lambda: len(set(product('AEIOU', permutations(range(10), 2))))
    ),
    'Há 6 símbolos e 4 molduras. Um símbolo não combina com uma das molduras. Todos os outros pares valem. '
    'Quantos pares dá para fazer?': lambda: sum((s, m) != (0, 0) for s, m in product(range(6), range(4))),
    'Com os algarismos 0, 1, 2, 3, 4 e 5, sem repetir, quantos números ímpares de 3 algarismos dá para formar?': (
        lambda: sum(n % 2 for n in numeros(range(6)))
    ),
    'Quantas senhas de 3 algarismos, de 000 a 999, têm pelo menos um 7?': (
        lambda: sum('7' in f'{n:03}' for n in range(1000))
    ),
    'Quatro pessoas ficam em fila. Debinha não pode ficar em nenhuma ponta. De quantos jeitos dá para fazer a '
    'fila?': lambda: sum('D' not in (f[0], f[-1]) for f in permutations('ABCD')),
    'Da escola ao parque há 3 caminhos. Do parque ao museu há 4. De quantos jeitos dá para ir da escola ao museu '
    'passando pelo parque?': lambda: len(set(product(range(3), range(4)))),
    'Zappy tem 4 bonés, 3 óculos e 2 mochilas. De quantos jeitos ele se arruma, usando um de cada?': (
        lambda: cubinhos(4, 3, 2)
    ),
    'Uma senha tem 3 algarismos, de 0 a 9, e pode repetir. Quantas senhas existem?': (
        lambda: len(set(product(range(10), repeat=3)))
    ),
    'Um caminho tem 4 passos para a direita e 2 para cima, em qualquer ordem. Quantos caminhos diferentes há?': (
        lambda: len(list(caminhos(4, 2)))
    ),
    'Um robô sai de (0, 0) e vai até (3, 3), andando só para a direita ou para cima. Ele tem que passar por (1, '
    '1). Quantos caminhos há?': lambda: sum((1, 1) in c for c in caminhos(3, 3)),
    'Há 8 pontos em volta de um círculo. Quantos triângulos diferentes têm os três cantos nesses pontos?': (
        lambda: len(set(combinations(range(8), 3)))
    ),
    'Numa turma de 30, 16 tocam violão e 12 cantam. Desses, 5 fazem as duas coisas. Quantos só tocam violão?': (
        lambda: so_a(30, 16, 12, 5)
    ),
    'Numa turma de 30, 16 tocam violão e 12 cantam. Desses, 5 fazem as duas coisas. Quantos fazem pelo menos uma '
    'das duas?': lambda: 30 - nenhum(30, 16, 12, 5),
    'Numa turma de 30, 16 tocam violão e 12 cantam. Desses, 5 fazem as duas coisas. Quantos não fazem nenhuma '
    'das duas?': lambda: nenhum(30, 16, 12, 5),
    '13 pessoas usam o aplicativo A, 10 usam o B e 3 usam os dois. Quantas usam pelo menos um?': (
        lambda: len({*range(13), *range(10, 20)})
    ),
    # Chances, dados e médias
    'Numa caixa há 6 peças A e 4 peças B, todas iguais no toque. Você tira uma sem olhar. Qual é a chance de ser '
    'A? Responda com uma fração.': lambda: chance('AAAAAABBBB', lambda x: x == 'A'),
    'A chance de chover amanhã é de 35%. Qual é a chance de não chover, em porcentagem?': lambda: len(range(35, 100)),
    'Você joga duas moedas. Qual é a chance de saírem duas caras? Responda com uma fração.': (
        lambda: chance(product('CK', repeat=2), lambda m: set(m) == {'C'})
    ),
    'Uma roleta para em azul com chance 1/2, em verde com chance 1/3 ou em rosa. Qual é a chance de parar em '
    'rosa? Responda com uma fração.': lambda: chance('AAAVVR', lambda x: x == 'R'),
    'Um saco tem 6 fichas azuis e 4 brancas. Você tira uma, devolve e tira outra. Qual é a chance de as duas '
    'serem azuis?': lambda: chance(product('AAAAAABBBB', repeat=2), lambda t: set(t) == {'A'}),
    'Um saco tem 6 fichas azuis e 4 brancas. Você tira uma, guarda e tira outra. Qual é a chance de as duas '
    'serem azuis?': lambda: chance(permutations('AAAAAABBBB', 2), lambda t: set(t) == {'A'}),
    'Você joga dois dados. Qual é a chance de sair pelo menos um 6?': (
        lambda: chance(product(range(1, 7), repeat=2), lambda d: 6 in d)
    ),
    'Um saco tem 3 fichas azuis e 2 brancas. Você tira duas, sem devolver. Qual é a chance de sair uma de cada '
    'cor?': lambda: chance(permutations('AAABB', 2), lambda t: len(set(t)) == 2),
    'Nos últimos 5 jogos, o time de Dedé fez 2, 0, 3, 1 e 4 gols. Qual é a média de gols por jogo?': (
        lambda: busca(lambda m: sum(g - m for g in (2, 0, 3, 1, 4)) == 0)
    ),
    'As notas de um grupo foram 4, 7, 7, 8 e 9. A moda, a nota que mais aparece, é 7. Qual é a amplitude, ou '
    'seja, a distância da menor até a maior?': lambda: len(range(4, 9)),
    'As idades de um grupo são 13, 15, 12, 14 e 40. Qual é a mediana, ou seja, o número do meio quando elas '
    'estão em ordem?': lambda: median([13, 15, 12, 14, 40]),
    'Você joga um dado comum. Qual é a chance de sair um número maior que 4? Responda com uma fração.': (
        lambda: chance(range(1, 7), lambda n: n > 4)
    ),
    'Num dado diferente, o 6 sai com chance 1/2. Os outros cinco números têm chances iguais. Qual é a chance de '
    'sair o 1?': lambda: chance((1, 2, 3, 4, 5, 6, 6, 6, 6, 6), lambda n: n == 1),
    'Você joga três moedas. Qual é a chance de saírem exatamente duas caras?': (
        lambda: chance(product('CK', repeat=3), lambda m: m.count('C') == 2)
    ),
    'Uma roleta tem 4 partes iguais, e uma é azul. Em 200 giros, quantas vezes você espera que ela pare no azul?': (
        lambda: sum(giro % 4 == 0 for giro in range(200))
    ),
    'Uma pesquisa ouviu 200 pessoas. No gráfico de pizza, a fatia “ônibus” tem 90°. Quantas pessoas são?': (
        lambda: busca(lambda n: Fraction(n, 200) == Fraction(90, 360), 0)
    ),
    'As alturas de uma turma foram separadas em três grupos. Que porcentagem da turma tem 170 cm ou mais?': (
        lambda: busca(lambda p: Fraction(p, 100) == Fraction(7, 4 + 9 + 7), 0)
    ),
    'Em 7 jogos, um time fez 1, 3, 0, 1, 2, 5 e 2 gols. Qual é a mediana, ou seja, o número do meio com os gols '
    'em ordem?': lambda: median([1, 3, 0, 1, 2, 5, 2]),
    # Partes, porcentagem, ritmo e medidas
    'Uma coleção tem 36 peças. Você usa metade. Depois, usa um terço do que restou. Quantas peças sobram?': (
        lambda: usa(36, 2, 3)
    ),
    'De 24 peças, Dedé usa a metade. Depois usa um terço do que sobrou. Quantas peças sobram?': lambda: usa(24, 2, 3),
    'De 36 peças, Debinha usa um terço. Depois usa a metade do que sobrou. Quantas peças sobram?': (
        lambda: usa(36, 3, 2)
    ),
    'Quanto é 15% de 120?': lambda: Fraction(sum(15 for _ in range(120)), 100),
    '12 é quantos por cento de 48?': lambda: busca(lambda p: p * 48 == 12 * 100),
    'Um jogo custa R$ 80 e aumenta 5%. Qual é o novo preço, em reais?': lambda: rende(80, 5, 1),
    'Debinha acertou 27 de 36 perguntas. Quantos por cento ela acertou?': lambda: busca(lambda p: p * 36 == 27 * 100),
    'Uma quantidade de 600 aumenta 20% e depois cai 25% do novo valor. Quanto fica?': (
        lambda: rende(rende(600, 20, 1), -25, 1)
    ),
    'Um preço caiu 20%. Quantos por cento ele precisa subir para voltar ao valor do começo?': (
        lambda: busca(lambda p: rende(80, p, 1) == 100)
    ),
    'R$ 1.000 rendem 10% ao ano, sempre sobre o que já tem. Quantos reais há depois de 3 anos?': (
        lambda: rende(1000, 10, 3)
    ),
    'Um celular de R$ 2.000 perde 20% do valor a cada ano, sempre sobre o valor do ano. Quantos reais ele vale '
    'depois de 3 anos?': lambda: rende(2000, -20, 3),
    'Um carro anda 150 km em 2 horas, sempre na mesma velocidade. Quantos quilômetros ele anda em 1 hora?': (
        lambda: busca(lambda v: v + v == 150)
    ),
    'Uma cidade tem 90.000 habitantes em 300 km². Qual é a densidade, ou seja, quantos habitantes há em cada '
    'km², em média?': lambda: busca(lambda d: d * 300 == 90_000),
    'Um ônibus anda a 90 km/h. Quantos quilômetros ele percorre em 40 minutos?': (
        lambda: sum(Fraction(90, 60) for _ in range(40))
    ),
    'A bateria estava em 78% e perde 12% da carga total por hora. Em quantas horas ela chega a 18%?': (
        lambda: busca(lambda h: 78 - 12 * h == 18)
    ),
    'Num rio passam 3 m³ de água por segundo. Quantos litros passam em 1 minuto?': (
        lambda: sum(3 * 1000 for _ in range(60))
    ),
    'Um micrômetro é a milésima parte de 1 milímetro. Quantos micrômetros há em 2 cm?': lambda: len(range(20)) * 1000,
    'Cada vídeo ocupa 1.500 MB. Quantos vídeos inteiros cabem em um cartão de 32 GB? Use 1 GB = 1.000 MB.': (
        lambda: grupos(32_000, 1500)[0]
    ),
    'Uma torneira pinga 5 mL a cada 10 segundos. Quantos litros ela gasta em 1 dia?': (
        lambda: Fraction(5 * len(range(0, 24 * 60 * 60, 10)), 1000)
    ),
    # Terceiro caso das rodadas curtas do Básico
    '−1/2 + □ = 1/4. Que número vai no □?': (
        lambda: next(Fraction(n, 4) for n in range(-40, 40) if Fraction(n - 2, 4) == Fraction(1, 4))
    ),
    '(x + 5) × (x − 5) = x² − □. Que número vai no □?': (
        lambda: completa_letras(lambda x, n: (x + 5) * (x - 5) == x * x - n)
    ),
    'Um tanque mede 2 m × 1 m × 1 m por dentro. Uma torneira solta 25 litros por minuto. Em quantos minutos ela '
    'enche o tanque?': lambda: grupos(cubinhos(20, 10, 10), 25)[0],
    '50 é 125% de que número?': lambda: busca(lambda n: Fraction(n * 125, 100) == 50),
    'Um carro anda 2 horas a 60 km/h e depois 1 hora a 90 km/h. Qual é a velocidade média da viagem toda, em '
    'km/h?': lambda: mean([60] * 120 + [90] * 60),
    'Uma copiadora reduz um desenho: os dois lados ficam com a metade do tamanho. A área fica com que fração da '
    'área de antes?': lambda: amplia(16, Fraction(1, 2)) / 16,
    'x é o triplo de y, e x − y = 12. Quanto vale x?': lambda: par(lambda x, y: x == y + y + y and x - y == 12)[0],
    '(2³)² = 2 elevado a quanto?': lambda: next(n for n in count() if (8 * 8) >> n == 1),
    'Em um campeonato, 4 times jogam todos contra todos, em ida e volta. Cada dupla joga duas vezes, uma na '
    'quadra de cada time. Quantos jogos são?': lambda: sum(casa != fora for casa, fora in product(range(4), repeat=2)),
    'Um saco tem 3 fichas azuis e 7 brancas. Quantas fichas azuis você precisa pôr para a chance de tirar azul '
    'ser 1/2?': lambda: busca(lambda a: chance(range(10 + a), lambda f: f < 3 + a) == Fraction(1, 2), 0),
    'Uma avenida corta duas ruas paralelas. Dois ângulos na mesma posição medem 3x e x + 80 graus. Quanto vale x?': (
        lambda: busca(lambda x: x + x + x == x + 80)
    ),
    # Quatro casos por rodada no Avançado
    'Um terreno quadrado ganhou 5 m em um lado e perdeu 2 m no outro. A área nova é de 60 m². Quanto media cada '
    'lado do quadrado, em metros?': lambda: busca(lambda x: cubinhos(x + 5, x - 2, 1) == 60, 1),
    'Na compra de dois livros de mesmo preço, o segundo sai pela metade. No total, de quantos por cento é o '
    'desconto?': lambda: unico(Fraction(100 * (p + p - (p + Fraction(p, 2))), p + p) for p in range(10, 200, 7)),
    'Um boleto de R$ 200 atrasou 3 meses. A multa é de 2%, cobrada uma vez só. Os juros são de 1% por mês, '
    'sempre sobre os R$ 200. Quanto se paga, em reais?': (
        lambda: 200 + sum(Fraction(200 * parte, 100) for parte in (2, 1, 1, 1))
    ),
    'Uma loja anuncia “até 70% de desconto”. São 50 produtos de mesmo preço: 2 têm 70% de desconto, e os outros '
    'têm 10%. Qual é a média dos descontos, em porcentagem?': lambda: mean([Fraction(70)] * 2 + [Fraction(10)] * 48),
    'Uma loja imprime cartões por R$ 2 cada. Acima de 50 cartões, todos saem por R$ 1,50. Júlio precisa de 48 '
    'cartões. Qual é o menor preço que ele pode pagar, em reais?': (
        lambda: min(n * (Fraction(3, 2) if n > 50 else 2) for n in range(48, 200))
    ),
    'Em cada canto de um triângulo, prolongue um lado e marque o ângulo de fora. Quanto somam os três ângulos de '
    'fora, em graus?': lambda: unico(de_fora((0, 0), (x, 0), (2, y)) for x, y in ((5, 3), (9, 1), (4, 8))),
    'Um triângulo tem dois lados iguais, com 80° entre eles. Uma linha corta ao meio cada ângulo da base. As '
    'duas linhas se encontram dentro do triângulo. Ali, quanto mede o ângulo virado para a base?': (
        lambda: encontro(80)
    ),
    # O na origem, A = (0, 6), B = (8, 6), D = (0, −9). C fica na reta de B até O, na altura de D.
    'Os segmentos AD e BC se cruzam no ponto O. AB e CD são paralelos. AO mede 6, OD mede 9 e AB mede 8. Quanto '
    'mede CD?': lambda: dist((busca(lambda x: 6 * x == -9 * 8), -9), (0, -9)),
    'Um lado de um quadrado cresce 20%, e o outro diminui 20%. De quantos por cento a área diminui?': (
        lambda: cubinhos(10, 10, 1) - cubinhos(12, 8, 1)
    ),
    'Um alvo tem três círculos com o mesmo centro, de raios 1, 2 e 3. A área da faixa de fora é quantas vezes a '
    'do círculo pequeno?': lambda: Fraction(circulo(3) - circulo(2), circulo(1)),
    'O limpador de um vidro gira 120°. A borracha começa a 10 cm do ponto de giro e termina a 40 cm dele. A área '
    'limpa é quantas vezes π, em cm²?': lambda: sum(Fraction(2 * k + 1, 3) for k in range(10, 40)),
    'Uma jarra é um cilindro com raio de 10 cm e altura de 20 cm por dentro. Cheia, ela enche quantos copos '
    'inteiros de 200 mL? Use π = 3,14. Cada cm³ guarda 1 mL.': (
        lambda: grupos(sum(Fraction(314, 100) * circulo(10) for _ in range(20)), 200)[0]
    ),
    'Uma piscina tem 10 m de comprimento e 5 m de largura. O fundo é inclinado: a água vai de 1 m até 2 m de '
    'altura. Quantos litros cabem nela? 1 m³ guarda 1.000 litros.': (
        lambda: 1000 * sum(area((0, 0), (10, 0), (10, 2), (0, 1)) for _ in range(5))
    ),
    'Um cilindro tem raio de 3 cm e altura de 8 cm. Um corte de pé passa pelo centro das duas bases e forma um '
    'retângulo. Qual é a área do retângulo, em cm²?': (
        lambda: 8 * round(max(dist(na_roda(0, 3), na_roda(g, 3)) for g in range(360)), 6)
    ),
    'Um cano é um cilindro com um furo de ponta a ponta. O raio de fora mede 3 cm, e o do furo, 2 cm. O cano tem '
    '40 cm de comprimento. O volume do material é quantas vezes π, em cm³?': (
        lambda: sum(circulo(3) - circulo(2) for _ in range(40))
    ),
    'Um cilindro de raio 5 cm tem água até 12 cm de altura. Toda a água passa para outro cilindro, de raio 10 '
    'cm. Que altura ela alcança, em cm?': lambda: busca(lambda h: h * circulo(10) == 12 * circulo(5), 0),
    'Uma taça tem a forma de um cone com a ponta para baixo. Cheia, ela guarda 270 mL. A água vai só até 1/3 da '
    'altura. Quantos mL de água há nela?': (
        lambda: round(270 * sum(k * k for k in range(20_000)) / sum(k * k for k in range(60_000)), 2)
    ),
    'Uma pirâmide de degraus tem 4 camadas, com 16, 9, 4 e 1 cubos. De frente, quantos quadrados aparecem?': (
        lambda: len({(x, z) for z in range(4) for x, _ in product(range(z, 8 - z, 2), repeat=2)})
    ),
    'Uma construção tem 4 lugares, em 2 filas de 2. De frente, as alturas são 3 e 2. De lado, são 2 e 3. Um '
    'lugar pode ficar vazio. Qual é o menor número de cubos?': (
        lambda: min(
            a + b + c + d
            for a, b, c, d in product(range(4), repeat=4)
            if (max(a, c), max(b, d), max(a, b), max(c, d)) == (3, 2, 2, 3)
        )
    ),
    'Uma caixa mede 5 cm × 5 cm × 4 cm por dentro. Quantos cubos inteiros de 2 cm de lado cabem nela?': (
        lambda: len(range(0, 4, 2)) ** 2 * len(range(0, 3, 2))
    ),
    'Dedé tem 12 cubinhos iguais. Ele monta um bloco retangular com todos. Qual é a menor área de fora que o '
    'bloco pode ter, em quadradinhos?': (
        lambda: min(por_fora(a, b, c) for a, b, c in product(range(1, 13), repeat=3) if a * b * c == 12)
    ),
    'Você põe 3 cubos em uma base de 3 × 3 lugares, um por lugar. De frente aparecem 3 cubos, e de lado também. '
    'De quantos jeitos dá para fazer isso?': (
        lambda: sum(len({k % 3 for k in g}) == 3 == len({k // 3 for k in g}) for g in combinations(range(9), 3))
    ),
    'Uma fita dá uma volta em um tubo e sobe da borda de baixo até a de cima. O contorno do tubo mede 15 cm, e a '
    'altura, 8 cm. Qual é o menor comprimento da fita, em cm?': (
        lambda: round(min(dist((0, 0), (7.5, h)) + dist((7.5, h), (15, 8)) for h in (k / 100 for k in range(801))), 6)
    ),
}
