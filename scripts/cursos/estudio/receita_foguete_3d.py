"""O foguete na mesa 3D. Aula 1 (partes 1 a 4) e aula 2 (5 a 6)."""

import json
import sys

import receita_cade_passaro as P
import receita_robo_explorador as R
from arte_explorador import MEDIDAS
from arte_foguete_3d import ponto
from receita_cena_viva import quadro
from receita_trilha import RAIZ
from relogio_da_fala import Relogio

CURSO, ID = "o-foguete-na-mesa-3d-", "criacao-de-jogos-explorador-a07-p0"
M = json.loads(MEDIDAS.read_text(encoding="utf8"))[CURSO[:-1]]
R.M, R.CURSO = P.M, P.CURSO = M, CURSO
DEBINHA = P.DEBINHA
TEMPOS = json.loads((RAIZ / "scripts/cursos/estudio/foguete-3d-tempos.json").read_text(encoding="utf8"))


MARCAS_ZAPPY = [[0,0],[.41,.62],[.78,.64],[.85,.729],[.99,1.32],[1.33,1.36],[1.96,2.035],[2.32,2.32]]
FALA = "Voar é comigo mesmo!"
R.ORDEM.insert(R.ORDEM.index("halo"), "premio")
R.ORDEM[2:2] = ["bancada", "pacote", "meta", "aviao", "helice"]
VEZ = "agora é a sua vez"
AJUSTE = {}


def relogio(n, fala=None, quem="zappy"):
    return Relogio(
        "foguete-3d-tempos.json",
        n,
        R.CENAS[ID + str(n)],
        fala,
        AJUSTE.get(n),
        quem,
        MARCAS_ZAPPY if n == 1 else None,
    )


class Mesa(P.Mesa):
    def montar(self, parte):
        self.lisa()
        self.peca("moldura", "robo-moldura", *self.p(-20, -20), self.e)
        self.parte("base", "base-" + parte)
        self.parte("selo", "selo-rodando")
        self.parte("palco", "palco")
        return self


class Clipe(P.ClipePassaro):
    def cena(self, de, ate, antes=None, elenco=("helena",)):
        c = Mesa(self, len(self.cenas) + 1, de, ate, True, antes, elenco)
        self.cenas.append(c)
        return c

    def fechar(self, nome):
        if int(nome[-1]) in AJUSTE:
            self.r["tratamentoVoz"] = AJUSTE[int(nome[-1])]
        R.ClipeRobo.fechar(self, nome)
        if not nome.endswith("1"):
            self.emendar(("mao", "contorno", "halo", "gaveta", "ator", "toque"))
            P.salvar_json(RAIZ / f"art/aulas/receitas/{self.pasta}/{nome}.json", self.r)


def xy(nome):
    return M[CURSO + nome][:2]


def tela(pronto):
    x, y, s = M["cena-pronta" if pronto else "cena"]
    if pronto:
        a, b = xy("pronto")
        return 670 + (x - a) * 1.78, 155 + (y - b) * 1.78, s * 1.78
    return x, y, s


def alvo(col, lin=2, niv=0, dy=0, pronto=False):
    x, y, s = tela(pronto)
    a, b = ponto(col, lin, niv)
    return x + a * s, y + (b + dy) * s


SAIDA = (0, 2, 0)
ALTO = (0, 2, 2)
TOPO = (4, 2, 2)
CHAO = (4, 2, 0)
FRENTE = (4, 3, 0)
ROTA = [(0, 2, 1), ALTO, *[(i, 2, 2) for i in range(1, 5)], (4, 2, 1), CHAO, FRENTE]


