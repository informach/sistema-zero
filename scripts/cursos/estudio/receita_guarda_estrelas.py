"""Guarda-estrelas · Explorador. Uso: python -B scripts/cursos/estudio/receita_guarda_estrelas.py 1234567"""

import json
import sys
import receita_cade_passaro as P
import receita_robo_explorador as R
from receita_trilha import RAIZ
from receita_cena_viva import quadro
from arte_cena_viva import CASA
from arte_explorador import MEDIDAS
from relogio_da_fala import Relogio

CURSO, ID = 'guarda-estrelas-', 'criacao-de-jogos-explorador-a04-p0'
M = json.loads(MEDIDAS.read_text(encoding='utf8'))[CURSO[:-1]]
R.M, R.CURSO = P.M, P.CURSO = M, CURSO
DEDE, DEBINHA = P.DEDE, P.DEBINHA
TEMPOS = json.loads((RAIZ / 'scripts/cursos/estudio/guarda-estrelas-tempos.json').read_text(encoding='utf8'))
FALA = 'Vamos juntar estrelas!'
MARCA = [[0, 0], [0.3, 0.04], [0.38, 0.42], [0.43, 0.84], [0.66, 1.67], [2, 2]]
AJUSTE = {
    1: dict(
        sha256='8157e0260da5693b8a656973d12493d57c8bcc5f4b56456dd5cf5700f43c5a8a',
        tempos=[
            [11.2, 11.2],
            [11.61, 11.8],
            [12.18, 12.18],
            [30.82, 30.82],
            [31.24, 31.47],
            [31.24001, 31.64],
            [31.28, 31.9],
            [31.91, 31.92],
            [32.39, 32.39],
        ],
    )
}
POS = {'gato': (1, 2), 'estrela': (3, 1), 'passaro': (5, 1)}


def relogio(n, fala=None, quem='zappy'):
    return Relogio(
        'guarda-estrelas-tempos.json',
        n,
        R.CENAS[ID + str(n)],
        fala,
        AJUSTE.get(n),
        quem,
        MARCA if n == 1 else MARCAS_B if n == 3 else None,
    )


class Mesa(P.Mesa):
    def montar(self, parte, inicial=False):
        self.lisa()
        self.peca('moldura', 'robo-moldura', *self.p(-20, -20), self.e)
        self.parte('base', 'base-' + parte)
        self.parte('selo', 'selo-rodando')
        sufixo = '-inicial' if inicial else ''
        self.parte('palco', 'palco' + sufixo)
        cx, cy, s = M['cena' + sufixo]
        self.praia(*self.p(cx, cy), s * self.e)
        return self

    def praia(self, x, y, s):
        self.peca('cena-praia', 'cenario-praia', x, y, round(s, 5))
        self.onde = {}
        for ator, (i, j) in POS.items():
            u, v = x + CASA[0] * (i + 0.5) * s, y + CASA[1] * (j + 0.5) * s
            self.peca('ator-' + ator, 'ator-' + ator, u - 55 * s, v - 54 * s, round(s, 5))
            self.onde[ator] = (u, v)

    def foco(self, arte, nome, de, ate=None):
        if arte == 'gaveta':
            foco(self, arte, nome, de, ate)
        else:
            super().foco(arte, nome, de, ate)

    def escolhe(self, quem, em, desde):
        chave = 'personagem-' + quem
        self.foco('personagem', chave, desde, em)
        self.toca(em, *self.centro(chave, 0.55, 0.6))
        self.parte('arrumacao-' + quem, 'arrumacao-' + quem, de=em)
        self.marca(POS[quem], em + 0.1, em + 1.5)

    def jogar(self, *toques, ate=None):
        passos = []
        for i, (em, ator, total) in enumerate(toques):
            x, y = self.onde[ator]
            repete = i > 0 and ator == toques[i - 1][1]
            if repete:
                passos.append((round(em - 0.32, 3), (x + 20, y + 54), False, 0.19))
            passos.append((round(em, 3), (x + 3, y + 7), True, 0.22 if repete else 0.39 if i else 0.55))
            if total is not None:
                self.peca(
                    'halo-placar' + str(len(self.ids)),
                    'guarda-pontos-' + str(total),
                    *self.p(1242, 226.38),
                    self.e,
                    round(em + 0.06, 3),
                    round(toques[i + 1][0] + 0.06, 3) if i + 1 < len(toques) else ate,
                    seca=True,
                )
        self.mao(
            round(passos[0][0] - 0.65, 3),
            *passos,
            sai=round(passos[-1][0] + 0.24, 3),
            id='mao-joga' + str(len(self.ids)),
            fora=(1580, 1110),
        )


class Clipe(P.ClipePassaro):
    def cena(self, de, ate, antes=None, elenco=('helena',)):
        c = Mesa(self, len(self.cenas) + 1, de, ate, True, antes, elenco)
        self.cenas.append(c)
        return c

    def fechar(self, nome):
        if int(nome[-1]) in AJUSTE:
            self.r['tratamentoVoz'] = AJUSTE[int(nome[-1])]
        R.ClipeRobo.fechar(self, nome)
        if nome.endswith(('3', '4', '5', '6', '7')):
            self.emendar(('mao', 'contorno', 'halo', 'gaveta', 'ator', 'toque'))
            P.salvar_json(RAIZ / f'art/aulas/receitas/{self.pasta}/{nome}.json', self.r)


def xy(nome):
    return M[CURSO + nome][:2]


def foco(c, tipo, lugar, de, ate=None):
    x, y = xy(lugar) if isinstance(lugar, str) else lugar
    c.peca(
        'contorno-' + tipo + str(len(c.ids)),
        'guarda-foco-' + tipo,
        *c.p(x - 14, y - 14),
        c.e,
        round(de, 3),
        None if ate is None else round(ate, 3),
        seca=True,
    )


def pega(c, nome, tipo, arte, toque, desde, ate=None, lugar=None, destaque=None):
    x, y = xy('pega-' + nome)
    destino = lugar or xy(arte)
    if destaque:
        foco(c, tipo, (x, y), desde, destaque[0])
        foco(c, tipo, (x, y), destaque[1], toque)
    else:
        foco(c, tipo, (x, y), desde, toque)
    c.toca(toque, x + 67, y + 46)
    c.peca(
        'sai-' + nome,
        CURSO + arte,
        *c.p(x, y),
        c.e,
        toque,
        round(toque + 0.72, 3),
        seca=True,
        mover=[R.mov(toque + 0.04, c.p(*destino), 0.64)],
    )
    c.k.som(toque + 0.68, 'madeira', 0.4)
    c.peca('bloco-' + nome, CURSO + arte, *c.p(*destino), c.e, round(toque + 0.69, 3), ate, seca=True)


