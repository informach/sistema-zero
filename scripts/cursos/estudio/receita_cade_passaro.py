"""Cadê o pássaro?, aula 1 da trilha de jogos do Explorador.

    python -B scripts/cursos/estudio/receita_cade_passaro.py [123]

Os gestos seguem os tempos da tomada e os controles medidos no Estúdio expandido.
"""
import json
from relogio_da_fala import Relogio
import sys

import receita_robo_explorador as R
from arte_cena_viva import CASA
from arte_explorador import MEDIDAS
from receita_cena_viva import quadro
from receita_trilha import RAIZ, salto, salvar_json

CURSO, ID = 'cade-o-passaro-', 'criacao-de-jogos-explorador-a02-p0'
M = json.loads(MEDIDAS.read_text(encoding='utf8'))['cade-o-passaro']
R.M, R.CURSO = M, CURSO         # a mesa do robô, com a tela deste curso
R.ORDEM = [n for o in R.ORDEM for n in (o, *{'fundo': ['plaquinha'], 'palco': ['arrumacao'], 'ator': ['onda', 'vaga']}.get(o, []))]
DEDE, DEBINHA = 'dede-crianca', 'debinha-crianca'
TEMPOS = json.loads((RAIZ / 'scripts/cursos/estudio/cade-passaro-tempos.json').read_text(encoding='utf8'))
CENAS = {c['clipe']: c for c in json.loads((RAIZ / 'docs/aulas-interativas/explorador/criacao-de-jogos/producao-flat2d/cenas.json').read_text(encoding='utf8'))['clipes']}
DOG, PAS = (1, 2), (4, 2)
# O alinhador tomou o início de "Eu toco" por silêncio e comprimiu a primeira frase da montagem.
AJUSTE = {
    1: dict(sha256='a0400d125ffcc400ad4d38b73ef5740c2fe3aaa8d83d91ae86c1373400ee1ef7',
            tempos=[[1.48, 1.48], [1.51, 1.56], [1.99, 1.9], [2.33, 2.33], [21.97, 21.97], [22.69, 22.35], [22.76, 22.52], [22.88, 22.81], [23.01, 23.01]]),
    2: dict(sha256='a3d5dd1c60f9feaec0df3992fd6ebf68e5c62b0c7a53679c7de822abfed6663f',
            tempos=[[0, 0], [1.46, .06], [1.52, .4], [1.62, .76], [1.65, .83], [1.71, 1.21], [1.78, 1.78],
                    [37.21, 37.21], [38.09, 37.64], [38.17, 37.84], [38.2, 37.89], [38.3, 38.35], [38.9, 38.9],
                    [74.09, 74.09], [74.12, 74.47], [74.16, 74.56], [74.63, 74.63],
                    [76.53, 76.59], [76.99, 76.73], [77.32, 77.25], [77.88, 77.56], [77.98, 77.78], [78.46, 78.46],
                    [103.29, 103.29], [103.68, 103.69], [103.91, 104.15], [104.52, 104.52]]),
    3: dict(sha256='970467dbdc54dd36b3efc36927ab1236f690138569009e51f7256cf881c4f503',
            tempos=[[2.17, 2.17], [2.33, 2.4], [2.39, 2.8], [2.48, 2.99], [2.79, 3.02], [3.23, 3.17], [3.6, 3.6],
                    [5.97, 5.97], [6.67, 6.32], [6.98, 6.98], [54.59, 54.59], [54.87, 55.18], [54.93, 55.36],
                    [56.16, 55.73], [56.24, 56.24], [58.33, 58.33], [58.39, 58.81], [59.19, 59.19],
                    [75.87, 75.87], [76.18, 76.33], [76.68, 76.68]]),
}


def relogio(n, fala=None):
    return Relogio('cade-passaro-tempos.json', n, CENAS[ID + str(n)], fala, AJUSTE.get(n))


