"""Receitas da Matemática 6 da Faísca (jogo de trilha e rio de pedras).

    python scripts/cursos/estudio/receita_trilha.py

Escreve art/aulas/receitas/matematica-olimpica-faisca/video-6-{ideia,exemplo}.json. O tabuleiro, a mesa e o rio são
um só por parte, e a câmera os esconde quando não aparecem. As outras peças são de cada cena. Elas entram um pouco antes do corte e saem um pouco depois, escondidas pela câmera, para o quadro nunca
aparecer vazio. As medidas do tabuleiro e do rio vêm de arte_trilha.py.
"""
import json
import shutil
import subprocess
from math import pi, sin
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
CASAS = [(292, 652), (500, 490), (748, 428), (998, 474), (1204, 624), (1452, 668), (1650, 512), (1604, 262)]
PEDRAS = [285 + 270 * i for i in range(6)]
FOLGA = .3
Q = 1 / 15


def T(fala, off=0.0, vez=1):
    return dict(fala=fala, offset=round(off, 4), vez=vez)


def mais(t, d):
    return round(t + d, 4) if isinstance(t, (int, float)) else {**t, 'offset': round(t['offset'] + d, 4)}


class Clipe:
    pasta, prefixo, firme = 'matematica-olimpica-faisca', 'faisca-mat-', False

    def __init__(self, cenario, atores):
        self.r = dict(versao=1, cenario=cenario, marca=False, som=dict(efeitos=[]), atores=atores, dialogos=[], situacoes=[],
                      pecas=[], gestos=[], camera=[])
        self.base = {a['id']: a for a in atores}
        self.cenas, self.comuns = [], []

    def cena(self, de, ate, frente=False, antes=None, elenco=()):
        """`antes`: entrada das peças quando o corte vem logo depois de uma pausa."""
        c = Cena(self, len(self.cenas) + 1, de, ate, frente, antes, elenco)
        self.cenas.append(c)
        return c

    def som(self, em, efeito, volume, junto=False):
        self.r['som']['efeitos'].append(dict(em=em, efeito=efeito, volume=volume, **({'junto': True} if junto else {})))

    def gesto(self, ator, em, pose, segundos=None, alvo=None, boca=None, junto=False, boca_apos=None):
        # `junto`: acontece na pausa, enquanto a criança faz. `boca_apos`: numa expressão, segundos até a boca dela aparecer mesmo com fala.
        self.r['gestos'].append(dict(ator=ator, em=em, pose=pose, **({'segundos': segundos} if segundos else {}), **({'alvo': alvo} if alvo else {}), **({'boca': boca} if boca else {}), **({'junto': True} if junto else {}), **({'bocaApos': boca_apos} if boca_apos is not None else {})))

    def fechar(self, nome):
        for i, c in enumerate(self.cenas):
            antes = self.cenas[i - 1].ids if i else []
            depois = self.cenas[i + 1].ids if i + 1 < len(self.cenas) else []
            for j, p in enumerate(c.planos):
                esconder = [*(antes if j == 0 else []), *(depois if j == len(c.planos) - 1 else [])]
                if not c.frente:
                    # O cenário de frente cobre o quadro inteiro, então só as cenas com pessoas escondem o resto.
                    esconder += [a for a in [*self.base, *self.comuns] if a not in c.elenco and a not in c.usa]
                esconder = [x for x in dict.fromkeys(esconder) if x not in c.usa]
                p['compor'] = [*([dict(ids=esconder, ocultar=True, **({'firme': True} if self.firme else {}))] if esconder else []), *p['compor']]
                self.r['camera'].append(p)
        # A Debinha fica na frente das pedras e dos arcos.
        self.r['pecas'].sort(key=lambda p: 2 if p['id'].startswith('menina') else 1 if p['id'].startswith('selo') and self.r['cenario'] == 'faisca-mat-rio' else 0)
        alvo = RAIZ / f'art/aulas/receitas/{self.pasta}/{nome}.json'
        conteudo = json.dumps(self.r, ensure_ascii=False, indent=2) + '\n'
        # Use a versão do repositório. O Estúdio também roda em estações com apenas Python.
        biome = RAIZ / 'node_modules/@biomejs/biome/bin/biome'
        node = shutil.which('node')
        if node and biome.is_file():
            conteudo = subprocess.run(
                [node, str(biome), 'format', f'--stdin-file-path={alvo.relative_to(RAIZ).as_posix()}'],
                cwd=RAIZ, input=conteudo, stdout=subprocess.PIPE, check=True, encoding='utf8',
            ).stdout
        else:
            print(f'Antes de integrar, rode bunx biome format --write {alvo.relative_to(RAIZ).as_posix()}')
        alvo.write_text(conteudo, encoding='utf8', newline='\n')
        print(nome, len(self.r['pecas']), 'peças', len(self.r['camera']), 'planos')


