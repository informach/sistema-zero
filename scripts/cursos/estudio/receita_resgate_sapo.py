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
                if nome.endswith(("7", "8")):
                    comum += ("grande-",)
                if nome.endswith("8"):
                    comum += ("cena-", "ator-robo", "ator-sapo", "onda", "halo-", "selo")
                # Ao juntar as peças, termine a janela na troca de plano.
                # Sem isso, a margem de saída de 0,3 s invade a próxima mesa.
                for p in self.r["pecas"]:
                    if p["id"].startswith(comum):
                        cena = self.cenas[int(p["id"].rsplit("-", 1)[1]) - 1]
                        if cena.ate is not None and p.get("ate", 0) > cena.ate:
                            alvo = any(q["alvo"] == p["id"] for q in self.r["camera"])
                            cartao = nome.endswith("8") and p["id"].startswith("grande-")
                            p["ate"] = cena.ate if alvo or cartao else round(cena.ate - 0.045, 3)
                        # O cenário também reaparece ao remontar a mesa. Não deixe a
                        # lagoa aparecer por cima dos cartões no plano anterior.
                        if p.get("de", 999) < (cena.de or -1) and (
                            p["id"].startswith("bloco-") or nome.endswith("8")
                        ):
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

            if nome.endswith("8"):
                compactar(self.r["pecas"])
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
            fim_ator = b
            if n >= 7 and teste and quem == "sapo":
                fim_ator = round(casa + 0.65, 3)
                alegria(c, fim_ator, b)
            c.peca(
                "ator-" + quem + nome,
                "ator-" + quem,
                u,
                v,
                s,
                a,
                fim_ator,
                seca=True,
                **({"mover": move} if move else {}),
            )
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


SEQ = [
    SAPO,
    BICHO,
    MANDA,
    OUVE,
    TOCA,
    VEM,
    "bloco-junto-6-sz-frame-cv-encostar",
    "bloco-quatro-7-sz-cv-som",
    "bloco-mata-8-sz-cv-mudar-cena",
    "bloco-casa-9-sz-frame-cv-cena",
    "bloco-seis-10-sz-cv-pular",
    "bloco-sete-11-sz-cv-cara",
    "bloco-mais-12-sz-frame-cv-cena",
    "bloco-extra-13-sz-cv-som",
]
ENC = "bloco-quatro-6-sz-frame-cv-encostar"
TROCA = "bloco-cinco-8-sz-cv-mudar-cena"
LUGAR = "bloco-seis-9-sz-frame-cv-cena"
EXTRA = "bloco-extra-12-sz-frame-cv-cena"


def posicao(etapa, i):
    x, y = xy(f"pos-{etapa}-{i}")
    return x - 1, y - 1


def pilhas(c, etapa, n, de=None, ate=None, inicio=0):
    # Só a região útil da mesa, excluindo a coluna de gavetas e o rodapé.
    for i in range(inicio, n):
        arte = SEQ[i]
        x, y = posicao(etapa, i)
        w, h = M[CURSO + arte][2:]
        if y + h <= 81 or y >= 883 or x + w <= 105 or x >= 762:
            continue
        if x < 105 or y < 81 or x + w > 762 or y + h > 883:
            arte = "resgate-recorte-" + etapa + "-" + str(i)
            x, y = max(x, 105), max(y, 81)
        else:
            arte = CURSO + arte
        c.peca("bloco-mesa" + str(len(c.ids)), arte, *c.p(x, y), c.e, de, ate, seca=True)