# Enquadramentos: centro na tela de 1366 × 965 e largura no quadro.
FILEIRA = (1064, 567, 620)      # o palco embaixo e a fileira Personagens
BLOCOS = (360, 302, 600)        # as gavetas e o começo da mesa
MESA_TODA = (360, 308, 646)     # as gavetas e os dois programas
RODANDO = (1045, 370, 640)       # Rodar, a pílula e o palco inteiro
BAIXO = (1082, 815, 550)        # a faixa Objetivos do projeto
# O bloco dentro da gaveta aberta.
NA_GAVETA = {nome: M[CURSO + 'pega-' + medida][:2] for nome, medida in (('tocar', 'um-0'), ('som', 'um-1'), ('pular', 'dois-3'))}


class Mesa(R.Mesa):
    def peca(self, id, arte, x, y, escala=1, de=None, ate=None, **campos):
        # No tempo de ver a tela continua funcionando. Na pausa de pensar, o Estúdio recusa qualquer movimento.
        return R.Mesa.peca(self, id, arte, x, y, escala, de, ate, junto=True, **campos)

    def montar(self, parte, passaro=True):
        self.lisa()
        self.peca('moldura', 'robo-moldura', *self.p(-20, -20), self.e)
        self.parte('base', f'base-{parte}')
        self.parte('selo', 'selo-rodando')
        self.parte('palco', 'palco')
        cx, cy, ck = M['cena']
        self.peca('cena', 'cenario-floresta', *self.p(cx, cy), round(ck * self.e, 5))
        self.ator('cachorro', *DOG)
        if passaro:
            self.ator('passaro', *PAS)
        return self

    def foco(self, arte, nome, de, ate=None):
        x, y = M[CURSO + nome][:2] if isinstance(nome, str) else nome
        self.peca(f'contorno-{arte}{len(self.ids)}', 'cade-foco-' + arte, *self.p(x - 14, y - 14), self.e, round(de, 3), None if ate is None else round(ate, 3), seca=True)

    def marca(self, casa, de, ate):
        cx, cy, k = M['cena']
        self.peca(f'casa{len(self.ids)}', 'cade-foco-casa', *self.p(cx + CASA[0] * casa[0] * k - 14, cy + CASA[1] * casa[1] * k - 14), self.e, round(de, 3), round(ate, 3), seca=True)

    def toca(self, em, x, y, fica=.42, leva=.68):
        px, _ = self.p(x, y)
        self.dedo([(round(em, 3), x, y, True, leva)], round(em + fica, 3), id=f'mao-{len(self.ids)}',
                  entra=round(em - leva - .07, 3), fora=(px + 65, 1110))

    def escolhe(self, quem, em, desde):
        """Um personagem da fileira. O palco mostra quem ficou escolhido."""
        self.foco('personagem', 'personagem-' + quem, desde, em)
        self.toca(em, *self.centro('personagem-' + quem, .55, .6))
        self.parte('arrumacao-' + quem, 'arrumacao-' + quem, de=em)
        self.marca(DOG if quem == 'cachorro' else PAS, em + .1, em + 1.75)

    def abre(self, nome, em, desde, ate, arte=None):
        """Abre a gaveta. Ela fica aberta até o bloco ser tocado."""
        self.foco('gaveta', 'escolhida-' + nome, desde, em)
        self.toca(em, *self.centro('escolhida-' + nome, .55, .62))
        self.parte(f'gaveta-{len(self.ids)}', 'gaveta-' + (arte or nome), de=em, ate=ate)

    def pega(self, bloco, arte, destino, em, desde, ate=None):
        """Toca no bloco da gaveta, e ele vai devagar até o lugar."""
        x, y = NA_GAVETA[bloco]
        self.foco(bloco, (x, y), desde, em)
        self.toca(em, x + 96, y + 52)
        self.peca(f'sai-{len(self.ids)}', CURSO + arte, *self.p(x, y), self.e, em, em + .72, seca=True, mover=[R.mov(em + .05, self.p(*destino), .62)])
        self.k.som(em + .68, 'madeira', .43)
        self.parte('bloco-' + bloco + str(len(self.ids)), arte, de=round(em + .7, 3), ate=ate)

    def roda(self, em, desde):
        self.anel(*self.centro('botao-rodar', .5, .5), .66, round(desde, 3), em)
        self.toca(em, *self.centro('botao-rodar', .55, .6))

    def som_do_cachorro(self, em, efeito):
        cx, cy, k = M['cena']
        x, y = cx + CASA[0] * 1.5 * k, cy + CASA[1] * 2.5 * k
        q = .5
        for n in (0, .42):
            self.peca(f'onda{len(self.ids)}', 'cade-ondas', *self.p(x - 150 * q, y - 90 * q), round(q * self.e, 4), round(em + n, 3), round(em + n + .3, 3), seca=True)
        self.k.som(em, efeito, .8 if efeito.startswith('palma') else .5)


