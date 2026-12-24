"""Cadê o pássaro?, aula 1 da trilha de jogos do Explorador.

    python -B scripts/cursos/estudio/receita_cade_passaro.py [123]

A tela, os enquadramentos e os gestos sobre o Estúdio vêm de receita_robo_explorador.py. O que muda é o ritmo: depois
de cada passo a fala para (o tempo de ver do storyboard), e a mão, o toque e o resultado acontecem nesse silêncio. Por
isso os instantes saem do Relogio, que soma as pausas de cenas.json às palavras alinhadas (cade-passaro-tempos.json).
"""
import json
import re
import sys

import receita_robo_explorador as R
from arte_cena_viva import CASA
from arte_explorador import CENA_PRONTA, MEDIDAS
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
# "Eu toco no sapato": o alinhador pôs o "Eu" 0,3 s depois do ataque, e a pausa anterior partia a palavra.
TRATAMENTO = dict(sha256='991734bc9d8d659bcd72c36e2aa7fb1b3a3252497b19dae7bcc0d307f0c10a89',
                  tempos=[(0, 0), (17.13, 17.13), (17.84, 17.55), (17.95, 17.7), (18.05, 18.05), (TEMPOS['1']['fim'], TEMPOS['1']['fim'])])

# Enquadramentos: centro na tela de 1366 × 965 e largura no quadro.
FILEIRA = (1057, 622, 640)      # o palco embaixo e a fileira Personagens
BLOCOS = (420, 352, 640)        # as gavetas e o começo da mesa
MESA_TODA = (450, 375, 720)     # as gavetas e os dois programas
RODANDO = (990, 392, 720)       # Rodar, a pílula e o palco inteiro
BAIXO = (1100, 800, 660)        # a faixa Objetivos do projeto
# O bloco dentro da gaveta aberta.
NA_GAVETA = {nome: M[CURSO + 'pega-' + medida][:2] for nome, medida in (('tocar', 'um-0'), ('som', 'um-1'), ('pular', 'dois-3'))}


def palavras(fala):
    return re.findall(r'\w+', fala.lower())


def corrige(s):
    pares = TRATAMENTO['tempos']
    for (a, b), (c, d) in zip(pares, pares[1:]):
        if s <= c:
            return b + (s - a) * (d - b) / (c - a)
    return s


class Relogio:
    """O instante de cada frase no clipe: a tomada alinhada, a voz do Zappy no lugar da guia e as pausas somadas."""
    def __init__(self, parte, zappy=None):
        self.w = [list(p) for p in TEMPOS[str(parte)]['palavras']]
        fim = TEMPOS[str(parte)]['fim']
        if parte == 1:
            for p in self.w:
                p[1:] = [corrige(s) for s in p[1:]]
        if zappy:
            i, j = self.acha(zappy)
            z = TEMPOS['zappy']
            a, b = self.w[i][1], self.w[j][2]
            corta_a, corta_b = max(a - .09, (self.w[i - 1][2] + a) / 2), min(b + .09, (b + self.w[j + 1][1]) / 2)
            anda = z['fim'] - (corta_b - corta_a)
            self.w = self.w[:i] + [[p, corta_a + s, corta_a + e] for p, s, e in z['palavras']] + [[p, s + anda, e + anda] for p, s, e in self.w[j + 1:]]
            fim += anda
        self.pausa = {}
        paradas = [(e['ancora'], e['pausaS']) for e in CENAS[f'{ID}{parte}']['eventos'] if e.get('pausaS')]
        for ancora, s in sorted(paradas, key=lambda p: self.acha(p[0])[1]):
            j = self.acha(ancora)[1]
            prox = self.w[j + 1][1] if j + 1 < len(self.w) else fim
            mais = max(0, s - (prox - self.w[j][2]))
            for p in self.w[j + 1:]:
                p[1] += mais
                p[2] += mais
            fim += mais
            self.pausa[' '.join(palavras(ancora))] = s
        self.fim = fim

    def acha(self, fala, vez=1):
        q, todas = palavras(fala), [p[0] for p in self.w]
        onde = [i for i in range(len(todas) - len(q) + 1) if todas[i:i + len(q)] == q]
        if len(onde) < vez:
            raise SystemExit(f'fala ausente: {fala}')
        return onde[vez - 1], onde[vez - 1] + len(q) - 1

    def i(self, fala, mais=0., vez=1):
        return round(self.w[self.acha(fala, vez)[0]][1] + mais, 3)

    def f(self, fala, mais=0., vez=1):
        return round(self.w[self.acha(fala, vez)[1]][2] + mais, 3)

    def p(self, fala, mais=.02, vez=1):
        """Quando a pausa que vem depois da frase acaba."""
        return round(self.f(fala, vez=vez) + self.pausa[' '.join(palavras(fala))] + mais, 3)