def mostra_encontro(c, t, sua):
    vez = 2 if sua else 1
    ini = t.i("escolha o robô" if sua else "eu toco no robô", -0.1)
    se = t.f("embaixo do palco", -0.1, vez)
    amarelo = t.i("gaveta amarela", -0.36, vez)
    abre = t.f("a da bandeira", -0.26, vez)
    enc = t.f("toque no encostar" if sua else "eu toco no bloco", -0.13)
    estrela = t.f("encostar a estrela" if sua else "eu toco na estrela", -0.15)
    sapo = t.f("escolha o sapo" if sua else "escolho o sapo", -0.1)
    rosa = t.i("gaveta rosa", -0.3, vez)
    som = t.f("a da música", -0.25, vez)
    palma = t.f("toque no som" if sua else "toco no som", -0.07)
    rodar = t.f("aperte rodar" if sua else "vou apertar rodar", -0.05)
    palco = t.i("aperte rodar" if sua else "vou apertar rodar", -0.14)
    tocar = t.f("depois toque no sapo" if sua else "eu toco no sapo", -0.03)
    desliza = round(palma + 0.32, 3)
    pilhas(c, "passo-4", 6, ate=desliza)
    pilhas(c, "quatro-7", 7, de=desliza)
    c.escolhe("robo", se, ini)
    c.abre("quando", abre, amarelo, enc, "quando-robo")
    pega(c, "quatro-6", "enc", ENC, enc, abre + 0.11, sapo)
    if not sua:
        foco(c, "campo", (344, 792), t.i("a primeira é"), t.i("então eu toco"))
    menu(c, "outro", 4, t.i("toque na segunda" if sua else "então eu toco"), estrela, sapo)
    c.parte("bloco-junto", SEQ[6], de=sapo, ate=desliza)
    c.abre("som", som, rosa, palma)
    pega(c, "quatro-7", "som", SEQ[7], palma, som + 0.1)
    c.roda(rodar, palco)
    lagoa(c, 4, tocar)
    u, v = alvo(1, True)
    foco(c, "dupla", (u - 47, v - 29), tocar + 2.22, tocar + 3.49 if sua else c.ate)
    cortes = [
        (c.de, "H"),
        (ini, *FILA),
        (amarelo, *AMARELA),
        (enc + 0.03, 536, 519, 1260),
        (enc + 0.85, 368, 776, 626, 0.56),
        (estrela - 0.55, 460, 627, 925, 0.45),
        (rosa, *ROSA),
        (palma + 0.02, 686, 482, 1500),
        (palma + 0.78, 365, 762, 678, 0.56),
        (palco, *PALCO),
    ]
    if sua:
        cortes.append(c.verifica(t))
    else:
        cortes.append((tocar + 2.48, 1010, 452, 602, 0.5))
    c.corta(*cortes)


AJUSTE[5] = dict(
    sha256="5f1a2daafc99feb0a3e728edf987ccffac5b459503ee6ae42bd82370593dc7fd",
    tempos=[
        [0, 0],
        [0.43, 0.48],
        [0.47, 0.74],
        [0.76, 0.88],
        [1.21, 1.21],
        [49, 49],
        [52.25, 52.28],
        [52.3, 52.83],
        [53, 53],
        [56.93, 56.93],
        [57.69, 57.33],
        [57.74, 57.87],
        [58.16, 58.16],
        [84.43, 84.43],
        [85.09, 85.05],
        [85.3, 85.26],
        [86.58, 86.58],
        [86.86, 87.22],
        [86.87, 87.48],
        [87.03, 87.89],
        [87.89, 87.93],
        [88.96, 88.96],
        [89.47, 89.36],
        [90.48, 90.48],
        [91.09, 91.09],
    ],
)


def parte5():
    k = Clipe()
    t = relogio(5)
    entra = t.i("a gente toca", -0.17)
    volta = t.i("hoje a gente", 0.25)
    vira = t.i(VEZ, -0.06)
    k.oi(entra)
    c = k.cena(entra, volta).montar("passo-4")
    pilhas(c, "passo-4", 6)
    lagoa(c, 3, t.f("a gente toca no sapo", -0.12))
    c.corta((entra, *PALCO))
    for sua in [False, True]:
        c = k.cena(vira if sua else volta, None if sua else vira).montar("passo-4")
        k.gesto("helena", c.de + 0.21, "apresentar", 1.18, junto=True)
        mostra_encontro(c, t, sua)
    k.r["situacoes"] = [
        dict(
            acao="tocar uma palma ao encostar",
            ilustracao=next(p["id"] for p in k.r["pecas"] if p["id"].startswith("bloco-junto")),
        )
    ]
    k.fechar(ID + "5")


