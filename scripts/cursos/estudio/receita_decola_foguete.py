"""Decola, foguete! Uma aula por vez. Partes 1234 e 567."""

import json
import sys
import receita_cade_passaro as P
import receita_robo_explorador as R
from receita_trilha import RAIZ
from receita_cena_viva import quadro
from arte_cena_viva import CASA
from arte_explorador import MEDIDAS
from relogio_da_fala import Relogio

CURSO, ID = "decola-foguete-", "criacao-de-jogos-explorador-a05-p0"
M = json.loads(MEDIDAS.read_text(encoding="utf8"))[CURSO[:-1]]
R.M, R.CURSO = P.M, P.CURSO = M, CURSO
DEDE, DEBINHA = P.DEDE, P.DEBINHA
TEMPOS = json.loads((RAIZ / "scripts/cursos/estudio/decola-foguete-tempos.json").read_text(encoding="utf8"))

FALA = "No escuro, pode contar comigo!"
MARCA = [
    [0, 0],
    [0.88, 0.92],
    [1.59, 1.18],
    [1.6, 1.23],
    [1.62, 1.33],
    [1.68, 1.48],
    [1.83, 1.5],
    [1.85, 1.66],
    [1.86, 1.72],
    [1.87, 1.9],
    [1.9, 1.95],
    [2.1, 1.97],
    [2.12, 2.08],
    [2.14, 2.15],
    [2.46, 2.56],
    [2.88, 2.88],
]
AJUSTE = {}
POS = {"lampada": (1, 1), "passaro": (2, 3), "foguete": (4, 3)}
VEZ = "agora é a sua vez"


def relogio(n, fala=None, quem="zappy"):
    return Relogio(
        "decola-foguete-tempos.json",
        n,
        R.CENAS[ID + str(n)],
        fala,
        AJUSTE.get(n),
        quem,
        MARCA if n == 1 else MARCAS_B if n == 6 else None,
    )


class Mesa(P.Mesa):
    def montar(self, parte):
        self.lisa()
        self.peca("moldura", "robo-moldura", *self.p(-20, -20), self.e)
        if parte == "do-seu-jeito":
            self.peca("base", "decola-bancada", *self.p(0, 0), self.e, seca=True)
        else:
            self.parte("base", "base-" + parte)
        self.parte("selo", "selo-rodando")
        self.parte("palco", "palco-teste" if parte == "do-seu-jeito" else "palco")
        return self

    def noite(self, de=None, ate=None, escuro=False, feliz=False, passos=0, salta=False, pronto=False, teste=False):
        area = ("pronto" if pronto else "palco") + ("-teste" if teste else "")
        nome = "cena-" + area if teste else "cena-pronta" if pronto else "cena"
        x, y, s = M[nome]
        if pronto:
            bx, by = xy("pronto")
            x, y, s = 670 + (x - bx) * 1.78, 155 + (y - by) * 1.78, s * 1.78
        else:
            x, y = self.p(x, y)
            s *= self.e
        s = round(s, 5)
        tag = str(len(self.ids))
        self.peca("cena-noite" + tag, "cenario-noite", x, y, s, de, ate, seca=True)
        if escuro:
            self.peca("cena-escuro" + tag, "decola-sombra", x, y, s, de, ate, seca=True)
        self.onde = {}
        for quem, (i, j) in POS.items():
            u = x + CASA[0] * (i + 0.5) * s
            v = y + CASA[1] * (j + 0.5) * s
            self.onde[quem] = (u, v)
            arte = (
                "decola-" + quem + "-noite"
                if escuro
                else "decola-feliz"
                if feliz and quem == "passaro"
                else "ator-" + quem
            )
            ax, ay = u - 55 * s, v - 54 * s
            mov = []
            if quem == "passaro" and salta:
                n = max(1, round((ate - de) / 0.76))
                for q in range(n):
                    mov.extend(P.pula(self, de + (ate - de) * q / n, ax, ay, 70 * s))
            if quem == "foguete" and passos:
                em, casas = passos
                mov = [R.mov(em + 0.43 * q, (ax, ay - CASA[1] * (q + 1) * s), 0.4) for q in range(casas)]
            self.peca("ator-" + quem + tag, arte, ax, ay, s, de, ate, seca=True, **({"mover": mov} if mov else {}))
        return self

    def foco(self, arte, nome, de, ate=None):
        if arte == "gaveta":
            if getattr(self, "larga", False):
                x, y, w, _ = M[CURSO + nome]
                nome = (x + (w - 72) / 2, y)
            foco(self, arte, nome, de, ate)
        else:
            super().foco(arte, nome, de, ate)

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
        if nome.endswith(("2", "3", "4", "5", "6", "7")):
            self.emendar(("mao", "contorno", "halo", "gaveta", "ator", "toque"))
            if nome.endswith(("5", "6", "7")):
                # As duas demonstrações reutilizam os desenhos em instantes distintos.
                comum = ("menu", "gaveta", "arrumacao", "contorno", "bloco", "sai", "palco-teste")
                # Ao juntar as peças, termine a janela na troca de plano.
                # Sem isso, a margem de saída de 0,3 s invade a próxima mesa.
                for p in self.r["pecas"]:
                    if p["id"].startswith(comum):
                        cena = self.cenas[int(p["id"].rsplit("-", 1)[1]) - 1]
                        if cena.ate is not None and p.get("ate", 0) > cena.ate:
                            p["ate"] = round(cena.ate - 0.045, 3)
                        if p.get("de", 999) < (cena.de or -1) and p["id"].startswith("bloco-"):
                            p["de"] = cena.de
                self.emendar(comum, lambda p, cena: "mesa")
                livres = {p["id"] for p in self.r["pecas"] if p["id"].startswith(comum) and p.get("bordaLivre")}
                for plano in self.r["camera"]:
                    for v in plano.get("compor", []):
                        if v.get("ocultar"):
                            v["ids"] = [id for id in v["ids"] if id not in livres]
                    plano["compor"] = [v for v in plano.get("compor", []) if v["ids"]]
            if nome.endswith("7"):
                # Um corte não precisa esconder uma peça que nem existe naquele intervalo.
                por_id = {p["id"]: p for p in self.r["pecas"]}
                for plano in self.r["camera"]:
                    for v in plano["compor"]:
                        if v.get("ocultar"):
                            v["ids"] = [
                                id
                                for id in v["ids"]
                                if id not in por_id
                                or (
                                    por_id[id].get("de", -10) < plano.get("ate", 999) + 0.35
                                    and por_id[id].get("ate", 999) > plano.get("de", -10) - 0.35
                                )
                            ]
                    plano["compor"] = [v for v in plano["compor"] if v["ids"]]

            P.salvar_json(RAIZ / f"art/aulas/receitas/{self.pasta}/{nome}.json", self.r)


def xy(nome):
    return M[CURSO + nome][:2]


