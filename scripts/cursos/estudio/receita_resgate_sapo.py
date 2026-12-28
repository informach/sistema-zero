"""O resgate do sapo Uma aula por vez. Partes 1234 e 5678."""

import json
import sys
import receita_cade_passaro as P
import receita_robo_explorador as R
from receita_trilha import RAIZ
from receita_cena_viva import quadro
from arte_cena_viva import CASA
from arte_explorador import MEDIDAS
from relogio_da_fala import Relogio

CURSO, ID = "o-resgate-do-sapo-", "criacao-de-jogos-explorador-a06-p0"
M = json.loads(MEDIDAS.read_text(encoding="utf8"))[CURSO[:-1]]
R.M, R.CURSO = P.M, P.CURSO = M, CURSO
DEDE, DEBINHA = P.DEDE, P.DEBINHA
TEMPOS = json.loads((RAIZ / "scripts/cursos/estudio/resgate-sapo-tempos.json").read_text(encoding="utf8"))


FALA = "Tem alguém precisando de ajuda!"
VEZ = "agora é a sua vez"
MARCA = None
MARCAS_B = None
AJUSTE = {}
POS = {"sapo": (1, 2), "robo": (5, 2)}


def relogio(n, fala=None, quem="zappy"):
    return Relogio(
        "resgate-sapo-tempos.json",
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
        self.parte("base", "base-" + parte)
        self.parte("selo", "selo-rodando")
        self.parte("palco", "palco")
        return self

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
        if nome.endswith(("2", "3", "4", "5", "6", "7", "8")):
            self.emendar(("mao", "contorno", "halo", "gaveta", "ator", "toque"))
            if nome.endswith(("5", "6", "7", "8")):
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
            if nome.endswith(("7", "8")):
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
        "resgate-foco-" + tipo,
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


def mostra(c, arte, x, y, de=None, ate=None):
    c.peca("bloco-fixo" + str(len(c.ids)), CURSO + arte, *c.p(x, y), c.e, de, ate, seca=True)


def menu(c, nome, indice, inicio, entra, sai):
    campo = "campo-" + nome
    item = "item-" + nome + "-" + str(indice)
    foco(c, "campo", campo, inicio, entra)
    c.toca(entra, *c.centro(campo), fica=0.1, leva=min(0.6, entra - inicio))
    c.parte("menu-" + nome, "menu-" + nome, de=entra, ate=sai)
    foco(c, "alvo" if nome in ("ate", "outro") else "item", item, entra + 0.11, sai)
    c.toca(sai, *c.centro(item), fica=0.12, leva=min(0.59, sai - entra - 0.18))


def pos(teste=False, pronto=False):
    x, y, s = M[
        ("cena-pronto-teste" if teste else "cena-pronta") if pronto else "cena-palco-teste" if teste else "cena"
    ]
    if pronto:
        a, b = xy("pronto")
        return 670 + (x - a) * 1.78, 155 + (y - b) * 1.78, s * 1.78
    return x, y, s


def alvo(i, teste=False, pronto=False):
    x, y, s = pos(teste, pronto)
    return x + CASA[0] * (i + 0.5) * s, y + 375 * s


def lagoa(c, n=0, toque=None, pronto=False, ate=None):
    # Som, sinal, resposta, quatro passos de 360 ms, palma, floresta e salto.
    def telas(teste):
        x, y, s = pos(teste, pronto)
        if not pronto:
            x, y, s = *c.p(x, y), s * c.e
        return x, y, round(s, 5)

    sinal = round(toque + 0.36, 3) if toque is not None else None
    if pronto:
        c.peca("palco-espera" if c.n == 6 else "palco-inicial", CURSO + "pronto", 670, 155, 1.78, ate=sinal, seca=True)
    casa = round(toque + 2.52, 3) if toque is not None and n >= 5 else None
    for teste in [False, True] if sinal else [False]:
        x, y, s = telas(teste)
        a, b = (sinal, ate) if teste else (None, sinal or ate)
        nome = str(len(c.ids))
        if teste:
            if pronto:
                c.peca("palco-pronto", CURSO + "pronto-teste", 670, 155, 1.78, a, b, seca=True)
            else:
                c.parte("palco-teste" + nome, "palco-teste", de=a, ate=b)
        c.peca("cena-lagoa" + nome, "cenario-lagoa", x, y, s, a, casa if teste and casa else b, seca=True)
        if teste and casa:
            c.peca("cena-floresta" + nome, "resgate-floresta", x, y, s, casa, b, seca=True)
        for quem, (i, j) in POS.items():
            u, v = x + (CASA[0] * (i + 0.5) - 55) * s, y + 321 * s
            move = []
            if teste and n >= 3:
                if quem == "robo":
                    move = [
                        R.mov(toque + 0.72 + 0.36 * q, (u - (CASA[0] * (q + 1) - (47 if q == 3 else 0)) * s, v), 0.36)
                        for q in range(4)
                    ]
                else:
                    move = [R.mov(toque + 1.8, (u - 47 * s, v), 0.36)]
                    if n >= 6:
                        move.extend(P.pula(c, casa + 0.03, u - 47 * s, v, 70 * s))
            c.peca("ator-" + quem + nome, "ator-" + quem, u, v, s, a, b, seca=True, **({"mover": move} if move else {}))
    if toque is None:
        return
    for i, em, efeito, volume in [
        (1, toque, "bichinho-do-jogo", 0.7),
        (2, sinal, "sino-do-jogo", 0.55),
        (4, toque + 2.16, "palma-do-jogo", 0.48),
    ]:
        if n >= i:
            c.k.som(em, efeito, volume)
    if pronto:
        return
    c.toca(toque, *alvo(1), fica=0.03, leva=0.48)
    foco(c, "sinal", (791, 282), sinal, sinal + 0.97)
    if n >= 2:
        u, v = alvo(5, True)
        c.peca("onda" + str(len(c.ids)), "cade-ondas", *c.p(u - 64, v - 39), 0.43 * c.e, sinal, sinal + 0.35, seca=True)


def jogar(c, em, verde=None):
    lagoa(c, 6, em, True)
    dedos = []
    if verde:
        x, y = 670 + 56 * 1.78, 155 + 50 * 1.78
        c.peca("contorno-bandeira", "contorno-redondo", x - 84, y - 84, 1.4, verde - 1.13, verde, seca=True)
        dedos.append((verde, (x, y), True, 0.56))
    dedos.append((em, alvo(1, False, True), True, 0.51))
    c.mao(round(dedos[0][0] - 0.66, 3), *dedos, sai=em + 0.04, id="mao-joga", fora=(1420, 1130))


AJUSTE[1] = dict(
    sha256="95aae7d2bf9c4300db65059c08cf5f4290dc008a74dda2238c0dc322675ea0da",
    tempos=[[0, 0], [0.2, 0.015], [0.42, 0.41], [1.04, 1.04], [3.12, 3.15], [3.49, 3.38], [5.23, 5.24], [6, 6]],
)


def parte1():
    t = relogio(1, FALA)
    entra, perto, promessa, chamada, sala = (
        t.i("o zappy", -0.09),
        t.i("tem alguém", -0.05),
        t.i("você vai", -0.13),
        t.i("vamos começar", -0.06),
        t.p("vamos começar"),
    )
    k = Clipe(
        dict(id="zappy", x=1190, y=120, escala=1.1, de=round(entra - 0.35, 3), ate=round(promessa + 0.32, 3)),
        dict(id=DEDE, x=1440, y=227, escala=1.07, de=round(chamada - 0.43, 3)),
        dict(id=DEBINHA, x=458, y=256, escala=1.02, de=round(chamada - 0.43, 3)),
    )
    k.r["dialogos"] = [dict(ator="zappy", fala=FALA, tomada=TEMPOS["zappy"]["tomada"])]
    k.oi(entra)
    c = k.cena(entra, promessa, elenco=("helena", "zappy"))
    c.plano("conjunto", "zappy", ate=perto, atores=[("helena", 640, 70, 1.3)])
    c.plano("proximo", "zappy", *quadro(k, 1090, 400, 1240), de=perto, atores=[("helena", 640, 70, 1.3)])
    k.gesto("helena", round(entra + 0.27, 3), "apontar-d", 1.05, "zappy")
    k.gesto("helena", round(perto + 0.35, 3), "olhar", 1.7, "zappy")
    c = k.cena(promessa, chamada)

    jogar(c, t.f("o sapo pede ajuda", -0.42))
    c.plano("conjunto", "helena")
    k.gesto("helena", promessa + 0.3, "apresentar", 1.65)
    c = k.cena(chamada, sala)
    c.plano("medio-da-professora", "helena", 1.97, 960, 324, atores=[("helena", 960, 53, 1.16)])
    k.gesto("helena", chamada + 0.14, "bracos-abertos", 0.61)
    jogo = t.i("no jogo", -0.03)
    c = k.cena(sala, jogo, antes=chamada, elenco=(DEBINHA, DEDE))
    c.peca("fundo", "resgate-patio", 0, 0, fundoIntegral=True, frente=False)
    for nome, x in [("recebe", 1440), ("manda", 458), ("encontro", 903)]:
        c.peca("plaquinha-aro-" + nome, "resgate-aro", x - 206, 881, frente=False, bordaLivre=True)
    k.gesto(DEBINHA, sala + 0.27, "aceno", 1.45)
    k.gesto(DEDE, t.i("o dedé do outro", 0.14), "aceno", 1.21)
    combinado = t.i("vir um coração")
    sinal = t.i("levanta um coração")
    sol = t.i("levantar um sol")
    anda = t.f("de papel", -0.15)
    c.peca("halo-papel", "resgate-coracao", 850, 283, de=combinado, ate=sinal - 0.53, seca=True)
    c.peca(
        "halo-coracao",
        "resgate-placa-coracao",
        584,
        340,
        0.87,
        sinal + 0.15,
        sol - 0.67,
        seca=True,
        frente=False,
        mover=[R.mov(sinal + 0.18, (584, 218), 0.29)],
    )
    c.peca(
        "halo-sol",
        "resgate-placa-sol",
        584,
        340,
        0.87,
        sol + 0.15,
        seca=True,
        frente=False,
        mover=[R.mov(sol + 0.18, (584, 218), 0.29)],
    )
    k.gesto(DEBINHA, sinal + 0.28, "apresentar", sol - sinal - 0.92)
    k.gesto(DEBINHA, sol + 0.28, "apresentar", jogo - sol - 0.43)
    k.gesto(DEDE, anda, "passo-e-volta", 4.36, "plaquinha-aro-encontro-5")
    k.gesto(DEDE, anda + 0.26, "cara-feliz", 1.81)
    k.gesto(DEDE, t.i("não vai", 0.16), "pensar", 1.24)
    k.som(sinal, "tecido", 0.31)
    k.som(sol, "tecido", 0.31)
    c.plano("conjunto", DEBINHA, ate=combinado)
    c.plano("proximo", "halo-papel", *quadro(k, 953, 449, 1550), de=combinado, ate=sinal - 0.57)
    c.plano("conjunto", DEDE, de=sinal - 0.57, ate=sol - 0.49)
    c.plano("proximo", DEDE, *quadro(k, 958, 519, 1740), de=sol - 0.49)
    c = k.cena(jogo, None)
    c.lisa()
    em = t.i("toque só no sapo", 0.37)
    verde = t.f("bandeira verde", -0.15)
    jogar(c, em, verde)
    zoom = t.i("toque na bandeira", -0.25)
    c.plano("conjunto", "helena", ate=zoom)
    c.plano("proximo", "palco-espera", *quadro(k, 1210, 516, 1400), de=zoom, ate=em + 0.36)
    c.plano("proximo", "palco-pronto", *quadro(k, 1230, 516, 1360), de=em + 0.36)
    k.gesto("helena", jogo + 0.21, "apresentar", 1.63)
    k.r["situacoes"] = [
        dict(acao="combinar o sinal", ilustracao="halo-coracao-5"),
        dict(acao="encontro na floresta", ilustracao="palco-pronto-6"),
    ]
    k.fechar(ID + "1")


PALCO = (1066, 391, 630)
FILA = (1056, 600, 571)
AMARELA = (321, 225, 649)
ROSA = (312, 313, 681)
VERDE = (300, 360, 843)
SOM = (339, 298, 552)
ENVIA = (345, 359, 676)
RECEBE = (355, 471, 674)
SINO = (339, 581, 602)
ATE = (351, 471, 735)
SAPO = "bloco-um-0-sz-frame-cv-tocar"
PALMA = "bloco-um-1-sz-cv-som"
BICHO = "bloco-bicho-1-sz-cv-som"
SOL = "bloco-um-2-sz-cv-enviar-sinal"
MANDA = "bloco-manda-2-sz-cv-enviar-sinal"
ROBO = "bloco-dois-3-sz-frame-cv-sinal"
OUVE = "bloco-ouve-3-sz-frame-cv-sinal"
PALMA2 = "bloco-dois-4-sz-cv-som"
TOCA = "bloco-sino-4-sz-cv-som"
VAI = "bloco-tres-5-sz-cv-ir-ate"
VEM = "bloco-sapo-5-sz-cv-ir-ate"


def mesa(k, t, n, sua):
    vira = t.i(VEZ, -0.08)
    c = k.cena(vira if sua else None, None if sua else vira).montar("passo-" + str(n))
    for arte in [SAPO, BICHO, MANDA, OUVE, TOCA, VEM][: [0, 3, 5, 6][n - 1]]:
        c.parte(arte, arte)
    if sua:
        k.gesto("helena", vira + 0.24, "apresentar", 1.12, junto=True)
    return c


def montar(c, t, n, sua):
    # A repetição mantém os mesmos encaixes. O sinal fica visível acima da lagoa.
    vez = 2 if sua else 1
    planos = [(c.de, "H")]
    if n == 1:
        if not sua:
            c.marca(POS["sapo"], t.i("de um lado"), t.i("do outro"))
            c.marca(POS["robo"], t.i("do outro"), t.i("uma história"))
            planos.extend([(t.i("de um lado", -0.08), *PALCO), (t.i("uma história"), "H")])
        inicio = t.i("escolha o sapo embaixo" if sua else "eu toco no sapo embaixo", -0.05)
        escolhe = t.f("embaixo do palco", -0.18, vez)
        a = t.i("gaveta amarela", -0.31, vez)
        abre = t.f("a da bandeira", -0.36, vez)
        toque = t.f("ao tocar", -0.14, vez)
        c.escolhe("sapo", escolhe, inicio)
        c.abre("quando", abre, a, toque, "quando-sapo")
        pega(c, "um-0", "tocar", SAPO, toque, abre + 0.11)
        rosa = t.i("gaveta rosa", -0.35, vez)
        abre2 = t.f("a da música", -0.31, vez)
        som = t.f("toque no som" if sua else "toco no som", -0.07)
        campo = t.f("toque na palma do bloco" if sua else "eu toco na palma", -0.12)
        bicho = t.f("pode ser o bichinho" if sua else "escolho o bichinho", -0.21)
        c.abre("som", abre2, rosa, som)
        pega(c, "um-1", "som", PALMA, som, abre2 + 0.09, bicho)
        menu(c, "som", 2, t.i("toque na palma do bloco" if sua else "ele veio com a palma"), campo, bicho)
        c.parte("bloco-bicho", BICHO, de=bicho)
        verde = t.i("gaveta verde", -0.37, vez)
        abre3 = t.f("a da estrela", -0.38, vez)
        envia = t.f("toque no enviar" if sua else "eu toco no bloco", -0.09)
        c.abre("cena", abre3, verde, envia)
        pega(
            c,
            "um-2",
            "envia",
            SOL,
            envia,
            abre3 + 0.11,
            t.f("escolha o coração" if sua else "eu escolho o coração", -0.17),
        )
        entra = t.f("toque no sol do bloco" if sua else "eu toco no sol", -0.15)
        sai = t.f("escolha o coração" if sua else "eu escolho o coração", -0.17)
        foco(c, "campo", "campo-envia", t.i("agora toque" if sua else "ele veio com o sol"), entra)
        c.toca(entra, *c.centro("campo-envia"), fica=0.07)
        c.parte("menu-envia", "menu-envia", de=entra, ate=sai)
        if not sua:
            foco(c, "item", "item-envia-0", t.i("sol lua"), t.i("lua"))
            foco(c, "item", "item-envia-1", t.i("lua"), t.i("lua e coração", 0.56))
        foco(c, "item", "item-envia-2", entra + 0.08 if sua else t.i("lua e coração", 0.56), sai)
        c.toca(sai, *c.centro("item-envia-2"), fica=0.06, leva=0.42)
        c.parte("bloco-manda", MANDA, de=sai)
        planos.extend(
            [
                (inicio, *FILA),
                (a, *AMARELA),
                (rosa, *ROSA),
                (som + 0.9, *SOM, 0.52),
                (verde, *VERDE),
                (abre3 + 0.58, *AMARELA, 0.48),
                (envia + 0.72, *ENVIA, 0.51),
            ]
        )
        play = t.f("botão verde" if sua else "em cima do jogo", -0.21, vez if sua else None)
        sapo = t.f("toque no sapo lá no palco" if sua else "jogo toco no sapo", -0.23)
        if not sua:
            c.anel(*alvo(5, True), 0.55, t.i("olhe para o robô"), t.i("ainda não", 0.22))
    elif n == 2:
        inicio = t.i("escolha o robô" if sua else "eu toco no robô", -0.06)
        escolhe = t.f("embaixo do palco", -0.19, vez)
        c.escolhe("robo", escolhe, inicio)
        a = t.i("gaveta amarela", -0.38, vez)
        abre = t.f("a da bandeira", -0.29, vez)
        toque = t.f("toque no receber" if sua else "eu toco no bloco", -0.12)
        campo = t.f("toque no sol do bloco" if sua else "no sol do robô", -0.18)
        recebe = t.f("escolha o coração" if sua else "escolho o coração", -0.17)
        c.abre("quando", abre, a, toque, "quando-robo")
        pega(c, "dois-3", "recebe", ROBO, toque, abre + 0.12, recebe)
        if not sua:
            foco(c, "campo", "campo-envia", t.i("o sapo manda um"), t.i("então eu"))
            foco(c, "campo", "campo-recebe", t.i("que figura"), t.i("então eu"))
        menu(c, "recebe", 2, t.i("toque no sol" if sua else "então eu"), campo, recebe)
        c.parte("bloco-ouve", OUVE, de=recebe)
        rosa = t.i("gaveta rosa", -0.32, vez)
        abre2 = t.f("a da música", -0.25, vez)
        som = t.f("toque no som" if sua else "toco no som", -0.07)
        palma = t.f("toque na palma do bloco" if sua else "toco na palma", -0.09)
        sino = t.f("pode ser o sino" if sua else "escolho o sino", -0.17)
        c.abre("som", abre2, rosa, som)
        pega(c, "dois-4", "som", PALMA2, som, abre2 + 0.12, sino)
        menu(c, "sino", 1, t.i("toque na palma do bloco" if sua else "toco na palma"), palma, sino)
        c.parte("bloco-sino", TOCA, de=sino)
        planos.extend(
            [
                (inicio, *FILA),
                (a, *AMARELA),
                (abre + 0.71, 336, 471, 674, 0.56),
                (toque + 0.85, 375, 413, 559, 0.56),
                (campo - 0.56, 408, 503, 698, 0.54),
                (rosa, *ROSA),
                (som + 0.72, *SINO, 0.48),
            ]
        )
        play = t.f("aperte rodar" if sua else "apertar rodar", -0.08)
        sapo = t.f("toque só no sapo" if sua else "tocar só no sapo", -0.06)
    elif n == 3:
        baixo = t.i("toque no som do robô" if sua else "o de baixo", -0.12)
        if not sua:
            compara = t.i("na mesa tem", -0.12)
            planos.extend([(1.48, *PALCO), (compara, 484, 355, 1050)])
            foco(c, "som", BICHO, t.i("o de cima", -0.19), baixo)
            u, v = alvo(1)
            c.marca(POS["sapo"], 1.61, 2.76)
            c.marca(POS["robo"], 2.97, compara)
        toca = t.f("robô lá na mesa" if sua else "eu toco no som do robô", -0.12)
        foco(c, "som", TOCA, baixo, toca + 0.18)
        c.toca(toca, *c.centro(TOCA, 0.28, 0.5))
        a = t.i("gaveta azul", -0.33, vez)
        abre = t.f("a da seta", -0.21, vez)
        toque = t.f("toque no ir até" if sua else "eu toco no bloco", -0.06)
        campo = t.f("toque na figura do ir até" if sua else "eu toco nela", -0.09)
        sai = t.f("escolha o sapo" if sua else "escolho o sapo", -0.17)
        c.abre("mover", abre, a, toque)
        pega(c, "tres-5", "ate", VAI, toque, abre + 0.12, sai)
        menu(c, "ate", 4, t.i("toque na figura" if sua else "a figura de dentro", -0.09), campo, sai)
        c.parte("bloco-vem", VEM, de=sai)
        planos.extend(
            [
                (baixo + 0.55 if not sua else baixo, 349, 537, 683),
                (a, 288, 288, 651),
                (toque + 0.02, 339, 466, 920, 0.69),
                (toque + 0.84, 332, 592, 594, 0.56),
                (campo - 0.52, 343, 470, 873, 0.48),
            ]
        )
        play = t.f("aperte rodar" if sua else "apertar rodar", -0.08)
        sapo = t.f("depois toque no sapo", -0.04) if sua else t.p("quem vai sair do lugar", 0.69)
    else:
        return
    desde = t.i("aperte rodar" if sua else "eu aperto rodar" if n == 1 else "vou apertar rodar", -0.19)
    c.roda(play, desde)
    lagoa(c, n, sapo)
    planos.append((desde, *PALCO))
    if sua:
        planos.append(c.verifica(t))
    c.corta(*planos)


def duas(n):
    k = Clipe()
    t = relogio(n + 1)
    if n == 2:
        t = Relogio("resgate-sapo-tempos.json", 3, R.CENAS[ID + "3"], FRASE, AJUSTE[3], "robo", REGRAVA)
        k.r["dialogos"] = [
            dict(ator="helena", fala=FRASE, tomada=TEMPOS["robo"]["tomada"], regravacao=True, retiming=REGRAVA)
        ]
    for sua in [False, True]:
        c = mesa(k, t, n, sua)
        montar(c, t, n, sua)
    k.gesto("helena", 0.18, "apresentar", 1.26)
    k.r["situacoes"] = [
        dict(
            acao="testar a resposta ao sinal",
            ilustracao=next(x["id"] for x in k.r["pecas"] if x["id"].startswith("palco-teste")),
        )
    ]
    k.fechar(ID + str(n + 1))


AJUSTE[2] = dict(
    sha256="3b07d6d29dc6160c685834f07685cb47101cb0e882fc9f33acfd944429278d3c",
    tempos=[
        [0, 0],
        [0.03, 0.02],
        [0.19, 0.34],
        [0.77, 0.38],
        [0.84, 0.8],
        [1.28, 1.28],
        [53, 53],
        [55.43, 55.12],
        [55.74, 55.74],
        [65, 65],
        [66.15, 66.15],
        [66.44, 66.77],
        [66.54, 67.23],
        [66.58, 67.39],
        [67.4, 67.41],
        [67.79, 67.85],
        [68.34, 68.52],
        [68.37, 68.62],
        [69.05, 68.65],
        [69.26, 69.24],
        [70, 70],
        [71.32, 71.44],
        [71.78, 71.5],
        [71.89, 71.64],
        [72.11, 72.32],
        [72.17, 72.77],
        [72.88, 72.83],
        [73.39, 73.41],
        [75, 75],
        [108, 108],
        [109.83, 110.13],
        [110.49, 110.51],
        [113.25, 113.23],
        [114.09, 114.32],
        [114.61, 114.66],
        [116, 116],
        [117.1, 117.24],
        [117.18, 117.65],
        [117.26, 117.74],
        [118, 118],
        [119.87, 119.96],
        [120.54, 120.35],
        [120.65, 120.65],
        [124.41, 124.55],
        [124.65, 124.65],
    ],
)


def parte2():
    duas(1)


FRASE = "Eu toco no robô, embaixo do palco."
REGRAVA = [
    [0, 0],
    [0.49, 0.025],
    [0.65, 0.21],
    [0.73, 0.51],
    [0.77, 0.665],
    [1.09, 1.12],
    [1.35, 1.34],
    [2.27, 2.43],
    [2.71, 2.71],
]

AJUSTE[3] = dict(
    sha256="3a5191a8be14fa45f86ae1757d5fc508cd3ed748526eeb6316c1d31837d95d4d",
    tempos=[
        [0, 0],
        [0.97, 0.8],
        [1.33, 1.12],
        [1.41, 1.16],
        [1.6, 1.63],
        [2.04, 1.69],
        [2.41, 2.41],
        [5, 5],
        [8, 8.15],
        [8.5, 8.52],
        [20, 20],
        [21.97, 21.7],
        [22.07, 21.84],
        [22.19, 22.22],
        [22.63, 22.4],
        [22.87, 22.87],
        [27.27, 27.27],
        [27.9, 27.62],
        [27.94, 27.8],
        [28.22, 28.22],
        [28.99, 28.99],
        [29.46, 29.67],
        [29.49, 29.93],
        [30.38, 29.98],
        [30.76, 30.74],
        [31, 31],
        [78, 78],
        [78.76, 79.01],
        [79.08, 79.09],
        [80, 80],
        [85.38, 85.5],
        [86.06, 85.92],
        [86.33, 86.33],
        [87.63, 87.63],
    ],
)


def parte3():
    duas(2)


AJUSTE[4] = dict(
    sha256="f2a02bddf209ade1e001aad8ff2d0298f2cc645009057b4a95a807cb735c12c3",
    tempos=[
        [0, 0],
        [0.89, 0.95],
        [1.32, 1.02],
        [1.52, 1.36],
        [1.79, 1.79],
        [30, 30],
        [33.41, 33.41],
        [34.03, 33.7],
        [34.62, 34.48],
        [35.28, 35.28],
        [39.04, 39.17],
        [39.09, 39.62],
        [39.66, 39.65],
        [40.54, 40.54],
        [40.88, 40.88],
        [41.19, 41.63],
        [42.03, 42.03],
        [45.66, 45.66],
        [46.01, 46.12],
        [46.07, 46.63],
        [46.68, 46.68],
        [49, 49],
        [50.19, 50.1],
        [50.33, 50.41],
        [51.31, 51.31],
        [62.21, 62.21],
        [62.42, 62.63],
        [62.89, 62.89],
        [67.26, 67.26],
        [67.81, 67.59],
        [68.04, 68.04],
        [69.31, 69.31],
    ],
)


def parte4():
    duas(3)


if __name__ == "__main__":
    for n in sys.argv[1] if len(sys.argv) > 1 else "1234":
        globals()["parte" + n]()