def jogo(c, em=None, passos=0, pronto=False, de=None, ate=None, inicio=SAIDA, linha=2, festa=False):
    x, y, s = tela(pronto)
    if pronto:
        c.peca("grande-inicial" if c.n == 3 else "palco-pronto", CURSO + "pronto", 670, 155, 1.78, de, ate, seca=True)
    else:
        x, y = c.p(x, y)
        s *= c.e
    seq = str(len(c.ids))

    def pos(local, dx, dy):
        a, b = ponto(*local)
        return x + (a + dx) * s, y + (b + dy) * s

    def por(nome, arte, local, dx, dy, move=None, desde=de, esc=1):
        c.peca(
            nome + seq,
            "voo-" + arte,
            *pos(local, dx, dy),
            s * esc,
            desde,
            ate,
            seca=True,
            **({"mover": move} if move else {}),
        )

    c.peca(("cena-inicial" if c.n == 3 else "cena-mesa") + seq, "voo-mesa", x, y, s, de, ate, seca=True)
    fim = em + passos * 0.36 if em is not None else None
    toca = passos > 0 and ROTA[passos - 1] == (4, linha, 0)

    def percurso(dx, dy, sombra=False):
        return [
            R.mov(
                em + i * 0.36, pos((a, b, 0 if sombra else h), dx - (36 if toca and i == passos - 1 else 0), dy), 0.36
            )
            for i, (a, b, h) in enumerate(ROTA[:passos])
            if not sombra or h == 2 and a > 0 or i == passos - 1 and toca
        ]

    if inicio == SAIDA:
        por("ator-base", "casa", SAIDA, -91, -47)
    por("ator-sombra", "sombra", (*inicio[:2], 0), -43, -11, percurso(-43, -11, True))
    for i in range(2, min(6, passos)):
        por("ator-bolinha" + str(i), "rastro", (i - 2, 2, 0), -10, 4, desde=em + 0.36 * (i + 0.76))
    por("ator-cao", "cachorro", (2, 2, 0), -49, -93, esc=0.94)
    por(
        "ator-estrela",
        "estrela",
        (4, linha, 0),
        -51,
        -94,
        [R.mov(fim - 0.36, pos((4, linha, 0), -15, -94), 0.36)] if toca else None,
        esc=0.95,
    )
    por("ator-foguete", "foguete", inicio, -51, -104, percurso(-51, -104))
    if toca and festa:
        c.k.som(fim, "palma-do-jogo", 0.54)
        c.peca(
            "premio" + seq,
            "voo-estrela",
            *pos((2.5, 1.5, 0), -139, -192),
            2.5 * s,
            fim,
            min(ate or 999, fim + 0.62),
            seca=True,
        )
        if pronto:
            luz = c.peca(
                "halo-placar", "estrela-acesa", 670 + 479 * 1.78, 155 + 28 * 1.78, 1.78 * 44 / 48, fim, ate, seca=True
            )
            luz["arte"] = "faisca-cv-estrela-acesa"
    return fim


AJUSTE[1] = {
    "sha256": "bd73529c8cae4bc1c2b0fbe688b45ab9e73f7d8cb60bf6e44b7c865911c94e4d",
    "tempos": [[0, 0], [0.24, 0.015], [0.63, 0.61], [1.6, 1.6], [3.51, 3.53], [3.73, 3.73], [5.42, 5.42], [6, 6]],
}


