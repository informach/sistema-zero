"""Receitas dos vídeos de criação de jogos da Faísca: o Estúdio da Cena Viva funciona dentro do vídeo.

    python scripts/cursos/estudio/receita_cena_viva.py

Escreve art/aulas/receitas/criacao-de-jogos-faisca/*.json. A tela é a do editor (arte_cena_viva.py): a mão toca, a gaveta
abre, o bloco sai dela e encaixa, e o jogo roda no palco. Todas as posições vêm de cena-viva-medidas.json.
"""
import json

from arte_cena_viva import CASA, DEDO, MEDIDAS
from receita_trilha import Cena, Clipe, T, mais

TODAS = json.loads(MEDIDAS.read_text(encoding='utf8'))
ORDEM = ['palco-grande', 'grande-', 'moldura', 'base', 'selo', 'palco', 'cena', 'ator', 'fantasma', 'bloco', 'vaga', 'gaveta', 'aberta', 'contorno', 'sai', 'pergunta', 'verificar', 'toque', 'mao']
CHEIA = (288, 45, 1.05)       # a tela sozinha no quadro
AO_LADO = (650, 70, .94)       # a tela com a Helena à esquerda
MAO = .62


class Tela(Cena):
    """Uma cena com o Estúdio. `onde`: (x, y, escala) da tela de 1280 × 800 no quadro."""
    def montar(self, aula, onde, cenario, rodando=False):
        self.aula, self.m, (self.x0, self.y0, self.e) = aula, TODAS[aula], onde
        x, y, k = onde
        self.peca('moldura', 'moldura', x - 24 * k, y - 24 * k, k)
        self.parte('base', f'{aula}-base')
        self.parte('selo', f'{aula}-selo-' + ('rodando' if rodando else 'parado'))
        self.parte('palco', f'{aula}-palco')
        cx, cy, ck = self.m['cena']
        self.peca('cena', f'cenario-{cenario}', *self.p(cx, cy), round(ck * self.e, 5))
        return self

    def peca(self, *a, **campos):
        """A mão e os blocos param em pontos exatos: o trajeto não é encurtado pelo ritmo da fala."""
        p = super().peca(*a, **campos)
        p.pop('ajustarAoRitmoDaFala', None)
        return p

    def p(self, x, y):
        return self.x0 + self.e * x, self.y0 + self.e * y

    def parte(self, id, nome, dx=0, dy=0, de_aula=None, **campos):
        m = TODAS[de_aula or self.aula][nome]
        return self.peca(id, nome, *self.p(m[0] + dx, m[1] + dy), self.e, seca=True, **campos)

    def casa(self, col, lin):
        """O canto da figura que fica na casa (coluna, linha), a partir de 0."""
        cx, cy, ck = self.m['cena']
        return self.p(cx + ck * (CASA[0] * (col + .5) - 55), cy + ck * (CASA[1] * (lin + .5) - 54))

    def ator(self, id, col, lin, **campos):
        return self.peca('ator-' + id, 'ator-' + id, *self.casa(col, lin), round(self.m['cena'][2] * self.e, 5), **campos)

    def meio(self, nome, dx=.5, dy=.5, desloca=(0, 0), de_aula=None):
        x, y, w, h = TODAS[de_aula or self.aula][nome]
        return self.p(x + desloca[0] + w * dx, y + desloca[1] + h * dy)

    def mao(self, entra, *paradas, sai=None, fora=(1500, 1120)):
        """A mão chega, toca e segue. `paradas`: (instante da chegada, (x, y), toca?)."""
        canto = lambda p: (p[0] - DEDO[0] * MAO, p[1] - DEDO[1] * MAO)
        x, y = canto(fora)
        passos = []
        for em, ponto, toca in paradas:
            a, b = canto(ponto)
            passos.append(dict(em=mais(em, -.55), x=round(a, 2), y=round(b, 2), duracao=.5, arco=0))
            if toca:
                self.peca(f'toque{len(self.ids)}', 'toque', ponto[0] - 42, ponto[1] - 42, .7, de=em, ate=mais(em, .3), seca=True)
                self.k.som(em, 'clique', .55)
        if sai:
            passos.append(dict(em=sai, x=round(x, 2), y=round(y, 2), duracao=.5, arco=0))
        self.peca('mao', 'mao', x, y, MAO, de=entra, mover=passos, bordaLivre=True)


class ClipeJogo(Clipe):
    pasta, prefixo, firme = 'criacao-de-jogos-faisca', 'faisca-cv-', True

    def cena(self, de, ate, antes=None, elenco=()):
        c = Tela(self, len(self.cenas) + 1, de, ate, True, antes, elenco)
        self.cenas.append(c)
        return c

    def fechar(self, nome):
        posicao = lambda p: max((len(o), i) for i, o in enumerate(ORDEM) if p['id'].startswith(o))[1]
        self.r['pecas'].sort(key=posicao)
        for i, c in enumerate(self.cenas):      # quem não está na cena fica escondido
            c.frente = False
        super().fechar(nome)


