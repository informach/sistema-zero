"""Os desenhos dos jogos do Construtor em diante que só existiam no mapa ou eram de uma pergunta antiga.

O aplicar.py põe cada desenho no manifesto (na etapa indicada) e no banco. A descrição diz o que se vê,
sem entregar a resposta.
"""
from math import cos, pi, sin


class Desenho:
    def __init__(self, descricao, largura=800, altura=440):
        self.dado = {'kind': 'illustration', 'title': 'Observe o desenho', 'description': descricao,
                     'width': largura, 'height': altura, 'elements': []}

    def por(self, **x):
        self.dado['elements'].append(x)
        return self

    def texto(self, cx, cy, s, tam=28, cor='ink'):
        """Texto centrado no ponto (o desenho só guarda o começo da linha)."""
        s = str(s)
        x = max(4, round(cx - len(s) * tam * 0.28, 1))
        return self.por(shape='text', origin=[x, round(cy + tam * 0.35, 1)], text=s, size=tam, color=cor)

    def ret(self, x, y, w, h, cor='teal', vazio=True):
        return self.por(shape='rect', origin=[x, y], width=w, height=h, color=cor, outline=vazio)

    def bola(self, x, y, r, cor='teal', vazio=False):
        return self.por(shape='circle', center=[x, y], radius=r, color=cor, outline=vazio)

    def pol(self, pontos, cor='teal', vazio=True):
        return self.por(shape='polygon', points=[[round(a, 1), round(b, 1)] for a, b in pontos], color=cor, outline=vazio)

    def linha(self, pontos, cor='ink', tracejada=False):
        return self.por(shape='line', points=[[round(a, 1), round(b, 1)] for a, b in pontos], color=cor, dashed=tracejada)

    def estrela(self, x, y, r=22, cor='amber'):
        return self.pol([(x + cos(-pi / 2 + i * pi / 5) * (r if i % 2 == 0 else r * .44),
                          y + sin(-pi / 2 + i * pi / 5) * (r if i % 2 == 0 else r * .44)) for i in range(10)], cor, False)


def fichas(descricao, filas):
    """Uma fila por ordem do número: (texto da ficha, quantas, cor)."""
    d = Desenho(descricao, 800, 60 + 100 * len(filas))
    for i, (rotulo, n, cor) in enumerate(filas):
        lado = min(92, 730 / n - 8)
        for j in range(n):
            x = 36 + j * (lado + 8)
            if rotulo == '1':
                d.bola(x + 26, 80 + i * 100, 20, cor)
            else:
                d.ret(round(x, 1), 48 + i * 100, round(lado, 1), 62, cor).texto(x + lado / 2, 79 + i * 100, rotulo, 26 if lado > 70 else 20)
    return d.dado


def regua(descricao, fim, fita=None, inicio=None):
    d = Desenho(descricao, 800, 300)
    passo = 720 / fim
    d.linha([(40, 190), (760, 190)])
    for i in range(fim + 1):
        x = 40 + i * passo
        d.linha([(x, 190), (x, 215)]).texto(x, 240, i, 24 if fim < 12 else 20)
    if fita:
        d.ret(round(40 + fita[0] * passo, 1), 110, round((fita[1] - fita[0]) * passo, 1), 56, 'teal', False)
    if inicio is not None:
        x = 40 + inicio * passo
        d.linha([(x, 95), (x, 186)], 'amber').texto(x + 130, 80, 'A fita começa aqui', 26, 'amber')
        d.texto(x + 105, 130, 'Fita de 8 cm', 26)
    return d.dado


def retangulo(descricao, w, h, baixo, lado, dentro=None):
    e = min(440 / w, 250 / h)
    d = Desenho(descricao, 800, round(h * e + 130))
    x, y = 400 - w * e / 2, 40
    d.ret(round(x, 1), y, round(w * e, 1), round(h * e, 1)).texto(400, y + h * e + 40, baixo, 30).texto(x + w * e + 60, y + h * e / 2, lado, 30)
    if dentro:
        d.texto(400, y + h * e / 2 - 18, dentro[0], 28).texto(400, y + h * e / 2 + 20, dentro[1], 28)
    return d.dado


