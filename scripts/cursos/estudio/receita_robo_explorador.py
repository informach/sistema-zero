"""O robô explorador, aula 1 da trilha de jogos do Explorador.

    python -B scripts/cursos/estudio/receita_robo_explorador.py

Os tempos são os segundos da fala alinhada com as pausas já somadas, sem o segundo e meio que sobra antes e depois
de cada parte. Depois de cada passo a voz faz um respiro (`respira`, na fonte das falas): a ação termina ali, devagar, e
o resultado fica parado na tela antes do passo seguinte. A tela é a do Kids (arte_explorador.py): uma mesa só por parte, e a câmera anda sobre ela.
"""
import json
import re

from arte_cena_viva import CASA
from arte_explorador import CENA_PRONTA, MEDIDAS
from arte_robo_explorador import COLUNAS, PES
from receita_cena_viva import Tela, quadro
from receita_trilha import RAIZ, Cena, Clipe, T, salvar_json

M = json.loads(MEDIDAS.read_text(encoding='utf8'))['o-robo-explorador']
CURSO = 'o-robo-explorador-'
ID = 'criacao-de-jogos-explorador-a01-p0'
MESA = (700, 124, .8)          # a tela de 1366 × 965 ao lado da Helena
DEDE, DEBINHA = 'dede-inventor', 'debinha-crianca'
DO_FAISCA = re.compile(r'(ator|cenario)-|(contorno-redondo|toque)$')
ORDEM = ['fundo', 'poca', 'porta', 'seta', 'anda', 'grande-palco', 'grande-robo', 'grande', 'moldura', 'base', 'selo', 'palco', 'cena',
         'casa', 'ator-robo', 'ator', 'bloco', 'gaveta', 'menu', 'contorno', 'sai', 'escuro', 'envio', 'janela', 'toque', 'mao']
FIXAS = ('fundo', 'moldura', 'base', 'palco', 'cena', 'ator-cachorro', 'ator-foguete', 'bloco')


def tamanho(arte):
    svg = (RAIZ / f'art/aulas/estudio/{arte}.svg').read_text(encoding='utf8')
    return [float(v) for v in re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg).groups()]


class Mesa(Tela):
    """Uma cena com a tela do Explorador. As posições são as da tela de 1366 × 965."""
    def __init__(self, *a):
        super().__init__(*a)
        (self.x0, self.y0, self.e), self.m, self.cortes = MESA, M, []

    def peca(self, id, arte, x, y, escala=1, de=None, ate=None, **campos):
        p = Cena.peca(self, id, arte, x, y, escala, de, ate, **campos)
        p.pop('ajustarAoRitmoDaFala', None)
        p['arte'] = ('faisca-cv-' if DO_FAISCA.match(arte) else 'explorador-cv-') + arte
        return p

    def parte(self, id, nome, dx=0, dy=0, **campos):
        x, y, *_ = M[CURSO + nome]
        return self.peca(id, CURSO + nome, *self.p(x + dx, y + dy), self.e, seca=True, **campos)

    def lisa(self):
        self.peca('fundo', 'robo-parede', 0, 0, fundoIntegral=True, frente=False)

    def montar(self, parte, foguete=(4, 2)):
        self.lisa()
        self.peca('moldura', 'robo-moldura', *self.p(-20, -20), self.e)
        self.parte('base', f'base-{parte}')
        self.parte('selo', 'selo-parado')
        self.parte('palco', 'palco')
        cx, cy, ck = M['cena']
        self.peca('cena', 'cenario-floresta', *self.p(cx, cy), round(ck * self.e, 5))
        self.ator('cachorro', 2, 2)
        if foguete:
            self.ator('foguete', *foguete)
        return self

    def centro(self, nome, dx=.5, dy=.6):
        x, y, w, h = M[CURSO + nome]
        return x + w * dx, y + h * dy

    def foco(self, arte, nome, de, ate=None, id=None):
        """O contorno de um alvo da tela. `nome`: a medida ou o canto dele."""
        x, y = M[CURSO + nome][:2] if isinstance(nome, str) else nome
        self.peca(id or 'contorno-' + arte + str(len(self.ids)), 'robo-foco-' + arte, *self.p(x - 14, y - 14), self.e, de, ate, seca=True)

    def anel(self, x, y, k, de, ate=None):
        self.peca('contorno-anel' + str(len(self.ids)), 'contorno-redondo', *self.p(x - 60 * k, y - 60 * k), round(k * self.e, 4), de, ate, seca=True)

    def alvo(self, col, lin):
        cx, cy, k = M['cena']
        return cx + CASA[0] * (col + .5) * k, cy + CASA[1] * (lin + .5) * k

    def marca(self, col, lin, de, ate=None):
        """O contorno de uma casa do palco."""
        cx, cy, k = M['cena']
        self.peca('casa' + str(len(self.ids)), 'robo-foco-casa', *self.p(cx + CASA[0] * col * k - 14, cy + CASA[1] * lin * k - 14), self.e, de, ate, seca=True)

    def conta(self, col, lin, de, ate=None):
        """Uma casa contada fica pintada por dentro, com o número dela (`col`) logo acima."""
        cx, cy, k = M['cena']
        self.peca('casa' + str(len(self.ids)), 'robo-casa-contada', *self.p(cx + CASA[0] * col * k, cy + CASA[1] * lin * k), self.e, de, ate, seca=True)
        self.peca('casa-numero' + str(len(self.ids)), f'robo-numero-{col}', *self.p(cx + CASA[0] * col * k, cy + CASA[1] * lin * k - 64), self.e, de, ate, seca=True)
        self.k.som(de, 'clique', .3)

    def acende(self, lin, de, ate=None):
        """As casas livres de uma fileira, pintadas por dentro e sem número: lugares que dá para escolher."""
        cx, cy, k = M['cena']
        self.peca('casa' + str(len(self.ids)), f'robo-casas-livres-{lin}', *self.p(cx, cy + CASA[1] * lin * k), self.e, de, ate, seca=True)
        self.k.som(de, 'clique', .2)

    def contagem(self, tempos, ate, entra, sai, id):
        """Conta junto com a voz, da segunda coluna em diante: o dedo chega em cada casa na hora do número dela."""
        k = M['cena'][2]
        for i, em in enumerate(tempos):
            self.conta(i + 1, 1, em, ate)
        pontos = [(em, self.alvo(i + 1, 1)) for i, em in enumerate(tempos)]
        x, y = self.alvo(0, 1)
        self.dedo([(entra + .7, x + 30, y + CASA[1] * .4 * k, False, .6), *((em, a, b + CASA[1] * .4 * k, False, .45) for em, (a, b) in pontos)], sai, id=id, entra=entra)

    def dedo(self, passos, sai, id='mao', entra=None, fora=(965, 1110)):
        """A mão. `passos`: (instante, x, y[, toca?[, segundos do trajeto]]) na tela."""
        lista = [(s, self.p(x, y), *(mais[:1] or (True,)), *mais[1:]) for s, x, y, *mais in passos]
        self.mao(entra if entra is not None else passos[0][0] - .62, *lista, sai=sai, fora=fora, id=id)

    def anda(self, passos, inicio=(0, 2), de=None, ate=None, dur=.36, id='ator-robo'):
        """O robô. `passos`: (instante, coluna, linha[, segundos])."""
        mover = [mov(s, self.casa(x, y), mais[0] if mais else dur) for s, x, y, *mais in passos]
        c = self.peca(id, 'ator-robo', *self.casa(*inicio), round(M['cena'][2] * self.e, 5), de, ate, seca=True, **({'mover': mover} if mover else {}))
        for s, *_ in passos:
            if s > 0:
                self.k.som(s + .1, 'passo', .3)
        return c

    def rodar(self, em, anel=True):
        """A bandeira verde: o contorno antes, e o selo depois do toque."""
        if anel:
            self.anel(*self.centro('botao-rodar', .5, .5), .66, em - .75, em + .15)
        self.parte('selo-jogo' + str(len(self.ids)), 'selo-rodando', de=em)
        return (em, *self.centro('botao-rodar'))

    def gaveta(self, nome, abre, toca, bloco, destino, contorno, antes=.9, pega=None):
        """Abre a gaveta, toca no bloco e ele encaixa. `bloco`: a arte que chega; `destino`: o canto dela."""
        self.foco('gaveta', 'escolhida-' + nome, abre - antes, abre)
        self.parte('gaveta-' + str(len(self.ids)), 'gaveta-' + nome, de=abre, ate=toca)
        pega = pega or PEGA
        self.foco(contorno, pega, abre + .08, toca)
        x, y = destino
        self.peca('sai-' + str(len(self.ids)), CURSO + bloco, *self.p(*pega), self.e, toca, toca + .46, seca=True, mover=[mov(toca + .04, self.p(x, y), .41)])
        self.k.som(toca + .44, 'madeira', .43)
        return [(abre, *self.centro('escolhida-' + nome)), (toca, pega[0] + 90, pega[1] + 50)]

    def menu(self, abre, escolhe, campo, menu, item):
        """O menu de um campo do bloco: toca no campo, espera embaixo com todas as opções à vista e sobe até a certa."""
        casas = campo.startswith('campo-casas')
        tipo = 'numero-largo' if campo.startswith('campo-casas-casas-quatro') else 'numero' if casas else 'seta'
        self.foco(tipo, campo, abre - .7, abre)
        self.parte('menu-' + str(len(self.ids)), menu, de=abre, ate=round(escolhe + .1, 3))
        self.foco('casas' if casas else 'item', item, abre + .1, escolhe)
        x, _ = self.centro(item)
        _, y, _, h = M[CURSO + menu]
        return [(abre, *self.centro(campo)), (abre + .7, x, y + h + 24, False, .45), (escolhe, *self.centro(item))]

    def verificar(self, toca):
        self.foco('verificar', 'botao-verificar', toca - 1.4)
        return (toca, *self.centro('botao-verificar', .7, .7))

    def corta(self, *cortes, fim=None):
        """Os planos seguidos. ('H',) é a tela com a Helena; os outros são (instante, x, y, largura[, segundos de movimento])."""
        self.cortes, self.fim = list(cortes), fim