def parte1():
    t = relogio(1, FALA)
    entra, perto, promessa, chamada, sala = (
        t.i("o zappy", -0.09),
        t.i("voar é", -0.05),
        t.i("você vai", -0.13),
        t.i("vamos começar", -0.06),
        t.p("vamos começar"),
    )
    k = Clipe(
        {
            "id": "zappy",
            "x": 1190,
            "y": 120,
            "escala": 1.1,
            "de": round(entra - 0.35, 3),
            "ate": round(promessa + 0.32, 3),
        },
        {"id": DEBINHA, "x": 293, "y": 178, "escala": 1.14, "de": round(chamada - 0.43, 3)},
    )
    k.r["dialogos"] = [{"ator": "zappy", "fala": FALA, "tomada": TEMPOS["zappy"]["tomada"],"retiming":MARCAS_ZAPPY}]
    k.oi(entra)
    c = k.cena(entra, promessa, elenco=("helena", "zappy"))
    c.plano("conjunto", "zappy", ate=perto, atores=[("helena", 640, 70, 1.3)])
    c.plano("proximo", "zappy", *quadro(k, 1090, 400, 1240), de=perto, atores=[("helena", 640, 70, 1.3)])
    k.gesto("helena", round(entra + 0.27, 3), "apontar-d", 1.05, "zappy")
    k.gesto("helena", round(perto + 0.35, 3), "olhar", 1.7, "zappy")
    c = k.cena(promessa, chamada)

    jogo(c, t.i("a voar"), 8, True, festa=True)
    c.plano("conjunto", "helena")
    k.gesto("helena", promessa + 0.2, "apresentar", 1.86)
    c = k.cena(chamada, sala)
    c.plano("medio-da-professora", "helena", 1.97, 960, 324, atores=[("helena", 960, 53, 1.16)])
    k.gesto("helena", chamada + 0.1, "bracos-abertos", 0.61)
    volta = t.i("no jogo", -0.04)
    c = k.cena(sala, volta, antes=chamada, elenco=(DEBINHA,))
    c.lisa()
    c.peca("bancada", "voo-bancada", 535, 736, bordaLivre=True)
    c.peca("pacote", "voo-caixa", 972, 519)
    c.peca("meta", "voo-meta", 1547, 537)
    c.peca("halo-bandeira", "voo-foco-meta", 1538, 517, de=t.i("até a bandeirinha", 0, 1), ate=t.i("só que"), seca=True)
    c.peca("halo-caixa", "voo-foco-caixa", 958, 505, de=t.i("tem uma caixa"), ate=t.i("por onde o avião"), seca=True)
    sobe, passa, desce = t.i("ele sobe"), t.i("depois passa"), t.i("desce até")
    for nome, dx, dy in [("aviao", 0, 0), ("helice", 199, 24)]:
        c.peca(
            nome,
            "voo-" + nome,
            580 + dx,
            583 + dy,
            mover=[
                R.mov(h, (x + dx, y + dy), d)
                for h, x, y, d in [(sobe, 580, 228, 0.73), (passa, 1334, 228, 1.58), (desce, 1334, 580, 1.02)]
            ],
        )
    for n, x, y, quando in [("sobe", 663, 338, sobe), ("anda", 792, 274, passa), ("desce", 1431, 338, desce)]:
        c.peca("seta-" + n, "voo-" + n, x, y, de=quando + 0.29, seca=True, frente=False)
        k.som(quando + 0.09, "tecido", 0.29)
    k.gesto(DEBINHA, sala + 0.27, "apresentar", 1.53)
    k.gesto(DEBINHA, t.i("só que", 0.25), "cara-surpresa", 1.42)
    k.gesto(DEBINHA, t.i("por onde o avião", 0.25), "pensar", 1.94)
    k.gesto(DEBINHA, t.i("por cima da caixa", 0.33, 1), "apresentar", 1.68, junto=True)
    k.gesto(DEBINHA, sobe + 0.02, "apresentar", 4.91)
    k.gesto(DEBINHA, desce + 0.25, "cara-feliz", 1.26)
    c.plano("conjunto", DEBINHA, ate=t.i("só que"))
    c.plano("proximo", "pacote", *quadro(k, 1130, 632, 1440), de=t.i("só que"), ate=t.i("por onde o avião"))
    c.plano("conjunto", DEBINHA, de=t.i("por onde o avião"), ate=sobe - 0.22)
    c.plano("proximo", "aviao", *quadro(k, 1130, 496, 1470), de=sobe - 0.22)
    for plano in c.planos:
        if plano["plano"] == "proximo":
            plano["compor"].append({"ids": [DEBINHA], "ocultar": True, "firme": True})
    c = k.cena(volta, None)
    c.lisa()
    em = t.f("bandeira verde", -0.16)
    zoom = t.i("toque na bandeira", -0.25)
    jogo(c, em + 0.93, 8, True, festa=True)
    x, y, *_ = M[CURSO + "pronto-rodar"]
    a, b = xy("pronto")
    x, y = 670 + (x - a + 37) * 1.78, 155 + (y - b + 37) * 1.78
    c.peca("contorno-bandeira", "contorno-redondo", x - 84, y - 84, 1.4, em - 1.18, em, seca=True)
    c.mao(
        em - 0.69,
        (em, (x, y), True, 0.55),
        *[
            (round(em + 0.93 + 0.36 * (i + 1), 3), alvo(*casa, dy=12, pronto=True), False, 0.35)
            for i, casa in enumerate(ROTA[:8])
        ],
        sai=em + 3.91,
        id="mao-joga",
        fora=(1420, 1130),
    )
    c.plano("conjunto", "helena", ate=zoom)
    c.plano("proximo", "palco-pronto", *quadro(k, 1210, 519, 1400), de=zoom)
    k.gesto("helena", volta + 0.2, "apresentar", 1.77)
    k.r["situacoes"] = [
        {"acao": "avião sobre a caixa", "ilustracao": "aviao-5"},
        {"acao": "voo até a estrela", "ilustracao": "palco-pronto-6"},
    ]
    k.fechar(ID + "1")