def bandeira(c, em):
    x, y, e = 682 if em else 670, 155, 1.78
    c.peca('palco-pronto', CURSO + 'pronto', x, y, e)
    u, v, s = M['cena-pronta']
    bx, by = xy('pronto')
    c.praia(x + (u - bx) * e, y + (v - by) * e, s * e)
    if em is not None:
        bx, by = x + 56 * e, y + 50 * e
        c.peca(
            'contorno-bandeira',
            'contorno-redondo',
            bx - 84,
            by - 84,
            1.4,
            round(em - 1.07, 3),
            round(em - 0.01, 3),
            seca=True,
        )
        c.mao(
            round(em - 0.86, 3),
            (em, (bx + 7, by + 14), True, 0.69),
            sai=round(em + 0.19, 3),
            id='mao-bandeira',
            fora=(910, 1130),
        )
    return x + 479 * e, y + 28 * e, e


def parte1():
    t = relogio(1, FALA)
    entra, perto, promessa, chamada, sala = (
        t.i('o zappy', -0.09),
        t.i('vamos juntar', -0.12),
        t.i('você vai', -0.13),
        t.i('vamos começar', -0.06),
        t.p('vamos começar'),
    )
    k = Clipe(
        dict(id='zappy', x=1190, y=120, escala=1.1, de=round(entra - 0.35, 3), ate=round(promessa + 0.32, 3)),
        dict(id=DEDE, x=440, y=230, escala=1.15, de=round(chamada - 0.48, 3)),
    )
    k.r['dialogos'] = [dict(ator='zappy', fala=FALA, tomada=TEMPOS['zappy']['tomada'], retiming=MARCA)]
    k.oi(entra)
    c = k.cena(entra, promessa, elenco=('helena', 'zappy'))
    c.plano('conjunto', 'zappy', ate=perto, atores=[('helena', 640, 70, 1.3)])
    c.plano('proximo', 'zappy', *quadro(k, 1090, 400, 1240), de=perto, atores=[('helena', 640, 70, 1.3)])
    k.gesto('helena', round(entra + 0.27, 3), 'apontar-d', 1.05, 'zappy')
    k.gesto('helena', round(perto + 0.35, 3), 'olhar', 1.7, 'zappy')
    c = k.cena(promessa, chamada)
    x, y, e = bandeira(c, None)
    for i in [0, 1]:
        c.peca(
            'halo-ganhou' + str(i),
            'guarda-acesa',
            x + 52 * i * e,
            y,
            e * 44 / 48,
            t.i('que sobe', 0.1 + 0.49 * i),
            t.i('e desce', 0.77 + 0.58 * (1 - i)),
            seca=True,
        )
    c.plano('conjunto', 'helena')
    k.gesto('helena', t.i('você vai', 0.32), 'apresentar', 1.6)
    c = k.cena(chamada, sala)
    c.plano('medio-da-professora', 'helena', 1.97, 960, 324, atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', round(chamada + 0.25, 3), 'bracos-abertos', 0.68)
    jogo = t.i('o placar do jogo', -0.08)
    c = k.cena(sala, jogo, antes=chamada, elenco=(DEDE,))
    c.peca('fundo', 'guarda-quadra', 0, 0, fundoIntegral=True, frente=False)
    c.peca('plaquinha-mural', 'guarda-mural', 761, 52)
    c.peca('plaquinha-cesta', 'guarda-tabela', 1340, 292)
    resposta = t.i('com uma ele tinha', 0.29)
    for i, em in enumerate(
        (t.i('acertou a primeira', -0.84), t.i('acertou outra', -0.8), t.i('a terceira passou', -0.56))
    ):
        k.gesto(DEDE, em - 0.55, 'apresentar', 1.22)
        arco = [R.mov(em - 0.45, (601, 557), 0.44), R.mov(em, (960, 269), 0.56, 70)]
        if i < 2:
            arco.extend(
                [
                    R.mov(em + 0.60, (1384, 442), 0.43, 60),
                    R.mov(em + 1.07, (1384, 820), 0.43),
                    R.mov(em + 1.54, (1570, 818), 0.49, 71),
                ]
            )
            c.peca(
                'halo-papel' + str(i),
                'guarda-papel',
                788 + i * 154,
                71,
                1,
                round(em + 1.37, 3),
                resposta if i else None,
                seca=True,
            )
            k.som(em + 1.4, 'madeira', 0.43)
            k.gesto(DEDE, em + 1.18, 'comemorar', 0.82)
        else:
            arco.extend([R.mov(em + 0.6, (1198, 820), 0.65), R.mov(em + 1.29, (1040, 832), 0.65, 142)])
            k.som(em + 1.29, 'madeira', 0.39)
            k.gesto(DEDE, em + 0.91, 'cara-surpresa', 1.33)
        c.peca(
            'ator-bola' + str(i), 'guarda-bola', 677 + 99 * i, 852, 1, ate=round(em + 2.08, 3), mover=arco, seca=True
        )
    c.peca('halo-rede', 'guarda-rede', 1340, 469)
    c.peca(
        'halo-devolve',
        'guarda-papel',
        942,
        71,
        1,
        resposta,
        round(resposta + 0.73, 3),
        seca=True,
        mover=[R.mov(resposta, (1240, 409), 0.7)],
    )
    k.gesto(DEDE, t.i('com quantas estrelas', 0.2), 'cara-curiosa', 3.88, junto=True)
    k.gesto(DEDE, t.i('ele tinha duas', 0.06), 'apontar-d', 1.55, 'plaquinha-mural-5')
    c.plano('conjunto', DEDE, ate=t.i('com quantas estrelas'))
    c.plano(
        'proximo',
        'plaquinha-mural',
        *quadro(k, 765, 352, 1240),
        de=t.i('com quantas estrelas'),
        ate=t.i('ele tinha duas', -0.09),
    )
    c.plano('conjunto', DEDE, de=t.i('ele tinha duas', -0.09))
    c = k.cena(jogo, None)
    c.lisa()
    verde = t.f('bandeira verde', -0.94)
    x, y, e = bandeira(c, verde)
    sobe, desce = t.f('toque na estrela', -0.06), t.f('toque no pássaro', -0.1)
    c.mao(
        sobe - 0.74,
        (sobe, c.onde['estrela'], True, 0.59),
        (desce, c.onde['passaro'], True, 0.64),
        sai=desce + 0.24,
        id='mao-joga',
    )
    c.peca('halo-ponto', 'guarda-acesa', x, y, e * 44 / 48, round(sobe + 0.06, 3), round(desce + 0.06, 3), seca=True)
    c.peca('contorno-vez', 'contorno-redondo', 698, 160, 1.4, t.i('sua vez de tentar'), seca=True)
    zoom = t.i('toque na bandeira', -0.14)
    c.plano('conjunto', 'helena', ate=zoom)
    c.plano('proximo', 'palco-pronto', *quadro(k, 1218, 514, 1400), de=zoom)
    k.gesto('helena', jogo + 0.2, 'apresentar', 1.88)
    k.r['situacoes'] = [
        dict(acao='contar as estrelas na quadra', ilustracao='plaquinha-mural-5'),
        dict(acao='juntar estrelas no palco', ilustracao='palco-pronto-6'),
    ]
    k.fechar(ID + '1')


AJUSTE[2] = dict(
    sha256='b6691a98a12396ee09c4d35119465fb37650d86852424da77a9d326b04255231',
    tempos=[
        [0, 0],
        [0.19, 0.33],
        [0.28, 0.79],
        [0.85, 0.84],
        [1.1, 1.1],
        [2.61, 2.61],
        [2.67, 2.9],
        [2.71, 3.03],
        [3.04, 3.05],
        [3.42, 3.42],
        [56.25, 56.25],
        [56.85, 56.47],
        [57.07, 57.07],
        [72.85, 72.85],
        [73.16, 73.38],
        [73.45, 73.46],
        [74.52, 74.52],
        [74.79, 74.96],
        [75.33, 75.33],
        [79.21, 79.21],
        [79.54, 79.77],
        [80.37, 80.37],
    ],
)
VEZ = 'agora é a sua vez'
PRAIA = (1062, 392, 621)
FILA = (1056, 600, 551)
MESA = (316, 265, 631)
CENA = (333, 309, 673)
UM = 'bloco-um-0-sz-frame-cv-tocar'
MAIS = 'bloco-um-1-sz-cv-acrescentar-estrelas'
DOIS = 'bloco-dois-2-sz-frame-cv-tocar'
MENOS = 'bloco-dois-3-sz-cv-retirar-estrelas'
MARCADOR = (1243, 225)


def anteriores(c, n):
    for a in (UM, MAIS, DOIS, MENOS)[: 2 * n]:
        c.parte(a, a)
    return c


def sua_vez(k, t, parte, n):
    c = anteriores(k.cena(t.i(VEZ, -0.08), t.proxima(VEZ, -0.04)).montar(parte), n)
    if not n:
        c.parte('bloco-tracejado', 'fantasma')
    k.gesto('helena', t.i(VEZ, 0.14), 'apresentar', 1.06, junto=True)
    c.corta((c.de, 'H'))
    return anteriores(k.cena(t.proxima(VEZ, -0.04), None, antes=t.i(VEZ, -0.08)).montar(parte), n)


def construir(c, t, ave=False, sua=False):
    quem = 'passaro' if ave else 'estrela'
    pb, cmd, art, bloco = ('dois-2', 'dois-3', DOIS, MENOS) if ave else ('um-0', 'um-1', UM, MAIS)
    sinal = 'menos' if ave else 'mais'
    a = t.i('escolha' if sua else 'eu toco no pássaro' if ave else 'então eu toco')
    onde = t.f('embaixo do palco', -0.12, 2 if sua else 1)
    amarelo = t.f('a da bandeira', -0.13, 2 if sua else 1)
    tocou = t.f('o da mãozinha', -0.22, 2 if sua else 1)
    verde = t.f('a da estrela', -0.12, 2 if sua else 1)
    toque = t.f('o do sinal de ' + sinal, -0.21) if sua else t.f('eu toco no bloco', -0.09)
    if not ave:
        c.parte('bloco-tracejado', 'fantasma', ate=round(tocou + 0.7, 3))
    c.escolhe(quem, onde, a)
    m = t.i('gaveta amarela', -0.31, 2 if sua else 1)
    c.abre('quando', amarelo, m, tocou, 'quando-' + quem)
    pega(c, pb, 'tocar', art, tocou, amarelo + 0.11)
    v = t.i('gaveta verde', -0.27, 2 if sua else 1)
    c.abre('cena', verde, v, toque)
    pega(
        c,
        cmd,
        sinal,
        bloco,
        toque,
        verde + 0.08,
        destaque=None if sua else (t.i('o número', -0.1), t.i('eu toco no bloco', -0.21)),
    )
    if not sua:
        x, y, w, _ = M[CURSO + 'pega-' + cmd]
        foco(c, 'valor', (x + w - 84, y + 10), t.i('o número', -0.1), t.i('eu toco no bloco', -0.21))
    return m, v


def parte2():
    t, k = relogio(2), Clipe()
    c = k.cena(None, t.i(VEZ, -0.08)).montar('passo-1')
    m, v = construir(c, t)
    foco(c, 'placar', MARCADOR, t.i('ele fica'), t.i('a primeira regra'))
    c.marca(POS['estrela'], t.i('tocou na estrela', -0.15), t.i('então eu toco'))
    k.gesto('helena', 0.18, 'apresentar', 1.51)
    k.gesto('helena', t.i('agora vem', 0.16), 'bracos-abertos', 1.92)
    c.roda(t.f('com a bandeira', -0.1), t.i('eu aperto rodar'))
    c.jogar((t.f('um toque', -0.12), 'estrela', 1), (t.f('outro toque', -0.16), 'estrela', 2))
    c.corta(
        (None, 'H'),
        (t.i('ele fica', -0.1), *PRAIA),
        (t.i('então eu toco', -0.18), *FILA),
        (m, *MESA),
        (t.i('agora vem', -0.09), 'H'),
        (v, *CENA),
        (t.i('ele põe estrelas'), 318, 253, 502, 0.44),
        (t.i('eu toco no bloco', -0.11), *MESA, 0.5),
        (t.i('eu aperto rodar', -0.12), *PRAIA),
    )
    c = sua_vez(k, t, 'passo-1', 0)
    m, v = construir(c, t, sua=True)
    c.roda(t.f('o botão verde', -0.28, 2), t.i('aperte rodar'))
    c.jogar(
        (t.f('lá no palco', -0.22), 'estrela', 1),
    )
    foco(c, 'placar', MARCADOR, t.i('o placar ganhou', -0.25), t.i('toque em verificar'))
    c.corta((c.de, *FILA), (m, *MESA), (v, *CENA), (t.i('aperte rodar', -0.3), *PRAIA), c.verifica(t))
    k.r['situacoes'] = [dict(acao='tocar duas vezes na estrela', ilustracao='ator-estrela-1')]
    k.fechar(ID + '2')


MARCAS_B = [[0, 0], [0.06, 0.04], [0.13, 0.14], [0.25, 0.25], [0.76, 0.76], [1.07, 1.05], [1.34, 2.07], [2.4, 2.4]]
AJUSTE[3] = dict(
    sha256='9d23de458ebbd40d0dc536f0859346c5dd8462d116e3e296a33dab36b2bc8dbf',
    tempos=[
        [0.87, 0.87],
        [1.57, 1.03],
        [1.7, 1.38],
        [1.83, 1.74],
        [1.97, 1.97],
        [2.76, 2.76],
        [3.23, 3.27],
        [3.32, 3.68],
        [3.97, 3.97],
        [5.14, 5.14],
        [5.22, 5.77],
        [5.88, 5.88],
        [8.93, 8.93],
        [9.05, 9.4],
        [9.67, 9.67],
        [40, 40],
        [40.59, 40.59],
        [46.4, 46.4],
        [46.88, 46.98],
        [47.33, 47.33],
        [57.2, 57.2],
        [57.23, 57.51],
        [57.64, 57.64],
        [74.6, 74.6],
        [74.81, 75.06],
        [75.32, 75.32],
        [81.7, 81.7],
        [82.01, 82.27],
        [82.66, 82.66],
    ],
)


def parte3():
    fala = 'O pássaro pode atrapalhar!'
    t = relogio(3, fala, 'debinha')
    entra, volta, vez = t.i(fala, -0.11), t.i('boa ideia', -0.1), t.i(VEZ, -0.08)
    k = Clipe(dict(id=DEBINHA, x=440, y=185, escala=1.17, de=entra - 0.42, ate=volta + 0.28))
    k.r['dialogos'] = [dict(ator=DEBINHA, fala=fala, tomada=TEMPOS['debinha']['tomada'], retiming=MARCAS_B)]
    c = anteriores(k.cena(None, entra).montar('passo-2'), 1)
    c.jogar((1.18, 'estrela', 1), (2.16, 'estrela', 2), (3.23, 'estrela', 3))
    c.corta((None, *PRAIA))
    c = k.cena(entra, volta, elenco=(DEBINHA,))
    c.praia(814, 205, 0.88)
    x, y = c.onde['passaro']
    c.peca('contorno-ave', 'contorno-redondo', x - 79, y - 79, 1.32, entra + 0.23, volta, seca=True)
    c.plano('conjunto', DEBINHA)
    k.gesto(DEBINHA, entra + 0.19, 'apontar-d', 1.87, 'ator-passaro-2')
    k.gesto(DEBINHA, entra + 0.18, 'cara-feliz', 1.75, junto=True)
    c = anteriores(k.cena(volta, vez).montar('passo-2'), 1)
    k.gesto('helena', volta + 0.27, 'apresentar', 1.61)
    c.marca(POS['passaro'], t.i('tocou no pássaro'), t.f('perdeu uma estrela', 0, 1))
    m, v = construir(c, t, True)
    foco(c, 'mais-grupo', UM, t.i('a estrela põe uma'), t.i('e o pássaro tira'))
    foco(c, 'menos-grupo', DOIS, t.i('e o pássaro tira'), t.i('vou apertar'))
    c.roda(t.f('vou apertar rodar', -0.21), t.i('vou apertar', -0.22))
    em = t.f('com uma duas', -0.29)
    c.jogar((t.f('uma vez', -0.22), 'estrela', 1), (t.f('mais uma', -0.25), 'estrela', 2), ate=round(em + 0.06, 3))
    c.jogar((em, 'passaro', 1))
    c.corta(
        (volta, 'H'),
        (t.i('tocou no pássaro', -0.12), *PRAIA),
        (t.i('eu toco no pássaro', -0.18), *FILA),
        (m, *MESA),
        (t.i('e começa um grupo'), 319, 320, 737, 0.35),
        (v, *CENA),
        (t.i('ele tira estrelas'), 339, 378, 510, 0.5),
        (t.i('eu toco no bloco', -0.05), 317, 383, 665, 0.4),
        (t.i('agora são dois grupos'), 341, 322, 803, 0.35),
        (t.i('vou apertar', -0.28), *PRAIA),
    )
    c = sua_vez(k, t, 'passo-2', 1)
    m, v = construir(c, t, True, True)
    c.roda(t.f('o botão verde', -0.26), t.i('aperte rodar'))
    c.jogar(
        (t.i('duas vezes na estrela', 0.46), 'estrela', 1),
        (t.f('lá no palco', -0.16), 'estrela', 2),
        (t.f('pássaro do palco', -0.27), 'passaro', 1),
    )
    foco(c, 'placar', MARCADOR, t.i('o placar perdeu', -0.25), t.i('toque em verificar'))
    c.corta(
        (c.de, *FILA), (m, 320, 302, 748), (v, 320, 336, 746), (t.i('aperte rodar', -0.21), *PRAIA), c.verifica(t)
    )
    k.r['situacoes'] = [dict(acao='tirar estrela ao tocar no pássaro', ilustracao='ator-passaro-2')]
    k.fechar(ID + '3')


AJUSTE[4] = dict(
    sha256='cda43549fed678354ba1d8264f7f1fba9a4a921e67483634e32d4bf370a03c67',
    tempos=[
        [0, 0],
        [0.37, 0.05],
        [0.46, 0.49],
        [0.73, 0.73],
        [0.89, 1.02],
        [0.99, 1.45],
        [1.5, 1.5],
        [57.69, 57.69],
        [57.98, 58.6],
        [58.04, 58.95],
        [58.11, 59.07],
        [58.39, 59.63],
        [59.99, 59.99],
        [89.9, 89.9],
        [90.22, 90.38],
        [90.52, 90.42],
        [90.66, 91.01],
        [91.13, 91.13],
    ],
)
COMECO = 'bloco-tres-4-sz-frame-cv-comecar'
ZERO = 'bloco-tres-5-sz-cv-iniciar-estrelas'
UMA = 'bloco-uma-5-sz-cv-iniciar-estrelas'
META = 'bloco-quatro-6-sz-frame-cv-juntar'
TRES = 'bloco-tres-6-sz-frame-cv-juntar'
SOM = 'bloco-quatro-7-sz-cv-som'
FIM = 'bloco-cinco-8-sz-cv-fim'
PERDE = 'bloco-perde-3-sz-cv-retirar-estrelas'
NOVO = 'bloco-extra-9-sz-frame-cv-tocar'
VOLTA = 'bloco-extra-10-sz-cv-reiniciar-estrelas'


def opcao(c, nome, n, inicio, toque, escolha, abre, opcoes=()):
    campo = 'campo-' + nome
    foco(c, 'valor' if nome == 'inicio' else 'meta', campo, inicio, toque)
    c.toca(toque, *c.centro(campo))
    c.parte('menu-' + nome, 'menu-' + nome, de=toque, ate=escolha)
    for j, (a, b) in enumerate(zip(opcoes, opcoes[1:])):
        foco(c, 'item', f'item-{nome}-{j}', a, b)
    item = f'item-{nome}-{n}'
    foco(c, 'item', item, abre, escolha)
    c.toca(escolha, *c.centro(item))


def gatinho(c, t, sua):
    i = 2 if sua else 1
    fila = t.i('escolha o gato' if sua else 'o gato', -0.09, 1)
    c.escolhe('gato', t.f('embaixo do palco', -0.2, i), fila + 0.13)
    mesa = t.i('gaveta amarela', -0.4, i)
    amarela = t.f('a da bandeira', -0.12, i)
    return i, fila, mesa, amarela


def tocar_comeco(c, t, sua):
    i, fila, mesa, amarela = gatinho(c, t, sua)
    comecar = t.f('da bandeirinha verde', -0.22, i)
    verde = t.f('a da estrela', -0.18, i)
    inicio = t.f('bandeira com a estrela', -0.19) if sua else t.f('eu toco no bloco', -0.16)
    num = t.f('toque no número do bloco' if sua else 'eu toco no número', -0.15)
    um = t.f('escolha o um' if sua else 'eu escolho o um', -0.11)
    c.abre('quando', amarela, mesa, comecar, 'quando-gato')
    pega(c, 'tres-4', 'comecar', COMECO, comecar, amarela + 0.1)
    v = t.i('gaveta verde', -0.21, i)
    c.abre('cena', verde, v, inicio)
    destaque = None if sua else (t.i('ele veio com o zero'), t.i('eu toco no bloco', -0.22))
    pega(c, 'tres-5', 'inicio', ZERO, inicio, verde + 0.08, um, destaque=destaque)
    if destaque:
        foco(c, 'valor', (400, 99), *destaque)
    opcoes = [] if sua else [t.i('zero um'), t.i('um dois'), t.i('dois e três'), t.i('três'), t.f('três', 0.34)]
    opcao(
        c,
        'inicio',
        1,
        t.i('toque no número' if sua else 'para mudar'),
        num,
        um,
        t.i('escolha o um' if sua else 'eu escolho o um'),
        opcoes,
    )
    c.parte('bloco-uma', UMA, de=um)
    rodar = t.f('o botão verde' if sua else 'vou apertar rodar', -0.18)
    play = t.i('aperte rodar' if sua else 'vou apertar rodar', -0.21)
    c.roda(rodar, play)
    return [
        (fila, *FILA),
        (mesa, 305, 191, 568),
        (comecar + 0.83, 318, 520, 646, 0.76),
        (v, 293, 189, 557),
        (inicio + 0.8, 365, 692, 538, 0.74),
        (num + 0.1, 404, 712, 571, 0.42),
        (play, *PRAIA),
    ]


def parte4():
    t, k = relogio(4), Clipe()
    sala = t.i('um toque', -0.22)
    k.oi(sala)
    troca = t.f('vou apertar rodar', 1.03)
    c = anteriores(k.cena(sala, troca, antes=0).montar('passo-3'), 2)
    c.jogar((t.f('toque na estrela', -0.22), 'estrela', 1), (t.f('o pássaro', 0.15), 'passaro', 0))
    foco(c, 'placar', MARCADOR, t.i('até agora'), t.i('mas quem'))
    c.corta((sala, *PRAIA), (t.i('mas quem'), 'H'), *tocar_comeco(c, t, False))
    k.gesto('helena', t.i('mas quem', 0.15), 'apresentar', 1.85)
    c = k.cena(troca, t.i(VEZ, -0.08)).montar('passo-3', True)
    foco(c, 'placar', MARCADOR, t.i('olhe o placar'), t.i('com esse presente'))
    foco(c, 'dois-vazios', (1287, 229), t.i('agora só faltam'))
    c.corta((troca, *PRAIA), (t.i('com esse presente'), 1177, 351, 482, 0.59))
    c = sua_vez(k, t, 'passo-3', 2)
    troca = t.f('o botão verde', 1.03)
    c.ate = troca
    cortes = tocar_comeco(c, t, True)
    c.corta((c.de, *FILA), *cortes[1:])
    c = anteriores(k.cena(troca, None).montar('passo-3', True), 2)
    c.parte('bloco-gato', COMECO)
    c.parte('bloco-uma', UMA)
    foco(c, 'placar', MARCADOR, troca + 0.25, t.i('toque em verificar'))
    c.corta((troca, *PRAIA), c.verifica(t))
    k.r['situacoes'] = [dict(acao='começar com uma estrela sem tocar no palco', ilustracao='ator-estrela-3')]
    k.fechar(ID + '4')


AJUSTE[5] = dict(
    sha256='b3a8ca67542570a37dbb38f51ef84588759dc6a8cfcb388248e0ad47f62464f3',
    tempos=[
        [3.69, 3.69],
        [4.05, 4.35],
        [4.75, 4.75],
        [9.16, 9.16],
        [9.91, 9.6],
        [10.05, 10.11],
        [10.72, 10.72],
        [54.65, 54.65],
        [55.39, 54.92],
        [55.6, 55.63],
        [55.87, 55.87],
        [60.12, 60.12],
        [60.69, 60.86],
        [60.81, 61.49],
        [61.52, 61.52],
        [83.12, 83.12],
        [83.44, 83.56],
        [83.88, 83.88],
    ],
)


def com_uma(c):
    anteriores(c, 2)
    c.parte('bloco-gato', COMECO)
    c.parte('bloco-inicial', UMA)
    return c


def festa(c, primeiro, segundo, acaba=False, ate=None):
    c.jogar((primeiro, 'estrela', 2), (segundo, 'estrela', 3), ate=ate)
    c.k.som(round(segundo + 0.14, 3), 'palma-do-jogo', 0.52)
    if acaba:
        c.peca('halo-fim', 'guarda-fim', *c.p(993, 374), c.e, round(segundo + 0.45, 3), ate, seca=True)


def juntar(c, t, sua):
    i, fila, mesa, amarela = gatinho(c, t, sua)
    meta = t.f('juntar o da estrela' if sua else 'eu toco no bloco', -0.19)
    num = t.f('número do juntar' if sua else 'eu toco no número', -0.22)
    tres = t.f('escolha o três' if sua else 'escolho o três', -0.10)
    rosa = t.f('a da música', -0.16, i)
    som = t.f('alto falante', -0.19, i)
    c.abre('quando', amarela, mesa, meta, 'quando-gato')
    trecho = None if sua else (t.i('chega ao número', -0.05), t.i('o jogo faz'))
    pega(c, 'quatro-6', 'juntar', META, meta, amarela + 0.08, tres, destaque=trecho)
    if trecho:
        foco(c, 'meta', (406, 334), *trecho)
    opcao(c, 'meta', 2, meta + 0.81, num, tres, t.i('escolha o três' if sua else 'escolho o três'))
    x, y = xy(TRES)
    # Ao inserir o Som, o Estúdio rola a mesa. A distância entre os blocos continua a mesma.
    destino = xy(SOM)[1] - 85.1
    c.parte('bloco-meta', TRES, de=tres, mover=[R.mov(som, c.p(x, destino), 0.51)])
    for p in c.k.r['pecas']:
        if p['id'] in c.ids and p['arte'].endswith((COMECO, UMA)):
            p['mover'] = [R.mov(som, (p['x'], p['y'] + (destino - y) * c.e), 0.51)]
    abre = t.i('gaveta rosa', -0.35, i)
    c.abre('som', rosa, abre, som)
    pega(c, 'quatro-7', 'som', SOM, som, rosa + 0.1)
    play = t.i('aperte rodar' if sua else 'vou apertar rodar', -0.1)
    c.roda(t.f('o botão verde' if sua else 'vou apertar rodar', -0.18), play)
    return [
        (fila, *FILA),
        (mesa, *MESA),
        (meta + 0.83, 377, 729, 552, 0.74),
        (abre, 267, 188, 529),
        (som + 0.8, 378, 739, 515, 0.73),
        (play, *PRAIA),
    ]


def parte5():
    k, t = Clipe(), relogio(5)
    vez = t.i(VEZ, -0.08)
    c = com_uma(k.cena(None, vez).montar('passo-4', True))
    k.gesto('helena', 0.24, 'apresentar', 1.66)
    k.gesto('helena', t.i('meta é', 0.02), 'bracos-abertos', 1.75)
    foco(c, 'placar', MARCADOR, t.i('a nossa é'), t.f('tem festa'))
    cortes = juntar(c, t, False)
    foco(c, 'placar', MARCADOR, t.i('o placar começou'), t.i('duas então', 0.33))
    festa(c, t.f('um toque', -0.23), t.f('dois toques', -0.1))
    c.corta((None, 'H'), (t.i('a nossa é', -0.15), *PRAIA), *cortes)
    r = k.cena(vez, t.proxima(VEZ, -0.04)).montar('passo-4', True)
    com_uma(r).corta((vez, 'H'))
    k.gesto('helena', vez + 0.2, 'apresentar', 1.06, junto=True)
    c = com_uma(k.cena(t.proxima(VEZ, -0.04), None, antes=vez).montar('passo-4', True))
    cortes = juntar(c, t, True)
    festa(c, t.f('estrela do palco', -0.16), t.f('até encher o placar', -0.18))
    foco(c, 'placar', MARCADOR, t.i('a festa começou'), t.i('toque em verificar'))
    c.corta((c.de, *FILA), *cortes[1:], c.verifica(t))
    k.r['situacoes'] = [dict(acao='ouvir as palmas ao alcançar a meta', ilustracao='ator-estrela-1')]
    k.fechar(ID + '5')


ALTO = 376
ABAIXO = (367, 489, 680)
JUNTOS = (317, 524, 512)
YS = round(xy(TRES)[1] + 85.1, 2)


def desliza(c, em, desce=False):
    # O movimento é no espaço vazio à direita, sem mover um bloco individualmente.
    inicio, fim = (-ALTO, 0) if desce else (0, -ALTO)
    dur = 1.28
    c.peca(
        'halo-guia', 'guarda-desce' if desce else 'guarda-sobe', *c.p(592, 297), c.e, em - 0.72, em + 1.76, seca=True
    )
    for j, nome in enumerate((DOIS, MENOS, COMECO, UMA, TRES, SOM, FIM)[: 7 if desce else 6]):
        x, y = xy(nome)
        y = YS if nome == SOM else YS + 85.1 if nome == FIM else y
        c.peca(
            'bloco-mesa-' + str(j),
            CURSO + nome,
            *c.p(x, y + inicio),
            c.e,
            ate=em + 1.30,
            seca=True,
            mover=[R.mov(em, c.p(x, min(871, y + fim)), dur)],
        )
        if y + fim > 871:
            continue
        c.peca('bloco-escolha-' + str(j), CURSO + nome, *c.p(x, y + fim), c.e, de=em + 1.30, seca=True)
    a, b = (304, 680) if desce else (680, 304)
    c.dedo(
        [(em, 616, a, True, 0.53), (round(em + dur + 0.05, 3), 616, b, False, dur)],
        round(em + dur + 0.29, 3),
        id='mao-arrasta',
        fora=(1295, 1110),
    )


def encerra(c, t, sua):
    i = 2 if sua else 1
    cima = t.f('procure o juntar', -0.41) if sua else t.i('ele fica mais embaixo', 0.59)
    desliza(c, cima)
    y = YS - ALTO
    toca = t.f('lá na mesa', -0.18, i) if sua else t.f('eu toco no som', -0.19)
    foco(c, 'som', (149, y), cima + 1.65, toca)
    c.toca(toca, 209, y + 47)
    a = t.i('gaveta verde', -0.25, i)
    verde = t.f('a da estrela', -0.13, i)
    f = t.f('o do troféu' if sua else 'eu toco no bloco', -0.19)
    c.abre('cena', verde, a, f)
    pega(c, 'cinco-8', 'fim', FIM, f, verde + 0.12, lugar=(149, y + 85.1))
    if not sua:
        foco(c, 'tres', (149, y - 85.1), t.i('juntou três', -0.18), t.i('toca as palmas'))
        foco(c, 'som', (149, y), t.i('toca as palmas'), t.i('e acaba'))
        foco(c, 'fim', (149, y + 85.1), t.i('e acaba'), t.f('e acaba', 0.11))
    play = t.i('aperte rodar' if sua else 'vou apertar rodar', -0.04)
    c.roda(t.f('o botão verde' if sua else 'vou apertar rodar', -0.1), play)
    return [(cima + 2.13, *JUNTOS, 0.54), (a, 282, 458, 648), (f + 0.8, *JUNTOS, 0.64), (play, *PRAIA)]


AJUSTE[6] = dict(
    sha256='3f821d1f5aad44287f0dd7a5c3bc92bba8505281b73903b609beb3ce254e4b20',
    tempos=[
        [0, 0],
        [0.12, 0.29],
        [0.47, 0.38],
        [0.5, 0.46],
        [0.82, 0.82],
        [3.39, 3.39],
        [3.82, 4.02],
        [4.61, 4.37],
        [4.75, 4.77],
        [5.01, 5.01],
        [5.56, 5.56],
        [5.98, 5.68],
        [6.09, 6.1],
        [6.57, 6.57],
        [12.98, 12.98],
        [13.64, 14.05],
        [13.74, 14.34],
        [14.41, 14.41],
        [54.93, 54.93],
        [55.14, 55.3],
        [55.42, 55.34],
        [56.64, 56.64],
        [57.51, 57.05],
        [57.7, 57.66],
        [57.96, 57.96],
        [77.35, 77.35],
        [77.7, 77.78],
        [77.97, 77.87],
        [78.44, 78.44],
        [85.23, 85.23],
        [85.80, 85.59],
        [85.88, 85.85],
        [86.02, 86.02],
    ],
)


def parte6():
    k, t = Clipe(), relogio(6)
    mesa = t.i('procure o grupo', -0.12)
    sua = t.i(VEZ, -0.06)
    c = k.cena(None, mesa).montar('passo-5', True)
    ave = t.f('eu toco no pássaro', -0.17, 1)
    festa(c, t.i('já tenho duas', -0.08), t.f('mais um toque na estrela', -0.14), ate=ave + 0.06)
    c.jogar((ave, 'passaro', 2))
    foco(c, 'placar', MARCADOR, t.i('o jogo continuou'))
    c.corta((None, *PRAIA))
    c = k.cena(mesa, sua).montar('passo-5', True)
    cortes = encerra(c, t, False)
    volta = t.f('é só apertar rodar', -0.39)
    festa(c, t.f('encher o placar', 0.04), t.f('encher o placar', 1.32), True, volta + 0.04)
    c.jogar((t.f('eu toco no pássaro', -0.09, 2), 'passaro', None))
    foco(c, 'placar', MARCADOR, t.i('e nada muda'), t.i('para jogar'))
    c.roda(volta, t.i('é só apertar rodar', -0.09))
    c.corta((mesa, *ABAIXO), *cortes)
    seu = t.proxima(VEZ, -0.06)
    c = k.cena(sua, seu)
    c.plano('medio-da-professora', 'helena', 1.83, 960, 344, atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', sua + 0.07, 'apresentar', 1.21)
    c = k.cena(seu, None, antes=sua).montar('passo-5', True)
    cortes = encerra(c, t, True)
    festa(c, t.f('estrela do palco', -0.21), t.f('ficar cheio', -0.14), True)
    foco(c, 'placar', MARCADOR, t.i('o jogo acabou depois'), t.i('toque em verificar'))
    c.corta((seu, *ABAIXO), *cortes, c.verifica(t))
    k.r['situacoes'] = [dict(acao='ver que o pássaro só desconta antes do fim', ilustracao='ator-passaro-2')]
    k.fechar(ID + '6')


JEITO = 'do-seu-jeito'
PERDA = (375, 479, 586)


def professora(k, de, ate, gesto):
    c = k.cena(de, ate)
    c.plano('medio-da-professora', 'helena', 1.84, 960, 346, atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', round((de or 0) + 0.19, 3), gesto, 1.55)


def extra(c, t):
    mesa = t.i('gaveta amarela', -0.4)
    amarela = t.f('a da bandeira', -0.12)
    # O painel já abre com o gato selecionado. Mantenha a própria fileira ao tocar nele.
    em = t.f('embaixo do palco', -0.15)
    c.foco('personagem', 'personagem-gato', c.de + 0.12, em)
    c.toca(em, *c.centro('personagem-gato', 0.55, 0.6))
    c.marca(POS['gato'], em + 0.08, em + 1.23)
    tocar = t.f('o da mãozinha', -0.28)
    c.abre('quando', amarela, mesa, tocar, 'quando-gato')
    pos = xy(VOLTA)
    pega(c, 'extra-9', 'novo', NOVO, tocar, amarela + 0.1, lugar=(pos[0], pos[1] - 80.5))
    verde = t.f('a da estrela', -0.16)
    v = t.i('gaveta verde', -0.28)
    volta = t.f('eu toco nele', -0.08)
    c.abre('cena', verde, v, volta)
    pega(c, 'extra-10', 'volta', VOLTA, volta, verde + 0.12)
    play = t.i('aperto rodar', -0.13, 2)
    c.roda(t.f('aperto rodar', -0.18, 2), play)
    c.jogar((t.f('toco na estrela', -0.18, 2), 'estrela', 2), (t.f('toco no gato', -0.2), 'gato', 1))
    c.corta((c.de, *FILA), (mesa, *MESA), (v, 320, 386, 611), (volta + 0.85, 320, 230, 528, 0.71), (play, *PRAIA))


AJUSTE[7] = dict(
    sha256='951876a3df0f40c9339bc4e85806278bd8c6a837352dbb408c4499fda674508d',
    tempos=[
        [1.49, 1.49],
        [1.86, 1.68],
        [2.54, 2.72],
        [3.22, 3.22],
        [5.76, 5.76],
        [6.32, 6.68],
        [6.36, 7.05],
        [7.08, 7.08],
        [27.03, 27.03],
        [27.39, 27.86],
        [27.42, 28.14],
        [27.64, 28.26],
        [28.02, 28.3],
        [28.49, 28.49],
        [31.16, 31.16],
        [31.97, 32.09],
        [32.41, 32.17],
        [32.71, 32.71],
        [78.74, 78.74],
        [79.05, 79.15],
        [79.27, 79.28],
        [80.08, 80.08],
    ],
)


def parte7():
    t = relogio(7)
    fim = t.i('estas regras', -0.09)
    k = Clipe(
        dict(id=DEDE, x=500, y=182, escala=1.13, de=fim - 1.8),
        dict(id=DEBINHA, x=1420, y=185, escala=1.12, de=fim - 1.8),
    )
    raciocinio = t.i('quem faz o jogo', -0.08)
    c = k.cena(None, raciocinio).montar(JEITO, True)
    resumo = c
    c.corta((None, 348, 419, 817))
    procura = t.i('procure o grupo', -0.12)
    professora(k, raciocinio, procura, 'apresentar')
    extra_em = t.i('o jogo é seu', -0.08)
    c = k.cena(procura, extra_em).montar(JEITO, True)
    desliza(c, t.i('ele fica mais acima', 0.03), True)
    # A visão geral usa os mesmos blocos da mesa que a criança vai arrastar.
    for p in k.r['pecas']:
        if (
            p['id'] in c.ids
            and p['id'].startswith('bloco-mesa-')
            and p['arte'].endswith((COMECO, UMA, TRES, SOM, FIM))
        ):
            p.pop('de')
            c.ids.remove(p['id'])
            k.comuns.append(p['id'])
            resumo.usa.append(p['id'])
            c.usa.append(p['id'])
    foco(resumo, 'presente', (149, xy(UMA)[1] - ALTO), 0.29, t.i('regras e fim'))
    foco(resumo, 'tres', (149, xy(TRES)[1] - ALTO), t.i('regras e fim'), t.i('e fim'))
    foco(resumo, 'fim', (149, YS + 85.1 - ALTO), t.i('e fim'), raciocinio)
    toque = t.f('número do bloco', -0.13)
    dois = t.f('escolho o dois', -0.18)
    foco(c, 'menos', MENOS, t.i('este é o menos'), t.i('eu toco no número'))
    opcao(c, 'perda', 1, t.i('eu toco no número'), toque, dois, t.i('e escolho o dois'))
    c.parte('bloco-perde', PERDE, de=dois)
    play = t.i('aperto rodar', -0.14, 1)
    c.roda(t.f('aperto rodar', -0.15, 1), play)
    ave = t.i('vazio', 0.79)
    c.jogar((t.f('toco na estrela', -0.11, 1), 'estrela', 2), ate=ave + 0.06)
    c.jogar((ave, 'passaro', 0))
    foco(c, 'placar', MARCADOR, t.i('ele tirou as duas'), t.i('se você quiser'))
    foco(c, 'presente', UMA, t.i('o começar com', -0.16))
    c.corta(
        (procura, *ABAIXO),
        (t.i('este é o menos', 0.25), *PERDA, 0.31),
        (play, *PRAIA),
        (t.i('se você quiser', -0.12), 342, 618, 501),
    )
    gato = t.i('eu escolho o gato', -0.13)
    professora(k, extra_em, gato, 'bracos-abertos')
    k.gesto('helena', t.i('eu quero tocar', 0.11), 'apresentar', 1.88)
    vez = t.i(VEZ, -0.04)
    c = k.cena(gato, vez).montar(JEITO, True)
    extra(c, t)
    seu = t.proxima(VEZ, -0.04)
    professora(k, vez, seu, 'apresentar')
    c = k.cena(seu, fim).montar(JEITO, True)
    # Reutiliza na orientação final os grupos já visíveis depois da rolagem.
    mesa = k.cenas[2]
    for p in k.r['pecas']:
        if (
            p['id'] in mesa.ids
            and p['id'].startswith('bloco-escolha-')
            and p['arte'].endswith((DOIS, MENOS, COMECO, UMA))
        ):
            p.pop('ate')
            mesa.ids.remove(p['id'])
            k.comuns.append(p['id'])
            mesa.usa.append(p['id'])
            c.usa.append(p['id'])
    marca = t.i('você pode pôr', -0.11)
    foco(c, 'menos', MENOS, seu + 0.11, marca - 0.77)
    foco(c, 'presente', UMA, marca - 0.76, marca)
    toque = t.f('pôr o dois', -0.13)
    dois = t.f('mude só um deles', -0.18)
    opcao(c, 'perda', 1, marca, toque, dois, t.i('mude só um'))
    c.parte('bloco-perde', PERDE, de=dois)
    play = t.i('aperte rodar', -0.1)
    c.roda(t.f('aperte rodar', -0.09), play)
    festa(c, t.f('jogue até o fim', 0.25), t.f('jogue até o fim', 1.62), True)
    c.corta((seu, 370, 536, 672), (marca + 0.44, *PERDA, 0.4), (play, *PRAIA), *P.enviar(c, t))
    c = k.cena(fim, None, elenco=('helena', DEDE, DEBINHA))
    c.plano('conjunto', 'helena', atores=[('helena', 960, 78, 1.16)])
    for quem, dt in [('helena', 0.14), (DEDE, 0.29), (DEBINHA, 0.43)]:
        k.gesto(quem, fim + dt, 'comemorar', 1.55)
        k.gesto(quem, fim + dt, 'cara-feliz', 1.86)
    k.som(fim + 0.43, 'sinal', 0.27)
    k.r['situacoes'] = [dict(acao='voltar ao placar inicial ao tocar no gato', ilustracao='ator-gato-5')]
    k.fechar(ID + '7')


if __name__ == '__main__':
    for n in sys.argv[1] if len(sys.argv) > 1 else '1234567':
        globals()['parte' + n]()