def mov(em, ponto, dur=.4, arco=0):
    return dict(em=round(em, 3), x=round(ponto[0], 2), y=round(ponto[1], 2), duracao=dur, arco=arco)


class ClipeRobo(Clipe):
    pasta, prefixo, firme = 'criacao-de-jogos-explorador', 'explorador-cv-', True

    def __init__(self, *atores):
        super().__init__('explorador-cv-robo-sala', [dict(id='helena', x=328, y=78, escala=1.16), *atores])
        self.r['esperaViva'] = True

    def cena(self, de, ate, antes=None, elenco=('helena',)):
        c = Mesa(self, len(self.cenas) + 1, de, ate, True, antes, elenco)
        self.cenas.append(c)
        return c

    def oi(self, ate):
        """O cumprimento: a Helena sozinha, de perto, acenando desde o começo."""
        c = self.cena(None, ate)
        c.plano('medio-da-professora', 'helena', 1.97, 960, 324, atores=[('helena', 960, 53, 1.16)])
        self.gesto('helena', T('oi', -.95), 'aceno', 1.5)

    def fundir(self):
        """As peças paradas que se repetem viram uma só, e quem não usa esconde."""
        juntas = {}
        for c in self.cenas:
            for id in list(c.ids):
                nome = id.rsplit('-', 1)[0]
                p = next(p for p in self.r['pecas'] if p['id'] == id)
                if not nome.startswith(FIXAS) or p.get('mover') or p.get('de') != c.entra or p.get('ate') != c.sai:
                    continue
                chave = (nome, p['arte'], p['x'], p['y'], p['escala'])
                c.ids.remove(id)
                if chave in juntas:
                    self.r['pecas'].remove(p)
                else:
                    juntas[chave] = p
                    self.comuns.append(id)
                    p.pop('ate', None)
                c.usa.append(juntas[chave]['id'])

    def alvos(self, c, de, ate, x, y, z):
        """O que a câmera acompanha: a peça inteira no quadro que fica mais tempo. Quando ela sai, o mesmo quadro segue com outra."""
        meio_w, meio_h = 960 / z, 540 / z
        t, fim, saida = -9 if de is None else de, 999 if ate is None else ate, []
        while t < fim:
            boas = []
            for p in self.r['pecas']:
                if p['id'] not in c.ids and p['id'] not in c.usa or p.get('fundoIntegral') or p.get('de', -9) > t or p.get('ate', 999) <= t:
                    continue
                if p['id'].startswith('mao') or p.get('mover') and p['mover'][0]['em'] <= t:
                    continue
                lw, lh = (v * p['escala'] for v in tamanho(p['arte']))
                if x - meio_w <= p['x'] and p['x'] + lw <= x + meio_w and y - meio_h <= p['y'] and p['y'] + lh <= y + meio_h:
                    boas.append((min(p.get('ate', 999), fim), lw * lh, p['id']))
            if not boas:
                raise SystemExit(f'sem alvo em {t} (plano {de} a {ate}, cena {c.n})')
            sai, _, id = max(boas)
            saida.append((None if t == -9 else t, None if sai == 999 else sai, id))
            t = sai
        return saida

    def atrasar(self, depois, segundos):
        """A tomada de um personagem dura mais que a voz-guia: tudo o que vem depois dela anda junto."""
        def anda(o):
            if isinstance(o, dict):
                for k, v in o.items():
                    if k in ('de', 'ate', 'em') and isinstance(v, (int, float)) and v >= depois:
                        o[k] = round(v + segundos, 3)
                    elif k == 'pulsar':
                        o[k] = [round(t + segundos * (t >= depois), 3) for t in v]
                    else:
                        anda(v)
            elif isinstance(o, list):
                for v in o:
                    anda(v)
        anda(self.r)

    def ritmo(self, *trechos):
        """Encaixa os respiros numa parte pronta. `trechos`: (de, ate, mais). O que cai no trecho anda mais devagar."""
        def passo(t):
            soma = 0
            for de, ate, mais in trechos:
                if t >= ate:
                    soma += mais
                elif t > de:
                    return t + soma + mais * (t - de) / (ate - de), 1 + mais / (ate - de)
            return t + soma, 1

        def anda(o):
            if isinstance(o, dict):
                if isinstance(o.get('em'), (int, float)) and 'duracao' in o:
                    o['duracao'] = round(o['duracao'] * passo(o['em'])[1], 3)
                for k, v in o.items():
                    if k in ('de', 'ate', 'em') and isinstance(v, (int, float)):
                        o[k] = round(passo(v)[0], 3)
                    elif k == 'pulsar':
                        o[k] = [round(passo(t)[0], 3) for t in v]
                    else:
                        anda(v)
            elif isinstance(o, list):
                for v in o:
                    anda(v)
        anda(self.r)

    def fechar(self, nome, atraso=None, ritmo=()):
        self.fundir()
        posicao = lambda p: max((len(o), i) for i, o in enumerate(ORDEM) if p['id'].startswith(o))[1]
        self.r['pecas'].sort(key=posicao)
        for c in self.cenas:
            c.frente = False
            for i, (de, *q) in enumerate(c.cortes):
                prox = c.cortes[i + 1] if i + 1 < len(c.cortes) else None
                ate = prox[0] - (prox[4] if len(prox) > 4 else 0) if prox else c.ate
                if q == ['H']:
                    c.plano('conjunto', 'helena', de=de, ate=ate)
                    continue
                x, y, w, *entra = q
                z, x, y = quadro(self, *c.p(x, y), w)
                for j, (t0, t1, alvo) in enumerate(self.alvos(c, de, ate, x, y, z)):
                    c.plano('proximo', alvo if alvo in self.comuns else alvo.rsplit('-', 1)[0], z, x, y, de=t0, ate=t1, entra=entra[0] if entra and not j else 0)
        Clipe.fechar(self, nome)
        if ritmo:
            self.ritmo(*ritmo)
        if atraso:
            self.atrasar(*atraso)
        # Os respiros da fala são para a ação terminar com calma. Nas perguntas de pensar, o montador continua recusando movimento.
        for o in (*self.r['pecas'], *self.r['gestos'], *self.r['som']['efeitos'], *self.r['camera']):
            o['junto'] = True
        salvar_json(RAIZ / f'art/aulas/receitas/{self.pasta}/{nome}.json', self.r)