def sobe(c, em, n, distancia):
    # O movimento só começa quando a mão já alcançou a área sem blocos.
    ini, fim = round(em - 0.71, 3), round(em + 1.21, 3)
    baixo = 800
    for i in range(n):
        a, b = posicao("do-seu-jeito", i)
        c.peca(
            "bloco-rola" + str(i),
            CURSO + SEQ[i],
            *c.p(a, b),
            c.e,
            ini,
            fim,
            seca=True,
            bordaLivre=True,
            mover=[R.mov(em, c.p(a, b - distancia), 1.2)],
        )
    c.peca("bloco-bordas", "resgate-bordas-" + str(n), *c.p(0, 0), c.e, ini, fim, seca=True, bordaLivre=True)
    c.peca("halo-guia", "guarda-sobe", *c.p(610, 294), c.e, ini, fim + 0.12, seca=True)
    c.dedo(
        [(em, 644, baixo, True, 0.54), (em + 1.18, 644, baixo - distancia, False, 1.15)],
        em + 1.27,
        id="mao-arrasta",
        fora=(1300, 1130),
    )
    return ini, fim


def juntos(c, floresta=False, pronto=False):
    x, y, s = pos(False, pronto)
    if pronto:
        c.peca("palco-pronto", CURSO + "pronto", 670, 155, 1.78, seca=True)
    else:
        x, y, s = *c.p(x, y), c.e * s
    c.peca("cena-mata", "resgate-floresta" if floresta else "cenario-lagoa", x, y, s, seca=True)
    for quem, d in [("sapo", -47), ("robo", 47)]:
        c.peca("ator-" + quem, "ator-" + quem, x + (CASA[0] * 1.5 - 55 + d) * s, y + 321 * s, s, seca=True)


def teste(c, t, n, sua):
    play = t.f("aperte rodar" if sua else "apertar rodar" if n == 5 else "aperto rodar", -0.08)
    sapo = t.f("depois toque no sapo" if sua else "tocar no sapo" if n == 5 else "e toco no sapo", -0.08)
    desde = t.i(
        "aperte rodar" if sua else "vou apertar rodar" if n == 5 else "vamos ver", 0.39 if n == 6 and not sua else -0.22
    )
    c.roda(play, desde)
    lagoa(c, n, sapo)
    out = [(desde, *PALCO), (sapo + 1.48, 971, 443, 607, 0.64)]
    if sua:
        out.append(c.verifica(t))
    return out


FALA_B = "Agora ele leva o sapo para casa!"
MARCAS_B = [
    [0, 0],
    [0.35, 0.11],
    [0.56, 0.62],
    [0.91, 0.89],
    [1.17, 1.24],
    [1.22, 1.31],
    [1.51, 1.56],
    [1.54, 1.61],
    [1.56, 1.72],
    [1.6, 1.93],
    [2.46, 2.02],
    [2.47, 2.06],
    [2.48, 2.38],
    [2.49, 2.49],
    [2.52, 2.72],
    [3.04, 3.04],
]


