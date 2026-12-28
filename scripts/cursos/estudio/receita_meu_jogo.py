"""Meu jogo de explorador. Aula 1 (partes 1 a 3), aula 2 (4 a 6)."""

import json
import sys

import receita_cade_passaro as P
import receita_robo_explorador as R
from arte_cena_viva import CASA
from arte_explorador import MEDIDAS
from receita_cena_viva import quadro
from receita_trilha import RAIZ
from relogio_da_fala import Relogio

CURSO, ID = "meu-jogo-de-explorador-", "criacao-de-jogos-explorador-a08-p0"
M = json.loads(MEDIDAS.read_text(encoding="utf8"))[CURSO[:-1]]
R.M, R.CURSO = P.M, P.CURSO = M, CURSO
DEDE, DEBINHA = P.DEDE, P.DEBINHA
TEMPOS = json.loads(
    (RAIZ / "scripts/cursos/estudio/meu-jogo-tempos.json").read_text(encoding="utf8")
)


FALA = "Quero ver o seu personagem!"
VEZ = "agora é a sua vez"
MARCA = None
FRASE = "O nosso jogo também vai ter tudo isso: um personagem, uma regra e um final."
FALA_F = "O JOGO está completo! Tem personagem, regra e final!"
FALA_B = "Falta a festa do final!"
MARCAS_B = [
    [0, 0],
    [0.14, 0.12],
    [0.25, 0.43],
    [0.39, 0.56],
    [0.68, 0.68],
    [1.03, 1.01],
    [1.16, 1.19],
    [1.34, 2.01],
    [2.2, 2.2],
]
AJUSTE = {}
AJUSTE[5] = dict(
    sha256="c92c5243450a3613d26d1fecf25bfbd8ae1afba97802aa544cc364cbc7ff5dba",
    tempos=[
        [0, 0],
        [2.48, 2.49],
        [2.86, 2.77],
        [3.64, 3.69],
        [4.28, 3.72],
        [4.39, 3.85],
        [4.97, 3.89],
        [5.22, 4.42],
        [5.43, 4.64],
        [5.48, 5.3],
        [5.51, 5.5],
        [6, 6],
        [57, 57],
        [58.22, 58.24],
        [58.58, 58.69],
        [58.74, 58.78],
        [58.99, 59.34],
        [59.88, 59.55],
        [60, 59.92],
        [60.57, 60.58],
        [61, 61],
        [93.98, 93.96],
        [94.33, 94.025],
        [94.45, 94.43],
        [96, 96],
        [96.05, 96.11],
        [96.56, 96.39],
        [97, 97],
        [98.05, 98.16],
        [98.66, 98.48],
        [99, 99],
    ],
    intervalosDeAcao=[[58.73, 1.35], [59.45, 1.07], [93.995, 1.48]],
)
AJUSTE[6] = dict(
    sha256="b8f6f9a2e9accf9c58ae4001b3382b000a5702b96a69c2fe15dedcc0808fd264",
    tempos=[
        [0, 0],
        [4.3, 4.5],
        [4.35, 4.67],
        [4.86, 4.88],
        [5.16, 5.16],
        [24, 24],
        [24.83, 24.89],
        [25.35, 25.11],
        [26, 26],
        [53, 53],
        [53.47, 53.29],
        [54.42, 54.39],
        [55, 55],
        [56.61, 56.69],
        [56.98, 56.94],
        [57.49, 57.62],
        [57.93, 57.96],
        [58, 58],
        [66, 66],
        [66.93, 67.08],
        [67.3, 67.33],
        [68, 68],
    ],
)
POS = {"meu-heroi": (0, 2), "estrela": (1, 2)}


def relogio(n, fala=None, quem="zappy"):
    return Relogio(
        "meu-jogo-tempos.json",
        n,
        R.CENAS[ID + str(n)],
        fala,
        AJUSTE.get(n),
        quem,
        MARCA if n == 1 else MARCAS_B if n == 5 else None,
        [(FRASE, "jogo", None)] if n == 1 else (),
    )


class Mesa(P.Mesa):
    def montar(self, parte):
        self.lisa()
        self.peca("moldura", "robo-moldura", *self.p(-20, -20), self.e)
        self.parte("base", "base-" + parte)
        self.parte("selo", "selo-rodando")
        self.parte("palco", "palco")
        return self

    def foco(self, arte, nome, de, ate=None):
        if arte == "gaveta":
            return R.Mesa.foco(self, arte, nome, round(de, 3), round(ate, 3))
        if arte.startswith("pega-"):
            return self.marca_bloco(arte, de, ate)
        return super().foco(arte, nome, de, ate)

    def marca_bloco(self, nome, de, ate, alvo=None):
        x, y = xy(alvo or nome)
        self.peca(
            "contorno-foco" + str(len(self.ids)),
            "pingo-bloco-" + nome,
            *self.p(x - 16, y - 16),
            self.e,
            round(de, 3),
            round(ate, 3),
            seca=True,
        )

    def escolhe(self, quem, em, desde):
        chave = "personagem-" + quem
        self.foco("personagem", chave, desde, em)
        self.toca(em, *self.centro(chave, 0.55, 0.6))
        self.parte("arrumacao-" + quem, "arrumacao-" + quem, de=em)
        self.marca(POS[quem], em + 0.1, em + 1.5)


