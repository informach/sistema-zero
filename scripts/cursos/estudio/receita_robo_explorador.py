"""O robô explorador, aula 1 da trilha de jogos do Explorador.

    python -B scripts/cursos/estudio/receita_robo_explorador.py [12345]

A tela é a do Kids (arte_explorador.py): uma mesa só por parte, e a câmera anda sobre ela. Os instantes saem do Relogio:
a mão acompanha a fala. Mantemos o resultado visível e esperamos os testes terminarem antes de cortar. O jogo se mexe só depois do Rodar, e as bolinhas brancas, o halo e a faixa "Você mudou 1 coisa" são os do Estúdio.
"""
import json
import math
import re

from arte_cena_viva import CASA
from arte_explorador import CENA_PRONTA, MEDIDAS
from arte_robo_explorador import COLUNAS, PES
from receita_cena_viva import Tela, quadro
from receita_trilha import RAIZ, Cena, Clipe, T, salvar_json
from relogio_da_fala import Relogio

M = json.loads(MEDIDAS.read_text(encoding='utf8'))['o-robo-explorador']
CURSO = 'o-robo-explorador-'
ID = 'criacao-de-jogos-explorador-a01-p0'
CENAS = {c['clipe']: c for c in json.loads((RAIZ / 'docs/aulas-interativas/explorador/criacao-de-jogos/producao-flat2d/cenas.json').read_text(encoding='utf8'))['clipes']}
MESA = (700, 124, .8)          # a tela de 1366 × 965 ao lado da Helena
DEDE, DEBINHA = 'dede-inventor', 'debinha-crianca'
DO_FAISCA = re.compile(r'(ator|cenario)-|(contorno-redondo|toque)$')
ORDEM = ['fundo', 'poca', 'mochila', 'seta', 'anda', 'grande-palco', 'grande-robo', 'grande', 'moldura', 'base', 'selo', 'aviso', 'palco', 'cena',
         'rastro', 'casa', 'ator', 'ator-robo', 'halo', 'bloco', 'gaveta', 'menu', 'contorno', 'sai', 'escuro', 'envio', 'janela', 'toque', 'mao']
FIXAS = ('fundo', 'moldura', 'base', 'palco', 'cena', 'ator-cachorro', 'ator-foguete', 'bloco')

REPETE = ('mao', 'toque', 'halo', 'rastro', 'contorno', 'casa')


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

    def montar(self, parte, foguete=(4, 2), parado=()):
        """`parado`: os trechos (de, ate) em que o jogo fica parado depois do Começo. O Estúdio abre com o jogo rodando."""
        self.lisa()
        self.peca('moldura', 'robo-moldura', *self.p(-20, -20), self.e)
        self.parte('base', f'base-{parte}')
        de = None
        for a, b in parado:
            self.parte(f'selo-{len(self.ids)}', 'selo-rodando', de=de, ate=round(a + .05, 3))
            self.parte(f'selo-{len(self.ids)}', 'selo-parado', de=round(a + .05, 3), ate=round(b + .05, 3))
            de = round(b + .05, 3)
        self.parte(f'selo-{len(self.ids)}', 'selo-rodando', de=de)
        self.parte('palco', 'palco')
        cx, cy, ck = M['cena']
        self.peca('cena', 'cenario-floresta', *self.p(cx, cy), round(ck * self.e, 5))
        self.ator('cachorro', 2, 2)
        if foguete:
            self.ator('foguete', *foguete)
        return self

    def faixa(self, *trocas):
        """A faixa em cima do Rodar. `trocas`: (instante, quantas coisas mudaram desde o último Rodar). A base já mostra a de zero."""
        for (de, n), prox in zip(trocas, [*trocas[1:], (None, 0)]):
            if n:
                self.parte(f'aviso-{len(self.ids)}', f'aviso-{n}', de=de, ate=prox[0])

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

    def contagem(self, tempos, ate):
        """Conta junto com a voz, da segunda coluna em diante: o dedo chega em cada casa na hora do número dela."""
        k = M['cena'][2]
        for i, em in enumerate(tempos):
            self.conta(i + 1, 1, round(em, 3), round(ate, 3))
        baixo = CASA[1] * .42 * k
        passos = []
        for i, em in enumerate(tempos):
            x, y = self.alvo(i + 1, 1)
            passos.append((round(em, 3), x, y + baixo, False, .75 if not i else min(.5, round(em - tempos[i - 1] - .1, 3))))
        px, py = self.p(*passos[0][1:3])
        self.dedo(passos, round(tempos[-1] + .75, 3), id=f'mao-{len(self.ids)}', entra=round(tempos[0] - .82, 3), fora=(px - 60, py + 330))

    def dedo(self, passos, sai, id='mao', entra=None, fora=(965, 1110)):
        """A mão. `passos`: (instante, x, y[, toca?[, segundos do trajeto]]) na tela."""
        lista = [(s, self.p(x, y), *(mais[:1] or (True,)), *mais[1:]) for s, x, y, *mais in passos]
        self.mao(entra if entra is not None else passos[0][0] - .62, *lista, sai=sai, fora=fora, id=id)

    def toca(self, em, x, y, fica=.5, leva=.75, desce=330):
        """A mão chega devagar por baixo, toca, fica um instante e sai para o resultado aparecer. `desce`: quanto falta até a beirada."""
        px, py = self.p(x, y)
        self.dedo([(round(em, 3), x, y, True, leva)], round(em + fica, 3), id=f'mao-{len(self.ids)}', entra=round(em - leva - .07, 3),
                  fora=(px + 70, max(py + desce, 700)))

    def robo(self, inicio, *atos, rastro=()):
        """O robô. Atos: ('volta', instante) põe o robô no começo, como o Rodar e o Começo; ('anda', instante, segundos por
        casa, casas...) leva uma casa por vez, com o halo e a seta em cima dele e uma bolinha branca em cada casa que ele deixa."""
        k = M['cena'][2]
        s = round(k * self.e, 5)
        mover, aqui, fila = [], inicio, [(casa, None) for casa in rastro]

        def solta(ate):
            for n, ((col, lin), de) in enumerate(fila):
                x, y = self.alvo(col, lin)
                self.peca(f'rastro{len(self.ids)}', f'robo-pegada-{round((n + 1) / len(fila) * 6)}', *self.p(x - 16 * k, y + 24 * k), s, de, ate, seca=True)
            fila.clear()

        for nome, em, *resto in atos:
            if nome == 'volta':
                solta(round(em, 3))
                mover.append(mov(em, self.casa(0, 2), .04))
                aqui = (0, 2)
                continue
            passo, *casas = resto
            tempos = [em + i * passo if isinstance(passo, (int, float)) else passo[i] for i in range(len(casas))]
            dura = passo if isinstance(passo, (int, float)) else min(.62, *(b - a for a, b in zip(passo, passo[1:])))
            trechos = []
            for t, casa in zip(tempos, casas):
                rumo = 'cima' if casa[1] < aqui[1] else 'baixo' if casa[1] > aqui[1] else 'direita'
                if not trechos or trechos[-1][0] != rumo:
                    trechos.append((rumo, aqui, []))
                trechos[-1][2].append((t, casa))
                mover.append(mov(t, self.casa(*casa), round(dura - .02, 3)))
                self.k.som(round(t + dura * .7, 3), 'passo', .3)
                fila.append((aqui, round(t + dura * .5, 3)))
                aqui = casa
            no_halo = lambda casa: tuple(a - b * k * self.e for a, b in zip(self.p(*self.alvo(*casa)), (72, 134)))
            for i, (rumo, de, anda) in enumerate(trechos):
                fim = trechos[i + 1][2][0][0] if i + 1 < len(trechos) else anda[-1][0] + dura + .3
                self.peca(f'halo{len(self.ids)}', f'robo-agindo-{rumo}', *no_halo(de), s, round(anda[0][0], 3), round(fim, 3), seca=True,
                          mover=[mov(t, no_halo(casa), round(dura - .02, 3)) for t, casa in anda])
        solta(None)
        self.peca('ator-robo', 'ator-robo', *self.casa(*inicio), s, seca=True, **({'mover': mover} if mover else {}))

    def abre(self, nome, em, desde, ate):
        """Abre a gaveta. Ela fica aberta até o bloco ser tocado."""
        self.foco('gaveta', 'escolhida-' + nome, round(desde, 3), round(em, 3))
        self.toca(em, *self.centro('escolhida-' + nome, .55, .55))
        self.parte(f'gaveta-{len(self.ids)}', 'gaveta-' + nome, de=round(em + .05, 3), ate=round(ate + .05, 3))
        self.k.som(round(em + .06, 3), 'tecido', .25)

    def pega(self, arte, destino, em, desde, contorno, canto=None, ate=None):
        """Toca no bloco da gaveta, e ele vai devagar até o lugar dele na mesa."""
        x, y = canto or PEGA
        self.foco(contorno, (x, y), round(desde, 3), round(em, 3))
        self.toca(em, x + 84, y + 46)
        self.peca(f'sai-{len(self.ids)}', CURSO + arte, *self.p(x, y), self.e, round(em, 3), round(em + .92, 3), seca=True, mover=[mov(em + .08, self.p(*destino), .8)])
        self.k.som(round(em + .86, 3), 'madeira', .43)
        self.bloco(arte, destino, em + .9, ate)

    def bloco(self, arte, destino, de=None, ate=None):
        """Um bloco no lugar dele."""
        a = lambda t: None if t is None else round(t, 3)
        self.peca(f'bloco-{len(self.ids)}', CURSO + arte, *self.p(*destino), self.e, a(de), a(ate), seca=True)

    def abre_menu(self, menu, campo, tipo, em, desde, ate):
        """Toca no campo do bloco, e o menu aparece com todas as opções."""
        self.foco(tipo, campo, round(desde, 3), round(em, 3))
        self.toca(em, *self.centro(campo, .5, .55))
        self.parte(f'menu-{len(self.ids)}', menu, de=round(em + .05, 3), ate=round(ate + .1, 3))

    def escolhe(self, item, tipo, em, desde):
        self.foco(tipo, item, round(desde, 3), round(em + .1, 3))
        self.toca(em, *self.centro(item, .55, .55))

    def roda(self, em, desde, botao='rodar', desce=330):
        """Rodar ou Começo: o contorno espera o toque."""
        self.foco(botao, 'botao-' + botao, round(desde, 3), round(em + .1, 3))
        self.toca(em, *self.centro('botao-' + botao, .55, .55), desce=desce)

    def verifica(self, t):
        """A câmera acompanha a mão até Verificar projeto."""
        em = t.f('toque em verificar projeto', -.1)
        self.foco('verificar', 'botao-verificar', t.i('verificar projeto', -.1))
        self.toca(em, *self.centro('botao-verificar', .7, .65), fica=min(1.1, t.fim - em - .15), leva=.9)
        return (t.i('toque em verificar projeto', .5), *BAIXO, .85)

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
                chave = (p['arte'], p['x'], p['y'], p['escala'])
                c.ids.remove(id)
                if chave in juntas:
                    self.r['pecas'].remove(p)
                else:
                    juntas[chave] = p
                    self.comuns.append(id)
                    p.pop('ate', None)
                c.usa.append(juntas[chave]['id'])

    def emendar(self, repetir=REPETE, grupo=None):
        """O projeto tem teto de objetos: a mão, os contornos e as bolinhas de uma cena são a mesma peça, que espera fora do quadro
        até a vez seguinte. Cada mudança cabe entre dois quadros do filme, e ninguém vê a peça no caminho."""
        pecas, vistas = self.r['pecas'], {c['alvo'] for c in self.r['camera']}
        anda = lambda em, x, y: dict(em=round(em, 4), x=x, y=y, duracao=.02, arco=0)
        filas, some = {}, {}
        for p in pecas:
            if p['arte'] == 'explorador-cv-mao':
                p['arte'] = 'explorador-cv-robo-mao'
        for p in sorted((p for p in pecas if p['id'].startswith(repetir) and p['id'] not in vistas and 'de' in p), key=lambda p: p['de']):
            trilho = p.get('mover', [])
            acaba = trilho[-1]['em'] + trilho[-1]['duracao'] if p['id'].startswith('mao') else p.get('ate', 999)
            cena = p['id'].rsplit('-', 1)[1]
            lista = filas.setdefault((p['arte'], p['escala'], grupo(p, cena) if grupo else cena), [])
            fila = next((f for f in lista if f['acaba'] <= p['de'] + .001), None)
            if not fila:
                lista.append(dict(peca=p, acaba=acaba, x=p['x']))
                p['mover'] = trilho
                continue
            q = fila['peca']
            entra = (math.ceil(p['de'] * 30 - .001) - 1) / 30 + .006
            sai = math.ceil(fila['acaba'] * 30 - .001) / 30 + .006
            if sai + .03 < entra:
                q['mover'].append(anda(sai, fila['x'], 1400))
            livre = fila['acaba'] if p['id'].startswith('mao') or not q['mover'] else q['mover'][-1]['em'] + q['mover'][-1]['duracao']
            if q['mover'] or p['id'].startswith('mao'):
                entra = max(entra, livre + .001)
            q['mover'].append(anda(entra, p['x'], p['y']))
            chegou = q['mover'][-1]['em'] + .0201
            for m in trilho:
                atraso = max(0, chegou - m['em'])
                q['mover'].append({**m, 'em': round(m['em'] + atraso, 4), 'duracao': round(m['duracao'] - atraso, 4)})
                chegou = 0
            q['bordaLivre'] = True
            if 'ate' in p:
                q['ate'] = max(q['ate'], p['ate'])
            else:
                q.pop('ate', None)
            fila.update(acaba=acaba, x=p['x'])
            some[p['id']] = q['id']
        for fila in (f for lista in filas.values() for f in lista if f['peca']['id'].startswith('mao')):
            fila['peca']['mover'].append(anda(math.ceil(fila['acaba'] * 30 - .001) / 30 + .006, fila['x'], 1400))
        self.r['pecas'] = [p for p in pecas if p['id'] not in some]
        for p in self.r['pecas']:
            if not p.get('mover', True):
                del p['mover']
        for c in self.r['camera']:
            for v in c.get('compor') or []:
                v['ids'] = list(dict.fromkeys(some.get(id, id) for id in v['ids']))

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

    def fechar(self, nome):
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
                x = min(x, math.floor((1920 - 960 / z) * 10) / 10)
                for j, (t0, t1, alvo) in enumerate(self.alvos(c, de, ate, x, y, z)):
                    c.plano('proximo', alvo if alvo in self.comuns else alvo.rsplit('-', 1)[0], z, x, y, de=t0, ate=t1, entra=entra[0] if entra and not j else 0)
                    # No plano fechado sobraria uma pontinha da Helena. Quando a câmera sai da cena aberta, ela fica.
                    if nome.startswith(ID) and (j or not entra):
                        c.planos[-1]['compor'].append(dict(ids=['helena'], ocultar=True, firme=True))
        Clipe.fechar(self, nome)
        # Os respiros da fala são para a ação terminar com calma. Nas perguntas de pensar, o montador continua recusando movimento.
        for o in (*self.r['pecas'], *self.r['gestos'], *self.r['som']['efeitos'], *self.r['camera']):
            o['junto'] = True
        if nome.startswith(ID):
            self.emendar()
        salvar_json(RAIZ / f'art/aulas/receitas/{self.pasta}/{nome}.json', self.r)