def malha(descricao, linhas, colunas, cheias=(), fora=()):
    d = Desenho(descricao, 800, linhas * 62 + 60)
    x0 = 400 - colunas * 31
    for i in range(linhas):
        for j in range(colunas):
            if (i, j) not in fora:
                d.ret(x0 + j * 62, 30 + i * 62, 62, 62)
                if (i, j) in cheias:
                    d.ret(x0 + j * 62 + 6, 36 + i * 62, 50, 50, 'amber', False)
    return d.dado


def bloco(descricao, c, l, a):
    d = Desenho(descricao, 800, 470)
    x, y, w, h, p = 190, 130, 280, 250, 100
    d.pol([(x, y), (x + w, y), (x + w + p, y - 70), (x + p, y - 70)], 'blue')
    d.pol([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], 'teal')
    d.pol([(x + w, y), (x + w + p, y - 70), (x + w + p, y + h - 70), (x + w, y + h)], 'violet')
    return d.texto(x + w / 2, y + h + 38, f'{c} de comprimento', 28).texto(x - 95, y + h / 2, f'{a} de altura', 28).texto(x + w + p + 100, y + h / 2 - 20, f'{l} de largura', 28).dado


def pares(descricao, linhas, colunas, blocos=1, proibido=None):
    lado = 62
    d = Desenho(descricao, 800, linhas * lado + 110)
    largura = blocos * colunas * lado + (blocos - 1) * 90
    for b in range(blocos):
        x0 = 400 - largura / 2 + b * (colunas * lado + 90)
        for i in range(linhas):
            for j in range(colunas):
                d.ret(round(x0 + j * lado, 1), 70 + i * lado, lado, lado, 'teal' if b == 0 else 'violet')
                if proibido == (i, j):
                    d.linha([(x0 + j * lado + 12, 82 + i * lado), (x0 + (j + 1) * lado - 12, 58 + (i + 1) * lado)], 'red')
                    d.linha([(x0 + (j + 1) * lado - 12, 82 + i * lado), (x0 + j * lado + 12, 58 + (i + 1) * lado)], 'red')
        if blocos > 1:
            d.texto(x0 + colunas * lado / 2, 40, f'Cor {b + 1}', 28, 'teal' if b == 0 else 'violet')
    if proibido:
        x0 = 400 - largura / 2
        d.estrela(round(x0 - 36, 1), 70 + proibido[0] * lado + lado / 2).bola(round(x0 + proibido[1] * lado + lado / 2, 1), 42, 20, 'blue', True)
    return d.dado


def rede(descricao, casas, lado=96):
    mx = max(c[0] for c in casas) + 1
    my = max(c[1] for c in casas) + 1
    d = Desenho(descricao, 800, my * lado + 60)
    for x, y, r in casas:
        px, py = 400 - mx * lado / 2 + x * lado, 30 + y * lado
        d.ret(px, py, lado, lado).texto(px + lado / 2, py + lado / 2, r, 38)
    return d.dado


def colunas(descricao, rotulos, valores, escala, ate):
    d = Desenho(descricao, 800, 440)
    base, alto = 370, 310
    for v in range(0, ate + 1, escala):
        y = base - v * alto / ate
        d.linha([(90, y), (760, y)], 'ink', v > 0).texto(55, y, v, 24)
    passo = 660 / len(rotulos)
    for i, (r, v) in enumerate(zip(rotulos, valores)):
        x = 100 + i * passo + passo * .2
        d.ret(round(x, 1), round(base - v * alto / ate, 1), round(passo * .6, 1), round(v * alto / ate, 1), 'blue', False)
        d.texto(x + passo * .3, 405, r, 26)
    return d.dado


def venn(descricao, val):
    d = Desenho(descricao, 800, 560)
    d.bola(315, 210, 155, 'blue', True).bola(485, 210, 155, 'violet', True).bola(400, 350, 155, 'green', True)
    d.texto(180, 32, 'Futebol', 28, 'blue').texto(620, 32, 'Vôlei', 28, 'violet').texto(400, 532, 'Natação', 28, 'green')
    onde = {'a': (245, 170), 'b': (555, 170), 'c': (400, 440), 'ab': (400, 125), 'ac': (295, 305), 'bc': (505, 305), 'abc': (400, 255)}
    for k, (x, y) in onde.items():
        d.texto(x, y, val.get(k, '?'), 34)
    return d.dado