def quadro(k, x, y, w):
    """Zoom e centro para uma largura `w` de quadro, sem passar das bordas."""
    z = 1920 / w
    meio_x, meio_y = 960 / z, 540 / z
    return round(z, 3), round(min(max(x, meio_x), 1920 - meio_x), 1), round(min(max(y, meio_y), 1080 - meio_y), 1)


ANDAR_DA_GAVETA = (146 - 153, 95 - 181)      # do lugar encaixado até o lugar do bloco na gaveta


# ── Aula 1 · Oi, Gato! ─────────────────────────────────────────────────────────────────────
def a01_p02():
    """O gato anda: a bandeira tracejada, a gaveta azul e o bloco que encaixa sozinho."""
    aula, andar = 'oi-gato', 'pega-tres-estrelas-bloco-01-andar'
    k = ClipeJogo('faisca-fin-quarto', [dict(id='helena', x=330, y=70, escala=1.16)])
    k.r['situacoes'] = [dict(acao='o gato anda quando o Andar está embaixo do Começar', ilustracao='bloco-andar-2')]

    a = T('é para isso que servem', -.1)
    c = k.cena(None, a, elenco=['helena'])
    c.peca('palco-grande', 'cenario-praia', 640, 190, .98)
    gx, gy = 640 + .98 * (CASA[0] * .5 - 55), 190 + .98 * (CASA[1] * 2.5 - 54)
    c.peca('grande-gato', 'ator-gato', gx, gy, .98)
    c.peca('pergunta', 'interrogacao', gx + 4, gy - 128, .68, de=T('por que ele não', .05), ate=T('porque ninguém contou', .4), entrada='crescer')
    c.plano('conjunto', 'palco-grande')
    k.gesto('helena', T('o gato está parado', .1), 'apresentar', 1)

    b = T('agora é com você', .02)
    c = k.cena(a, b).montar(aula, CHEIA, 'praia')
    c.ator('gato', 0, 2)
    toca = T('aparece o bloco começar', .15)
    c.parte('fantasma', f'{aula}-fantasma', ate=toca, pulsar=[T('olha a bandeira piscando', .1), T('olha a bandeira piscando', .9)])
    c.parte('bloco-comecar', f'{aula}-bloco-00-comecar', de=toca)
    abre, pega = T('ela abre', -.05), T('ele encaixa sozinho', -.25)
    fecha = mais(pega, .12)
    gaveta = f'{aula}-gaveta-mover'
    c.parte('gaveta', gaveta, de=abre, ate=fecha)
    bx, by, bw, bh = c.m[gaveta + '-botao']
    c.peca('aberta', 'gaveta-escolhida', *c.p(bx - 6, by - 6), c.e, de=abre, ate=fecha, seca=True)
    c.peca('contorno-andar', 'contorno-andar', *c.p(146 - 7, 95 - 7), c.e, de=T('com as pegadas é', .1), ate=pega, seca=True)
    mx, my, *_ = TODAS['pega-tres-estrelas'][andar]
    dx, dy = ANDAR_DA_GAVETA
    fim = c.p(mx, my)
    c.parte('sai-andar', andar, dx, dy, de_aula='pega-tres-estrelas', de=pega, ate=mais(pega, .62),
            mover=[dict(em=mais(pega, .06), x=round(fim[0], 2), y=round(fim[1], 2), duracao=.5, arco=0)])
    c.parte('bloco-andar', andar, de_aula='pega-tres-estrelas', de=mais(pega, .6))
    k.som(mais(pega, .56), 'madeira', .5)
    na_gaveta = c.p(146 + 60, 95 + 58)
    c.mao(T('olha a bandeira piscando', -.2),
          (T('olha a bandeira piscando', .75), c.meio(f'{aula}-fantasma', .62, .75), False),
          (toca, c.meio(f'{aula}-fantasma', .62, .75), True),
          (abre, c.p(bx + bw * .6, by + bh * .7), True),
          (T('com as pegadas é', .5), (na_gaveta[0] + 60, na_gaveta[1]), False),
          (pega, (na_gaveta[0] + 60, na_gaveta[1]), True),
          sai=mais(pega, .35))
    x, y = c.p(430, 330)
    c.plano('conjunto', 'moldura', ate=T('olha a bandeira piscando', -.35), sai=0)
    perto, cx, cy = quadro(k, x, y, 1120)
    volta = T('o gato já sabe', -.05)
    c.plano('proximo', 'fantasma', perto, cx, cy, de=T('olha a bandeira piscando', .25), ate=toca, entra=.6)
    c.plano('proximo', 'bloco-comecar', perto, cx, cy, de=toca, ate=volta, sai=.6)
    c.plano('conjunto', 'base', de=mais(volta, .6))
    bandeira = c.p(765, 199)
    c.peca('contorno-bandeira', 'contorno-redondo', bandeira[0] - 60 * .6, bandeira[1] - 60 * .6, .6, de=T('tocar na bandeira verde', .1), seca=True)

    c = k.cena(b, None, antes=T('tocar na bandeira verde', .3), elenco=['helena']).montar(aula, AO_LADO, 'praia')
    c.ator('gato', 0, 2)
    c.parte('fantasma', f'{aula}-fantasma', pulsar=[T('toque na bandeira que', .1), T('toque na bandeira que', .9)])
    v = T('toque em verificar projeto', -.1)
    c.peca('verificar', 'botao-verificar', 1060, 860, 1, de=v, entrada='crescer')
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('agora é com você', .3), 'apresentar', 1.4)
    k.fechar('criacao-de-jogos-faisca-a01-p02')


