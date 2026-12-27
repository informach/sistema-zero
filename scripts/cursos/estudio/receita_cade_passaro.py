"""Cadê o pássaro?, aulas 1 e 2 da trilha de jogos do Explorador.

    python -B scripts/cursos/estudio/receita_cade_passaro.py [123456]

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
    # O alinhamento juntou o "não" da resposta ao fim da pergunta e encurtou o Rodar.
    4: dict(sha256='4d810dfd948ac57ac99c60e0f72637adda593ffaab5f4bc6e64909a22ba39124',
            tempos=[[0, 0], [.35, .045], [.53, .53], [9.29, 9.29], [10.05, 9.79], [10.4, 10.4],
                    [33.36, 33.17], [33.82, 33.82], [55.55, 55.58], [55.71, 56.26], [56.65, 56.65],
                    [58.69, 58.69], [59.15, 59.53], [59.33, 60.02], [60.1, 60.1],
                    [63.33, 63.33], [63.48, 63.77], [64.17, 64.17], [88.8, 88.8], [89.12, 89.26], [89.7, 89.7]]),
    5: dict(sha256='08de4751af0e4bf4b825499bbee35cd7b58e6b0b9aae1f20a29d66b5fc9f355e',
            tempos=[[2.78, 2.78], [3.51, 2.95], [3.62, 3.29], [3.86, 3.82], [4.08, 4.45],
                    [4.12, 4.76], [4.86, 4.86], [9.38, 9.38], [9.78, 10.31], [9.83, 10.79],
                    [9.87, 11.18], [11.31, 11.31], [52.82, 52.81], [53.28, 53.09], [53.61, 53.61],
                    [76, 76], [76.31, 76.41], [76.78, 76.78], [77.84, 77.84], [78.3, 78.42], [78.92, 78.78], [79.14, 79.14]]),
    6: dict(sha256='91c240e6807ac4f5a81a7724212c3cbb776bbb7b09cac74705f32250936f0e87',
            tempos=[[0, 0], [.44, .49], [.55, .95], [.76, 1.27], [1.42, 1.42], [3.22, 3.22],
                    [3.59, 4.03], [4.38, 4.38], [7.09, 7.09],
                    [43.19, 43.19], [43.73, 43.95], [44.36, 44.36],
                    [80.51, 80.57], [81.51, 81.01], [81.58, 81.32], [81.64, 81.66], [81.91, 81.91],
                    [105.28, 105.28], [105.55, 105.78], [105.84, 105.84], [119.59, 119.59], [119.95, 120.01], [120.49, 120.49]]),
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
        if parte == 6:
            # Nas duas explicações separadas pelo desafio, as mesmas peças entram duas vezes.
            # Os alvos da câmera são preservados. A mão que arrasta tem seu próprio trajeto.
            def grupo(p, cena):
                if p['id'] in ('mao-arrasto-5', 'bloco-aparecer-5', 'sai-arrasto-5'):
                    return 'arrasto'
                if cena in ('5', '7') and p['id'].startswith(('gaveta', 'menu', 'bloco', 'sai', 'aviso', 'contorno')):
                    return '3'
                return cena
            self.emendar((*R.REPETE, 'gaveta', 'menu', 'bloco', 'sai', 'aviso'), grupo)
            # As peças de duração curta entram e saem pelo próprio relógio. Evita uma
            # segunda camada de câmera onde elas já estão fora daquele intervalo.
            por_id = {p['id']: p for p in self.r['pecas']}
            for plano in self.r['camera']:
                for v in plano['compor']:
                    if v.get('ocultar'):
                        v['ids'] = [id for id in v['ids'] if id not in por_id or
                                    (por_id[id].get('de', -10) < plano.get('ate', 999) + .35 and
                                     por_id[id].get('ate', 999) > plano.get('de', -10) - .35)]
                plano['compor'] = [v for v in plano['compor'] if v['ids']]
            salvar_json(RAIZ / f'art/aulas/receitas/{self.pasta}/{nome}.json', self.r)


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


# ── Aula 2 · o esconde-esconde ─────────────────────────────────────────────────
COMECO, ABERTO, SOME = 'bloco-tres-4-sz-frame-cv-comecar', 'bloco-tres-5-sz-cv-mostrar', 'bloco-some-5-sz-cv-mostrar'
ESPERA, VOLTA = 'bloco-volta-6-sz-cv-esperar', 'bloco-volta-7-sz-cv-mostrar'
ROSTO, SUSTO, LONGO = 'bloco-cara-8-sz-cv-cara', 'bloco-susto-8-sz-cv-cara', 'bloco-longo-6-sz-cv-esperar'
ANDAR = 'bloco-extra-9-sz-cv-andar'
NA_GAVETA.update({nome: M[CURSO + 'pega-' + medida][:2] for nome, medida in (
    ('comecar', 'tres-4'), ('aparecer', 'tres-5'), ('esperar', 'volta-6'), ('cara', 'cara-8'), ('andar', 'extra-9'))})
OLHO = (369, 707, 502)
TERCEIRO = (377, 620, 620)
JEITO = (346, 260, 589)
VEZ = 'agora é a sua vez'


def lugar(nome, dy=0):
    x, y = M[CURSO + nome][:2]
    return x, round(y + dy, 2)


def dueto(c, dy=0):
    for i, arte in enumerate((TOCAR, BICHO, OUTRO, PULAR)):
        c.parte(f'bloco-dueto{i}', arte, dy=dy)
    return c


def menu(c, nome, item, em, escolhe, desde, realce):
    campo, opcao = 'campo-' + nome, f'item-{nome}-{item}'
    c.foco(campo if nome == 'espera' else 'campo', campo, desde, em)
    c.toca(em, *c.centro(campo))
    c.parte('menu-' + nome, 'menu-' + nome, de=em, ate=escolhe)
    c.foco(opcao if nome == 'espera' else 'item', opcao, realce, escolhe)
    c.toca(escolhe, *c.centro(opcao))


def testar(c, em, desde, mudancas=0, de=None):
    if mudancas:
        c.peca('aviso-' + str(len(c.ids)), f'o-robo-explorador-aviso-{mudancas}', *c.p(785.59, 148.38),
               c.e, de=de, ate=em, seca=True)
    R.Mesa.foco(c, 'rodar', 'botao-rodar', desde, em)
    c.toca(em, *c.centro('botao-rodar', .55, .6))


def esconde(c, t, sua):
    dueto(c)
    quem = 'escolha o pássaro' if sua else 'eu toco no pássaro'
    quando, roxa = ('abra a gaveta amarela', 'abra a gaveta roxa') if sua else ('abro a gaveta amarela', 'a gaveta é a roxa')
    inicio = t.f('toque no começar', .06) if sua else t.f('eu toco nele', .05, 1)
    olho = t.f('toque no aparecer', .06) if sua else t.f('eu toco nele', .05, 2)
    c.escolhe('passaro', t.f(quem, .02), t.i(quem))
    abre = t.f(quando, -.12)
    c.abre('quando', abre, t.i(quando), inicio + .05, 'quando-passaro')
    c.pega('comecar', COMECO, lugar(COMECO), inicio, abre + .42)
    abre = t.f(roxa, -.12)
    c.abre('jeito', abre, t.i(roxa), olho + .05)
    campo = t.f('toque no olho do bloco' if sua else 'eu toco no olho', -.02)
    troca = t.f('escolha o olho riscado' if sua else 'eu escolho ele', .05)
    c.pega('aparecer', ABERTO, lugar(ABERTO), olho, abre + .45, ate=troca)
    if not sua:
        c.foco('comecar', COMECO, inicio + .8, t.i('para esconder'))
        c.foco('item', 'item-olho-0', t.i('dois o aberto', .3), t.i('e o riscado'))
    menu(c, 'olho', 1, campo, troca, t.i('agora toque' if sua else 'o olho está aberto'),
         t.i('escolha o olho' if sua else 'e o riscado'))
    c.parte('bloco-sumir', SOME, de=troca)
    botao = 'aperte rodar' if sua else 'vou apertar rodar'
    em = t.f(botao, .08)
    c.foco('sumir', SOME, troca + .12, t.i('aperte rodar' if sua else 'fique de olho'))
    testar(c, em, t.i(botao), 3, troca)
    c.ator('passaro', *PAS, ate=round(em + .07, 3), seca=True)
    c.marca(PAS, em + .12, t.i('toque em verificar') if sua else t.p('volta sozinho', .4))
    gaveta = (t.i(quando), *BLOCOS)
    ate_mesa = (inicio + .76, *TERCEIRO, .7)
    roxo = (t.i(roxa), *JEITO)
    ate_olho = (olho + .77, *OLHO, .72)
    palco = (t.i('aperte rodar' if sua else 'fique de olho'), *RODANDO)
    if sua:
        c.corta((c.de, *FILEIRA), gaveta, ate_mesa, roxo, ate_olho, palco, c.verifica(t))
    else:
        c.corta((c.de, *FILEIRA), gaveta, (t.i('desta vez'), 334, 170, 480, .52), ate_mesa,
                roxo, ate_olho, palco, (t.i('depois do sumir'), *OLHO), (t.i('na próxima parte'), 'H'))
        c.foco('sumir', SOME, t.i('depois do sumir'), t.i('não tem mais'))
        c.foco('sumir', lugar(SOME, 94), t.i('não tem mais'), t.i('na próxima parte'))


def parte4():
    t, k = relogio(4), ClipePassaro()
    abertura, mostra, vira = t.i('o cachorro e', -.06), t.i('eu toco no pássaro', -.06), t.i(VEZ, -.08)
    k.oi(abertura)
    c = dueto(k.cena(abertura, mostra).montar('passo-3', passaro=False))
    # A ação da aula passada e a promessa de hoje, cada uma no seu tempo.
    cao, ave = t.i('respondem', -.08), t.f('nosso toque', -.1)
    c.toca(cao, *c.alvo(*DOG), fica=.18, leva=.51)
    c.som_do_cachorro(cao + .06, 'bichinho-do-jogo')
    c.toca(ave, *c.alvo(*PAS), fica=.18, leva=.49)
    x, y = c.casa(*PAS)
    s = round(M['cena'][2] * c.e, 5)
    c.peca('ator-sombra', 'cade-sombra', x, y, s, seca=True, ate=t.i('ele some', .29))
    c.peca('ator-passaro', 'cade-ave', x, y, s, seca=True, ate=t.i('ele some', .29), mover=pula(c, ave + .08, x, y, 31))
    testar(c, t.f('o jogo começa', .38), t.i('o jogo começa'))
    c.marca(PAS, t.i('ele some', .29), mostra)
    c.corta((abertura, 'H'), (t.i('o pássaro já'), *RODANDO))
    esconde(k.cena(mostra, vira).montar('passo-3', passaro=False), t, False)
    k.gesto('helena', t.i('na próxima parte', .08), 'apresentar', 1.45)
    dueto(vez(k, t, 'passo-3')).corta((None, 'H'))
    esconde(k.cena(t.proxima(VEZ, -.04), None, antes=vira).montar('passo-3', passaro=False), t, True)
    k.r['situacoes'] = [dict(acao='escolher o olho riscado para esconder o pássaro', ilustracao='bloco-sumir-3')]
    k.fechar(ID + '4')


# Depois do segundo Aparecer, a mesa do Estúdio rola para deixar o novo bloco visível.
ROLAGEM = round(lugar(VOLTA)[1] - lugar(ESPERA)[1] - 85.1, 2)
ORDEM = (389, 665, 593)
REPETIR = 'repetir-e-decidir'


def programa(c, dy=0):
    dueto(c, dy)
    c.parte('bloco-comeco', COMECO, dy=dy)
    c.parte('bloco-sumir', SOME, dy=dy)
    return c


def no_bloco(c, nome, arte, em, desde, dy=0):
    x, y = lugar(arte, dy)
    c.foco(nome, (x, y), desde, em)
    c.toca(em, x + 36, y + 32)


def volta(c, t, sua):
    alvo, laranja = ('toque no bloco sumir', 'abra a gaveta laranja') if sua else ('eu toco no bloco sumir', 'agora a gaveta laranja')
    espera, roxa = ('toque no esperar', 'abra a gaveta roxa') if sua else ('eu toco nele', 'eu volto à gaveta roxa')
    aparece, botao = ('toque no aparecer', 'aperte rodar') if sua else ('e toco no aparecer', 'vou apertar rodar')
    abre, pega = t.f(laranja, -.1), t.f(espera, .08)
    jeito, coloca = t.f(roxa, -.12), t.f(aparece, .06)
    muda = round(coloca + .42, 3)
    for i, arte in enumerate((TOCAR, BICHO, OUTRO, PULAR, COMECO, SOME)):
        c.parte(f'bloco-inicio{i}', arte, ate=muda)
        c.parte(f'bloco-depois{i}', arte, dy=ROLAGEM, de=muda)
    no_bloco(c, 'sumir', SOME, t.f(alvo, .06), t.i(alvo))
    if not sua:
        c.foco('programa', COMECO, t.i('assim o próximo'), t.i(laranja))
    c.abre(REPETIR, abre, t.i(laranja), pega + .05)
    c.pega('esperar', ESPERA, lugar(ESPERA), pega, abre + .65, ate=muda)
    c.parte('bloco-espera', ESPERA, dy=ROLAGEM, de=muda)
    if not sua:
        c.foco('campo-espera', (399, 732), t.i('quando o jogo chega'), t.i('agora sim'))
    c.abre('jeito', jeito, t.i(roxa), coloca + .05)
    c.pega('aparecer', VOLTA, lugar(VOLTA), coloca, jeito + .45)
    if not sua:
        a, b, d = t.i('some espera'), t.i('espera e aparece'), t.i('e aparece')
        c.foco('campo', (354, 748), t.i('este fica'), t.i('olha a ordem'))
        c.foco('sumir', lugar(SOME, ROLAGEM), a, b)
        c.foco('esperar', lugar(ESPERA, ROLAGEM), b, d)
        c.foco('aparecer', VOLTA, d, t.i('olhe bem'))
    em = t.f(botao, .06)
    testar(c, em, t.i(botao), 2, muda)
    c.ator('passaro', *PAS, de=round(em + .56, 3), seca=True)
    c.marca(PAS, em + .04, em + 1.76)
    c.k.som(em + .56, 'sinal', .24)
    planos = [(c.de, *TERCEIRO), (t.i(laranja), 390, 553, 618), (abre + .72, 346, 212, 620, .62),
              (pega + .82, *ORDEM, .74), (t.i(roxa), *JEITO),
              (coloca + .82, *ORDEM, .73), (t.i(botao if sua else 'olhe bem'), *RODANDO)]
    if sua:
        planos.append(c.verifica(t))
    c.corta(*planos)


def parte5():
    t, k = relogio(5), ClipePassaro()
    vira, mesa = t.i(VEZ, -.08), t.i('eu toco no bloco sumir', -.06)
    c = programa(k.cena(None, mesa).montar('passo-4', passaro=False))
    em = t.i('some mas', .28)
    testar(c, em, .05)
    c.ator('passaro', *PAS, ate=round(em + .05, 3), seca=True)
    c.marca(PAS, em + .08, t.i('vamos resolver'))
    # As duas figuras são as do menu, em uma pergunta visual acima do palco.
    pergunta, resposta = t.i('que figura'), t.i('o olho aberto', .23, 2)
    fim = t.i('mas se ele', -.04)
    c.peca('menu-quiz', CURSO + 'menu-olho', *c.p(960, 298), c.e, pergunta, fim, seca=True)
    c.foco('item', (974, 312), t.i('o olho aberto', 0, 1), t.i('ou o olho riscado'))
    c.foco('item', (1072, 312), t.i('ou o olho riscado'), t.f('riscado', -.34))
    c.foco('item', (974, 312), resposta, fim)
    k.som(resposta, 'sinal', .24)
    c.corta((None, *RODANDO), (fim, 'H'))
    k.gesto('helena', t.i('se ele voltar', .1), 'apresentar', 1.7)
    k.gesto('helena', t.i('antes ele'), 'pensar', 1.65)
    volta(k.cena(mesa, vira).montar('passo-4', passaro=False), t, False)
    c = programa(k.cena(vira, t.proxima(VEZ, -.04)).montar('passo-4', passaro=False))
    k.gesto('helena', t.i(VEZ, .22), 'apresentar', 1.1, junto=True)
    c.corta((vira, 'H'))
    volta(k.cena(t.proxima(VEZ, -.04), None, antes=vira).montar('passo-4', passaro=False), t, True)
    k.r['situacoes'] = [dict(acao='esperar meio segundo para o pássaro voltar', ilustracao='bloco-espera-2')]
    k.fechar(ID + '5')


# ── Parte 6 · expressão, duração, desafio opcional e envio ──────────────────────
CARAS = (371, 500, 553)
ESPERAR = (438, 727, 584)
# A inserção de Carinha desloca o grupo Começar uma altura de bloco.
DEPOIS = round(lugar(LONGO)[1] - lugar(ESPERA)[1], 2)
FINAL = round(M[CURSO + 'origem-extra-9'][1] - 1 - 2 * 85.1 - lugar(ESPERA)[1], 2)


def rosto(c, t, sua):
    pular, abrir = ('toque no pular', 'abra a gaveta roxa') if sua else ('eu toco no pular', 'abro a gaveta roxa')
    carinha, menu_cara = ('toque na carinha', 'toque no rostinho') if sua else ('eu toco nela', 'eu toco no rostinho')
    abre, pega = t.f(abrir, -.15), t.f(carinha, .12)
    abre_menu = t.f(menu_cara, .05)
    aponta = t.i('pode ser a surpresa' if sua else 'eu vou escolher')
    troca = t.f('como a minha' if sua else 'eu vou escolher o surpreso', .04)
    muda = round(pega + .35, 3)
    # A mudança no fim da mesa acompanha a rolagem real logo que se acrescenta o bloco.
    # Os dois programas de toque não se movem e são compartilhados entre os planos.
    # Antes do encaixe, a câmera alcança só o começo do terceiro grupo.
    dueto(c, ROLAGEM)
    c.parte('bloco-anterior', COMECO, dy=ROLAGEM, ate=muda)
    for i, arte in enumerate((COMECO, SOME) if sua else (COMECO, SOME, ESPERA, VOLTA)):
        c.parte(f'bloco-inserido{i}', arte, dy=DEPOIS if arte != VOLTA else 85.1,
                de=muda, ate=t.f('escolho bastante', .1) if not sua and arte == ESPERA else None)
    no_bloco(c, 'pular', PULAR, t.f(pular, .05), t.i(pular), ROLAGEM)
    c.abre('jeito', abre, t.i(abrir), pega + .05)
    c.pega('cara', ROSTO, lugar(ROSTO), pega, abre + .57, ate=troca)
    menu(c, 'cara', 3, abre_menu, troca, t.i('agora toque' if sua else 'ela muda o rosto'), aponta)
    if not sua:
        itens = [t.i('feliz triste'), t.i('triste'), t.i('bravo'), t.i('surpreso', 0, 1), t.f('surpreso', .35, 1)]
        for i, (a, b) in enumerate(zip(itens, itens[1:])):
            c.foco('item', f'item-cara-{i}', a, b)
    c.parte('bloco-susto', SUSTO, de=troca)
    c.foco('campo', 'campo-cara', troca + .16, troca + 1.4)
    return [(c.de, 340, 349, 554), (t.i(abrir), *JEITO), (pega + .77, *CARAS, .7)]


def reacao(c, t, sua):
    # O bloco Carinha só é executado depois do fim do pulo.
    partida = 'aperte rodar' if sua else 'vamos ver'
    em = t.f(partida, .05 if sua else .55)
    retorno = round(em + (.56 if sua else 2.06), 3)
    toca = t.f('depois toque nele' if sua else 'quando eu toco nele', -.07)
    reage = round(toca + .65, 3)
    testar(c, em, t.i(partida), 2 if sua else 3, t.f('como a minha', .04) if sua else t.f('escolho bastante', .1))
    c.ator('passaro', *PAS, ate=round(em + .05, 3), seca=True)
    c.marca(PAS, em + .08, retorno + .32)
    c.k.som(retorno, 'sinal', .24)
    c.toca(toca, *c.alvo(*PAS), fica=.16, leva=.51)
    x, y = c.casa(*PAS)
    s = round(M['cena'][2] * c.e, 5)
    c.peca('ator-sombra', 'cade-sombra', x, y, s, de=retorno, seca=True)
    c.peca('ator-volta', 'cade-ave', x, y, s, de=retorno, ate=reage, seca=True, mover=pula(c, toca + .03, x, y, 34))
    c.peca('ator-surpreso', 'cade-susto', x, y, s, de=reage, seca=True)
    c.k.som(reage, 'passo', .38)
    return [(t.i(partida, -.05 if sua else .26), *RODANDO),
            (round(toca - .88, 3), 1184, 428, 485, .55)]


def desafio(c, t):
    # Um toque acrescenta Andar no fim do grupo. Em seguida a mão segura os pés e arrasta o bloco.
    abre, pega = t.f('abro a gaveta azul', -.08), t.f('toco no andar', .04)
    muda = round(pega + .3, 3)
    for i, arte in enumerate((OUTRO, PULAR)):
        c.parte(f'bloco-toque{i}', arte, dy=ROLAGEM, ate=muda)
    c.parte('bloco-cara', SUSTO, ate=muda)
    for i, arte in enumerate((COMECO, SOME, LONGO, VOLTA)):
        c.parte(f'bloco-antes{i}', arte, dy=0 if arte == LONGO else 85.1 if arte == VOLTA else DEPOIS, ate=muda)
    for i, arte in enumerate((COMECO, SOME, LONGO, SUSTO, PULAR)):
        dy = (FINAL, FINAL, FINAL - DEPOIS, FINAL - DEPOIS - 85.1, FINAL - 85.1)[i]
        c.parte(f'bloco-fim{i}', arte, dy=dy, de=muda)
    no_bloco(c, 'longo', LONGO, t.f('toco no esperar', -.08), t.i('toco no esperar'))
    c.abre('mover', abre, t.i('abro a gaveta azul'), pega + .05)
    x, y = lugar(ANDAR)
    origem = round(y + 85.1, 2)
    inicio, solta = t.i('arrasto para cima', -.15), t.i('solto entre', .36)
    meio = round(inicio + .67, 3)
    gx, gy = NA_GAVETA['andar']
    c.foco('andar', (gx, gy), abre + .5, pega)
    c.toca(pega, gx + 96, gy + 52)
    c.k.som(pega + .68, 'madeira', .43)
    c.peca('bloco-aparecer', CURSO + VOLTA, *c.p(x, y), c.e, muda, seca=True,
           mover=[R.mov(solta - .48, c.p(x, origem), .4)])
    c.peca('sai-arrasto', CURSO + ANDAR, *c.p(gx, gy), c.e, pega, seca=True,
           mover=[R.mov(pega + .05, c.p(x, origem), .62), R.mov(inicio, c.p(x + 130, origem - 55), .66),
                  R.mov(meio, c.p(x, y), round(solta - meio, 3))])
    c.foco('andar', (x, origem), pega + .88, t.i('mas eu quero'))
    c.foco('sumir', lugar(SOME, FINAL), t.i('enquanto está'), t.f('está escondido'))
    segura = t.i('pelos pezinhos', .08)
    c.dedo([(segura, x + 33, origem + 35, False, .62),
            (round(meio + .04, 3), x + 163, origem - 20, False, .66),
            (round(solta + .05, 3), x + 33, y + 35, False, round(solta - meio, 3))],
           round(solta + .27, 3), id='mao-arrasto', entra=round(segura - .73, 3))
    c.k.som(solta, 'madeira', .42)
    c.foco('andar', ANDAR, solta + .14, t.i('vamos testar'))
    em = t.f('aperto rodar', .04)
    testar(c, em, t.i('vamos testar'), 2, solta)
    c.ator('passaro', *PAS, ate=round(em + .05, 3), seca=True)
    outro = (5, 2)
    novo = round(em + 2.42, 3)
    c.marca(PAS, em + .1, novo)
    c.peca('ator-novo', 'ator-passaro', *c.casa(*outro), round(M['cena'][2] * c.e, 5), de=novo, seca=True)
    c.k.som(novo, 'sinal', .24)
    c.marca(outro, novo, t.f('para a direita'))
    c.corta((c.de, *ESPERAR), (t.i('abro a gaveta azul'), 350, 254, 604),
            (pega + .83, 416, 667, 651, .74), (t.i('vamos testar'), *RODANDO))


def enviar(c, t):
    envia = t.f('enviar meu projeto', .02)
    confirma = t.f('depois toque em enviar', .04)
    c.foco('botao-enviar', 'botao-enviar', t.i('toque em enviar meu', .02), envia)
    c.toca(envia, *c.centro('botao-enviar', .61, .6))
    abre = round(envia + .13, 3)
    c.peca('escuro', 'robo-escurecer', *c.p(0, 0), c.e, abre, seca=True)
    c.parte('envio', 'envio', de=abre)
    for nome, a, b in [('pergunta-do-envio', t.i('conte como foi', -.12), t.i('depois toque em enviar')),
                       ('botao-confirmar', t.i('depois toque em enviar'), confirma)]:
        x, y = lugar(nome)
        c.peca('janela-' + nome, 'cade-foco-' + nome, *c.p(x - 14, y - 14), c.e, a, b, seca=True)
    c.toca(confirma, *c.centro('botao-confirmar', .6, .6))
    return [(t.i('toque em enviar meu', -.28), 1030, 170, 578, .62), (round(envia + .65, 3), *R.JANELA)]


def parte6():
    fala = 'Eu levo o maior susto!'
    marcas = [[0, 0], [1.11, 1.08], [1.65, 1.16], [2.08, 2.08]]
    t = Relogio('cade-passaro-tempos.json', 6, CENAS[ID + '6'], fala, AJUSTE[6], 'debinha', marcas)
    k = ClipePassaro(dict(id=DEBINHA, x=380, y=182, escala=1.12),
                     dict(id=DEDE, x=512, y=182, escala=1.12, de=t.i('este esconde', -1.7)))
    k.r['dialogos'] = [dict(ator=DEBINHA, fala=fala, tomada=TEMPOS['debinha']['tomada'], retiming=marcas)]
    fala_d, mostra, mesa = t.i('eu levo', -.21), t.i('o pássaro também', -.09), t.i('a cara vai mudar', -.06)
    c = k.cena(None, mostra, elenco=('helena', DEBINHA))
    canto = R.nosso_jogo(c)
    c.peca('grande-cachorro', 'ator-cachorro', *canto(*DOG, 1.5), 1.5)
    c.peca('grande-ave', 'ator-passaro', *canto(*PAS, 1.5), 1.5, ate=.68, seca=True)
    c.peca('grande-volta', 'ator-passaro', *canto(*PAS, 1.5), 1.5, de=1.18, seca=True)
    c.plano('conjunto', 'helena', ate=fala_d)
    c.planos[-1]['compor'].append(dict(ids=[DEBINHA], ocultar=True, firme=True))
    k.som(1.18, 'sinal', .22)
    c.plano('conjunto', DEBINHA, 1.12, 870, 493, de=fala_d)
    c.planos[-1]['compor'].append(dict(ids=['helena'], ocultar=True, firme=True))
    k.gesto(DEBINHA, t.i('eu levo', -.07), 'pular', .75)
    k.gesto(DEBINHA, t.i('eu levo', -.09), 'cara-surpresa', 2.15)
    c = k.cena(mostra, mesa, elenco=('helena', DEBINHA))
    c.plano('conjunto', 'helena', 1.32, 960, 445, atores=[('helena', 680, 100, 1.13), (DEBINHA, 1240, 177, 1.13)])
    k.gesto('helena', t.i('também pode'), 'apresentar', 1.3)
    k.gesto(DEBINHA, t.i('fazer cara'), 'cara-surpresa', 1.45)
    k.gesto(DEBINHA, t.i('olhe primeiro'), 'cara-feliz', 1.27)
    extra, desafio_em = t.i('se quiser um desafio', .23), t.i('toco no esperar', -.05)
    c = k.cena(mesa, extra).montar('do-seu-jeito', passaro=False)
    cortes = rosto(c, t, False)
    em, escolhe = t.f('toco em pouco', .06), t.f('escolho bastante', .1)
    menu(c, 'espera', 2, em, escolhe, t.i('mudar a espera'), t.i('e escolho bastante'))
    c.parte('bloco-longo', LONGO, de=escolhe)
    c.foco('bastante', 'campo-espera', escolhe + .15, t.i('vamos ver', .21))
    c.corta(*cortes, (t.i('dá para mudar'), *ESPERAR, .64), *reacao(c, t, False))

    c = k.cena(extra, desafio_em)
    c.plano('medio-da-professora', 'helena', 1.8, 960, 350, atores=[('helena', 960, 65, 1.16)])
    k.gesto('helena', t.i('um desafio extra', .1), 'bracos-abertos', 1.6)
    k.gesto('helena', t.i('em outro lugar'), 'apresentar', 1.32)
    retorna = t.i('essa mudança', -.07)
    desafio(k.cena(desafio_em, retorna).montar('do-seu-jeito', passaro=False), t)
    volta_mesa = t.i('toque no pular', -.1)
    c = k.cena(retorna, volta_mesa)
    c.plano('medio-da-professora', 'helena', 1.8, 960, 350, atores=[('helena', 960, 65, 1.16)])
    k.gesto('helena', t.i('vamos voltar'), 'apresentar', 1.48)
    k.gesto('helena', t.i(VEZ, .11), 'bracos-abertos', 1.18)
    festa = t.i('este esconde', -.04)
    c = k.cena(volta_mesa, festa).montar('do-seu-jeito', passaro=False)
    c.corta(*rosto(c, t, True), *reacao(c, t, True), *enviar(c, t))
    c = k.cena(festa, None, elenco=('helena', DEDE, DEBINHA))
    c.plano('conjunto', 'helena', atores=[('helena', 960, 78, 1.16), (DEBINHA, 1410, 185, 1.12)])
    for quem, dt in (('helena', .15), (DEBINHA, .36), (DEDE, .28)):
        k.gesto(quem, round(festa + dt, 3), 'comemorar', 1.6)
        k.gesto(quem, round(festa + dt, 3), 'cara-feliz', 1.9)
    k.som(round(festa + .4, 3), 'sinal', .29)
    k.r['situacoes'] = [dict(acao='tocar no pássaro para ver a expressão depois do salto', ilustracao='ator-surpreso-3'),
                        dict(acao='arrastar Andar para antes do Aparecer', ilustracao='sai-arrasto-5')]
    k.fechar(ID + '6')


if __name__ == '__main__':
    for n in (sys.argv[1] if len(sys.argv) > 1 else '123456'):
        globals()['parte' + n]()
