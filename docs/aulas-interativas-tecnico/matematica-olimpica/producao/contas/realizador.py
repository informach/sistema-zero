"""Segunda conta dos enunciados novos do Realizador: contar, buscar ou montar, sem a fórmula da solução."""
import json
import subprocess
from calendar import isleap
from datetime import datetime, timedelta
from fractions import Fraction
from functools import reduce
from itertools import combinations, combinations_with_replacement, count, permutations, product
from math import cos, factorial, hypot, isqrt, log10, pi, sin
from pathlib import Path
from statistics import mean, pstdev

REFERENCIAS = {}
ITENS = {}


def contas(enunciado, casos, conta):
    """Uma conta por enunciado inteiro: cada caso preenche as lacunas e entra na conta com os mesmos números."""
    for caso in casos:
        texto = enunciado.format(*caso)
        assert texto not in REFERENCIAS, texto
        REFERENCIAS[texto] = lambda caso=caso: conta(*caso)


def conta(enunciado, faz):
    """Uma conta para um enunciado só, sem lacunas."""
    assert enunciado not in REFERENCIAS, enunciado
    REFERENCIAS[enunciado] = faz


def itens(enunciado, *partes):
    """Uma conta por resposta curta, na ordem da tela, nas perguntas de escolha e nas abertas."""
    assert enunciado not in ITENS, enunciado
    ITENS[enunciado] = partes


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



def copos_para_baixo():
    """Vira dois copos por vez, a partir de três para baixo, e guarda tudo o que dá para alcançar."""
    vistos, novos = set(), {(1, 1, 1)}
    while novos:
        vistos |= novos
        novos = {tuple(1 - x if k in par else x for k, x in enumerate(e))
                 for e in novos for par in combinations(range(3), 2)} - vistos
    return min(map(sum, vistos))


def menor_ligacao(cabos):
    """O menor custo de um grupo de cabos que liga todos os pontos."""
    pontos = set(''.join(cabos))
    def liga(grupo):
        visto = {min(pontos)}
        for _ in pontos:
            visto |= {p for c in grupo if visto & set(c) for p in c}
        return visto == pontos
    return min(sum(cabos[c] for c in g) for n in range(1, len(cabos) + 1) for g in combinations(cabos, n) if liga(g))


def balanca():
    """Põe os pesos 1, 3 e 9 num prato, no outro ou fora, e guarda o que cada arrumação mede."""
    mede = {}
    for onde in product((0, 1, 2), repeat=3):
        livre, junto = (tuple(p for p, o in zip((1, 3, 9), onde) if o == lado) for lado in (1, 2))
        if sum(livre) > sum(junto):
            mede.setdefault(sum(livre) - sum(junto), []).append((livre, junto))
    assert sorted(mede) == list(range(1, 14))
    return mede


def diagonal(linhas, colunas):
    """Conta os quadradinhos em que a diagonal entra: um canto fica de um lado dela e o outro, do outro."""
    return sum(a * colunas < (b + 1) * linhas and (a + 1) * colunas > b * linhas
               for a, b in product(range(linhas), range(colunas)))


def jarras():
    """Segue os passos com uma jarra de 5 e outra de 3: o que sobra, o que ainda cabe e o que fica."""
    grande, pequena = 5, 0
    grande, pequena = grande - 3, 3
    sobra, pequena = grande, grande
    cabe = 3 - pequena
    return sobra, cabe, 5 - cabe


def dentro(vezes):
    """Liga os meios dos lados do quadrado de área 64 e mede a área pelos cantos."""
    p = [(Fraction(x), Fraction(y)) for x, y in ((0, 0), (8, 0), (8, 8), (0, 8))]
    for _ in range(vezes):
        p = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(p, p[1:] + p[:1])]
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) / 2


def folha_do_quadrado():
    """Mede a folha em tiras finas, entre os dois arcos, e troca pi por 3,14."""
    partes = 200000
    tiras = sum((100 - x * x) ** 0.5 + (100 - (10 - x) ** 2) ** 0.5 - 10
                for x in ((k + 0.5) * 10 / partes for k in range(partes))) * 10 / partes
    return round((tiras + 100) / pi * 3.14 - 100, 4)


def grupos():
    """Monta as 100 pessoas com as partes de cada grupo e conta quem está em algum."""
    tres = 5
    so_dois = [20 - tres, 15 - tres, 10 - tres]
    so_um = [50 - so_dois[0] - so_dois[1] - tres, 40 - so_dois[0] - so_dois[2] - tres, 30 - so_dois[1] - so_dois[2] - tres]
    return tres + sum(so_dois) + sum(so_um)


def triangulos_entre(em_cima, embaixo, cantos_em_cima):
    pontos = [('c', k) for k in range(em_cima)] + [('b', k) for k in range(embaixo)]
    return sum(sum(p[0] == 'c' for p in t) == cantos_em_cima for t in combinations(pontos, 3))


def festa(amigos):
    """Diz se existe uma festa em que cada pessoa tem esse número de amigos: liga sempre quem falta mais."""
    falta = sorted(amigos, reverse=True)
    while falta and falta[0] >= 0:
        primeiro, resto = falta[0], falta[1:]
        if primeiro > len(resto):
            return False
        falta = sorted([x - 1 for x in resto[:primeiro]] + resto[primeiro:], reverse=True)
        if falta and falta[-1] < 0:
            return False
    return True


def escada(degraus):
    return sum(sum(p) == degraus for n in range(1, degraus + 1) for p in product((1, 2), repeat=n))


CASINHA = ['AB', 'BC', 'CD', 'DA', 'AC', 'BD', 'DE', 'EC']


def traco(canto, livres=tuple(CASINHA)):
    """Onde o traço pode terminar, passando uma vez por cada linha da casinha."""
    if not livres:
        return {canto}
    return {fim for linha in livres if canto in linha
            for fim in traco(linha.replace(canto, ''), tuple(x for x in livres if x != linha))}


def sem_cruzar(lado):
    """Escreve todos os caminhos e fica com os que nunca passam acima da diagonal."""
    return sum(all(sum(p[:k]) >= 0 for k in range(2 * lado + 1)) and sum(p) == 0
               for p in product((1, -1), repeat=2 * lado))