def foco(c, tipo, lugar, de, ate=None):
    x, y = xy(lugar) if isinstance(lugar, str) else lugar
    c.peca(
        "contorno-" + tipo + str(len(c.ids)),
        "voo-foco-" + tipo,
        *c.p(x - 14, y - 14),
        c.e,
        round(de, 3),
        None if ate is None else round(ate, 3),
        seca=True,
    )


def pega(c, nome, tipo, arte, toque, desde, ate=None, lugar=None, destaque=None):
    x, y = xy("pega-" + nome)
    destino = lugar or xy(arte)
    if destaque:
        foco(c, tipo, (x, y), desde, destaque[0])
        foco(c, tipo, (x, y), destaque[1], toque)
    else:
        foco(c, tipo, (x, y), desde, toque)
    if nome.startswith(("quatro-", "extra-", "nota-")):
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
    c.peca("bloco-" + nome, CURSO + arte, *c.p(*destino), c.e, round(toque + 0.69, 3), ate, seca=True)


def mostra(c, arte, x, y, de=None, ate=None):
    c.peca("bloco-fixo" + str(len(c.ids)), CURSO + arte, *c.p(x, y), c.e, de, ate, seca=True)


def menu(c, nome, indice, inicio, entra, sai):
    campo = "campo-" + nome
    item = "item-" + nome + "-" + str(indice)
    foco(c, "campo", campo, inicio, entra)
    c.toca(entra, *c.centro(campo), fica=0.1, leva=min(0.6, entra - inicio))
    c.parte("menu-" + nome, "menu-" + nome, de=entra, ate=sai)
    foco(c, "alvo" if nome in ("ate", "outro", "muda", "lugar", "festa") else "item", item, entra + 0.11, sai)
    c.toca(sai, *c.centro(item), fica=0.12, leva=min(0.59, sai - entra - 0.18))


PALCO = (1065, 390, 619)
CAMPO = (403, 298, 694)
MOVER = (329, 229, 614)
COMECA = "bloco-um-0-sz-frame-cv-comecar"
ANDAR = "bloco-um-1-sz-cv-andar"
ALTA = "bloco-alto-1-sz-cv-andar"
SOBE = "bloco-alto2-1-sz-cv-andar"
ANDA = "bloco-dois-2-sz-cv-andar"
QUATRO = "bloco-direita-2-sz-cv-andar"
ULT = "bloco-tres-3-sz-cv-andar"
BAIXA = "bloco-baixo-3-sz-cv-andar"
DESCE = "bloco-baixo2-3-sz-cv-andar"