class Mesa(R.Mesa):
    def peca(self, id, arte, x, y, escala=1, de=None, ate=None, **campos):
        # No tempo de ver a tela continua funcionando. Na pausa de pensar, o Estúdio recusa qualquer movimento.
        return R.Mesa.peca(self, id, arte, x, y, escala, de, ate, junto=True, **campos)

    def montar(self, parte, passaro=True):
        self.lisa()
        self.peca('moldura', 'robo-moldura', *self.p(-20, -20), self.e)
        self.parte('base', f'base-{parte}')
        self.parte('selo', 'selo-parado')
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

    def toca(self, em, x, y, antes=.75, fica=.55, toque=True):
        """A mão chega devagar, toca, fica um instante e sai para o resultado aparecer."""
        self.dedo([(round(em, 3), x, y, toque, .6)], round(em + fica, 3), id=f'mao-{len(self.ids)}', entra=round(em - max(antes, .75), 3))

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

    def pega(self, bloco, arte, destino, em, desde):
        """Toca no bloco da gaveta, e ele vai devagar até o lugar."""
        x, y = NA_GAVETA[bloco]
        self.foco(bloco, (x, y), desde, em)
        self.toca(em, x + 96, y + 52)
        self.peca(f'sai-{len(self.ids)}', CURSO + arte, *self.p(x, y), self.e, em, em + .72, seca=True, mover=[R.mov(em + .05, self.p(*destino), .62)])
        self.k.som(em + .68, 'madeira', .43)
        self.parte('bloco-' + bloco + str(len(self.ids)), arte, de=round(em + .7, 3))

    def roda(self, em, desde):
        self.anel(*self.centro('botao-rodar', .5, .5), .66, round(desde, 3), em)
        self.toca(em, *self.centro('botao-rodar', .55, .6))
        self.parte(f'selo-jogo{len(self.ids)}', 'selo-rodando', de=em)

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
        R.ClipeRobo.fechar(self, nome)
        for p in self.r['camera']:
            p['junto'] = True
        salvar_json(RAIZ / f'art/aulas/receitas/{self.pasta}/{nome}.json', self.r)


def pula(c, em, x, y, alto):
    """O pulo do bloco Pular: sobe e volta para a mesma casa."""
    return salto(x, y, x, y, alto, round(em, 3), .6)


def pronto(c, x, y, k, some=None, volta=None):
    """O jogo pronto da primeira parte. `some` e `volta`: quando o pássaro sai e aparece."""
    c.peca('palco-pronto', CURSO + 'pronto', x, y, k)
    dx, dy, s = CENA_PRONTA[0] - M[CURSO + 'pronto'][0], CENA_PRONTA[1] - M[CURSO + 'pronto'][1], CENA_PRONTA[2]
    c.peca('cena-pronta', 'cenario-floresta', x + dx * k, y + dy * k, round(s * k, 5))
    centro = lambda casa: (x + k * (dx + s * CASA[0] * (casa[0] + .5)), y + k * (dy + s * CASA[1] * (casa[1] + .5)))
    canto = lambda casa: tuple(a - b * s * k for a, b in zip(centro(casa), (55, 54)))
    c.peca('ator-cachorro-pronto', 'ator-cachorro', *canto(DOG), round(s * k, 5))
    c.peca('ator-passaro-pronto', 'ator-passaro', *canto(PAS), round(s * k, 5), ate=some, seca=True)
    if volta:
        c.peca('ator-passaro-volta', 'ator-passaro', *canto(PAS), round(s * k, 5), de=volta, seca=True)
    return (x + 56 * k, y + 50 * k), centro


