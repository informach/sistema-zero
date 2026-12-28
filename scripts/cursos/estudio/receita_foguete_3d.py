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


MARCAS_ZAPPY = [
    [0, 0],
    [0.41, 0.62],
    [0.78, 0.64],
    [0.85, 0.729],
    [0.99, 1.32],
    [1.33, 1.36],
    [1.96, 2.035],
    [2.32, 2.32],
]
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
            if nome.endswith(("5", "6")):
                for plano in self.r["camera"]:
                    if plano["plano"] == "proximo":
                        plano["compor"].append({"ids": ["helena"], "ocultar": True, "firme": True})
            self.emendar(("mao", "contorno", "halo", "gaveta", "ator", "toque"))
            if nome.endswith("6"):
                # Nas duas tentativas o menu e a gaveta aparecem nos mesmos lugares.
                comum = ("menu-", "gaveta-", "sai-extra-", "bloco-", "casa-livre", "ator-", "cena-", "halo-")
                # Ao juntar as peças, termine a janela na troca de plano.
                # Sem isso, a margem de saída de 0,3 s invade a próxima mesa.
                for p in self.r["pecas"]:
                    if p["id"].startswith(comum):
                        cena = self.cenas[int(p["id"].rsplit("-", 1)[1]) - 1]
                        if cena.ate is not None and p.get("ate", 0) > cena.ate:
                            alvo = any(q["alvo"] == p["id"] for q in self.r["camera"])
                            p["ate"] = cena.ate if alvo else round(cena.ate - 0.045, 3)
                        if p.get("de", 999) < (cena.de or -1):
                            p["de"] = cena.de
                self.emendar(comum, lambda p, cena: "mesa")
                livres = {p["id"] for p in self.r["pecas"] if p["id"].startswith(comum) and p.get("bordaLivre")}
                for plano in self.r["camera"]:
                    for v in plano.get("compor", []):
                        if v.get("ocultar"):
                            v["ids"] = [id for id in v["ids"] if id not in livres]
                    plano["compor"] = [v for v in plano.get("compor", []) if v["ids"]]
                # Mantenha a última composição livre mesmo com peças reaproveitadas.
                self.r["camera"][-1]["compor"].append({"ids": sorted(livres), "ocultar": True, "firme": True})
                compactar(self.r["pecas"])
                self.r["situacoes"] = [
                    {
                        "acao": "mudar a estrela de casa",
                        "ilustracao": next(
                            p["id"] for p in self.r["pecas"] if p["id"].startswith("ator-estrela") and p.get("mover")
                        ),
                    }
                ]
            P.salvar_json(RAIZ / f"art/aulas/receitas/{self.pasta}/{nome}.json", self.r)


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
                novo = "explorador-cv-voo-leve-" + nome.removeprefix("explorador-cv-").removeprefix(CURSO)
                (pasta / (novo + ".svg")).write_text(leve, encoding="utf8")
                cache[nome] = novo
            else:
                cache[nome] = nome
        p["arte"] = cache[nome]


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


def jogo(c, em=None, passos=0, pronto=False, de=None, ate=None, inicio=SAIDA, linha=2, festa=False, arraste=None):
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
        [R.mov(fim - 0.36, pos((4, linha, 0), -15, -94), 0.36)]
        if toca
        else [R.mov(arraste, pos(FRENTE, -51, -94), 1.17)]
        if arraste
        else None,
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
        else:
            luz = c.peca("halo-ponto" + seq, "estrela-acesa", *c.p(1243, 229), 28 / 48 * c.e, fim, ate, seca=True)
            luz["arte"] = "faisca-cv-estrela-acesa"
            c.peca("halo-um" + seq, "voo-um", *c.p(1331, 231), c.e, fim, ate, seca=True)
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
    k.r["dialogos"] = [{"ator": "zappy", "fala": FALA, "tomada": TEMPOS["zappy"]["tomada"], "retiming": MARCAS_ZAPPY}]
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


VOO = [COMECA, SOBE, QUATRO, DESCE]
ENCOSTAR = "bloco-quatro-4-sz-frame-cv-encostar"
GANHAR = "bloco-quatro-5-sz-cv-estrela"
SOM = "bloco-quatro-6-sz-cv-som"
FIM = "bloco-quatro-7-sz-cv-fim"
PREMIO = [ENCOSTAR, GANHAR, SOM, FIM]
EXTRA = "bloco-extra-8-sz-cv-andar"
FRENTE1 = "bloco-fim-8-sz-cv-andar"
NOTA = "bloco-nota-9-sz-cv-nota"
PLACAR = (1141, 289, 498)
OBSERVA = (1070, 350, 595)