def foco(c, tipo, lugar, de, ate=None):
    x, y = xy(lugar) if isinstance(lugar, str) else lugar
    c.peca(
        "contorno-" + tipo + str(len(c.ids)),
        "decola-foco-" + tipo,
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
    if nome.startswith("tres-"):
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


def demonstrar(c, luz, voo, verde=None, tentativa=None):
    x, y, e = 670, 155, 1.78
    if verde:
        c.peca("palco-espera", CURSO + "pronto", x, y, e, ate=verde, seca=True)
        c.noite(ate=verde, pronto=True)
        c.peca(
            "contorno-bandeira",
            "contorno-redondo",
            x + 56 * e - 84,
            y + 50 * e - 84,
            1.4,
            verde - 1.13,
            verde,
            seca=True,
        )
    c.peca("palco-pronto", CURSO + "pronto-teste", x, y, e, verde, seca=True)
    c.noite(verde or c.de, luz, True, salta=True, pronto=True, teste=True)
    c.noite(luz, feliz=True, passos=(voo, 3), pronto=True, teste=True)
    c.peca("halo-acendeu", "decola-sim", x + 167 * e, y + 111 * e, e, luz, seca=True)
    dedos = []
    if verde:
        dedos.extend([(verde, (x + 59 * e, y + 56 * e), True, 0.56), (tentativa, c.onde["foguete"], True, 0.55)])
    dedos.extend([(luz, c.onde["lampada"], True, 0.51), (voo, c.onde["foguete"], True, 0.54)])
    c.mao(round(dedos[0][0] - 0.66, 3), *dedos, sai=voo + 0.21, id="mao-joga", fora=(1570, 1130))


AJUSTE[1] = dict(
    sha256="148fe47ee58fa111f4f665127b759808a0bb6cc6ce4d59269408b02e2cf14efb",
    tempos=[
        [0, 0],
        [0.22, 0.04],
        [0.48, 0.46],
        [1.58, 1.58],
        [16.83, 16.83],
        [16.94, 17.17],
        [17.15, 17.41],
        [17.72, 17.72],
        [41.08, 41.08],
        [41.6, 41.45],
        [42.25, 42.27],
        [42.48, 42.76],
        [43.12, 43.11],
        [43.5, 43.54],
        [43.68, 44.12],
        [43.71, 44.33],
        [43.94, 44.52],
        [44.49, 44.55],
        [44.91, 44.91],
    ],
)


def parte1():
    t = relogio(1, FALA)
    entra, perto, promessa, chamada, sala = (
        t.i("o zappy", -0.09),
        t.i("no escuro", -0.05),
        t.i("você vai", -0.13),
        t.i("vamos começar", -0.06),
        t.p("vamos começar"),
    )
    k = Clipe(
        dict(id="zappy", x=1190, y=120, escala=1.1, de=round(entra - 0.35, 3), ate=round(promessa + 0.32, 3)),
        dict(id=DEDE, x=736, y=252, escala=1.07, de=round(chamada - 0.43, 3)),
        dict(id=DEBINHA, x=355, y=294, escala=1.02, de=round(chamada - 0.43, 3)),
    )
    k.r["dialogos"] = [dict(ator="zappy", fala=FALA, tomada=TEMPOS["zappy"]["tomada"], retiming=MARCA)]
    k.oi(entra)
    c = k.cena(entra, promessa, elenco=("helena", "zappy"))
    c.plano("conjunto", "zappy", ate=perto, atores=[("helena", 640, 70, 1.3)])
    c.plano("proximo", "zappy", *quadro(k, 1090, 400, 1240), de=perto, atores=[("helena", 640, 70, 1.3)])
    k.gesto("helena", round(entra + 0.27, 3), "apontar-d", 1.05, "zappy")
    k.gesto("helena", round(perto + 0.35, 3), "olhar", 1.7, "zappy")
    c = k.cena(promessa, chamada)
    demonstrar(c, t.i("se a luz", -0.65), t.i("estiver", -0.43))
    c.plano("conjunto", "helena")
    k.gesto("helena", promessa + 0.3, "apresentar", 1.68)
    c = k.cena(chamada, sala)
    c.plano("medio-da-professora", "helena", 1.97, 960, 324, atores=[("helena", 960, 53, 1.16)])
    k.gesto("helena", chamada + 0.14, "bracos-abertos", 0.61)
    jogo = t.i("o foguete também", -0.08)
    urso = t.i("agora chegou", -0.1)
    abriu = t.i("a porta abre", 0.5)
    voltou = t.i("olha o dedé", -0.14)
    novo = t.i("e pode entrar", -0.06)
    c = k.cena(sala, jogo, antes=chamada, elenco=(DEDE, DEBINHA))
    c.peca("fundo", "decola-clube", 0, 0, fundoIntegral=True, frente=False)
    c.peca("plaquinha-porta", "decola-porta", 1170, 171, ate=abriu, seca=True, frente=False)
    c.peca("plaquinha-fechada", "decola-porta", 1170, 171, de=urso, ate=novo, seca=True, frente=False)
    c.peca("halo-cracha", "decola-cracha", 685, 574, 0.63, ate=abriu, seca=True)
    c.peca("halo-entrou", "decola-cracha", 1377, 561, 0.51, abriu, urso, seca=True)
    c.peca(
        "ator-urso",
        "decola-urso-espera",
        557,
        500,
        0.94,
        urso,
        voltou + 1.39,
        seca=True,
        mover=[R.mov(urso + 0.13, (731, 488), 0.91, 32)],
    )
    c.peca(
        "ator-feliz",
        "decola-urso-feliz",
        731,
        488,
        0.94,
        voltou + 1.39,
        seca=True,
        mover=[R.mov(novo, (1268, 432), 0.91, 66)],
    )
    c.peca(
        "halo-presente",
        "decola-cracha",
        526,
        559,
        0.54,
        voltou + 0.55,
        seca=True,
        mover=[R.mov(voltou + 0.68, (837, 755), 0.73, 82), R.mov(novo, (1374, 699), 0.91, 66)],
    )
    k.gesto(DEBINHA, sala + 0.4, "apresentar", 1.6)
    k.gesto(DEBINHA, t.i("você está", -0.26), "apontar-d", 1.36, "halo-cracha-5")
    k.gesto(DEDE, t.i("sim", 0.06), "cara-feliz", 1.88)
    k.gesto(DEDE, abriu + 0.12, "comemorar", 1.21)
    k.gesto(DEDE, voltou + 0.18, "apresentar", 1.68)
    k.som(abriu + 0.02, "sinal", 0.21)
    k.som(novo + 0.02, "sinal", 0.21)
    c.plano("conjunto", DEBINHA, ate=t.i("você está", -0.2))
    c.plano("proximo", "halo-cracha", *quadro(k, 678, 460, 1180), de=t.i("você está", -0.2), ate=abriu)
    c.plano("conjunto", DEDE, de=abriu, ate=urso, atores=[(DEDE, 1418, 300, 0.89)])
    c.plano("proximo", "ator-urso", *quadro(k, 1160, 562, 1480), de=urso, ate=voltou)
    c.planos[-1]["compor"].append(dict(ids=[DEDE, DEBINHA], ocultar=True, firme=True))
    c.plano("conjunto", DEDE, de=voltou, atores=[(DEDE, 425, 252, 1.07)])
    c.planos[-1]["compor"].append(dict(ids=[DEBINHA], ocultar=True, firme=True))
    c = k.cena(jogo, None)
    c.lisa()
    demonstrar(
        c,
        t.f("toque na lâmpada", -0.16),
        t.f("de novo no foguete", -0.26),
        t.f("bandeira verde", -0.15),
        t.f("toque no foguete", -0.1),
    )
    zoom = t.i("toque na bandeira", -0.27)
    c.plano("conjunto", "helena", ate=zoom)
    c.plano("proximo", "palco-espera", *quadro(k, 1210, 516, 1400), de=zoom, ate=t.f("bandeira verde", -0.15))
    c.plano("proximo", "palco-pronto", *quadro(k, 1210, 516, 1400), de=t.f("bandeira verde", -0.15))
    k.gesto("helena", jogo + 0.26, "apresentar", 1.8)
    k.r["situacoes"] = [
        dict(acao="conferir o crachá para abrir a porta", ilustracao="halo-cracha-5"),
        dict(acao="tocar no foguete antes e depois de acender a luz", ilustracao="palco-pronto-6"),
    ]
    k.fechar(ID + "1")


PALCO = (1066, 391, 625)
FILA = (1056, 600, 551)
GAVETA = (318, 252, 637)
MESA = (363, 298, 538)
ROXA = (331, 319, 656)
UM = "bloco-um-0-sz-frame-cv-comecar"
LUZ = "bloco-um-1-sz-cv-luz"
APAGA = "bloco-apaga-1-sz-cv-luz"
DOIS = "bloco-dois-2-sz-frame-cv-tocar"
ACENDE = "bloco-dois-3-sz-cv-luz"
TRES = "bloco-tres-4-sz-frame-cv-acender"
CARA = "bloco-tres-5-sz-cv-cara"
ROSTO = (1020, 522, 480)


def grupos(c, n):
    for a in [UM, APAGA, DOIS, ACENDE, TRES, CARA][: 2 * n]:
        c.parte(a, a)
    return c


def vez(k, t, n):
    etapa = "passo-" + str(n + 1)
    vira = t.i(VEZ, -0.08)
    fala = t.proxima(VEZ, -0.04)
    c = grupos(k.cena(vira, fala).montar(etapa), n)
    c.noite()
    if not n:
        c.parte("bloco-tracejado", "fantasma")
    k.gesto("helena", vira + 0.25, "apresentar", 1.06, junto=True)
    c.corta((vira, "H"))
    return grupos(k.cena(fala, None, antes=vira).montar(etapa), n)


def programar(c, t, n, sua=False):
    figura, tipo, botao, tema, cmd, bloco = [
        ("lampada", "comecar", "um-0", "luz", "um-1", LUZ),
        ("lampada", "tocar", "dois-2", "luz", "dois-3", ACENDE),
        ("passaro", "acender", "tres-4", "cara", "tres-5", CARA),
    ][n]
    vez = 2 if sua else 1
    inicio = (
        t.i("escolha " + ("o pássaro" if n == 2 else "a lâmpada"), -0.11, 1)
        if sua
        else t.i(["quem cuida", "quem vai receber", "eu toco no pássaro"][n], -0.1)
    )
    item = t.f("embaixo do palco", -0.14, vez)
    amarelo = t.f("a da bandeira", -0.13, vez)
    m = t.i("gaveta amarela", -0.28, vez)
    v = t.i("gaveta roxa", -0.3, vez)
    roxa = t.f("a da carinha", -0.17, vez)
    b = (
        t.f(["o da bandeirinha verde", "o da mãozinha", "o da lâmpada"][n], -0.22, vez if n == 0 else 1)
        if sua
        else t.f(["toco no começar", "toco no ao tocar", "eu toco nele"][n], -0.07)
    )
    d = t.f(
        ["toque no acender", "toque no acender", "toque na carinha"][n]
        if sua
        else ["eu toco nele", "toco no acender", "toco na carinha"][n],
        -0.07,
    )
    c.escolhe(figura, item, inicio)
    c.abre("quando", amarelo, m, b, "quando-" + figura)
    if not n:
        c.parte("bloco-tracejado", "fantasma", ate=b + 0.69)
    if n == 2 and not sua:
        troca = t.i("o ao tocar espera", -0.01)
        volta = t.i("o ao acender espera", -0.08)
        foco(c, "tocar", "pega-dois-2", troca, volta)
    pega(
        c, botao, tipo, [UM, DOIS, TRES][n], b, amarelo + 0.13, destaque=(troca, volta) if n == 2 and not sua else None
    )
    c.abre("jeito", roxa, v, d)
    a = (
        t.f("agora toque na lâmpada do bloco", -0.18)
        if not n and sua
        else t.f("eu toco na lâmpada do bloco", -0.2)
        if not n
        else None
    )
    q = t.f("escolha a lâmpada apagada" if sua else "eu escolho a apagada", -0.2) if not n else None
    pega(c, cmd, tema, bloco, d, roxa + 0.13, q)
    if not n:
        foco(c, "campo", "campo-luz", t.i("agora toque na lâmpada" if sua else "olha a lâmpada"), a)
        c.toca(a, *c.centro("campo-luz"), fica=0.11)
        c.parte("menu-luz", "menu-luz", de=a, ate=q)
        if not sua:
            foco(c, "item", "item-luz-0", t.i("duas a acesa", 0.1), t.i("a apagada", -0.04, 1))
        foco(c, "item", "item-luz-1", a + 0.19 if sua else t.i("a apagada", 0, 1), q)
        c.toca(q, *c.centro("item-luz-1"))
        c.parte("bloco-apagar", APAGA, de=q)
        if not sua:
            foco(c, "apagar", APAGA, t.i("o nome do bloco"), t.i("quando o jogo começar"))
    return inicio, m, v, d


def testar(c, t, play, acende=None, feliz=False):
    c.noite(ate=play)
    c.roda(play, play - 1)
    c.noite(play, acende, True)
    if acende:
        c.toca(acende, *c.alvo(1, 1), fica=0.18)
        c.noite(acende, feliz=feliz)


AJUSTE[2] = dict(
    sha256="1f8c6c121e8e494c9bf8f7809f1ecc5e1a3e25618aece6f3924b35a5c1741bb1",
    tempos=[
        [0, 0],
        [0.26, 0.36],
        [0.67, 0.42],
        [0.76, 0.85],
        [1.41, 1.41],
        [2.11, 2.11],
        [2.51, 2.38],
        [2.96, 3.08],
        [3.42, 3.29],
        [4.83, 4.83],
        [19.03, 19.03],
        [20.17, 20.46],
        [20.83, 20.74],
        [21.4, 21.4],
        [42.14, 42.14],
        [42.8, 42.5],
        [43.2, 42.98],
        [43.72, 43.64],
        [44.06, 43.84],
        [45.5, 45.5],
        [51.84, 51.72],
        [52.34, 52.01],
        [52.61, 52.7],
        [52.98, 52.98],
        [60.23, 60.23],
        [61.08, 60.55],
        [61.4, 60.91],
        [61.63, 61.65],
        [61.95, 61.95],
        [70.93, 71.27],
        [71.7, 71.7],
        [80.8, 80.8],
        [81.46, 81.53],
        [81.76, 81.57],
        [82.4, 82.4],
        [83.13, 83.27],
        [83.58, 83.58],
        [84.68, 84.91],
        [85.4, 85.31],
        [86.4, 86.4],
    ],
)


def parte2():
    frase = "Abra a gaveta roxa, a da carinha."
    marcas = [
        [0, 0],
        [0.09, 0.04],
        [0.31, 0.35],
        [0.71, 0.79],
        [1.33, 1.32],
        [1.7, 1.67],
        [1.96, 1.76],
        [2.22, 2.32],
        [2.64, 2.64],
    ]
    t = Relogio("decola-foguete-tempos.json", 2, R.CENAS[ID + "2"], frase, AJUSTE[2], "gaveta", marcas)
    k = Clipe()
    k.r["dialogos"] = [
        dict(ator="helena", fala=frase, tomada=TEMPOS["gaveta"]["tomada"], regravacao=True, retiming=marcas)
    ]
    c = k.cena(None, t.i(VEZ, -0.08)).montar("passo-1")
    inicio, m, v, d = programar(c, t, 0)
    k.gesto("helena", 0.12, "apresentar", 1.51)
    c.marca(POS["lampada"], t.i("olhe o palco", 0.36), t.i("quando a gente"))
    c.anel(*c.centro("botao-rodar", 0.5, 0.5), 0.66, t.i("apertar rodar"), t.i("o palco precisa"))
    play = t.f("em cima do jogo", -0.28)
    testar(c, t, play)
    c.corta(
        (None, "H"),
        (t.i("olhe o palco", -0.17), *PALCO),
        (inicio, *FILA),
        (m, *GAVETA),
        (t.i("o que fica"), 371, 190, 522, 0.45),
        (t.i("agora vem"), "H"),
        (v, *ROXA),
        (t.i("olha a lâmpada", -0.22), *MESA, 0.54),
        (t.i("quando o jogo começar", -0.08), "H"),
        (t.i("eu aperto rodar", 0.08), *PALCO),
    )
    c = vez(k, t, 0)
    inicio, m, v, d = programar(c, t, 0, True)
    testar(c, t, t.f("o botão verde", -0.15, 2))
    c.corta(
        (c.de, *FILA),
        (m, *GAVETA),
        (v, *ROXA),
        (d + 0.84, *MESA, 0.42),
        (t.i("aperte rodar", -0.21), *PALCO),
        c.verifica(t),
    )
    k.r["situacoes"] = [dict(acao="apagar a luz no início do jogo", ilustracao="bloco-apagar-1")]
    k.fechar(ID + "2")


AJUSTE[3] = dict(
    sha256="bb209131f452bc7a67de022d4cb09caf2a8d2d06f26432b70b67910703b4953c",
    tempos=[
        [0, 0],
        [0.74, 0.66],
        [1.13, 0.93],
        [1.19, 0.98],
        [1.34, 1.47],
        [1.96, 1.96],
        [4.83, 4.8],
        [5.65, 5.21],
        [5.92, 5.79],
        [6.17, 6.04],
        [7, 7],
        [10.2, 10.2],
        [10.24, 10.53],
        [11, 11],
        [14.17, 14.08],
        [14.62, 14.52],
        [15.99, 16],
        [16.16, 16.42],
        [16.64, 16.51],
        [16.9, 16.99],
        [18, 18],
        [44, 44],
        [44.67, 44.79],
        [45.97, 45.97],
        [48.5, 48.5],
        [48.99, 48.93],
        [49.23, 49.75],
        [50.16, 50.13],
        [51, 51],
        [65.24, 65.24],
        [65.54, 65.92],
        [66.36, 66.23],
        [67.09, 67.25],
        [67.59, 67.63],
        [68, 68],
    ],
)


def parte3():
    t = relogio(3)
    k = Clipe()
    c = grupos(k.cena(None, t.i(VEZ, -0.08)).montar("passo-2"), 1)
    escuro = t.f("já apaga a luz", -0.06)
    normal = t.i("você já conhece", -0.04)
    play = t.f("aperto rodar", -0.09)
    luz = t.f("aqui no palco", -0.14)
    c.noite(ate=escuro)
    c.roda(escuro, escuro - 1.2)
    c.noite(escuro, normal, True)
    c.toca(t.f("se eu tocar na lâmpada", -0.1), *c.alvo(1, 1))
    c.noite(normal, play)
    c.noite(play, luz, True)
    c.noite(luz)
    c.roda(play, t.i("aperto rodar"))
    c.toca(luz, *c.alvo(1, 1), fica=0.16)
    inicio, m, v, d = programar(c, t, 1)
    mao = t.i("a mãozinha", 0.04)
    c.parte("gaveta-memoria", "gaveta-quando-lampada", de=mao, ate=inicio)
    foco(c, "tocar", "pega-dois-2", mao, inicio)
    foco(c, "apaga-grupo", UM, t.i("o de cima"), t.i("o outro acende"))
    foco(c, "acende-grupo", DOIS, t.i("o outro acende"), t.i("aperto rodar"))
    c.corta(
        (None, *PALCO),
        (normal, "H"),
        (mao, *GAVETA),
        (inicio, *FILA),
        (m, *GAVETA),
        (t.i("e começa outro"), 361, 317, 705, 0.43),
        (v, 323, 355, 670),
        (d + 0.79, 367, 426, 552, 0.48),
        (t.i("agora são dois"), 363, 319, 662, 0.58),
        (t.i("aperto rodar"), *PALCO),
    )
    c = vez(k, t, 1)
    inicio, m, v, d = programar(c, t, 1, True)
    testar(c, t, t.f("o botão verde", -0.15), t.f("lá no palco", -0.22))
    c.corta((c.de, *FILA), (m, *GAVETA), (v, 323, 355, 670), (t.i("aperte rodar", -0.21), *PALCO), c.verifica(t))
    k.r["situacoes"] = [dict(acao="acender a luz ao tocar", ilustracao="bloco-dois-3-1")]
    k.fechar(ID + "3")


AJUSTE[4] = dict(
    sha256="50ef6a1ec5399a687f90bbc09743ef5e14aa720a2697886fc2d4a418502f8f56",
    tempos=[
        [0, 0],
        [1.83, 1.83],
        [2.23, 2.05],
        [3.7, 3.7],
        [4.59, 4.53],
        [5.27, 4.84],
        [5.73, 5.62],
        [6.06, 6],
        [7, 7],
        [9.25, 9.22],
        [9.84, 9.65],
        [10.98, 11],
        [11.94, 12.07],
        [12.49, 12.35],
        [13.82, 13.77],
        [16, 16],
        [27.58, 27.54],
        [28.21, 27.97],
        [28.95, 28.8],
        [30, 30],
        [47, 47],
        [47.4, 47.54],
        [47.9, 47.92],
        [49, 49],
        [52.44, 52.43],
        [52.96, 52.86],
        [54, 54],
        [56.19, 56.14],
        [56.44, 56.21],
        [56.91, 56.89],
        [58, 58],
        [76.85, 76.84],
        [77.41, 77.22],
        [78, 78],
        [81.55, 81.72],
        [82, 82.04],
        [83, 83],
        [86.29, 86.38],
        [86.96, 86.77],
        [88.49, 88.64],
        [88.88, 88.88],
    ],
)


def parte4():
    t = relogio(4)
    k = Clipe()
    c = grupos(k.cena(None, t.i(VEZ, -0.08)).montar("passo-3"), 2)
    play1 = t.f("aperto rodar", -0.17)
    luz1 = t.f("e toco na lâmpada", -0.14)
    play = t.f("vou apertar rodar", -0.16)
    luz = t.i("a luz acendeu", 0.59)
    c.noite(ate=play1)
    c.noite(play1, luz1, True)
    c.noite(luz1, play)
    c.noite(play, luz, True)
    c.noite(luz, feliz=True)
    c.roda(play1, play1 - 1)
    c.toca(luz1, *c.alvo(1, 1), fica=0.13)
    c.roda(play, play - 1)
    c.marca(POS["passaro"], t.i("agora o pássaro", 0.15), t.i("eu toco no pássaro", -0.16))
    c.marca(POS["lampada"], t.i("eu vou tocar só"), t.i("o que o pássaro"))
    c.toca(luz, *c.alvo(1, 1), fica=0.12, leva=0.43)
    inicio, m, v, d = programar(c, t, 2)
    foco(c, "campo", "campo-cara", t.i("eu vou deixar"), t.i("vou apertar"))
    c.corta(
        (None, "H"),
        (t.i("aperto rodar", -0.25), *PALCO),
        (inicio, *FILA),
        (m, *GAVETA),
        (t.i("este bloco"), 326, 269, 549, 0.51),
        (t.f("eu toco nele", 0.01), 361, 610, 563, 0.61),
        (v, 322, 241, 633),
        (d + 0.13, 365, 653, 537, 0.59),
        (t.i("vou apertar", -0.18), *PALCO),
        (t.i("e ele ficou"), *ROSTO, 0.5),
        (t.i("eu toquei na"), *PALCO, 0.45),
        (t.i("mas quem mudou"), *ROSTO, 0.58),
    )
    c = vez(k, t, 2)
    inicio, m, v, d = programar(c, t, 2, True)
    a = t.f("ou tocar nele", -0.1)
    fim = t.i("aperte rodar", 0.04)
    foco(c, "campo", "campo-cara", t.i("pode deixar o rosto"), a)
    c.toca(a, *c.centro("campo-cara"), fica=0.1)
    c.parte("menu-cara", "menu-cara", de=a, ate=fim)
    testar(c, t, t.f("o botão verde", -0.15), t.f("lá no palco", -0.22), True)
    c.corta(
        (c.de, *FILA),
        (m, *GAVETA),
        (v, 322, 241, 633),
        (d + 0.13, 376, 688, 554, 0.59),
        (fim, *PALCO),
        (t.i("o rosto do pássaro"), *ROSTO, 0.47),
        c.verifica(t),
    )
    k.r["situacoes"] = [dict(acao="a luz muda o rosto do pássaro", ilustracao="bloco-tres-5-1")]
    k.fechar(ID + "4")


QUATRO = "bloco-quatro-6-sz-frame-cv-tocar"
SE = "bloco-quatro-7-sz-cv-se"
ANDAR = "bloco-quatro-8-sz-cv-andar"
CIMA = "bloco-cima-8-sz-cv-andar"
ALTO = "bloco-tres-8-sz-cv-andar"
PAI = "bloco-pai-quatro-8"
CINCO = "bloco-cinco-9-sz-frame-cv-comecar"
ATE = "bloco-cinco-10-sz-cv-repetir-ate"
REPETE = "bloco-pai-cinco-11"
PULAR = "bloco-cinco-11-sz-cv-pular"
LARANJA = (322, 360, 831)
AZUL = (335, 228, 615)
FOGUETE = (389, 253, 579)


def mostra(c, arte, x, y, de=None, ate=None):
    c.peca("bloco-fixo" + str(len(c.ids)), CURSO + arte, *c.p(x, y), c.e, de, ate, seca=True)


def menu(c, nome, indice, inicio, entra, sai):
    campo = "campo-" + nome
    item = "item-" + nome + "-" + str(indice)
    foco(c, "altura" if nome == "altura" else "campo", campo, inicio, entra)
    c.toca(entra, *c.centro(campo), fica=0.1, leva=min(0.6, entra - inicio))
    c.parte("menu-" + nome, "menu-" + nome, de=entra, ate=sai)
    foco(c, "numero" if nome in ("casas", "altura") else "item", item, entra + 0.11, sai)
    c.toca(sai, *c.centro(item), fica=0.12, leva=min(0.59, sai - entra - 0.18))


def dirigindo(c, t, sua):
    c.larga = True
    v = 2 if sua else 1
    inicio = t.i("escolha o foguete" if sua else "eu toco no foguete embaixo", -0.1)
    c.escolhe("foguete", t.f("embaixo do palco", -0.12, v), inicio)
    amarela = t.i("gaveta amarela", -0.26, v)
    a = t.f("a da bandeira", -0.14, v)
    b = t.f("o da mãozinha", -0.22, v)
    laranja = t.i("gaveta laranja", -0.24, v)
    d = t.f("dão a volta", -0.25, v)
    e = t.f("toque no se" if sua else "eu toco nele", -0.06)
    azul = t.i("gaveta azul", -0.25, v)
    f = t.f("a da seta", -0.14, v)
    g = t.f("toque no andar" if sua else "toco no andar", -0.04)
    seta = t.f("toque na seta do andar" if sua else "toco na seta do bloco", -0.12)
    cima = t.f("para cima", -0.17, v)
    num = t.f("toque no número" if sua else "toco no número", -0.08)
    tres = t.f("escolha o três" if sua else "escolho o três", -0.14)
    for bloco in (UM, APAGA, DOIS, ACENDE, TRES, CARA):
        c.parte(bloco, bloco, ate=b)
    c.abre("quando", a, amarela, b, "quando-foguete")
    # A bancada recentraliza ao acrescentar um grupo. O pai cresce com o encaixe.
    x, y = xy(PAI)
    pega(c, "quatro-6", "tocar", QUATRO, b, a + 0.11, lugar=(x, xy(QUATRO)[1]))
    c.abre("repetir-e-decidir", d, laranja, e)
    pega(c, "quatro-7", "se", SE, e, d + 0.12, g + 0.41, lugar=(x, y))
    if not sua:
        foco(c, "campo", (x + 119, y + 10), t.i("a figura diz"), t.i("se a resposta"))
        foco(c, "espaco", (x + 21, y + 80), t.i("se a resposta"), t.i("se é não"))
        foco(c, "espaco", (x + 21, y + 80), t.i("aqui dentro"), azul)
    c.abre("mover", f, azul, g)
    c.parte("bloco-condicao", PAI, de=g + 0.41)
    pega(c, "quatro-8", "andar", ANDAR, g, f + 0.12, cima)
    menu(c, "seta", 2, t.i("toque na seta" if sua else "toco na seta"), seta, cima)
    c.parte("bloco-cima", CIMA, de=cima, ate=tres)
    menu(c, "casas", 2, t.i("toque no número" if sua else "toco no número"), num, tres)
    c.parte("bloco-alto", ALTO, de=tres)
    return [
        (inicio, *FILA),
        (amarela, *GAVETA),
        (b + 0.74, *FOGUETE, 0.43),
        (laranja, *LARANJA),
        (d + 0.32, *AZUL, 0.65),
        (e + 0.74, *FOGUETE, 0.64),
        (azul, *AZUL),
        (g + 0.77, *FOGUETE, 0.5),
        (seta - 0.53, 411, 465, 681, 0.43),
        (num - 0.52, 471, 364, 569, 0.46),
    ]


def decolar(c, t, sua):
    play = t.f("o botão verde" if sua else "vou apertar rodar", -0.17)
    luz = t.f("toque na lâmpada" if sua else "primeiro eu toco na lâmpada", -0.06)
    voo = t.f("depois toque no foguete", -0.32) if sua else t.i("a resposta foi sim", 0.65)
    if not sua:
        acende = t.f("com um toque", -0.31)
        c.noite(ate=acende, escuro=True)
        c.toca(acende, *c.alvo(1, 1), fica=0.08)
        c.noite(acende, play, feliz=True)
        c.marca(POS["foguete"], t.i("agora é a vez", 0.2), t.i("eu toco no foguete embaixo", -0.24))
    else:
        c.noite(ate=play)
    c.roda(play, play - 1.02)
    c.noite(play, luz, True)
    c.toca(luz, *c.alvo(1, 1), fica=0.15)
    c.noite(luz, voo, feliz=True)
    c.toca(voo, *c.alvo(4, 3), fica=0.12, leva=0.48)
    c.parte("palco-teste", "palco-teste", de=voo)
    c.noite(voo, feliz=True, passos=(voo + 0.02, 3), teste=True)
    c.peca("halo-sim", "decola-certo", *c.p(938, 284), c.e, voo, seca=True)


AJUSTE[5] = dict(
    sha256="19331b965ab94450a2049c79f08c5b060e518043c4f67b07df08ec70209fc078",
    tempos=[
        [0, 0],
        [4, 4],
        [4.4, 4.5],
        [4.65, 4.55],
        [5.16, 5.1],
        [5.57, 5.41],
        [6, 6],
        [15.7, 15.85],
        [16.36, 16.2],
        [17.04, 17.04],
        [32, 32],
        [33.5, 33.41],
        [34.28, 34],
        [34.48, 34.51],
        [35, 34.9],
        [35.12, 35.16],
        [36, 36],
        [42.26, 42.2],
        [42.87, 42.57],
        [43.74, 43.72],
        [44, 44],
        [61, 61],
        [62.11, 62.35],
        [62.52, 62.42],
        [63, 63],
        [68.68, 68.83],
        [69.28, 69.32],
        [70, 70],
        [75.7, 75.7],
        [76.61, 76.12],
        [76.93, 76.89],
        [77.15, 77.17],
        [78.32, 78.26],
        [79.99, 79.86],
        [80.13, 80.03],
        [81.01, 80.43],
        [81.3, 81.3],
        [89.12, 89.05],
        [89.59, 89.41],
        [89.95, 89.59],
        [90.01, 89.83],
        [90.49, 90.43],
        [91.49, 91.49],
        [120.54, 120.53],
        [121.1, 121],
        [122.67, 122.83],
        [123.04, 123.04],
    ],
)


def parte5():
    t = relogio(5)
    k = Clipe()
    entra = t.i("começa no escuro", -0.08)
    k.oi(entra)
    vira = t.i(VEZ, -0.08)
    c = k.cena(entra, vira).montar("passo-4")
    planos = dirigindo(c, t, False)
    decolar(c, t, False)
    c.corta((entra, *PALCO), *planos, (t.i("vou apertar rodar", 0.04), *PALCO))
    fala = t.proxima(VEZ, -0.04)
    k.gesto("helena", vira + 0.19, "apresentar", 1.06, junto=True)
    c = k.cena(vira, None).montar("passo-4")
    planos = dirigindo(c, t, True)
    decolar(c, t, True)
    c.corta((vira, "H"), (fala, *FILA), *planos[1:], (t.i("aperte rodar", -0.15), *PALCO), c.verifica(t))
    k.r["situacoes"] = [dict(acao="decolar com a luz acesa", ilustracao="bloco-alto-2")]
    k.fechar(ID + "5")


MARCAS_B = [
    [0, 0],
    [0.34, 0.03],
    [0.37, 0.11],
    [0.63, 0.57],
    [0.8, 0.59],
    [0.99, 0.88],
    [1.37, 1.25],
    [1.45, 1.36],
    [1.73, 1.68],
    [2.06, 1.78],
    [2.41, 2.55],
    [2.8, 2.8],
]
FALA_B = "O pássaro podia chamar a luz pulando!"


def saltando(c, t, sua):
    c.larga = True
    v = 2 if sua else 1
    inicio = t.i("escolha o pássaro" if sua else "eu toco no pássaro embaixo", -0.06)
    c.escolhe("passaro", t.f("embaixo do palco", -0.12, v), inicio)
    amarela = t.i("gaveta amarela", -0.24, v)
    a = t.f("a da bandeira", -0.14, v)
    b = t.f("toque no começar" if sua else "toco no começar", -0.02)
    laranja = t.i("gaveta laranja", -0.28, v)
    d = t.f("dão a volta", -0.18, v)
    e = t.f("toque no repetir até" if sua else "eu toco nele", -0.02)
    azul = t.i("gaveta azul", -0.28, v)
    f = t.f("a da seta", -0.12, v)
    g = t.f("toque no pular" if sua else "toco no pular", -0.06)
    for bloco in (QUATRO, PAI, ALTO):
        mostra(c, bloco, xy(PAI)[0] if bloco == QUATRO else xy(bloco)[0], xy(bloco)[1])
    c.abre("quando", a, amarela, b, "quando-passaro")
    x, y = xy(REPETE)
    pega(c, "cinco-9", "comecar", CINCO, b, a + 0.13, lugar=(x, xy(CINCO)[1]))
    c.abre("repetir-e-decidir", d, laranja, e)
    pega(c, "cinco-10", "repete", ATE, e, d + 0.12, g + 0.38, lugar=(x, y))
    if not sua:
        foco(c, "campo", (x + 245, y + 9), t.i("no lugar"), t.i("o que o pássaro vai repetir"))
    c.abre("mover", f, azul, g)
    c.parte("bloco-repete", REPETE, de=g + 0.38)
    pega(c, "cinco-11", "pulo", PULAR, g, f + 0.12)
    play = t.f("o botão verde" if sua else "vou apertar rodar", -0.16)
    luz = t.f("lá no palco", -0.18) if sua else t.i("ele parou", -0.03)
    c.noite(ate=play)
    c.roda(play, play - 1.1)
    c.parte("palco-teste", "palco-teste", de=play)
    c.noite(play, luz, True, salta=True, teste=True)
    c.toca(luz, *alvo_teste(1, 1), fica=0.13)
    c.noite(luz, feliz=True, teste=True)
    c.peca("halo-sim", "decola-certo", *c.p(938, 284), c.e, luz, seca=True)
    return [
        (inicio, *FILA),
        (amarela, *GAVETA),
        (b + 0.78, 338, 476, 540, 0.54),
        (laranja, *LARANJA),
        (d + 0.29, 346, 345, 580, 0.59),
        (e + 0.8, 366, 577, 540, 0.56),
        (azul, *AZUL),
        (g + 0.77, 357, 584, 558, 0.59),
        (t.i("aperte rodar" if sua else "vou apertar rodar", -0.14), *PALCO),
    ]


def alvo_teste(i, j):
    x, y, s = M["cena-palco-teste"]
    return x + CASA[0] * (i + 0.5) * s, y + CASA[1] * (j + 0.5) * s


AJUSTE[6] = dict(
    sha256="849864415b969bda5b22550da92299cea793b7b5b65e7cabc84d243b8574a684",
    tempos=[
        [0, 0],
        [2.3, 2.34],
        [2.73, 2.61],
        [3, 3],
        [6.25, 6.25],
        [6.69, 6.72],
        [8.29, 8.47],
        [8.6, 8.5],
        [8.94, 9.1],
        [9.02, 9.87],
        [9.17, 10.12],
        [10.35, 10.37],
        [11.16, 11],
        [12.55, 12.43],
        [13.04, 12.92],
        [13.38, 13.13],
        [13.61, 13.62],
        [14.12, 14.09],
        [16.33, 16.46],
        [16.85, 16.87],
        [18, 18],
        [18.48, 18.41],
        [18.69, 18.5],
        [19.07, 19.01],
        [19.72, 19.57],
        [21.89, 22.02],
        [22.53, 22.3],
        [23, 23],
        [26.58, 26.69],
        [27.02, 26.84],
        [28, 28],
        [32.14, 32.14],
        [32.83, 32.66],
        [33.46, 33.46],
        [39.53, 39.51],
        [39.85, 39.72],
        [42.08, 42.03],
        [42.64, 42.44],
        [44, 44],
        [47.69, 47.68],
        [48.25, 48.1],
        [49, 49],
        [57.55, 57.54],
        [57.85, 57.66],
        [58.16, 58.13],
        [62.86, 62.85],
        [63.19, 63.06],
        [64.08, 64.07],
        [64.93, 64.27],
        [64.99, 64.69],
        [65.3, 65.22],
        [66.09, 66.09],
        [79.23, 79.21],
        [79.9, 79.77],
        [80, 80],
        [88, 88],
        [88.39, 88.24],
        [89.06, 89.52],
        [89.65, 89.7],
        [90.4, 90.55],
        [90.98, 90.78],
        [91.58, 91.58],
        [95.38, 95.52],
        [96.1, 96],
        [97.7, 97.74],
        [97.92, 97.92],
    ],
)


def parte6():
    t = relogio(6, FALA_B, "dede")
    entra, volta, vira = t.i(FALA_B, -0.08), t.i("gostei", -0.09), t.i(VEZ, -0.05)
    k = Clipe(dict(id=DEDE, x=401, y=236, escala=1.18, de=entra - 0.42, ate=volta + 0.28))
    k.r["dialogos"] = [dict(ator=DEDE, fala=FALA_B, tomada=TEMPOS["dede"]["tomada"], retiming=MARCAS_B)]
    c = k.cena(None, entra).montar("passo-5")
    c.noite(escuro=True)
    c.marca(POS["passaro"], t.i("mas o pássaro", 0.18), entra - 0.15)
    c.corta((None, *PALCO), (t.i("mas o pássaro"), *ROSTO, 0.58))
    c = k.cena(entra, volta, elenco=(DEDE,))
    c.lisa()
    c.peca("palco-pronto", CURSO + "pronto", 670, 155, 1.78)
    c.noite(escuro=True, pronto=True)
    c.plano("conjunto", DEDE)
    k.gesto(DEDE, entra + 0.23, "cara-feliz", 1.97, junto=True)
    k.gesto(DEDE, entra + 1.52, "pular", 0.88)
    c = k.cena(volta, vira).montar("passo-5")
    k.gesto("helena", volta + 0.31, "apresentar", 1.54)
    planos = saltando(c, t, False)
    c.corta((volta, "H"), *planos, (t.i("a luz acendeu", 0.03), *ROSTO, 0.47))
    c = k.cena(vira, None).montar("passo-5")
    k.gesto("helena", vira + 0.24, "apresentar", 1.14, junto=True)
    planos = saltando(c, t, True)
    c.corta((vira, "H"), *planos, c.verifica(t))
    k.r["situacoes"] = [dict(acao="pular até acender", ilustracao="bloco-repete-3")]
    k.fechar(ID + "6")


BAIXO = "bloco-dois-8-sz-cv-andar"
NOVO = "bloco-extra-12-sz-cv-se"
APAGADA = "bloco-escuro-12-sz-cv-se"
OUTRO = "bloco-pai-extra-13"
SOM = "bloco-extra-13-sz-cv-som"
X, Y = 180, 98
ALTURA = (438, 329, 621)


def projeto(c, inicio, dois, fim=None, baixo=False):
    c.larga = True
    for arte, y in [(QUATRO, Y), (PAI, Y + 80.5)]:
        mostra(c, arte, X, y, inicio, fim)
    if not baixo:
        mostra(c, ALTO, X + 18.4, Y + 165.6, inicio, dois)
    mostra(c, BAIXO, X + 18.4, Y + 165.6, inicio if baixo else dois, fim)


def rolar(c, em):
    # O gesto passa pela parte vazia da mesa, à direita das pilhas.
    c.peca("halo-guia", "guarda-sobe", *c.p(604, 297), c.e, em - 0.69, em + 1.51, seca=True)
    c.dedo(
        [(em, 632, 720, True, 0.52), (em + 1.1, 632, 180, False, 1.05)], em + 1.21, id="mao-arrasta", fora=(1300, 1130)
    )
    for n, (arte, x, y) in enumerate(
        [(TRES, 202, 567), (CARA, 202, 647), (QUATRO, X, 908), (PAI, X, 988.5), (BAIXO, X + 18.4, 1073.6)]
    ):
        c.peca(
            "bloco-rola" + str(n),
            CURSO + arte,
            *c.p(x, y),
            c.e,
            em - 0.86,
            em + 1.38,
            seca=True,
            bordaLivre=True,
            mover=[R.mov(em, c.p(x, y - 810), 1.37)],
        )


def subida(c, play, luz, voo, ate=None, aviso=None):
    c.roda(play, play - 0.92)
    c.noite(play, luz, True, salta=True, teste=True)
    c.toca(luz, *alvo_teste(1, 1), fica=0.05, leva=0.45)
    c.noite(luz, ate, feliz=True, passos=(voo + 0.02, 2), teste=True)
    c.toca(voo, *alvo_teste(4, 3), fica=0.12, leva=0.51)
    c.peca("halo-luz" + str(len(c.ids)), "decola-certo", *c.p(938, 284), c.e, luz, voo if aviso else ate, seca=True)
    if aviso:
        c.toca(aviso, *alvo_teste(4, 3), fica=0.14)
        c.k.som(aviso + 0.19, "palma-do-jogo", 0.6)
        c.peca("halo-escuro", "decola-certo", *c.p(938, 284), c.e, aviso, luz, seca=True)
        for a, b in ((aviso, luz), (voo, ate)):
            c.peca("halo-icone" + str(len(c.ids)), "decola-apagada", *c.p(902, 282), c.e, a, b, seca=True)


def extra(c, t):
    desce = t.i("mais embaixo", -0.04)
    rolar(c, desce)
    projeto(c, desce + 1.38, None, baixo=True)
    selecao = t.f("laranja do se", -0.31)
    foco(c, "se", (X, Y + 80.5), desce + 1.43, selecao)
    c.toca(selecao, X + 36, Y + 112)
    laranja = t.i("gaveta laranja", -0.3)
    abre = t.f("dão a volta", -0.16)
    se = t.f("toco em outro se", -0.04)
    a = t.f("toco na lâmpada", -0.19)
    troca = t.f("escolho a apagada", -0.21)
    rosa = t.i("gaveta rosa", -0.24)
    som = t.f("a da música", -0.15)
    insere = t.f("toco no som", -0.02)
    c.abre("repetir-e-decidir", abre, laranja, se)
    pega(c, "extra-12", "se", NOVO, se, abre + 0.13, troca)
    menu(c, "cond", 1, t.i("nesse novo se"), a, troca)
    c.parte("bloco-escuro", APAGADA, de=troca, ate=insere + 0.36)
    c.abre("som", som, rosa, insere)
    c.parte("bloco-duplo", OUTRO, de=insere + 0.36)
    pega(c, "extra-13", "som", SOM, insere, som + 0.12)
    return [
        (desce - 0.83, 455, 482, 788),
        (desce + 1.54, *FOGUETE, 0.46),
        (laranja, *LARANJA),
        (abre + 0.48, *AZUL, 0.56),
        (se + 0.74, 352, 358, 686, 0.51),
        (a - 0.38, 361, 514, 671, 0.39),
        (rosa, 301, 309, 721),
        (insere + 0.79, 331, 486, 533, 0.48),
    ]


AJUSTE[7] = dict(
    sha256="2b230cd1b95f274a14fa6c63a7815ecdd41d2ed13f9db9ae7c9f2e423be8daa0",
    tempos=[
        [0, 0],
        [0.28, 0.31],
        [0.36, 0.65],
        [0.8, 0.77],
        [1.94, 1.99],
        [2.43, 2.19],
        [3, 3],
        [4, 4],
        [4.9, 5.16],
        [5.53, 5.29],
        [6.63, 6.62],
        [18, 18],
        [18.44, 18.31],
        [19.49, 19.48],
        [20.68, 20.84],
        [20.93, 20.88],
        [22, 22],
        [23.85, 24.04],
        [24.13, 24.09],
        [24.73, 24.79],
        [25, 25],
        [26.81, 26.8],
        [27.02, 26.91],
        [27.14, 27.28],
        [27.61, 27.58],
        [35.88, 35.83],
        [36.31, 36.05],
        [37.11, 37.16],
        [42.15, 42.06],
        [42.65, 42.61],
        [50.23, 50.45],
        [50.9, 50.77],
        [51, 51],
        [68, 68],
        [68.49, 68.62],
        [69.05, 68.74],
        [69.23, 69.23],
        [77.52, 77.39],
        [78.56, 78.55],
        [79.12, 79.04],
        [81.23, 81.19],
        [84.49, 84.49],
        [84.94, 84.79],
        [86, 86],
        [90.71, 90.69],
        [91.27, 91.17],
        [91.33, 91.62],
        [91.95, 91.76],
        [92.47, 92.5],
        [93, 93],
    ],
)


def parte7():
    t = relogio(7)
    vira = t.i(VEZ, -0.04)
    fim = t.i("esta decolagem", 0.035)
    k = Clipe(
        dict(id=DEDE, x=500, y=182, escala=1.13, de=fim - 1.8),
        dict(id=DEBINHA, x=1420, y=185, escala=1.12, de=fim - 1.8),
    )
    c = k.cena(None, vira).montar("do-seu-jeito")
    abre = t.f("eu toco no número", -0.1)
    dois = t.f("escolho o dois", -0.11)
    play = t.f("aperto rodar", -0.15, 1)
    novo = t.f("aperto rodar", -0.14, 2)
    aviso = t.f("eu toco no foguete", -0.07)
    c.noite(ate=play, feliz=True, teste=True, passos=(0.34, 3))
    c.peca("halo-abre", "decola-certo", *c.p(938, 284), c.e, ate=play, seca=True)
    projeto(c, None, dois, t.i("ou a carinha", -0.02))
    menu(c, "altura", 1, t.i("o número está"), abre, dois)
    subida(c, play, t.f("acendo a luz", -0.08), t.f("e toco no foguete", -0.19), novo)
    foco(c, "altura", "campo-altura", t.i("a altura do foguete"), t.i("ou a carinha", -0.04))
    apar = t.i("ou a carinha", -0.02)
    for b in (TRES, CARA):
        c.parte(b, b, de=apar, ate=t.i("mais embaixo", -0.86))
    foco(c, "campo", "campo-cara", apar, t.i("se quiser um desafio"))
    planos = extra(c, t)
    luz = t.f("com a luz acesa", -0.14)
    subida(c, novo, luz, luz + 0.84, aviso=aviso)
    c.corta(
        (None, *PALCO),
        (t.i("este é o andar", -0.25), *ALTURA),
        (t.i("vamos ver", 0.06), *PALCO),
        (t.i("no seu jogo"), *ALTURA),
        (apar, 349, 638, 550),
        (t.i("se quiser um desafio"), *PALCO),
        *planos,
        (t.i("aperto rodar", -0.15, 2), *PALCO),
    )
    c = k.cena(vira, fim).montar("do-seu-jeito")
    k.gesto("helena", vira + 0.18, "apresentar", 1.2, junto=True)
    abre = t.f("mude uma coisa só", -0.27)
    dois = t.f("a mesma que eu mudei", -0.26)
    play = t.f("aperte rodar", -0.12)
    projeto(c, vira, dois)
    menu(c, "altura", 1, t.i("escolha o que"), abre, dois)
    c.noite(ate=play, teste=True)
    subida(c, play, t.f("toque na lâmpada", -0.05), t.f("depois no foguete", -0.13))
    c.corta((vira, "H"), (t.i("escolha o que", -0.06), *ALTURA), (t.i("aperte rodar", 0.02), *PALCO), *P.enviar(c, t))
    c = k.cena(fim, None, elenco=("helena", DEDE, DEBINHA))
    c.plano("conjunto", "helena", atores=[("helena", 960, 78, 1.16)])
    for quem, dt in [("helena", 0.14), (DEDE, 0.29), (DEBINHA, 0.43)]:
        k.gesto(quem, fim + dt, "comemorar", 1.55)
        k.gesto(quem, fim + dt, "cara-feliz", 1.86)
    k.som(fim + 0.43, "sinal", 0.27)
    k.r["situacoes"] = [dict(acao="avisar quando estiver escuro", ilustracao="bloco-duplo-1")]
    k.fechar(ID + "7")


if __name__ == "__main__":
    for n in sys.argv[1] if len(sys.argv) > 1 else "1234567":
        globals()["parte" + n]()