# Enquadramentos da tela: centro na tela e largura no quadro (a tela entra com escala 0,8). Nenhum corta botão ou nome.
TODA = (683, 482, 1480)         # a tela inteira
MESA_E_JOGO = (735.5, 441.5, 1022)  # o programa e o palco juntos
PALCO = (990, 362, 608)         # a faixa das mudanças, Rodar, Parar, Começo e o palco
BLOCOS = (320, 255, 512)        # as gavetas e o começo da mesa
FILA = (338, 318, 683)          # as gavetas e a mesa até o lugar do Som
EMBAIXO = (379, 418, 640)       # a gaveta Mover, a mesa até embaixo do Som
DE_PERTO = (420, 270, 480)      # os primeiros blocos da mesa
NA_GAVETA = (300, 240, 480)     # o bloco de cima da gaveta aberta
SETAS_1, SETAS_3 = (302, 356, 740), (305, 543.75, 736)               # o bloco e o menu das setas
CASAS_2, CASAS_4 = (440, 313, 535), (444.5, 313, 545.5)             # o bloco e o menu dos números
BAIXO = (1075, 806, 482)        # a faixa Objetivos do projeto
ALTO = (1026, 177, 560)         # a barra de cima, com Recomeçar, Reduzir e Enviar meu projeto
JANELA = (683, 487, 800)        # a janela do envio

# O canto do bloco na gaveta aberta e o de cada bloco no programa.
PEGA, PEGA_PULAR = (121.4, 88.57), (121.4, 210.47)
COMECAR, UM, DOIS, TRES, SOM, PULAR = (149, 125.38), (149, 205.87), (149, 290.97), (149, 376.07), (149, 461.17), (149, 546.27)
B_COMECAR, B_DIREITA, B_CIMA = 'bloco-um-0-sz-frame-cv-comecar', 'bloco-um-1-sz-cv-andar', 'bloco-dois-1-sz-cv-andar'
B_DOIS, B_QUATRO, B_PERTO = 'bloco-dois-2-sz-cv-andar', 'bloco-chega-2-sz-cv-andar', 'bloco-perto-2-sz-cv-andar'
B_TRES, B_BAIXO, B_SOM, B_PULAR = 'bloco-tres-3-sz-cv-andar', 'bloco-chega-3-sz-cv-andar', 'bloco-chega-4-sz-cv-som', 'bloco-pulo-4-sz-cv-pular'
# As figuras de dentro: o robô do Começar, na mesa, e as palmas do Som, na gaveta.
ROBO_DE_DENTRO, PALMAS = (365, 136), (269, 101.7)