def duas(n, mostra_parte):
    k = Clipe()
    t = relogio(n)
    vira = t.i(VEZ, -0.08)
    for sua in [False, True]:
        c = k.cena(vira if sua else None, None if sua else vira).montar("passo-" + str(n - 1))
        if sua:
            k.gesto("helena", vira + 0.23, "apresentar", 1.17, junto=True)
        mostra_parte(c, t, sua)
    k.gesto("helena", 0.21, "apresentar", 1.34)
    k.r["situacoes"] = [
        {"acao": "testar o voo", "ilustracao": next(x["id"] for x in k.r["pecas"] if x["id"].startswith("palco-"))}
    ]
    k.fechar(ID + str(n))


def direcoes(c, t):
    comeca = t.i("imagine que")
    fim = t.i("eu escolho a de subir", -0.07)
    foco(c, "setas", "item-alturas-1", t.i("estas quatro"), t.i("direita", -0.12))
    foco(c, "altura", "item-alturas-4", t.i("agora olhe"), t.i("esta faz", -0.17, 1))
    # Um exemplo central para a seta esquerda não levar o foguete para fora da mesa.
    jogo(c, de=comeca, ate=fim, inicio=(2, 1, 0))
    jogo(c, ate=comeca)
    x, y = alvo(2, 1)
    for i, (palavra, nome, dx, dy, ate) in enumerate(
        [
            ("direita", "direita", 126, 62, "esquerda"),
            ("esquerda", "esquerda", -126, -62, "frente"),
            ("frente", "frente", -126, 62, "e trás"),
            ("e trás", "tras", 126, -62, "agora olhe"),
            ("esta faz", "subir", 0, -85, "e esta faz"),
            ("e esta faz", "descer", 0, 85, "eu escolho a de subir"),
        ]
    ):
        a = t.i(palavra, -0.06, 1)
        b = t.i(ate, -0.11, 1)
        foco(c, "item", "item-alturas-" + str(i), a, b)
        c.peca("halo-seta-" + nome, "voo-" + nome, *c.p(x + min(dx, 0) - 24, y + min(dy, 0) - 24), c.e, a, b, seca=True)
    return fim


def verifica(c, t):
    _, x, y, w, d = c.verifica(t)
    return t.i("verificar projeto"), x, y, w, d