def grupo(c, lista, etapa, ini=0, de=None, ate=None):
    for i, arte in enumerate(lista, ini):
        x, y = xy(f"pos-{etapa}-{i}")
        mostra(c, arte, x - 1, y - 1, de, ate)


def ganhar(c, t, sua):
    grupo(c, VOO, "quatro-7")
    v = 2 if sua else 1
    planos = [(c.de, "H")]
    ini = t.i("escolha o foguete" if sua else "eu toco no foguete")
    aponta = t.f("embaixo do palco", -0.2, v)
    c.foco("personagem", "personagem-foguete", ini, aponta)
    c.toca(aponta, *c.centro("personagem-foguete"))
    c.parte("arrumacao-foguete", "arrumacao-foguete", de=aponta)
    planos.append((ini, 1058, 593, 558))
    a = t.i("gaveta amarela", -0.22, v)
    b = t.f("a da bandeira", -0.23, v)
    d = t.f("toque no encostar" if sua else "toco no encostar", -0.07)
    c.abre("quando", b, a, d)
    pega(c, "quatro-4", "encostar", ENCOSTAR, d, b + 0.11)
    planos.extend([(a, 337, 233, 667), (d + 0.18, 347, 445, 758, 0.55), (d + 1.04, 369, 533, 539, 0.55)])
    if not sua:
        c.anel(381, 535, 0.62, t.i("o foguete encosta"), t.i("na estrela", 0, 2))
        c.anel(527, 535, 0.62, t.i("na estrela", 0, 2), t.i("está certinho", 0.52))
        planos.append((t.i("agora o bloco"), "H"))
    a = t.i("gaveta verde", -0.33, 3 if sua else 1)
    b = t.f("a da estrela", -0.27, v)
    d = t.f("toque no ganhar estrela" if sua else "eu toco no bloco", -0.07)
    c.abre("cena", b, a, d)
    intervalo = None
    planos.append((a, 301, 286, 771))
    if not sua:
        e = t.i("ele acende")
        volta = t.i("eu toco no bloco", -0.14)
        intervalo = (e, volta)
        planos.extend([(b + 0.22, 307, 216, 505), (e, *PLACAR), (volta, 295, 225, 536)])
        foco(c, "placar", (1239, 225), e + 0.15, volta)
    pega(c, "quatro-5", "ganho", GANHAR, d, b + 0.10, destaque=intervalo)
    planos.extend([(d + 0.12, 329, 366, 1034, 0.44), (d + 0.77, 373, 579, 578, 0.48)])
    r = t.i("gaveta rosa", -0.43, v)
    s = t.f("a da música", -0.25, v)
    l = t.f("toque no som" if sua else "toco no som", -0.07)
    c.abre("som", s, r, l)
    pega(c, "quatro-6", "musica", SOM, l, s + 0.08)
    planos.extend([(r, 269, 243, 601), (l + 0.09, 349, 412, 1129, 0.49), (l + 0.79, 369, 605, 604, 0.42)])
    a = t.i("abra a gaveta verde outra" if sua else "e volto")
    b = t.f("gaveta verde outra vez" if sua else "volto à gaveta verde", -0.19)
    d = t.f("toque no fim" if sua else "toco no fim", -0.04)
    c.abre("cena", b, a, d)
    pega(c, "quatro-7", "fim", FIM, d, b + 0.08)
    planos.extend([(a, 280, 365, 563), (d + 0.11, 320, 506, 1038, 0.54), (d + 0.85, 327, 643, 562, 0.48)])
    if not sua:
        foco(c, "fim", FIM, d + 1.08, t.i("quando a estrela", -0.15))
        pergunta = t.i("quando a estrela")
        planos.append((pergunta, *OBSERVA))
        foco(c, "placar", (1239, 225), pergunta + 0.3, t.i("vamos ver", 0.1))
    inicio = t.i("aperte rodar" if sua else "vamos ver", 0.11)
    play = t.f("botão verde" if sua else "vamos ver", -0.04 if sua else 0.28)
    c.roda(play, inicio)
    jogo(c, play + 0.07, 8, festa=True)
    foco(c, "placar", (1239, 225), play + 3.36, t.i("toque em verificar") if sua else t.i(VEZ, -0.12))
    planos.append((inicio, *PALCO))
    if sua:
        planos.append(verifica(c, t))
    c.corta(*planos)


