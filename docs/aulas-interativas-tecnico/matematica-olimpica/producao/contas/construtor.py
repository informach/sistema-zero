"""Segunda conta dos enunciados novos do Construtor: contar, buscar ou montar, sem a fórmula da solução."""
from datetime import date, timedelta
from fractions import Fraction
from itertools import combinations, count, permutations, product


# --- Números e algarismos ---
def numeros(algarismos, zero_na_frente=False):
    """Todas as ordens das cartas. Sem zero na frente, a não ser em senhas."""
    ordens = [''.join(map(str, p)) for p in permutations(algarismos)]
    return sorted(int(t) for t in ordens if zero_na_frente or t[0] != '0')


def placas(**ordens):
    """Soma uma placa de cada vez: `m` milhar, `c` centena, `d` dezena, `u` unidade, `dm` dezena de milhar."""
    vale = {'dm': 10_000, 'm': 1_000, 'c': 100, 'd': 10, 'u': 1}
    return sum(vale[nome] for nome, quantas in ordens.items() for _ in range(quantas))


def acha(serve, ate=20_000):
    """O único número de 0 a `ate` que serve."""
    achados = [n for n in range(ate + 1) if serve(n)]
    assert len(achados) == 1, achados
    return achados[0]


def saltos(comeco, passo, lugar):
    n = comeco
    for _ in range(lugar - 1):
        n += passo
    return n


# --- Repartir ---
def encher(total, cabe):
    """Enche grupos de verdade: devolve quantos ficaram cheios e quanto sobrou."""
    cheios = 0
    while total >= cabe:
        total -= cabe
        cheios += 1
    return cheios, total


def viagens(total, cabe):
    cheios, sobra = encher(total, cabe)
    return cheios + (sobra > 0)


def nivelar(torres):
    """Passa 1 da mais alta para a mais baixa até todas ficarem iguais."""
    torres = list(torres)
    while max(torres) - min(torres) > 0:
        assert max(torres) - min(torres) > 1, 'não dá para igualar'
        torres[torres.index(max(torres))] -= 1
        torres[torres.index(min(torres))] += 1
    return torres[0]


def garante(caixas, tanto):
    """Menor total que não cabe com todas as caixas abaixo de `tanto`."""
    livres = {sum(c) for c in product(range(tanto), repeat=caixas)}
    return next(n for n in count(1) if n not in livres)


def triplo(passam):
    """Menor quantidade em que um tem o triplo do outro e os dois empatam depois da passagem."""
    return next((m, m + m + m) for m in count(1) if m + m + m - passam == m + passam)


# --- Dinheiro e partes ---
def parte(total, pedacos, quantos=1):
    """Reparte o total de 1 em 1 em pedaços iguais e junta os que a pergunta pede."""
    cada = [0] * pedacos
    for k in range(total):
        cada[k % pedacos] += 1
    assert len(set(cada)) == 1, 'não reparte certo'
    return sum(cada[:quantos])


def por_cento(total, p):
    """Conta `p` centésimos do total, um por um."""
    return sum(Fraction(total, 100) for _ in range(p))


# --- Fila e relógio ---
def fila(antes, entre, depois):
    return len(['c'] * antes + ['Debinha'] + ['c'] * entre + ['Dedé'] + ['c'] * depois)


def entre(tamanho, frente, fim):
    """Dedé é o `frente` a partir da frente, e Debinha é a `fim` a partir do fim."""
    lugares = range(1, tamanho + 1)
    a, b = lugares[frente - 1], lugares[-fim]
    return sum(min(a, b) < x < max(a, b) for x in lugares)


def minutos(comeco, fim):
    """Anda com o relógio de 1 em 1 minuto."""
    h, m = comeco
    andou = 0
    while (h, m) != fim:
        m += 1
        if m == 60:
            h, m = h + 1, 0
        andou += 1
    return andou


def toques(quantos, passo):
    """Segundos em que o sino toca, a partir do zero."""
    return [saltos(0, passo, k + 1) for k in range(quantos)]


FIGURAS = ['estrela', 'círculo', 'quadrado'] * 20


def lugares(figura):
    return [k + 1 for k, f in enumerate(FIGURAS) if f == figura]


# --- Chão, contorno e cubos ---
def casas(w, h):
    return {(x, y) for x in range(w) for y in range(h)}


def contorno(chao, lado=1):
    """Lados que ficam por fora: os que não encostam em outro quadradinho."""
    fora = sum((x + a, y + b) not in chao for x, y in chao for a, b in ((0, 1), (1, 0), (0, -1), (-1, 0)))
    return sum(lado for _ in range(fora))


def canto_a_canto(*quadrados, lado):
    return contorno(set(quadrados), lado)


def vistas_de_duas_torres():
    """Menor número de cubos, numa base de 2 por 2, com duas torres de 2 de frente e de lado."""
    return min(
        sum(t)
        for t in product(range(3), repeat=4)
        if max(t[0], t[2]) == max(t[1], t[3]) == max(t[0], t[1]) == max(t[2], t[3]) == 2
    )


def cantos_retos(pontos):
    """Conta os cantos em que os dois lados encaixam no canto do quadrado."""
    n = len(pontos)
    retos = 0
    for k, (x, y) in enumerate(pontos):
        (ax, ay), (bx, by) = pontos[k - 1], pontos[(k + 1) % n]
        retos += (ax - x) * (bx - x) + (ay - y) * (by - y) == 0
    return retos