def troca(c, t, sua):
    vez = 2 if sua else 1
    ini = t.i("toque no som" if sua else "na mesa procure", -0.17)
    toca = t.f("lá na mesa" if sua else "eu toco no som", -0.07)
    a = t.i("gaveta verde", -0.3, vez)
    verde = t.f("a da estrela", -0.17, vez)
    muda = t.f("toque no mudar cena" if sua else "eu toco no bloco", -0.09)
    campo = t.f("toque na figura" if sua else "eu toco na figura do lugar", -0.06)
    mata = t.f("escolha a floresta" if sua else "eu escolho a floresta", -0.11)
    planos = [(c.de, "H")]
    if not sua:
        rola = t.i("arraste o fundo", 0.33)
        antes, fim = sobe(c, rola, 8, 382.51)
        pilhas(c, "do-seu-jeito", 8, ate=antes)
        planos.extend([(ini, 561, 690, 1172), (rola - 0.94, 663, 480, 1384), (fim + 0.07, 355, 558, 686, 0.54)])
        inicio = fim
    else:
        inicio = ini
        planos.append((ini, 355, 558, 686))
    pilhas(c, "mata-8", 8, de=None if sua else fim)
    foco(c, "som", posicao("mata-8", 7), inicio, toca + 0.09)
    c.toca(toca, *c.centro("pos-mata-8-7", 0.29, 0.45))
    c.abre("cena", verde, a, muda)
    pega(c, "cinco-8", "muda", TROCA, muda, verde + 0.12, mata)
    if sua:
        menu(c, "muda", 1, t.i("toque na figura"), campo, mata)
    else:
        foco(c, "campo", "campo-muda", t.i("eu toco na figura"), campo)
        c.toca(campo, *c.centro("campo-muda"), fica=0.08)
        c.parte("menu-muda", "menu-muda", de=campo, ate=mata)
        marcas = [
            t.i("a praia", -0.12),
            t.i("a floresta a noite", -0.09),
            t.i("a noite", -0.08),
            t.i("a lagoa", -0.13),
            t.i("eu escolho"),
            mata,
        ]
        for i, (desde, ate) in enumerate(zip(marcas, marcas[1:])):
            foco(c, "alvo", "item-muda-" + str(i if i < 4 else 1), desde, ate)
        c.toca(mata, *c.centro("item-muda-1"), fica=0.09)
    c.parte("bloco-mata", SEQ[8], de=mata)
    planos.extend(
        [
            (a, *VERDE),
            (verde + 0.68, 323, 225, 646, 0.51),
            (muda + 0.03, 453, 454, 1020),
            (muda + 0.83, 348, 595, 634, 0.52),
            (campo - 0.51, 399, 560, 743, 0.49),
        ]
    )
    c.corta(*planos, *teste(c, t, 5, sua))


AJUSTE[6] = dict(
    sha256="a4c3419c02184fe57ba236d12addcd0f1a7d9dc4e00af13fb7521869f4562e0d",
    tempos=[
        [0, 0],
        [0.89, 0.92],
        [0.92, 1.11],
        [1.29, 1.29],
        [4.05, 4.05],
        [4.72, 5.07],
        [4.93, 5.66],
        [5.82, 5.82],
        [7.46, 7.49],
        [8.13, 7.78],
        [8.25, 8.37],
        [8.37, 8.82],
        [9.09, 9.1],
        [10.48, 10.48],
        [38, 38],
        [38.44, 38.12],
        [38.51, 38.24],
        [38.62, 38.61],
        [40.13, 40.13],
        [41.07, 41.11],
        [41.81, 41.51],
        [41.88, 41.7],
        [42.12, 42.18],
        [42.54, 42.54],
        [73.05, 73.05],
        [75.39, 75.39],
        [75.79, 75.94],
        [75.85, 76.29],
        [76.3, 76.32],
        [77.77, 77.77],
        [78.24, 78.1],
        [79.22, 79.22],
    ],
)


def parte6():
    t = relogio(6, FALA_B, "debinha")
    entra, volta, vira = t.i(FALA_B, -0.07), t.i("isso", -0.21), t.i(VEZ, -0.09)
    k = Clipe(dict(id=DEBINHA, x=291, y=243, escala=1.21, de=entra - 0.31, ate=volta + 0.29))
    k.r["dialogos"] = [dict(ator=DEBINHA, fala=FALA_B, tomada=TEMPOS["debinha"]["tomada"], retiming=MARCAS_B)]
    c = k.cena(None, entra).montar("passo-5")
    lagoa(c, 4, 0.95)
    c.corta((None, *PALCO), (3.14, 971, 441, 606, 0.53))
    c = k.cena(entra, volta, elenco=(DEBINHA,))
    c.lisa()
    juntos(c, pronto=True)
    c.plano("conjunto", DEBINHA)
    k.gesto(DEBINHA, entra + 0.23, "apontar-d", 1.82, "ator-sapo-2")
    for sua in [False, True]:
        c = k.cena(vira if sua else volta, None if sua else vira).montar("passo-5")
        k.gesto("helena", c.de + 0.21, "apresentar", 1.41, junto=True)
        troca(c, t, sua)
    k.r["situacoes"] = [dict(acao="trocar o lugar da história", ilustracao="bloco-mata-3")]
    k.fechar(ID + "6")