AJUSTE[5] = {
    "sha256": "04ada91a0b83bc427be77ce2c6bd271eb69b08dadb411a83908b49fbd0177457",
    "tempos": [
        [0, 0],
        [0.29, 0.04],
        [0.45, 0.48],
        [0.75, 0.75],
        [6.7, 6.7],
        [7.26, 7.03],
        [7.46, 7.46],
        [9.26, 9.05],
        [9.7, 9.7],
        [45.35, 45.51],
        [45.88, 45.88],
        [62.68, 62.73],
        [63.27, 63.03],
        [63.39, 63.34],
        [63.63, 63.78],
        [64.01, 64.01],
        [93.89, 93.89],
        [94.2, 94.49],
        [94.77, 94.79],
        [96.94, 96.99],
        [97.5, 97.42],
        [98, 98],
    ],
}


def parte5():
    k = Clipe()
    frase = "Pronto! Pousou na estrela!"
    marcas = [[0, 0], [0.36, 0.10], [0.37, 0.15], [0.38, 0.20], [0.39, 0.42], [0.49, 0.54], [0.52, 0.71], [0.96, 0.96]]
    t = Relogio("foguete-3d-tempos.json", 5, R.CENAS[ID + "5"], frase, AJUSTE[5], "pouso", marcas)
    k.r["dialogos"] = [
        {"ator": "helena", "fala": frase, "tomada": TEMPOS["pouso"]["tomada"], "regravacao": True, "retiming": marcas}
    ]
    entra = t.i("o foguete sobe", -0.13)
    volta = t.i("agora falta", -0.04)
    vira = t.i(VEZ, -0.06)
    k.oi(entra)
    c = k.cena(entra, volta).montar("passo-4")
    grupo(c, VOO, "quatro-7")
    jogo(c, entra + 0.21, 8)
    c.corta((entra, *PALCO))
    for sua in [False, True]:
        c = k.cena(vira if sua else volta, None if sua else vira).montar("passo-4")
        k.gesto("helena", c.de + 0.29, "apresentar", 1.38, junto=True)
        ganhar(c, t, sua)
    k.r["situacoes"] = [
        {
            "acao": "uma estrela só no pouso",
            "ilustracao": next(p["id"] for p in k.r["pecas"] if p["id"].startswith("premio")),
        }
    ]
    k.fechar(ID + "5")


def finalizado(c, ate):
    jogo(c, ate=ate, inicio=CHAO)
    for p in c.k.r["pecas"]:
        if p["id"] in c.ids and p["id"].startswith(("ator-estrela", "ator-foguete", "ator-sombra")):
            p["x"] += (36 if "estrela" in p["id"] else -36) * p["escala"]
    luz = c.peca("halo-ponto", "estrela-acesa", *c.p(1243, 229), 28 / 48 * c.e, ate=ate, seca=True)
    luz["arte"] = "faisca-cv-estrela-acesa"
    c.peca("halo-um", "voo-um", *c.p(1331, 231), c.e, ate=ate, seca=True)


def desloca(c, t, sua, planos, verde):
    volta = t.f("que volta", -0.15, 2 if sua else 1)
    branco = t.i("toque em começo" if sua else "eu toco em começo")
    c.anel(*c.centro("botao-comeco"), 0.7, branco, volta)
    c.toca(volta, *c.centro("botao-comeco"))
    finalizado(c, volta)
    pega = t.f("arraste a estrela" if sua else "o dedo na estrela", -0.08)
    leva = round(pega + 0.21, 3)
    solta = round(leva + 1.17, 3)
    teste = t.f("o foguete para", -0.7) if sua else t.f("ainda acerta a estrela", 4.08)
    jogo(c, arraste=leva, de=volta, ate=teste)
    livres = [(x, 2) for x in [1, 3, 5]] + [(4, y) for y in [0, 1, 3]]
    for i, (x, y) in enumerate(livres):
        u, v = alvo(x, y)
        c.peca(
            "casa-livre" + str(i),
            "voo-casa",
            *c.p(u - 43.34, v - 22.38),
            0.47627 * c.e,
            pega - 0.57 if sua else t.i("na mesma fileira" if i < 3 else "mesma coluna"),
            t.i("aperte rodar e veja" if sua else "assim dá"),
            seca=True,
        )
    c.dedo(
        [(pega, *alvo(4, dy=-35), True, 0.57), (solta, *alvo(4, 3, dy=-35), False, 1.17)],
        solta + 0.12,
        id="mao-leva",
        entra=pega - 0.65,
        fora=(1610, 1090),
    )
    c.roda(teste, t.i("aperte rodar e veja") if sua else teste - 0.95)
    jogo(c, teste + 0.07, 8, linha=3, de=teste, ate=verde)
    a = t.i("se ele não chegar" if sua else "quase", 0.12)
    b = t.i("toque num andar" if sua else "eu toco num andar", -0.11)
    for linha in [2, 3]:
        c.anel(*alvo(4, linha, dy=-43), 0.54, a, b - 0.16)
    planos.extend([(branco, *PALCO), (volta + 0.54, 1110, 454, 525)])
    if not sua:
        planos.append((t.i("os blocos continuam"), "H"))
    planos.extend([(t.i("aperte rodar e veja") if sua else teste - 1.14, *PALCO), (a, 1131, 474, 503)])
    return b