class Clipe(P.ClipePassaro):
    def cena(self, de, ate, antes=None, elenco=("helena",)):
        c = Mesa(self, len(self.cenas) + 1, de, ate, True, antes, elenco)
        self.cenas.append(c)
        return c

    def fechar(self, nome):
        if int(nome[-1]) in AJUSTE:
            self.r["tratamentoVoz"] = AJUSTE[int(nome[-1])]
        R.ClipeRobo.fechar(self, nome)
        if nome.endswith(("4", "5", "6")):
            self.emendar(
                (
                    "mao",
                    "toque",
                    "contorno",
                    "gaveta",
                    "halo",
                    "bloco",
                    "ator",
                    "menu",
                    "arrumacao",
                    "sai-",
                )
            )
            if nome.endswith(("5", "6")):
                comum = ("menu", "gaveta", "arrumacao", "contorno", "bloco", "sai")
                # Ao juntar as peças, termine a janela na troca de plano.
                # Sem isso, a margem de saída de 0,3 s invade a próxima mesa.
                for p in self.r["pecas"]:
                    if p["id"].startswith(comum):
                        cena = self.cenas[int(p["id"].rsplit("-", 1)[1]) - 1]
                        if cena.ate is not None and p.get("ate", 0) > cena.ate:
                            alvo = any(q["alvo"] == p["id"] for q in self.r["camera"])
                            p["ate"] = cena.ate if alvo else round(cena.ate - 0.045, 3)
                        # O cenário também reaparece ao remontar a mesa. Não deixe a
                        # floresta aparecer por cima dos cartões no plano anterior.
                        if p.get("de", 999) < (cena.de or -1) and (
                            p["id"].startswith("bloco-") or nome.endswith("6")
                        ):
                            p["de"] = cena.de
                self.emendar(comum, lambda p, cena: "mesa")
                # O plano repetido da criança usa a mesma peça, no mesmo ponto da mesa.
                # Os blocos ficam fora do quadro entre as duas demonstrações.
                por_id = {p["id"]: p for p in self.r["pecas"]}

                def grupo(p, cena):
                    return (p["arte"], p["x"], p["y"], p["escala"])

                alvos = {}
                grupos = {}
                for q in self.r["camera"]:
                    p = por_id.get(q["alvo"])
                    if (
                        p
                        and p["id"].startswith("bloco-")
                        and not p.get("mover")
                        and "de" in p
                    ):
                        grupos.setdefault(grupo(p, None), {})[p["id"]] = p
                for lista in grupos.values():
                    if len(lista) < 2:
                        continue
                    primeira = min(lista.values(), key=lambda p: p["de"])
                    for nome_id in lista:
                        alvos[nome_id] = primeira["id"]
                for q in self.r["camera"]:
                    if q["alvo"] in alvos:
                        q["alvo"] = "@" + alvos[q["alvo"]]
                self.emendar(tuple(alvos), grupo)
                for q in self.r["camera"]:
                    q["alvo"] = q["alvo"].removeprefix("@")
                # Uma peça compartilhada já tem a própria janela de visibilidade.
                # A ocultação da cena vizinha não pode apagar o programa da cena atual.
                blocos = {
                    p["id"]
                    for p in self.r["pecas"]
                    if p["id"].startswith("bloco-") and p.get("mover")
                }
                for q in self.r["camera"]:
                    for v in q.get("compor", []):
                        if v.get("ocultar"):
                            v["ids"] = [i for i in v["ids"] if i not in blocos]
                    q["compor"] = [v for v in q.get("compor", []) if v["ids"]]
            compactar(self.r["pecas"])
            P.salvar_json(RAIZ / f"art/aulas/receitas/{self.pasta}/{nome}.json", self.r)
        if nome.endswith("2"):
            self.emendar(("cena-", "mao", "toque"))
            P.salvar_json(RAIZ / f"art/aulas/receitas/{self.pasta}/{nome}.json", self.r)


def xy(nome):
    return M[CURSO + nome][:2]


def pos(teste=False, pronto=False):
    x, y, s = M[
        ("cena-pronto-teste" if teste else "cena-pronta")
        if pronto
        else "cena-palco-teste"
        if teste
        else "cena"
    ]
    if pronto:
        a, b = xy("pronto")
        return 670 + (x - a) * 1.78, 155 + (y - b) * 1.78, s * 1.78
    return x, y, s


def alvo(i, teste=False, pronto=False):
    x, y, s = pos(teste, pronto)
    return x + CASA[0] * (i + 0.5) * s, y + 375 * s


AJUSTE[1] = dict(
    sha256="2b982d5715f9152f60bbcf6a7ac61b42a625a3372ea5b09a17dbaec21df1a96b",
    tempos=[
        [0, 0],
        [0.21, 0.02],
        [0.51, 0.44],
        [0.69, 0.69],
        [2.09, 2.10],
        [2.26, 2.53],
        [2.32, 2.85],
        [2.41, 3.08],
        [2.66, 3.58],
        [2.89, 3.59],
        [3.98, 3.98],
        [40.45, 40.45],
        [40.81, 41.02],
        [41.45, 41.42],
        [41.7, 41.7],
    ],
)


def pronto(c, toque=None, segundo=None):
    c.peca("palco-pronto", CURSO + "pronto", 670, 155, 1.78, seca=True)
    x, y, s = pos(pronto=True)
    c.peca("cena-mata", "resgate-floresta", x, y, s, seca=True)
    for i, quem in enumerate(("robo", "estrela")):
        u, v = x + (CASA[0] * (i + 0.5) - 55) * s, y + 321 * s
        moves = []
        if toque is not None:
            if i:
                moves = [
                    R.mov(toque + 0.36 + j * 0.36, (u + CASA[0] * (j + 1) * s, v), 0.36)
                    for j in range(2)
                ]
            else:
                moves = [
                    R.mov(toque, (u + CASA[0] * s, v), 0.36),
                    R.mov(segundo, (u + 2 * CASA[0] * s, v), 0.36),
                ]
        c.peca(
            "ator-" + quem,
            "ator-" + quem,
            u,
            v,
            s,
            seca=True,
            **(dict(mover=moves) if moves else {}),
        )
    if toque is not None:
        c.peca(
            "halo-ponto",
            "ator-estrela",
            670 + 501 * 1.78 - 50,
            155 + 50 * 1.78 - 49,
            0.91,
            toque + 0.36,
            seca=True,
        )