class Cena:
    def __init__(self, clipe, n, de, ate, frente, antes, elenco):
        self.k, self.n, self.de, self.ate, self.frente, self.elenco = clipe, n, de, ate, frente, elenco
        self.entra = antes if antes is not None else (None if de is None else mais(de, -FOLGA))
        self.sai = None if ate is None else mais(ate, FOLGA)
        self.ids, self.planos, self.usa = [], [], []

    def peca(self, id, arte, x, y, escala=1, de=None, ate=None, **mais_campos):
        id = f'{id}-{self.n}'
        p = dict(id=id, arte=self.k.prefixo + arte, x=round(x, 2), y=round(y, 2), escala=escala, entrada='fixa')
        inicio, fim = de or self.entra, ate or self.sai
        if inicio is not None:
            p['de'] = inicio
        if fim is not None:
            p['ate'] = fim
        if self.frente:
            p['frente'] = True
        p.update(mais_campos)
        if p.get('mover'):
            p['ajustarAoRitmoDaFala'] = True
        self.k.r['pecas'].append(p)
        self.ids.append(id)
        return p

    def fundo(self, arte):
        return self.peca('fundo', arte, 0, 0, fundoIntegral=True)

    def comum(self, id, arte, x, y, escala=1, **campos):
        """Peça única do clipe inteiro, na frente dos atores."""
        self.usa.append(id)
        if id not in self.k.comuns:
            self.k.comuns.append(id)
            if campos.get('mover'):
                campos['ajustarAoRitmoDaFala'] = True
            self.k.r['pecas'].append(dict(id=id, arte=self.k.prefixo + arte, x=round(x, 2), y=round(y, 2), escala=escala, frente=True, **{'entrada': 'fixa', **campos}))

    def plano(self, plano, alvo, zoom=1, x=960, y=540, de=None, ate=None, entra=0, sai=0, atores=(), jogo=None, rio=None):
        """`atores`: (id, x do centro, y do topo, escala) só neste plano."""
        compor = []
        for id, ax, ay, s in atores:
            b = self.k.base[id]
            e = s / b['escala']
            compor.append(dict(ids=[id], dx=round(ax - b['x'] * e, 3), dy=round(ay - b['y'] * e, 3), escala=round(e, 4)))
        if jogo:
            # O mesmo jogo da mesa, noutra posição e tamanho.
            x0, y0, e = jogo
            compor.append(dict(ids=['jogo', 'jogo-bandeira', 'jogo-pino'], dx=round(x0 - JOGO[0] * e, 2), dy=round(y0 - JOGO[1] * e, 2), escala=e))
        if rio:
            x0, y0, e = rio
            compor.append(dict(ids=[*(f'pedra{i}' for i in range(6)), 'rio-bandeira', 'menina-desafio'], dx=x0, dy=y0, escala=e))
        alvo = alvo if alvo in self.k.base or alvo in self.k.comuns else f'{alvo}-{self.n}'
        p = dict(plano=plano, alvo=alvo, zoom=zoom, centroX=x, centroY=y, entradaS=entra, saidaS=sai, compor=compor)
        de, ate = de or self.de, ate or self.ate
        if de is not None:
            p['de'] = de
        if ate is not None:
            p['ate'] = ate
        self.planos.append(p)


def salto(x0, y0, x1, y1, altura, em, dur=.5):
    """Pulo em parábola, em trechos de dois quadros: a peça não para no alto."""
    n = max(4, round(dur / Q))
    passos = []
    for i in range(1, n + 1):
        u = i / n
        passos.append(dict(em=mais(em, (i - 1) * dur / n), x=round(x0 + (x1 - x0) * u, 2),
                           y=round(y0 + (y1 - y0) * u - 4 * altura * u * (1 - u), 2), duracao=round(dur / n - .0008, 4), arco=0))
    return passos