# ── Parte 1 ─────────────────────────────────────────────────────────────────────────────────
def parte1():
    fala_z = 'Eu adoro brincar de esconder!'
    t = Relogio(1, fala_z)
    entra, promessa = t.i('o zappy também'), t.i('você vai montar', -.1)
    chamada, combinado = t.i('vamos começar', -.06), t.p('vamos começar')
    # Os dois entram antes da pausa e ficam escondidos até a cena deles.
    k = ClipePassaro(dict(id='zappy', x=1190, y=120, escala=1.1, de=round(entra - .3, 3), ate=round(promessa + .35, 3)),
                     dict(id=DEDE, x=850, y=230, escala=1, de=t.i('você vai montar', 1.2)),
                     dict(id=DEBINHA, x=1400, y=230, escala=1, de=t.i('você vai montar', 1.2)))
    k.r['tratamentoVoz'] = TRATAMENTO
    k.r['dialogos'] = [dict(ator='zappy', fala=fala_z, tomada=TEMPOS['zappy']['tomada'])]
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
    some, volta = t.f('some', .02), t.i('aparece', .12)
    c.peca('grande-passaro', 'ator-passaro', *canto(*PAS, 1.5), 1.5, ate=some, seca=True)
    c.peca('grande-passaro-volta', 'ator-passaro', *canto(*PAS, 1.5), 1.5, de=volta, seca=True)
    dx, dy = canto(*DOG, 1.5)
    responde = t.i('responde', .1)
    c.peca('onda', 'cade-ondas', dx + 82 - 165, dy + 81 - 99, 1.1, responde, round(responde + .62, 3), seca=True)
    k.som(responde, 'palma-do-jogo', .7)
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
    x, y, e = 700, 160, 1.85
    bandeira, centro = pronto(c, x, y, e, round(verde + .3, 3), rs)
    c.anel_livre = lambda p, q, de, ate: c.peca(f'contorno-anel{len(c.ids)}', 'contorno-redondo', p[0] - 60 * q, p[1] - 60 * q, q, round(de, 3), None if ate is None else round(ate, 3), seca=True)
    um, dois = t.i('cada personagem', .1), t.i('tem a sua resposta', .15)
    perto = t.i('toque na bandeira', -.08)
    c.anel_livre(centro(DOG), .95, um, dois)
    c.anel_livre(centro(PAS), .95, dois, round(perto - .3, 3))
    c.anel_livre(bandeira, 1.4, perto + .1, verde)
    c.mao(round(perto + .25, 3), (verde, (bandeira[0] + 8, bandeira[1] + 14), True, .7), sai=round(verde + .6, 3), id='mao-bandeira')
    k.som(rs, 'sinal', .25)
    cao, ave = t.i('no cachorro', .15), t.i('no pássaro', .15, vez=1)
    c.anel_livre(centro(DOG), .95, cao, None)
    c.anel_livre(centro(PAS), .95, ave, None)
    ponta = lambda casa: (centro(casa)[0] + 16, centro(casa)[1] + 30)
    c.mao(round(cao - .95, 3), (cao, ponta(DOG), False, .7), (ave, ponta(PAS), False, .55), id='mao-dois')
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
    um = t.i('sapato', .1)
    foco = lambda p, a, b: c.peca(f'contorno-placa{len(c.ids)}', 'cade-foco-plaquinha', p[0] - 14, p[1] - 14, 1, round(a, 3), round(b, 3), seca=True)
    foco(sapato, t.i('eu toco no', -.02), um)
    c.mao(round(um - .8, 3), (um, no(sapato), True, .65), sai=round(um + .5, 3), id='mao-sapato')
    pulo = t.i('dedé pula', .32)
    k.gesto(DEDE, pulo, 'pular', .8, junto=True)
    k.gesto(DEDE, pulo, 'cara-feliz', 2.0, junto=True)
    k.som(pulo + .72, 'passo', .45)
    pergunta = 'E se eu tocar na mão aberta, quem responde?'
    para, depois = t.i('mão aberta', .15), t.p(pergunta)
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
    k.gesto(DEBINHA, t.i('cada um tem', .5), 'apresentar', 1.6, 'plaquinha-mao-5', junto=True)
    perto = t.i('eu toco no', -.1)
    c.plano('conjunto', DEDE, ate=perto, atores=[('helena', 330, 130, 1.12)])
    c.plano('proximo', 'plaquinha-sapato', *quadro(k, 1215, 610, 1400), de=perto)
    c.planos[-1]['compor'].append(dict(ids=['helena'], ocultar=True, firme=True))
    k.gesto('helena', round(de + .4, 3), 'apresentar', 1.5)