def ilustracoes(k, de, ate, nomes, marcas, resolve=False):
    c = k.cena(de, ate)
    c.lisa()
    c.plano("conjunto", "helena")
    tam = 0.99 if len(nomes) == 3 else 0.786
    for i, nome in enumerate(nomes):
        x = 566 + i * (437 if len(nomes) == 3 else 333)
        y = 370 if len(nomes) == 3 else 392
        fim = marcas[i + 1] if i + 1 < len(nomes) else (ate if resolve else marcas[i] + 1.05)
        c.peca("grande-" + nome, "resgate-carta-" + nome, x, y, tam, de=marcas[i] if resolve else None, seca=True)
        c.peca("contorno-opcao" + str(i), "resgate-escolha", x, y, tam, marcas[i], fim, seca=True)
    k.gesto("helena", de + 0.18, "apresentar", 1.26, junto=True)


def festa_sapo(c, t, sua):
    vez = 2 if sua else 1
    em = t.i("escolha o sapo" if sua else "quem vai comemorar", -0.06)
    toca = t.f("embaixo do palco", -0.1, vez)
    abre = t.f("a da bandeira", -0.2, vez)
    amarelo = t.i("gaveta amarela", -0.32, vez)
    encaixa = t.f("toque no na cena" if sua else "eu toco no bloco", -0.08)
    campo = t.f("toque na figura do lugar" if sua else "eu toco na figura do lugar", -0.06)
    mata = t.f("escolha a floresta" if sua else "escolho a floresta", -0.12)
    azul = t.i("gaveta azul", -0.3, vez)
    seta = t.f("a da seta", -0.24, vez)
    pula = t.f("toque no pular" if sua else "toco no pular", -0.06)
    move = round(encaixa + 0.24, 3)
    troca = round(pula + 0.21, 3)
    pilhas(c, "mata-8", 9, ate=move, inicio=0 if sua else 6)
    pilhas(c, "seis-9", 1, de=move, ate=troca)
    pilhas(c, "seis-10", 10, de=troca, inicio=9)
    c.escolhe("sapo", toca, em)
    c.abre("quando", abre, amarelo, encaixa, "quando-sapo")
    pega(c, "seis-9", "lugar", LUGAR, encaixa, abre + 0.1, mata)
    menu(c, "lugar", 1, t.i("toque na figura" if sua else "eu toco na figura"), campo, mata)
    c.parte("bloco-casa", SEQ[9], de=mata, ate=troca)
    c.abre("mover", seta, azul, pula)
    pega(c, "seis-10", "pulo", SEQ[10], pula, seta + 0.1)
    return [
        (em, *FILA),
        (amarelo, *AMARELA),
        (abre + 0.66, 330, 336, 649, 0.47),
        (encaixa + 0.02, 461, 229, 829),
        (encaixa + 0.84, 546, 179, 610, 0.51),
        (campo - 0.45, 557, 248, 776, 0.45),
        (azul, 289, 232, 657),
        (pula + 0.72, 478, 191, 608, 0.54),
    ]


AJUSTE[7] = dict(
    sha256="51e3b024f3d2e39bcb547b20fa8b4ed1b64ad385bf926b8a1714ded14b67181d",
    tempos=[
        [0, 0],
        [28, 28],
        [32, 32],
        [38.9, 38.9],
        [39.45, 39.31],
        [39.84, 39.84],
        [40.9, 40.62],
        [41.05, 40.68],
        [41.34, 41.34],
        [43.99, 43.99],
        [44.12, 44.51],
        [44.18, 44.74],
        [44.2, 44.86],
        [44.91, 44.92],
        [46, 46],
        [53, 53],
        [54.85, 54.85],
        [55.21, 55.02],
        [55.43, 55.45],
        [55.67, 55.7],
        [55.86, 56.28],
        [56.16, 56.7],
        [56.89, 56.94],
        [58, 58],
        [76.98, 76.98],
        [77.23, 77.47],
        [77.77, 77.79],
        [79.91, 79.91],
        [80.37, 80.53],
        [80.4, 80.88],
        [81.02, 80.91],
        [81.2, 81.22],
        [82.4, 82.4],
        [84.36, 84.36],
    ],
)