# O caminho que a aula ensina: sobe, passa por cima do cachorro e desce no foguete.
CAMINHO = [(0, 1), (1, 1), (2, 1), (3, 1), (4, 1), (4, 2)]
CHEGOU = [(0, 2), *CAMINHO[:-1]]
VEZ = 'Agora é a sua vez!'


def relogio(parte, zappy=None):
    return Relogio('robo-explorador-tempos.json', parte, CENAS[f'{ID}{parte}'], zappy)


def pronto(c, x, y, k, robo=()):
    """O jogo pronto da primeira parte. Devolve onde ficam a bandeira e as casas."""
    c.peca('palco-pronto', CURSO + 'pronto', x, y, k)
    cx, cy, s = M['cena-pronta']
    dx, dy = cx - M[CURSO + 'pronto'][0], cy - M[CURSO + 'pronto'][1]
    c.peca('cena-pronta', 'cenario-floresta', x + dx * k, y + dy * k, round(s * k, 5))
    centro = lambda col, lin: (x + k * (dx + s * CASA[0] * (col + .5)), y + k * (dy + s * CASA[1] * (lin + .5)))
    canto = lambda col, lin: tuple(a - b * s * k for a, b in zip(centro(col, lin), (55, 54)))
    trilho = [mov(em, canto(a, b), d) for em, a, b, d in robo]
    c.peca('ator-cachorro-pronto', 'ator-cachorro', *canto(2, 2), round(s * k, 5))
    c.peca('ator-foguete-pronto', 'ator-foguete', *canto(4, 2), round(s * k, 5))
    c.peca('ator-robo-pronto', 'ator-robo', *canto(0, 2), round(s * k, 5), **({'mover': trilho} if trilho else {}))
    return (x + 56 * k, y + 50 * k), centro


def nosso_jogo(c):
    """O palco do jogo que a criança vai montar, grande, ao lado da Helena."""
    c.lisa()
    x, y = 660, 190
    c.peca('grande-palco', 'cenario-floresta', x, y, 1)
    canto = lambda col, lin, k: (x + CASA[0] * (col + .5) - 55 * k, y + CASA[1] * (lin + .5) - 54 * k)
    return canto


def os_tres(c, foguete=None):
    """O robô, o cachorro no meio e o foguete no jogo grande."""
    canto = nosso_jogo(c)
    for nome, col in (('robo', 0), ('cachorro', 2), ('foguete', 4)):
        c.peca('grande-' + nome, 'ator-' + nome, *canto(col, 2, 1.5), 1.5, **({'pulsar': foguete} if foguete and nome == 'foguete' else {}))


def passos(comeca, passo, *casas):
    return [(round(comeca + i * passo, 3), *casa, round(passo - .04, 3)) for i, casa in enumerate(casas)]