def parte1():
    t = relogio(1, FALA)
    entra, perto, promessa, chamada, sala = (
        t.i("e o zappy", -0.09),
        t.i("quero ver", -0.05),
        t.i("hoje você", -0.13),
        t.i("vamos começar", -0.06),
        t.p("vamos começar"),
    )
    k = Clipe(
        dict(
            id="zappy",
            x=1190,
            y=120,
            escala=1.1,
            de=round(entra - 0.35, 3),
            ate=round(promessa + 0.32, 3),
        ),
        dict(id=DEDE, x=1440, y=227, escala=1.07, de=round(chamada - 0.43, 3)),
        dict(id=DEBINHA, x=458, y=256, escala=1.02, de=round(chamada - 0.43, 3)),
    )
    k.r["dialogos"] = [
        dict(ator="zappy", fala=FALA, tomada=TEMPOS["zappy"]["tomada"]),
        dict(
            ator="helena", fala=FRASE, tomada=TEMPOS["jogo"]["tomada"], regravacao=True
        ),
    ]
    k.oi(entra)
    c = k.cena(entra, promessa, elenco=("helena", "zappy"))
    c.plano("conjunto", "zappy", ate=perto, atores=[("helena", 640, 70, 1.3)])
    c.plano(
        "proximo",
        "zappy",
        *quadro(k, 1090, 400, 1240),
        de=perto,
        atores=[("helena", 640, 70, 1.3)],
    )
    k.gesto("helena", round(entra + 0.27, 3), "apontar-d", 1.05, "zappy")
    k.gesto("helena", round(perto + 0.35, 3), "olhar", 1.7, "zappy")
    c = k.cena(promessa, chamada)

    c.lisa()
    c.peca(
        "grande-folha",
        "pingo-folha",
        1050,
        255,
        1.21,
        promessa,
        t.i("e fazer"),
        seca=True,
    )
    c.peca("grande-bicho", "pinta-normal", 920, 180, 2.5, t.i("e fazer"), seca=True)
    c.plano("conjunto", "helena")
    k.gesto("helena", promessa + 0.29, "apresentar", 1.6)
    c = k.cena(chamada, sala)
    c.plano(
        "medio-da-professora",
        "helena",
        1.97,
        960,
        324,
        atores=[("helena", 960, 53, 1.16)],
    )
    k.gesto("helena", chamada + 0.14, "bracos-abertos", 0.61)
    responde = t.i("falta combinar", 0.02)
    c = k.cena(sala, responde, antes=chamada, elenco=(DEBINHA, DEDE))
    c.peca("fundo", "resgate-patio", 0, 0, fundoIntegral=True, frente=False)
    c.peca("plaquinha-aro", "resgate-aro", 795, 881, frente=False, bordaLivre=True)
    fuga = t.i("aí a estrela", 0.14)
    c.peca("plaquinha-vara", "pingo-vareta", 665, 494, 0.95, seca=True, frente=False)
    c.peca(
        "halo-estrela",
        "pingo-papel",
        584,
        406,
        0.87,
        seca=True,
        frente=False,
        mover=[
            R.mov(fuga, (584, 158), 0.41),
            R.mov(fuga + 0.41, (584, 219), 0.32),
            R.mov(fuga + 0.73, (584, 194), 0.22),
        ],
    )
    k.gesto(DEBINHA, sala + 0.29, "apresentar", responde - sala + 0.13, junto=True)
    anda = t.i("ele anda", -0.17, 1)
    k.gesto(DEDE, anda, "passo-e-volta", 4.54, "plaquinha-aro-5")
    k.gesto(DEDE, anda + 1.34, "apontar-e", 1.84, "halo-estrela-5")
    k.gesto(DEDE, fuga + 0.15, "surpresa", 1.14)
    k.gesto(DEDE, t.i("não acaba", 0.1), "pensar", 1.87)
    k.som(fuga, "tecido", 0.38)
    c.plano("conjunto", DEBINHA, ate=anda)
    c.plano("proximo", DEDE, *quadro(k, 950, 510, 1780), de=anda, ate=fuga + 1.47)
    c.plano("conjunto", DEDE, de=fuga + 1.47)
    jogo = t.i("toque na bandeira", -0.34)
    c = k.cena(responde, jogo)
    c.lisa()
    ganha = t.i("ganha um ponto")
    tres = t.i("com três pontos")
    for i, (a, b) in enumerate(
        [(responde, tres), (tres, tres + 0.42), (tres + 0.42, None)]
    ):
        c.peca(
            "grande-pontos" + str(i),
            "pingo-pontos-" + str(i + 1),
            821,
            362,
            1.06,
            a,
            b,
            seca=True,
        )
    k.gesto("helena", responde + 0.32, "apresentar", 1.37)
    k.gesto("helena", ganha - 0.28, "cara-feliz", 1.11)
    k.gesto("helena", t.f("acabou", -0.34), "comemorar", 1.34)
    c.plano("conjunto", "helena", ate=ganha - 0.05)
    c.plano(
        "proximo",
        "grande-pontos0",
        *quadro(k, 1265, 485, 1150),
        de=ganha - 0.05,
        ate=tres,
    )
    c.plano("conjunto", "helena", de=tres)
    c = k.cena(jogo, None)
    c.lisa()
    verde = t.f("bandeira verde", -0.14)
    toque = t.f("toque no robô", -0.08, 1)
    segundo = t.f("toque no robô", -0.03, 2)
    pronto(c, toque, segundo)
    c.peca(
        "contorno-bandeira",
        "contorno-redondo",
        670 + 56 * 1.78 - 84,
        155 + 50 * 1.78 - 84,
        1.4,
        verde - 1.07,
        verde,
        seca=True,
    )
    for i, (em, pt) in enumerate(
        [
            (verde, (670 + 56 * 1.78, 155 + 50 * 1.78)),
            (toque, alvo(0, False, True)),
            (segundo, alvo(1, False, True)),
        ]
    ):
        c.mao(
            em - 0.61,
            (em, pt, True, 0.5),
            sai=em + 0.04,
            id="mao-joga" + str(i),
            fora=(1380, 1130),
        )
    c.plano("proximo", "palco-pronto", *quadro(k, 1230, 516, 1360))
    k.r["situacoes"] = [
        dict(acao="completar três pontos", ilustracao="grande-pontos2-6"),
        dict(acao="tocar no robô", ilustracao="ator-robo-7"),
    ]
    k.fechar(ID + "1")


# A folha se desloca quando o painel de ferramentas muda. Cada toque usa a medição da sua etapa.
from arte_cena_viva import simples

PINTA = json.loads(
    (RAIZ / "scripts/cursos/estudio/pinta-explorador-medidas.json").read_text(
        encoding="utf8"
    )
)


AJUSTE[2] = dict(
    sha256="44343040d1e59f5c80f655938e006020d131aeadf5f575e086bf108d4c12acda",
    tempos=[
        [0, 0],
        [0.94, 1.08],
        [1.11, 1.43],
        [1.7, 1.7],
        [28.32, 28.32],
        [28.83, 28.91],
        [28.91, 29.33],
        [29.43, 29.43],
        [40.87, 40.87],
        [41.36, 41.56],
        [41.39, 41.79],
        [41.8, 41.86],
        [42.15, 42.15],
        [69.2, 69.2],
        [69.37, 69.53],
        [69.42, 69.9],
        [70, 70],
        [91.9, 91.9],
        [92.25, 92.4],
        [92.31, 92.85],
        [92.87, 92.87],
    ],
)