def parte7():
    k = Clipe()
    t = relogio(7)
    inicio = t.i("quem vai comemorar", -0.18)
    pergunta = t.i("pense na ordem", -0.12)
    faz = t.i("vamos ver", 0.37)
    resposta = t.i("primeiro o robô", -0.04)
    vira = t.i(VEZ, -0.04)
    c = k.cena(None, inicio).montar("passo-6")
    juntos(c, True)
    c.corta((None, *PALCO), (t.i("falta o último"), 916, 462, 603, 0.51))
    c = k.cena(inicio, pergunta).montar("passo-6")
    lagoa(c)
    c.corta(*festa_sapo(c, t, False))
    ilustracoes(
        k,
        pergunta,
        faz,
        ["salto", "passos", "arvores"],
        [t.i("o sapo pula", -0.08, 1), t.i("o robô anda", -0.06, 1), t.i("a floresta aparece", -0.1)],
    )
    c = k.cena(faz, resposta).montar("passo-6")
    planos = teste(c, t, 6, False)
    c.corta((faz, *PALCO), *planos[1:])
    ilustracoes(
        k, resposta, vira, ["passos", "arvores", "salto"], [resposta, t.i("depois aparece"), t.i("e por último")], True
    )
    c = k.cena(vira, None).montar("passo-6")
    k.gesto("helena", vira + 0.16, "apresentar", 1.22, junto=True)
    c.corta((vira, "H"), *festa_sapo(c, t, True), *teste(c, t, 6, True))
    k.r["situacoes"] = [dict(acao="prever a ordem do resgate", ilustracao="grande-passos-3")]
    k.fechar(ID + "7")


ORDEM = ["chamado", "passos", "dupla", "salto"]


def alegria(c, desde, ate=None):
    u, v = alvo(1, True)
    x, y = pos(True)[:2]
    s = pos(True)[2]
    c.peca("ator-feliz", "resgate-sorri", *c.p(u - 102 * s, v - 54 * s), c.e * s, desde, ate, seca=True)
    c.peca("halo-feliz", "resgate-brilho", *c.p(u - 107 * s, v - 110 * s), c.e * s, desde, desde + 0.65, seca=True)


def escolha(c, t, sua):
    vez = 2 if sua else 1
    move = t.i("arraste o fundo" if sua else "arrasto pra cima", 0.08)
    olha = t.i("procure o pular" if sua else "vou procurar", -0.11)
    toca = t.f("toque no pular" if sua else "toco no pular", -0.08)
    roxa = t.i("gaveta roxa", -0.29, vez)
    abre = t.f("a da carinha", -0.17, vez)
    cara = t.i("rostinho feliz", 0.31, 2) if sua else t.f("toco na carinha", -0.04)
    play = t.f("aperte rodar" if sua else "aperto rodar", -0.08)
    palco = t.i("aperte rodar" if sua else "vou testar", 0.41 if sua else -0.09)
    sapo = t.f("toque no sapo" if sua else "toco no sapo", -0.04)
    troca = round(cara + 0.21, 3)
    fim = round(move + 1.21, 3)
    for i in range(11):
        x, y = posicao("do-seu-jeito", i)
        c.peca(
            "bloco-rola" + str(i),
            CURSO + SEQ[i],
            *c.p(x, y),
            c.e,
            round(olha + 0.2, 3) if i >= 7 else c.de,
            troca,
            seca=True,
            bordaLivre=True,
            mover=[R.mov(move, c.p(x, y - 594), 1.2)],
        )
    c.peca("bloco-bordas", "resgate-bordas-11", *c.p(0, 0), c.e, c.de, troca, seca=True, bordaLivre=True)
    c.peca("halo-guia", "guarda-sobe", *c.p(610, 294), c.e, move - 1.39, fim + 0.12, seca=True)
    c.dedo(
        [(move, 644, 800, True, 0.54), (move + 1.18, 644, 206, False, 1.15)],
        move + 1.27,
        id="mao-arrasta",
        fora=(1300, 1130),
    )
    foco(c, "pulo", posicao("rolada", 10), fim, roxa + 0.04)
    c.toca(toca, *c.centro("pos-rolada-10", 0.42, 0.52), leva=0.52, fica=0.14)
    pilhas(c, "sete-11", 11, de=troca, inicio=9)
    c.abre("jeito", abre, roxa, cara)
    pega(c, "sete-11", "cara", SEQ[11], cara, abre + 0.08)
    c.roda(play, palco)
    lagoa(c, 7, sapo)
    planos = [
        (c.de, "H"),
        (olha, 625, 481, 1386),
        (fim, 345, 681, 672, 0.41),
        (roxa, 318, 242, 621),
        (cara + 0.08, 317, 314, 723),
    ]
    if not sua:
        planos.append((cara + 0.82, 319, 362, 600, 0.44))
    planos.extend([(palco, *PALCO), (sapo + 1.42, 976, 435, 608, 0.6)])
    if sua:
        planos.extend(P.enviar(c, t))
    c.corta(*planos)