def desafio(c, t, planos, rodou):
    a = t.i("toque no começar do")
    d = t.f("começar do foguete", -0.12)
    b = t.f("abra a gaveta rosa", -0.09)
    nota = t.f("toque no tocar", -0.03)
    ini = t.i("segure esse")
    leva = t.i("leve para")
    pouso = t.i("solte quando")
    solta = t.f("aparecer o encaixe", -0.12)
    toca = t.f("e escute", 0.18)
    foco(c, "inicio", (128, 104), a, d)
    c.toca(d, 199, 144, fica=0.12)
    c.abre("som", b, t.i("abra a gaveta rosa"), nota)
    pega(c, "nota-9", "nota", NOTA, nota, b + 0.08, leva, lugar=(127, 524))
    foco(c, "nota", (128, 525), t.i("ele entra no fim"), leva - 0.06)
    c.peca(
        "sai-arrasta",
        CURSO + NOTA,
        *c.p(127, 524),
        c.e,
        leva,
        solta,
        seca=True,
        mover=[
            R.mov(leva, c.p(299, 438), 0.65),
            R.mov(leva + 0.65, c.p(154, 188), pouso - leva - 0.65),
            R.mov(pouso, c.p(127, 184), 0.32),
        ],
    )
    c.dedo(
        [
            (leva - 0.38, 186, 561, True, 0.61),
            (leva + 0.65, 358, 475, False, 0.65),
            (pouso, 213, 225, False, pouso - leva - 0.65),
            (pouso + 0.32, 186, 221, False, 0.32),
        ],
        solta + 0.08,
        id="mao-arrasta",
        entra=ini - 0.25,
        fora=(1050, 1100),
    )
    c.peca("contorno-encaixe", "voo-encaixe", *c.p(127, 181), c.e, pouso - 0.18, solta, seca=True)
    c.k.som(solta, "madeira", 0.43)
    mostra(c, NOTA, 127, 184, solta)
    grupo(c, [*VOO[1:], FRENTE1], "nota-9", 6, de=pouso - 0.29)
    c.roda(toca, t.i("aperte rodar e escute"))
    c.k.som(toca + 0.07, "sino-do-jogo", 0.48)
    jogo(c, rodou + 0.07, 9, de=rodou, ate=toca, linha=3, festa=True)
    jogo(c, toca + 0.49, 9, de=toca, linha=3, festa=True)
    planos.extend(
        [
            (t.i("quando não dá"), "H"),
            (a, 321, 210, 583),
            (t.i("abra a gaveta rosa"), 259, 281, 576),
            (nota + 0.04, 323, 428, 880, 0.53),
            (t.i("ele entra no fim"), 326, 520, 586),
            (ini, 343, 351, 965),
            (pouso, 322, 269, 630, 0.69),
            (t.i("aperte rodar e escute"), *PALCO),
        ]
    )
    return pouso - 0.29