def magico(descricao, casas, estrela=None):
    d = Desenho(descricao, 800, 360)
    for i, v in enumerate(casas):
        x, y = 250 + i % 3 * 100, 30 + i // 3 * 100
        d.ret(x, y, 100, 100)
        if v is not None:
            d.texto(x + 50, y + 50, v, 38)
        elif i == estrela:
            d.estrela(x + 50, y + 50, 30)
    return d.dado


def torres(descricao, alturas, titulo):
    """Vista de cima: cada casa diz a altura da torre; a fila de baixo é a da frente."""
    d = Desenho(descricao, 800, 330)
    n = len(alturas[0])
    d.texto(400, 32, titulo, 28)
    for i, fila in enumerate(alturas):
        for j, a in enumerate(fila):
            x, y = 400 - n * 50 + j * 100, 60 + i * 100
            d.ret(x, y, 100, 100).texto(x + 50, y + 50, a, 38)
    return d.texto(400, 60 + len(alturas) * 100 + 30, 'Frente', 26, 'blue').dado


def pontos(descricao, lista, horizontal, vertical):
    d = Desenho(descricao, 800, 440)
    d.linha([(90, 40), (90, 370), (760, 370)]).texto(425, 410, horizontal, 26).texto(150, 25, vertical, 26)
    for x, y in lista:
        d.bola(90 + x * 60, 370 - y * 30, 11, 'blue')
    return d.dado


def cubinhos(descricao, casas):
    """Cubinhos em perspectiva: (coluna, fila de trás, altura); desenha de trás para a frente."""
    d = Desenho(descricao, 800, 330)
    l = 80
    for grupo, x0 in casas:
        for c, f, a in sorted(grupo, key=lambda k: (-k[1], k[2], k[0])):
            x, y = x0 + c * l + f * 36, 210 - a * l - f * 28
            d.pol([(x, y), (x + l, y), (x + l + 36, y - 28), (x + 36, y - 28)], 'paper', False).pol([(x, y), (x + l, y), (x + l + 36, y - 28), (x + 36, y - 28)], 'blue')
            d.ret(x, y, l, l, 'paper', False).ret(x, y, l, l, 'teal')
            d.pol([(x + l, y), (x + l + 36, y - 28), (x + l + 36, y + l - 28), (x + l, y + l)], 'paper', False).pol([(x + l, y), (x + l + 36, y - 28), (x + l + 36, y + l - 28), (x + l, y + l)], 'violet')
    return d


def roletas():
    d = Desenho('Duas roletas iguais. Cada uma está dividida em 3 partes do mesmo tamanho, com os números 1, 2 e 3.', 800, 340)
    for cx in (230, 570):
        d.bola(cx, 170, 130, 'teal', True)
        for i in range(3):
            t = -pi / 2 + i * 2 * pi / 3
            d.linha([(cx, 170), (cx + 130 * cos(t), 170 + 130 * sin(t))], 'teal')
            m = t + pi / 3
            d.texto(cx + 75 * cos(m), 170 + 75 * sin(m), i + 1, 40)
        d.pol([(cx - 14, 14), (cx + 14, 14), (cx, 44)], 'amber', False)
    return d.dado


def piramide():
    d = Desenho('Um molde aberto: um quadrado no meio e um triângulo saindo de cada lado dele.', 800, 440)
    a, b, c, e = (330, 150), (470, 150), (470, 290), (330, 290)
    d.pol([a, b, c, e], 'blue').pol([a, b, (400, 25)]).pol([b, c, (595, 220)]).pol([c, e, (400, 415)]).pol([e, a, (205, 220)])
    return d.dado


def prisma():
    d = Desenho('Um prisma deitado: um triângulo na frente, outro igual atrás e três linhas ligando os cantos. As linhas de trás estão tracejadas.', 800, 360)
    f, t = [(180, 290), (360, 290), (270, 130)], [(430, 230), (610, 230), (520, 70)]
    d.pol(f, 'teal').linha([t[1], t[2]], 'teal').linha([f[1], t[1]], 'teal').linha([f[2], t[2]], 'teal')
    return d.linha([t[2], t[0], t[1]], 'violet', True).linha([f[0], t[0]], 'violet', True).dado