def bonus(c, t):
    ini = t.i("escolha o robô", -0.23)
    robo = t.f("embaixo do palco", -0.15)
    # O robô já aparece selecionado no projeto retomado.
    c.foco("personagem", "personagem-robo", c.de, robo)
    c.toca(robo, *c.centro("personagem-robo", 0.55, 0.6))
    desligar = t.i("quando a floresta aparecer", 0.9)
    lagoa(c, ate=desligar)
    a = t.i("gaveta amarela", -0.12)
    abre = t.f("gaveta amarela", -0.08)
    toque = t.f("toque no na cena", -0.07)
    campo = t.f("toque na figura do lugar", -0.08)
    mata = t.f("escolha a floresta", -0.08)
    rosa = t.i("abra a gaveta rosa", -0.05)
    som = t.f("gaveta rosa", -0.13)
    palma = t.f("toque no som", -0.04)
    c.abre("quando", abre, a, toque, "quando-robo")
    pega(c, "extra-12", "lugar", EXTRA, toque, abre + 0.1, mata)
    menu(c, "festa", 1, t.i("no bloco novo"), campo, mata)
    c.parte("bloco-bonus", SEQ[12], de=mata, ate=palma + 0.26)
    c.abre("som", som, rosa, palma)
    c.parte("bloco-mais", SEQ[12], dx=xy("pos-extra-13-12")[0] - xy("pos-mais-12-12")[0], de=palma + 0.26)
    pega(c, "extra-13", "som", SEQ[13], palma, som + 0.1)
    de = desligar
    x, y, s = pos()
    c.peca("cena-festa", "resgate-floresta", *c.p(x, y), c.e * s, de=de, seca=True)
    for quem, d in [("robo", 47), ("sapo", -47)]:
        c.peca(
            "ator-" + quem,
            "resgate-sorri" if quem == "sapo" else "ator-robo",
            *c.p(x + (CASA[0] * 1.5 - 55 + d) * s, y + 321 * s),
            c.e * s,
            de=de,
            seca=True,
        )
    u, v = alvo(1)
    em = t.f("bater uma palma", -0.07)
    c.peca("onda", "cade-ondas", *c.p(u + 19, v - 39), 0.41 * c.e, em - 0.23, em + 0.22, seca=True)
    c.k.som(em, "palma-do-jogo", 0.41)
    c.corta(
        (c.de, *FILA),
        (a, *AMARELA),
        (abre + 0.35, 330, 321, 668, 0.25),
        (toque + 0.08, 435, 232, 852),
        (campo - 0.61, 550, 258, 799, 0.48),
        (rosa, *ROSA),
        (palma + 0.26, 404, 205, 749),
        (de, 953, 441, 631),
    )