def missao(c, t, sua):
    planos = [(c.de, "H")]
    verde = t.f("rode de novo" if sua else "vou testar de novo", -0.06)
    ini = desloca(c, t, sua, planos, verde)
    ajuste = t.f("lá na mesa", -0.13, 2 if sua else 1)
    planos.append((ini, 342, 340, 603))
    foco(c, "medio", (128, 355), ini, ajuste)
    c.toca(ajuste, 239, 399, fica=0.12)
    a = t.i("gaveta azul", -0.33, 2 if sua else 1)
    b = t.f("a da seta", -0.2, 2 if sua else 1)
    d = t.f("toque em mais um andar" if sua else "toco em mais um andar", -0.07)
    c.abre("mover", b, a, d)
    seta = t.f("mude a seta dele" if sua else "toco na seta", -0.03)
    escolhe = t.f("para o lado da estrela" if sua else "escolho a da frente", -0.04)
    pega(c, "extra-8", "andar", EXTRA, d, b + 0.08, escolhe)
    menu(c, "frente", 3, t.i("mude a seta" if sua else "toco na seta"), seta, escolhe)
    inicio = t.i("rode de novo" if sua else "vou testar de novo")
    c.roda(verde, inicio)
    planos.extend(
        [
            (a, *MOVER),
            (d + 0.11, 336, 322, 869, 0.49),
            (d + 0.94, 337, 430, 511, 0.56),
            (t.i("mude a seta" if sua else "toco na seta"), 339, 637, 819),
            (escolhe + 0.55, 327, 459, 556),
        ]
    )
    if sua:
        foco(c, "campo", (402, 449), t.i("se faltar mais"), inicio)
        jogo(c, verde + 0.07, 9, de=verde, linha=3, festa=True)
        planos.append((inicio, *PALCO))
        planos.extend(P.enviar(c, t))
        solta = None
    else:
        planos.append((inicio, *PALCO))
        solta = desafio(c, t, planos, verde)
    grupo(c, VOO[:1], "quatro-7")
    grupo(c, VOO[1:], "quatro-7", 1, ate=solta)
    grupo(c, PREMIO, "quatro-7", 4, ate=d + 0.25)
    # A segunda pilha recua para abrir espaço ao Tocar.
    recua = None if sua else t.f("toque no tocar", 0.24)
    grupo(c, PREMIO, "extra-8", de=d + 0.25, ate=recua)
    if not sua:
        grupo(c, PREMIO[:2], "nota-9", de=recua)
    mostra(c, FRENTE1, 127, 439, escolhe, solta)
    c.corta(*planos)


AJUSTE[6] = {
    "sha256": "d940c56a9dc0bbb8b0ed90146db34b1594d8646523f80b8334c024e087b88d7c",
    "tempos": [
        [0, 0],
        [17.64, 17.64],
        [17.92, 18.27],
        [18.52, 18.52],
        [30.27, 30.27],
        [30.63, 30.96],
        [31.47, 31.21],
        [31.92, 31.92],
        [50.47, 50.47],
        [50.81, 51.1],
        [51.31, 51.34],
        [52.3, 52.57],
        [52.84, 52.84],
        [80.47, 80.47],
        [81.15, 81.25],
        [81.54, 81.54],
        [97.54, 97.54],
        [97.97, 98.04],
        [98.15, 98.19],
        [111.52, 111.6],
        [111.79, 111.79],
        [115.92, 116.02],
        [116.2, 116.2],
    ],
}


def parte6():
    t = relogio(6)
    inicio = t.i("agora você vai", 0.29)
    vira = t.i(VEZ, -0.04)
    fim = t.i("este voo", -0.14)
    k = Clipe(
        {"id": DEBINHA, "x": 1480, "y": 218, "escala": 1.07, "de": fim - 1.33},
        {"id": P.DEDE, "x": 439, "y": 177, "escala": 1.12, "de": fim - 1.33},
    )
    c = k.cena(None, inicio).montar("do-seu-jeito")
    # A abertura é um detalhe do palco. Os dois grupos ficam fora desse plano.
    finalizado(c, inicio)
    c.corta((None, *PALCO))
    for sua in [False, True]:
        c = k.cena(vira if sua else inicio, fim if sua else vira).montar("do-seu-jeito")
        k.gesto("helena", c.de + 0.33, "apresentar", 1.02, junto=True)
        missao(c, t, sua)
    c = k.cena(fim, None, elenco=("helena", P.DEDE, DEBINHA))
    c.plano("conjunto", "helena", atores=[("helena", 960, 70, 1.12)])
    for i, quem in enumerate((P.DEDE, DEBINHA)):
        k.gesto(quem, fim + 0.27 + i * 0.08, "comemorar", 1.45)
        k.gesto(quem, fim + 0.38, "cara-feliz", 1.63)
    k.gesto("helena", fim + 0.15, "comemorar", 1.51)
    k.gesto("helena", fim + 0.23, "cara-feliz", 1.63)
    k.r["situacoes"] = []
    k.fechar(ID + "6")


if __name__ == "__main__":
    for n in sys.argv[1] if len(sys.argv) > 1 else "123456":
        globals()["parte" + n]()