def parte2():
    k = Clipe()
    t = relogio(2)
    c = k.cena(None, None)
    c.lisa()
    c.peca("moldura", "robo-moldura", *c.p(-20, -20), c.e)
    c.peca("base", "pingo-base", *c.p(0, 0), c.e)

    def por(nome, a, b, x=0, y=0, **kw):
        return c.peca(
            "cena-" + nome + str(len(c.ids)),
            "pingo-" + nome,
            *c.p(x, y),
            c.e,
            round(a, 3),
            round(b, 3) if b else None,
            seca=True,
            **kw,
        )

    def marca(nome, a, b, em=None):
        x, y, w, h = PINTA[nome]
        chave = "contorno-" + simples(nome) + str(len(c.ids))
        c.peca(
            chave,
            "pingo-olhe-" + simples(nome),
            *c.p(x - 16, y - 16),
            c.e,
            round(a, 3),
            round(b, 3) if b else None,
            seca=True,
        )
        if em is not None:
            c.toca(em, x + w * 0.54, y + h * 0.54, fica=0.07, leva=0.52)
        return chave

    cortes = []

    def geral(a):
        cortes.append((a, "H"))

    def mira(q, a, b, x, y, w, em=None):
        chave = marca(q, a, b, em)
        cortes.append((a, chave, x, y, w))

    geral(None)
    k.gesto("helena", 0.51, "apresentar", 1.56)
    mira("ferramentas", t.i("deste lado"), t.i("do outro"), 410, 412, 975)
    mira("cores", t.i("do outro"), t.i("vou fazer"), 1082, 256, 658)
    geral(t.i("vou fazer"))
    k.gesto("helena", t.i("gatinho redondo", 0.18), "cara-feliz", 1.08)
    for su in [False, True]:
        abre = t.f("botão roxo", -0.13, 2 if su else 1)
        bola = t.f("como a minha" if su else "eu escolho a bola", -0.15)
        toca = t.f("meio da folha", -0.12, 2 if su else 1)
        maior = t.f("maior", 0.06, 2 if su else 1)
        balde = t.f("balde o verde", -0.22, 2 if su else 1)
        cor = t.f("escolha uma cor" if su else "o amarelo", -0.11)
        pintar = t.f("toque dentro do corpo" if su else "dentro da bola", -0.1)
        rosto = t.f("toque em carinhas" if su else "toco em carinhas", -0.12)
        gato = t.f("rosto que você quiser" if su else "escolho bichinho", -0.11)
        move = t.i("arraste o rostinho" if su else "seguro o rostinho", 0.45)
        feliz = t.f("em feliz", -0.12) if not su else None
        feito = t.f("em pronto", 0.04, 2 if su else 1)
        fim = t.i("enviar meu desenho", 0.9) if su else t.i("e no seu jogo", -0.18)
        por("formas", abre, toca)
        por("maior", toca, balde)
        por("contorno", balde, fim)
        por("amarelo", cor, fim)
        por("tinta", pintar, fim)
        por("sombra", rosto, feito)
        por("redonda", rosto, gato)
        por("estilos", gato, feito)
        por(
            "rosto",
            gato,
            feliz or feito,
            256,
            230,
            mover=[R.mov(move + 0.32, c.p(256, 266), 0.84)],
        )
        if feliz:
            por("sorriso", feliz, feito, 256, 265)
        por("final", feito, fim, 407, 370)
        x, y, w, h = PINTA["Maior"]
        dedos = []
        for j in range(6):
            r = round(74.24 * 1.2**j, 1)
            em = round(maior + (j - 1) * 0.68, 3)
            por(
                f"bola-{j}",
                em if j else toca,
                em + 0.68 if j < 5 else balde,
                724.7 - r - 30,
                542.4 - r - 30,
            )
            if j:
                dedos.append(
                    (
                        em,
                        c.p(x + w * 0.52, y + h * 0.52),
                        True,
                        0.42 if j == 1 else 0.21,
                    )
                )
                if j != 5:
                    dedos.append(
                        (em + 0.35, c.p(x + w * 0.52, y + h * 0.52 + 26), False, 0.16)
                    )
        c.mao(
            round(maior - 0.58, 3),
            *dedos,
            sai=round(maior + 2.83, 3),
            fora=(965, 1110),
            id="mao-maior" + str(int(su)),
        )
        comeca = t.i("toque em formas" if su else "toco em formas", -0.12)
        mira("Formas", comeca, abre, 320, 361, 690, abre)
        if su:
            mira("Bola", abre, bola, 330, 430, 772, bola)
        else:
            mira("Quadrado", abre, t.i("bola e coração"), 295, 424, 721)
            mira("Bola", t.i("bola e coração"), t.i("e coração"), 295, 424, 721)
            mira("Coração", t.i("e coração"), t.f("coração", 0.99), 295, 424, 721)
            mira("Bola", t.f("coração", 0.99), bola, 295, 424, 721, bola)
        geral(bola)
        c.toca(toca, 660, 542, fica=0.08)
        mira("Maior", toca + 0.22, maior + 3.26, 598, 511, 931, None)
        geral(maior + 3.26)
        mira(
            "Balde",
            t.i("toque no balde" if su else "toco no balde"),
            balde,
            357,
            426,
            759,
            balde,
        )
        geral(balde)
        mira(
            "Amarelo",
            t.i("escolha uma cor" if su else "escolho o amarelo"),
            cor + 0.33,
            1088,
            252,
            668,
            cor,
        )
        geral(cor + 0.33)
        c.toca(pintar, 587, 543, 0.05)
        mira(
            "Carinhas",
            t.i("toque em carinhas" if su else "lá em cima toco", -0.15),
            rosto,
            531,
            223,
            753,
            rosto,
        )
        mira("Bichinho", rosto, gato, 738, 457, 1312, gato)
        geral(gato)
        mira("figura", gato + 0.18, move + 1.25, 382, 408, 825)
        c.mao(
            round(move - 0.58, 3),
            (move, c.p(363, 339), False, 0.5),
            (round(move + 1.21, 3), c.p(363, 375), False, 0.84),
            sai=round(move + 1.3, 3),
            fora=(1080, 1110),
            id="mao-arrasta" + str(int(su)),
        )
        if feliz:
            mira("Feliz", move + 1.25, t.i("toco em pronto"), 383, 450, 904, feliz)
        else:
            geral(move + 1.25)
        mira(
            "Pronto!",
            t.i("toque em pronto" if su else "toco em pronto"),
            feito,
            1023,
            700,
            721,
            feito,
        )
        geral(feito)
        if not su:
            k.gesto("helena", t.i("volta ao normal", 0.13), "cara-feliz", 1.25)
            k.gesto("helena", t.i("e no seu jogo", 0.18), "pensar", 1.18)
            k.gesto("helena", t.i("agora é a sua vez", 0.08), "bracos-abertos", 0.72)
    mira("Enviar meu desenho", t.i("quando gostar"), fim, 1070, 168, 738, fim)
    por("sombra", fim, None)
    por("envio", fim, None)
    troca = t.i("depois toque")
    mira("Falar", fim, troca, 685, 466, 1045)
    mira("Enviar", troca, None, 805, 601, 670, t.f("toque em enviar", -0.24, 2))
    for i, (a, obj, *v) in enumerate(cortes):
        b = cortes[i + 1][0] if i + 1 < len(cortes) else None
        if b and a and b <= a:
            raise ValueError((a, obj, b))
        if obj == "H":
            c.plano("conjunto", "helena", de=a, ate=b)
        else:
            x, y, w = v
            z, cx, cy = quadro(k, *c.p(x, y), w)
            c.plano("proximo", obj, z, min(cx, 1920 - 961 / z), cy, de=a, ate=b)
            c.planos[-1]["compor"].append(
                dict(ids=["helena"], ocultar=True, firme=True)
            )
    k.r["situacoes"] = [dict(acao="desenhar o Pingo no Pinta", ilustracao="base-1")]
    k.fechar(ID + "2")