# ── Parte 2 ─────────────────────────────────────────────────────────────────────────────────
TOCAR, SOM = 'bloco-um-0-sz-frame-cv-tocar', 'bloco-um-1-sz-cv-som'
L_TOCAR, L_SOM = M[CURSO + TOCAR][:2], M[CURSO + SOM][:2]
QUEM = (211, 9)                 # o personagem dentro do Ao tocar


def verifica(c, t):
    ini = t.i('toque em verificar projeto')
    em = t.i('projeto', .1)
    c.foco('verificar', 'botao-verificar', ini - .05)
    c.toca(em, *c.centro('botao-verificar', .7, .7), antes=.95, fica=.8)
    return round(ini - .1, 3)


def vez(k, t, parte):
    """Agora é a sua vez: a Helena ao lado da mesa como a criança encontra a dela."""
    frase = 'Agora é a sua vez!'
    c = k.cena(t.i(frase, -.08), t.p(frase)).montar(parte)
    k.gesto('helena', t.i(frase, .22), 'apresentar', 1.1, junto=True)
    return c


def parte2():
    t = Relogio(2)
    k = ClipePassaro()
    vira = t.i('agora é a sua vez', -.08)
    c = k.cena(None, vira).montar('passo-1')
    f1, f2, f3, f4 = 'Vamos montar o nosso, começando pelo cachorro.', 'Primeiro, eu escolho quem vai responder.', 'Este é o Ao tocar: ele espera um toque no personagem.', 'E este é o Som.'
    c.marca(DOG, t.i('cachorro'), t.f(f1, 1.4))
    k.gesto('helena', t.i(f1, .35), 'apresentar', 1.5)
    c.escolhe('cachorro', t.i('quem vai responder', .55), t.i('eu escolho', .1))
    # Com a gaveta aberta, a fala explica o bloco. Só depois ele vai para a mesa.
    em = t.f(f3, .55)
    abre = t.i(f3, .75)
    c.parte('bloco-tracejado', 'fantasma', ate=em)
    c.abre('quando', abre, t.i(f3, .05), round(em + .05, 3))
    c.pega('tocar', TOCAR, L_TOCAR, em, abre + .3)
    c.foco('quem', (L_TOCAR[0] + QUEM[0], L_TOCAR[1] + QUEM[1]), em + 1.0, em + 2.3)
    em, abre = t.f(f4, .8), t.i(f4, .8)
    c.abre('som', abre, t.i(f4, .05), round(em + .05, 3))
    c.pega('som', SOM, L_SOM, em, abre + .3)
    # O menu do som: cada figura acende e toca o som dela. A Helena fica com a palma, a mesma da vez da criança.
    menu = 'Eu posso escolher o som:'
    abre = t.f(menu, .2)
    c.foco('campo', 'campo-som', t.i('escolher o som'), abre)
    c.toca(abre, *c.centro('campo-som', .55, .6))
    deixa, livre = 'Eu vou deixar a palma.', 'No seu jogo, você pode escolher o som que quiser!'
    fecha = t.f(livre, .95)
    c.parte('menu-som', 'menu-som', de=abre, ate=round(fecha + .15, 3))
    sons = [('palma', 'palma-do-jogo', .8), ('sino', 'sino-do-jogo', .5), ('bichinho', 'bichinho-do-jogo', .5)]
    for i, (nome, efeito, volume) in enumerate(sons):
        c.foco('item', f'item-som-{i}', t.i(nome), t.i(sons[i + 1][0], -.05) if i < 2 else t.p(nome + '.'))
        k.som(t.f(nome, .15), efeito, volume)
    palma = c.centro('item-som-0', .55, .6)
    todas = t.i('você pode escolher', -.05)
    c.foco('item', 'item-som-0', t.i(deixa), todas)
    c.toca(t.f(deixa, .05), *palma, toque=False)
    c.foco('sons', 'item-som-0', todas, fecha)
    c.toca(fecha, *palma)
    # O jogo roda, e nada acontece até o toque.
    c.roda(t.i('rodar', .2), t.i('eu apertei rodar', .02))
    em = t.f('ele espera o meu toque', .25)
    c.toca(em, *c.alvo(*DOG))
    c.som_do_cachorro(em + .1, 'palma-do-jogo')
    c.corta((None, 'H'), (t.p(f1), *FILEIRA), (t.p(f2), *BLOCOS), (t.p(livre), *RODANDO))

    c = vez(k, t, 'passo-1')
    c.parte('bloco-tracejado', 'fantasma')
    c.corta((None, 'H'))
    c = k.cena(t.p('Agora é a sua vez!'), None, antes=vira).montar('passo-1')
    c.escolhe('cachorro', t.f('escolha o cachorro', .1), t.i('escolha o cachorro', .1))
    fantasma = montar_programa(c, t, 'amarela', 'quando', 'toque no ao tocar', 'tocar', TOCAR, L_TOCAR)
    c.parte('bloco-tracejado', 'fantasma', ate=fantasma)
    montar_programa(c, t, 'rosa', 'som', 'toque no som', 'som', SOM, L_SOM)
    outro = 'Pode ser a palma ou outro som.'
    c.foco('campo', 'campo-som', t.i(outro), t.p(outro))
    c.roda(t.f('aperte rodar', .1), t.i('aperte rodar', .05))
    em = t.f('depois toque no cachorro', .2)
    c.marca(DOG, t.i('toque no cachorro', .1), em)
    c.toca(em, *c.alvo(*DOG))
    c.som_do_cachorro(em + .1, 'palma-do-jogo')
    c.corta((None, *FILEIRA), (t.p('escolha o cachorro'), *BLOCOS), (t.p(outro), *RODANDO), (verifica(c, t), *BAIXO))
    k.r['situacoes'] = [dict(acao='tocar no cachorro para ele fazer o som', ilustracao='ator-cachorro-1')]
    k.fechar(ID + '2')