def ramos():
    d = Desenho('Tabela de ramos e folhas. Dezena 1: unidades 2, 5 e 8. Dezena 2: unidades 0, 3 e 7. Dezena 3: unidades 1, 4 e 6.', 800, 330)
    d.texto(270, 40, 'Dezena', 28, 'blue').texto(490, 40, 'Unidades', 28, 'violet').linha([(360, 20), (360, 310)])
    for i, (r, folhas) in enumerate([(1, [2, 5, 8]), (2, [0, 3, 7]), (3, [1, 4, 6])]):
        d.texto(270, 110 + i * 80, r, 38, 'blue')
        for j, x in enumerate(folhas):
            d.texto(420 + j * 80, 110 + i * 80, x, 38)
    return d.dado


def caixa():
    x = lambda v: 60 + (v - 10) * 13.6
    d = Desenho('Diagrama de caixa das notas, com um eixo de 10 a 60. A linha começa em 10, a caixa começa em 20, a marca do meio está em 30, a caixa termina em 45 e a linha termina em 60.', 800, 300)
    d.linha([(x(10), 230), (x(60), 230)])
    for v in range(10, 61, 5):
        d.linha([(x(v), 230), (x(v), 245)])
        if v % 10 == 0:
            d.texto(x(v), 270, v, 24)
    d.linha([(x(10), 120), (x(20), 120)], 'teal').linha([(x(45), 120), (x(60), 120)], 'teal').ret(round(x(20), 1), 70, round(x(45) - x(20), 1), 100)
    return d.linha([(x(30), 70), (x(30), 170)], 'amber').dado


def inclinado():
    d = Desenho('Malha de quadradinhos de 1 cm². O quadrado inclinado tem os cantos nos pontos (4, 0), (7, 4), (3, 7) e (0, 3) de um quadrado de 7 por 7.', 800, 460)
    x = lambda v: 225 + v * 50
    y = lambda v: 40 + v * 50
    for i in range(8):
        d.linha([(x(0), y(i)), (x(7), y(i))], 'teal', True).linha([(x(i), y(0)), (x(i), y(7))], 'teal', True)
    return d.pol([(x(4), y(0)), (x(7), y(4)), (x(3), y(7)), (x(0), y(3))], 'violet').dado


def casa():
    d = Desenho('Uma figura de 5 lados, como uma casinha: o chão, duas paredes em pé e um telhado de duas partes que se encontram em cima.', 800, 380)
    return d.pol([(270, 340), (530, 340), (530, 170), (400, 50), (270, 170)]).dado


_vista = cubinhos('Duas construções. A da esquerda tem 2 cubinhos lado a lado. A da direita tem 2 cubinhos lado a lado e mais uma fila igual atrás.',
                  [([(0, 0, 0), (1, 0, 0)], 110), ([(0, 0, 0), (1, 0, 0), (0, 1, 0), (1, 1, 0)], 470)])