# ── Tabuleiro ───────────────────────────────────────────────────────────────────────────────
def em_casa(i, o=(0, 0, 1)):
    x, y = CASAS[i]
    return o[0] + (x - 66) * o[2], o[1] + (y - 168) * o[2]


def bandeira(c, o=(0, 0, 1), **k):
    return c.peca('bandeira', 'trilha-bandeira', o[0] + 184 * o[2], o[1] + 474 * o[2], o[2], **k)


def arco(c, i, de, ate=None, traca=.5, o=(0, 0, 1)):
    (xa, ya), (xb, yb) = CASAS[i], CASAS[i + 1]
    y0 = 150 + max(0, ya - yb) + 14
    return c.peca(f'arco{i + 1}', f'trilha-arco-{i + 1}', o[0] + (xa - 14) * o[2], o[1] + (ya - y0) * o[2], o[2], de, ate, tracarS=traca)


def selo(c, i, de, ate=None, o=(0, 0, 1)):
    (xa, ya), (xb, yb) = CASAS[i], CASAS[i + 1]
    k = .62
    return c.peca(f'selo{i + 1}', f'trilha-selo-{i + 1}', o[0] + ((xa + xb) / 2 - 75 * k) * o[2], o[1] + ((ya + yb) / 2 - 156 - 76 * k) * o[2],
                  round(k * o[2], 4), de, ate, entrada='crescer')


def anel(c, i, de, ate=None):
    x, y = CASAS[i]
    if i:
        return c.peca(f'anel{i}', 'trilha-anel-casa', x - 134, y - 118, 1, de, ate, entrada='crescer')
    return c.peca(f'anel{i}', 'trilha-anel', x - 128, y - 114, 1, de, ate, entrada='crescer')


JOGO = (452, 690)


def sala(c):
    """Mesa da sala com o jogo aberto."""
    x, y = JOGO
    c.comum('mesa', 'mesa-atelie', 0, 0, fundoIntegral=True)
    c.comum('jogo', 'trilha-mesa', x, y)
    cx, cy = x + 26 - 60 + 292 * .56, y + 652 * .23 - 10
    c.comum('jogo-bandeira', 'trilha-bandeira', cx - 63, cy - 88, .45)
    c.comum('jogo-pino', 'trilha-pino', cx - 33, cy - 86, .5)


def tabuleiro(c):
    c.comum('tabuleiro', 'trilha-tabuleiro', 0, 0, fundoIntegral=True)