TOCA = "bloco-um-0-sz-frame-cv-tocar"
ANDA = "bloco-um-1-sz-cv-andar"
ENCOSTA = "bloco-dois-2-sz-frame-cv-encostar"
PINGO = "bloco-heroi-2-sz-frame-cv-encostar"
GANHA = "bloco-dois-3-sz-cv-estrela"
FOGE = "bloco-dois-4-sz-cv-andar"
DUAS = "bloco-foge-4-sz-cv-andar"
JUNTA = "bloco-tres-5-sz-frame-cv-juntar"
TRES = "bloco-meta-5-sz-frame-cv-juntar"
CARA = "bloco-tres-6-sz-cv-cara"
SOM = "bloco-tres-7-sz-cv-som"
FIM = "bloco-tres-8-sz-cv-fim"
PILHA = [TOCA, ANDA, PINGO, GANHA, DUAS, TRES, CARA, SOM, FIM]
PALCO = (1066, 391, 630)
FILA = (1056, 600, 571)
AMARELA = (321, 225, 649)


def pega(c, nome, tipo, arte, toque, desde, ate=None, lugar=None, destaque=None):
    x, y = xy("pega-" + nome)
    destino = lugar or xy(arte)
    if destaque:
        c.foco(tipo, (x, y), desde, destaque[0])
        c.foco(tipo, (x, y), destaque[1], toque)
    else:
        c.foco(tipo, (x, y), desde, toque)
    if nome.startswith(("tres-", "quatro-", "cinco-", "sete-")):
        # Em trajetos longos, sair pela lateral deixa o encaixe à vista.
        c.dedo(
            [(round(toque, 3), x + 67, y + 46, True, 0.45)],
            round(toque + 0.04, 3),
            id=f"mao-{len(c.ids)}",
            entra=round(toque - 0.52, 3),
            fora=(364, 830),
        )
    else:
        c.toca(toque, x + 67, y + 46)
    c.peca(
        "sai-" + nome,
        CURSO + arte,
        *c.p(x, y),
        c.e,
        toque,
        round(toque + 0.72, 3),
        seca=True,
        mover=[R.mov(toque + 0.04, c.p(*destino), 0.64)],
    )
    c.k.som(toque + 0.68, "madeira", 0.4)
    c.peca(
        "bloco-" + nome,
        CURSO + arte,
        *c.p(*destino),
        c.e,
        round(toque + 0.69, 3),
        ate,
        seca=True,
    )


def palco(c, toques, foge=False, ganhou=False, praia=None):
    x, y, s = pos()
    c.peca("cena-mata", "resgate-floresta", *c.p(x, y), s * c.e, ate=praia, seca=True)
    if praia is not None:
        c.peca("cena-praia", "cenario-praia", *c.p(x, y), s * c.e, praia, seca=True)
    if foge:
        for j, em in enumerate(toques[::2]):
            fim = round(em + 0.36, 3)
            ate = (
                round(toques[2 * j + 2] + 0.36, 3) if 2 * j + 2 < len(toques) else None
            )
            c.peca(
                "halo-placar" + str(j),
                "guarda-pontos-" + str(j + 1),
                *c.p(1242, 226.38),
                c.e,
                fim,
                ate,
                seca=True,
            )
            if ganhou and j == 2:
                c.k.som(fim, "palma-do-jogo", 0.96)
                c.peca(
                    "halo-premio",
                    "ator-estrela",
                    *c.p(x + 450 * s, y + 160 * s),
                    2.5 * s * c.e,
                    fim,
                    round(fim + 0.68, 3),
                    seca=True,
                )

    def onde(col, lado=0):
        return c.p(x + (CASA[0] * (col + 0.5) - 55 + lado * 47) * s, y + 321 * s)

    estrela = 1
    gato, brilho = [], []
    for i, em in enumerate(toques):
        perto = i + 1 == estrela
        u, v = alvo(i)
        if not ganhou:
            c.toca(em, u, v, 0.035, 0.53)
        else:
            if i == 0:
                dedos = []
            dedos.append((round(em, 3), c.p(u, v), True, 0.42 if not i else 0.32))
            if i < len(toques) - 1:
                dedos.append((round(em + 0.35, 3), c.p(u + 36, v + 41), False, 0.22))
            else:
                c.mao(
                    round(toques[0] - 0.51, 3),
                    *dedos,
                    sai=round(em + 0.13, 3),
                    id="mao-teste",
                    fora=(1540, 1120),
                )
        gato.append(R.mov(em, onde(i + 1, -1 if perto else 0), 0.36))
        if perto:
            brilho.append(R.mov(em, onde(estrela, 1), 0.36))
            if foge and estrela < 5:
                gato.append(R.mov(em + 0.36, onde(i + 1), 0.36))
                for j in range(2):
                    estrela += 1
                    brilho.append(R.mov(em + 0.36 * (j + 1), onde(estrela), 0.36))
    feliz = round(toques[-1] + 0.36, 3) if ganhou else None
    c.peca(
        "ator-pingo",
        "pingo-pingo",
        *onde(0),
        s * c.e,
        ate=feliz,
        seca=True,
        **(dict(mover=gato) if gato else {}),
    )
    if ganhou:
        c.peca("ator-feliz", "pingo-feliz", *onde(5, -1), s * c.e, feliz, seca=True)
    c.peca(
        "ator-estrela",
        "ator-estrela",
        *onde(1),
        s * c.e,
        seca=True,
        **(dict(mover=brilho) if brilho else {}),
    )