def subida(c, t, sua):
    v = 2 if sua else 1
    planos = [(c.de, "H")]
    if not sua:
        for col, quem in [(0, "o foguete"), (2, "o cachorro"), (4, "a estrela")]:
            at = t.i(quem, -0.05, 1)
            c.anel(*alvo(col, dy=-46), 0.60, at, at + 0.89)
        planos.extend([(t.i("em cima dela"), *PALCO), (t.i("então primeiro"), "H")])
    ini = t.i("escolha o foguete" if sua else "eu toco no foguete")
    aponta = t.f("embaixo do palco", -0.2, v)
    c.foco("personagem", "personagem-foguete", ini, aponta)
    c.toca(aponta, *c.centro("personagem-foguete"))
    c.parte("arrumacao-foguete", "arrumacao-foguete", de=aponta)
    a = t.i("gaveta amarela", -0.27, v)
    b = t.f("a da bandeira", -0.23, v)
    d = t.f("começar", -0.05, v)
    c.abre("quando", b, a, d)
    pega(c, "um-0", "inicio", COMECA, d, b + 0.08)
    e = t.i("gaveta azul", -0.31, v)
    f = t.f("a da seta", -0.16, v)
    g = t.f("toque no andar" if sua else "toco no andar", -0.07)
    c.abre("mover", f, e, g)
    at = t.i("toque na seta do" if sua else "eu toco na seta")
    seta = t.f("seta do andar" if sua else "seta do bloco", -0.08)
    sobe = t.f("escolha a seta de subir" if sua else "eu escolho a de subir", -0.11)
    pega(c, "um-1", "andar", ANDAR, g, f + 0.07, sobe)
    foco(c, "campo", "campo-alturas", at, seta)
    c.toca(seta, *c.centro("campo-alturas"), fica=0.05)
    c.parte("menu-alturas", "menu-alturas", de=seta, ate=sobe)
    foco(c, "item", "item-alturas-4", seta + 0.08 if sua else t.i("eu escolho a de subir"), sobe)
    c.toca(sobe, *c.centro("item-alturas-4"), fica=0.11)
    planos.extend([(ini, 1058, 593, 558), (a, *MOVER), (e, *MOVER)])
    if not sua:
        planos.extend(
            [
                (t.i("agora vem"), "H"),
                (at, *CAMPO),
                (seta + 0.06, 383, 416, 698),
                (t.i("imagine que"), 746, 415, 1032),
                (t.i("agora olhe"), 391, 421, 667),
                (t.i("com elas"), 746, 415, 1032),
                (t.i("eu escolho a de subir", -0.12), 375, 406, 719),
            ]
        )
    else:
        planos.append((at, 377, 409, 728))
    num = t.f("toque no número" if sua else "eu toco nele", -0.09)
    dois = t.f("escolha o dois" if sua else "escolho o dois", -0.13)
    c.parte("bloco-alta", ALTA, de=sobe, ate=dois)
    menu(c, "sobe", 1, t.i("agora toque no número" if sua else "o número diz"), num, dois)
    c.parte("bloco-sobe", SOBE, de=dois)
    planos.append((t.i("agora toque no número" if sua else "o número diz"), 421, 293, 654))
    verde = t.i("aperte rodar" if sua else "eu aperto rodar", 0.08)
    roda = t.f("o botão verde" if sua else "em cima do jogo", -0.15, v)
    c.roda(roda, verde)
    jogo(c, roda + 0.09, 2, de=None if sua else direcoes(c, t))
    if not sua:
        planos.extend(
            [(t.i("só com essa subida", -0.07), *PALCO), (t.i("eu aperto rodar"), *PALCO), (t.i("falta fazer"), "H")]
        )
        c.anel(*alvo(4, dy=-41), 0.61, t.i("só com essa subida"), t.i("só com essa subida") + 2.88)
        c.anel(*alvo(0), 0.71, t.i("mas continua"), t.i("a estrela ainda"))
        c.anel(*alvo(4, dy=-41), 0.61, t.i("a estrela ainda"), t.i("falta fazer"))
    else:
        c.anel(*alvo(0, 2, 2, -52), 0.62, t.i("o foguete subiu"), t.i("toque em verificar"))
        planos.extend([(verde, *PALCO), verifica(c, t)])
    c.corta(*planos)


AJUSTE[2] = {
    "sha256": "98ea21aac987a66f6f06618ace76f2d0f3c29be4b69cbb6b2a620d3fc8b3d836",
    "tempos": [
        [0, 0],
        [43.5, 43.5],
        [44.44, 44.59],
        [44.93, 44.94],
        [46.11, 46.11],
        [46.69, 46.82],
        [46.76, 47.24],
        [47.32, 47.32],
        [74.55, 74.55],
        [75.29, 74.77],
        [75.37, 75.46],
        [75.44, 75.99],
        [76.45, 76.45],
        [108.96, 108.96],
        [109.38, 109.54],
        [109.41, 109.91],
        [110.32, 110.32],
        [110.8, 110.97],
        [110.88, 111.43],
        [111.64, 111.64],
    ],
}


def parte2():
    duas(2, subida)