def montar_programa(c, t, cor, gaveta, toque, bloco, arte, destino, desenho=None):
    """Dois passos: a gaveta abre e espera; depois o bloco vai para a mesa. Devolve o instante do toque no bloco."""
    abre, em = t.f(f'na gaveta {cor}', .15), t.f(toque, .15)
    c.abre(gaveta, abre, t.i(f'na gaveta {cor}', .05), round(em + .05, 3), desenho)
    c.pega(bloco, arte, destino, em, abre + .55)
    return em


# ── Parte 3 ─────────────────────────────────────────────────────────────────────────────────
OUTRO, PULAR = 'bloco-dois-2-sz-frame-cv-tocar', 'bloco-dois-3-sz-cv-pular'
L_OUTRO, L_PULAR = M[CURSO + OUTRO][:2], M[CURSO + PULAR][:2]


def do_cachorro(c):
    c.parte('bloco-tocar', TOCAR)
    c.parte('bloco-som', SOM)
    return c


def com_pulo(c, *quando):
    """O pássaro do palco, com os pulos dele."""
    x, y = c.casa(*PAS)
    s = round(M['cena'][2] * c.e, 5)
    c.peca('ator-passaro', 'ator-passaro', x, y, s, seca=True, mover=[p for em in quando for p in pula(c, em, x, y, 34)])
    for em in quando:
        c.k.som(em + .56, 'passo', .4)