def parte3():
    k = Clipe()
    t = relogio(3)
    vira = t.i(VEZ, -0.08)
    k.gesto("helena", 0.2, "apresentar", 1.2)
    k.gesto("helena", vira + 0.19, "bracos-abertos", 1.08)
    for sua in [False, True]:
        vez = 2 if sua else 1
        c = k.cena(vira if sua else None, None if sua else vira).montar("passo-1")
        planos = [(c.de, "H")]
        if not sua:
            planos.extend([(t.i("o desenho"), *PALCO), (t.i("primeiro"), "H")])
            c.marca(POS["meu-heroi"], t.i("aqui está"), t.i("primeiro"))
        inicio = t.i("escolha o seu" if sua else "embaixo do palco", 0, 1)
        escolhe = t.f(
            "embaixo do palco" if sua else "eu toco no gatinho", -0.17, 2 if sua else 1
        )
        c.escolhe("meu-heroi", escolhe, inicio)
        a = t.i("gaveta amarela", -0.27, vez)
        abre = t.f("a da bandeira", -0.27, vez)
        tocar = t.f("ao tocar", -0.09, vez)
        c.abre("quando", abre, a, tocar, "quando-heroi")
        pega(c, "um-0", "tocar", TOCA, tocar, abre + 0.11)
        azul = t.i("gaveta azul", -0.32, vez)
        abre2 = t.f("a da seta", -0.23, vez)
        anda = t.f("toque no andar" if sua else "toco no andar", -0.06)
        c.abre("mover", abre2, azul, anda)
        pega(c, "um-1", "andar", ANDA, anda, abre2 + 0.09)
        planos.extend(
            [
                (inicio, *FILA),
                (a, *AMARELA),
                (azul, 299, 211, 641),
                (anda + 0.98, 332, 212, 529, 0.45),
            ]
        )
        if not sua:
            c.anel(371, 249, 0.75, t.i("a seta está"), t.i("e o número"))
            c.anel(471, 249, 0.75, t.i("e o número"), t.i("é assim"))
            c.foco("andar", ANDA, t.i("é assim"), t.i("eu aperto", -0.23))
        desde = t.i("aperte rodar" if sua else "eu aperto", -0.19)
        verde = t.f(
            "botão verde" if sua else "em cima do jogo", -0.19, vez if sua else 1
        )
        c.roda(verde, desde)
        toque = (
            t.f("lá no palco", -0.13) if sua else t.p("quantas casas ele anda", 0.69)
        )
        palco(c, [toque])
        c.marca(
            POS["estrela"],
            toque + 0.44,
            t.i("toque em verificar" if sua else "agora é a sua vez", -0.2),
        )
        planos.append((desde, *PALCO))
        if sua:
            planos.append(c.verifica(t))
        else:
            planos.extend(
                [(t.i("se eu tocar"), "H"), (t.i("quantas casas"), 946, 411, 511)]
            )
            k.gesto("helena", t.i("se eu tocar", 0.04), "pensar", 1.39)
        c.corta(*planos)
    k.r["situacoes"] = [
        dict(acao="andar uma casa até a estrela", ilustracao="ator-pingo-1")
    ]
    k.fechar(ID + "3")


def posicao(etapa, i):
    x, y = xy(f"pos-{etapa}-{i}")
    return x - 1, y - 1


def pilhas(c, etapa, n, de=None, ate=None, inicio=0):
    # Só a região útil da mesa, excluindo a coluna de gavetas e o rodapé.
    for i in range(inicio, n):
        arte = PILHA[i]
        x, y = posicao(etapa, i)
        w, h = M[CURSO + arte][2:]
        if y + h <= 81 or y >= 883 or x + w <= 105 or x >= 762:
            continue
        if x < 105 or y < 81 or x + w > 762 or y + h > 883:
            arte = "pingo-recorte-" + etapa + "-" + str(i)
            x, y = max(x, 105), max(y, 81)
        else:
            arte = CURSO + arte
        c.peca(
            "bloco-mesa" + str(len(c.ids)), arte, *c.p(x, y), c.e, de, ate, seca=True
        )


def menu(c, nome, indice, inicio, entra, sai):
    campo = "campo-" + nome
    item = f"item-{nome}-{indice}"
    c.marca_bloco(campo, inicio, entra)
    c.toca(entra, *c.centro(campo), fica=0.06, leva=min(0.49, entra - inicio))
    c.parte("menu-" + nome, "menu-" + nome, de=entra, ate=sai)
    c.marca_bloco(item, entra + 0.06, sai)
    c.toca(sai, *c.centro(item), fica=0.05, leva=min(0.49, sai - entra - 0.13))


def bloco(c, nome, arte, em, desde, ate=None):
    pega(c, nome, "pega-" + nome, arte, em, desde + 0.09, ate)


AJUSTE[4] = dict(
    sha256="bb9617e5ae14f78a778e8443de62c7f9856883c0ae8fcb24a8d798482b079dff",
    tempos=[
        [0, 0],
        [0.12, 0.54],
        [0.63, 0.66],
        [1.18, 1.11],
        [2.58, 2.77],
        [3.05, 2.78],
        [3.28, 3.27],
        [4, 4],
        [40, 40],
        [40.91, 40.88],
        [41.23, 41.17],
        [42, 42],
        [56, 56],
        [57.09, 57.1],
        [57.14, 57.32],
        [58, 58],
        [87, 87],
        [87.43, 87.57],
        [87.85, 87.86],
        [88.5, 88.5],
        [91, 91],
        [91.53, 91.78],
        [91.59, 91.95],
        [92.32, 92.16],
        [92.43, 92.45],
        [93.45, 93.26],
        [94, 94],
    ],
)