# Enquadramentos da tela: centro na tela e largura no quadro (a tela entra com escala 0,8). Nenhum corta gaveta ou nome.
TODA = (683, 478, 1330)
PALCO, PERTO = (1020, 462, 600), (1057, 512, 480)
CASAS = (1057, 500, 560)     # o palco inteiro, com as seis colunas
BLOCOS = (420, 300, 640)
GAVETAS = (275, 300, 560)
PROGRAMA = 424            # o centro que deixa a coluna das gavetas de fora, com 480 de largura
BAIXO = (1120, 830, 560)

# O canto do primeiro bloco na gaveta aberta e o de cada bloco no programa.
PEGA = (140, 147)
COMECAR, UM, DOIS, TRES, SOM = (168, 184), (168, 265), (168, 350), (168, 435), (168, 520)
B_COMECAR, B_DIREITA, B_CIMA = 'bloco-um-0-sz-frame-cv-comecar', 'bloco-um-1-sz-cv-andar', 'bloco-dois-1-sz-cv-andar'
B_DOIS, B_QUATRO, B_PERTO = 'bloco-dois-2-sz-cv-andar', 'bloco-chega-2-sz-cv-andar', 'bloco-perto-2-sz-cv-andar'
B_TRES, B_BAIXO, B_SOBE, B_SOM = 'bloco-tres-3-sz-cv-andar', 'bloco-chega-3-sz-cv-andar', 'bloco-jeito-3-sz-cv-andar', 'bloco-chega-4-sz-cv-som'
B_PULAR, PEGA_PULAR, PULAR = 'bloco-pulo-4-sz-cv-pular', (140, 269), (168, 605)


def caminho(comeca, passo, *casas):
    """Uma casa por vez, seguidas."""
    return [(round(comeca + i * passo, 3), x, y, round(passo - .02, 3)) for i, (x, y) in enumerate(casas)]


# O caminho que a aula ensina: sobe, passa por cima do cachorro e desce no foguete.
CAMINHO = [(0, 1), (1, 1), (2, 1), (3, 1), (4, 1), (4, 2)]


def pronto(c, x, y, k, robo=(), tudo=True):
    """O jogo pronto da primeira parte. Devolve onde ficam a bandeira e as casas."""
    c.peca('palco-pronto', CURSO + 'pronto', x, y, k)
    dx, dy, s = CENA_PRONTA[0] - M[CURSO + 'pronto'][0], CENA_PRONTA[1] - M[CURSO + 'pronto'][1], CENA_PRONTA[2]
    c.peca('cena-pronta', 'cenario-floresta', x + dx * k, y + dy * k, round(s * k, 5))
    centro = lambda col, lin: (x + k * (dx + s * CASA[0] * (col + .5)), y + k * (dy + s * CASA[1] * (lin + .5)))
    canto = lambda col, lin: tuple(a - b * s * k for a, b in zip(centro(col, lin), (55, 54)))
    trilho = [mov(em, canto(a, b), d) for em, a, b, d in robo]
    c.peca('ator-robo-pronto', 'ator-robo', *canto(0, 2), round(s * k, 5), **({'mover': trilho} if trilho else {}))
    c.peca('ator-cachorro-pronto', 'ator-cachorro', *canto(2, 2), round(s * k, 5))
    c.peca('ator-foguete-pronto', 'ator-foguete', *canto(4, 2), round(s * k, 5))
    return (x + 56 * k, y + 50 * k), centro