# chave do jogo -> {etapa: desenho}
DESENHOS = {
    'mo.construtor.decimal.basic.2': {'resolver': fichas('4 fichas de mil, 3 fichas de dez e 2 fichas de um.', [('1000', 4, 'violet'), ('10', 3, 'blue'), ('1', 2, 'amber')])},
    'mo.construtor.decimal.basic.3': {'resolver': fichas('3 fichas de dez mil, 4 fichas de mil, 5 fichas de dez e 2 fichas de um.', [('10 mil', 3, 'red'), ('1000', 4, 'violet'), ('10', 5, 'blue'), ('1', 2, 'amber')])},
    'mo.construtor.decimal.basic.4': {'resolver': fichas('2 fichas de mil, 13 fichas de cem e 5 fichas de um.', [('1000', 2, 'violet'), ('100', 13, 'teal'), ('1', 5, 'amber')])},
    'mo.construtor.regua.basic.1': {'resolver': regua('Régua de 0 a 10. A fita vai da marca 3 até a marca 9.', 10, (3, 9))},
    'mo.construtor.regua.basic.2': {'resolver': regua('Régua de 0 a 8. A fita vai da marca 2 até a marca 7.', 8, (2, 7))},
    'mo.construtor.regua.basic.3': {'resolver': regua('Régua de 0 a 16. A fita começa na marca 7 e termina no meio do espaço entre o 15 e o 16.', 16, (7, 15.5))},
    'mo.construtor.regua.basic.4': {'resolver': regua('Régua de 0 a 16. Uma seta marca o 5, onde começa a fita de 8 cm.', 16, None, 5)},
    'mo.construtor.perimetro.basic.1': {'resolver': retangulo('Um cartão com 5 cm de largura e 2 cm de altura.', 5, 2, '5 cm', '2 cm')},
    'mo.construtor.perimetro.basic.2': {'resolver': retangulo('Um cartão quadrado com 3 cm em cada lado.', 3, 3, '3 cm', '3 cm')},
    'mo.construtor.perimetro.basic.3': {'resolver': retangulo('Um cartão com 5 cm de largura e 3 cm de altura.', 5, 3, '5 cm', '3 cm')},
    'mo.construtor.perimetro.basic.4': {'resolver': retangulo('Um quadrado com contorno de 20 cm. A medida dos lados está com uma interrogação.', 3, 3, '? cm', '? cm', ('Contorno', '20 cm'))},
    'mo.construtor.area.basic.2': {'resolver': malha('Um chão com 3 fileiras de 5 quadradinhos.', 3, 5)},
    'mo.construtor.area.basic.3': {'resolver': malha('Um chão com 4 fileiras de 6 quadradinhos. O tapete cobre 5 quadradinhos da fileira de cima.', 4, 6, [(0, j) for j in range(5)])},
    'mo.construtor.area.basic.4': {'resolver': malha('Um chão de 5 fileiras com 5 quadradinhos, sem o canto de cima à direita, de 2 fileiras com 2.', 5, 5, (), [(0, 3), (0, 4), (1, 3), (1, 4)])},
    'mo.construtor.cubos.basic.3': {'resolver': bloco('Um bloco com 4 cubinhos de comprimento, 2 de largura e 3 de altura.', 4, 2, 3)},
    'mo.construtor.contagem.basic.2': {'resolver': pares('Duas tabelas, uma para cada cor. Cada tabela tem 3 linhas, uma por símbolo, e 3 colunas, uma por moldura.', 3, 3, 2)},
    'mo.construtor.contagem.basic.3': {'resolver': roletas()},
    'mo.construtor.contagem.basic.4': {'resolver': pares('Tabela com 5 linhas, uma por símbolo, e 4 colunas, uma por moldura. A casa da estrela com a moldura redonda está riscada.', 5, 4, 1, (0, 0))},
    'mo.construtor.oficina-pecas.basic': {'resolver': rede('Molde de cubo em forma de cruz. Na fileira do meio estão 4, 1, 2 e 3. O 5 fica em cima do 1, e o 6, embaixo do 1.', [(1, 0, 5), (0, 1, 4), (1, 1, 1), (2, 1, 2), (3, 1, 3), (1, 2, 6)])},
    'mo.construtor.oficina-pecas.intermediate': {'novo-caso': _vista.dado},
    'mo.construtor.oficina-pecas.advanced': {'resolver': piramide(), 'novo-caso': prisma()},
    'mo.construtor.poligonos.intermediate.2': {'resolver': casa()},
    'mo.inventor.cubos.basic.2': {'resolver': torres('Vista de cima das torres. Atrás, da esquerda para a direita: 2, 2 e 1 cubinhos. Na frente: 2, 1 e 1.', [[2, 2, 1], [2, 1, 1]], 'Quantos cubinhos há em cada torre')},
    'mo.inventor.cubos.basic.3': {'resolver': torres('Vista de cima das torres. Atrás, da esquerda para a direita: 1, 2 e 3. Na frente: 3, 1 e 1.', [[1, 2, 3], [3, 1, 1]], 'Vista de cima')},
    'mo.inventor.dados.basic.1': {'resolver': colunas('Gráfico de colunas dos livros lidos, com linhas de 5 em 5 até 40. A turma A chega ao 20, a B ao 35, a C ao 10 e a D ao 25.', ['A', 'B', 'C', 'D'], [20, 35, 10, 25], 5, 40)},
    'mo.inventor.dados.basic.2': {'resolver': colunas('Gráfico de colunas da temperatura, com linhas de 5 em 5 até 40. Segunda chega a 25, terça a 30, quarta a 15, quinta a 35 e sexta a 20.', ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'], [25, 30, 15, 35, 20], 5, 40)},
    'mo.inventor.quadrados-magicos.basic.1': {'resolver': magico('Quadrado de 3 por 3. Na primeira linha estão 8, 1 e uma casa com estrela. Na segunda, 3, 5 e 7. Na terceira, 4, 9 e 2.', [8, 1, None, 3, 5, 7, 4, 9, 2], 2)},
    'mo.inventor.quadrados-magicos.basic.2': {'resolver': magico('Quadrado de 3 por 3. O 9 está no canto de cima à esquerda, o 6 no centro e a estrela no canto de baixo à direita. As outras casas estão vazias.', [9, None, None, None, 6, None, None, None, None], 8)},
    'mo.inventor.quadrados-magicos.basic.3': {'resolver': magico('Quadrado de 3 por 3. Na primeira linha estão 10, 3 e uma casa vazia. Na segunda, o 9 está na última casa. A estrela fica no canto de baixo à direita.', [10, 3, None, None, None, 9, None, None, None], 8)},
    'mo.inventor.quadrados-magicos.basic.4': {'resolver': magico('Quadrado de 3 por 3. Na primeira linha estão 11, 4 e 9. A estrela está embaixo do 11, e o 7, embaixo da estrela.', [11, 4, 9, None, None, None, 7, None, None], 3)},
    'mo.inventor.conjuntos.basic.4': {'resolver': venn('Três círculos que se cruzam. Só futebol: 6. Só vôlei: 4. Só natação: 5. Futebol e vôlei: 3. Futebol e natação: 2. Vôlei e natação: 1. Os três: 2.', dict(a=6, b=4, c=5, ab=3, ac=2, bc=1, abc=2))},
    'mo.inventor.operacoes.basic.1': {'resolver': venn('Três círculos que se cruzam. Só futebol: 4. Só vôlei: 6. Só natação: 3. Futebol e vôlei: 2. Futebol e natação: 3. Vôlei e natação: 1. Os três: 1.', dict(a=4, b=6, c=3, ab=2, ac=3, bc=1, abc=1))},
    'mo.inventor.operacoes.basic.2': {'resolver': venn('Três círculos que se cruzam. Só futebol: 5. Só vôlei: 6. Só natação está com uma interrogação. Futebol e vôlei: 3. Futebol e natação: 2. Vôlei e natação: 1. Os três: 2.', dict(a=5, b=6, ab=3, ac=2, bc=1, abc=2))},
    'mo.inventor.oficina-pecas.basic': {'resolver': rede('Molde de cubo. Na fileira do meio estão 2, 3, 4 e 5. O 1 fica em cima do 2, e o 6, embaixo do 4.', [(0, 0, 1), (0, 1, 2), (1, 1, 3), (2, 1, 4), (3, 1, 5), (2, 2, 6)])},
    'mo.inventor.area.intermediate.4': {'resolver': inclinado()},
    'mo.arquiteto.cubos.basic.1': {'resolver': rede('Molde de cubo. Na fileira do meio estão B, C, D e E. O A fica em cima do C, e o F, embaixo do C.', [(1, 0, 'A'), (0, 1, 'B'), (1, 1, 'C'), (2, 1, 'D'), (3, 1, 'E'), (1, 2, 'F')])},
    'mo.visionario.funcao.intermediate.4': {'resolver': pontos('Gráfico de pontos. Na horizontal, a idade do carro. Na vertical, o preço. Da esquerda para a direita, os pontos vão ficando mais baixos.', [(1, 10), (2, 9), (2.6, 9.6), (3.4, 8), (4.2, 7.4), (5, 7.6), (5.8, 6), (6.7, 5.6), (7.6, 4), (8.5, 4.2), (9.5, 2.8), (10.4, 2.2)], 'Idade do carro', 'Preço')},
    'mo.visionario.repeticao-combinatoria.intermediate.1': {'resolver': colunas('Histograma do tempo de ônibus. De 0 a 10 minutos: 6 pessoas. De 10 a 20: 14. De 20 a 30: 12. De 30 a 40: 8.', ['0 a 10', '10 a 20', '20 a 30', '30 a 40'], [6, 14, 12, 8], 2, 16)},
    'mo.visionario.repeticao-combinatoria.intermediate.2': {'resolver': ramos()},
    'mo.visionario.repeticao-combinatoria.intermediate.3': {'resolver': caixa()},
}