def parte4():
    k = Clipe()
    t = relogio(4)
    oi = t.i("nosso personagem", 0.88)
    k.oi(oi)
    inicio = t.i("quem foge", -0.15)
    c = k.cena(oi, inicio).montar("passo-2")
    pilhas(c, "passo-2", 2)
    palco(c, [t.i("encostou", -0.24)], True)
    c.corta((oi, "H"), (t.i("já anda"), *PALCO))
    k.gesto("helena", oi + 0.15, "apresentar", 1.2)
    vira = t.i(VEZ, 0.04)
    k.gesto("helena", vira + 0.14, "bracos-abertos", 1.02)
    for sua in [False, True]:
        vez = 2 if sua else 1
        c = k.cena(vira if sua else inicio, None if sua else vira).montar("passo-2")
        pilhas(c, "passo-2", 2)
        olha = t.i("escolha a estrela") if sua else inicio
        escolhe = t.f("embaixo do palco", -0.24, vez)
        c.escolhe("estrela", escolhe, olha)
        a = t.i("gaveta amarela", -0.27, vez)
        abre = t.f("a da bandeira", -0.27, vez)
        encosta = t.f("no encostar", -0.12, vez)
        c.abre("quando", abre, a, encosta, "quando-estrela")
        campo = t.f("figura do bloco" if sua else "na segunda eu toco", -0.18)
        troca = t.f(
            "escolha o seu personagem" if sua else "escolho o meu gatinho", -0.31
        )
        bloco(c, "dois-2", ENCOSTA, encosta, abre, troca)
        if not sua:
            c.anel(378, 365, 0.84, t.i("a primeira figura"), t.i("na segunda", 0, 1))
        menu(
            c,
            "heroi",
            9,
            t.i("toque na segunda" if sua else "na segunda", 0, 1),
            campo,
            troca,
        )
        c.parte("bloco-pingo", PINGO, de=troca)
        verde = t.i("gaveta verde", -0.32, vez)
        premio = t.f("a da estrela", -0.23, vez)
        ganha = t.f("ganhar estrela", -0.17, vez)
        c.abre("cena", premio, verde, ganha)
        bloco(c, "dois-3", GANHA, ganha, premio)
        azul = t.i("gaveta azul", -0.34, vez)
        seta = t.f("a da seta", -0.27, vez)
        andar = t.f("no andar", -0.14, vez)
        casas = t.f("número do andar" if sua else "mudo o número", -0.26)
        dois = t.f("escolha o dois" if sua else "para dois", -0.32)
        c.abre("mover", seta, azul, andar)
        bloco(c, "dois-4", FOGE, andar, seta, dois)
        menu(c, "casas", 1, t.i("toque no número" if sua else "e mudo"), casas, dois)
        c.parte("bloco-duas", DUAS, de=dois)
        planos = [(vira, "H")] if sua else []
        planos.extend(
            [
                (olha, *FILA),
                (a, 324, 231, 699),
                (encosta + 0.9, 369, 348, 650, 0.45),
                (campo - 0.43, 447, 571, 1135, 0.55),
                (troca + 0.37, 368, 361, 663, 0.42),
                (verde, 355, 364, 959),
                (premio + 0.54, 304, 284, 791, 0.44),
                (ganha + 0.84, 355, 393, 702, 0.46),
                (azul, 311, 203, 667),
                (andar + 0.04, 366, 325, 1063, 0.55),
                (andar + 0.86, 346, 473, 705, 0.45),
                (casas - 0.19, 397, 531, 858, 0.37),
                (dois + 0.38, 371, 458, 706, 0.37),
            ]
        )
        desde = t.i("aperte rodar" if sua else "vamos ver", 0.02)
        play = t.f("botão verde" if sua else "vamos ver", -0.24)
        if sua:
            c.roda(play, desde)
        else:
            c.anel(*c.centro("botao-rodar"), 0.66, desde, play)
            c.toca(play, *c.centro("botao-rodar"), 0.03, 0.31)
        if sua:
            jogo = t.f("depois toque no seu personagem", -0.31)
            palco(c, [jogo], True)
            c.marca((3, 2), jogo + 1.15, t.i("toque em verificar", -0.11))
            planos.extend([(desde, *PALCO), c.verifica(t)])
        else:
            toque = t.i("ele encosta", -0.27)
            jogo = t.i("dois toques", 0.02)
            palco(c, [toque, jogo, jogo + 1.14], True)
            planos.extend([(t.i("ele anda uma"), "H"), (t.i("o que vai"), *PALCO)])
            k.gesto("helena", t.i("ela foge duas", -0.34), "pensar", 1.19)
        c.corta(*planos)
    k.r["situacoes"] = [
        dict(acao="a estrela foge duas casas", ilustracao="ator-estrela-2")
    ]
    k.fechar(ID + "4")


def compactar(pecas):
    from agrupar_tracos import reduzir

    pasta = RAIZ / "art/aulas/estudio"
    cache = {}
    for p in pecas:
        nome = p["arte"]
        if nome not in cache:
            svg = (pasta / (nome + ".svg")).read_text(encoding="utf8")
            leve = reduzir(svg)
            if leve.count("<") < svg.count("<"):
                novo = "explorador-cv-pingo-leve-" + nome.removeprefix(
                    "explorador-cv-"
                ).removeprefix(CURSO)
                (pasta / (novo + ".svg")).write_text(leve, encoding="utf8")
                cache[nome] = novo
            else:
                cache[nome] = nome
        p["arte"] = cache[nome]


def parte5():
    t = relogio(5, FALA_B, "debinha")
    entra = t.i(FALA_B, -0.12)
    volta = t.i("isso com", -0.12)
    sua_vez = t.i(VEZ, 0.02)
    k = Clipe(
        dict(id=DEBINHA, x=318, y=212, escala=1.13, de=entra - 0.41, ate=volta + 0.32)
    )
    k.r["dialogos"] = [
        dict(
            ator=DEBINHA,
            fala=FALA_B,
            tomada=TEMPOS["debinha"]["tomada"],
            retiming=MARCAS_B,
        )
    ]
    c = k.cena(None, entra).montar("passo-3")
    palco(c, [0.82], True)
    c.corta((None, *PALCO))
    c = k.cena(entra, volta, elenco=(DEBINHA,))
    c.lisa()
    c.peca("grande-pontos", "pingo-pontos-3", 754, 338, 1.19, seca=True)
    k.gesto(DEBINHA, entra + 0.24, "comemorar", 1.54)
    c.plano("conjunto", DEBINHA)
    c = k.cena(volta, t.i("quem vai comemorar"))
    c.lisa()
    c.peca("grande-gato", "pinta-feliz", 980, 222, 1.78, seca=True)
    c.peca("grande-pontos", "pingo-pontos-3", 842, 674, 0.89, seca=True)
    k.gesto("helena", volta + 0.26, "cara-feliz", 2.5)
    c.plano("conjunto", "helena")
    k.gesto("helena", sua_vez + 0.18, "apresentar", 1.22)
    for sua in [False, True]:
        vez = 2 if sua else 1
        olhar = t.i("escolha o seu" if sua else "quem vai comemorar")
        c = k.cena(sua_vez if sua else olhar, None if sua else sua_vez).montar(
            "passo-3"
        )
        escolhe = t.f("embaixo do palco", -0.2, vez)
        c.escolhe("meu-heroi", escolhe, olhar)
        a = t.i("gaveta amarela", -0.28, vez)
        abre = t.f("a da bandeira", -0.28, vez)
        juntar = t.f("no juntar", -0.19, vez)
        campo = t.f("número do bloco" if sua else "eu toco no número", -0.19)
        tres = t.f("escolha o três" if sua else "escolho o três", -0.35)
        roxa = t.i("gaveta roxa", -0.36, vez)
        jeito = t.f("a da carinha", -0.23, vez)
        cara = t.f("na carinha", -0.12, vez)
        rosa = t.i("gaveta rosa", -0.37, vez)
        musica = t.f("a da música", -0.29, vez)
        som = t.f("no som", -0.1, vez)
        verde = t.i("gaveta verde", -0.36, vez)
        cena = t.f("a da estrela", -0.27, vez)
        fim = t.f("no fim", -0.06, vez)
        pilhas(c, "passo-3", 5, ate=som)
        c.abre("quando", abre, a, juntar, "quando-heroi")
        bloco(c, "tres-5", JUNTA, juntar, abre, tres)
        menu(
            c,
            "meta",
            2,
            t.i("toque no número" if sua else "eu toco no número"),
            campo,
            tres,
        )
        c.parte("bloco-meta", TRES, de=tres, ate=som)
        c.abre("jeito", jeito, roxa, cara)
        bloco(c, "tres-6", CARA, cara, jeito, som)
        pilhas(c, "tres-7", 7, som, fim)
        c.abre("som", musica, rosa, som)
        bloco(c, "tres-7", SOM, som, musica, fim)
        pilhas(c, "tres-8", 8, fim)
        c.abre("cena", cena, verde, fim)
        bloco(c, "tres-8", FIM, fim, cena)
        roda = t.i("aperte rodar" if sua else "vou apertar", -0.12)
        play = t.f("botão verde" if sua else "apertar rodar", -0.22)
        c.roda(play, roda)
        planos = [(sua_vez, "H")] if sua else []
        planos.extend(
            [
                (olhar, *FILA),
                (a, 349, 280, 752),
                (abre + 0.55, 334, 357, 695, 0.46),
                (juntar + 0.19, 378, 531, 1031, 0.49),
                (juntar + 1, 354, 706, 658, 0.56),
                (campo - 0.51, 386, 738, 794, 0.54),
                (roxa, 296, 302, 639),
                (cara + 0.05, 495, 498, 1185, 0.58),
                (cara + 0.91, 330, 741, 659, 0.54),
                (rosa, 292, 298, 796),
                (som + 0.06, 507, 512, 1210, 0.64),
                (som + 0.88, 321, 731, 643, 0.46),
                (verde, 348, 401, 874),
                (fim + 0.05, 440, 444, 1055, 0.53),
                (fim + 0.97, 326, 616, 735, 0.47),
            ]
        )
        if not sua:
            c.marca_bloco("pos-tres-8-7", t.i("e se o fim"), t.i("por isso"))
            c.marca_bloco("pos-tres-8-8", t.i("e se o fim"), roda)
            jogo = [
                t.i("até o final", -0.09),
                t.i("uma duas", 0.74),
                t.i("duas três", -0.23),
                t.i("duas três", 0.73),
                t.i("três estrelas fim", -0.21),
            ]
        else:
            inicio = t.i("depois toque", 0.66)
            jogo = [round(inicio + i * 0.94, 3) for i in range(5)]
        palco(c, jogo, True, True)
        planos.append((roda, *PALCO))
        if sua:
            planos.append(c.verifica(t))
        c.corta(*planos)
    k.r["situacoes"] = [
        dict(acao="sorrir ao juntar três pontos", ilustracao="grande-gato-3")
    ]
    k.fechar(ID + "5")