# ── Parte 1 ─────────────────────────────────────────────────────────────────────────────────
def ideia():
    k = Clipe('faisca-mat-atelie', [dict(id='helena', x=430, y=104, escala=1.16), dict(id='debinha-crianca', x=1400, y=176, escala=1.05),
                                    dict(id='zappy', x=1480, y=84, escala=1.12, de=T('a debinha jogou', .3), ate=T('ele ainda não saiu', .2))])
    k.r['dialogos'] = [dict(ator='zappy', fala='Posso contar a casa do começo?', tomada='fala-zappy-matematica-6')]
    corte = T('um jogo de trilha', -.03)
    c = k.cena(None, corte, elenco=['helena'])
    c.plano('medio-da-professora', 'helena', 1.97, 960, 324, atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', .3, 'aceno', 1.35)

    b = T('este é o pino', -.14)
    c = k.cena(corte, b, elenco=['helena', 'debinha-crianca'])
    sala(c)
    c.peca('dadinho', 'trilha-dado-5', 1530, 742, .48, frente=True)
    c.plano('conjunto', 'jogo', 1.1, 960, 520, atores=[('helena', 560, 88, 1.16), ('debinha-crianca', 1350, 168, 1.05)])
    k.gesto('debinha-crianca', T('um jogo de trilha', .42), 'comemorar', 1.15)

    d = T('a debinha jogou', -.16)
    c = k.cena(b, d, frente=True)
    tabuleiro(c)
    bandeira(c, pulsar=[T('bandeira', .16)])
    x, y = em_casa(0)
    anel(c, 0, T('casa do começo', .05))
    c.peca('pino', 'trilha-pino', x, y, mover=salto(x, y, x, y, 74, T('pino dela', .02), .4))
    k.som(T('pino dela', .42), 'madeira', .42)
    k.som(T('casa do começo', .1), 'clique', .4)
    c.plano('superior', 'pino', ate=T('ele está na casa', -.12))
    c.plano('detalhe', 'pino', 1.9, 506, 600, de=T('ele está na casa', .46), entra=.5)

    e = T('o pino vai andar', -.12)
    c = k.cena(d, e, elenco=['debinha-crianca'])
    sala(c)
    dado(k, c)
    c.plano('medio', 'debinha-crianca', 1.42, 900, 560, atores=[('debinha-crianca', 760, 196, 1.12)], jogo=(210, 716, .72))
    k.gesto('debinha-crianca', T('jogou o dado', .06), 'apresentar', .8)
    k.gesto('debinha-crianca', T('três o pino vai', .1), 'comemorar', .72)

    f = T('posso contar', .02)
    c = k.cena(e, f, frente=True)
    tabuleiro(c)
    bandeira(c)
    c.peca('pino', 'trilha-pino', *em_casa(0))
    c.peca('dado', 'trilha-dado-3', 640, 690, .95, pulsar=[T('três passos em que', .14)])
    k.som(T('três passos em que', .14), 'clique', .34)
    c.plano('superior', 'pino')

    g = T('repare', -.1)
    c = k.cena(f, g, antes=T('em que casa', .1), elenco=['zappy', 'helena'])
    sala(c)
    h = T('boa pergunta', -.1)
    c.plano('medio', 'zappy', 1.26, 1120, 500, ate=h, atores=[('helena', -900, 104, 1.16)])
    c.plano('conjunto', 'helena', 1.16, 1000, 500, de=h, atores=[('helena', 600, 92, 1.2)])
    k.gesto('helena', T('boa pergunta', .3), 'apresentar', .95)

    i = T('vamos contar', -.14)
    c = k.cena(g, i, frente=True)
    tabuleiro(c)
    bandeira(c)
    anel(c, 0, T('a casa onde o pino', .1), T('cada pulo', 0))
    anel(c, 1, T('vizinha', .1))
    arco(c, 0, T('cada pulo', .08), traca=.95)
    c.peca('pino', 'trilha-pino', *em_casa(0))
    k.som(T('a casa onde o pino', .14), 'clique', .4)
    k.som(T('cada pulo', .1), 'trilha', .42)
    c.plano('detalhe', 'pino', 1.9, 506, 590)

    j = T('e o pino é o seu dedo', -.08)
    c = k.cena(i, j, frente=True)
    tabuleiro(c)
    bandeira(c)
    limpa = T('agora ele voltou', .3)
    nums = ['um dois três três passos', 'dois três três passos', 'três três passos']
    for n, fala in enumerate(nums):
        arco(c, n, T(fala, -.34), limpa)
        selo(c, n, T(fala, .16), limpa)
    anel(c, 3, T('casa do cogumelo', .05), limpa)
    # O pouso cai no número. A saída conta a partir da palavra anterior para encolher junto com uma fala mais rápida.
    saida = [T('vamos contar', 0.86), T(nums[0], 0.31), T(nums[1], 0.62)]
    mover = []
    for n, fala in enumerate(nums):
        mover += salto(*em_casa(n), *em_casa(n + 1), 118, saida[n])
        k.som(T(fala, .17), 'madeira', .55)
    for n in (3, 2, 1):
        mover += salto(*em_casa(n), *em_casa(n - 1), 26, T('voltou para a bandeira', .04 + (3 - n) * .37), .36)
    c.peca('pino', 'trilha-pino', *em_casa(0), mover=mover)
    k.som(T('voltou para a bandeira', .1), 'tecido', .4)
    k.som(T('casa do cogumelo', .1), 'clique', .4)
    c.plano('superior', 'tabuleiro', ate=T('o pino parou na casa', -.2))
    c.plano('detalhe', 'anel3', 1.62, 870, 470, de=T('casa do cogumelo', .08), ate=T('agora ele voltou', -.1), entra=.5, sai=.38)
    c.plano('superior', 'pino', de=limpa)

    m = T('pule três casas', -.12)
    c = k.cena(j, m, elenco=['helena'])
    sala(c)
    c.plano('medio', 'helena', 1.42, 960, 460, atores=[('helena', 960, 60, 1.3)])
    k.gesto('helena', T('e o pino é o seu dedo', .3), 'dedos-andando', 1.42)

    o = T('então você contou', -.12)
    c = k.cena(m, o, frente=True)
    tabuleiro(c)
    bandeira(c)
    ponta = lambda n: (CASAS[n][0] - 16, CASAS[n][1] - 8)
    volta = 'seu dedo parou'
    mover = []
    for n in range(3):
        em = T(volta, .06 + .36 * n)
        arco(c, n, em, traca=.32)
        selo(c, n, mais(em, .3))
        mover += salto(*ponta(n), *ponta(n + 1), 92, em, .34)
        k.som(mais(em, .33), 'toque-mesa', .4)
    c.peca('mao', 'pipa-guia', *ponta(0), .82, mover=mover)
    c.plano('superior', 'mao')

    q = T('e se a trilha', -.06)
    c = k.cena(o, q, elenco=['helena'])
    sala(c)
    c.plano('medio', 'helena', 1.42, 960, 460, atores=[('helena', 960, 60, 1.3)])
    k.gesto('helena', T('então você contou', .34), 'comemorar', 1.3)

    c = k.cena(q, None, elenco=['debinha-crianca'])
    sala(c)
    c.peca('balao', 'rio-balao', 930, 90, 1, T('trilha fosse', .02), entrada='crescer', frente=True)
    c.peca('sonho', 'rio-debinha', 1116, 196, .235, T('a debinha', .08, 3), entrada='crescer', frente=True)
    k.som(T('trilha fosse', .06), 'motivo-tres-notas', .3)
    c.plano('proximo', 'debinha-crianca', 1.12, 960, 500, atores=[('debinha-crianca', 640, 150, 1.25)], jogo=(200, 700, .9))
    k.gesto('debinha-crianca', T('trilha fosse', .3), 'pensar', 1.4)
    k.gesto('debinha-crianca', T('a debinha', .2, 3), 'comemorar', 1.3)

    k.r['situacoes'] = [dict(acao='Ver o começo da trilha marcado pela bandeira', ilustracao='bandeira-3'),
                        dict(acao='Contar um passo por pulo do pino', ilustracao='selo1-8'),
                        dict(acao='Pular três casas com o dedo', ilustracao='mao-10')]
    k.fechar('video-6-ideia')


def dado(k, c):
    """O dado quica pela mesa. Cada quique troca o desenho, sempre com o mesmo centro."""
    ini, n, total, esc = T('jogou o dado', .2), 15, .99, .66
    pontos = []
    for i in range(n + 1):
        u = i / n
        freio = 1 - (1 - u) ** 1.7
        pontos.append((905 + 330 * freio - 160 * esc, 832 - abs(sin(u * pi * 3)) * 96 * (1 - u) ** 1.1 - 160 * esc))
    passo = total / n
    trechos = [('a', 0, 5), ('b', 2, 9), ('c', 6, 13), ('d', 10, n)]
    for nome, de, ate in trechos:
        x, y = pontos[de]
        c.peca('rola' + nome, 'trilha-rola-' + nome, x, y, esc, None if de == 0 else mais(ini, de * passo), mais(ini, ate * passo) if ate < n else None,
               mover=[dict(em=mais(ini, (i - 1) * passo), x=round(pontos[i][0], 2), y=round(pontos[i][1], 2), duracao=round(passo - .0008, 4), arco=0)
                      for i in range(de + 1, ate + 1)], frente=True)
    for u, v in ((1 / 3, .55), (2 / 3, .42), (1, .3)):
        k.som(mais(ini, u * total), 'madeira', v)


# ── Rio ─────────────────────────────────────────────────────────────────────────────────────
KD = .5


def na_pedra(i, o=(0, 0, 1)):
    return o[0] + (PEDRAS[i] - 230 * KD) * o[2], o[1] + (735 - 661 * KD) * o[2]


def arco_rio(c, i, de, ate=None, traca=.5, arte='rio-arco', nome='arco'):
    return c.peca(f'{nome}{i + 1}', arte, PEDRAS[i] + 135 - 129, 486, 1, de, ate, tracarS=traca)


def selo_rio(c, i, de, ate=None):
    return c.peca(f'selo{i + 1}', f'trilha-selo-{i + 1}', PEDRAS[i] + 135 - 75 * .66, 442, .66, de, ate, entrada='crescer')


def anel_rio(c, i, de, ate=None):
    return c.peca(f'anel{i}', 'rio-anel', PEDRAS[i] - 136, 688, 1, de, ate, entrada='crescer')


PLACA = (70, 50)


def pedras(c, placa=3):
    if placa:
        c.peca('placa', f'rio-placa-{placa}', *PLACA)
    for i, x in enumerate(PEDRAS):
        c.comum(f'pedra{i}', 'rio-pedra-comeco' if i == 0 else 'rio-pedra', x - 118, 700)
    c.comum('rio-bandeira', 'rio-bandeira', PEDRAS[0] - 176, 446, pulsar=[T('bandeira', .16), T('na pedra do começo', .3, 2)])


def pes(c, n, tempos, ate):
    for i, em in enumerate(tempos[:n]):
        c.peca(f'pe{i + 1}', 'rio-pezinho', PLACA[0] + 28 + 112 + i * 104, PLACA[1] + 16, 1, em, ate, entrada='crescer')
        c.k.som(em, 'clique', .42)


def exemplo():
    k = Clipe('faisca-mat-rio', [dict(id='helena', x=430, y=104, escala=1.16), dict(id='debinha-crianca', x=620, y=150, escala=1.4)])
    k.r['som']['ambiente'] = 'nenhum'
    k.r['dialogos'] = [dict(ator='debinha-crianca', fala='Três pezinhos! Vou dar três pulos!', tomada='fala-debinha-matematica-6')]
    a = T('agora quem vai', -.12)
    c = k.cena(None, a, elenco=['helena'])
    c.fundo('atelie')
    o = (742, 196, .58)
    c.peca('quadro', 'trilha-quadro', o[0] + 60 * o[2], o[1] + 30 * o[2], o[2])
    bandeira(c, o)
    mover = []
    for n, em in enumerate([T('andou de casa'), T('andou de casa', .5), T('andou de casa', 1.02)]):
        arco(c, n, em, traca=.4, o=o)
        mover += salto(*em_casa(n, o), *em_casa(n + 1, o), 66, em, .42)
        k.som(mais(em, .42), 'madeira', .5)
    c.peca('pino', 'trilha-pino', *em_casa(0, o), o[2], mover=mover)
    c.plano('medio', 'helena', atores=[('helena', 372, 84, 1.75)])
    k.gesto('helena', .34, 'apresentar', 1.9)

    b = T('três pezinhos vou dar', -.1)
    c = k.cena(a, b, frente=True)
    c.comum('rio', 'rio', 0, 0, fundoIntegral=True)
    pedras(c)
    anel_rio(c, 0, T('pedra do começo', .06))
    x, y = na_pedra(0)
    # Uma só Debinha nas duas cenas do exemplo. Ela pula parada aqui e pedra por pedra depois da pergunta.
    pulos = salto(x, y, x, y, 70, T('é a debinha', .18), .46)
    c.comum('menina', 'rio-debinha', x, y, KD, mover=pulos, ate=T('a debinha voltou', .18))
    k.som(T('agora quem vai', .22), 'jardim', .5)
    k.som(T('é a debinha', .64), 'passo', .5)
    k.som(T('pedra do começo', .1), 'clique', .4)
    pes(c, 3, [T('cada pezinho', .3), T('cada pezinho', .78), T('é um pulo', .16)], None)
    c.plano('conjunto', 'rio', ate=T('na pedra do começo', -.3))
    c.plano('detalhe', 'pedra0', 1.75, 549, 600, de=T('na pedra do começo', .28), ate=T('olhe a placa', -.08), entra=.5)
    c.plano('detalhe', 'placa', 1.72, 559, 314, de=T('olhe a placa', -.08))

    d = T('em que pedra', -.06)
    c = k.cena(b, d, elenco=['debinha-crianca'])
    c.peca('placa', 'rio-placa-3', 1040, 176, 1.3)
    c.plano('proximo', 'debinha-crianca', atores=[('debinha-crianca', 530, 96, 1.82)])
    k.gesto('debinha-crianca', T('três pezinhos vou dar', .34), 'apresentar', 1.1)
    k.gesto('debinha-crianca', T('vou dar três', .42), 'comemorar', 1.1)

    e = T('a debinha voltou', -.12)
    c = k.cena(d, e, frente=True)
    c.comum('rio', 'rio', 0, 0, fundoIntegral=True)
    pedras(c)
    sai1 = T('na pedra do começo', .02, 2)
    anel_rio(c, 1, T('nesta aqui', .1), sai1)
    arco_rio(c, 0, T('primeiro pulo', -.05), sai1, .6, nome='mostra')
    anel_rio(c, 0, T('na pedra do começo', .24, 2), T('conte com a debinha', .1))
    k.som(T('nesta aqui', .14), 'clique', .4)
    k.som(T('primeiro pulo', 0), 'trilha', .4)
    nums = ['um dois três três pulos', 'dois três três pulos', 'três três pulos']
    chegada = T(nums[2], .18)
    c.peca('chegada', 'rio-pedra-chegada', PEDRAS[3] - 118, 700, 1, chegada)
    c.usa.append('menina')
    c.ids.append('menina')
    # O pouso cai no número. A saída conta a partir da palavra anterior para encolher junto com uma fala mais rápida.
    saida = [T('conte com a debinha', 1.14), T(nums[0], 0.35), T(nums[1], 0.68)]
    mover = pulos
    for n, fala in enumerate(nums):
        arco_rio(c, n, T(fala, -.34))
        selo_rio(c, n, T(fala, .16))
        mover += salto(*na_pedra(n), *na_pedra(n + 1), 104, saida[n])
        k.som(T(fala, .17), 'pedra', .5)
    arco_rio(c, 2, T('dar um pulo para a pedra', .05), None, 1.0, 'rio-arco-ouro', 'ouro')
    k.som(T('dar um pulo para a pedra', .1), 'trilha', .42)
    x, y = na_pedra(3)
    mover += salto(x, y, x, y, 62, T('ela chegou', .3), .44)
    k.som(T('ela chegou', .74), 'passo', .42)
    c.plano('conjunto', 'rio', ate=T('é nesta aqui', .02))
    c.plano('detalhe', 'pedra1', 1.55, 620, 590, de=T('nesta aqui', .52), ate=T('conte com a debinha', -.2), entra=.5, sai=.38)
    c.plano('conjunto', 'rio', de=T('conte com a debinha', .2), ate=T('avançar um espaço', -.1))
    c.plano('detalhe', 'pedra3', 1.6, 960, 600, de=T('avançar um espaço', .45), entra=.5)

    f = T('agora é a sua vez', .02)
    c = k.cena(e, f, frente=True)
    c.comum('rio', 'rio', 0, 0, fundoIntegral=True)
    pedras(c, 0)
    troca = T('a placa mudou', .34)
    c.peca('velha', 'rio-placa-3', *PLACA, 1, ate=mais(troca, .2))
    c.peca('placa', 'rio-placa-2', *PLACA, 1, troca, entrada='crescer')
    k.som(mais(troca, .1), 'clique', .5)
    pes(c, 2, [T('dois pezinhos', .12), T('dois pezinhos', .6)], T('ela vai avançar dois', .85))
    c.comum('menina-desafio', 'rio-debinha-b', *na_pedra(0), KD, de=T('a debinha voltou', -.42))
    c.ids.append('menina-desafio')
    c.plano('conjunto', 'rio', ate=T('agora são dois', -.2))
    c.plano('detalhe', 'placa', 1.72, 559, 314, de=T('agora são dois', .4), ate=T('ela vai avançar dois', -.12), entra=.5, sai=.38)
    c.plano('conjunto', 'rio', de=T('ela vai avançar dois', .3))

    c = k.cena(f, None, antes=T('até onde ela', .02), elenco=['helena'])
    pedras(c, 0)
    c.usa.append('menina-desafio')
    c.peca('placa', 'rio-placa-2', 886, 120, 1.06)
    c.plano('medio', 'helena', atores=[('helena', 322, 84, 1.75)], rio=(716, 316, .66))
    k.gesto('helena', T('agora é a sua vez', .4), 'apresentar', 1.25)
    k.gesto('helena', T('leve a debinha', .34), 'apresentar', 1.7)

    k.r['situacoes'] = [dict(acao='Ler na placa quantos pulos a Debinha vai dar', ilustracao='placa-2'),
                        dict(acao='Contar cada chegada em uma pedra vizinha', ilustracao='selo1-4'),
                        dict(acao='Avançar dois espaços a partir da bandeira', ilustracao='menina-desafio')]
    k.fechar('video-6-exemplo')


if __name__ == '__main__':
    ideia()
    exemplo()