def casas(c, t, sua, ate):
    ts = (
        [t.i("conte as casas", 0.72 + i * 1.02) for i in range(4)]
        if sua
        else [t.i("uma"), t.i("duas", 0, 3), t.i("três"), t.i("quatro", 0, 1)]
    )
    dedo = []
    for col, em in enumerate(ts, 1):
        x, y = alvo(col)
        c.peca(
            "casa-" + str(col), "voo-casa", *c.p(x - 91 * 0.47627, y - 47 * 0.47627), 0.47627 * c.e, em, ate, seca=True
        )
        c.peca(
            "halo-numero" + str(col), "robo-numero-" + str(col), *c.p(x - 39.34, y - 88), c.e * 0.84, em, ate, seca=True
        )
        c.k.som(em, "clique", 0.21)
        dedo.append((em, x, y + 7, False, 0.48))
    c.dedo(dedo, ts[-1] + 0.55, id="mao-conta", entra=ts[0] - 0.56, fora=(1480, 1040))


def mais(c, t, sua, nome, arte, ate):
    v = 2 if sua else 1
    a = t.i("gaveta azul", -0.28, v)
    b = t.f("a da seta", -0.2, v)
    d = t.f("toque no andar" if sua else "toco no andar", -0.06)
    c.abre("mover", b, a, d)
    pega(c, nome, "andar", arte, d, b + 0.09, ate)
    return a, d


def rodar(c, t, sua, n):
    a = t.i("aperte rodar" if sua else "vou apertar rodar", -0.05)
    play = t.f("o botão verde" if sua else "apertar rodar", -0.09)
    c.roda(play, a)
    cols = 4
    c.anel(
        *alvo(cols, 2, 2 if n == 3 else 0, -46),
        0.81,
        play + (3.62 if n == 3 else 4.14),
        t.i("toque em verificar") if sua else t.i("as bolinhas") if n == 3 else t.i(VEZ, -0.14),
    )
    return a, play


def travessia(c, t, sua):
    planos = [(c.de, "H")]
    for arte in [COMECA, SOBE]:
        c.parte(arte, arte)
    quando = t.f("escolha o quatro" if sua else "escolho o quatro", -0.12)
    a, d = mais(c, t, sua, "dois-2", ANDA, quando)
    v = 2 if sua else 1
    volta = t.f("que volta", -0.13, v)
    branco = t.i("toque em começo" if sua else "eu toco em começo")
    c.anel(*c.centro("botao-comeco"), 0.74, branco, volta)
    c.toca(volta, *c.centro("botao-comeco"))
    if not sua:
        planos.append((t.i("o foguete sobe", -0.05), *PALCO))
    planos.extend([(a, *MOVER), (d + 0.05, 362, 246, 675, 0.47)])
    if not sua:
        seta = t.i("olha a seta")
        foco(c, "campo", (321, 301), seta, t.i("falta saber"))
        x, y = alvo(0, 2, 2)
        for i in range(3):
            c.peca(
                "halo-seta" + str(i),
                "voo-direita",
                *c.p(x + 16 + i * 46, y - 23 + i * 22),
                0.43 * c.e,
                t.i("ela aponta", i * 0.27),
                t.i("falta saber"),
                seca=True,
            )
        planos.extend([(t.i("ela aponta"), 769, 348, 1015), (t.i("falta saber"), "H")])
    planos.append((branco, *PALCO))
    q = t.i("toque no número" if sua else "eu toco no número", -0.11)
    campo = t.f("do segundo andar" if sua else "deste bloco", -0.19)
    menu(c, "passos", 3, q, campo, quando)
    c.parte("bloco-quatro", QUATRO, de=quando)
    if not sua:
        c.anel(*alvo(0), 0.66, t.i("a casa do foguete"), t.i("a gente começa"))
    casas(c, t, sua, q - 0.11)
    planos.append((q, 402, 391, 678))
    verde, play = rodar(c, t, sua, 3)
    jogo(c, None if sua else t.i("sobe duas"), 0 if sua else 2, inicio=ALTO if sua else SAIDA, ate=volta)
    jogo(c, play + 0.1, 6, de=volta)
    planos.append((verde, *PALCO))
    if sua:
        planos.append(verifica(c, t))
    else:
        for i in range(4):
            h = t.i("bolinhas brancas", 0.48 + i * 0.53)
            c.anel(*alvo(i, dy=14), 0.27, h, h + 0.48)
    c.corta(*planos)