def parte3():
    t = Relogio(3)
    k = ClipePassaro()
    vira = t.i('agora é a sua vez', -.08)
    c = do_cachorro(k.cena(None, vira).montar('passo-2', passaro=False))
    f1, pergunta, nada, f3 = 'O cachorro já tem o programa dele.', 'Se eu tocar no pássaro agora, acontece alguma coisa?', 'Nada!', 'O pássaro ainda não tem programa.'
    c.foco('programa', L_TOCAR, t.i('já tem', .1), t.f(f1, 1.7))
    k.gesto('helena', t.i(f1, .3), 'apresentar', 1.4)
    # O jogo já está rodando. A mão chega perto e espera a criança pensar.
    c.parte('selo-jogo', 'selo-rodando', de=t.p(f1))
    x, y = c.alvo(*PAS)
    depois = t.p(pergunta)
    perto = t.i('no pássaro agora', .3)
    c.dedo([(perto, x + 62, y + 24, False, .75), (round(depois + .4, 3), x, y + 8, True, .3)], round(depois + 1.2, 3), id='mao-passaro', entra=round(perto - .9, 3))
    c.peca('vaga', 'cade-vaga', *c.p(*L_OUTRO), c.e, de=t.i(f3, .15), ate=t.p(f3), seca=True)
    f4 = 'Por isso, eu escolho o pássaro antes de pegar o bloco.'
    c.escolhe('passaro', t.i('pássaro antes', .55), t.i('eu escolho', .1))
    f5 = 'Pego outro Ao tocar, e olha quem está dentro dele!'
    abre, em = t.i(f5, .75), t.f('pego outro ao tocar', .45)
    c.abre('quando', abre, t.i(f5, .05), round(em + .05, 3), 'quando-passaro')
    c.pega('tocar', OUTRO, L_OUTRO, em, abre + .25)
    c.foco('quem', (L_OUTRO[0] + QUEM[0], L_OUTRO[1] + QUEM[1]), t.f('dentro dele', -.2), t.f(f5, 2.4))
    f6 = 'Embaixo, o Pular.'
    abre, em = t.i(f6, .7), t.f(f6, .7)
    c.abre('mover', abre, t.i(f6, .02), round(em + .05, 3))
    c.pega('pular', PULAR, L_PULAR, em, abre + .3)
    f7 = 'Agora os dois respondem, cada um do seu jeito.'
    c.roda(t.i(f7, .75), t.i(f7, .02))
    ave, cao = t.f(f7, -.1), t.f(f7, 1.35)
    com_pulo(c, ave + .1)
    c.toca(ave, x, y + 8, fica=.35)
    c.toca(cao, *c.alvo(*DOG))
    c.som_do_cachorro(cao + .1, 'palma-do-jogo')
    c.corta((None, 'H'), (t.p(f1), *RODANDO), (t.i(f3, -.02), *MESA_TODA), (t.p(f3), *FILEIRA), (t.p(f4), *MESA_TODA), (t.p(f6), *RODANDO))

    do_cachorro(vez(k, t, 'passo-2')).corta((None, 'H'))
    c = do_cachorro(k.cena(t.p('Agora é a sua vez!'), None, antes=vira).montar('passo-2', passaro=False))
    c.escolhe('passaro', t.f('escolha o pássaro', .1), t.i('escolha o pássaro', .1))
    montar_programa(c, t, 'amarela', 'quando', 'toque no ao tocar', 'tocar', OUTRO, L_OUTRO, 'quando-passaro')
    montar_programa(c, t, 'azul', 'mover', 'toque no pular', 'pular', PULAR, L_PULAR)
    c.roda(t.f('aperte rodar', .1), t.i('aperte rodar', .05))
    ave, cao = t.f('depois toque nos dois', .1), t.f('depois toque nos dois', 1.55)
    com_pulo(c, ave + .1)
    c.toca(ave, x, y + 8, fica=.35)
    c.toca(cao, *c.alvo(*DOG))
    c.som_do_cachorro(cao + .1, 'palma-do-jogo')
    c.corta((None, *FILEIRA), (t.p('escolha o pássaro'), *MESA_TODA), (t.p('toque no pular'), *RODANDO), (verifica(c, t), *BAIXO))
    k.r['situacoes'] = [dict(acao='tocar no pássaro e no cachorro, e cada um responder do seu jeito', ilustracao='ator-passaro-1')]
    k.fechar(ID + '3')


if __name__ == '__main__':
    for n in (sys.argv[1] if len(sys.argv) > 1 else '123'):
        globals()['parte' + n]()