AJUSTE[8] = dict(
    sha256="0b4cdd6253fd1c4f4057a47a8d1905f5561a36d09fe3a490182c2c715d7090e1",
    tempos=[
        [0, 0],
        [8.46, 8.46],
        [8.52, 8.66],
        [8.86, 8.89],
        [9.18, 9.18],
        [9.58, 9.82],
        [10.34, 10.34],
        [10.75, 10.78],
        [12, 12],
        [37.19, 37.19],
        [37.2, 37.54],
        [37.58, 37.6],
        [38.46, 38.46],
        [39.67, 39.67],
        [39.78, 39.98],
        [40.46, 40.08],
        [40.67, 40.36],
        [40.8, 40.8],
        [42.75, 42.75],
        [46.39, 46.39],
        [46.78, 46.88],
        [46.82, 47.32],
        [47.38, 47.44],
        [48.49, 48.57],
        [49, 49],
        [85.09, 85.09],
        [85.6, 85.89],
        [85.66, 86.18],
        [86.39, 86.23],
        [86.43, 86.34],
        [86.86, 86.89],
        [87.09, 87.09],
        [91.57, 91.57],
        [92.05, 92.05],
        [92.66, 92.2],
        [92.85, 92.85],
        [101, 101],
    ],
)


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
                novo = "explorador-cv-resgate-leve-" + nome.removeprefix("explorador-cv-").removeprefix(CURSO)
                (pasta / (novo + ".svg")).write_text(leve, encoding="utf8")
                cache[nome] = novo
            else:
                cache[nome] = nome
        p["arte"] = cache[nome]


def parte8():
    t = relogio(8)
    a = t.i("o sapo chama", -0.19)
    b = t.i("agora você vai", -0.05)
    pensa = t.i("no seu jogo", -0.11)
    extra = t.i("se quiser um desafio", 0.37)
    vira = t.i(VEZ, -0.09)
    fim = t.i("esta história", 0.07)
    k = Clipe(dict(id=DEBINHA, x=1240, y=185, escala=1.12, de=fim - 1.8))
    k.r["cenario"] = "explorador-cv-robo-parede"
    c = k.cena(None, a).montar("do-seu-jeito")
    lagoa(c, 6, 0.84)
    c.corta((None, *PALCO), (0.0 + 2.37, 971, 449, 612, 0.57))
    ilustracoes(k, a, b, ORDEM, [a, t.i("o robô vai"), t.i("os dois se"), t.i("o sapo comemora")], True)
    c = k.cena(b, pensa).montar("do-seu-jeito")
    k.gesto("helena", b + 0.13, "apresentar", 1.33)
    escolha(c, t, False)
    c = k.cena(pensa, extra)
    c.lisa()
    c.plano("conjunto", "helena")
    for i, (nome, ancora) in enumerate([(11, "pôr uma carinha"), (7, "trocar um som"), (10, "mais um pulo")]):
        ini = t.i(ancora, -0.07)
        x = 607 + i * 408
        y = 464
        c.peca("grande-opcao" + str(i), CURSO + SEQ[nome], x, y, 1.51, seca=True)
        c.peca(
            "contorno-dica" + str(i),
            "resgate-foco-" + ["cara", "som", "pulo"][i],
            x - 20,
            y - 20,
            1.51,
            ini,
            ini + 1.04,
            seca=True,
        )
    k.gesto("helena", pensa + 0.14, "apresentar", 1.38)
    c = k.cena(extra, vira).montar("do-seu-jeito")
    bonus(c, t)
    c = k.cena(vira, fim).montar("do-seu-jeito")
    k.gesto("helena", vira + 0.16, "apresentar", 1.51, junto=True)
    escolha(c, t, True)
    c = k.cena(fim, None, elenco=("helena", DEBINHA))
    c.plano("conjunto", "helena", atores=[("helena", 680, 78, 1.16)])
    for quem, at in [("helena", 0.05), (DEBINHA, 0.27)]:
        k.gesto(quem, fim + at, "comemorar", 1.59)
        k.gesto(quem, fim + at, "cara-feliz", 1.96)
    k.som(fim + 0.43, "sinal", 0.25)
    k.r["situacoes"] = [dict(acao="escolher outro final", ilustracao="grande-opcao0-4")]
    k.fechar(ID + "8")


if __name__ == "__main__":
    for n in sys.argv[1] if len(sys.argv) > 1 else "1234":
        globals()["parte" + n]()