class ClipePassaro(R.ClipeRobo):
    def cena(self, de, ate, antes=None, elenco=('helena',)):
        c = Mesa(self, len(self.cenas) + 1, de, ate, True, antes, elenco)
        self.cenas.append(c)
        return c

    def som(self, em, efeito, volume, junto=True):
        R.ClipeRobo.som(self, round(em, 3), efeito, volume, junto)

    def fechar(self, nome):
        parte = int(nome[-1])
        if parte in AJUSTE:
            self.r['tratamentoVoz'] = AJUSTE[parte]
        R.ClipeRobo.fechar(self, nome)


def pula(c, em, x, y, alto):
    """O pulo do bloco Pular: sobe e volta para a mesma casa."""
    return salto(x, y, x, y, alto, round(em, 3), .6)


def pronto(c, x, y, k, some=None, volta=None, pulo=None):
    """O jogo pronto da primeira parte. `some` e `volta`: quando o pássaro sai e aparece."""
    c.peca('palco-pronto', CURSO + 'pronto', x, y, k)
    dx, dy, s = M['cena-pronta'][0] - M[CURSO + 'pronto'][0], M['cena-pronta'][1] - M[CURSO + 'pronto'][1], M['cena-pronta'][2]
    c.peca('cena-pronta', 'cenario-floresta', x + dx * k, y + dy * k, round(s * k, 5))
    centro = lambda casa: (x + k * (dx + s * CASA[0] * (casa[0] + .5)), y + k * (dy + s * CASA[1] * (casa[1] + .5)))
    canto = lambda casa: tuple(a - b * s * k for a, b in zip(centro(casa), (55, 54)))
    c.peca('ator-cachorro-pronto', 'ator-cachorro', *canto(DOG), round(s * k, 5))
    c.peca('ator-passaro-pronto', 'ator-passaro', *canto(PAS), round(s * k, 5), ate=some, seca=True)
    if volta:
        c.peca('ator-sombra', 'cade-sombra', *canto(PAS), round(s * k, 5), de=volta, seca=True)
        c.peca('ator-passaro-volta', 'cade-ave', *canto(PAS), round(s * k, 5), de=volta, seca=True, mover=pula(c, pulo, *canto(PAS), 78))
    return (x + 56 * k, y + 50 * k), centro