def lista_do_seis():
    lista = [6]
    while len(lista) < 30:
        lista.append(lista[-1] * 3 + 1 if lista[-1] % 2 else lista[-1] // 2)
    return lista


def fatias_do_cone(parte):
    """Que parte do cone fica até essa altura, somando fatias finas."""
    def ate(altura):
        return sum(((k + 0.5) / 10000 * altura) ** 2 for k in range(10000)) * altura
    return ate(parte) / ate(1)


# Básico
contas('Uma loja vendeu {} centenas, {} dezenas e {} unidades de parafusos. Quantos parafusos ela vendeu?',
       [(5, 6, 2)], lambda c, d, u: int(f'{c}{d}{u}'))
contas('Qual é o maior número de três algarismos que se forma com {}, {} e {}, sem repetir?',
       [(0, 5, 6)],
       lambda *a: max(n for n in range(100, 1000) if sorted(str(n)) == sorted(map(str, a))))
contas('Calcule {}+{}. Comece pelas unidades.', [(1257, 2368)],
       lambda a, b: sum((int(x) + int(y)) * 10 ** k for k, (x, y) in enumerate(zip(str(a)[::-1], str(b)[::-1]))))
contas('Uma compra de três itens deu R$ {}. Dois deles custaram R$ {} e R$ {}. Quanto custou o terceiro?',
       [(20, 8, 1)],
       lambda total, a, b: next(x for x in count() if a + b + x == total))
contas('Calcule {}×{}. Separe o {} em {}+{}.',
       [(25, 16, 16, 10, 6)],
       lambda a, b, *_: sum(a for _ in range(b)))
contas('{} peças vão para caixas de {}. Quantas caixas ficam cheias?', [(1106, 7)],
       lambda total, cabem: tirar(total, cabem)[0])
contas('Um turno começa às {}h{} e a primeira tarefa dura {} minutos. Quantos minutos depois das {}h ela termina?',
       [(9, 40, 35, 10)], minutos_depois)
contas('Qual é o maior número que divide {} e {} sem deixar resto? Ele é o máximo divisor comum (MDC).',
       [(30, 45)],
       lambda a, b: max(d for d in range(1, a + 1) if tirar(a, d)[1] == 0 == tirar(b, d)[1]))
contas('Uma conta de R$ {} foi dividida igualmente entre seis pessoas. Quantos reais cada uma paga?',
       [(30,)], lambda total: next(x for x in count() if sum([x] * 6) == total))
contas('Um piso usa {} peças claras para cada {} escuras. Com {} claras, quantas escuras são?',
       [(5, 6, 10)],
       lambda claras, escuras, ha: sum(escuras for _ in range(0, ha, claras)))
contas('Uma pesquisa teve {} votos para A, {} para B e {} para C. Quantos votos ao todo?',
       [(5, 6, 3)], lambda a, b, c: len('A' * a + 'B' * b + 'C' * c))
contas('Cada camiseta tem um tecido e uma cor. Há {} tecidos e {} cores. Quantas camisetas diferentes dá para fazer?',
       [(5, 6)], lambda a, b: len(set(product(range(a), range(b)))))
contas('Quantas duplas diferentes dá para formar com {} pessoas?', [(7,)],
       lambda n: len({frozenset(d) for d in permutations(range(n), 2)}))
contas('Você guarda {} peças em {} caixas. Em pelo menos uma caixa ficam quantas peças, no mínimo?',
       [(6, 5)], caixa_mais_cheia)
contas('Um sorteio tem {} cupons com prêmio e {} sem prêmio. Todos têm a mesma chance. '
       'Qual é a chance de sair um com prêmio? Responda em fração.',
       [(5, 6)], lambda com, sem: chance(cupons(com, sem), lambda c: c == 'prêmio'))
contas('Uma máquina dobra o número e depois soma {}. Entra o {}. Que número sai?',
       [(6, 5)], lambda soma, entra: len([0] * entra + [0] * entra + [0] * soma))
contas('Um trajeto tem {} passos para a direita e {} para cima, sem voltas. Quantos passos são ao todo?',
       [(3, 2)], passos)
contas('O ponto ({},{}) anda três casas para a direita. Qual é a nova coordenada horizontal (x)?',
       [(5, 6)], lambda x, y: list(range(x, 100))[3])
contas('O preço de x cópias, em reais, é f(x)={}x. Quanto custam {} cópias, ou seja, quanto vale f({})?',
       [(3, 5, 5)], lambda preco, n, _: sum(preco for _ in range(n)))
contas('Uma entrega de x quilômetros custa f(x)={}x+{} reais. Quanto custa a de {} km, ou seja, quanto vale f({})?',
       [(2, 5, 6, 6)],
       lambda km, taxa, n, _: list(range(taxa, 1000, km))[n])
contas('Resolva {}x+{}={}. Quanto vale x?', [(3, 5, 23)],
       lambda a, b, c: next(x for x in count() if a * x + b == c))
contas('P(x)=x²−{}x+{}. Quanto vale P({}), ou seja, a conta com x igual a {}?',
       [(5, 6, 1, 1)],
       lambda a, b, x, _: (x - a) * x + b)
contas('Some os {} primeiros números ímpares: 1 + 3 + 5 + ... A soma de n ímpares dá n × n. Quanto dá aqui?',
       [(7,)], lambda n: sum([x for x in range(100) if x % 2][:n]))
contas('Um polígono convexo tem {} lados. De um canto só, trace uma reta até cada um dos outros cantos. '
       'Em quantos triângulos ele fica dividido?', [(8,)], triangulos)
contas('A área de um círculo é π × raio × raio. Com raio {}, que número fica multiplicando o π?',
       [(5,)], numero_do_pi)
contas('Um cabo vai do alto de um poste de {} m até o chão, a {} m do pé do poste. Quantos metros mede o cabo esticado?',
       [(15, 20)], hypot)
conta('Um estoque tem 7 centenas e 4 unidades de parafusos. Não há dezenas soltas. Quantos parafusos são?',
      lambda: sum([100] * 7 + [1] * 4))
conta('Um depósito guarda 352 parafusos em pacotes de 10. Quantos pacotes ficam cheios?',
      lambda: tirar(352, 10)[0])
conta('No número 3.582, quanto vale o algarismo 5?',
      lambda: 3582 - 3082)
conta('Qual é o menor número de três algarismos que se forma com 0, 6 e 7, sem repetir? O zero não pode vir '
      'na frente.',
      lambda: min(n for n in range(100, 1000) if sorted(str(n)) == ['0', '6', '7']))
conta('Com 2, 3 e 5, sem repetir, qual é o maior número par de três algarismos?',
      lambda: max(n for n in range(100, 1000) if sorted(str(n)) == ['2', '3', '5'] and str(n)[-1] in '02468'))
conta('Uma cidade tem 2,3 milhões de moradores. Quantos milhares de moradores são?',
      lambda: 2300000 // 1000)
conta('Há 16 pessoas em fila. Uma está em sexto lugar da esquerda. Quantas estão antes dela?',
      lambda: len(range(1, 6)))
conta('Há 12 pessoas em fila. Uma está em nono lugar da esquerda. Quantas estão depois dela?',
      lambda: len(range(10, 13)))
conta('Uma pessoa é a quarta da esquerda e a sétima da direita, na mesma fila. Quantas pessoas há na fila?',
      lambda: next(n for n in count(7) if [*range(n)][3] == [*range(n)][-7]))
conta('? + 28 = 75. Qual é o número escondido?',
      lambda: next(x for x in count() if x + 28 == 75))
conta('? − 14 = 23. Qual é o número escondido?',
      lambda: next(x for x in count() if x - 14 == 23))
conta('3 × ? + 4 = 19. Qual é o número escondido?',
      lambda: next(x for x in count() if sum([x] * 3) + 4 == 19))
conta('Uma conta tem R$ 3.000. Saem R$ 1.475. Quantos reais ficam?',
      lambda: sum(1 for _ in range(1475, 3000)))
conta('Uma compra deu R$ 18,70. Você paga com R$ 20,00. Quantos reais recebe de troco?',
      lambda: Fraction(sum(1 for _ in range(1870, 2000)), 100))
conta('Você compra 3 pacotes de R$ 4,35 cada. Quantos reais dá a compra?',
      lambda: Fraction(sum([435] * 3), 100))
conta('Seu saldo é de R$ 40. Cai uma conta de R$ 65. Qual é o saldo agora, em reais?',
      lambda: next(x for x in range(-100, 100) if x + 65 == 40))
conta('Seu saldo está em −25 reais. Você deposita R$ 60. Qual é o saldo agora, em reais?',
      lambda: next(x for x in range(-100, 100) if x - 60 == -25))
conta('À noite fazia −3 graus. À tarde fazia 9 graus. Quantos graus a temperatura subiu?',
      lambda: sum(1 for _ in range(-3, 9)))
conta('Um pedido tem 12 caixas com 8 peças em cada e mais 5 peças soltas. Quantas peças são?',
      lambda: len([(caixa, peca) for caixa in range(12) for peca in range(8)] + [None] * 5))
conta('São 96 peças para guardar. Cada caixa leva 8. Quantas caixas são?',
      lambda: tirar(96, 8)[0])
conta('Uma tela mostra 6 fileiras com 4 fotos em cada. Três lugares estão vazios. Quantas fotos aparecem?',
      lambda: len(set(product(range(6), range(4))) - {(5, 1), (5, 2), (5, 3)}))
conta('Um trabalho paga R$ 26 por hora. Quantos reais dão 160 horas?',
      lambda: sum([26] * 160))
conta('Um pacote de 500 g de café custa R$ 9. Pelo mesmo preço por grama, quantos reais custa 1 kg?',
      lambda: sum(9 for g in range(0, 1000, 500)))
conta('35 × 35 = 1.225. Quanto dá 36 × 34?',
      lambda: sum([34] * 36))
conta('Um grupo de 130 pessoas vai de van. Cada van leva 15. Quantas vans são necessárias para levar todas?',
      lambda: next(v for v in count(1) if v * 15 >= 130))
conta('Uma dívida de R$ 1.044 será paga em 12 parcelas iguais. De quantos reais é cada parcela?',
      lambda: next(p for p in count() if sum([p] * 12) == 1044))
conta('Um rolo tem 50 m de fio. Cada pedaço precisa de 1,5 m. Quantos pedaços inteiros saem?',
      lambda: tirar(500, 15)[0])
conta('Dividindo 50 por 8, qual é o resto?',
      lambda: tirar(50, 8)[1])
conta('Agora são 21 horas. Que horas serão daqui a 50 horas?',
      lambda: (datetime(2026, 1, 5, 21) + timedelta(hours=50)).hour)
conta('Qual é o menor número maior que 50 que, dividido por 7, deixa resto 3?',
      lambda: next(n for n in count(51) if tirar(n, 7)[1] == 3))
conta('Que algarismo completa 4.57_ para o número se dividir por 2 e por 5 sem sobrar nada?',
      lambda: next(d for d in range(10) if tirar(4570 + d, 2)[1] == 0 and tirar(4570 + d, 5)[1] == 0))
conta('Que algarismo completa 52_ para o número se dividir por 9 sem sobrar nada?',
      lambda: next(d for d in range(10) if tirar(520 + d, 9)[1] == 0))
conta('Um turno começa às 8h15 e dura 7 horas e 50 minutos. Quantos minutos depois das 16h ele termina?',
      lambda: (datetime(2026, 1, 5, 8, 15) + timedelta(hours=7, minutes=50) - datetime(2026, 1, 5, 16)).total_seconds() / 60)
conta('Um filme tem 140 minutos. Ele dura 2 horas e quantos minutos?',
      lambda: tirar(140, 60)[1])
conta('Um trabalho leva 2,5 horas. Quantos minutos são?',
      lambda: sum(30 for _ in range(5)))
itens('Hoje é quinta-feira. Uma conta vence daqui a 45 dias. Em que dia da semana ela vence?',
      lambda: ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado', 'domingo'][(datetime(2026, 1, 1) + timedelta(days=45)).weekday()])
itens('Hoje é dia 18 de junho. Uma conta vence daqui a 20 dias. Junho tem 30 dias. Em que dia de julho ela '
      'vence?',
      lambda: 'dia ' + str((datetime(2026, 6, 18) + timedelta(days=20)).day))
itens('Hoje é dia 22 de maio. Uma conta vence em 10 de junho. Maio tem 31 dias. Quantos dias faltam?',
      lambda: f'{(datetime(2026, 6, 10) - datetime(2026, 5, 22)).days} dias')
conta('O primeiro ônibus passa às 6h05. Depois passa um a cada 25 minutos. Quantos minutos depois das 7h '
      'passa o quarto ônibus?',
      lambda: (datetime(2026, 1, 5, 6, 5) + 3 * timedelta(minutes=25) - datetime(2026, 1, 5, 7)).total_seconds() / 60)
conta('Um semáforo fica 40 segundos no vermelho, 35 no verde e 5 no amarelo. Quantas voltas completas ele dá '
      'em 10 minutos?',
      lambda: tirar(10 * 60, 40 + 35 + 5)[0])
conta('Um remédio é tomado de 8 em 8 horas, durante 5 dias. Quantas doses são ao todo?',
      lambda: len(range(0, 5 * 24, 8)))
conta('Uma fita começa na marca 2,5 e termina na marca 9 de uma régua em centímetros. Quanto mede?',
      lambda: Fraction(sum(1 for _ in range(25, 90)), 10))
conta('Numa planta, cada quadradinho vale 50 cm. Uma parede ocupa 7 quadradinhos. Quantos metros ela mede?',
      lambda: Fraction(sum([50] * 7), 100))
conta('Um corredor de 6 m recebe vasos a cada 1,5 m, com um vaso em cada ponta. Quantos vasos são?',
      lambda: len([p for p in range(0, 601, 150)]))
conta('Uma jarra tem 1,6 litro de suco. Cada copo leva 200 mililitros. Quantos copos ela enche?',
      lambda: tirar(1600, 200)[0])
conta('Uma prateleira suporta 4 kg e já tem 2.950 g. Quantos gramas ainda cabem?',
      lambda: sum(1 for _ in range(2950, 4000)))
conta('Um vídeo tem 600 megabytes. A internet baixa 20 megabytes por segundo. Quantos segundos leva para '
      'baixar?',
      lambda: tirar(600, 20)[0])
conta('Cabos de 2,4 m e 3,6 m serão cortados em pedaços iguais, sem sobra. Qual é o maior pedaço possível, em'
      ' centímetros?',
      lambda: max(d for d in range(1, 241) if tirar(240, d)[1] == 0 and tirar(360, d)[1] == 0))
conta('Um ônibus sai a cada 12 minutos e outro a cada 18. Os dois saíram juntos agora. Daqui a quantos '
      'minutos saem juntos de novo?',
      lambda: next(t for t in count(1) if t in range(0, 999, 12) and t in range(0, 999, 18)))
conta('Um piso de 4,8 m por 3 m recebe lajotas quadradas iguais, sem cortar nenhuma. Qual é o maior lado '
      'possível da lajota, em centímetros?',
      lambda: max(d for d in range(1, 301) if tirar(480, d)[1] == 0 and tirar(300, d)[1] == 0))
conta('Uma conta deu R$ 36. Você paga dois terços dela. Quantos reais você paga?',
      lambda: sum([Fraction(36, 3)] * 2))
conta('Meio litro de leite mais um quarto de litro dão que fração do litro?',
      lambda: Fraction(1, 2) + Fraction(1, 4))
conta('Você já fez três quintos de um trabalho. Que porcentagem ainda falta?',
      lambda: 100 - sum([20] * 3))
conta('Uma compra de R$ 60 tem 15% de desconto. De quantos reais é o desconto?',
      lambda: sum(Fraction(15, 100) for _ in range(60)))
conta('Um serviço de R$ 240 tem 30% de desconto. Quantos reais você paga?',
      lambda: sum([Fraction(240, 10)] * 7))
conta('À vista, um celular custa R$ 600. Parcelado, são 6 vezes de R$ 110. Quantos reais a mais custa '
      'parcelado?',
      lambda: sum([110] * 6) - 600)
conta('Com 20% de desconto, uma compra saiu por R$ 96. Quantos reais ela custava antes?',
      lambda: next(p for p in count(1) if p - Fraction(20 * p, 100) == 96))
conta('Uma receita para 4 pessoas leva 300 g de arroz. Quantos gramas são para 10 pessoas?',
      lambda: sum([Fraction(300, 4)] * 10))
conta('Uma máquina faz 45 peças em 3 minutos. No mesmo ritmo, quantas faz em 8 minutos?',
      lambda: sum([Fraction(45, 3)] * 8))
conta('3 pessoas limpam um galpão em 8 horas. No mesmo ritmo, quantas horas levam 4 pessoas?',
      lambda: next(h for h in count(1) if 4 * h == sum([8] * 3)))
conta('Num mapa, 1 cm vale 5 km. Duas cidades estão a 7 cm uma da outra. Quantos quilômetros são?',
      lambda: sum([5] * 7))
conta('Uma foto de 10 cm por 15 cm é ampliada sem deformar. O lado menor passa a 24 cm. Quantos centímetros '
      'mede o maior?',
      lambda: next(m for m in count(1) if Fraction(m, 15) == Fraction(24, 10)))
conta('Uma planta usa a escala 1 para 50. Uma porta tem 80 cm de largura. Quantos centímetros ela mede na '
      'planta?',
      lambda: next(Fraction(d, 10) for d in count(1) if Fraction(d, 10) * 50 == 80))
conta('Uma árvore faz sombra de 6 m. Na mesma hora, uma placa de 2 m de altura faz sombra de 1,5 m. Quantos '
      'metros tem a árvore?',
      lambda: next(h for h in count(1) if Fraction(h, 6) == 2 / Fraction(3, 2)))
conta('Uma sala de 5 m por 6 m recebe rodapé em toda a volta, menos numa porta de 1 m. Quantos metros de '
      'rodapé são?',
      lambda: sum([5, 6, 5, 6]) - 1)
conta('Um terreno retangular tem 22 m de contorno. A largura é de 5 m. Quantos metros tem o comprimento?',
      lambda: next(x for x in count(1) if sum([5, x, 5, x]) == 22))
conta('Um canteiro em forma de L tem lados de 6 m, 2 m, 3 m, 2 m, 3 m e 4 m. Quantos metros mede o contorno?',
      lambda: sum(abs(a - c) + abs(b - d) for (a, b), (c, d) in zip([(0, 0), (6, 0), (6, 2), (3, 2), (3, 4), (0, 4)], [(6, 0), (6, 2), (3, 2), (3, 4), (0, 4), (0, 0)])))
conta('Um piso de 4 m por 3 m recebe placas quadradas de 50 cm de lado. Quantas placas são necessárias?',
      lambda: len(list(product(range(0, 400, 50), range(0, 300, 50)))))
conta('Um canteiro em forma de L cabe num retângulo de 6 m por 4 m. Falta um canto de 3 m por 2 m. Quantos '
      'metros quadrados tem o canteiro?',
      lambda: recorte(6, 4, 3, 2))
conta('Uma parede tem 9 m por 3 m. Uma lata de tinta cobre 12 m². Quantas latas você precisa comprar?',
      lambda: next(n for n in count(1) if n * 12 >= len(list(product(range(9), range(3))))))
conta('O lado de um quadrado dobra. A área dele fica quantas vezes maior?',
      lambda: Fraction(len(list(product(range(6), repeat=2))), len(list(product(range(3), repeat=2)))))
conta('Em três meses, a conta de luz foi R$ 80, R$ 90 e R$ 130. Quantos reais dá a média por mês?',
      lambda: next(m for m in count() if sum(x - m for x in (80, 90, 130)) == 0))
conta('Num gráfico, cada linha vale 50 vendas a mais. A barra de maio chega à quinta linha acima do zero. '
      'Quantas vendas houve em maio?',
      lambda: list(range(0, 1000, 50))[5])
conta('As temperaturas da semana foram 18, 24, 21, 27 e 20 graus. A amplitude é a maior menos a menor. '
      'Quantos graus ela mede?',
      lambda: len(range(min(18, 24, 21, 27, 20), max(18, 24, 21, 27, 20))))
conta('De 20 colegas, 12 usam ônibus e 9 usam bicicleta. Três usam os dois. Quantos não usam nenhum dos dois?',
      lambda: len(set(range(20)) - set(range(12)) - set(range(9, 18))))
conta('Numa pesquisa, 45 de 60 pessoas aprovaram o horário novo. Que porcentagem aprovou?',
      lambda: Fraction(45, 60) * 100)
conta('Cinco salários são R$ 1.500, R$ 1.700, R$ 9.000, R$ 1.600 e R$ 1.800. A mediana é o valor do meio, com'
      ' tudo em ordem. Quanto ela vale, em reais?',
      lambda: next(x for x in (1500, 1700, 9000, 1600, 1800) if sum(y < x for y in (1500, 1700, 9000, 1600, 1800)) == 2))
conta('A média de 4 notas é 7. Três delas são 6, 8 e 5. Qual é a quarta nota?',
      lambda: next(x for x in range(11) if Fraction(6 + 8 + 5 + x, 4) == 7))
conta('Uma senha tem uma vogal e depois dois algarismos, que podem se repetir. Quantas senhas existem?',
      lambda: len(list(product('aeiou', range(10), range(10)))))
conta('Quantos números de dois algarismos diferentes se formam com 1, 2, 3 e 4?',
      lambda: len(list(permutations([1, 2, 3, 4], 2))))
conta('De A até B há 3 estradas. De B até C há 2. Também há 1 estrada direta de A até C. De quantos jeitos dá'
      ' para ir de A até C?',
      lambda: len([*product('abc', 'de'), 'direta']))
conta('Num torneio de 6 times, cada um joga uma vez contra cada outro. Quantos jogos são?',
      lambda: len(list(combinations(range(6), 2))))
conta('Uma pizzaria tem 5 sabores. De quantos jeitos você escolhe 3 sabores diferentes para uma pizza?',
      lambda: len(set(map(frozenset, permutations('ABCDE', 3)))))
conta('De 5 finalistas saem o primeiro e o segundo lugar. Quantos resultados são possíveis?',
      lambda: len(list(permutations(range(5), 2))))
conta('Quantas ordens diferentes têm as letras A, A, B e B, usando todas?',
      lambda: len(set(permutations('AABB'))))
conta('Você guarda 17 peças em 5 caixas. Em pelo menos uma caixa ficam quantas peças, no mínimo?',
      lambda: caixa_mais_cheia(17, 5))
conta('Uma gaveta tem meias pretas, azuis e cinza, misturadas. Sem olhar, quantas meias você tira para ter '
      'certeza de um par da mesma cor?',
      lambda: garante(3, 2))
conta('Um grupo tem 30 pessoas. Com certeza, pelo menos quantas delas fazem aniversário no mesmo mês?',
      lambda: caixa_mais_cheia(30, 12))
conta('Três copos estão de boca para baixo. Em cada jogada você vira dois copos quaisquer. Qual é o menor '
      'número de copos que podem ficar para baixo?',
      lambda: copos_para_baixo())
conta('Num mapa há 9 torres. De cada torre saem 4 cabos, e cada cabo liga duas torres. Quantos cabos são?',
      lambda: len({frozenset((k, (k + d) % 9)) for k in range(9) for d in (1, 2)}))
conta('Um sorteio tem 20 cupons. A chance de sair um com prêmio é de 1 em cada 4. Quantos cupons têm prêmio?',
      lambda: next(p for p in range(21) if chance(cupons(p, 20 - p), lambda x: x == 'prêmio') == Fraction(1, 4)))
conta('Um dado comum foi lançado e saiu um número par. Qual é a chance de ter saído o 6? Responda em fração.',
      lambda: chance([n for n in range(1, 7) if str(n) in '246'], lambda n: n == 6))
conta('A previsão dá 30% de chance de chuva. Qual é a chance de não chover, em porcentagem?',
      lambda: sum(1 for x in range(100) if x >= 30))
conta('Dois dados comuns são lançados. Qual é a chance de a soma dar 7? Responda em fração.',
      lambda: chance(product(range(1, 7), repeat=2), lambda d: sum(d) == 7))
conta('Uma máquina dobra o número e depois soma 4. Saiu 18. Que número entrou?',
      lambda: next(x for x in count() if x + x + 4 == 18))
conta('Um programa começa com o número 1. Ele dobra o número até passar de 50. Em que número ele para?',
      lambda: next(n for n in (1 << k for k in count()) if n > 50))
conta('Um programa cobra a entrada pela idade. Menos de 12 anos: R$ 10. De 12 a 59 anos: R$ 20. A partir de '
      '60 anos: R$ 10. Quantos reais paga uma família com 8, 35, 38 e 61 anos?',
      lambda: sum(20 if idade in range(12, 60) else 10 for idade in (8, 35, 38, 61)))
conta('Um trajeto vai do ponto (0,0) ao (2,1), andando só para a direita ou para cima, uma casa por vez. '
      'Quantos trajetos diferentes existem?',
      lambda: len({p for p in product('DC', repeat=3) if p.count('D') == 2}))
conta('Um trajeto vai do ponto (0,0) ao (2,2), andando só para a direita ou para cima, uma casa por vez. '
      'Quantos trajetos diferentes existem?',
      lambda: len({p for p in product('DC', repeat=4) if p.count('D') == 2}))
conta('O ponto (2, 5) é refletido no eixo horizontal, como num espelho d’água. Qual é a nova coordenada '
      'vertical (y)?',
      lambda: next(y for y in range(-1, -99, -1) if abs(y) == 5))
conta('Uma loja fica no ponto (2, 3) e outra no ponto (8, 3). Qual é o x do ponto que fica bem no meio das '
      'duas?',
      lambda: next(x for x in range(11) if abs(x - 2) == abs(x - 8)))
conta('Um entregador vai do ponto (1, 2) ao (4, 6) andando só na horizontal e na vertical. Quantos '
      'quarteirões ele anda no caminho mais curto?',
      lambda: passos(4 - 1, 6 - 2))
conta('Um robô anda 1 passo e gira 60° para a direita, sempre assim. Depois de quantos passos ele volta ao '
      'ponto de partida?',
      lambda: next(n for n in count(1) if tirar(60 * n, 360)[1] == 0))
conta('Cada cópia custa R$ 3. Você pagou R$ 42. Quantas cópias fez?',
      lambda: tirar(42, 3)[0])
conta('Um serviço cobra por hora. 2 horas custam R$ 30 e 4 horas custam R$ 60. Quantos reais custam 7 horas?',
      lambda: sum([Fraction(30, 2)] * 7))
conta('Um estacionamento cobra R$ 8 pela primeira hora e R$ 3 por hora a mais. Quantos reais custam 5 horas?',
      lambda: sum([8] + [3] * len(range(2, 6))))
conta('Uma entrega de x quilômetros custa f(x) = 2x + 6 reais. Você pagou R$ 30. De quantos quilômetros foi a'
      ' entrega?',
      lambda: next(x for x in count() if x + x + 6 == 30))
conta('A conta de água custa R$ 40 para quem gasta até 10 m³. Cada m³ acima disso custa R$ 6. Quantos reais '
      'paga quem gastou 14 m³?',
      lambda: sum([40] + [6 for m in range(1, 15) if m > 10]))
conta('Um tanque tem 60 litros e perde 4 litros por minuto. Depois de quantos minutos ele fica vazio?',
      lambda: tirar(60, 4)[0])
conta('Três prestações iguais e uma taxa de R$ 15 somam R$ 135. De quantos reais é cada prestação?',
      lambda: next(x for x in count() if sum([x] * 3) + 15 == 135))
conta('Resolva 5x − 7 = 2x + 8. Quanto vale x?',
      lambda: next(x for x in range(-50, 50) if 5 * x - 7 == 2 * x + 8))
conta('Um número menos a quarta parte dele dá 36. Qual é o número?',
      lambda: next(n for n in count(1) if n - Fraction(n, 4) == 36))
conta('Uma sessão vendeu 30 ingressos: inteiras a R$ 20 e meias a R$ 10. Entraram R$ 480. Quantas inteiras '
      'foram vendidas?',
      lambda: next(i for i in range(31) if sum([20] * i + [10] * (30 - i)) == 480))
conta('Dois cafés e um pão custam R$ 14. Um café e um pão custam R$ 9. Quantos reais custa o café?',
      lambda: next(c for c, p in product(range(15), repeat=2) if c + c + p == 14 and c + p == 9))
conta('x + y = 10 e x² − y² = 40. Quanto vale x?',
      lambda: next(x for x, y in product(range(11), repeat=2) if x + y == 10 and x * x - y * y == 40))
conta('Uma pessoa manda uma mensagem para 3 pessoas novas. Cada uma delas manda para mais 3, e assim por '
      'diante. Quantas pessoas novas recebem na quarta rodada?',
      lambda: len(list(product(range(3), repeat=4))))
conta('2³ × 2⁴ = 2ⁿ. Quanto vale n?',
      lambda: next(n for n in count() if 2 ** n == 8 * 16))
conta('O Sol fica a uns 150.000.000 km da Terra. Isso se escreve 1,5 × 10ⁿ. Quanto vale n?',
      lambda: next(n for n in count() if 15 * 10 ** n == 1500000000))
conta('Uma sala quadrada tem 81 m² de piso. Quantos metros mede cada lado?',
      lambda: next(l for l in count(1) if len(list(product(range(l), repeat=2))) == 81))
conta('A raiz quadrada de 50 fica entre dois números inteiros seguidos. Qual é o menor deles?',
      lambda: next(n for n in count() if n * n <= 50 < (n + 1) * (n + 1)))
conta('Uma caixa em forma de cubo tem volume de 27 cm³. Quantos centímetros mede cada aresta, ou seja, cada '
      'lado?',
      lambda: next(a for a in count(1) if len(list(product(range(a), repeat=3))) == 27))
conta('√20 × √5 dá um número inteiro. Qual é ele?',
      lambda: next(n for n in count() if n * n == 20 * 5))
conta('P(x) = x² − 6x + 3. Quanto vale P(−2), ou seja, a conta com x igual a −2?',
      lambda: sum(k * (-2) ** e for e, k in {2: 1, 1: -6, 0: 3}.items()))
conta('P(x) = x² − 2x − 8. Que número positivo, no lugar de x, faz P(x) dar zero?',
      lambda: next(x for x in count(1) if x * x - x - x - 8 == 0))
conta('O lucro de uma banca, em reais, é P(x) = −x² + 10x − 16, em que x é o preço cobrado. Que preço dá o '
      'maior lucro?',
      lambda: max(range(0, 11), key=lambda x: (x - 2) * (8 - x)))
conta('Um auditório tem 5 lugares na primeira fila. Cada fila tem 3 lugares a mais que a anterior. Quantos '
      'lugares tem a décima fila?',
      lambda: next(x for k, x in enumerate(range(5, 100, 3), 1) if k == 10))
conta('Numa progressão aritmética (PA), soma-se sempre o mesmo número. Uma PA começa em 40 e soma −4 a cada '
      'termo. Qual é o décimo termo?',
      lambda: list(range(40, -40, -4))[9])
conta('Numa PA, soma-se sempre o mesmo número. O terceiro termo é 11 e o quinto é 19. Qual é o primeiro?',
      lambda: next(a for a, r in product(range(-20, 20), range(1, 20)) if a + r + r == 11 and a + r + r + r + r == 19))
conta('Você guarda R$ 20 em janeiro. A cada mês, guarda R$ 5 a mais que no mês anterior. Quantos reais guarda'
      ' em dezembro?',
      lambda: list(range(20, 999, 5))[11])
conta('Some os números de 1 a 20: 1 + 2 + 3 + … + 20. Quanto dá?',
      lambda: sum(range(1, 21)))
conta('Palitos formam quadrados em fila, e cada quadrado aproveita um lado do anterior. Um quadrado usa 4 '
      'palitos, dois usam 7 e três usam 10. Quantos palitos usam 20 quadrados?',
      lambda: len({('h', x, y) for x in range(20) for y in (0, 1)} | {('v', x) for q in range(20) for x in (q, q + 1)}))
conta('Uma progressão geométrica (PG) multiplica sempre pelo mesmo número. Uma PG começa em 3 e dobra a cada '
      'termo. Qual é o oitavo termo?',
      lambda: next(x for k, x in enumerate((3 << n for n in count()), 1) if k == 8))
conta('Um triângulo tem ângulos de 40° e 65°. Quanto mede o terceiro?',
      lambda: next(x for x in range(1, 180) if 40 + 65 + x == 180))
conta('Um triângulo tem dois lados iguais. O ângulo entre eles mede 40°. Quantos graus mede cada um dos '
      'outros dois ângulos?',
      lambda: next(x for x in range(1, 90) if x + x + 40 == 180))
conta('Duas ruas retas se cruzam. Um dos ângulos mede 125°. Quantos graus mede o ângulo ao lado dele?',
      lambda: next(x for x in range(1, 180) if 125 + x == 180))
conta('Um relógio marca 4 horas em ponto. Quantos graus tem o menor ângulo entre os ponteiros?',
      lambda: sum([Fraction(360, 12)] * len(range(0, 4))))
conta('Quantos graus somam os ângulos internos de um polígono convexo de 5 lados?',
      lambda: sum([180] * triangulos(5)))
conta('Quantas diagonais tem um polígono de 6 lados? Diagonal liga dois cantos que não são vizinhos.',
      lambda: sum((b - a) % 6 not in (1, 5) for a, b in combinations(range(6), 2)))
conta('Cada ângulo de um hexágono regular mede 120°. Quantos hexágonos iguais cabem em volta de um ponto, sem'
      ' sobrar espaço?',
      lambda: tirar(360, 120)[0])
conta('Uma roda tem raio de 30 cm. Use π = 3,14. Quantos centímetros ela anda em uma volta completa?',
      lambda: round(Fraction(314, 100) * 60, 2))
conta('Uma pizza tem diâmetro de 40 cm. A área de um círculo é π × raio × raio. Que número fica multiplicando'
      ' o π?',
      lambda: numero_do_pi(20))
conta('Um disco de raio 6 cm tem um furo redondo no centro, de raio 3 cm. A área que sobra é um número vezes '
      'π. Que número é esse?',
      lambda: numero_do_pi(6) - numero_do_pi(3))
conta('Uma escada de 10 m está apoiada numa parede. O pé dela fica a 6 m da parede. A que altura ela chega, '
      'em metros?',
      lambda: next(h for h in count(1) if hypot(h, 6) == 10))
conta('Uma tela tem 80 cm de largura e 60 cm de altura. Quantos centímetros mede a diagonal?',
      lambda: next(d for d in count(1) if hypot(80, 60) == d))
conta('Uma praça quadrada tem 10 m de lado. A diagonal fica entre dois números inteiros de metros seguidos. '
      'Qual é o menor deles?',
      lambda: next(n for n in count() if n <= hypot(10, 10) < n + 1))
conta('Num triângulo retângulo, os lados medem 3, 4 e 5. O seno é o lado em frente ao ângulo dividido pelo '
      'lado maior. Qual é o seno do ângulo em frente ao lado 3?',
      lambda: Fraction(3, next(h for h in count(1) if h * h == 3 * 3 + 4 * 4)))
conta('Num triângulo retângulo, os lados menores medem 5 e 12. Qual é o seno do ângulo em frente ao lado 5?',
      lambda: Fraction(5, next(h for h in count(1) if hypot(5, 12) == h)))
conta('Uma rampa tem 8 m de comprimento e faz 30° com o chão. O seno de 30° é 1/2. Que altura ela alcança, em'
      ' metros?',
      lambda: round(8 * sin(pi / 6), 9))
conta('Num triângulo retângulo de lados 8, 15 e 17, o cosseno é o lado encostado no ângulo dividido pelo lado'
      ' maior. Qual é o cosseno do ângulo em frente ao lado 8?',
      lambda: next(Fraction(b, h) for b, h in product(range(1, 40), repeat=2) if 8 * 8 + b * b == h * h and h == 17))
conta('Um bloco de 5 por 3 por 2 cubinhos perdeu os 4 cubinhos dos cantos de cima. Quantos ficaram?',
      lambda: sum(not (z == 1 and x in (0, 4) and y in (0, 2)) for x, y, z in product(range(5), range(3), range(2))))
conta('Quantos cubinhos de 1 cm de aresta cabem num cubo de 4 cm de aresta?',
      lambda: len(list(product(range(4), repeat=3))))
conta('Um cubo feito de 3 × 3 × 3 cubinhos é pintado por fora. Quantos cubinhos ficam sem tinta nenhuma?',
      lambda: sum(all(0 < c < 2 for c in p) for p in product(range(3), repeat=3)))
conta('Uma caixa mede 5 dm por 2 dm por 2 dm. Cada dm³ vale 1 litro. Quantos litros cabem nela?',
      lambda: len(list(product(range(5), range(2), range(2)))))
conta('Uma caixa-d’água tem fundo de 1 m por 1 m. A água está a 60 cm de altura. 1 m³ são 1.000 litros. '
      'Quantos litros há?',
      lambda: len(list(product(range(10), range(10), range(6)))))
conta('Um copo reto tem fundo de 45 cm² e 12 cm de altura. O volume é a área do fundo vezes a altura. Quantos'
      ' cm³ ele tem?',
      lambda: sum([45] * 12))
conta('Uma caixa mede 2 m por 3 m por 6 m. Qual é a maior vara reta que cabe dentro dela, em metros?',
      lambda: next(d for d in count(1) if hypot(2, 3, 6) == d))

# Intermediário
contas('Calcule {}−{}. Confira somando de volta.', [(4005, 1766)],
       lambda a, b: next(d for d in count() if b + d == a))
contas('Um evento começa às {}h{} e dura {} minutos. Quantos minutos depois das {}h ele termina?',
       [(9, 45, 85, 10)], minutos_depois)
contas('Um serviço de R$ {} sobe {}%. Depois tem {}% de desconto sobre o novo preço. Quantos reais ele custa agora?',
       [(500, 20, 25)],
       lambda preco, sobe, desce: Fraction(preco) * Fraction(100 + sobe, 100) * Fraction(100 - desce, 100))
contas('Dois triângulos têm a mesma forma. Cada lado do maior mede {} vezes o lado do menor. '
       'O menor tem área {}. Qual é a área do maior?', [(2, 15)],
       # Em cada fileira k do triângulo maior cabem 2k + 1 cópias do menor.
       lambda vezes, area: sum((2 * k + 1) * area for k in range(vezes)))
contas('De um retângulo de {} por {} foi recortado um pedaço de {} por {}. Que área sobrou?',
       [(8, 8, 3, 2)], recorte)
contas('As medidas são {}, {} e {}. Qual é a mediana, isto é, a do meio quando elas estão em ordem?',
       [(12, 5, 7)],
       lambda *m: next(x for x in m if sum(y < x for y in m) == sum(y > x for y in m)))
contas('{} pessoas usam A, {} usam B e {} usam os dois. Quantas pessoas usam pelo menos um?',
       [(12, 12, 3)],
       lambda a, b, dois: len(set(range(a)) | set(range(a - dois, a - dois + b))))
contas('Cada camiseta tem um tecido e uma cor. Há {} tecidos e {} cores, e só uma combinação está em falta. '
       'Quantas camisetas diferentes dá para fazer?', [(5, 6)],
       lambda a, b: len(set(product(range(a), range(b))) - {(0, 0)}))
contas('Distribua {} objetos iguais entre as caixas A, B e C. Pode haver caixa vazia. De quantos jeitos dá para fazer?',
       [(5,)], jeitos)
contas('Um armário tem {} gavetas. Quantas pastas é preciso guardar, no mínimo, '
       'para ter certeza de que alguma gaveta fica com quatro ou mais?', [(5,)],
       lambda gavetas: garante(gavetas, 4))
contas('Um sorteio tem {} cupons com prêmio e {} sem prêmio. Saem dois cupons, sem devolver o primeiro. '
       'Qual é a chance de os dois terem prêmio?', [(5, 6)],
       lambda com, sem: chance(combinations(cupons(com, sem), 2), lambda d: set(d) == {'prêmio'}))
contas('Uma moeda comum é lançada duas vezes. Qual é a chance de sair cara pelo menos uma vez?', [()],
       lambda: chance(product(['cara', 'coroa'], repeat=2), lambda d: 'cara' in d))
contas('Numa malha de ruas, quantos caminhos diferentes têm {} passos para a direita e {} para cima, em qualquer ordem?',
       [(3, 2)], lambda x, y: len(set(permutations('D' * x + 'C' * y))))
contas('Uma roda gira um quarto de volta por passo, sempre para o mesmo lado. Depois de {} passos, '
       'quantos quartos ela está à frente do começo? Responda de 0 a 3.', [(15,)],
       lambda passos: tirar(passos, 4)[1])
contas('Uma máquina dobra o número e depois soma {}. Saiu {}. Que número entrou?',
       [(6, 16)], lambda soma, saiu: next(n for n in count() if n + n + soma == saiu))
contas('O plano A custa R$ {} mais R$ {} por uso. O B custa R$ {} mais R$ {} por uso. '
       'Com quantos usos os dois custam o mesmo?', [(5, 2, 11, 1)],
       lambda a, pa, b, pb: next(n for n in count() if a + pa * n == b + pb * n))
contas('Dois ingressos inteiros e um reduzido custam R$ {}. Um inteiro e um reduzido custam R$ {}. '
       'Quanto custa o inteiro?', [(27, 16)],
       lambda tres, dois: next(i for i in range(dois + 1) if i + i + (dois - i) == tres))
contas('Qual é a raiz quadrada de {}? Ela é o número positivo que, multiplicado por ele mesmo, dá {}.',
       [(100, 100)], lambda n, _: next(x for x in count(1) if x * x == n))
contas('A raiz quadrada de {} fica entre dois números inteiros seguidos. Qual é o menor deles?',
       [(26,)], isqrt)
contas('Quanto vale x³+{}x+{} quando x é {}? Esse é o resto da divisão por x−{}.',
       [(5, 6, 2, 2)], lambda a, b, x, _: resto_da_divisao(a, b, x))
contas('Para números inteiros, vale f(x+y)=f(x)+f(y). Se f(1)={}, quanto vale f({})?',
       [(5, 6)], aditiva)
contas('Um quadrado mágico 3×3 usa os números de 1 a 9, uma vez cada. Todas as linhas têm a mesma soma. Qual é ela?',
       [()], quadrado_magico)
contas('Uma sequência começa com {} e {}. Cada termo seguinte é a soma dos dois anteriores. Qual é o quinto termo?',
       [(1, 5)], quinto)
contas('Uma fatia de círculo tem raio {} e ângulo de {}°. A área é um número vezes π. Qual é esse número?',
       [(10, 90)], numero_do_pi)
contas('Um ponto anda t na direção x, {}t na direção y e {}t na direção z. Quando x + y + z = {}, quanto vale t?',
       [(2, 3, 30)],
       lambda a, b, soma: next(t for t in count() if t + a * t + b * t == soma))
conta('Um código tem três algarismos diferentes e não começa com 0. Qual é o menor código possível?',
      lambda: min(n for n in range(100, 1000) if len(set(str(n))) == 3))
conta('Um arquivo tem 2,5 × 10³ kilobytes e outro tem 4 × 10² kilobytes. Quantos kilobytes têm os dois juntos?',
      lambda: Fraction(5, 2) * 10 ** 3 + 4 * 10 ** 2)
conta('Um número de dois algarismos tem soma 9. Trocando os dois de lugar, ele aumenta 27. Qual é o número?',
      lambda: next(10 * a + b for a, b in product(range(1, 10), range(10)) if a + b == 9 and 10 * b + a == 10 * a + b + 27))
conta('Numa fila de 16 pessoas, A é a 10ª da esquerda e B é a 10ª da direita. Quantas pessoas há entre elas?',
      lambda: len(set(range(1, 17)) & set(range(16 - 10 + 2, 10))))
conta('Doze pessoas estão numa roda, numeradas de 1 a 12, em ordem. Qual é o número da pessoa em frente à 3?',
      lambda: next(k for k in range(1, 13) if (k - 3) % 12 == 12 // 2))
conta('Numa fila há 5 pessoas à frente de Debinha e 15 atrás. Dedé está bem no meio da fila. Quantas pessoas '
      'há entre os dois?',
      lambda: len(range(5 + 1, (5 + 1 + 15) // 2)))
conta('Uma balança está em equilíbrio. De um lado há 3 pesos iguais e 4 kg. Do outro, 1 desses pesos e 18 kg.'
      ' Quantos quilos tem cada peso?',
      lambda: next(x for x in count() if x + x + x + 4 == x + 18))
conta('Você paga R$ 40 de entrada e mais 5 parcelas iguais. O total é R$ 265. De quantos reais é cada parcela?',
      lambda: next(p for p in count() if 40 + sum([p] * 5) == 265))
conta('Uma compra de R$ 280 foi paga em três vezes. A segunda parcela foi o dobro da primeira. A terceira foi'
      ' R$ 30 maior que a segunda. Quantos reais teve a primeira?',
      lambda: next(x for x in count() if x + 2 * x + (2 * x + 30) == 280))
conta('Um saldo estava em −120 reais. Entraram R$ 350 e saíram R$ 275. Qual é o saldo agora, em reais?',
      lambda: sum([-120, 350, -275]))
conta('Seu saldo é de R$ 1.200. Todo mês entram R$ 150 e saem R$ 210. Em quantos meses o saldo chega a zero?',
      lambda: next(m for m in count() if 1200 + 150 * m - 210 * m == 0))
conta('Você deve R$ 500 no cartão e paga R$ 200. O que falta recebe 10% de juros até o mês seguinte. Quantos '
      'reais você vai dever?',
      lambda: (500 - 200) * Fraction(110, 100))
conta('Calcule 48 × 52. Pense nele como (50 − 2) × (50 + 2).',
      lambda: sum(48 for _ in range(52)))
conta('Uma loja vendeu 47 caixas de manhã e 53 à tarde. Cada caixa tem 63 peças. Quantas peças ela vendeu?',
      lambda: 47 * 63 + 53 * 63)
conta('Um quadrado tem lado x + 3. A área dele é x² + 6x + mais um número. Que número é esse?',
      lambda: (10 + 3) ** 2 - 10 ** 2 - 6 * 10)
conta('Um elevador leva até 480 kg. O operador pesa 75 kg e sobe junto com caixas de 35 kg. Quantas caixas '
      'cabem numa viagem?',
      lambda: max(n for n in range(50) if 75 + 35 * n <= 480))
conta('Uma impressora faz 18 páginas por minuto. Outra faz 12. Trabalhando juntas, em quantos minutos '
      'imprimem 450 páginas?',
      lambda: next(m for m in count() if 18 * m + 12 * m == 450))
conta('Um suco leva 2 partes de concentrado para 7 partes de água. Quantos litros de concentrado há em 36 '
      'litros de suco?',
      lambda: next(2 * k for k in count() if 2 * k + 7 * k == 36))
conta('As potências de 3 terminam em 3, 9, 7, 1 e depois a lista se repete. Qual é o último algarismo de 3²²?',
      lambda: int(str(3 ** 22)[-1]))
conta('Dividindo um número por 8, o resultado é 15 e o resto é 5. Qual é o número?',
      lambda: next(n for n in count() if tirar(n, 8) == (15, 5)))
conta('De 1 até 100, quantos números se dividem por 6 sem deixar resto?',
      lambda: len(range(6, 101, 6)))
conta('Três avisos tocam juntos às 8 horas. Eles repetem a cada 6, 8 e 9 minutos. Quantos minutos depois '
      'tocam juntos de novo?',
      lambda: next(m for m in count(1) if m % 6 == m % 8 == m % 9 == 0))
conta('Um terreno de 84 m por 60 m recebe postes em toda a volta, um em cada canto e com a mesma distância '
      'entre vizinhos. Qual é o menor número de postes?',
      lambda: sum(2 * lado // max(d for d in range(1, 61) if 84 % d == 60 % d == 0) for lado in (84, 60)))
conta('Um número maior que 1 deixa resto 1 na divisão por 4, por 5 e por 6. Qual é o menor número assim?',
      lambda: next(n for n in count(2) if n % 4 == n % 5 == n % 6 == 1))
conta('Um voo sai às 22h40 e chega às 6h15 do dia seguinte, no mesmo fuso. Quantos minutos ele dura?',
      lambda: (datetime(2026, 1, 6, 6, 15) - datetime(2026, 1, 5, 22, 40)).total_seconds() / 60)
conta('Um voo sai às 14h e dura 3 horas. No destino, os relógios marcam 2 horas a menos que na saída. Que '
      'horas o relógio de lá marca na chegada?',
      lambda: (datetime(2026, 1, 5, 14) + timedelta(hours=3) - timedelta(hours=2)).hour)
conta('Uma pessoa corre 10 km em 50 minutos. No mesmo ritmo, quantos minutos leva para correr 42 km?',
      lambda: Fraction(50, 10) * 42)
conta('Uma pessoa faz plantão a cada 6 dias. Hoje é segunda-feira e ela está de plantão. Daqui a quantos dias'
      ' o plantão cai de novo numa segunda?',
      lambda: next(d for d in count(1) if d % 6 == d % 7 == 0))
conta('Março tem 31 dias. Num ano, 1º de março cai numa quinta-feira. Quantas quintas-feiras tem esse março?',
      lambda: len([d for d in range(1, 32) if (d - 1) % 7 == 0]))
conta('Uma pessoa trabalha 5 dias e folga 2, sempre assim. Ela começa hoje, no primeiro dia de trabalho. Em '
      '100 dias, quantos dias ela trabalha?',
      lambda: len([d for d in range(100) if d % 7 < 5]))
itens('Uma roda-gigante dá uma volta a cada 8 minutos. No minuto 3, uma cabine está a 20 m do chão. A que '
      'altura ela está no minuto 19? Explique.',
      lambda: len(range(3 + 8, 19 + 1, 8)),
      lambda: {t: 20 for t in range(3, 60, 8)}[19])
itens('Uma lista repete 1, 3, 2, 1, 3, 2… Quanto dá a soma dos 20 primeiros números? Explique.',
      lambda: sum((1, 3, 2)),
      lambda: sum((1, 3, 2)[k % 3] for k in range(20)))
itens('Duas luzes piscam juntas agora. Uma pisca a cada 4 segundos e a outra, a cada 6. Quantas vezes elas '
      'piscam juntas no próximo minuto? Explique.',
      lambda: next(s for s in count(1) if s % 4 == 0 and s % 6 == 0),
      lambda: sum(s % 4 == 0 and s % 6 == 0 for s in range(1, 61)))
conta('Um parafuso deve ter 8 mm de diâmetro, com erro de até 0,05 mm. Qual é o maior diâmetro aceito, em '
      'milímetros?',
      lambda: 8 + Fraction(5, 100))
conta('Uma piscina tem 12 m³ de água. 1 m³ são 1.000 litros. Uma bomba tira 200 litros por minuto. Em quantos'
      ' minutos ela esvazia a piscina?',
      lambda: next(m for m in count() if 12 * 1000 - 200 * m == 0))
conta('Um carro anda 90 km em 1 hora. Quantos metros ele anda em 1 segundo?',
      lambda: Fraction(90 * 1000, 60 * 60))
conta('Um remédio usa 2 gotas para cada quilo da pessoa. Cada mililitro tem 20 gotas. Quantos mililitros toma'
      ' alguém de 60 kg?',
      lambda: tirar(sum([2] * 60), 20)[0])
conta('O kWh é a unidade da conta de luz. Um chuveiro gasta 5,5 kWh em cada hora ligado e fica ligado meia '
      'hora por dia. Quantos kWh gasta em 30 dias?',
      lambda: sum(Fraction(11, 2) * Fraction(1, 2) for _ in range(30)))
conta('Uma foto ocupa 3 megabytes. Quantas fotos inteiras cabem em 2 gigabytes? Use 1 gigabyte = 1.000 '
      'megabytes.',
      lambda: max(n for n in range(1000) if 3 * n <= 2 * 1000))
conta('Uma lata tem três quartos de litro de tinta. Você usa dois terços dessa tinta. Que fração de litro '
      'você usou?',
      lambda: Fraction(3, 4) * Fraction(2, 3))
conta('Uma garrafa tem três quartos de litro. Cada dose tem um oitavo de litro. Quantas doses ela rende?',
      lambda: Fraction(3, 4) / Fraction(1, 8))
conta('Um terço dos inscritos faltou e 48 pessoas foram. Quantas se inscreveram?',
      lambda: next(n for n in count(3, 3) if n - n // 3 == 48))
conta('Uma dívida de R$ 1.000 cresce 10% ao mês, sempre sobre o total. Quantos reais ela tem depois de 3 meses?',
      lambda: 1000 * Fraction(11, 10) ** 3)
conta('Um produto subiu de R$ 80 para R$ 92. De quantos por cento foi o aumento?',
      lambda: 100 * Fraction(92 - 80, 80))
conta('Um celular custa R$ 1.000 à vista ou 6 vezes de R$ 200. Quantos por cento a mais se paga em 6 vezes?',
      lambda: 100 * Fraction(6 * 200 - 1000, 1000))
conta('Num mapa de escala 1:20.000, uma trilha mede 7,5 cm. Quantos quilômetros ela tem de verdade?',
      lambda: Fraction(15, 2) * 20000 / 100 / 1000)
conta('Uma maquete usa escala 1:50. A sala de verdade tem 6 m por 4 m. Quantos centímetros quadrados o piso '
      'ocupa na maquete?',
      lambda: Fraction(600, 50) * Fraction(400, 50))
conta('Numa planta de escala 1:200, um jardim ocupa 12 cm². Quantos metros quadrados ele tem de verdade?',
      lambda: 12 * Fraction(200, 100) ** 2)
conta('Dois terrenos têm a mesma forma. A área do maior é 9 vezes a do menor. O contorno do menor mede 40 m. '
      'Quantos metros mede o do maior?',
      lambda: next(k for k in count(1) if k * k == 9) * 40)
conta('Uma caixa-d’água em miniatura leva 2 litros. A de verdade tem a mesma forma, com todas as medidas 10 '
      'vezes maiores. Quantos litros ela leva?',
      lambda: 2 * len(list(product(range(10), repeat=3))))
conta('Uma pizza de 20 cm de diâmetro serve 1 pessoa. Com a mesma grossura, quantas pessoas serve uma de 60 cm?',
      lambda: round((pi * 30 ** 2) / (pi * 10 ** 2), 9))
conta('Um terreno em L cabe num retângulo de 12 m por 9 m, com um canto retangular faltando. Quantos metros '
      'de cerca dão a volta nele?',
      lambda: len([None for y in range(9) for x in range(12) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if (x < 7 or y < 5) and not (0 <= x + dx < 12 and 0 <= y + dy < 9 and (x + dx < 7 or y + dy < 5))]))
conta('Uma pista tem dois trechos retos de 100 m e duas pontas em meio círculo, de raio 30 m. Com π = 3,14, '
      'quantos metros tem uma volta?',
      lambda: Fraction(314, 100) * 60 + 100 + 100)
conta('Você tem 40 m de cerca para fechar um canteiro retangular. Um lado mede 14 m. Qual é a área do '
      'canteiro, em metros quadrados?',
      lambda: 14 * next(x for x in count() if 14 + x + 14 + x == 40))
conta('Um telhado tem forma de trapézio. Os lados paralelos medem 10 m e 6 m, e a altura é 4 m. Qual é a '
      'área, em metros quadrados?',
      lambda: sum(6 + Fraction(4 * (2 * k + 1), 2000) for k in range(1000)) * Fraction(4, 1000))
conta('Um piso de 6 m por 4 m recebe placas de 60 cm por 40 cm. Você compra 10% a mais por causa das perdas. '
      'Quantas placas compra?',
      lambda: Fraction(600 * 400, 60 * 40) * Fraction(110, 100))
conta('Um triângulo tem cantos nos pontos (0, 0), (6, 0) e (2, 5). Qual é a área dele?',
      lambda: Fraction(abs((6 - 0) * (5 - 0) - (2 - 0) * (0 - 0)), 2))
conta('Você tem 36 m de cerca para três lados de um canteiro retangular. O quarto lado é um muro. Qual é a '
      'maior área possível, em metros quadrados?',
      lambda: max(x * (36 - 2 * x) for x in range(19)))
conta('Cinco pessoas ganham 1, 2, 3, 4 e 25 mil reais. A média é quantos mil reais maior que a mediana?',
      lambda: Fraction(sum([1, 2, 3, 4, 25]), 5) - sorted([1, 2, 3, 4, 25])[2])
conta('A prova tem peso 3 e o trabalho, peso 2. Você tirou 6 na prova e 8,5 no trabalho. Qual é a sua média?',
      lambda: Fraction(6 + 6 + 6) / 5 + Fraction(17, 2) * 2 / 5)
conta('Um gráfico mostra 95 vendas na loja A e 100 na loja B. O eixo começa em 90, e a barra de B fica com o '
      'dobro da altura de A. Quantas vendas B tem a mais?',
      lambda: 100 - 95)
conta('De 50 pessoas, 28 leem notícias, 25 ouvem podcast e 10 não fazem nem um nem outro. Quantas fazem os '
      'dois?',
      lambda: next(x for x in range(26) if (28 - x) + x + (25 - x) + 10 == 50))
conta('De 60 pessoas numa pesquisa, 36 são adultas e as outras são jovens. Das 30 que gostaram do filme, 20 '
      'são adultas. Quantos jovens não gostaram?',
      lambda: (60 - 36) - (30 - 20))
conta('Uma escola tem 800 estudantes. Num grupo sorteado de 50, 12 vão a pé. Por esse grupo, quantos da '
      'escola devem ir a pé?',
      lambda: Fraction(12, 50) * 800)
conta('Quantos números pares de três algarismos diferentes se formam com 1, 2, 3, 4 e 5?',
      lambda: len([n for n in permutations([1, 2, 3, 4, 5], 3) if n[2] % 2 == 0]))
conta('De quantos jeitos quatro pessoas sentam numa fila de quatro cadeiras, se duas delas querem ficar lado '
      'a lado?',
      lambda: len([f for f in permutations('ABCD') if abs(f.index('A') - f.index('B')) == 1]))
conta('Quantas ordens diferentes têm as letras da palavra BANANA?',
      lambda: len(set(permutations('BANANA'))))
conta('De 7 pessoas, quantos grupos de 3 dá para formar?',
      lambda: len(list(combinations(range(7), 3))))
conta('Há 4 pessoas no atendimento e 3 na entrega. Uma equipe tem 2 do atendimento e 1 da entrega. Quantas '
      'equipes são possíveis?',
      lambda: len([g for g in combinations('aaaaeee', 3) if g.count('e') == 1]))
conta('Numa reunião de 8 pessoas, todas se cumprimentam uma vez. Só Helena e Júlio não se cumprimentam, '
      'porque já se viram. Quantos cumprimentos houve?',
      lambda: len(set(combinations('HJabcdef', 2)) - {('H', 'J')}))
conta('Uma caixa tem 10 cartões azuis, 8 verdes e 6 rosas. Sem olhar, quantos é preciso tirar, no mínimo, '
      'para ter certeza de 3 da mesma cor?',
      lambda: garante(3, 3))
conta('Uma caixa tem 10 cartões azuis, 8 verdes e 6 rosas. Sem olhar, quantos é preciso tirar, no mínimo, '
      'para ter certeza de um verde?',
      lambda: 10 + 6 + next(iter(range(1, 9))))
conta('Quatro bairros vão ser ligados por cabos. As ligações possíveis custam: A–B 5, A–C 4, B–C 3, B–D 6 e '
      'C–D 2. Qual é o menor custo para ligar todos?',
      lambda: menor_ligacao({'AB': 5, 'AC': 4, 'BC': 3, 'BD': 6, 'CD': 2}))
conta('Seis plantões iguais vão ser repartidos entre três pessoas. Cada uma faz pelo menos 1. De quantos '
      'jeitos dá para repartir?',
      lambda: len([p for p in product(range(1, 7), repeat=3) if sum(p) == 6]))
conta('De quantos jeitos dá para pagar R$ 20 só com notas de R$ 2, R$ 5 e R$ 10?',
      lambda: len([t for t in product(range(11), range(5), range(3)) if 2 * t[0] + 5 * t[1] + 10 * t[2] == 20]))
conta('Um caminhão leva até 12 toneladas. Há cargas de 7, 6, 4 e 3 toneladas, que não se dividem. Qual é a '
      'maior carga possível numa viagem, em toneladas?',
      lambda: max(sum(g) for n in range(5) for g in combinations([7, 6, 4, 3], n) if sum(g) <= 12))
conta('Quatro tarefas duram 6, 5, 4 e 3 horas. Duas máquinas trabalham ao mesmo tempo, e cada tarefa vai '
      'inteira para uma delas. Em quantas horas tudo fica pronto, no mínimo?',
      lambda: min(max(sum(g), 18 - sum(g)) for n in range(5) for g in combinations([6, 5, 4, 3], n)))
conta('Uma rifa vende 100 números de R$ 5 cada e sorteia um prêmio de R$ 300. Em média, quantos reais perde '
      'quem compra um número?',
      lambda: 5 - Fraction(1, 100) * 300)
conta('Um sorteio tem 3 cupons com prêmio e 5 sem prêmio. Saem dois, sem devolver o primeiro. Qual é a chance'
      ' de pelo menos um ter prêmio?',
      lambda: chance(combinations(cupons(3, 5), 2), lambda d: 'prêmio' in d))
conta('De 1.000 peças, 50 têm defeito. Um teste acusa 45 dessas e também acusa 90 peças boas. Uma peça foi '
      'acusada. Qual é a chance de ela ter defeito?',
      lambda: chance(['defeito'] * 45 + ['boa'] * 90, lambda p: p == 'defeito'))
conta('Você vai do ponto (0, 0) ao (3, 2), andando só para a direita ou para cima. O cruzamento (1, 1) está '
      'fechado. Quantos caminhos sobram?',
      lambda: len([p for p in set(permutations('DDDCC')) if (1, 1) not in [(p[:k].count('D'), p[:k].count('C')) for k in range(6)]]))
conta('As estradas medem: A–B 4 km, A–C 2 km, C–B 1 km, B–D 5 km e C–D 8 km. Quantos quilômetros tem o '
      'caminho mais curto de A até D?',
      lambda: min(sum(d[a + b] for a, b in zip(r, r[1:])) for d in [{k: v for x, v in {'AB': 4, 'AC': 2, 'CB': 1, 'BD': 5, 'CD': 8}.items() for k in (x, x[::-1])}] for m in ('', 'B', 'C', 'BC', 'CB') for r in ['A' + m + 'D'] if all(a + b in d for a, b in zip(r, r[1:]))))
conta('O ponto (3, 1) gira um quarto de volta em torno de (0, 0), no sentido contrário ao dos ponteiros do '
      'relógio. Qual é a nova altura (y) dele?',
      lambda: round(((3 + 1j) * 1j).imag))
conta('Dedé sai do ponto (0, 3), encosta num rio que é o eixo horizontal e vai até (8, 3). Qual é o '
      'comprimento do menor caminho?',
      lambda: round(min(hypot(x / 100, 3) + hypot(8 - x / 100, 3) for x in range(801)), 9))
conta('Quantos eixos de simetria tem um hexágono regular? Eixo de simetria é a linha em que a figura dobra e '
      'as duas metades se cobrem.',
      lambda: len({m for m in range(12) if {(m - k) % 12 for k in range(0, 12, 2)} == set(range(0, 12, 2))}))
conta('Qual é a distância entre os pontos (2, 1) e (7, 13)?',
      lambda: hypot(7 - 2, 13 - 1))
conta('Uma reta passa por (1, 3) e (4, 9). Quanto ela sobe a cada 1 que anda para a direita?',
      lambda: Fraction(9 - 3, 4 - 1))
conta('Um círculo tem centro em (0, 0) e raio 10. O ponto (6, y) está na borda, com y positivo. Quanto vale y?',
      lambda: next(y for y in count(1) if hypot(6, y) == 10))
conta('Um programa começa com 200. Ele divide o número por 2 até ficar menor que 10. Quantas divisões ele faz?',
      lambda: next(k for k in count() if Fraction(200, 2 ** k) < 10))
conta('A luz custa R$ 0,60 por kWh até 100 kWh. O que passar de 100 custa R$ 0,90 por kWh. Quantos reais '
      'custa usar 150 kWh?',
      lambda: sum(Fraction(60 if k < 100 else 90, 100) for k in range(150)))
conta('Uma máquina multiplica o número por ele mesmo e depois tira 5. Saiu 44. Que número positivo entrou?',
      lambda: next(x for x in count(1) if x * x - 5 == 44))
conta('A locadora A cobra R$ 120 por dia, sem contar quilômetros. A B cobra R$ 60 e mais R$ 0,50 por '
      'quilômetro. Com quantos quilômetros o preço é igual?',
      lambda: next(k for k in count() if 60 + Fraction(k, 2) == 120))
conta('Uma fábrica gasta R$ 900 por mês e mais R$ 4 em cada peça. Ela vende cada peça por R$ 10. Quantas '
      'peças pagam todos os gastos do mês?',
      lambda: next(n for n in count() if 10 * n == 900 + 4 * n))
conta('Um carro vale R$ 40.000 e perde R$ 3.000 de valor por ano. Depois de quantos anos ele vale R$ 22.000?',
      lambda: list(range(40000, 0, -3000)).index(22000))
conta('Metade de um valor é igual a um terço dele mais 8. Qual é o valor?',
      lambda: next(x for x in count(1) if Fraction(x, 2) == Fraction(x, 3) + 8))
conta('Hoje Helena tem 40 anos e Dedé tem 12. Daqui a quantos anos a idade de Helena será o dobro da idade de'
      ' Dedé?',
      lambda: next(x for x in count() if 40 + x == 2 * (12 + x)))
conta('Você tem R$ 50. A entrada custa R$ 14 e cada brinquedo, R$ 5. Quantos brinquedos, no máximo, você pode'
      ' usar?',
      lambda: max(n for n in range(20) if 14 + 5 * n <= 50))
conta('Uma mistura tem 20 litros, e 10% dela é suco. Quantos litros de água se juntam para o suco virar 8% da'
      ' mistura?',
      lambda: next(a for a in count() if Fraction(2, 20 + a) == Fraction(8, 100)))
conta('Um terreno retangular tem 40 m². O comprimento tem 3 m a mais que a largura. Quantos metros tem a '
      'largura?',
      lambda: next(x for x in count(1) if x * (x + 3) == 40))
conta('Dois números somam 20. Os quadrados deles somam 208. Qual é o maior?',
      lambda: max(next((a, 20 - a) for a in range(21) if a * a + (20 - a) ** 2 == 208)))
conta('Quanto dá a raiz quadrada de 2 vezes a raiz quadrada de 18?',
      lambda: round((2 ** 0.5) * (18 ** 0.5), 9))
conta('A raiz quadrada de 75 é igual a um número inteiro vezes a raiz de 3. Que número é esse?',
      lambda: next(k for k in count(1) if k * k * 3 == 75))
conta('As potências de 2 caem pela metade: 2³ = 8, 2² = 4, 2¹ = 2, 2⁰ = 1. Seguindo assim, quanto vale 2⁻³?',
      lambda: Fraction(1, 2) ** 3)
conta('Um aviso chega a 1 pessoa. A cada hora, o número de pessoas dobra. Depois de quantas horas são 1.024 '
      'pessoas?',
      lambda: next(h for h in count() if 2 ** h == 1024))
conta('A luz anda 3 × 10⁸ metros por segundo. Em 500 segundos ela anda 1,5 × 10 elevado a que número, em '
      'metros?',
      lambda: len(str(3 * 10 ** 8 * 500)) - 1)
conta('Numa escala de terremotos, cada ponto a mais quer dizer um tremor 10 vezes maior. Um tremor de 8 '
      'pontos é quantas vezes o de 4 pontos?',
      lambda: Fraction(10 ** 8, 10 ** 4))
conta('Quanto dá 103² − 3²? Use que a² − b² = (a + b) × (a − b).',
      lambda: 103 ** 2 - 3 ** 2)
conta('Para que valor de x a conta x² − 6x + 11 dá o menor resultado?',
      lambda: min(range(-20, 21), key=lambda x: x * x - 6 * x + 11))
conta('As duas soluções de x² − 9x + 20 = 0 somam 9 e, multiplicadas, dão 20. Qual é a maior?',
      lambda: max(x for x in range(21) if x * x - 9 * x + 20 == 0))
conta('Uma função faz f(x) = 3x + 2. Quanto vale f(f(1))?',
      lambda: (lambda f: f(f(1)))(lambda x: 3 * x + 2))
conta('Uma função faz f(x) = x² quando x é menor que 3, e f(x) = 2x + 1 nos outros casos. Quanto vale f(2) + '
      'f(5)?',
      lambda: sum(x * x if x < 3 else 2 * x + 1 for x in (2, 5)))
conta('O gráfico de y = x² anda 2 para a direita e 3 para cima. Qual é a altura do gráfico novo em x = 5?',
      lambda: (lambda antigo: antigo(5 - 2) + 3)(lambda x: x * x))
conta('A primeira fila de um teatro tem 20 cadeiras. Cada fila tem 2 a mais que a da frente. São 15 filas. '
      'Quantas cadeiras há ao todo?',
      lambda: sum(20 + 2 * k for k in range(15)))
conta('Uma bola cai de 160 cm. Cada vez que bate no chão, sobe metade da altura anterior. Quantos centímetros'
      ' ela sobe depois da quinta batida?',
      lambda: Fraction(160, 2 ** 5))
conta('Pilhas de latas formam triângulos: 1, 3, 6, 10… A cada passo entra uma fila com uma lata a mais. '
      'Quantas latas tem o 12º triângulo?',
      lambda: sum(range(1, 13)))
conta('Um robô anda reto e vira 40° em cada canto, sempre para o mesmo lado. Ele volta ao começo virado como '
      'saiu. Quantos lados tem o desenho?',
      lambda: next(n for n in count(1) if 40 * n % 360 == 0))
conta('Quantos graus mede cada ângulo de dentro de um polígono regular de 12 lados?',
      lambda: Fraction((12 - 2) * 180, 12))
conta('Duas retas paralelas são cortadas por outra. Dois ângulos na mesma posição medem 3x + 10 e 100 graus. '
      'Quanto vale x?',
      lambda: next(x for x in range(180) if 3 * x + 10 == 100))
conta('Os ângulos de um triângulo estão na razão 2 : 3 : 4. Quantos graus mede o maior?',
      lambda: max(180 * Fraction(k, 2 + 3 + 4) for k in (2, 3, 4)))
conta('Num piso, dois octógonos regulares e mais uma peça regular se encontram num ponto, sem sobra. Quantos '
      'lados tem a outra peça?',
      lambda: next(n for n in range(3, 20) if Fraction((n - 2) * 180, n) + 2 * Fraction(6 * 180, 8) == 360))
conta('Num círculo, um ângulo com a ponta no centro mede 100°. Outro olha para o mesmo arco, mas com a ponta '
      'na borda. Quantos graus ele mede?',
      lambda: 2 * Fraction(180 - (180 - Fraction(100, 2)), 2))
conta('Num pentágono regular, uma diagonal corta fora um triângulo de dois lados iguais. Quantos graus mede '
      'cada ângulo pequeno desse triângulo?',
      lambda: Fraction(180 - Fraction(3 * 180, 5), 2))
conta('Uma pista em curva é um arco de 60° num círculo de raio 9 m. O comprimento é um número vezes π. Qual é'
      ' esse número?',
      lambda: Fraction(60, 360) * 2 * 9)
conta('De uma chapa quadrada de lado 10 cm, corta-se o maior círculo possível. Com π = 3,14, quantos cm² de '
      'chapa sobram?',
      lambda: 10 * 10 - Fraction(314, 100) * 5 * 5)
conta('Uma roda de bicicleta tem 70 cm de diâmetro. Com π = 3,14, quantos metros a bicicleta anda em 300 '
      'voltas da roda?',
      lambda: Fraction(314, 100) * Fraction(70, 100) * 300)
conta('Um telhado visto de frente é um triângulo com dois lados de 13 m e base de 10 m. Quantos metros tem a '
      'altura?',
      lambda: next(h for h in count(1) if hypot(h, Fraction(10, 2)) == 13))
conta('Um ponto está a 13 cm do centro de um círculo de raio 5 cm. Uma reta sai dele e só encosta na borda. '
      'Quantos centímetros há do ponto até onde ela encosta?',
      lambda: next(d for d in count(1) if hypot(d, 5) == 13))
conta('Dois postes têm 3 m e 8 m de altura e estão a 12 m um do outro. Um cabo esticado liga os dois topos. '
      'Quantos metros ele tem?',
      lambda: hypot(12, 8 - 3))
conta('Um triângulo tem lados de 8 m e 14 m, com um ângulo de 30° entre eles. O seno de 30° é 0,5. Qual é a '
      'área, em metros quadrados?',
      lambda: Fraction(8, 2) * 14 / 2)
conta('De um ponto a 20 m de um prédio, no chão, vê-se o topo num ângulo de 35°. A tangente de 35° é perto de'
      ' 0,7. Quantos metros tem o prédio?',
      lambda: 20 * Fraction(7, 10))
conta('Um triângulo tem lados de 5 cm e 8 cm, com um ângulo de 60° entre eles. O cosseno de 60° é 0,5. '
      'Quantos centímetros tem o terceiro lado?',
      lambda: round(hypot(8 * cos(pi / 3) - 5, 8 * sin(pi / 3)), 9))
conta('Num porto, a altura da água em metros é 3 + 2 × seno de um ângulo que cresce com o tempo. O seno vai '
      'de −1 a 1. Qual é a maior altura da água?',
      lambda: round(max(3 + 2 * sin(g * pi / 180) for g in range(360)), 9))
conta('Um cubo de 3 × 3 × 3 cubinhos recebe três furos retos, um em cada direção, bem no centro das faces. '
      'Quantos cubinhos sobram?',
      lambda: len([p for p in product(range(3), repeat=3) if p.count(1) < 2]))
conta('Uma caixa fechada mede 5 cm por 4 cm por 3 cm. Quantos cm² de papel cobrem todas as faces, sem sobrepor?',
      lambda: 2 * sum(a * b for a, b in combinations([5, 4, 3], 2)))
conta('De uma folha de 20 cm por 20 cm cortam-se quadrados de 4 cm nos quatro cantos. Dobrando, ela vira uma '
      'caixa sem tampa. Quantos cm³ cabem nela?',
      lambda: (lambda folha, corte: (folha - 2 * corte) ** 2 * corte)(20, 4))
conta('Um copo em cone cheio enche um terço de um copo reto de mesma boca e mesma altura. O cone leva 150 mL.'
      ' Quantos mililitros leva o copo reto?',
      lambda: 150 / Fraction(1, 3))
conta('Um aquário tem base de 50 cm por 20 cm. Uma pedra afunda e a água sobe 3 cm, sem derramar. Quantos cm³'
      ' tem a pedra?',
      lambda: sum(50 * 20 for _ in range(3)))
conta('Um sólido tem 12 faces, todas pentágonos. Cada aresta pertence a duas faces. Quantas arestas ele tem?',
      lambda: next(a for a in count() if 20 - a + 12 == 2))
conta('Um drone voa 4 m para o leste, 4 m para o norte e sobe 7 m. A quantos metros ele está do ponto de '
      'partida, em linha reta?',
      lambda: round((4 ** 2 + 4 ** 2 + 7 ** 2) ** 0.5, 9))
conta('Numa caixa de 3 cm por 5 cm por 6 cm, uma formiga anda pelas faces de um canto até o canto oposto. '
      'Quantos centímetros tem o menor caminho?',
      lambda: min(hypot(sum(p[:2]), p[2]) for p in permutations([3, 5, 6])))
conta('Uma esfera tem centro em (0, 0, 0) e raio 7. O ponto (2, 3, z) está na superfície, com z positivo. '
      'Quanto vale z?',
      lambda: next(z for z in count(1) if 2 ** 2 + 3 ** 2 + z ** 2 == 7 ** 2))

# Avançado
itens('Quantos números de três algarismos diferentes são ímpares? Explique em que ordem você escolheu as casas.',
      lambda: len([a for a in range(10) if a % 2]),
      lambda: len({n // 100 for n in range(100, 1000) if n % 10 == 5 and len(set(str(n))) == 3}),
      lambda: sum(n % 2 == 1 and len(set(str(n))) == 3 for n in range(100, 1000)))
itens('Forme todos os números de três algarismos com 1, 2 e 3, sem repetir. Quanto dá a soma de todos? '
      'Explique sem somar um a um.',
      lambda: len(list(permutations('123'))),
      lambda: sum(p[2] == '1' for p in permutations('123')),
      lambda: sum(int(''.join(p)) for p in permutations('123')))
itens('Pegue um número de três algarismos com a centena maior que a unidade. Tire dele o mesmo número escrito'
      ' de trás para a frente. Mostre que o resultado sempre se divide por 99.',
      lambda: 742 - int('742'[::-1]),
      lambda: tirar(742 - 247, 99)[0],
      lambda: next(t for t, f in {'99a − 99c': lambda a, b, c: 99 * a - 99 * c, '100a − c': lambda a, b, c: 100 * a - c, '99a + 99c': lambda a, b, c: 99 * a + 99 * c, '10b': lambda a, b, c: 10 * b}.items() if all(f(a, b, c) == int(f'{a}{b}{c}') - int(f'{c}{b}{a}') for a, b, c in product(range(1, 10), repeat=3))))
itens('Uma conta tem R$ 900 e outra tem R$ 300. Todo mês, R$ 50 passam da primeira para a segunda. Quando '
      'elas ficam iguais, e o que acontece depois? Justifique.',
      lambda: (900 - 300) - (850 - 350),
      lambda: next(m for m in count() if 900 - 50 * m == 300 + 50 * m),
      lambda: 'A que começou com R$ 300' if 300 + 50 * 7 > 900 - 50 * 7 else 'A que começou com R$ 900')
itens('Uma balança de dois pratos tem três pesos: 1 kg, 3 kg e 9 kg. Eles podem ir nos dois pratos. Mostre '
      'que dá para medir qualquer número inteiro de quilos de 1 até 13.',
      lambda: max(balanca()),
      lambda: next(sum(r) for l, r in balanca()[5] if l == (9,)),
      lambda: ' e '.join(map(str, sorted(balanca()[7][0][0], reverse=True))))
itens('A cada hora, um tanque perde metade da água que tem e mais 10 litros. Depois de 3 horas ele fica '
      'vazio. Quantos litros havia no começo? Explique.',
      lambda: next(x for x in count() if x / 2 - 10 == 0),
      lambda: next(x for x in count() if (x / 2 - 10) / 2 - 10 == 0),
      lambda: next(x for x in count() if ((x / 2 - 10) / 2 - 10) / 2 - 10 == 0))
itens('Os computadores escrevem números só com 0 e 1. Da direita para a esquerda, as casas valem 1, 2, 4, 8… '
      'Que número é 1101? Explique como ler e como escrever o 6 assim.',
      lambda: int('1000', 2),
      lambda: int('1101', 2),
      lambda: next(s for s in ('110', '101', '111', '11') if int(s, 2) == 6))
itens('Sem calculadora, mostre que 999 × 1.001 + 1 é o quadrado de um número inteiro. A regra vale para '
      'outros pares como esse?',
      lambda: sum(1001 for _ in range(999)),
      lambda: isqrt(999 * 1001 + 1),
      lambda: isqrt(57 * 59 + 1))
itens('Um pedido de 100 peças sai só em caixas de 9 e caixas de 7, todas cheias. De quantos jeitos dá para '
      'montar? Mostre que não há outros.',
      lambda: tirar(100 - 9, 7)[0],
      lambda: max(a for a in range(12) if (100 - 9 * a) % 7 == 0),
      lambda: sum(9 * a + 7 * b == 100 for a, b in product(range(12), range(15))))
itens('Hoje é quarta-feira. Que dia da semana será daqui a 1.000.000 de dias? Explique sem fazer a divisão '
      'grande.',
      lambda: tirar(1000, 7)[1],
      lambda: pow(10, 6, 7),
      lambda: ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'][(datetime(2026, 1, 7) + timedelta(days=10 ** 6)).weekday()])
itens('Um número deixa resto 2 na divisão por 5 e resto 3 na divisão por 7. Qual é o menor? E quais são os '
      'seguintes? Justifique.',
      lambda: next(n for n in count(1) if n % 5 == 2 and n % 7 == 3),
      lambda: (lambda a: a[1] - a[0])([n for n in range(200) if n % 5 == 2 and n % 7 == 3]),
      lambda: [n for n in range(200) if n % 5 == 2 and n % 7 == 3][1])
itens('Nenhum quadrado perfeito deixa resto 2 ou 3 na divisão por 4. Mostre por quê e use isso para decidir '
      'se 2.027 é a soma de dois quadrados.',
      lambda: tirar(7 * 7, 4)[1],
      lambda: (set(range(4)) - {(a * a + b * b) % 4 for a, b in product(range(8), repeat=2)}).pop(),
      lambda: 'Sim' if any(isqrt(2027 - a * a) ** 2 == 2027 - a * a for a in range(46)) else 'Não')
itens('Multiplique 1 × 2 × 3 × … × 30. Em quantos zeros termina o resultado? Explique sem fazer a conta.',
      lambda: len(range(5, 31, 5)),
      lambda: next(k for k in count(1) if 5 ** (k + 1) > 25),
      lambda: next(k for k in count() if factorial(30) % 10 ** (k + 1)))
itens('Ponha em ordem, na reta: raiz de 2, raiz de 3, 1,4 e 1,5. Explique como comparar sem calculadora.',
      lambda: Fraction(3, 2) * Fraction(3, 2),
      lambda: min({'1,4': 1.4, 'raiz de 2': 2 ** 0.5, '1,5': 1.5, 'raiz de 3': 3 ** 0.5}.items(), key=lambda x: x[1])[0],
      lambda: next(t for t, v in {'1,4': 1.4, '1,5': 1.5, '1,8': 1.8, '2': 2}.items() if 2 ** 0.5 < v < 3 ** 0.5))
itens('Numa reta, quais números inteiros ficam a menos de 5 passos do 3? Isso se escreve |x − 3| < 5. Quantos'
      ' são? Explique.',
      lambda: max(x for x in range(-20, 21) if abs(x - 3) < 5),
      lambda: min(x for x in range(-20, 21) if abs(x - 3) < 5),
      lambda: sum(abs(x - 3) < 5 for x in range(-20, 21)))
itens('Quanto dá 1/(1 × 2) + 1/(2 × 3) + 1/(3 × 4) + … + 1/(9 × 10)? Explique sem somar as nove frações.',
      lambda: next(t for t, v in {'1/2 − 1/3': Fraction(1, 2) - Fraction(1, 3), '1 − 1/3': 1 - Fraction(1, 3), '1/3 − 1/2': Fraction(1, 3) - Fraction(1, 2), '1/2 + 1/3': Fraction(1, 2) + Fraction(1, 3)}.items() if v == Fraction(1, 6)),
      lambda: sum(Fraction(1, n * (n + 1)) for n in range(1, 4)),
      lambda: sum(Fraction(1, n * (n + 1)) for n in range(1, 10)))
itens('Dois trens estão a 300 km um do outro. Eles vêm um contra o outro, a 70 e a 80 km por hora. Um pássaro'
      ' voa a 100 km por hora, indo e voltando entre eles, até os trens se encontrarem. Quanto o pássaro voa?'
      ' Explique.',
      lambda: 300 - ((300 - 80) - 70),
      lambda: next(Fraction(m, 60) for m in count() if Fraction(70 * m, 60) >= 300 - Fraction(80 * m, 60)),
      lambda: 100 * next(Fraction(m, 60) for m in count() if Fraction(70 * m, 60) >= 300 - Fraction(80 * m, 60)))
itens('Às 3 horas, os ponteiros do relógio formam 90°. Quantos minutos depois eles ficam um em cima do outro '
      'pela primeira vez? Explique.',
      lambda: Fraction(360, 60),
      lambda: Fraction(360, 60) - Fraction(360, 12 * 60),
      lambda: max(m for m in range(60) if 6 * m <= 90 + Fraction(m, 2)))
itens('O ano com 366 dias é o bissexto. Ele acontece quando o número do ano se divide por 4. Mas os anos que '
      'terminam em 00 só entram se o número se divide por 400. Quantos bissextos há de 2001 até 2100? '
      'Explique.',
      lambda: sum(a % 4 == 0 for a in range(2001, 2101)),
      lambda: 'Sim' if isleap(2100) else 'Não',
      lambda: sum(map(isleap, range(2001, 2101))))
itens('Você tem uma jarra de 5 litros e outra de 3 litros, sem marcas, e água à vontade. Como medir '
      'exatamente 4 litros? Explique cada passo.',
      lambda: jarras()[0],
      lambda: jarras()[1],
      lambda: jarras()[2])
itens('A cidade A tem 120.000 pessoas em 300 km². A cidade B tem 90.000 pessoas em 150 km². Qual tem mais '
      'gente por espaço? Explique por que o total de pessoas não basta.',
      lambda: tirar(120000, 300)[0],
      lambda: tirar(90000, 150)[0],
      lambda: 'A' if 120000 * 150 > 90000 * 300 else 'B')
itens('Uma engrenagem de 72 dentes gira outra de 48. As duas têm uma marca, e as marcas começam juntas. '
      'Depois de quantas voltas de cada uma as marcas se encontram de novo? Justifique.',
      lambda: next(d for d in count(1) if d % 72 == 0 and d % 48 == 0),
      lambda: next(v for v in count(1) if 72 * v % 48 == 0),
      lambda: next(v for v in count(1) if 48 * v % 72 == 0))
itens('Num piso de 12 por 18 quadradinhos, traça-se a diagonal de um canto ao outro. Quantos quadradinhos ela'
      ' atravessa? Explique.',
      lambda: diagonal(2, 3),
      lambda: sum(18 * a == 12 * b for a, b in product(range(12), range(18))),
      lambda: diagonal(12, 18))
itens('O lado de um quadrado foi medido: 10 cm, com erro de até 0,1 cm. Entre que valores pode estar a área? '
      'Explique por que o erro da área é maior.',
      lambda: min(Fraction(10) + e * Fraction(1, 10) for e in (-1, 1)),
      lambda: min((Fraction(10) + e * Fraction(1, 10)) ** 2 for e in (-1, 1)),
      lambda: max((Fraction(10) + e * Fraction(1, 10)) ** 2 for e in (-1, 1)))
itens('Uma melancia de 10 kg tem 99% de água. Depois de um tempo ao sol, ela fica com 98% de água. Quantos '
      'quilos ela pesa agora? Explique.',
      lambda: 10 - Fraction(99, 100) * 10,
      lambda: 100 - 98,
      lambda: next(p for p in (Fraction(k, 10) for k in range(1, 101)) if (p - Fraction(1, 10)) / p == Fraction(98, 100)))
itens('Um preço subiu 10% num mês e mais 10% no outro. Que desconto, de uma vez só, faz ele voltar ao valor '
      'do começo? Explique por que não é 20%.',
      lambda: (lambda p: p + p / 10)(Fraction(100) + 10),
      lambda: (lambda p: p + p / 10)(Fraction(100) + 10) - 100,
      lambda: min(('21%', '20%', '17%', '10%'), key=lambda t: abs(121 * (1 - Fraction(int(t[:-1]), 100)) - 100)))
itens('R$ 1.000 rendem 10% ao ano por 3 anos. Num banco, os juros são sempre sobre os R$ 1.000. No outro, são'
      ' sobre o total de cada ano. Quanto dá cada um e por que a diferença cresce?',
      lambda: 1000 + sum(Fraction(1000, 10) for _ in range(3)),
      lambda: 1000 * Fraction(11, 10) ** 3,
      lambda: 'O segundo banco')
itens('Dois remédios foram testados. A curou 9 de 10 jovens e 30 de 90 idosos. B curou 80 de 90 jovens e 3 de'
      ' 10 idosos. Qual vai melhor em cada grupo? E no total? Explique o que acontece.',
      lambda: 'A' if Fraction(9, 10) > Fraction(80, 90) else 'B',
      lambda: 100 * Fraction(9 + 30, 10 + 90),
      lambda: 100 * Fraction(80 + 3, 90 + 10))
itens('Entre os retângulos de área 36 m², qual tem o menor contorno? Explique por que nenhum outro ganha dele.',
      lambda: sum((4, 9, 4, 9)),
      lambda: min(2 * (a + Fraction(36, a)) for a in range(1, 37)),
      lambda: min(2 * (a + Fraction(100, a)) for a in range(1, 101)))
itens('Ligue os meios dos lados de um quadrado de área 64 cm². Aparece um quadrado menor. Faça o mesmo com '
      'ele, e de novo. Qual é a área depois de 5 vezes? Explique.',
      lambda: dentro(1),
      lambda: dentro(2),
      lambda: dentro(5))
itens('Num quadrado de lado 10 cm, trace dois quartos de círculo de raio 10, com centro em cantos opostos. '
      'Eles se cruzam e formam uma folha. Com π = 3,14, qual é a área da folha? Explique.',
      lambda: Fraction(314, 100) * 10 * 10 / 4,
      lambda: 2 * Fraction(314, 100) * 10 * 10 / 4,
      lambda: folha_do_quadrado())
itens('Um ponto dentro de um retângulo foi ligado aos quatro cantos. Os triângulos de cima, da direita e de '
      'baixo têm áreas 6, 9 e 10. Qual é a área do da esquerda? Justifique.',
      lambda: 6 + 10,
      lambda: next(e for e in count() if e + 9 == 6 + 10),
      lambda: sum((6, 9, 10, next(e for e in count() if e + 9 == 6 + 10))))
itens('Três notas da turma A são 6, 7 e 8. As da turma B são 4, 7 e 10. As duas têm média 7. Como medir qual '
      'turma é mais espalhada? Explique.',
      lambda: sum((x - 7) ** 2 for x in (6, 7, 8)),
      lambda: sum((x - 7) ** 2 for x in (4, 7, 10)),
      lambda: 'A' if sum((x - 7) ** 2 for x in (6, 7, 8)) > sum((x - 7) ** 2 for x in (4, 7, 10)) else 'B')
itens('Você vai até uma cidade a 120 km, a 60 km por hora, e volta a 40 km por hora. Qual é a velocidade '
      'média da viagem inteira? Explique por que não é 50.',
      lambda: tirar(120, 60)[0],
      lambda: tirar(120, 40)[0],
      lambda: Fraction(120 + 120, 120 // 60 + 120 // 40))
itens('Um grupo de valores tem média 10 e desvio-padrão 2, que mede o quanto eles se espalham. Some 3 a todos'
      ' e depois dobre todos. O que acontece com a média e com o desvio? Justifique.',
      lambda: mean(2 * (x + 3) for x in (8, 12)),
      lambda: 'Não' if pstdev([8, 12]) == pstdev([11, 15]) else 'Sim',
      lambda: pstdev([2 * (x + 3) for x in (8, 12)]))
itens('De 100 pessoas, 50 leem jornal, 40 ouvem rádio e 30 veem TV. Fazem os dois: 20 jornal e rádio, 15 '
      'jornal e TV, 10 rádio e TV. E 5 fazem os três. Quantas não fazem nenhum? Explique.',
      lambda: 20 + 15 + 10,
      lambda: grupos(),
      lambda: 100 - grupos())
itens('De 1 até 1.000, quantos números se dividem por 3 ou por 5? Explique por que somar as duas listas não '
      'basta.',
      lambda: sum(n % 3 == 0 for n in range(1, 1001)),
      lambda: sum(n % 3 == 0 and n % 5 == 0 for n in range(1, 1001)),
      lambda: sum(n % 3 == 0 or n % 5 == 0 for n in range(1, 1001)))
itens('De 100 pessoas, 80 têm celular, 75 têm carro, 70 têm casa e 85 têm emprego. Quantas, no mínimo, têm as'
      ' quatro coisas? Prove.',
      lambda: 100 - 80,
      lambda: sum(100 - x for x in (80, 75, 70, 85)),
      lambda: reduce(lambda a, b: max(0, a + b - 100), (80, 75, 70, 85)))
itens('De quantos jeitos 5 pessoas podem se sentar numa mesa redonda? Girar a mesa inteira não conta como '
      'outro jeito. Justifique.',
      lambda: len(list(permutations(range(5)))),
      lambda: len({p[k:] + p[:k] for p in [tuple(range(5))] for k in range(5)}),
      lambda: len({p[p.index(0):] + p[:p.index(0)] for p in permutations(range(5))}))
itens('Uma pizza pode levar de 0 a 6 coberturas diferentes, à sua escolha. Quantas pizzas têm pelo menos duas'
      ' coberturas? Explique.',
      lambda: len((0, 1)),
      lambda: len(list(product((0, 1), repeat=6))),
      lambda: sum(sum(p) >= 2 for p in product((0, 1), repeat=6)))
itens('Há duas linhas paralelas. Numa há 7 pontos e na outra, 5. Quantos triângulos têm os três cantos nesses'
      ' pontos? Explique.',
      lambda: triangulos_entre(7, 5, 2),
      lambda: triangulos_entre(7, 5, 1),
      lambda: triangulos_entre(7, 5, 1) + triangulos_entre(7, 5, 2))
itens('Mostre que, entre 5 números inteiros quaisquer, sempre há dois com diferença múltipla de 4.',
      lambda: len({n % 4 for n in range(100)}),
      lambda: next(f'{a} e {b}' for a, b in combinations((3, 8, 13, 18, 22), 2) if (b - a) % 4 == 0),
      lambda: 'Sim' if all(any((b - a) % 4 == 0 for a, b in combinations(q, 2)) for q in combinations(range(8), 4)) else 'Não')
itens('Numa festa com 10 pessoas, algumas são amigas entre si. A amizade vale para os dois lados. Mostre que '
      'há duas pessoas com o mesmo número de amigos na festa.',
      lambda: max(len([b for b in range(10) if b != a]) for a in range(10)),
      lambda: 'Sim' if any(festa((0, 9) + g) for g in combinations_with_replacement(range(10), 8)) else 'Não',
      lambda: max(len(set(g)) for g in combinations_with_replacement(range(10), 10) if festa(g)))
itens('Num quadrado de lado 2, marcam-se 5 pontos, onde você quiser. Mostre que dois deles ficam a uma '
      'distância de no máximo raiz de 2.',
      lambda: len(list(product(range(2), repeat=2))),
      lambda: caixa_mais_cheia(5, 4),
      lambda: 1 ** 2 + 1 ** 2)
itens('São 4 cartas e 4 envelopes, um para cada carta. De quantos jeitos dá para pôr todas as cartas em '
      'envelopes errados? Explique.',
      lambda: len(list(permutations(range(4)))),
      lambda: sum(all(p[k] != k for k in range(3)) for p in permutations(range(3))),
      lambda: sum(all(p[k] != k for k in range(4)) for p in permutations(range(4))))
itens('Quantos números de 4 algarismos têm soma dos algarismos igual a 4? Explique como contar sem esquecer '
      'nenhum.',
      lambda: sum(sum(map(int, str(n))) == 4 for n in range(4000, 5000)),
      lambda: sum(sum(map(int, str(n))) == 4 for n in range(3000, 4000)),
      lambda: sum(sum(map(int, str(n))) == 4 for n in range(1000, 10000)))
itens('Você sobe uma escada de 10 degraus, 1 ou 2 por vez. De quantos jeitos dá para chegar ao topo? Explique'
      ' a regra.',
      lambda: escada(3),
      lambda: escada(4),
      lambda: escada(10))
itens('O desenho de uma casinha tem 5 cantos e 8 linhas. Dá para passar por todas as linhas uma vez só, sem '
      'parar? Explique por onde começar.',
      lambda: sum(sum(c in l for l in CASINHA) % 2 for c in 'ABCDE'),
      lambda: 'Sim' if any(traco(c) for c in 'ABCDE') else 'Não',
      lambda: 'Sim' if any(c in traco(c) for c in 'ABCDE') else 'Não')
itens('Num quadriculado de 4 por 4, você anda só para a direita e para cima, de um canto ao outro, sem passar'
      ' acima da diagonal. Quantos caminhos há? Explique.',
      lambda: sem_cruzar(2),
      lambda: sem_cruzar(3),
      lambda: sem_cruzar(4))
itens('Qual é o último algarismo de 7²⁰²⁶? Explique sem fazer a conta inteira.',
      lambda: next(k for k in count(1) if pow(7, 1 + k, 10) == 7),
      lambda: tirar(2026, 4)[1],
      lambda: pow(7, 2026, 10))
itens('Comece com 6. Se o número é par, divida por 2. Se é ímpar, multiplique por 3 e some 1. Repita. Qual é '
      'o 30º número da lista? Explique.',
      lambda: lista_do_seis()[2],
      lambda: (lambda s: s.index(4, s.index(4) + 1) - s.index(4))(lista_do_seis()),
      lambda: lista_do_seis()[29])
itens('1 ÷ 7 dá 0,142857142857… Qual é o 100º algarismo depois da vírgula? Explique.',
      lambda: next(k for k in count(1) if 10 ** k % 7 == 1),
      lambda: tirar(100, 6)[1],
      lambda: 10 ** 100 // 7 % 10)
itens('Num círculo com 12 pontos, você pula sempre a mesma quantidade de pontos até voltar ao começo. Com que'
      ' pulos você passa pelos 12 pontos? Explique.',
      lambda: next(k for k in count(1) if 3 * k % 12 == 0),
      lambda: next(k for k in count(1) if 8 * k % 12 == 0),
      lambda: next(k for k in count(1) if 5 * k % 12 == 0))
itens('Resolva: a raiz quadrada de x + 6 é igual a x. Explique por que uma das contas não serve.',
      lambda: max(x for x in range(-20, 21) if x * x - x - 6 == 0),
      lambda: 'Sim' if (-2 + 6) ** 0.5 == -2 else 'Não',
      lambda: sum(x >= -6 and (x + 6) ** 0.5 == x for x in range(-20, 21)))
itens('Em quantos pontos a reta y = 2x + k encontra a curva y = x²? Mostre como isso depende de k.',
      lambda: sum(x * x == 2 * x for x in range(-20, 21)),
      lambda: next(k for k in range(-9, 10) if 2 * 2 + 4 * k == 0),
      lambda: next(x for x in range(-20, 21) if x * x == 2 * x - 1))
itens('Um bolo usa 2 ovos e 1 kg de farinha e dá R$ 30 de lucro. Uma torta usa 1 ovo e 2 kg de farinha e dá '
      'R$ 40. Há 8 ovos e 10 kg de farinha. Que quantidade de cada dá o maior lucro? Justifique.',
      lambda: max(b for b in range(20) if 2 * b <= 8 and b <= 10),
      lambda: max(t for t in range(20) if 2 * 2 + t <= 8 and 2 + 2 * t <= 10),
      lambda: max(30 * b + 40 * t for b, t in product(range(11), repeat=2) if 2 * b + t <= 8 and b + 2 * t <= 10))
itens('O que é maior: 2 elevado a 30 ou 1 bilhão? Explique sem calcular 2³⁰ por inteiro.',
      lambda: len(list(product((0, 1), repeat=10))),
      lambda: '2³⁰' if 2 ** 30 > 10 ** 9 else '1 bilhão',
      lambda: len(str(2 ** 30)))
itens('O logaritmo diz a que número elevar o 10. Se log 2 é perto de 0,3, quanto valem log 8, log 5 e log '
      '500? Explique.',
      lambda: round(log10(8), 1),
      lambda: round(log10(5), 1),
      lambda: round(log10(500), 1))
itens('Escreva 1 ÷ (raiz de 5 − 2) sem raiz embaixo. Explique por que isso funciona.',
      lambda: round((5 ** 0.5 - 2) * (5 ** 0.5 + 2), 9),
      lambda: next(t for t, v in {'√5 + 2': 5 ** 0.5 + 2, '√5 − 2': 5 ** 0.5 - 2, '1': 1, '√3': 3 ** 0.5}.items() if abs(v - 1 / (5 ** 0.5 - 2)) < 1e-9),
      lambda: int(1 / (5 ** 0.5 - 2)))
itens('Uma bola é jogada para cima. A altura, em metros, é 20t − 5t², com t em segundos. Qual é a altura '
      'máxima e quando ela acontece? Justifique.',
      lambda: next(t for t in count(1) if 20 * t - 5 * t * t == 0),
      lambda: max(range(5), key=lambda t: 20 * t - 5 * t * t),
      lambda: max(20 * Fraction(t, 100) - 5 * Fraction(t, 100) ** 2 for t in range(401)))
itens('A altura de uma cabine na roda-gigante é 8 + 6 × sen(πt ÷ 10), em metros, com t em segundos. Qual é a '
      'maior altura, qual é a menor e quanto dura uma volta? Explique.',
      lambda: round(max(8 + 6 * sin(pi * t / 10) for t in range(40)), 9),
      lambda: round(min(8 + 6 * sin(pi * t / 10) for t in range(40)), 9),
      lambda: next(v for v in count(1) if all(abs(sin(pi * (t + v) / 10) - sin(pi * t / 10)) < 1e-9 for t in range(40))))
itens('Um remédio de 80 mg cai pela metade no corpo a cada 4 horas. Quanto há depois de 8 horas? Ele chega a '
      'zero? Explique com uma conta.',
      lambda: 80 * Fraction(1, 2) ** (8 // 4),
      lambda: next(4 * k for k in count() if Fraction(80, 2 ** k) == 5),
      lambda: 'Sim' if any(Fraction(80, 2 ** k) == 0 for k in range(200)) else 'Não')
itens('Resolva x³ − 7x² + 14x − 8 = 0. Explique como uma solução ajuda a achar as outras.',
      lambda: 1 ** 3 - 7 * 1 ** 2 + 14 * 1 - 8,
      lambda: max(x for x in range(-9, 10) if x ** 3 - 7 * x * x + 14 * x - 8 == 0),
      lambda: (lambda r: r[0] * r[1] * r[2])([x for x in range(-9, 10) if x ** 3 - 7 * x * x + 14 * x - 8 == 0]))
itens('Na equação x² − 5x + 3 = 0, quanto dá a soma dos quadrados das soluções? Explique sem achar as soluções.',
      lambda: round(sum((5 + s * 13 ** 0.5) / 2 for s in (-1, 1)), 9),
      lambda: round((5 + 13 ** 0.5) / 2 * (5 - 13 ** 0.5) / 2, 9),
      lambda: round(sum(((5 + s * 13 ** 0.5) / 2) ** 2 for s in (-1, 1)), 9))
itens('Um polinômio P dá 4 quando x = 1 e dá 7 quando x = 2. Qual é o resto da divisão de P por (x − 1)(x − '
      '2)? Justifique.',
      lambda: next(a + b for a, b in product(range(-9, 10), repeat=2) if a + b == 4 and 2 * a + b == 7),
      lambda: next(a for a, b in product(range(-9, 10), repeat=2) if a + b == 4 and 2 * a + b == 7),
      lambda: next(10 * a + b for a, b in product(range(-9, 10), repeat=2) if a + b == 4 and 2 * a + b == 7))
itens('Dois lados de um triângulo medem 3 e 8. O terceiro lado muda com o ângulo entre eles. Compare 60°, 90°'
      ' e um ângulo maior que 90°. Explique.',
      lambda: round(hypot(3 - 0, 8 - 0) ** 2, 9),
      lambda: round(hypot(3 * cos(pi / 3) - 8, 3 * sin(pi / 3)), 9),
      lambda: 'maior que 73' if all(hypot(3 * cos(g * pi / 180) - 8, 3 * sin(g * pi / 180)) ** 2 > 73 for g in range(91, 180)) else 'menor que 73')
itens('Um copo em forma de cone tem 200 mL e está cheio só até a metade da altura. Quantos mL há nele? '
      'Explique por que não é metade.',
      lambda: 1 / Fraction(1, 2),
      lambda: round(1 / fatias_do_cone(0.5), 1),
      lambda: round(200 * fatias_do_cone(0.5), 1))


def respostas_certas():
    """As de escolha vêm do banco. As respostas curtas das perguntas abertas vivem só no jogo."""
    raiz = Path(__file__).resolve().parents[5]
    ler = '''
      const { readFileSync } = require('node:fs'), { runInNewContext } = require('node:vm'), r = {}
      for (const n of ['basico', 'intermediario', 'avancado']) {
        const [dados] = readFileSync(process.argv[1] + n + '/mapa.js', 'utf8').split('\\nconst get')
        for (const d of Object.values(runInNewContext(dados + ';data')))
          if (d.n?.itens) r[d.q] = d.n.itens.map((x) => x.r)
      }
      console.log(JSON.stringify(r))'''
    jogo = str(raiz / 'packages/community-kids/public/mat-construtor/realizador-')
    abertas = json.loads(subprocess.run(['node', '-e', ler, jogo], capture_output=True, check=True).stdout)
    banco = raiz / 'docs/aulas-interativas/realizador/bibliotecas/matematica-olimpica/banco-autoral.json'
    escolha = {q['prompt']: [q['answer']] for q in json.loads(banco.read_text(encoding='utf8')) if q['kind'] == 'choice'}
    return escolha | abertas


if __name__ == '__main__':
    # As de número são conferidas por ../conferir-editorial.py. Aqui entram as que ele não lê.
    certas, erros = respostas_certas(), 0
    for enunciado, partes in ITENS.items():
        for k, (parte, certa) in enumerate(zip(partes, certas[enunciado], strict=True)):
            valor = parte()
            if valor != certa if isinstance(certa, str) else abs(valor - certa) > 1e-9:
                erros += 1
                print('ERRO', enunciado, 'abc'[k], valor, certa)
    print(len(ITENS), 'enunciados,', erros, 'erros')
    raise SystemExit(erros > 0)