# As duas figuras do jogo "cantos" (intermediário), com os pontos do desenho.
CASINHA = [(70, 210), (70, 110), (170, 50), (270, 110), (270, 210)]
QUADRADO_CORTADO = [(70, 30), (230, 30), (230, 125), (165, 190), (70, 190)]


def triangulos(cantos):
    """Triângulos do leque: os trios com o canto dourado e dois cantos vizinhos entre si."""
    return sum(b - a == 1 for a, b in combinations(range(1, cantos), 2))


# --- Escolhas, clubes e caminhos ---
def pares(a, b, proibidos=()):
    return len({(x, y) for x in range(a) for y in range(b)} - set(proibidos))


def duplas(pessoas):
    return len({frozenset((a, b)) for a in range(pessoas) for b in range(pessoas) if a != b})


def clubes(a, b, dois, total=None):
    """Monta as listas de nomes e devolve os conjuntos: só A, só B, os dois e nenhum."""
    lista_a = set(range(a))
    lista_b = set(range(a - dois, a - dois + b))
    todos = set(range(total)) if total else lista_a | lista_b
    assert len(lista_a) == a and len(lista_b) == b and lista_a | lista_b <= todos
    return {
        'so_a': len(lista_a - lista_b),
        'so_b': len(lista_b - lista_a),
        'dois': len(lista_a & lista_b),
        'nenhum': len(todos - lista_a - lista_b),
        'algum': len(lista_a | lista_b),
    }


def quantos_nos_dois(a, b, total, nenhum=0):
    """Testa cada encontro possível até a turma fechar no total."""
    return acha(lambda d: d <= min(a, b) and clubes(a, b, d)['algum'] + nenhum == total, min(a, b))


def caminhos(x, y):
    """Todos os caminhos até (x, y), cada um com os pontos por onde passa."""
    achados = []
    for passos in set(permutations('D' * x + 'C' * y)):
        ponto, pontos = (0, 0), {(0, 0)}
        for p in passos:
            ponto = (ponto[0] + (p == 'D'), ponto[1] + (p == 'C'))
            pontos.add(ponto)
        achados.append(pontos)
    return achados


def passam(x, y, ponto):
    return sum(ponto in c for c in caminhos(x, y))


def passos_ate(saida, chegada):
    """Menor número de passos, casa por casa."""
    onde, andou = {saida}, 0
    while chegada not in onde:
        onde |= {(x + a, y + b) for x, y in onde for a, b in ((0, 1), (1, 0), (0, -1), (-1, 0))}
        andou += 1
    return andou


def metros(pedacos, vale):
    return sum(vale for cm in pedacos for _ in range(cm))


def mais_perto(opcoes, alvo):
    """A opção com a menor distância até o alvo, sem empate."""
    ordem = sorted(opcoes, key=lambda n: abs(n - alvo))
    assert abs(ordem[0] - alvo) < abs(ordem[1] - alvo), 'empate'
    return ordem[0]


def mais_vezes(resultados):
    """O resultado que mais aparece, sem empate."""
    lista = list(resultados)
    ordem = sorted(set(lista), key=lista.count, reverse=True)
    assert lista.count(ordem[0]) > lista.count(ordem[1]), 'empate'
    return ordem[0]


def falta_no_espelho(linhas):
    """Dobra o mosaico no espelho e conta o que ainda não tem par do lado direito."""
    falta = 0
    for linha in linhas:
        esquerdo, direito = linha.split('|')
        falta += sum(a == 'x' and b != 'x' for a, b in zip(esquerdo, reversed(direito)))
    return falta


def meios_centimetros(comeco, fim):
    """Anda na régua de meio em meio centímetro."""
    marca, andou = Fraction(comeco), 0
    while marca < Fraction(fim):
        marca += Fraction(1, 2)
        andou += 1
    return Fraction(andou, 2)


def lousa():
    """Troca sempre os dois primeiros pela soma, e também os dois últimos: dá o mesmo número."""
    finais = set()
    for pega in (0, -1):
        numeros_na_lousa = [1, 2, 3, 4, 5, 6]
        while len(numeros_na_lousa) > 1:
            numeros_na_lousa.append(numeros_na_lousa.pop(pega) + numeros_na_lousa.pop(pega))
        finais.add(numeros_na_lousa[0])
    assert len(finais) == 1, finais
    return finais.pop()