# ── Parte 1 ─────────────────────────────────────────────────────────────────────────────────
def parte1():
    fala_z = 'Eu adoro brincar de esconder!'
    t = relogio(1, fala_z)
    entra, promessa = t.i('zappy também', -.08), t.i('você vai montar', -.1)
    chamada, combinado = t.i('vamos começar', -.06), t.p('vamos começar')
    # Os dois entram antes da pausa e ficam escondidos até a cena deles.
    k = ClipePassaro(dict(id='zappy', x=1190, y=120, escala=1.1, de=round(entra - .3, 3), ate=round(promessa + .35, 3)),
                     dict(id=DEDE, x=850, y=230, escala=1, de=t.i('você vai montar', 1.2)),
                     dict(id=DEBINHA, x=1400, y=230, escala=1, de=t.i('você vai montar', 1.2)))
    k.r['dialogos'] = [dict(ator='zappy', fala=fala_z, tomada=TEMPOS['zappy']['tomada'],
                            retiming=[[0, 0], [.3, .3], [.4, .42], [.45, .5], [.46, .69], [.47, .75],
                                      [.5, .91], [.98, .98], [1.36, 1.36]])]
    k.oi(round(entra - .06, 3))

    c = k.cena(round(entra - .06, 3), promessa, elenco=('helena', 'zappy'))
    perto = t.i('eu adoro', -.2)
    c.plano('conjunto', 'zappy', ate=perto, atores=[('helena', 640, 70, 1.3)])
    c.plano('proximo', 'zappy', *quadro(k, 1090, 400, 1240), de=perto, atores=[('helena', 640, 70, 1.3)])
    k.gesto('helena', round(entra + .15, 3), 'apontar-d', 1.0, 'zappy')
    k.gesto('helena', t.i('eu adoro', .1), 'olhar', 1.7, 'zappy')

    # A promessa aparece: o cachorro responde com um som, e o pássaro some e volta.
    c = k.cena(promessa, chamada)
    canto = R.nosso_jogo(c)
    c.peca('grande-cachorro', 'ator-cachorro', *canto(*DOG, 1.5), 1.5)
    some, volta = t.f('some', .02), t.i('aparece', .28)
    c.peca('grande-passaro', 'ator-passaro', *canto(*PAS, 1.5), 1.5, ate=some, seca=True)
    c.peca('grande-passaro-volta', 'ator-passaro', *canto(*PAS, 1.5), 1.5, de=volta, seca=True)
    dx, dy = canto(*DOG, 1.5)
    responde = t.i('responde', .1, 1)
    c.peca('onda', 'cade-ondas', dx + 82 - 165, dy + 81 - 99, 1.1, responde, round(responde + .62, 3), seca=True)
    k.som(responde, 'bichinho-do-jogo', .44)
    k.som(volta, 'sinal', .25)
    c.plano('conjunto', 'helena')
    k.gesto('helena', t.i('você vai montar', .25), 'apresentar', 1.5)

    c = k.cena(chamada, combinado)
    c.plano('medio-da-professora', 'helena', 1.97, 960, 324, atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', round(chamada + .25, 3), 'bracos-abertos', round(t.f('vamos começar', -.1) - chamada - .25, 3))

    jogo = t.i('no jogo é igual', -.06)
    plaquinhas(k, t, combinado, jogo, chamada)

    c = k.cena(jogo, None)
    c.lisa()
    verde, rs = t.f('bandeira verde', .05), t.i('voltar', .1)
    x, y, e = 700, 154, 1.78
    cao, ave = t.i('no cachorro', .08), t.i('no pássaro', -.14)
    bandeira, centro = pronto(c, x, y, e, round(verde + .08, 3), rs, ave + .04)
    c.anel_livre = lambda p, q, de, ate: c.peca(f'contorno-anel{len(c.ids)}', 'contorno-redondo', p[0] - 60 * q, p[1] - 60 * q, q, round(de, 3), None if ate is None else round(ate, 3), seca=True)
    um, dois = t.i('cada personagem', .1), t.i('tem a sua resposta', .15)
    perto = t.i('toque na bandeira', -.08)
    c.anel_livre(centro(DOG), .95, um, dois)
    c.anel_livre(centro(PAS), .95, dois, round(perto - .3, 3))
    c.anel_livre(bandeira, 1.4, perto + .1, verde)
    c.mao(round(perto + .25, 3), (verde, (bandeira[0] + 8, bandeira[1] + 14), True, .7), sai=round(verde + .6, 3), id='mao-bandeira')
    k.som(rs, 'sinal', .25)
    c.anel_livre(centro(DOG), .95, cao - .5, cao + .2)
    c.anel_livre(centro(PAS), .95, ave - .38, ave)
    ponta = lambda casa: (centro(casa)[0] + 6, centro(casa)[1] + 12)
    c.mao(round(cao - .95, 3), (cao, ponta(DOG), True, .65), (ave, ponta(PAS), True, .48), sai=round(ave + .14, 3), id='mao-dois')
    k.som(cao + .08, 'bichinho-do-jogo', .48)
    k.som(ave + .6, 'passo', .32)
    c.plano('conjunto', 'helena', ate=perto)
    c.plano('proximo', 'palco-pronto', *quadro(k, 1241, 500, 1330), de=perto)
    k.gesto('helena', round(jogo + .3, 3), 'apresentar', 1.4)
    k.r['situacoes'] = [dict(acao='tocar na plaquinha do sapato e só o Dedé pular', ilustracao='plaquinha-sapato-5'),
                        dict(acao='tocar na bandeira e esperar o pássaro voltar', ilustracao='palco-pronto-6')]
    k.fechar(ID + '1')


def plaquinhas(k, t, de, ate, antes):
    """O combinado: tocar na plaquinha de um só mexe com ele."""
    c = k.cena(de, ate, antes=antes, elenco=('helena', DEDE, DEBINHA))
    c.peca('fundo', 'robo-sala', 0, 0, fundoIntegral=True, frente=False)
    sapato, aberta = (1010, 466), (1560, 466)
    c.peca('plaquinha-sapato', 'cade-plaquinha-sapato', *sapato)
    c.peca('plaquinha-mao', 'cade-plaquinha-mao', *aberta)
    no = lambda p: (p[0] + 150, p[1] + 150)
    um = t.i('toco no sapato', .58)
    foco = lambda p, a, b: c.peca(f'contorno-placa{len(c.ids)}', 'cade-foco-plaquinha', p[0] - 14, p[1] - 14, 1, round(a, 3), round(b, 3), seca=True)
    for placa, quem, fala, alvo in [(sapato, DEDE, 'a plaquinha do sapato', 'plaquinha-sapato-5'),
                                     (aberta, DEBINHA, 'a da mão aberta', 'plaquinha-mao-5')]:
        inicio = t.i(fala, .15)
        foco(placa, inicio, inicio + 2.6)
        k.gesto(quem, inicio, 'apontar-d', 2.35, alvo, junto=True)
    foco(sapato, t.i('eu toco no', -.02), um)
    c.mao(round(um - .8, 3), (um, no(sapato), True, .65), sai=round(um + .5, 3), id='mao-sapato')
    pulo = t.i('dedé pula', .32)
    k.gesto(DEDE, pulo, 'pular', .8, junto=True)
    k.gesto(DEDE, pulo, 'cara-feliz', 2.0, junto=True)
    k.som(pulo + .72, 'passo', .45)
    pergunta = 'E se eu tocar na mão aberta, quem responde?'
    para, depois = t.i('tocar na mão aberta', .56), t.p(pergunta)
    foco(aberta, t.i('e se eu tocar', .1), depois + .4)
    # A mão para antes da plaquinha e espera a criança pensar. Primeiro vem o toque; a Debinha só levanta as mãos depois dele.
    toque = round(depois + .4, 3)
    bate = toque + .55
    c.mao(round(para - .9, 3), (para, (aberta[0] + 170, aberta[1] + 322), False, .75), (toque, no(aberta), True, .36), sai=round(depois + .95, 3), id='mao-aberta')
    for quem in (DEDE, DEBINHA):
        k.gesto(quem, t.f(pergunta, .25), 'cara-curiosa', 2.5, junto=True)
    for n in range(3):
        k.gesto(DEBINHA, round(bate + .95 * n, 3), 'palma', junto=True)
    k.gesto(DEBINHA, round(bate, 3), 'cara-feliz', 3.2, junto=True)
    k.gesto(DEBINHA, round(bate + .95 * 3 - .05, 3), 'repouso', junto=True)
    k.gesto(DEDE, t.i('e o dedé fica', .1), 'cara-feliz', 2.4, junto=True)
    k.gesto(DEDE, t.i('cada um tem', .1), 'apresentar', 1.6, 'plaquinha-sapato-5', junto=True)
    k.gesto(DEBINHA, t.i('cada um tem', .24), 'apresentar', 1.6, 'plaquinha-mao-5', junto=True)
    perto = t.i('eu toco no', -.1)
    c.plano('conjunto', DEDE, ate=perto, atores=[('helena', 330, 130, 1.12)])
    c.plano('proximo', 'plaquinha-sapato', *quadro(k, 1215, 610, 1400), de=perto)
    c.planos[-1]['compor'].append(dict(ids=['helena'], ocultar=True, firme=True))
    k.gesto('helena', round(de + .4, 3), 'apresentar', 1.5)


# ── Parte 2 ─────────────────────────────────────────────────────────────────────────────────
TOCAR, SOM = 'bloco-um-0-sz-frame-cv-tocar', 'bloco-um-1-sz-cv-som'
L_TOCAR, L_SOM = M[CURSO + TOCAR][:2], M[CURSO + SOM][:2]
QUEM = (211, 9)                 # o personagem dentro do Ao tocar


def vez(k, t, parte):
    """Agora é a sua vez: a Helena ao lado da mesa como a criança encontra a dela."""
    frase = 'Agora é a sua vez!'
    c = k.cena(t.i(frase, -.08), t.proxima(frase, -.04)).montar(parte)
    k.gesto('helena', t.i(frase, .22), 'apresentar', 1.1, junto=True)
    return c




BICHO = 'bloco-bicho-1-sz-cv-som'
MENU = (405, 266, 480)


def teste(c, t, vez_crianca):
    if vez_crianca:
        c.roda(t.f('aperte rodar', .1), t.i('aperte rodar'))
        em = t.f('depois toque no cachorro', .16)
        c.marca(DOG, t.i('depois toque', .16), em)
    else:
        c.roda(t.f('agora eu aperto rodar', .25), t.i('agora eu aperto', .08))
        em = t.f('eu toco nele aqui no palco', -.18)
    c.toca(em, *c.alvo(*DOG), fica=.25)
    c.som_do_cachorro(em + .08, 'bichinho-do-jogo')


def programa_cachorro(c, t, vez_crianca):
    if vez_crianca:
        personagem, quando, tocar = 'escolha o cachorro', 'abra a gaveta amarela', 'toque no ao tocar'
        rosa, som, campo, bicho = 'abra a gaveta rosa', 'toque no som', 'toque na figura do som', 'pode ser o bichinho'
    else:
        personagem, quando, tocar = 'eu toco no cachorro', 'abro a gaveta amarela', 'eu toco no bloco'
        rosa, som, campo, bicho = 'sons moram na gaveta rosa', 'eu toco no som', 'eu toco na figura', 'vou escolher o bichinho'
    c.escolhe('cachorro', t.f(personagem, .08), t.i(personagem, .05))
    abre, pega = t.f(quando, -.05), t.f(tocar, .05)
    c.parte('bloco-tracejado', 'fantasma', ate=pega)
    c.abre('quando', abre, t.i(quando), pega + .05)
    c.pega('tocar', TOCAR, L_TOCAR, pega, abre + .6)
    if not vez_crianca:
        c.foco('quem', (L_TOCAR[0] + QUEM[0], L_TOCAR[1] + QUEM[1]), t.i('olha o cachorro'), t.f('este bloco é dele', .2))
    abre, pega = t.f(rosa, -.05), t.f(som, .12)
    c.abre('som', abre, t.i(rosa), pega + .05)
    mostra, escolhe = t.f(campo, -.03), t.f(bicho, .08)
    c.pega('som', SOM, L_SOM, pega, abre + .56, ate=escolhe)
    c.foco('campo', 'campo-som', t.i(campo if vez_crianca else 'esta figura'), mostra)
    c.toca(mostra, *c.centro('campo-som', .55, .6))
    c.parte('menu-som', 'menu-som', de=mostra, ate=escolhe)
    if vez_crianca:
        c.foco('sons', 'item-som-0', mostra + .3, t.i(bicho))
        c.foco('item', 'item-som-2', t.i(bicho), escolhe)
    else:
        for i, (a, b) in enumerate([('três a palma', 'o sino'), ('o sino', 'e o bichinho'), ('e o bichinho', 'eu vou escolher')]):
            c.foco('item', f'item-som-{i}', t.i(a, .32 if i == 0 else 0), t.i(b))
        c.foco('item', 'item-som-2', t.i('eu vou escolher'), escolhe)
    c.toca(escolhe, *c.centro('item-som-2'))
    c.parte('bloco-bicho', BICHO, de=escolhe)
    c.foco('campo', 'campo-som', escolhe + .25, escolhe + 1.45)
    teste(c, t, vez_crianca)


def parte2():
    # A gravação longa dizia "gazeta". Apenas esta frase foi regravada pela Helena.
    rosa = 'Abra a gaveta rosa, a da música.'
    marcas = [[0, 0], [.37, .08], [.44, .31], [.47, .35], [.72, .79], [1.38, 1.38]]
    t = Relogio('cade-passaro-tempos.json', 2, CENAS[ID + '2'], rosa, AJUSTE[2], 'gaveta', marcas)
    k = ClipePassaro()
    k.r['dialogos'] = [dict(ator='helena', fala=rosa, tomada=TEMPOS['gaveta']['tomada'], regravacao=True, retiming=marcas)]
    vira = t.i('agora é a sua vez', -.08)
    c = k.cena(None, vira).montar('passo-1')
    k.gesto('helena', .15, 'apresentar', 1.45)
    k.gesto('helena', t.i('cada personagem'), 'bracos-abertos', 1.8)
    k.gesto('helena', t.i('no seu jogo'), 'apresentar', 1.6)
    c.marca(DOG, t.i('o cachorro e o pássaro'), t.i('e o pássaro'))
    c.marca(PAS, t.i('e o pássaro'), t.i('a primeira regra'))
    c.marca(DOG, t.i('quando eu tocar'), t.f('ele faz um som'))
    programa_cachorro(c, t, False)
    c.corta((None, 'H'), (t.i('a mesa está'), *R.TODA), (t.i('no palco estão'), *RODANDO),
            (t.i('cada personagem'), 'H'), (t.i('eu escolho de quem'), *FILEIRA),
            (t.i('agora eu abro'), *BLOCOS), (t.i('este bloco com'), 330, 230, 480, .65),
            (t.i('eu toco no bloco'), *BLOCOS), (t.i('olha o cachorro'), *MENU, .6),
            (t.i('falta dizer'), 'H'), (t.i('os sons moram'), *BLOCOS),
            (t.i('esta figura'), *MENU, .65), (t.i('no seu jogo'), 'H'),
            (t.i('agora eu aperto'), *RODANDO))
    c = vez(k, t, 'passo-1')
    c.parte('bloco-tracejado', 'fantasma')
    c.corta((None, 'H'))
    c = k.cena(t.proxima('agora é a sua vez', -.04), None, antes=vira).montar('passo-1')
    programa_cachorro(c, t, True)
    c.corta((None, *FILEIRA), (t.i('abra a gaveta amarela'), *BLOCOS),
            (t.i('toque na figura do som'), *MENU, .55),
            (t.i('aperte rodar', -.5), *RODANDO), c.verifica(t))
    k.r['situacoes'] = [dict(acao='tocar no cachorro para ele fazer o som', ilustracao='ator-cachorro-1')]
    k.fechar(ID + '2')


OUTRO, PULAR = 'bloco-dois-2-sz-frame-cv-tocar', 'bloco-dois-3-sz-cv-pular'
L_OUTRO, L_PULAR = M[CURSO + OUTRO][:2], M[CURSO + PULAR][:2]


def do_cachorro(c):
    c.parte('bloco-tocar', TOCAR)
    c.parte('bloco-som', BICHO)
    return c


def com_pulo(c, *quando):
    """O pássaro do palco, com os pulos dele."""
    x, y = c.casa(*PAS)
    s = round(M['cena'][2] * c.e, 5)
    c.peca('ator-sombra', 'cade-sombra', x, y, s, seca=True)
    c.peca('ator-passaro', 'cade-ave', x, y, s, seca=True, mover=[p for em in quando for p in pula(c, em, x, y, 34)])
    for em in quando:
        c.k.som(em + .56, 'passo', .4)


def programa_passaro(c, t, vez_crianca):
    if vez_crianca:
        escolha, quando, tocar = 'escolha o pássaro', 'abra a gaveta amarela', 'toque no ao tocar'
        mover, pula = 'abra a gaveta azul', 'toque no pular'
        botao, ave, cao = 'aperte rodar', t.f('toque no pássaro', .2), t.f('agora toque no cachorro', -.08)
    else:
        escolha, quando, tocar = 'primeiro eu toco no pássaro', 'abro a gaveta amarela', 'eu toco no ao tocar'
        mover, pula = 'o pulo mora na gaveta azul', 'eu toco nele'
        botao, ave, cao = 'vou apertar rodar', t.f('eu toco no pássaro', -.07, 2), t.f('eu toco no cachorro', -.04)
    c.escolhe('passaro', t.f(escolha, .08), t.i(escolha, .15))
    abre, em = t.f(quando, .02), t.f(tocar, .14)
    c.abre('quando', abre, t.i(quando), em + .05, 'quando-passaro')
    c.pega('tocar', OUTRO, L_OUTRO, em, abre + .45)
    if not vez_crianca:
        c.foco('quem', (L_OUTRO[0] + QUEM[0], L_OUTRO[1] + QUEM[1]), t.i('olha quem'), t.f('dele o pássaro', .08))
    abre, em = t.f(mover, .02), t.f(pula, .06)
    c.abre('mover', abre, t.i(mover), em + .05)
    c.pega('pular', PULAR, L_PULAR, em, abre + .55)
    if not vez_crianca:
        c.foco('programa', L_TOCAR, t.i('um do cachorro'), t.i('e um do pássaro'))
        c.foco('programa', L_OUTRO, t.i('e um do pássaro'), t.f('e um do pássaro', .2))
    c.roda(t.f(botao, .1), t.i(botao))
    com_pulo(c, ave + .06)
    c.toca(ave, *c.alvo(*PAS), fica=.24)
    c.toca(cao, *c.alvo(*DOG), fica=.24)
    c.som_do_cachorro(cao + .08, 'bichinho-do-jogo')


def parte3():
    t, k = relogio(3), ClipePassaro()
    vira = t.i('agora é a sua vez', -.08)
    c = do_cachorro(k.cena(None, vira).montar('passo-2', passaro=False))
    k.gesto('helena', .22, 'apresentar', 1.25)
    c.foco('programa', L_TOCAR, .35, t.f('já responde ao toque'))
    pergunta = 'acontece alguma coisa'
    x, y = c.alvo(*PAS)
    depois = t.p(pergunta)
    perto = t.i('no pássaro agora', .54)
    c.dedo([(perto, x + 59, y + 22, False, .68), (round(depois + .43, 3), x, y + 7, True, .3)],
           round(depois + .71, 3), id='mao-passaro', entra=round(perto - .81, 3))
    c.foco('quem', (L_TOCAR[0] + QUEM[0], L_TOCAR[1] + QUEM[1]), t.i('os blocos da mesa'), t.i('o pássaro precisa'))
    c.peca('vaga', 'cade-vaga', *c.p(*L_OUTRO), c.e, de=t.i('o pássaro precisa'), ate=t.i('primeiro'), seca=True)
    programa_passaro(c, t, False)
    c.corta((None, 'H'), (t.i('se eu tocar'), *RODANDO), (t.i('os blocos da mesa', .28), *MESA_TODA),
            (t.i('primeiro'), *FILEIRA), (t.i('abro a gaveta'), *MESA_TODA),
            (t.i('olha quem'), 359, 330, 480, .65), (t.i('o pulo mora'), *MESA_TODA),
            (t.i('este bloco'), 326, 252, 480, .62), (t.i('eu toco nele'), *MESA_TODA),
            (t.i('vou apertar'), *RODANDO))
    do_cachorro(vez(k, t, 'passo-2')).corta((None, 'H'))
    c = do_cachorro(k.cena(t.proxima('agora é a sua vez', -.04), None, antes=vira).montar('passo-2', passaro=False))
    programa_passaro(c, t, True)
    c.corta((None, *FILEIRA), (t.i('abra a gaveta amarela'), *MESA_TODA), (t.i('aperte rodar'), *RODANDO), c.verifica(t))
    k.r['situacoes'] = [dict(acao='tocar no pássaro e no cachorro, e cada um responder do seu jeito', ilustracao='ator-passaro-1')]
    k.fechar(ID + '3')


if __name__ == '__main__':
    for n in (sys.argv[1] if len(sys.argv) > 1 else '123'):
        globals()['parte' + n]()