AJUSTE[3] = {
    "sha256": "dd4bfc9b548c5d5cc8f9513f3cbadda85c50ac360b38eab6eedebe6d28ffaa87",
    "tempos": [
        [0, 0],
        [33.12, 33.12],
        [33.53, 34.1],
        [34.57, 34.39],
        [34.63, 34.63],
        [35.54, 35.54],
        [35.96, 36.13],
        [36.41, 36.41],
        [45.11, 45.11],
        [45.57, 45.74],
        [45.99, 45.99],
        [72.09, 72.09],
        [72.42, 72.67],
        [72.98, 72.98],
        [74.34, 74.34],
        [74.71, 75.06],
        [75.37, 75.37],
    ],
}


def parte3():
    duas(3, travessia)


def pouso(c, t, sua):
    planos = [(c.de, "H")]
    for i, arte in enumerate([COMECA, SOBE, QUATRO]):
        mostra(c, arte, 127, [103, 184, 269][i])
    if not sua:
        observa = t.i("olha o espaço", -0.53)
        planos.extend(
            [(t.i("subiu duas"), *PALCO), (t.i("ele subiu dois"), 348, 245, 611), (t.i("dois também", 0.06), "H")]
        )
        c.anel(*alvo(4, 2, 1, -47), 0.36, observa, t.i("ele subiu dois", -0.23))
        foco(c, "medio", (128, 185), t.i("ele subiu dois"), t.i("dois também", 0.05))
    seta = t.f("toque na seta do último bloco" if sua else "toco na seta", -0.09)
    desce = t.f("escolha a seta de descer" if sua else "escolho a de descer", -0.1)
    a, d = mais(c, t, sua, "tres-3", ULT, desce)
    planos.extend([(a, *MOVER), (d + 0.06, 336, 325, 760, 0.64)])
    seta0 = t.i("toque na seta do" if sua else "toco na seta")
    planos.append((seta0, 349, 535, 881))
    menu(c, "volta", 5, seta0, seta, desce)
    campo = t.f("toque no número dele" if sua else "toco no número", -0.13)
    dois = t.f("escolha o dois" if sua else "escolho o dois", -0.09)
    c.parte("bloco-baixa", BAIXA, de=desce, ate=dois)
    num = t.i("agora toque no número dele" if sua else "toco no número")
    planos.append((num, 426, 432, 687))
    menu(c, "desce", 1, num, campo, dois)
    c.parte("bloco-baixo2", DESCE, de=dois)
    if not sua:
        planos.append((t.i("olha a nossa fila"), 346, 280, 662))
        marcas = [t.i(w) for w in ["primeiro o foguete", "depois ele", "e no fim", "vou apertar rodar"]]
        for i in range(3):
            foco(c, "largo" if i == 1 else "medio", (128, 185 + i * 85), marcas[i], marcas[i + 1] - 0.09)
    verde, play = rodar(c, t, sua, 4)
    jogo(c, inicio=TOPO, ate=play)
    jogo(c, play + 0.06, 8, de=play)
    planos.append((verde, *PALCO))
    if sua:
        planos.append(verifica(c, t))
    c.corta(*planos)


AJUSTE[4] = {
    "sha256": "60d16895ec9ea8e1dd20762dac6ed7dff9a0fda0484b654ab062a0df71c2f6e8",
    "tempos": [
        [0, 0],
        [59.01, 59.01],
        [59.46, 59.56],
        [59.49, 59.94],
        [60.32, 60.37],
        [60.41, 60.41],
        [61.44, 61.48],
        [61.98, 61.81],
        [62.25, 62.25],
    ],
}


def parte4():
    duas(4, pouso)


if __name__ == "__main__":
    for n in sys.argv[1] if len(sys.argv) > 1 else "1234":
        globals()["parte" + n]()