def nosso_jogo(c):
    """O palco do jogo que a criança vai montar, grande, ao lado da Helena."""
    c.lisa()
    x, y = 660, 190
    c.peca('grande-palco', 'cenario-floresta', x, y, 1)
    canto = lambda col, lin, k: (x + CASA[0] * (col + .5) - 55 * k, y + CASA[1] * (lin + .5) - 54 * k)
    return canto


# ── Parte 1 ─────────────────────────────────────────────────────────────────────────────────
def parte1():
    k = ClipeRobo(dict(id='zappy', x=1190, y=120, escala=1.1, de=1.5, ate=6.9), dict(id=DEDE, x=COLUNAS[0], y=PES[0] - 710 * .62, escala=.62, de=11.9, ate=25))
    k.r['dialogos'] = [dict(ator='zappy', fala='Hoje eu quero ajudar um robô!', tomada='fala-zappy-robo-1')]
    k.oi(1.84)

    c = k.cena(1.84, 6.56, elenco=('helena', 'zappy'))
    c.plano('conjunto', 'zappy', ate=4.2, atores=[('helena', 640, 70, 1.3)])
    c.plano('proximo', 'zappy', *quadro(k, 1090, 400, 1240), de=4.2, atores=[('helena', 640, 70, 1.3)])
    k.gesto('helena', 2.0, 'apontar-d', 1.5, 'zappy')
    k.gesto('helena', 4.35, 'olhar', 1.7, 'zappy')

    # O jogo da criança: o robô, o cachorro no meio e o foguete. O caminho não aparece.
    c = k.cena(6.56, 11.62)
    canto = nosso_jogo(c)
    x, y = canto(0, 2, 1.5)
    pulo = [mov(8.5, (x, y - 34), .16), mov(8.67, (x, y), .16)]
    c.peca('grande-robo', 'ator-robo', x, y, 1.5, mover=pulo)
    c.peca('grande-cachorro', 'ator-cachorro', *canto(2, 2, 1.5), 1.5)
    c.peca('grande-foguete', 'ator-foguete', *canto(4, 2, 1.5), 1.5, pulsar=[10.85])
    k.som(8.8, 'passo', .4)
    k.som(10.9, 'sinal', .3)
    c.plano('conjunto', 'helena', ate=8.34)
    c.plano('proximo', 'grande-foguete', *quadro(k, 1250, 545, 1200), de=8.34)
    k.gesto('helena', 6.8, 'apresentar', 1.4)

    c = k.cena(11.62, 13.5)
    c.plano('medio-da-professora', 'helena', 1.97, 960, 324, atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', 11.66, 'comemorar', .78)

    corredor(k)

    c = k.cena(28.56, None)
    c.lisa()
    # O dedo toca na bandeira e segue o robô, casa por casa, até o sino da chegada.
    casas = CAMINHO
    anda = [(round(37.5 + .5 * i, 2), *casa) for i, casa in enumerate(casas)]
    bandeira, centro = pronto(c, 700, 160, 1.85, robo=[(*passo, .42) for passo in anda])
    q = 1.4
    c.peca('contorno-bandeira', 'contorno-redondo', bandeira[0] - 60 * q, bandeira[1] - 60 * q, q, 35.5, 37.04, seca=True)
    # O dedo vai na beirada do robô: no meio, a mão tapava o cachorro bem quando o robô passa por cima dele.
    no_robo = lambda col, lin: (centro(col, lin)[0] + 62, centro(col, lin)[1] + 26)
    c.mao(35.9, (36.9, bandeira, True), (37.47, no_robo(0, 2), False, .42),
          *[(em + .47, no_robo(*casa), False, .42) for em, *casa in anda], sai=41.0)
    for em, *_ in anda:
        k.som(em + .1, 'passo', .3)
    k.som(40.46, 'palma-do-jogo', .8)
    c.plano('conjunto', 'helena', ate=30.9)
    c.plano('proximo', 'ator-cachorro-pronto', *quadro(k, 1190, 560, 920), de=30.9, ate=33.2)
    c.plano('proximo', 'palco-pronto', *quadro(k, 1241, 500, 1330), de=33.2, ate=35.5)
    c.plano('proximo', 'contorno-bandeira', *quadro(k, 1010, 400, 940), de=35.5, ate=37.02)
    c.plano('proximo', 'palco-pronto', *quadro(k, 1241, 500, 1330), de=37.02)
    k.gesto('helena', 28.75, 'apontar-d', 1.9, 'palco-pronto-6')
    k.som(35.55, 'sinal', .3)
    k.r['situacoes'] = [dict(acao='dar a volta na poça, um quadrado por vez', ilustracao='poca-5'),
                        dict(acao='seguir o robô no jogo pronto', ilustracao='palco-pronto-6')]
    k.fechar(ID + '1', atraso=(6.5, .21), ritmo=[(24.86, 28.3, 1.67), (31.99, 32, .55), (37.2, 40.6, 1.24)])


def corredor(k):
    c = k.cena(13.5, 28.56, antes=11.9, elenco=('helena', DEDE))
    c.peca('fundo', 'robo-corredor', 0, 0, fundoIntegral=True, frente=False)
    c.peca('poca', 'robo-poca', 950, 640)
    s = .62
    canto = lambda col, lin: (COLUNAS[col] - 240 * s, PES[lin] - 710 * s)
    # Um passo para o lado, três para a frente e um de volta. Cada passo deixa a seta no chão.
    passos = [(24.9, .58, 0, 1), (25.92, .36, 1, 1), (26.3, .36, 2, 1), (26.68, .5, 3, 1), (27.2, .5, 3, 0)]
    setas = [('baixo', COLUNAS[0], 798)] + [('direita', COLUNAS[i] + 165, 866) for i in range(3)] + [('cima', COLUNAS[3] - 118, 790)]
    onde, parou = (0, 0), 13.0
    parado = lambda de, ate: c.peca('anda-parado' + str(len(c.ids)), 'robo-dede-parado', *canto(*onde), s, de, ate, seca=True)
    for i, ((em, dur, col, lin), (nome, x, y)) in enumerate(zip(passos, setas)):
        if em - parou > .05:
            parado(None if i == 0 else parou, em)
        fim = round(em + dur, 3)
        if i + 1 < len(passos) and passos[i + 1][0] - fim <= .05:
            fim = passos[i + 1][0]       # sem um quadro vazio entre dois passos seguidos
        c.peca('anda-passo' + str(i), f'robo-dede-passo-{1 + i % 2}', *canto(*onde), s, em, fim, seca=True,
               mover=[mov(em + .03, canto(col, lin), round(dur - .05, 3), 14)])
        onde, parou = (col, lin), fim
        c.peca('seta-' + str(i), 'robo-seta-' + nome, x - 55 * .86, y - 50 * .86, .86, round(em + dur * .55, 3), seca=True)
        k.som(round(em + dur - .06, 3), 'passo', .55)
    parado(parou, None)
    c.peca('porta-fechada', 'robo-porta-fechada', COLUNAS[3] - 134, 166)
    c.peca('porta', 'robo-porta-aberta', COLUNAS[3] - 134, 166, 1, 27.86, seca=True)
    k.som(27.86, 'madeira', .4)

    figura = [p['id'] for p in k.r['pecas'] if p['id'].startswith('anda')]

    def some(*quem):
        c.planos[-1]['compor'].append(dict(ids=[*quem], ocultar=True, firme=True))
    professora = [('helena', 236, 130, 1.12)]
    c.plano('conjunto', DEDE, ate=16.62, atores=professora)
    some(*figura)
    c.plano('proximo', 'poca', *quadro(k, 1010, 560, 1240), de=16.62, ate=18.0, atores=professora)
    some(*figura)
    c.plano('conjunto', DEDE, de=18.0, ate=22.68, atores=professora)
    some(*figura)
    c.plano('proximo', DEDE, *quadro(k, 760, 520, 980), de=22.68, ate=24.76)
    some('helena', *figura)
    c.plano('conjunto', 'poca', *quadro(k, 1190, 600, 1450), de=24.76)
    some(DEDE, 'helena')
    k.gesto(DEDE, 14.2, 'apontar-d', 1.8, 'porta-fechada-5')
    k.gesto(DEDE, 16.9, 'cara-preocupada', 1.4)
    k.gesto('helena', 14.0, 'olhar', 1.8, DEDE)
    k.gesto(DEDE, 18.6, 'cara-curiosa', 4.0, junto=True)
    k.gesto(DEDE, 19.9, 'e-agora', 1.2, junto=True)
    k.gesto(DEDE, 22.93, 'comemorar', 1.1)


# ── Parte 2 ─────────────────────────────────────────────────────────────────────────────────
def primeira_ordem(c, amarela, comecar, azul, andar, seta, cima, antes=.9):
    # Com a mesa vazia, o Estúdio mostra o lugar do Começar tracejado.
    c.parte('bloco-tracejado', 'fantasma', ate=comecar)
    p = c.gaveta('quando', amarela, comecar, B_COMECAR, COMECAR, 'ordem-comecar', antes)
    c.parte('bloco-comecar', B_COMECAR, de=comecar + .45)
    q = c.gaveta('mover', azul, andar, B_DIREITA, UM, 'ordem')
    c.parte('bloco-direita', B_DIREITA, de=andar + .45, ate=cima)
    r = c.menu(seta, cima, 'campo-seta-setas-1', 'menu-setas-1', 'item-setas-1-2-cima')
    c.parte('bloco-cima', B_CIMA, de=cima)
    return p, q, r


def parte2():
    k = ClipeRobo()
    k.oi(.66)

    c = k.cena(.66, 4.62)
    c.lisa()
    robo = caminho(1.1, .52, *CAMINHO)
    _, centro = pronto(c, 700, 160, 1.85, robo)
    for em, *_ in robo:
        k.som(em + .1, 'passo', .3)
    c.plano('proximo', 'palco-pronto', *quadro(k, 1241, 500, 1330))

    c = k.cena(4.62, 6.8)
    canto = nosso_jogo(c)
    for nome, col in (('robo', 0), ('cachorro', 2), ('foguete', 4)):
        c.peca('grande-' + nome, 'ator-' + nome, *canto(col, 2, 1.5), 1.5)
    c.plano('conjunto', 'helena')
    c = k.cena(6.8, 9.05)
    c.plano('medio-da-professora', 'helena', *quadro(k, 960, 380, 1240), atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', 4.85, 'apresentar', 1.7)
    k.gesto('helena', 7.05, 'bracos-abertos', 1.7)

    c = k.cena(9.05, 55.1).montar('passo-1')
    for nome, de, ate in (('quando', 13.7, 14.7), ('mover', 14.7, 15.7), ('som', 15.7, 16.7)):
        c.foco('gaveta', 'escolhida-' + nome, de, ate)
    p, q, r = primeira_ordem(c, 19.7, 20.8, 27.4, 28.4, 47.6, 48.9)
    c.anel(429, 225, .72, 22.4, 23.4)
    c.anel(*c.alvo(0, 2), .62, 24.0, 25.9)
    c.foco('seta', 'campo-seta-setas-1', 30.4, 32.6)
    c.foco('numero', 'campo-casas-setas-1', 33.0, 35.5)
    for i, casa in enumerate([(1, 0), (3, 1), (5, 1)]):
        c.marca(*casa, 36.2 + i * .75, 39.35)
    c.anel(*c.alvo(2, 2), .62, 39.8, 41.6)
    c.dedo(p, 21.3)
    c.dedo(q, 28.95, id='mao-azul')
    c.dedo([*r, c.rodar(51.15)], 51.75, id='mao-seta', entra=46.8)
    c.anda([(51.45, 0, 1, .6)])
    c.anel(*c.alvo(0, 1), .62, 52.7, 54.6)
    c.corta((9.05, *TODA), (10.5, *PALCO), (13.1, *GAVETAS), (16.85, *BLOCOS), (21.95, PROGRAMA, 235, 480), (23.6, *PALCO), (26.05, *BLOCOS), (30.05, PROGRAMA, 285, 480),
            (35.75, *PALCO), (39.5, *PERTO), (41.85, 'H'), (46.6, 412, 445, 700), (50.45, *PALCO), (52.3, *PERTO))
    k.gesto('helena', 42.0, 'e-agora', 1.4)
    k.gesto('helena', 43.8, 'cara-curiosa', 2.6)

    c = k.cena(55.1, None).montar('passo-1')
    p, q, r = primeira_ordem(c, 57.7, 59.1, 61.9, 63.0, 65.5, 66.8)
    c.dedo(p, 59.7)
    c.dedo(q, 63.55, id='mao-azul')
    c.dedo([*r, c.rodar(70.2)], 70.8, id='mao-seta')
    c.dedo([c.verificar(75.0)], 75.35, id='mao-verifica')
    c.anda([(70.5, 0, 1, .6)])
    c.anel(*c.alvo(0, 1), .62, 72.3, 73.7)
    c.corta((55.1, 'H'), (56.62, *BLOCOS), (64.4, 412, 445, 700), (68.1, *PALCO), (71.3, *PERTO), (73.9, *BAIXO))
    k.gesto('helena', 55.3, 'apresentar', 1.2)
    k.r['situacoes'] = [dict(acao='escolher a seta que manda o robô para cima', ilustracao='bloco-cima-6')]
    k.fechar(ID + '2')


# ── Parte 3 ─────────────────────────────────────────────────────────────────────────────────
def conta_e_escolhe(c, abre, quatro):
    """Toca no número do segundo Andar e escolhe o quatro: o bloco muda na frente da criança."""
    c.parte('bloco-dois-novo', B_QUATRO, de=quatro)
    c.foco('ordem-larga', DOIS, quatro + .2, quatro + 1.3)
    return c.menu(abre, quatro, 'campo-casas-casas-2', 'menu-casas-2', 'item-casas-2-3')


def parte3():
    k = ClipeRobo()
    k.oi(.82)
    c = k.cena(.82, 57.52).montar('passo-2')
    c.parte('bloco-comecar', B_COMECAR)
    c.parte('bloco-cima', B_CIMA)
    c.dedo([c.rodar(1.6, False)], 2.0, id='mao-roda', entra=.95)
    # O programa mudou: o robô volta para a primeira casa. Na contagem ele espera na casa de cima, de onde vai andar.
    c.anda([(1.9, 0, 1, .6), (12.1, 0, 2, .3), (26.45, 0, 1, .55), (27.15, 1, 1, .55), (32.5, 0, 1, .5), (47.2, 0, 2, .3), (49.3, 0, 1, .55),
            *((em, i + 1, 1, .6) for i, em in enumerate((50.32, 51.1, 52.1, 53.04)))])
    c.anel(*c.alvo(2, 2), .62, 5.4, 6.7)
    c.marca(4, 1, 6.9, 9.6)
    p = c.gaveta('mover', 10.7, 11.7, B_DOIS, DOIS, 'ordem')
    c.parte('bloco-dois', B_DOIS, de=12.15, ate=46.9)
    c.dedo(p, 12.3)
    c.foco('ordem', UM, 16.75, 17.85)
    c.foco('ordem', DOIS, 17.9, 20.05)
    c.foco('numero', 'campo-casas-casas-2', 20.45, 21.5)
    # Três segundos para pensar. Só então o robô mostra onde para.
    c.dedo([c.rodar(26.2)], 26.7, id='mao-teste')
    c.anel(*c.alvo(1, 1), .62, 28.6, 29.6)
    c.anel(*c.alvo(4, 2), .62, 29.75, 31.8)
    c.contagem((36.54, 37.45, 38.57, 39.52), None, 34.5, 40.8, 'mao-conta')
    c.marca(4, 1, 41.8, 43.8)
    c.dedo([*conta_e_escolhe(c, 45.0, 46.9), c.rodar(48.95)], 49.5, id='mao-numero', entra=44.05)
    c.marca(4, 1, 54.5, 57.3)
    c.corta((.82, *PALCO), (4.28, *PERTO), (9.68, *BLOCOS), (14.32, PROGRAMA, 315, 480), (20.18, PROGRAMA, 385, 480), (21.55, 'H'), (25.9, *PALCO), (27.8, *PERTO),
            (43.95, 400, 415, 640), (48.3, *PALCO), (49.95, *PERTO))
    k.gesto('helena', 21.65, 'e-agora', 1.05)
    k.gesto('helena', 23.0, 'cara-curiosa', 2.6)

    c = k.cena(57.52, 59.1).montar('passo-2')
    c.parte('bloco-comecar', B_COMECAR)
    c.parte('bloco-cima', B_CIMA)
    c.anda([])
    c.corta((57.52, 'H'))
    k.gesto('helena', 57.7, 'apresentar', 1.2)

    # A vez da criança mostra cada toque até o fim, com a mesma contagem.
    c = k.cena(59.1, None).montar('passo-2')
    c.parte('bloco-comecar', B_COMECAR)
    c.parte('bloco-cima', B_CIMA)
    p = c.gaveta('mover', 60.3, 61.4, B_DOIS, DOIS, 'ordem')
    c.parte('bloco-dois', B_DOIS, de=61.85, ate=72.3)
    c.dedo(p, 61.95)
    c.contagem((64.4, 65.12, 66.17, 66.92), None, 63.05, 68.0, 'mao-conta')
    c.dedo(conta_e_escolhe(c, 69.95, 72.3), 72.9, id='mao-numero', entra=69.0)
    c.dedo([c.rodar(74.7)], 75.2, id='mao-roda')
    c.anda([(73.0, 0, 2, .3), (74.98, 0, 1, .45), *caminho(75.5, .5, *((i, 1) for i in range(1, 5)))], inicio=(0, 1))
    c.marca(4, 1, 77.95, 80.3)
    c.dedo([c.verificar(81.5)], 81.9, id='mao-verifica')
    c.corta((59.1, *BLOCOS), (62.98, *PERTO), (68.8, 400, 415, 640), (73.88, *PALCO), (75.4, *PERTO), (80.35, *BAIXO))
    k.r['situacoes'] = [dict(acao='contar as casas em voz alta e escolher o mesmo número no bloco', ilustracao='bloco-dois-novo-2')]
    k.fechar(ID + '3', ritmo=[(12.9, 13.2, -.1), (48.31, 48.79, .17), (53.1, 53.6, .23)])


# ── Parte 4 ─────────────────────────────────────────────────────────────────────────────────
VAI = CAMINHO[:-1]


def tres_blocos(c):
    c.parte('bloco-comecar', B_COMECAR)
    c.parte('bloco-cima', B_CIMA)
    c.parte('bloco-quatro', B_QUATRO)


def chegada(c, azul, andar, seta, baixo, rosa, som):
    p = c.gaveta('mover', azul, andar, B_TRES, TRES, 'ordem')
    c.parte('bloco-tres', B_TRES, de=andar + .45, ate=baixo)
    p += c.menu(seta, baixo, 'campo-seta-setas-3', 'menu-setas-3', 'item-setas-3-3-baixo')
    c.parte('bloco-baixo', B_BAIXO, de=baixo)
    p += c.gaveta('som', rosa, som, B_SOM, SOM, 'ordem-som')
    c.parte('bloco-som', B_SOM, de=som + .45)
    return p


def parte4():
    k = ClipeRobo()
    k.oi(.64)
    c = k.cena(.64, 29.8).montar('passo-3')
    tres_blocos(c)
    p = chegada(c, 10.8, 11.6, 14.0, 15.6, 18.7, 20.0)
    c.anel(*c.alvo(4, 1), .62, 3.1, 4.4)
    c.marca(4, 2, 9.1, 9.95)
    c.foco('ordem-som', SOM, 21.1, 22.5)
    c.dedo(p[:2], 12.2)
    c.dedo(p[2:5], 16.2, id='mao-seta')
    c.dedo(p[5:], 20.6, id='mao-som')
    c.dedo([c.rodar(23.25)], 23.8, id='mao-roda')
    # Cada palavra tem o seu passo: subiu, passou, desceu e tocou.
    c.anda([*caminho(.8, .4, *VAI), (21.4, 0, 2, .2), (24.12, 0, 1, .6), *caminho(24.95, .5, *VAI[1:]), (27.12, 4, 2, .6)])
    k.som(28.15, 'palma-do-jogo', .8)
    c.corta((.64, *PALCO), (2.95, *PERTO), (4.5, 'H'), (8.87, *PERTO), (9.98, *BLOCOS), (12.88, 422, 605, 760), (17.4, 422, 365, 760), (20.75, 370, 455, 560), (22.62, *PALCO), (24.0, *PERTO))
    k.gesto('helena', 4.6, 'e-agora', 1.2)
    k.gesto('helena', 6.0, 'cara-curiosa', 2.5)

    c = k.cena(29.8, 31.4).montar('passo-3')
    tres_blocos(c)
    c.anda([])
    c.corta((29.8, 'H'))
    k.gesto('helena', 29.95, 'apresentar', 1.2)

    c = k.cena(31.4, None).montar('passo-3')
    tres_blocos(c)
    p = chegada(c, 32.6, 33.7, 36.5, 37.7, 40.1, 41.2)
    c.dedo(p[:2], 34.3)
    c.dedo(p[2:5], 38.3, id='mao-seta')
    c.dedo(p[5:], 41.8, id='mao-som')
    c.dedo([c.rodar(43.75)], 44.25, id='mao-roda')
    c.dedo([c.verificar(50.2)], 50.65, id='mao-verifica')
    c.anda([(44.0, 0, 1, .4), *caminho(44.42, .4, *VAI[1:]), (46.05, 4, 2, .4)])
    k.som(46.5, 'palma-do-jogo', .8)
    c.anel(*c.alvo(4, 2), .62, 47.0, 48.7)
    c.corta((31.4, *BLOCOS), (35.4, 422, 605, 760), (39.0, 422, 365, 760), (42.85, *PALCO), (44.4, *PERTO), (48.88, *BAIXO))
    k.r['situacoes'] = [dict(acao='escolher a seta que faz o robô descer até o foguete', ilustracao='bloco-baixo-2')]
    k.fechar(ID + '4', ritmo=[(4.65, 5.8, .62)])


# ── Parte 5 ─────────────────────────────────────────────────────────────────────────────────
def programa(c, sobe=None, tres=None):
    """O programa inteiro. `sobe`: quando a última seta passa de baixo para cima; `tres`: quando o quatro vira três."""
    c.parte('bloco-comecar', B_COMECAR)
    c.parte('bloco-cima', B_CIMA)
    c.parte('bloco-quatro', B_QUATRO, ate=tres)
    c.parte('bloco-baixo', B_BAIXO, ate=sobe)
    c.parte('bloco-som', B_SOM)
    if sobe:
        c.parte('bloco-sobe', B_SOBE, de=sobe)
    if tres:
        c.parte('bloco-perto', B_PERTO, de=tres)


def leva(c, pega, solta, de, para, dur):
    """O foguete vai com o dedo de uma casa para outra."""
    c.anel(*c.alvo(*de), .62, pega - .7, pega)
    c.peca('ator-foguete-vai', 'ator-foguete', *c.casa(*de), round(M['cena'][2] * c.e, 5), seca=True, mover=[mov(solta - dur, c.casa(*para), dur)])
    c.k.som(solta, 'madeira', .4)
    x, y = c.alvo(*para)
    return [(pega, *c.alvo(*de)), (solta, x, y, False, dur)]


def outras_casas(c, tempos, ate):
    """A escolha é da criança: todas as casas livres acendem, uma fileira de cada vez."""
    for em, lin in zip(tempos, (2, 1, 0, 3)):
        c.acende(lin, em, ate)


def parte5():
    k = ClipeRobo(dict(id=DEDE, x=560, y=150, escala=1.12, de=116.5), dict(id=DEBINHA, x=1370, y=216, escala=1.08, de=116.5))
    k.oi(.62)
    # Primeiro a Helena faz: o foguete vai para uma casa, o robô passa dele, ela conta e troca o número.
    c = k.cena(.62, 58.5).montar('do-seu-jeito', None)
    programa(c, tres=51.6)
    botao = c.centro('botao-comeco', .5, .55)
    azul = lambda de, ate: c.anel(*c.centro('botao-comeco', .5, .5), .66, de, ate)
    c.anda([(.8, 4, 1, .4), (1.35, 4, 2, .5), (11.6, 0, 2, .5),
            (31.82, 0, 1, .45), *caminho(32.32, .5, *VAI[1:]), (34.37, 4, 2, .5),
            (38.35, 0, 2, .5), (40.9, 0, 1, .5), (51.9, 0, 2, .3),
            (53.75, 0, 1, .45), *caminho(54.25, .5, (1, 1), (2, 1), (3, 1)), (55.8, 3, 2, .45)], inicio=(3, 1))
    c.anel(*c.alvo(4, 2), .62, 5.6, 7.4)
    azul(10.3, 11.45)
    c.dedo([(11.45, *botao)], 12.15)
    c.dedo(leva(c, 14.0, 15.9, (4, 2), (3, 2), 1.3), 16.5, id='mao-leva')
    c.marca(3, 2, 17.3, 19.4)
    outras_casas(c, (21.2, 21.9, 22.6, 23.3), 25.1)
    # Três segundos para pensar. Só então o robô faz o caminho antigo.
    c.dedo([c.rodar(31.52)], 32.07, id='mao-teste')
    c.anel(*c.alvo(4, 2), .62, 35.0, 36.0)
    c.anel(*c.alvo(3, 2), .62, 36.0, 37.2)
    azul(37.35, 38.2)
    c.dedo([(38.2, *botao)], 38.8, id='mao-volta')
    c.contagem((42.38, 43.13, 44.12), 58.5, 40.65, 45.2, 'mao-conta')
    c.marca(3, 1, 46.4, 48.5)
    c.dedo([*c.menu(49.75, 51.6, 'campo-casas-casas-quatro-2', 'menu-casas-quatro-2', 'item-casas-quatro-2-2'), c.rodar(53.45)], 54.05, id='mao-troca')
    c.foco('ordem-tres', DOIS, 51.85, 52.9)
    k.som(56.2, 'palma-do-jogo', .5)
    c.anel(*c.alvo(3, 2), .62, 56.5, 58.3)
    c.corta((.62, *PALCO), (7.55, 'H'), (9.95, *PALCO), (12.75, *CASAS), (25.2, 422, 395, 700), (27.05, 'H'), (31.17, *PALCO), (32.27, *CASAS), (37.2, *PALCO), (39.35, 'H'), (40.6, *CASAS),
            (48.6, 400, 415, 640), (52.97, *PALCO), (54.2, *CASAS))
    k.gesto('helena', 7.8, 'apresentar', 1.3)
    k.gesto('helena', 27.2, 'e-agora', .75)
    k.gesto('helena', 28.25, 'cara-curiosa', 2.6)
    k.gesto('helena', 39.5, 'bracos-abertos', 1.0)

    # Agora é a criança: a mesma casa da explicação, e o mesmo conserto. As outras casas acendem para ela escolher.
    k.gesto('helena', 58.75, 'apresentar', 1.4)
    c = k.cena(58.5, 118.5).montar('do-seu-jeito', None)
    programa(c, tres=88.5)
    c.anel(*c.centro('botao-comeco', .5, .5), .66, 61.15, 62.7)
    c.anda([(62.85, 0, 2, .5),
            (74.95, 0, 1, .4), *caminho(75.38, .42, *VAI[1:]), (77.1, 4, 2, .4),
            (79.2, 0, 1, .6), (88.9, 0, 2, .3),
            (90.4, 0, 1, .45), *caminho(90.88, .45, (1, 1), (2, 1), (3, 1)), (92.25, 3, 2, .45),
            (98.5, 0, 2, .3),
            (100.55, 0, 1, .45), *caminho(101.03, .45, (1, 1), (2, 1), (3, 1)), (102.4, 3, 2, .45), (103.5, 3, 1.5, .32), (103.85, 3, 2, .3)], inicio=(4, 2))
    c.dedo([(62.7, *botao)], 63.4)
    c.dedo(leva(c, 65.5, 67.5, (4, 2), (3, 2), 1.3), 68.1, id='mao-leva')
    c.marca(3, 2, 69.6, 71.2)
    outras_casas(c, (71.3, 71.7, 72.1, 72.5), 73.7)
    c.dedo([c.rodar(74.65)], 75.2, id='mao-testa')
    c.contagem((81.35, 82.25, 83.15), 93.0, 79.9, 84.0, 'mao-conta')
    c.foco('numero-largo', 'campo-casas-casas-quatro-2', 85.3, 85.88)
    c.foco('seta', 'campo-seta-setas-baixo-3', 85.95, 86.65)
    c.dedo([*c.menu(86.95, 88.5, 'campo-casas-casas-quatro-2', 'menu-casas-quatro-2', 'item-casas-quatro-2-2'), c.rodar(90.1)], 90.7, id='mao-muda')
    k.som(92.65, 'palma-do-jogo', .5)
    p = c.gaveta('mover', 95.95, 97.3, B_PULAR, PULAR, 'pular', pega=PEGA_PULAR)
    c.parte('bloco-pular', B_PULAR, dy=PULAR[1] - M[CURSO + B_PULAR][1], de=97.75)
    c.foco('pular', PULAR, 98.05, 99.1)
    c.dedo(p, 97.9, id='mao-extra')
    c.dedo([c.rodar(100.25)], 100.85, id='mao-pula')
    k.som(102.8, 'palma-do-jogo', .5)
    c.anel(*c.alvo(3, 2), .62, 104.4, 105.7)
    abre, confirma = 109.3, 117.0
    c.foco('enviar', 'botao-enviar', 107.2, abre)
    c.peca('escuro', 'robo-escurecer', *c.p(0, 0), c.e, abre, seca=True)
    c.parte('envio', 'envio', de=abre)
    c.foco('pergunta', 'pergunta-do-envio', 111.3, 115.0, id='janela-pergunta')
    c.foco('confirmar', 'botao-confirmar', 115.5, id='janela-foco')
    c.dedo([(109.1, *c.centro('botao-enviar', .6, .7))], 109.75, id='mao-envia')
    c.dedo([(confirma, *c.centro('botao-confirmar', .6, .7), True, .8)], 117.6, id='mao-confirma', entra=115.9)
    c.corta((58.5, 'H'), (60.73, *PALCO), (64.1, *CASAS), (73.72, *PALCO), (75.33, *CASAS), (84.25, 400, 415, 640), (89.35, *PALCO), (90.83, *CASAS), (93.05, 412, 325, 700), (97.32, 422, 500, 760),
            (99.25, *PALCO), (100.98, *CASAS), (106.4, 1130, 90, 560), (109.95, 683, 482, 900))

    # A janela fecha e a turma comemora de frente.
    c = k.cena(118.5, None, elenco=('helena', DEDE, DEBINHA))
    c.plano('conjunto', 'helena', atores=[('helena', 960, 78, 1.16)])
    for quem, em in (('helena', 118.75), (DEDE, 118.97), (DEBINHA, 119.15)):
        k.gesto(quem, em, 'comemorar', 1.5)
        k.gesto(quem, em, 'cara-feliz', 1.9)
    k.som(118.95, 'motivo-tres-notas', .35)
    k.r['situacoes'] = [dict(acao='escolher uma casa, contar e testar de novo', ilustracao='bloco-perto-3')]
    k.fechar(ID + '5')


def gerar():
    import sys
    partes = sys.argv[1:] or '12345'
    for n in partes:
        globals()[f'parte{n}']()


if __name__ == '__main__':
    gerar()