REFERENCIAS = {
    # Básico
    'Um número tem 4 milhares, 3 dezenas e 2 unidades. Que número é esse?': lambda: placas(m=4, d=3, u=2),
    'Um número tem 3 dezenas de milhar, 4 milhares, 5 dezenas e 2 unidades. Que número é esse?':
        lambda: placas(dm=3, m=4, d=5, u=2),
    'Um número tem 2 milhares, 13 centenas e 5 unidades. Que número é esse?': lambda: placas(m=2, c=13, u=5),
    '3 caixas iguais e 5 bolinhas pesam o mesmo que 26 bolinhas. Uma caixa pesa quantas bolinhas?':
        lambda: acha(lambda c: c + c + c + 5 == 26),
    '3 caixas iguais pesam o mesmo que 1 caixa e 10 bolinhas. Uma caixa pesa quantas bolinhas?':
        lambda: acha(lambda c: c + c + c == c + 10),
    'Uma fila de números começa no 5 e sobe de 4 em 4. Qual é o sexto número?': lambda: saltos(5, 4, 6),
    'Uma fila de números começa no 7 e sobe de 6 em 6. Qual é o décimo número?': lambda: saltos(7, 6, 10),
    'Uma fila de números começa no 50 e desce de 4 em 4. Qual é o sexto número?': lambda: saltos(50, -4, 6),
    'Há 14 crianças em fila. Dedé é o quinto. Quantas estão atrás dele?': lambda: len(range(1, 15)[5:]),
    'Na fila, Debinha tem 6 crianças na frente e 4 atrás. Quantas crianças há na fila?':
        lambda: len(['c'] * 6 + ['Debinha'] + ['c'] * 4),
    'Há 15 crianças em fila. Dedé é o quarto a partir da frente. Debinha é a terceira a partir do fim. Quantas crianças há entre os dois?':
        lambda: entre(15, 4, 3),
    'Uma fita de 8 cm começa na marca 5 da régua. Em que marca ela termina?': lambda: saltos(5, 1, 9),
    'Uma fita de 48 cm foi cortada em 8 partes iguais. Quanto medem 3 partes juntas?': lambda: parte(48, 8, 3),
    'Uma fita foi cortada em 6 partes iguais. 3 partes juntas medem 15 cm. Quanto media a fita inteira?':
        lambda: acha(lambda t: t % 6 == 0 and parte(t, 6, 3) == 15, 200),
    '25% é 1 de 4 partes iguais. Quanto é 25% de 40?': lambda: por_cento(40, 25),
    '50% são 2 de 4 partes iguais, ou a metade. Quanto é 50% de 60?': lambda: por_cento(60, 50),
    '75% são 3 de 4 partes iguais. Quanto é 75% de 80?': lambda: por_cento(80, 75),
    '10% é 1 de 10 partes iguais. Quanto é 10% de 70?': lambda: por_cento(70, 10),
    'Para cada 4 peças claras há 3 escuras. Com 15 peças escuras, quantas são as claras?':
        lambda: next(4 * k for k in count(1) if len('eee' * k) == 15),
    'Um cartão quadrado tem 3 cm em cada lado. Quanto mede o contorno?': lambda: contorno(casas(3, 3)),
    'O contorno de um quadrado mede 20 cm. Quanto mede cada lado?':
        lambda: acha(lambda n: n > 0 and contorno(casas(n, n)) == 20, 12),
    'O chão tem 4 fileiras com 6 quadradinhos cada uma. Um tapete cobre 5 deles. Quantos quadradinhos ficam à vista?':
        lambda: len(casas(6, 4) - {(x, 2) for x in range(1, 6)}),
    'Um chão teria 5 fileiras com 5 quadradinhos, mas falta um canto de 2 fileiras com 2. Quantos quadradinhos ele tem?':
        lambda: len(casas(5, 5) - {(x, y) for x in (3, 4) for y in (0, 1)}),
    'Um bloco tem 4 cubinhos de comprimento, 2 de largura e 3 de altura. Quantos cubinhos ele tem?':
        lambda: len(list(product(range(4), range(2), range(3)))),
    'Uma caixa mede 5 cubinhos de comprimento, 2 de largura e 2 de altura. Já há 12 cubinhos dentro. Quantos ainda cabem?':
        lambda: len(list(product(range(5), range(2), range(2)))[12:]),
    'No clube, todas as crianças jogam bola ou nadam. 5 jogam bola e 4 nadam. 1 delas faz os dois. Quantas crianças há no clube?':
        lambda: clubes(5, 4, 1)['algum'],
    'No clube, todas as crianças jogam bola ou nadam. 6 jogam bola e 5 nadam. 2 delas fazem os dois. Quantas crianças há no clube?':
        lambda: clubes(6, 5, 2)['algum'],
    'O clube tem 12 crianças. 7 jogam bola, 6 nadam e 3 fazem os dois. Quantas não fazem nenhum dos dois?':
        lambda: clubes(7, 6, 3, 12)['nenhum'],
    'O clube tem 10 crianças. Todas jogam bola ou nadam. 7 jogam bola e 5 nadam. Quantas fazem os dois?':
        lambda: quantos_nos_dois(7, 5, 10),
    'Um adesivo usa 1 símbolo e 1 moldura. Há 2 símbolos e 6 molduras. Quantos adesivos diferentes dá para fazer?':
        lambda: pares(2, 6),
    'Há 5 símbolos e 4 molduras. A estrela não pode usar a moldura redonda. Quantos adesivos diferentes dá para fazer?':
        lambda: pares(5, 4, [(0, 1)]),
    'O robô vai da casa C1 até a casa F4 e anda uma casa por vez. Quantos passos tem o caminho mais curto?':
        lambda: passos_ate(('ABCDEF'.index('C'), 1), ('ABCDEF'.index('F'), 4)),
    'Num gráfico de colunas, as linhas vão de 2 em 2. A coluna da pipa para no meio, entre o 6 e o 8.\n\nQuantas crianças escolheram a pipa?':
        lambda: acha(lambda n: n - 6 == 8 - n),
    'O gráfico mostra os livros lidos: 6 em março, 9 em abril e 14 em maio.\n\nQuantos livros foram lidos a mais em maio do que em março?':
        lambda: len(range(6, 14)),
    'Numa votação, 30 crianças escolheram uma cor: verde 7, azul 12, rosa 5 e as outras laranja.\n\nQuantas escolheram laranja?':
        lambda: acha(lambda n: sum((7, 12, 5, n)) == 30),
    'Júlio comprou 6 caixas com 25 cadernos em cada uma e mais 14 cadernos soltos. Quantos cadernos são ao todo?':
        lambda: sum([25] * 6) + 14,
    'Some 1.227 e 2.368. Junte 10 unidades para formar 1 dezena. Quanto dá?': lambda: acha(lambda t: t - 2368 == 1227),
    'Dedé tinha 1.257 pontos. No fim do jogo ficou com 3.600. Quantos pontos ele ganhou?':
        lambda: acha(lambda t: 1257 + t == 3600),
    'São 96 ovos. Cada caixa leva 6. Quantas caixas ficam cheias?': lambda: encher(96, 6)[0],
    'Quantos grupos completos de 7 cabem em 1.046?': lambda: encher(1046, 7)[0],
    'São 1.105 figurinhas em pacotes de 7. Quantas ficam fora dos pacotes cheios?': lambda: encher(1105, 7)[1],
    'Uma corda de 4 metros foi cortada em pedaços de 50 centímetros. Quantos pedaços são?':
        lambda: encher(sum([100] * 4), 50)[0],
    'Uma fita tinha 5 metros. Debinha usou 365 centímetros. Quantos centímetros sobraram?':
        lambda: len(range(365, sum([100] * 5))),
    'Use as cartas 0, 4, 5 e 7, uma vez cada. Qual é o menor número de quatro algarismos?':
        lambda: numeros((0, 4, 5, 7))[0],
    'Use as cartas 0, 3, 5 e 8, uma vez cada. Qual é o maior número ímpar de quatro algarismos?':
        lambda: max(n for n in numeros((0, 3, 5, 8)) if n % 2),
    'Numa figura, as linhas que saem do canto dourado formaram 7 triângulos. Quantos cantos a figura tem?':
        lambda: acha(lambda n: n > 2 and triangulos(n) == 7, 30),
    # Intermediário
    'De um lado há duas caixas iguais e mais 4. Do outro, 1 caixa igual e mais 12. Os dois lados valem o mesmo. Quanto vale a caixa?':
        lambda: acha(lambda c: c + c + 4 == c + 12),
    'Pensei em um número. Dobrei e tirei 5. Deu 15. Em que número pensei?': lambda: acha(lambda n: n + n - 5 == 15),
    'Na fila há 3 crianças antes de Debinha, 6 entre ela e Dedé e 3 depois dele. Quantas crianças há na fila?':
        lambda: fila(3, 6, 3),
    'A fila tem 14 crianças. Debinha é a 10ª da esquerda para a direita. Dedé é o 9º da direita para a esquerda. Quantas crianças há entre eles?':
        lambda: entre(14, 10, 9),
    'A fila tem 15 crianças. Dedé está bem no meio. Quantas crianças estão na frente dele?':
        lambda: acha(lambda n: len(range(15)[:n]) == len(range(15)[n + 1:]), 14),
    'Uma oficina começa às 8h30 e termina às 10h10. No meio há 20 minutos de lanche. Quantos minutos sobram para a oficina?':
        lambda: len(range(minutos((8, 30), (10, 10)))[20:]),
    'O treino de vôlei vai das 8h35 às 10h10. O de futebol dura 80 minutos. Quantos minutos o de vôlei tem a mais?':
        lambda: len(range(80, minutos((8, 35), (10, 10)))),
    'Uma coleção tem 18 peças. Debinha usa metade. Depois usa um terço do que sobrou. Quantas peças ela usou ao todo?':
        lambda: parte(18, 2) + parte(18 - parte(18, 2), 3),
    'Debinha usou metade das peças. Depois usou um terço do que sobrou. No fim sobraram 10 peças. Quantas havia no começo?':
        lambda: acha(lambda n: n % 6 == 0 and parte(parte(n, 2), 3, 2) == 10, 300),
    'O jogo custa 80 reais e está com 25% de desconto. 25% é o mesmo que um quarto. Quantos reais você paga?':
        lambda: por_cento(80, 100 - 25),
    'Neste mapa, cada 1 cm vale 20 metros de verdade. A rua mede 3 cm no mapa. Quantos metros ela tem?':
        lambda: metros([3], 20),
    'Neste mapa, cada 1 cm vale 40 metros de verdade. Uma rua tem 120 metros. Quantos centímetros ela mede no mapa?':
        lambda: acha(lambda cm: metros([cm], 40) == 120, 100),
    'Neste mapa, cada 1 cm vale 50 metros de verdade. O caminho tem um pedaço de 2 cm e outro de 3 cm. Quantos metros ele tem ao todo?':
        lambda: metros([2, 3], 50),
    'Três mesas quadradas de lado 2 m estão em fila, encostadas. Quantos metros de fita dão a volta por fora?':
        lambda: canto_a_canto((0, 0), (1, 0), (2, 0), lado=2),
    'Dois tapetes quadrados iguais estão encostados, lado com lado. A volta por fora mede 24 m. Quantos metros tem o lado de um tapete?':
        lambda: acha(lambda n: canto_a_canto((0, 0), (1, 0), lado=n) == 24, 50),
    'Três tapetes quadrados de lado 5 m formam um L. Quantos metros tem a volta por fora?':
        lambda: canto_a_canto((0, 0), (0, 1), (1, 0), lado=5),
    'O piso tem 7 por 6 ladrilhos. Tiraram dois pedaços, cada um de 3 por 2. Quantos ladrilhos ficaram?':
        lambda: len(casas(7, 6) - casas(3, 2) - {(x + 4, y + 4) for x, y in casas(3, 2)}),
    'O piso tem 8 por 7 ladrilhos. Tiraram um pedaço e ficaram 50. Quantos ladrilhos tinha o pedaço?':
        lambda: acha(lambda n: len(sorted(casas(8, 7))[n:]) == 50, 56),
    'As torres têm 3, 4 e 5 cubinhos. Quantos cubinhos faltam para as três ficarem com 5?':
        lambda: sum(len(range(t, 5)) for t in (3, 4, 5)),
    'As torres têm 4, 5 e 6 cubinhos. Você passa cubinhos de uma para outra até as três ficarem iguais. Que altura elas têm no fim?':
        lambda: nivelar([4, 5, 6]),
    'A primeira torre tem 5 cubinhos. Cada torre tem 1 a mais que a anterior. São 3 torres. Quantos cubinhos há ao todo?':
        lambda: sum(saltos(5, 1, k) for k in (1, 2, 3)),
    'Todas as crianças da sala gostam de manga ou de uva. 11 gostam de manga, 10 gostam de uva e 3 gostam das duas. Quantas gostam de uma fruta só?':
        lambda: clubes(11, 10, 3)['so_a'] + clubes(11, 10, 3)['so_b'],
    'Na turma há 20 crianças. Todas nadam ou correm. 12 nadam e 11 correm. Quantas fazem os dois?':
        lambda: quantos_nos_dois(12, 11, 20),
    'Cada crachá leva 1 desenho e 1 moldura. São 4 desenhos e 4 molduras. A estrela não pode usar as molduras 1 e 2. Quantos crachás diferentes dá para fazer?':
        lambda: pares(4, 4, [(0, 0), (0, 1)]),
    'São 5 times. Cada time joga uma vez contra cada um dos outros. Quantos jogos acontecem?': lambda: duplas(5),
    # A malha e o ponto fechado ou rosa são os do desenho da tela.
    'O robô vai até a estrela só para a direita e para cima. São 2 passos para cada lado. O ponto escuro está fechado. Quantos caminhos sobram?':
        lambda: sum((2, 0) not in c for c in caminhos(2, 2)),
    'O robô vai até a estrela só para a direita e para cima. Ele precisa passar pelo ponto rosa. Quantos caminhos diferentes existem?':
        lambda: passam(3, 2, (2, 1)),
    'Cada caixa guarda 6 bolas. Quantas caixas são precisas para guardar 13 bolas?': lambda: viagens(13, 6),
    'O barco leva 3 crianças por vez. 10 crianças vão atravessar. Quantas viagens o barco faz?': lambda: viagens(10, 3),
    'São 17 figurinhas. Cada página cheia leva 4. Quantas figurinhas faltam para encher a última página?':
        lambda: next(f for f in count(0) if encher(17 + f, 4)[1] == 0),
    'Cada mesa tem 5 lugares. 26 crianças vão sentar. Quantos lugares ficam vazios na última mesa?':
        lambda: next(f for f in count(0) if encher(26 + f, 5)[1] == 0),
    'Faça a conta: 4.002 − 1.766. Quanto dá?': lambda: acha(lambda t: t + 1766 == 4002),
    'Um álbum tem lugar para 4.003 figurinhas. Dedé já colou 1.736. Quantas faltam?':
        lambda: acha(lambda t: 1736 + t == 4003),
    'Dedé fez 24 × 14 assim: 20 × 10 = 200 e 4 × 4 = 16. Ele esqueceu as partes B e C. Quanto elas somam juntas?':
        lambda: len(casas(24, 14) - casas(20, 10) - {(x + 20, y + 10) for x, y in casas(4, 4)}),
    'São 1.046 adesivos em pacotes de 7. Quantos adesivos sobram depois de encher todos os pacotes que der?':
        lambda: encher(1046, 7)[1],
    'Uma caixa aguenta 2 quilos. Já há 1.650 gramas dentro dela. Quantos gramas ainda cabem?':
        lambda: len(range(1650, sum([1000] * 2))),
    'Uma sacola aguenta 4 quilos. Já há 3.650 gramas nela. Cada pacote de biscoito pesa 100 gramas. Quantos pacotes inteiros ainda cabem?':
        lambda: max(n for n in range(50) if sum([3650] + [100] * n) <= sum([1000] * 4)),
    'Uma caixa aguenta 5 quilos. Já há 4.650 gramas nela. Dedé quer pôr um livro de 500 gramas. De quantos gramas o peso vai passar?':
        lambda: len(range(sum([1000] * 5), 4650 + 500)),
    'Quantos cantos retos tem esta figura?': lambda: cantos_retos(CASINHA),
    'Cortaram uma ponta deste quadrado. Quantos cantos retos ficaram?': lambda: cantos_retos(QUADRADO_CORTADO),
    'Numa gaveta há muitas meias de 4 cores. Dedé tira meias sem olhar. Quantas ele precisa tirar para ter certeza de ter 3 da mesma cor?':
        lambda: garante(4, 3),
    # Avançado
    'Use os algarismos 0, 2 e 3, sem repetir nenhum. Quantos números de 3 algarismos dá para formar?':
        lambda: len(numeros((0, 2, 3))),
    'Uma senha usa os algarismos 0, 5 e 6, sem repetir nenhum. Numa senha, o zero pode ficar na frente. Quantas senhas diferentes existem?':
        lambda: len(numeros((0, 5, 6), zero_na_frente=True)),
    'Debinha tem o triplo de figurinhas de Dedé. Ela dá 2 figurinhas para ele, e os dois ficam com a mesma quantidade. Quantas Debinha tinha no começo?':
        lambda: triplo(2)[1],
    'A caixa azul tem o triplo de bolinhas da amarela. Você passa 3 bolinhas da azul para a amarela, e as duas ficam iguais. Com quantas bolinhas cada caixa fica?':
        lambda: triplo(3)[0] + 3,
    'Uma pilha de cartas tem o triplo da outra. Você passa 5 cartas da maior para a menor, e as duas ficam iguais. Quantas cartas há ao todo?':
        lambda: sum(triplo(5)),
    'O padrão repete estrela, círculo, quadrado. A 29ª figura é um círculo. Em que posição está o próximo círculo?':
        lambda: next(b for a, b in zip(lugares('círculo'), lugares('círculo')[1:]) if a == 29),
    'Debinha é a 5ª da fila, contando da frente. Contando de trás, ela é a 7ª. Quantas crianças há na fila?':
        lambda: acha(lambda n: n >= 7 and range(1, n + 1)[-7] == 5, 40),
    'Um sino tocou 4 vezes. De um toque até o próximo passam 6 segundos. Quantos segundos passam do primeiro ao último toque?':
        lambda: toques(4, 6)[-1],
    'Uma luz piscou 5 vezes, sempre com o mesmo intervalo. Da primeira à última piscada passaram 12 segundos. Quantos segundos dura cada intervalo?':
        lambda: acha(lambda p: toques(5, p)[-1] == 12, 60),
    'Um sino toca de 4 em 4 segundos. O primeiro toque foi agora, no zero. Em que segundo vem o 6º toque?':
        lambda: toques(6, 4)[5],
    'Um sino toca de 5 em 5 segundos. O primeiro toque é no segundo 0 e o último é no segundo 30. Quantas vezes ele toca?':
        lambda: len(range(0, 31, 5)),
    'Dedé usou um terço das peças dele. Depois usou a metade do que sobrou. Ficou com 20 peças. Quantas ele tinha no começo?':
        lambda: acha(lambda n: n % 6 == 0 and parte(parte(n, 3, 2), 2) == 20, 300),
    'Uma fila tem 10 quadradinhos, um ao lado do outro. Quanto mede o contorno da fila?': lambda: contorno(casas(10, 1)),
    'Numa base de 2 por 2, você vê duas torres de 2 cubos olhando de frente. De lado, também vê duas torres de 2 cubos. Qual é o menor número de cubos que dá essas duas vistas?':
        vistas_de_duas_torres,
    'Numa turma de 20 alunos, 9 jogam bola, 12 nadam e 3 fazem as duas coisas. Quantos não fazem nenhuma das duas?':
        lambda: clubes(9, 12, 3, 20)['nenhum'],
    'Numa turma de 18 alunos, 10 desenham, 9 cantam e 3 fazem as duas coisas. Quantos só desenham?':
        lambda: clubes(10, 9, 3, 18)['so_a'],
    'Numa turma de 20 alunos, 11 jogam xadrez, 10 jogam damas e 3 jogam os dois. Quantos jogam só um dos dois jogos?':
        lambda: clubes(11, 10, 3, 20)['so_a'] + clubes(11, 10, 3, 20)['so_b'],
    'Numa turma de 22 alunos, 12 têm gato e 11 têm cachorro. 2 não têm nenhum dos dois. Quantos têm gato e cachorro?':
        lambda: quantos_nos_dois(12, 11, 22, nenhum=2),
    'As letras A, B, C e D formam códigos de 2 letras, sem repetir a letra. AB e BA são códigos diferentes. Quantos códigos existem?':
        lambda: len({a + b for a in 'ABCD' for b in 'ABCD' if a != b}),
    'São 5 amigos: A, B, C, D e E. Quantas duplas diferentes eles podem formar? A dupla AB é a mesma que BA.':
        lambda: duplas(5),
    'Num torneio com 7 times, cada time joga uma vez com cada um dos outros. Quantos jogos acontecem?':
        lambda: duplas(7),
    'Vá da bolinha verde até a estrela, só para a direita ou para cima. São 6 caminhos ao todo. Quantos passam pelo ponto rosa?':
        lambda: passam(2, 2, (1, 1)),
    'Vá da bolinha verde até a estrela, só para a direita ou para cima. São 10 caminhos ao todo. Quantos não passam pelo ponto rosa?':
        lambda: sum((2, 1) not in c for c in caminhos(3, 2)),
    'Da bolinha verde ao ponto rosa há 4 caminhos. Do ponto rosa à estrela há 2. Quantos caminhos vão da bolinha à estrela passando pelo ponto rosa?':
        lambda: passam(4, 2, (3, 1)),
    'Debinha leu 2 páginas na segunda, 4 na terça e 9 na quarta. Reparta as páginas para os três dias ficarem iguais. Quantas páginas ficam em cada dia?':
        lambda: nivelar([2, 4, 9]),
    'Dedé fez 3 gols em um jogo, 5 em outro e 10 em outro. Qual é a média de gols por jogo? A média é quanto seria se todos os jogos tivessem o mesmo número de gols.':
        lambda: nivelar([3, 5, 10]),
    'Dedé quer uma média de 8 páginas por dia em três dias. No primeiro dia leu 5 e no segundo leu 7. Quantas precisa ler no terceiro?':
        lambda: acha(lambda n: sum((5, 7, n)) == sum((8, 8, 8)), 100),
    '1.234 passageiros vão viajar de van. Em cada van cabem 7. A conta 1.234 ÷ 7 dá 176 e sobram 2. Quantas vans são necessárias para levar todos?':
        lambda: viagens(1234, 7),
    'Um fio mede 12 clipes pequenos. O mesmo fio mede 6 clipes grandes. Quantos clipes pequenos têm o tamanho de 1 clipe grande?':
        lambda: acha(lambda n: sum([n] * 6) == 12, 50),
    'Uma viagem começou em 28 de abril e terminou em 3 de maio. Abril tem 30 dias. Quantos dias se passaram do primeiro ao último?':
        lambda: next(n for n in count(0) if date(2026, 4, 28) + timedelta(days=n) == date(2026, 5, 3)),
    'Você vai pôr peças em 2 caixas. Quantas peças são necessárias, no mínimo, para ter certeza de que uma caixa fica com 6 ou mais?':
        lambda: garante(2, 6),
    'São 3 caixas. Quantas peças são necessárias, no mínimo, para ter certeza de que uma caixa fica com 3 ou mais?':
        lambda: garante(3, 3),
    'São 5 caixas. Quantas peças são necessárias, no mínimo, para ter certeza de que uma caixa fica com 5 ou mais?':
        lambda: garante(5, 5),
    # Conteúdo que faltava: vírgula, dinheiro, chance, reta, números grandes
    'Metade da fita de cima está pintada. A fita de baixo tem 6 partes iguais. Quantas partes você pinta para ficar igual?':
        lambda: acha(lambda n: Fraction(n, 6) == Fraction(1, 2), 6),
    'Um adesivo usa 1 cor, 1 símbolo e 1 moldura. Há 2 cores, 3 símbolos e 3 molduras. Quantos adesivos diferentes dá para fazer?':
        lambda: len(set(product('ab', 'xyz', '123'))),
    'Debinha gira as duas roletas e soma os dois números. Qual soma tem mais chance de sair?':
        lambda: mais_vezes(a + b for a in (1, 2, 3) for b in (1, 2, 3)),
    'O mosaico fica igual dos dois lados do espelho. O lado direito já começou a ser pintado. Quantos quadradinhos faltam pintar?':
        lambda: falta_no_espelho(['.x.|...', 'xxx|x..', '.xx|...', '..x|x..']),
    'Dedé guardou 36 lápis em 2 caixas. A caixa grande ficou com o dobro da pequena. Quantos lápis há na caixa pequena?':
        lambda: acha(lambda n: n + n + n == 36),
    'Uma fita começa na marca 7 da régua e termina em 15,5. Quantos centímetros ela mede?':
        lambda: meios_centimetros('7', '15.5'),
    'Um tapete mede 1,5 metro. Quantos centímetros são?': lambda: parte(100, 1) + parte(100, 2),
    'Use as cartas 2, 4, 5 e 8, uma vez cada, para formar um número de quatro algarismos. Qual número fica mais perto de 5.000?':
        lambda: mais_perto(numeros([2, 4, 5, 8]), 5000),
    'Diagonal é a linha que liga dois cantos que não são vizinhos. Quantas diagonais tem esta figura de 5 cantos?':
        lambda: sum(b - a not in (1, 4) for a, b in combinations(range(5), 2)),
    'Use os algarismos 0, 3, 5 e 7, uma vez cada um. Qual é o maior número de quatro algarismos que dá para formar?':
        lambda: max(numeros([0, 3, 5, 7])),
    'Use os algarismos 0, 2, 4, 7 e 9, uma vez cada um. Qual é o menor número de cinco algarismos que dá para formar?':
        lambda: min(numeros([0, 2, 4, 7, 9])),
    'Use os algarismos 0, 2, 5, 6 e 8, uma vez cada um. Qual número de cinco algarismos fica mais perto de 60.000?':
        lambda: mais_perto(numeros([0, 2, 5, 6, 8]), 60_000),
    'Um número tem 3 centenas de milhar, 4 milhares, 12 dezenas e 5 unidades. Que número é esse?':
        lambda: placas(c=3) * 1_000 + placas(m=4, d=12, u=5),
    'Uma cidade tem 47.630 pessoas. Arredonde esse número para a dezena de milhar mais próxima. Quanto dá?':
        lambda: mais_perto(range(0, 100_001, 10_000), 47_630),
    'Qual destes números está mais perto de 60.000?': lambda: mais_perto([58_900, 61_100, 60_900, 59_050], 60_000),
    'De um lado há 3 caixas iguais e mais 4. Do outro, 1 caixa igual e mais 16. Os dois lados valem o mesmo. Quanto vale cada caixa?':
        lambda: acha(lambda c: c + c + c + 4 == c + 16),
    'Pensei em três números: o verde, o azul e o rosa. O azul é o dobro do verde. O rosa é 2 a mais que o azul. Juntos, os três somam 37. Qual é o número verde?':
        lambda: acha(lambda v: v + (v + v) + (v + v + 2) == 37),
    'Uma sequência começa em 8 e sobe de 4 em 4. Em que posição aparece o número 40?':
        lambda: next(k for k in count(1) if saltos(8, 4, k) == 40),
    'Uma sequência começa em 0,5 e soma 0,5 de cada vez. Qual é o 9º número?':
        lambda: saltos(Fraction(1, 2), Fraction(1, 2), 9),
    'Num jogo, o time Azul e o time Verde fizeram de 0 a 2 gols cada um. O Azul venceu. Quantos placares diferentes podem ter acontecido?':
        lambda: sum(azul > verde for azul, verde in product(range(3), repeat=2)),
    'Uma festa na ilha terá 12.300 pessoas. O navio leva 1.000 em cada viagem. Quantas viagens ele faz para levar todas?':
        lambda: viagens(12_300, 1_000),
    'Dedé tem R$ 20,00. Cada volta no trenzinho custa R$ 4,50. Quantas voltas ele pode pagar?':
        lambda: encher(2_000, 450)[0],
    'Um tapete mede 2,5 metros por 2 metros. Quantos metros tem a volta toda?':
        lambda: contorno(casas(5, 4), Fraction(1, 2)),
    'Um cubo de 3 por 3 por 3 foi pintado por fora. Depois ele foi separado em cubinhos. Quantos cubinhos têm 3 lados pintados?':
        lambda: sum(sum(c in (0, 2) for c in lugar) == 3 for lugar in product(range(3), repeat=3)),
    'Uma fita vai da marca 2,5 à marca 9 da régua. Quantos centímetros ela mede?': lambda: meios_centimetros('2.5', '9'),
    'Uma fita de 6 centímetros começa na marca 2,5 da régua. Em que marca ela termina?':
        lambda: saltos(Fraction('2.5'), Fraction(1, 2), 13),
    'A reta vai de 0 a 1 e tem 8 partes iguais. Contando a partir do 0, em que tracinho fica a fração 3/4?':
        lambda: acha(lambda n: Fraction(n, 8) == Fraction(3, 4), 8),
    'A reta vai de 0 a 1 e tem 10 partes iguais. Que número fica no 7º tracinho depois do 0?':
        lambda: sum([Fraction(1, 10)] * 7),
    'Entre o 3 e o 4, a reta tem 5 partes iguais. Que número fica no 2º tracinho depois do 3?':
        lambda: saltos(Fraction(3), Fraction(1, 5), 3),
    'Debinha pintou 6 das 8 partes iguais de uma barra. Dedé tem uma barra do mesmo tamanho, com 4 partes iguais. Quantas partes ele pinta para ficar igual?':
        lambda: acha(lambda n: Fraction(n, 4) == Fraction(6, 8), 4),
    'Uma mochila custa 60 reais e está com 10% de desconto. Dedé paga com 100 reais. Quantos reais ele recebe de troco?':
        lambda: 100 - por_cento(60, 100 - 10),
    'Um pote tem 5 balas de uva e 3 de limão. Dedé tira balas sem olhar. Quantas ele precisa tirar para ter certeza de pegar os dois sabores?':
        lambda: next(n for n in count(1) if all(len(set(c)) == 2 for c in combinations('uuuuulll', n))),
    'Uma caixa leva 2,5 quilos de arroz e 3,75 quilos de feijão. Quantos quilos são ao todo?':
        lambda: Fraction(2_500 + 3_750, 1_000),
    'Uma luz azul pisca de 4 em 4 segundos. Uma amarela pisca de 6 em 6. Elas acabaram de piscar juntas. Daqui a quantos segundos piscam juntas de novo?':
        lambda: min(set(toques(10, 4)[1:]) & set(toques(10, 6)[1:])),
    'Pense nos números de 1 a 24. Quantos deles não são múltiplos de 4?':
        lambda: len(set(range(1, 25)) - {4 * k for k in range(1, 25)}),
    'Uma senha tem 3 algarismos. O do meio é 7. O primeiro é o dobro do último. Os três juntos somam 13. Qual é a senha?':
        lambda: acha(lambda n: len(str(n)) == 3 and str(n)[1] == '7' and int(str(n)[0]) == 2 * int(str(n)[2])
                     and sum(map(int, str(n))) == 13, 999),
    'Dedé tem entre 20 e 30 figurinhas. De 4 em 4, sobra 1. De 5 em 5, sobram 4. Quantas figurinhas ele tem?':
        lambda: acha(lambda n: 20 < n < 30 and encher(n, 4)[1] == 1 and encher(n, 5)[1] == 4, 40),
    'Uma fábrica fez 23.450 adesivos. Em cada caixa vão 1.000. Quantas caixas ficam cheias?':
        lambda: encher(23_450, 1_000)[0],
    'Uma foto mede 4 por 6 centímetros. Na foto ampliada, o lado menor passou a medir 8, e ela não ficou esticada. Quanto mede o lado maior?':
        lambda: acha(lambda n: Fraction(8, 4) == Fraction(n, 6), 100),
    'Na lousa estão os números 1, 2, 3, 4, 5 e 6. Dedé apaga dois deles e escreve a soma no lugar. Ele repete até sobrar um número só. Que número sobra?':
        lousa,
}