def praia(c, t, sua):
    inicio = t.i("pode ser o cenário" if sua else "embaixo do palco")
    em = t.f("o cenário como eu fiz" if sua else "toco na praia", -0.23)
    desde = t.i("aperte rodar" if sua else "para saber", 0.02)
    play = t.f("aperte rodar" if sua else "aperto rodar", -0.21)
    c.foco("personagem", "personagem-praia", inicio, em)
    c.toca(em, *c.centro("personagem-praia"))
    c.parte("arrumacao-praia", "arrumacao-praia", de=em)
    c.roda(play, desde)
    palco(c, [round(play + 0.94 + i * 0.93, 3) for i in range(5)], True, True, em)
    fim = t.i("o som da festa", -0.18) if not sua else None
    pilhas(c, "do-seu-jeito", 9, de=c.de, ate=fim)
    planos = [(c.de, "H"), (inicio, 1030, 708, 643), (em + 0.77, *PALCO, 0.52)]
    if sua:
        planos.extend(P.enviar(c, t))
    else:
        compara = t.i("os blocos", -0.12)
        planos.extend(
            [
                (compara, 727, 415, 1323),
                (t.i("será que"), *PALCO),
                (t.i("então essa"), "H"),
                (t.i("o cenário o som", -0.18), 1030, 708, 643),
            ]
        )
        k = c.k
        k.gesto("helena", t.i("então essa", 0.13), "cara-feliz", 1.42)
        k.gesto("helena", t.i("no seu jogo", 0.07), "apresentar", 1.22)
        pilhas(c, "rolada", 9, de=fim)
        cara = t.i("ou a carinha")
        extra = t.i("se quiser um desafio", 0.06)
        seleciona = t.f("toque no andar", -0.08)
        abre = t.f("gaveta roxa", -0.23)
        cresceu = t.f("toque em crescer", -0.17)
        c.marca_bloco("pos-rolada-7", fim, cara)
        c.marca_bloco("pos-rolada-6", cara, extra)
        c.marca_bloco("pos-rolada-4", t.i("no grupo da estrela"), seleciona)
        c.toca(seleciona, *c.centro("pos-rolada-4", 0.21, 0.56), fica=0.05, leva=0.5)
        c.abre("jeito", abre, t.i("abra a gaveta", -0.09), cresceu, "jeito-extra")
        bloco(c, "extra-9", "bloco-extra-9-sz-cv-tamanho", cresceu, abre)
        planos.extend(
            [
                (fim, 341, 617, 612),
                (extra, 361, 273, 647),
                (t.i("abra a gaveta", -0.09), 321, 297, 681),
            ]
        )
    c.corta(*planos)


def parte6():
    t = relogio(6, FALA_F, "vitoria")
    fim = t.i("você desenhou", 0.03)
    vira = t.i(VEZ, 0.02)
    k = Clipe(
        dict(id=DEDE, x=415, y=185, escala=1.14, de=fim),
        dict(id=DEBINHA, x=1506, y=189, escala=1.17, de=fim),
    )
    k.r["dialogos"] = [
        dict(
            ator="helena",
            fala=FALA_F,
            tomada=TEMPOS["vitoria"]["tomada"],
            regravacao=True,
        )
    ]
    inicio = t.i("quem faz jogos", 0.02)
    c = k.cena(None, inicio).montar("do-seu-jeito")
    palco(c, [0.56, 1.42, 2.23, 3.04, 3.85], True, True)
    c.corta((None, *PALCO))
    for sua in [False, True]:
        c = k.cena(vira if sua else inicio, fim if sua else vira).montar("do-seu-jeito")
        k.gesto("helena", c.de + 0.2, "bracos-abertos" if sua else "apresentar", 1.15)
        praia(c, t, sua)
    c = k.cena(fim, None, elenco=("helena", DEBINHA, DEDE))
    c.plano("conjunto", "helena", atores=[("helena", 960, 78, 1.16)])
    for pessoa, d in [("helena", 0.15), (DEBINHA, 0.42), (DEDE, 0.29)]:
        k.gesto(pessoa, fim + d, "comemorar", 1.86)
        k.gesto(pessoa, fim + d, "cara-feliz", 2.01)
    k.r["situacoes"] = [
        dict(acao="testar depois de mudar o lugar", ilustracao="cena-praia-2")
    ]
    k.fechar(ID + "6")


if __name__ == "__main__":
    for n in sys.argv[1] if len(sys.argv) > 1 else "123456":
        globals()["parte" + n]()