def a01_p03():
    """Anda e depois pula: o jogo roda, o Pular encaixa embaixo do Andar e a fila acende na ordem."""
    aula, tres = 'oi-gato', 'pega-tres-estrelas'
    andar, pular = f'{tres}-bloco-01-andar', f'{aula}-bloco-02-pular'
    k = ClipeJogo('faisca-fin-quarto', [dict(id='helena', x=330, y=70, escala=1.16)])
    k.r['situacoes'] = [dict(acao='o gato anda e depois pula', ilustracao='bloco-pular-3')]

    def fila(c):
        c.parte('bloco-comecar', f'{aula}-bloco-00-comecar')
        c.parte('bloco-andar', andar, de_aula=tres)

    a = T('faz comigo um passinho', -.1)
    c = k.cena(None, a, elenco=['helena']).montar(aula, AO_LADO, 'praia', rodando=True)
    fila(c)
    x, y = c.casa(1, 2)
    c.ator('gato', 0, 2, mover=[dict(em=T('o seu gato já anda', .35), x=round(x, 2), y=round(y, 2), duracao=.9, arco=0)])
    k.som(T('o seu gato já anda', .35), 'passo', .5)
    c.plano('conjunto', 'helena')

    b = T('o bloco do pulo', .02)
    c = k.cena(a, b, elenco=['helena'])
    c.plano('conjunto', 'helena', atores=[('helena', 960, 60, 1.16)])
    k.gesto('helena', T('um passinho e depois', .1), 'dedos-andando', 1)
    k.gesto('helena', T('um pulo', .1), 'comemorar', .7)

    d = T('agora é com você', .02)
    c = k.cena(b, d, antes=T('e depois um pulo', .6)).montar(aula, CHEIA, 'praia')
    fila(c)
    c.ator('gato', 1, 2)
    abre, pega = T('gaveta azul é este', .35), T('ele encaixa embaixo', -.2)
    fecha, gaveta = mais(pega, .12), f'{aula}-gaveta-mover'
    c.parte('gaveta', gaveta, de=abre, ate=fecha)
    bx, by, bw, bh = c.m[gaveta + '-botao']
    c.peca('aberta', 'gaveta-escolhida', *c.p(bx - 6, by - 6), c.e, de=abre, ate=fecha, seca=True)
    px, py, pw, ph = c.m[pular]
    na_gaveta = (145, 201)           # onde o Pular fica na gaveta
    c.peca('contorno-pular', 'contorno-pular', *c.p(na_gaveta[0] - 7, na_gaveta[1] - 7), c.e, de=T('com a setinha para', .05), ate=pega, seca=True)
    fim = c.p(px, py)
    c.parte('sai-pular', pular, na_gaveta[0] - px, na_gaveta[1] - py, de=pega, ate=mais(pega, .62),
            mover=[dict(em=mais(pega, .06), x=round(fim[0], 2), y=round(fim[1], 2), duracao=.5, arco=0)])
    c.parte('bloco-pular', pular, de=mais(pega, .6))
    k.som(mais(pega, .56), 'madeira', .5)
    dedo = c.p(na_gaveta[0] + 105, na_gaveta[1] + 52)
    c.mao(T('o bloco do pulo', .15), (abre, c.p(bx + bw * .6, by + bh * .7), True), (T('com a setinha para', .5), (dedo[0] + 50, dedo[1] + 20), False),
          (pega, dedo, True), sai=mais(pega, .35))
    mx, my, *_ = TODAS[tres][andar]
    troca, apaga = T('o de baixo vem', 0), T('então o que o', .05)
    c.peca('contorno-de-cima', 'contorno-andar', *c.p(mx - 7, my - 7), c.e, de=T('o de cima acontece', .05), ate=troca, seca=True)
    c.peca('contorno-de-baixo', 'contorno-pular', *c.p(px - 7, py - 7), c.e, de=troca, ate=apaga, seca=True)
    perto, cx, cy = quadro(k, *c.p(430, 330), 1120)
    c.plano('proximo', 'bloco-andar', perto, cx, cy)

    c = k.cena(d, None, antes=T('faz por último', .4), elenco=['helena']).montar(aula, AO_LADO, 'praia')
    fila(c)
    c.ator('gato', 0, 2)
    v = T('toque em verificar projeto', -.1)
    c.peca('verificar', 'botao-verificar', 1060, 860, 1, de=v, entrada='crescer')
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('agora é com você', .3), 'apresentar', 1.4)
    k.fechar('criacao-de-jogos-faisca-a01-p03')


if __name__ == '__main__':
    a01_p02()
    a01_p03()