# ── Parte 1 ─────────────────────────────────────────────────────────────────────────────────
def parte1():
    fala_z = 'Hoje eu quero ajudar um robô!'
    t = relogio(1, fala_z)
    entra, promessa, chamada = t.i('este é o zappy', -.08), t.i('você vai montar', -.1), t.i('vamos começar', -.08)
    corre, jogo = t.p('vamos começar', .06), t.i('no jogo quem está', -.08)
    k = ClipeRobo(dict(id='zappy', x=1190, y=120, escala=1.1, de=round(entra - .3, 3), ate=round(promessa + .35, 3)),
                  dict(id=DEDE, x=COLUNAS[0], y=PES[1] - 710 * .62, escala=.62, de=t.i('você vai montar', 1.2), ate=t.i('um passo para cima', .6)))
    k.r['dialogos'] = [dict(ator='zappy', fala=fala_z, tomada='fala-zappy-robo-1')]
    k.oi(entra)

    c = k.cena(entra, promessa, elenco=('helena', 'zappy'))
    perto = t.i('hoje eu quero', -.15)
    c.plano('conjunto', 'zappy', ate=perto, atores=[('helena', 640, 70, 1.3)])
    c.plano('proximo', 'zappy', *quadro(k, 1090, 400, 1240), de=perto, atores=[('helena', 640, 70, 1.3)])
    k.gesto('helena', round(entra + .2, 3), 'apontar-d', 1.5, 'zappy')
    k.gesto('helena', t.i('hoje eu quero', .1), 'olhar', 1.8, 'zappy')

    # O jogo da criança: o robô, o cachorro no meio e o foguete. O caminho não aparece.
    c = k.cena(promessa, chamada)
    os_tres(c, [t.i('foguete', .1)])
    k.som(t.i('foguete', .15), 'sinal', .3)
    c.plano('conjunto', 'helena')
    k.gesto('helena', t.i('você vai montar', .25), 'apresentar', 1.5)

    c = k.cena(chamada, corre)
    c.plano('medio-da-professora', 'helena', 1.97, 960, 324, atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', round(chamada + .1, 3), 'comemorar', .8)

    corredor(k, t, corre, jogo, chamada)

    c = k.cena(jogo, None)
    c.lisa()
    # O dedo toca na bandeira e segue o robô, casa por casa, até as palmas da chegada.
    # A palma da chegada precisa terminar antes da margem de corte de 1,5 s.
    toque = t.f('toque na bandeira verde', -.02)
    anda = passos(toque + .5, .72, *CAMINHO)
    x, y, e = 700, 160, 1.85
    bandeira, centro = pronto(c, x, y, e, anda)
    perto = t.i('toque na bandeira', -.1)
    em_volta = lambda p, q, de, ate: c.peca(f'contorno-anel{len(c.ids)}', 'contorno-redondo', p[0] - 60 * q, p[1] - 60 * q, q, round(de, 3), round(ate, 3), seca=True)
    em_volta(centro(2, 2), 1.05, t.i('um cachorro', .1), t.proxima('no jogo quem está no meio do caminho do robô é um cachorro'))
    em_volta(bandeira, 1.4, perto + .15, toque + .15)
    # O dedo vai na beirada do robô: no meio, a mão tapava o cachorro bem quando o robô passa por cima dele.
    no_robo = lambda col, lin: (centro(col, lin)[0] + 62, centro(col, lin)[1] + 26)
    c.mao(round(toque - .95, 3), (toque, bandeira, True, .85), (round(toque + .46, 3), no_robo(0, 2), False, .38),
          *[(round(em + .73, 3), no_robo(*casa), False, .68) for em, *casa, _ in anda], id='mao', fora=(1100, 1120))
    for em, *_ in anda:
        k.som(round(em + .5, 3), 'passo', .3)
    k.som(round(anda[-1][0] + .75, 3), 'palma-do-jogo', .8)
    c.plano('conjunto', 'helena', ate=perto)
    c.plano('proximo', 'palco-pronto', *quadro(k, 1241, 500, 1330), de=perto)
    k.gesto('helena', round(jogo + .25, 3), 'apontar-d', 1.9, 'palco-pronto-6')
    k.gesto('helena', t.i('este jogo já está', .2), 'apresentar', 1.6)
    k.r['situacoes'] = [dict(acao='dar a volta na poça, um quadrado por vez', ilustracao='poca-5'),
                        dict(acao='seguir o robô no jogo pronto', ilustracao='palco-pronto-6')]
    k.fechar(ID + '1')


def corredor(k, t, de, ate, antes):
    """Duas fileiras de quadrados. O Dedé está na de baixo, a poça no meio dela, e a volta é pela de cima."""
    c = k.cena(de, ate, antes=antes, elenco=('helena', DEDE))
    c.peca('fundo', 'robo-corredor', 0, 0, fundoIntegral=True, frente=False)
    poca, mochila, pegou = (877, 789), (1722, 752), t.i('pegou a mochila', .3)
    c.peca('poca', 'robo-poca', *poca)
    c.peca('mochila', 'robo-mochila', *mochila, .8, ate=pegou, seca=True)
    s = .62
    canto = lambda col, lin: (COLUNAS[col] - 240 * s, PES[lin] - 710 * s)
    # Cada passo começa na palavra dele, deixa a seta no quadrado de onde o Dedé saiu e acaba dentro do tempo de ver.
    idas = [(t.i('um passo para cima', .55), 'cima', (0, 0)), (t.f('para a direita um', -.3), 'direita', (1, 0)), (t.i('dois', .1), 'direita', (2, 0)),
            (t.i('três', .05, 1), 'direita', (3, 0)), (t.i('um passo para baixo', .55), 'baixo', (3, 1))]
    fases = [t.i('uma aponta para cima', .05), t.i('três apontam', .05), t.i('e a última aponta', .05)]
    grupo = {0: 0, 1: 1, 2: 1, 3: 1, 4: 2}
    onde, parou, pulos, andando = (0, 1), round(idas[0][0] - .02, 3), [], []
    for i, (em, rumo, casa) in enumerate(idas):
        em, dur = round(em, 3), .8
        fim = round(em + dur, 3)
        # O Dedé parado é uma peça só: enquanto ele dá o passo, ela muda de quadrado escondida.
        andando.append((em, fim))
        pulos.append(mov(em + .3, canto(*casa), .04))
        c.peca('anda-passo' + str(i), f'robo-dede-passo-{1 + i % 2}', *canto(*onde), s, em, fim, seca=True, mover=[mov(em + .04, canto(*casa), .72, 14)])
        k.som(round(fim - .06, 3), 'passo', .55)
        # A seta aparece quando ele sai de cima dela. Na conta das setas, só a falada fica acesa.
        x, y = COLUNAS[onde[0]] - 55, (690, 850)[onde[1]] - 50
        nasce = round(em + dur * .8, 3)
        acesa, trechos = fases[grupo[i]], [(nasce, fases[0], '')]
        for n, a in enumerate(fases):
            trechos.append((a, fases[n + 1] if n < 2 else None, '' if n == grupo[i] else '-apagada'))
        for n, (a, b, tom) in enumerate(trechos):
            c.peca(f'seta-{i}-{n}', f'robo-seta-{rumo}{tom}', x, y, 1, a, b, seca=True)
        vizinha = max(0, i - 1) * .62 if grupo[i] == 1 else 0
        c.peca(f'seta-foco{i}', 'robo-foco-seta-do-chao', x + 5 - 14, y + 5 - 14, 1, round(acesa + .25 + vizinha, 3), fases[grupo[i] + 1] if grupo[i] < 2 else None, seca=True)
        k.som(round(acesa + .3 + vizinha, 3), 'clique', .35)
        onde = casa
    c.peca('anda-parado', 'robo-dede-parado', *canto(0, 1), s, parou, pegou, seca=True, mover=pulos)
    # Ele pega a mochila e vai embora: as setas ficam sozinhas no chão, e nenhuma se esconde atrás dele.
    olha = t.i('olha as setas', -.08)
    c.peca('anda-chegou', 'robo-dede-mochila', *canto(*onde), s, pegou, olha, seca=True)
    k.som(pegou, 'tecido', .5)
    c.peca('seta-mochila', 'robo-foco-mochila', mochila[0] - 18, mochila[1] - 18, 1, t.i('pegar a mochila', .1), t.proxima('olha o dedé ele quer pegar a mochila lá do outro lado'), seca=True)
    c.peca('seta-poca', 'robo-foco-poca', poca[0] - 19, poca[1] - 16, 1, t.i('tem uma poça', .1), t.proxima('só que tem uma poça bem no meio do caminho'), seca=True)

    figura = [p['id'] for p in k.r['pecas'] if p['id'].startswith('anda')]
    anda, pensa = round(idas[0][0] - .02, 3), t.i('por onde ele passa', -.08, 1)
    some = lambda *quem: c.planos[-1]['compor'].append(dict(ids=[*quem], ocultar=True, firme=True))
    professora = [('helena', 236, 130, 1.12)]
    perto, volta = t.i('só que tem', -.08), t.i('ele dá a volta', .01)
    c.plano('conjunto', DEDE, ate=perto, atores=professora)
    some(*figura)
    c.plano('proximo', 'poca', *quadro(k, 1190, 640, 1440), de=perto, ate=pensa)
    some('helena', *figura)
    c.plano('conjunto', DEDE, de=pensa, ate=volta, atores=professora)
    some(*figura)
    c.plano('proximo', DEDE, *quadro(k, 1190, 640, 1440), de=volta, ate=anda)
    some('helena', *figura)
    de_perto, em = quadro(k, 1190, 640, 1440), anda
    for sai, chega in andando:
        if sai - em > .03:
            c.plano('proximo', 'poca', *de_perto, de=em, ate=sai)
            some(DEDE, 'helena')
        c.plano('proximo', 'poca', *de_perto, de=sai if sai - em > .03 else em, ate=chega)
        some(DEDE, 'helena', next(id for id in figura if 'parado' in id))
        em = chega
    uma = round(fases[0] - .13, 3)
    c.plano('proximo', 'poca', *de_perto, de=em, ate=olha)
    some(DEDE, 'helena')
    c.plano('conjunto', 'poca', de=olha, ate=uma, atores=professora)
    some(DEDE)
    c.plano('proximo', 'poca', *de_perto, de=uma)
    some(DEDE, 'helena')
    k.gesto('helena', round(olha + .25, 3), 'apresentar', 1.7)
    k.gesto('helena', round(de + .3, 3), 'olhar', 2.0, DEDE)
    k.gesto(DEDE, t.i('pegar a mochila', .1), 'apontar-d', 1.9, 'mochila-5')
    k.gesto(DEDE, t.i('tem uma poça', .2), 'cara-preocupada', 2.4)
    k.gesto(DEDE, t.i('por onde ele passa', .15, 1), 'e-agora', 1.4)
    k.gesto('helena', t.i('por onde ele passa', .3, 1), 'e-agora', 1.4)
    k.gesto(DEDE, t.i('ele dá a volta', .5), 'comemorar', 1.1)


# ── Parte 2 ─────────────────────────────────────────────────────────────────────────────────
def primeira_ordem(c, t, amarela, comecar, azul, andar, seta, cima):
    """O Começar e o Andar para cima, um toque por vez. Cada passo: (quando o contorno aparece, quando a mão toca)."""
    c.parte('bloco-tracejado', 'fantasma', ate=round(comecar[1] + .9, 3))
    c.abre('quando', amarela[1], amarela[0], comecar[1])
    c.pega(B_COMECAR, COMECAR, comecar[1], comecar[0], 'ordem-comecar')
    c.abre('mover', azul[1], azul[0], andar[1])
    c.pega(B_DIREITA, UM, andar[1], andar[0], 'ordem', ate=cima[1] + .1)
    c.abre_menu('menu-setas-1', 'campo-seta-setas-1', 'seta', seta[1], seta[0], cima[1])
    c.escolhe('item-setas-1-2-cima', 'item', cima[1], cima[0])
    c.bloco(B_CIMA, UM, cima[1] + .1)


def pede(t, fala, foco):
    """No nome do bloco a mão toca. A descrição acompanha o encaixe, ainda na mesma câmera."""
    desde = t.i(foco, -.05)
    if fala.startswith('Toque no ') and ',' in fala:
        return desde, t.f(foco, .04)
    return desde, t.f(fala, -.12 if fala.startswith('Escolha') else .02)


def parte2():
    t = relogio(2)
    k = ClipeRobo()
    lembra = 'Lembra do robô que deu a volta no cachorro?'
    comeca, agora, manda, vira = t.i(lembra, -.08), t.i('agora a gente vai', -.08), t.i('quem manda no robô', -.08), t.i(VEZ, -.08)
    k.oi(comeca)

    c = k.cena(comeca, agora)
    c.lisa()
    trajeto = passos(1.0, .58, *CAMINHO)
    pronto(c, 700, 160, 1.85, trajeto)
    for em, *_ in trajeto:
        k.som(round(em + .4, 3), 'passo', .3)
    c.plano('proximo', 'palco-pronto', *quadro(k, 1241, 500, 1330))

    c = k.cena(agora, manda)
    os_tres(c)
    c.plano('conjunto', 'helena')
    abre = t.i('este é o estúdio', -.08)
    c = k.cena(manda, abre)
    c.plano('medio-da-professora', 'helena', *quadro(k, 960, 380, 1240), atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', round(agora + .25, 3), 'apresentar', 1.7)
    k.gesto('helena', round(manda + .2, 3), 'bracos-abertos', 1.8)

    c = k.cena(abre, vira).montar('passo-1')
    # Onde fica cada coisa: o jogo, a mesa vazia e as gavetas.
    lado = 'De um lado fica o jogo, com o robô, o cachorro e o foguete.'
    c.foco('palco', 'palco', t.i(lado, .1), t.proxima(lado))
    for nome, casa, fim in (('com o robô', (0, 2), t.i('o cachorro e o foguete')), ('o cachorro e o foguete', (2, 2), t.i('e o foguete')), ('e o foguete', (4, 2), t.f(lado, 1.2))):
        c.anel(*c.alvo(*casa), .62, t.i(nome, .1), round(fim, 3))
    vazia = 'Ela está vazia, porque a gente ainda não montou nada.'
    c.foco('mesa', (118, 94), t.i('no meio fica a mesa', .3), t.proxima(vazia))
    gavetas, dentro = t.i('ficam as gavetas', .1), 'Os blocos moram dentro delas.'
    for i, nome in enumerate(('quando', 'mover', 'som')):
        c.foco('gaveta', 'escolhida-' + nome, round(gavetas + i * 1.1, 3), round(gavetas + (i + 1) * 1.1, 3) if i < 2 else t.proxima(dentro))

    toca_bloco, encaixa = t.f('eu toco no bloco', .1), t.f('eu toco nele', .1)
    cima = 'Eu toco na que aponta para cima.'
    primeira_ordem(c, t, (t.i('a primeira gaveta', .1), t.f('eu toco nela', .1, 1)), (t.i('este bloco com a bandeirinha', .1), toca_bloco),
                   (t.i('a gaveta é a azul', -.05), t.f('para andar a gaveta é a azul a da seta', .1)), (t.i('este bloco com as duas pegadas', .1), encaixa),
                   (t.i('para mudar a seta', .1), t.f('para mudar a seta eu toco nela', .05)), (t.i(cima, .1), t.f(cima, .1)))
    embaixo, robo = 'O que ficar embaixo dele acontece quando o jogo começa.', 'Olha o robô aqui dentro: as ordens são para ele.'
    c.foco('ordem', UM, t.i(embaixo, .2), t.proxima(embaixo))
    c.foco('quem', ROBO_DE_DENTRO, t.i(robo, .1), t.proxima(robo))
    falta = t.i('agora falta a primeira', -.08)
    c.anel(*c.alvo(0, 2), .62, t.i('o robô precisa andar', .05), t.f('o robô precisa andar'))
    seta, casas, quem = 'Esta aponta para a direita.', 'Cada quadradinho do jogo é uma casa.', 'Se o robô for para a direita, quem está no caminho dele?'
    c.foco('seta', 'campo-seta-setas-1', t.i('a seta diz', .1), t.proxima(seta))
    c.foco('numero', 'campo-casas-setas-1', t.i('o número diz', .1), t.i(casas, -.08))
    for i, casa in enumerate([(1, 0), (3, 1), (5, 1)]):
        em = t.i(casas, .35 + i * .85)
        c.marca(*casa, em, t.proxima(casas, -.05))
        k.som(em, 'clique', .3)
    c.anel(*c.alvo(2, 2), .62, t.i('o cachorro por isso', .05), t.i('por isso primeiro'))
    c.marca(0, 1, t.i('vai para cima', .1), t.f('por isso primeiro o robô vai para cima', .2))
    # O menu abre com as quatro setas, e cada uma acende quando é falada.
    ditas = [('direita esquerda cima', 0, 'direita'), ('esquerda cima', 1, 'esquerda'), ('cima e baixo', 2, 'cima'), ('e baixo', 3, 'baixo')]
    for i, (fala, n, nome) in enumerate(ditas):
        em = t.i(fala, .03 if i < 3 else .2)
        ate = t.i(ditas[i + 1][0], .03 if i < 2 else .2) if i < 3 else t.proxima('aparecem quatro direita esquerda cima e baixo', -.4)
        c.foco('item', f'item-setas-1-{n}-{nome}', em, ate)
    mudou = 'Olha: a seta do bloco mudou!'
    c.foco('seta', 'campo-seta-setas-1', t.i(mudou, .1), t.proxima(mudou))
    aperta = 'Para ver se deu certo, eu aperto Rodar, o botão verde com a bandeira, em cima do jogo.'
    roda = t.f(aperta, -.15)
    c.roda(roda, t.i('eu aperto rodar', .05))
    subiu = 'O robô subiu uma casa!'
    c.robo((0, 2), ('anda', round(roda + .65, 3), .8, (0, 1)))
    c.anel(*c.alvo(0, 1), .62, t.f(subiu, -.5, 1), t.proxima(subiu, vez=1))
    c.faixa((round(toca_bloco + 1, 3), 1), (round(encaixa + 1, 3), 2), (t.f(cima, .2), 3), (round(roda + .05, 3), 0))
    ordem, aqui = t.i('cada bloco é uma ordem', -.08), t.i('a primeira gaveta', -.08)
    c.corta((abre, *TODA), (ordem, 'H'), (aqui, *BLOCOS), (t.i(embaixo, -.08), *DE_PERTO), (falta, *PALCO), (t.i('para andar a gaveta', -.03), *BLOCOS),
            (t.i('a seta diz', -.08), *DE_PERTO), (t.i(casas, -.08), *PALCO), (t.i(quem, -.08), 'H'), (t.p(quem, .01), *PALCO),
            (t.i('para mudar a seta', -.08), *SETAS_1), (t.i(aperta, -.08), *PALCO))
    k.gesto('helena', round(ordem + .3, 3), 'apresentar', 1.6)
    k.gesto('helena', t.i(quem, .25), 'e-agora', 1.6)
    k.gesto('helena', t.f(quem, .1), 'cara-curiosa', 2.6)

    c = k.cena(vira, None).montar('passo-1')
    f = ['Abra a gaveta amarela, a da bandeira.', 'Toque no Começar, o da bandeirinha verde.', 'Abra a gaveta azul, a da seta.', 'Toque no Andar, o das duas pegadas.',
         'Agora, toque na seta do bloco.', 'Escolha a seta para cima.', 'Aperte Rodar, o botão verde.', 'O robô subiu uma casa?']
    p = [pede(t, fala, foco) for fala, foco in zip(f, ('gaveta amarela', 'toque no começar', 'abra a gaveta azul', 'toque no andar', 'seta do bloco escolha', 'escolha a seta para cima'))]
    primeira_ordem(c, t, *p)
    roda = t.f(f[6], .1)
    c.roda(roda, t.i('rodar o botão verde o robô', -.05))
    c.robo((0, 2), ('anda', round(roda + .55, 3), .8, (0, 1)))
    c.anel(*c.alvo(0, 1), .62, t.i(f[7], .1, 2), t.proxima(f[7], .3, 2))
    c.faixa((round(p[1][1] + 1, 3), 1), (round(p[3][1] + 1, 3), 2), (round(p[5][1] + .1, 3), 3), (round(roda + .05, 3), 0))
    c.corta((vira, 'H'), (t.i(f[0], -.08), *BLOCOS), (t.i(f[4], -.08), *SETAS_1), (t.i(f[6], .52), *PALCO), c.verifica(t))
    k.gesto('helena', round(vira + .3, 3), 'apresentar', 1.3)
    k.r['situacoes'] = [dict(acao='escolher a seta que manda o robô para cima', ilustracao=next(p['id'] for p in k.r['pecas'] if p['arte'].endswith(B_CIMA)))]
    k.fechar(ID + '2')


# ── Parte 3 ─────────────────────────────────────────────────────────────────────────────────
def outra_ordem(c, abre, toca, numero, quatro):
    """Outro Andar embaixo do primeiro, e o número dele vira quatro."""
    c.abre('mover', abre[1], abre[0], toca[1])
    c.pega(B_DOIS, DOIS, toca[1], toca[0], 'ordem', ate=quatro[1] + .1)
    c.abre_menu('menu-casas-2', 'campo-casas-casas-2', 'numero', numero[1], numero[0], quatro[1])
    c.escolhe('item-casas-2-3', 'casas', quatro[1], quatro[0])
    c.bloco(B_QUATRO, DOIS, quatro[1] + .1)


def parte3():
    t = relogio(3)
    k = ClipeRobo()
    ja, vira = 'O nosso robô já sobe uma casa.', t.i(VEZ, -.08)
    k.oi(t.i(ja, -.08))
    c = k.cena(t.i(ja, -.08), vira).montar('passo-2')
    c.bloco(B_COMECAR, COMECAR)
    c.bloco(B_CIMA, UM)
    primeiro = t.i(ja, 1.1)
    c.roda(primeiro, t.i(ja, .1))
    vai = 'Agora ele vai passar por cima do cachorro e parar bem em cima do foguete.'
    c.anel(*c.alvo(2, 2), .62, t.i('passar por cima', .1), t.i('e parar bem'))
    c.marca(4, 1, t.i('e parar bem', .1), t.proxima(vai))
    falta, abre, toca = t.i('falta mais uma ordem', -.08), 'Eu abro a gaveta azul, a da seta.', t.f('toco no andar o das duas pegadas', .1)
    numero, quatro = t.f('eu toco no número do bloco', .1), 'Eu escolho o quatro.'
    outra_ordem(c, (t.i('a gaveta azul', -.05, 1), t.f(abre, .1)), (t.i('toco no andar', .1), toca), (t.i('eu toco no número', .1), numero), (t.i(quatro, .1), t.f(quatro, .1)))
    # A ordem dos blocos: de cima para baixo.
    em_cima, sobe, direita, no_um = 'O robô começa pelo bloco que está em cima.', 'Primeiro, ele sobe.', 'Depois, ele vai para a direita.', 'O número deste bloco está no um.'
    c.foco('ordem-comecar', COMECAR, t.i(em_cima, .3), t.i('que está em cima'))
    c.foco('ordem', UM, t.i('que está em cima'), t.proxima(em_cima))
    c.foco('seta', 'campo-seta-setas-1', t.i(sobe, .1), t.proxima(sobe))
    c.foco('seta', 'campo-seta-casas-2', t.i(direita, .1), t.proxima(direita))
    c.foco('numero', 'campo-casas-casas-2', t.i(no_um, .1), t.proxima(no_um))
    # Três segundos para pensar. Só então o robô mostra onde para.
    pergunta = 'Se eu deixar no um, onde o robô vai parar?'
    testa = t.f(pergunta, 3.75)
    c.roda(testa, testa - .72)
    uma_so, longe = 'Ele andou uma casa só.', 'O foguete ainda está longe!'
    c.anel(*c.alvo(1, 1), .62, t.i(uma_so, .1), t.f(uma_so, .2))
    c.anel(*c.alvo(4, 2), .62, t.i(longe, .1), t.proxima(longe))
    menu = t.i('eu toco no número', -.08)
    c.contagem([t.f('conte comigo uma', -.35), t.i('duas', .05, 2), t.i('três', .05, 1), t.i('quatro são', .05)], menu)
    c.marca(4, 1, t.i('são quatro casas'), menu)
    # A varredura termina antes de selecionar o quatro. O cinco nunca acende junto com ele.
    dito = t.i('os números de um a cinco')
    gap = (t.i(quatro) - dito) / 5
    for i in range(5):
        c.foco('casas', f'item-casas-2-{i}', round(dito + i * gap, 3), round(dito + (i + 1) * gap, 3))
    c.foco('numero-largo', 'campo-casas-casas-quatro-2', t.f(quatro, .35), t.proxima(quatro))
    outra, conta = 'Vou apertar Rodar outra vez.', 'Um, dois, três, quatro!'
    roda = t.f('vou apertar rodar', .1)
    c.roda(roda, t.i('apertar rodar', -.05))
    numeros = [t.i(conta), t.i('dois três quatro'), t.i('três quatro ele'), t.i('quatro ele parou')]
    c.robo((0, 1), ('volta', primeiro + .1), ('anda', round(primeiro + .5, 3), .8, (0, 1)), ('volta', testa + .1), ('anda', round(testa + .4, 3), .72, (0, 1), (1, 1)),
           ('volta', roda + .1), ('anda', round(roda + .6, 3), .7, (0, 1)), ('anda', numeros[0], numeros, (1, 1), (2, 1), (3, 1), (4, 1)), rastro=[(0, 2)])
    parou, bolinhas = 'Ele parou bem em cima do foguete!', t.i('olha as bolinhas')
    c.anel(*c.alvo(4, 1), .62, t.i(parou, .1), t.proxima(parou))
    ck, ultima = M['cena'][2], t.proxima('elas mostram por onde ele passou', -.1)
    gap = (ultima - bolinhas - .2) / 5
    for i, casa in enumerate(CHEGOU[:-1]):
        x, y = c.alvo(*casa)
        c.foco('pegada', (x - 14, y + 40 * ck - 14), round(bolinhas + .2 + i * gap, 3), round(bolinhas + .2 + (i + 1) * gap, 3))
        k.som(round(bolinhas + .22 + i * gap, 3), 'clique', .25)
    c.faixa((round(toca + 1, 3), 1), (round(testa + .05, 3), 0), (t.f(quatro, .2), 1), (round(roda + .05, 3), 0))
    pensa = t.i(pergunta, -.08)
    c.corta((t.i(ja, -.08), *PALCO), (falta, *BLOCOS), (t.i(em_cima, -.08), *DE_PERTO), (pensa, 'H'), (round(testa - .95, 3), *PALCO), (menu, *CASAS_2), (t.i(outra, -.08), *PALCO))
    k.gesto('helena', round(pensa + .25, 3), 'e-agora', 1.4)
    k.gesto('helena', t.f(pergunta, .1), 'cara-curiosa', 2.5)

    # A vez da criança mostra cada toque até o fim, com a mesma contagem.
    c = k.cena(vira, None).montar('passo-2')
    c.bloco(B_COMECAR, COMECAR)
    c.bloco(B_CIMA, UM)
    f = ['Abra a gaveta azul, a da seta.', 'Toque no Andar, o das pegadas.', 'Conte as casas até ficar em cima do foguete.', 'Toque no número do segundo bloco.',
         'Escolha o quatro.', 'Aperte Rodar, o botão verde.', 'Ele parou em cima do foguete?']
    p = [pede(t, f[i], foco) for i, foco in ((0, 'abra a gaveta'), (1, 'toque no andar'), (3, 'toque no número'), (4, 'escolha o quatro'))]
    outra_ordem(c, *p)
    menu = t.i(f[3], -.08)
    c.contagem([t.f(f[2], -.7 + i * .95) for i in range(4)], menu)
    roda = t.f(f[5], .1)
    c.roda(roda, t.i('aperte rodar', -.05))
    c.robo((0, 1), ('volta', roda + .1), ('anda', round(roda + .35, 3), .5, *CAMINHO[:-1]), rastro=[(0, 2)])
    c.anel(*c.alvo(4, 1), .62, t.i(f[6], .1), t.proxima(f[6], .3))
    c.faixa((round(p[1][1] + 1, 3), 1), (round(p[3][1] + .1, 3), 2), (round(roda + .05, 3), 0))
    c.corta((vira, 'H'), (t.i(f[0], -.08), *BLOCOS), (t.i(f[2], -.08), *PALCO), (menu, *CASAS_2), (t.i(f[5], .5), *PALCO), c.verifica(t))
    k.gesto('helena', round(vira + .3, 3), 'apresentar', 1.2)
    k.r['situacoes'] = [dict(acao='contar as casas em voz alta e escolher o mesmo número no bloco', ilustracao=next(p['id'] for p in k.r['pecas'] if p['arte'].endswith(B_QUATRO)))]
    k.fechar(ID + '3')


# ── Parte 4 ─────────────────────────────────────────────────────────────────────────────────
def tres_blocos(c):
    c.bloco(B_COMECAR, COMECAR)
    c.bloco(B_CIMA, UM)
    c.bloco(B_QUATRO, DOIS)


def chegada(c, azul, andar, seta, baixo, rosa, som):
    """O terceiro Andar vira para baixo, e o Som encaixa no fim."""
    c.abre('mover', azul[1], azul[0], andar[1])
    c.pega(B_TRES, TRES, andar[1], andar[0], 'ordem', ate=baixo[1] + .1)
    c.abre_menu('menu-setas-3', 'campo-seta-setas-3', 'seta', seta[1], seta[0], baixo[1])
    c.escolhe('item-setas-3-3-baixo', 'item', baixo[1], baixo[0])
    c.bloco(B_BAIXO, TRES, baixo[1] + .1)
    c.abre('som', rosa[1], rosa[0], som[1])
    c.pega(B_SOM, SOM, som[1], som[0], 'ordem-som')


def parte4():
    t = relogio(4)
    k = ClipeRobo()
    # O alinhador dividiu "agora?" em 7,73 s. A respiração fica entre 8,04 e 8,39 s.
    # As mesmas marcas em robo-explorador-tempos.json mantêm a câmera e o gesto em sincronia.
    k.r['tratamentoVoz'] = dict(
        sha256='b252d677dc8558deba558842de42b1fb581f7ce67a23b8e8af9c767aab6ba51b',
        tempos=[[7.53, 7.53], [7.73, 8.2], [8.03, 8.43], [8.44, 8.59], [9.34, 9.34]])
    ja, vira = 'O nosso robô já para bem em cima do foguete.', t.i(VEZ, -.08)
    k.oi(t.i(ja, -.08))
    c = k.cena(t.i(ja, -.08), vira).montar('passo-3')
    tres_blocos(c)
    c.anel(*c.alvo(4, 1), .62, t.i('já para bem', .1), t.proxima(ja))
    olhe, lado = 'Olhe onde o foguete está.', 'Para que lado o robô precisa andar agora?'
    c.anel(*c.alvo(4, 2), .62, t.i(olhe, .3), t.f(olhe, .2))
    baixo, falta = t.i('para baixo falta', .01), 'Falta descer uma casa.'
    c.marca(4, 2, round(baixo + .15, 3), t.f(falta, .3))
    andar, escolhe, som = t.f('toco no andar o das duas pegadas', .1), 'Então eu toco na seta e escolho a que aponta para baixo.', t.f('eu toco no bloco', .1)
    este_som = 'Este bloco, com o alto-falante, é o Som.'
    chegada(c, (t.i('a gaveta azul', -.05, 1), t.f('eu abro a gaveta azul a da seta', .1)), (t.i('toco no andar', .1), andar), (t.i('então eu toco', .1), t.f('então eu toco na seta', .1)),
            (t.i('a que aponta para baixo', -.1), t.f(escolhe, .25)), (t.i('gaveta rosa', -.05, 1), t.f('os sons moram na gaveta rosa a da música', .1)), (t.i('eu toco no bloco', .1), som))
    direita = 'Ele sempre vem com a seta para a direita, e o robô ia passar do foguete.'
    ia = t.i('e o robô ia passar', -.05)
    c.foco('seta', 'campo-seta-setas-3', t.i('com a seta para a direita', -.05), ia)
    c.marca(5, 1, round(ia + .3, 3), t.proxima(direita))
    no_um = 'É uma casa só, então o número continua no um.'
    c.foco('numero', 'campo-casas-setas-baixo-3', t.i('é uma casa só', .1), t.proxima(no_um))
    # O som é o da figura das palmas: ele toca quando a fala diz o nome dela.
    palmas = 'São duas mãos batendo palma.'
    c.foco('ordem-som', PEGA, t.i(este_som, .1), t.i('ele toca o som'))
    c.foco('quem', PALMAS, t.i('ele toca o som', .15), t.proxima(palmas))
    k.som(t.f(palmas, .2), 'palma-do-jogo', .6)
    ultimo = 'Ele é o último, porque a gente só comemora depois de chegar.'
    c.foco('ordem-som', SOM, t.i(ultimo, .1), t.f(ultimo, .2))
    # Cada palavra tem o seu passo, e o bloco dela acende na mesa: subiu, passou, desceu e tocou.
    roda = t.f('vou apertar rodar', .1)
    c.roda(roda, t.i('apertar rodar', -.05), desce=520)
    um, dois, tres, quatro = t.i('o robô sobe'), t.i('vai para a direita desce'), t.i('desce e as'), t.i('e as palmas tocam agora')
    c.robo((4, 1), ('volta', roda + .1), ('anda', round(um + .15, 3), .9, (0, 1)), ('anda', round(dois + .1, 3), .6, *CAMINHO[1:-1]), ('anda', round(tres + .05, 3), .8, (4, 2)), rastro=CHEGOU[:-1])
    for arte, onde, de, ate in (('ordem', UM, um, dois), ('ordem-larga', DOIS, dois, tres), ('ordem', TRES, tres, quatro), ('ordem-som', SOM, quatro, t.proxima('e as palmas tocam', -.3))):
        c.foco(arte, onde, round(de + .05, 3), round(ate, 3))
    k.som(t.i('palmas tocam agora', .1), 'palma-do-jogo', .8)
    c.faixa((round(andar + 1, 3), 1), (t.f(escolhe, .35), 2), (round(som + 1, 3), 3), (round(roda + .05, 3), 0))
    c.corta((t.i(ja, -.08), *PALCO), (t.i(lado, -.08), 'H'), (baixo, *PALCO), (t.i('eu abro a gaveta', -.08), *FILA), (ia, *PALCO), (t.i(escolhe, -.08), *SETAS_3), (t.i(no_um, -.08), *FILA), (t.i('e quando ele chegar', -.08), 'H'),
            (t.i('os sons moram', -.08), *FILA), (t.i(este_som, -.08), *NA_GAVETA), (t.i('eu toco no bloco', -.08), *FILA), (t.i('vou apertar', -.08), *MESA_E_JOGO))
    k.gesto('helena', t.i(lado, .15), 'e-agora', 1.4)
    k.gesto('helena', t.f(lado, .1), 'cara-curiosa', 2.5)
    k.gesto('helena', t.i('comemorar com palmas', -.2), 'comemorar', 1.4)

    c = k.cena(vira, None).montar('passo-3')
    tres_blocos(c)
    f = ['Abra a gaveta azul, a da seta.', 'Toque no Andar, o das pegadas.', 'Toque na seta do último bloco.', 'Escolha a seta para baixo.', 'Abra a gaveta rosa, a da música.',
         'Toque no Som, o do alto-falante.', 'Aperte Rodar, o botão verde.', 'O robô chegou, e as palmas tocaram?']
    p = [pede(t, fala, foco) for fala, foco in zip(f, ('abra a gaveta azul', 'toque no andar', 'toque na seta', 'escolha a seta', 'abra a gaveta rosa', 'toque no som'))]
    chegada(c, *p)
    roda = t.f(f[6], .1)
    c.roda(roda, t.i('aperte rodar', -.05))
    anda = round(roda + .4, 3)
    c.robo((4, 1), ('volta', roda + .1), ('anda', anda, .46, *CAMINHO), rastro=CHEGOU[:-1])
    k.som(round(anda + .46 * 6 + .05, 3), 'palma-do-jogo', .8)
    c.anel(*c.alvo(4, 2), .62, t.i(f[7], .1), t.proxima(f[7], .3))
    c.faixa((round(p[1][1] + 1, 3), 1), (round(p[3][1] + .1, 3), 2), (round(p[5][1] + 1, 3), 3), (round(roda + .05, 3), 0))
    c.corta((vira, 'H'), (t.i(f[0], -.08), *FILA), (t.i(f[2], -.08), *SETAS_3), (t.i(f[4], .47), *FILA), (t.i(f[6], .32), *PALCO), c.verifica(t))
    k.gesto('helena', round(vira + .3, 3), 'apresentar', 1.2)
    k.r['situacoes'] = [dict(acao='escolher a seta que faz o robô descer até o foguete', ilustracao=next(p['id'] for p in k.r['pecas'] if p['arte'].endswith(B_BAIXO)))]
    k.fechar(ID + '4')


# ── Parte 5 ─────────────────────────────────────────────────────────────────────────────────
def programa(c, tres):
    """O programa inteiro. `tres`: quando o quatro vira três."""
    c.bloco(B_COMECAR, COMECAR)
    c.bloco(B_CIMA, UM)
    c.bloco(B_QUATRO, DOIS, ate=tres)
    c.bloco(B_PERTO, DOIS, tres)
    c.bloco(B_BAIXO, TRES)
    c.bloco(B_SOM, SOM)


def leva(c, pega, sai, solta, de=(4, 2), para=(3, 2)):
    """O foguete vai com o dedo de uma casa para outra, devagar."""
    c.anel(*c.alvo(*de), .62, round(pega - .9, 3), round(pega, 3))
    dur = round(solta - sai, 3)
    c.peca('ator-foguete-vai', 'ator-foguete', *c.casa(*de), round(M['cena'][2] * c.e, 5), seca=True, mover=[mov(sai, c.casa(*para), dur)])
    c.k.som(solta, 'madeira', .4)
    (x0, y0), (x1, y1) = c.alvo(*de), c.alvo(*para)
    px, py = c.p(x0, y0)
    c.dedo([(pega, x0 + 6, y0 + 12, True, .75), (round(sai + dur + .05, 3), x1 + 6, y1 + 12, False, dur)], round(solta + .5, 3), id=f'mao-{len(c.ids)}', entra=round(pega - .82, 3), fora=(px + 70, py + 330))


def outras_casas(c, comeca, gap, ate):
    """A escolha é da criança: todas as casas livres acendem, uma fileira de cada vez."""
    for i, lin in enumerate((2, 1, 0, 3)):
        c.acende(lin, round(comeca + i * gap, 3), round(ate, 3))


def parte5():
    t = relogio(5)
    festa, vira = t.i('este caminho quem planejou', -.08), t.i(VEZ, -.08)
    k = ClipeRobo(dict(id=DEDE, x=560, y=150, escala=1.12, de=round(festa - 2, 3)), dict(id=DEBINHA, x=1370, y=216, escala=1.08, de=round(festa - 2, 3)))
    # A oclusão do T em "solto" parece silêncio. A sílaba termina antes da respiração de 19,91 a 20,19.
    k.r['tratamentoVoz'] = dict(
        sha256='07f68c511a41e3c92ed3126c76a10fc7b9b33b316fe1f40f34a840a7b3f710fb',
        tempos=[[19.31,19.31],[19.71,19.91],[19.79,20.19],[19.83,20.37],
                [19.88,20.49],[20.27,20.58],[20.89,20.89],
                # A soltura do D de "verde" foi atribuída a "se". A respiração vem depois.
                [62.46,62.46],[62.78,62.82],[62.79,62.90],[62.82,63.16],
                [62.87,63.38],[62.99,63.47],[63.36,63.49],[63.66,63.66]])
    ja = 'O seu robô já chega ao foguete!'
    k.oi(t.i(ja, -.08))
    # Primeiro a Helena faz: o foguete vai para uma casa, o robô passa dele, ela conta e troca o número.
    para = t.f('eu toco em começo o botão com a setinha que volta', -.15)
    pergunta, testar = 'Será que o robô ainda chega?', 'Vou apertar Rodar para testar.'
    testa, volta, roda = t.f(pergunta, 3.8), t.i('e conserta', .1), t.f('vou apertar rodar', .1)
    c = k.cena(t.i(ja, -.08), vira).montar('do-seu-jeito', None, parado=[(para, testa), (volta, roda)])
    troca = t.f('e escolho o três', .15)
    programa(c, troca + .1)
    chega = t.i(ja, .35)
    k.som(round(chega + .5 * 6, 3), 'palma-do-jogo', .5)
    c.anel(*c.alvo(4, 2), .62, round(chega + 3.1, 3), t.proxima(ja))
    c.roda(para, t.i('eu toco em começo', .05), 'comeco')
    leva_ate = 'Agora eu ponho o dedo no foguete, levo até outra casa e solto.'
    solta = t.f(leva_ate, .1)
    leva(c, t.f('ponho o dedo no foguete', .05), t.i('levo até outra casa', .15), solta)
    c.marca(3, 2, t.i('eu vou deixar', .1), t.proxima('eu vou deixar nesta casa', .1))
    livre = 'Mas, no seu jogo, você pode escolher a casa que quiser!'
    outras_casas(c, t.i('você pode escolher', -.05), .75, t.proxima(livre))
    # Três segundos para pensar. Só então o robô faz o caminho antigo.
    c.roda(testa, testa - .72)
    passou = 'Ele passou do foguete!'
    c.anel(*c.alvo(4, 2), .62, t.i(passou, .1), t.f(passou, .5))
    c.anel(*c.alvo(3, 2), .62, t.f(passou, .5), t.proxima(passou))
    c.roda(volta, t.i('a gente conta de novo', .1), 'comeco')
    menu = t.i('eu toco no número', -.08)
    c.contagem([t.f('conte comigo uma', -.35), t.i('duas', .05), t.i('três agora', .02)], menu)
    c.marca(3, 1, t.i('agora são três casas'), menu)
    c.abre_menu('menu-casas-quatro-2', 'campo-casas-casas-quatro-2', 'numero-largo', t.f('eu toco no número', .15), t.i('eu toco no número', .05), troca)
    c.escolhe('item-casas-quatro-2-2', 'casas', troca, t.i('e escolho o três', .1))
    c.foco('ordem-tres', DOIS, round(troca + .45, 3), t.proxima('eu toco no número do segundo andar e escolho o três'))
    c.roda(roda, t.i('apertar rodar', -.05))
    anda, certo = round(roda + .5, 3), [(0, 1), (1, 1), (2, 1), (3, 1), (3, 2)]
    k.som(round(anda + .5 * 5 + .05, 3), 'palma-do-jogo', .7)
    c.robo((0, 2), ('anda', chega, .5, *CAMINHO), ('volta', para + .1), ('anda', round(testa + .45, 3), .58, *CAMINHO), ('volta', volta + .1), ('volta', roda + .1), ('anda', anda, .5, *certo))
    c.anel(*c.alvo(3, 2), .62, t.i('agora ele chegou', .1), t.proxima('agora ele chegou'))
    c.faixa((solta, 1), (round(testa + .05, 3), 0), (round(troca + .1, 3), 1), (round(roda + .05, 3), 0))
    escolhe, primeiro, iguais = t.i('agora é você quem', -.08), t.i('para mudar alguém', -.08), t.i('os blocos continuam', -.08)
    c.corta((t.i(ja, -.08), *PALCO), (escolhe, 'H'), (primeiro, *PALCO), (iguais, *FILA), (t.i(pergunta, -.08), 'H'), (round(testa - .95, 3), *PALCO), (t.i('errar faz parte', -.08), 'H'), (t.i('a gente conta de novo', -.08), *PALCO),
            (menu, *CASAS_4), (t.i(testar, -.08), *PALCO))
    k.gesto('helena', round(escolhe + .25, 3), 'apresentar', 1.6)
    k.gesto('helena', t.i('olhe primeiro', .1), 'apontar-d', 1.3, 'palco-' + str(c.n))
    k.gesto('helena', t.i(pergunta, .15), 'e-agora', 1.4)
    k.gesto('helena', t.f(pergunta, .1), 'cara-curiosa', 2.5)
    k.gesto('helena', t.i('errar faz parte', .05), 'bracos-abertos', 1.1)

    # Agora é a criança: a mesma casa da explicação, e o mesmo conserto. As outras casas acendem para ela escolher.
    para = t.f('toque em começo o botão com a setinha que volta', -.12)
    f = ['Leve o foguete com o dedo para a casa que você quiser.', 'Pode ser a mesma casa que eu escolhi ou outra.', 'Aperte Rodar, o botão verde.', 'Se ele não chegar, conte as casas até o foguete.',
         'Depois, mude o número do segundo Andar.', 'Se o foguete ficou lá em cima, a seta do último Andar também precisa mudar.', 'Rode de novo!', 'O pulo mora na gaveta azul, a da seta.',
         'Toque no Pular, o bloco da seta para cima com um risquinho embaixo.', 'Quando gostar do resultado, toque em Enviar meu projeto, lá em cima.', 'Se quiser, conte como foi montar o seu jogo.', 'Depois, toque em Enviar.']
    roda, troca, denovo = t.f(f[2], .1), t.f(f[4], 1.1), t.f(f[6], .25)
    c = k.cena(vira, festa).montar('do-seu-jeito', None, parado=[(para, roda)])
    programa(c, troca + .1)
    c.roda(para, t.i('toque em começo', .05), 'comeco')
    solta = t.f(f[0], 1.75)
    livres = t.i('para a casa que você', -.2)
    x, y = M['cena'][:2]
    k_ = M['cena'][2]
    outras_casas(c, livres, .3, t.proxima(f[1], -.3))
    c.peca('casa-livre', 'robo-casa-contada', *c.p(x + CASA[0] * 3 * k_, y + CASA[1] * 2 * k_), c.e, livres, solta, seca=True)
    leva(c, t.f(f[0], .1), t.f(f[0], .5), solta)
    c.marca(3, 2, round(solta + .1, 3), t.proxima(f[1]))
    c.roda(roda, t.i('aperte rodar', -.05))
    menu = t.i(f[4], -.08)
    c.contagem([t.f(f[3], -.5 + i * .95) for i in range(3)], menu)
    c.abre_menu('menu-casas-quatro-2', 'campo-casas-casas-quatro-2', 'numero-largo', t.f('mude o número', .1), t.i('mude o número', -.05), troca)
    c.escolhe('item-casas-quatro-2-2', 'casas', troca, t.f(f[4], .1))
    c.foco('seta', 'campo-seta-setas-baixo-3', t.i('a seta do último', -.05), t.proxima(f[5]))
    c.roda(denovo, t.i(f[6], .02))
    # O desafio extra vai até o fim: o Pular encaixa embaixo do Som, e o robô chega, ouve as palmas e pula.
    pulo, extra = t.f(f[8], .1), t.f(f[8], 2.75)
    c.abre('mover', t.f(f[7], .1), t.i('na gaveta azul', -.05), pulo)
    c.pega(B_PULAR, PULAR, pulo, t.i(f[8], .1), 'pular', PEGA_PULAR)
    c.roda(extra, extra - .72)
    um, dois, tres = round(roda + .35, 3), round(denovo + .35, 3), round(extra + .35, 3)
    c.robo((4, 2), ('volta', para + .1), ('anda', um, .42, *CAMINHO), ('volta', denovo + .1), ('anda', dois, .46, *certo), ('volta', extra + .1), ('anda', tres, .46, *certo), rastro=CHEGOU)
    robo = next(p for p in k.r['pecas'] if p['id'] == f'ator-robo-{c.n}')
    chegou = round(tres + .46 * 5, 3)
    for em, lin in ((chegou + .75, 1.45), (chegou + 1.1, 2)):
        robo['mover'].append(mov(em, c.casa(3, lin), .32))
    k.som(round(dois + .46 * 5 + .05, 3), 'palma-do-jogo', .7)
    k.som(round(chegou + .05, 3), 'palma-do-jogo', .7)
    k.som(round(chegou + 1.4, 3), 'passo', .5)
    c.faixa((solta, 1), (round(roda + .05, 3), 0), (round(troca + .1, 3), 1), (round(denovo + .05, 3), 0), (round(pulo + 1, 3), 1), (round(extra + .05, 3), 0))
    envia, confirma = t.f(f[9], .1), t.f(f[11], .1)
    c.foco('enviar', 'botao-enviar', t.i('toque em enviar meu', .05), round(envia + .1, 3))
    c.toca(envia, *c.centro('botao-enviar', .6, .6))
    c.peca('escuro', 'robo-escurecer', *c.p(0, 0), c.e, round(envia + .15, 3), seca=True)
    c.parte('envio', 'envio', de=round(envia + .15, 3))
    c.foco('pergunta', 'pergunta-do-envio', t.i('conte como foi', -.1), t.proxima(f[10]), id='janela-pergunta')
    c.foco('confirmar', 'botao-confirmar', t.i(f[11], .1), round(confirma + .1, 3), id='janela-foco')
    c.toca(confirma, *c.centro('botao-confirmar', .6, .6))
    quer, janela = t.i('se quiser um desafio', -.08), round(envia + .75, 3)
    c.corta((vira, 'H'), (t.i('toque em começo', -.08), *PALCO), (menu, *CASAS_4), (t.i(f[5], -.08), *FILA), (t.i(f[6], -.08), *PALCO), (quer, 'H'), (t.i(f[7], -.08), *EMBAIXO), (round(extra - .95, 3), *PALCO),
            (t.i('toque em enviar meu', -.1), *ALTO, .8), (janela, *JANELA))
    k.gesto('helena', round(vira + .3, 3), 'apresentar', 1.2)
    k.gesto('helena', t.i('faça o robô comemorar', -.1), 'comemorar', 1.6)

    # A janela fecha e a turma comemora de frente.
    c = k.cena(festa, None, elenco=('helena', DEDE, DEBINHA))
    c.plano('conjunto', 'helena', atores=[('helena', 960, 78, 1.16)])
    for quem, em in (('helena', .25), (DEDE, .47), (DEBINHA, .65)):
        k.gesto(quem, round(festa + em, 3), 'comemorar', 1.5)
        k.gesto(quem, round(festa + em, 3), 'cara-feliz', 1.9)
    k.som(round(festa + .4, 3), 'motivo-tres-notas', .35)
    k.r['situacoes'] = [dict(acao='escolher uma casa, contar e testar de novo', ilustracao=next(p['id'] for p in k.r['pecas'] if p['arte'].endswith(B_PERTO)))]
    k.fechar(ID + '5')


def gerar():
    import sys
    for n in (sys.argv[1] if len(sys.argv) > 1 else '12345'):
        globals()[f'parte{n}']()


if __name__ == '__main__':
    gerar()
