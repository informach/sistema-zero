"""Oficina do Bairro. Computação do Realizador, turma de adultos e EJA."""

import argparse
import json
from pathlib import Path

import pulso_verde as cine
from aurora import parcel, phone
from estacao_aberta import alert, camera, people, pic, server
from estacao_mata import (
    binart,
    envelope,
    folder,
    house,
    lock,
    notebook,
    paper,
    sun,
    van,
    wifi,
)
from pulso_verde import (
    act,
    arr,
    b,
    cursor,
    d,
    dot,
    finish,
    g,
    guest,
    l,
    layer,
    mark,
    outline,
    p,
    piece,
    rect,
    stage,
    tag,
    txt,
)

N, V, Q, S, W, U, M, C, G, R, A = (
    "#142a48",
    "#105965",
    "#20bca6",
    "#f6fafc",
    "#ffffff",
    "#2557b2",
    "#d5f4ed",
    "#dceafa",
    "#ffd083",
    "#c74a47",
    "#f39144",
)
COURSE = "computacao-realizador"
ROOT = Path(__file__).resolve().parents[3]


def setup():
    cine.COURSE = COURSE
    cine.DEST = ROOT / "art/aulas/receitas" / COURSE
    cine.DEST.mkdir(parents=True, exist_ok=True)
    cine.clips = json.loads((ROOT / f"art/aulas/direcao/{COURSE}.json").read_bytes())["clipes"]
    cine.B, cine.D = "debora", "andre"
    cine.N, cine.V, cine.Q, cine.S = N, V, Q, S
    # Oficina de atendimento com janelas para a vizinhança
    s = b(0, 0, 1920, 1080, 0, "#cfe4ee") + d(1515, 205, 122, "#ffe0af")
    for i in range(17):
        x = i * 116
        y = 315 + (i * 83) % 198
        s += b(x, y, 119, 720 - y, 4, "#91b8c4")
        for j in range(3):
            s += b(x + 16 + j * 30, y + 25, 16, 50, 2, "#b5d6db")
        s += d(x, 671, 93 + (i * 11) % 55, "#619c9a")
    s += b(0, 715, 1920, 365, 0, "#dae2e6") + b(0, 788, 1920, 292, 0, "#b5ccd6")
    for x in (0, 480, 1440, 1920):
        s += b(x - 13, 0, 26, 720, 0, N) + l(f"M{x} 790L{2 * x - 960} 1080", "#a0bbc8", 4)
    s += b(0, 0, 1920, 76, 0, N) + b(0, 711, 1920, 29, 0, N) + b(0, 740, 1920, 6, 0, Q)
    for x in (227, 737, 1183, 1693):
        s += b(x - 115, 69, 230, 12, 4, "#fff9e9")
    piece("oficina-base", s)


def scene(n, part, panels):
    cine.start(n, part)
    cine.key = f"oficina-{n:02}-{part}"
    r = cine.r
    r["cenario"] = "oficina-base"
    if (n, part) == (9, 2):
        r["tratamentoVoz"] = {
            "sha256": "dce26f9f1d47ae7f345f85c84d610443505484eb7e86b2e0a441898d7aac5e5e",
            "tempos": [[30.32, 30.32], [30.62, 30.87], [30.65, 31.24], [31.35, 31.35]],
        }
    if (n, part) == (7, 2):
        r["tratamentoVoz"] = {
            "sha256": "c5fea42ee037332a8713f192639f5c1e4479435ffb9e24193537aeb6636cf220",
            "tempos": [
                [44.49, 44.49],
                [44.96, 45],
                [45.108, 45.55],
                [45.256, 45.94],
                [45.33, 46.03],
                [45.86, 46.04],
                [46.43, 46.43],
            ],
        }
    if (n, part) == (5, 1):
        # O alinhador colocou o início de “quatrocentas” na pausa da pergunta.
        r["tratamentoVoz"] = {
            "sha256": "d84667cd38b9c309c26fb0791148d9ef9d0d6868bd901c0ee99098d27914be46",
            "tempos": [
                [22.2, 22.2],
                [22.49, 22.51],
                [23.49, 22.925],
                [23.93, 24.055],
                [24.14, 24.14],
                [53.3, 53.3],
                [54.27, 54.48],
                [54.87, 54.88],
                [55.5, 55.5],
            ],
        }
    cues = cine.cl["planos"]
    assert len(cues) == len(panels), (n, part, len(cues), len(panels))
    assert len(r["dialogos"]) == panels.count("fala")
    for i, panel in enumerate(panels):
        end = i + 1 if i + 1 < len(panels) else None
        if panel is None:
            continue
        if panel == "fala":
            guest(i, end)
            continue
        seq = panel if isinstance(panel, list) else [(None, panel)]
        for j, (anchor, art) in enumerate(seq):
            start = anchor if j else (i or None)
            stop = seq[j + 1][0] if j + 1 < len(seq) else end
            close = isinstance(art, tuple)
            body = art[0] if close else art
            stage(body, start, stop, close=close)
            if close and len(art) > 1:
                # Destacar a área de leitura sem cobrir o dado.
                x, y = art[1:]
                layer(
                    cursor(5, 5, 0.62),
                    start,
                    stop,
                    x + 64,
                    y + 48,
                    68,
                    80,
                    [(start if start is not None else 0, x, y, 0.54, 0)],
                )
        if i in (2, 6, 9) and not isinstance(seq[0][1], tuple):
            act(i, "apresentar")
    if (n, part) == (6, 1):
        msg = envelope(37, 37, 0.32)
        layer(
            msg,
            3,
            6,
            119,
            332,
            76,
            76,
            [
                (3, 349, 332, 0.83, 0),
                (4, 579, 332, 0.83, 0),
                (5, 809, 332, 0.83, 0),
                ("a resposta volta", 119, 332, 1.16, 0),
            ],
        )
    if (n, part) == (11, 1):
        # Mesma planta e obstáculo. O aspirador para antes do sofá e testa o desvio.
        icon = vacuum(58, 58, 0.63)
        layer(icon, 1, 4, 177, 255, 116, 116)
        layer(icon, 4, 5, 177, 255, 116, 116, [(4, 292, 255, 0.77, 0)])
        layer(
            icon,
            6,
            7,
            177,
            255,
            116,
            116,
            [
                (6, 177, 134, 0.56, 0),
                ((6, 0.58), 701, 134, 1.15, 0),
                ((6, 1.75), 701, 255, 0.56, 0),
            ],
        )
    if (n, part) == (3, 1):
        layer(car(75, 54, 0.54), 2, "quando sai, sobe", 52, 397, 154, 110, [(2, 268, 397, 0.8, 0)])
        layer(
            car(75, 54, 0.54),
            "quando sai, sobe",
            3,
            268,
            397,
            154,
            110,
            [("quando sai, sobe", 52, 397, 0.8, 0)],
        )
    finish()


def big(s):
    return (s,)


def point(s, x, y):
    return (s, x, y)


def seq(s, *more):
    return [(None, s), *more]


def tile(a, x, y, k):
    return a(x, y, k) if callable(a) else txt(a, x, y + 33 * k, 93 * k, N, 304 * k)


def board(t, content, f=""):
    return txt(t, 500, 99, 56, N, 886) + content + (tag(f, 500, 570, 885, V, W, 44) if f else "")


def one(t, a, f=""):
    # O celular em pé precisa de margem para as letras que descem da linha.
    return board(t, tile(a, 500, 312, 1.06 if a is hand else 1.24), f)


def duo(t, a, c, f="", direction=True):
    return board(
        t,
        tile(a, 253, 316, 1)
        + tile(c, 747, 316, 1)
        + (arr(500, 316, 0.94) if direction else l("M500 190V448", "#cadde7", 4)),
        f,
    )


def rows(t, *lines, sel=-1, f=""):
    h = 356 / len(lines)
    s = ""
    for i, line in enumerate(lines):
        fields = line.split("|")
        w = 872 / len(fields)
        y = 137 + (i + 0.5) * h
        s += b(54, y - h / 2, 892, h - 10, 15, G if sel == i else (C if i % 2 == 0 else M))
        for j, a in enumerate(fields):
            if a:
                s += txt(a, 64 + w * (j + 0.5), y + 10, 44, N, w - 28)
    return board(t, s, f)


def hand(x, y, k):
    return phone(envelope(0, 0, 1.03), x, y, 0.58 * k)


def off(x, y, k):
    return wifi(x, y, k, False)


def clock(x, y, k):
    return g(dot(0, 0, 98, W, 6) + l("M0 -68V0L53 28", U, 12) + d(0, 0, 12, A), x, y, k)


def shop(x, y, k):
    return g(
        rect(-133, -65, 266, 166, W, 6, 6)
        + rect(-111, -17, 76, 117, C, 2, 4)
        + rect(-14, -17, 124, 78, M, 2, 4)
        + l("M45 -12V57", N, 4)
        + "".join(
            b(-151 + i * 43, -107, 44, 66, 8, V if i % 2 == 0 else G)
            + d(-129 + i * 43, -48, 22, V if i % 2 == 0 else G)
            for i in range(7)
        )
        + l("M-150 104H150", N, 8),
        x,
        y,
        k,
    )


def exitshot(f, a=paper):
    return duo("Oficina do Bairro", shop, a, f)


def ticket(x, y, k):
    return g(
        rect(-145, -76, 290, 152, W, 16, 6)
        + b(-136, -67, 190, 134, 9, C)
        + l("M68 -57V57", N, 4)
        + txt("A  12", -42, 21, 58)
        + "".join(b(79 + i * 9, -47, 4 + i % 3, 93, 0, N) for i in range(6)),
        x,
        y,
        k,
    )


def files(sel):
    name = ["Nuvem", "Nuvem", "Este PC", "Ajustes", "Este PC"][sel]
    info = [("Escala anterior", "2 abr", "Substituída"), ("Escala revisada", "4 abr", "Aprovada")]
    s = (
        b(44, 47, 912, 564, 18, W)
        + b(44, 47, 912, 83, 15, N)
        + txt("Ajustes" if sel == 3 else "Arquivos", 205, 105, 42, W)
        + txt(name if sel != 3 else "Conexão", 771, 105, 39, W)
    )
    if sel == 3:
        return s + off(276, 335, 0.91) + tag("Rede desligada", 643, 337, 469, C, N, 44)
    for i, v in enumerate(["Nuvem", "Este PC"]):
        s += tag(v, 182, 216 + i * 98, 229, V if v == name else C, W if v == name else N, 35)
    for i, (a, date, status) in enumerate(info if sel < 2 else info[1:]):
        y = 217 + 103 * i
        s += (
            b(323, y - 49, 608, 90, 10, G if (i or sel >= 2) else C)
            + txt(a, 466, y + 9, 35, N, 258)
            + txt(date, 669, y + 9, 30)
            + txt(status, 822, y + 9, 31, N, 177)
        )
    s += tag(["Detalhes", "Copiar", "Colar", "Rede", "Abrir"][sel], 478, 434, 290, U, W, 42)
    return s + txt(
        [
            "Qual é a versão atual?",
            "O original fica na Nuvem",
            "Uma cópia neste computador",
            "",
            "Sem rede   •   escala de exemplo aberta",
        ][sel],
        506,
        560,
        40,
        V,
        846,
    )


def first():
    scene(
        1,
        1,
        [
            None,
            duo("Na rotina", hand, clock, "Consulta, pagamento, mensagem", False),
            one("Uma dúvida?", hand, "Perguntar faz parte"),
            "fala",
            duo("O que vale conferir?", folder, lock, "Arquivos, regras e informações"),
            duo("Do exemplo à prática", paper, notebook, "Observe e depois teste"),
            one(
                "Seu ritmo",
                lambda x, y, k: (
                    dot(x, y, 109, U)
                    + b(x - 41, y - 45, 27, 90, 5, W)
                    + b(x + 14, y - 45, 27, 90, 5, W)
                ),
                "Pause quando precisar",
            ),
            one("Ponto de partida", shop),
            exitshot("Consertos e inscrições", people),
            duo("Na entrada do estádio", hand, ticket, "Ingresso por link"),
            big(duo("Fila na entrada", people, off, "A página não carregou")),
            one("Sem sinal", off, "O link abre o ingresso?"),
            big(duo("A página não abriu", hand, off, "O link depende do site")),
            seq(
                duo("Link", envelope, server, "Caminho até o site"),
                (
                    "Já o arquivo baixado",
                    big(duo("Cópia local", folder, ticket, "Conteúdo no aparelho")),
                ),
            ),
            big(duo("Sem internet", off, ticket, "Ingresso salvo no aparelho", False)),
            duo("E no seu dia a dia?", folder, paper, "Qual arquivo precisa ficar disponível?"),
            exitshot("Um aviso para abrir sem sinal", off),
        ],
    )
    scene(
        1,
        2,
        [
            duo(
                "Currículo da Débora",
                paper,
                "PDF",
                "Texto para editar   •   PDF para enviar",
                False,
            ),
            big(
                rows(
                    "Alteração no texto",
                    "Antes|Padaria e loja",
                    "Depois|Loja",
                    sel=1,
                    f="Salvar por cima?",
                )
            ),
            "fala",
            duo("Nova vaga", shop, paper, "Experiência com atendimento"),
            one("A versão anterior", "PDF", "Serve para editar do mesmo jeito?"),
            big(rows("Duas finalidades", "Texto|Editar", "PDF|Ler e enviar", f="Preserve os dois")),
            big(
                rows(
                    "Histórico",
                    "Currículo • 03 abr|Padaria e loja",
                    "Currículo • 08 abr|Loja",
                    sel=1,
                    f="Uma versão por mudança",
                )
            ),
            one("Daqui a um mês", folder, "Como você chamaria os arquivos?"),
            seq(
                big(files(0)),
                ("Vou abrir o que traz", point(files(1), 588, 454)),
                ("e colar em Este PC", point(files(2), 581, 448)),
                ("Desligo a conexão", big(files(3))),
                ("Antes de sair", big(files(4))),
            ),
            exitshot("Guarde o aviso e recupere a agenda", folder),
        ],
    )


def meal(x, y, k):
    return g(
        rect(-141, -98, 282, 196, "#dee6eb", 38, 6)
        + rect(-127, -84, 254, 168, W, 32, 4)
        + b(8, -71, 104, 142, 19, "#874531")
        + "".join(d(25 + (i % 4) * 22, -48 + 30 * (i // 4), 8, "#492a31") for i in range(16))
        + "".join(d(-92 + 24 * i, 48, 21, Q) for i in range(4))
        + l("M0 -81V81M-126 12H0", N, 4)
        + d(-57, -35, 33, G)
        + d(-57, -35, 18, A),
        x,
        y,
        k,
    )


def grid(t, count, capacity, f, hot=0):
    cols = 10 if capacity in (20, 30) else 8 if capacity == 16 else 6
    size = min(82, 827 / cols, 302 / ((capacity + cols - 1) // cols))

    def cell(i):
        x = 500 + size * (i % cols - (cols - 1) / 2)
        y = 312 + size * (i // cols - ((capacity - 1) // cols) / 2)
        return rect(
            x - size * 0.4,
            y - size * 0.4,
            size * 0.8,
            size * 0.8,
            R if hot and i >= capacity - hot else V if i < count else W,
            12,
            3,
        ) + txt(str(i + 1), x, y + 10, 30, W if i < count else N, 54)

    return board(t, "".join(cell(i) for i in range(capacity)), f)


def second():
    scene(
        2,
        1,
        [
            duo("Salão de festas", house, people, "Duas famílias, um sábado"),
            rows("Grupo do prédio", "Família A|Reservei sábado", "Família B|Eu também!", sel=1),
            one("Portaria", notebook, "Organizar melhor"),
            big(duo("Uma regra clara?", paper, "?", "Como conferir?")),
            duo("Interpretações", people, paper, "Cada pessoa entende de um jeito"),
            seq(
                big(
                    rows(
                        "Pedido de reserva",
                        "Entrada|Data e hora",
                        "Decisão|Data disponível?",
                        "Resposta|Confirmar ou avisar",
                        sel=0,
                        f="O que entra?",
                    )
                ),
                (
                    "o que a regra decide",
                    big(
                        rows(
                            "Pedido de reserva",
                            "Entrada|Data e hora",
                            "Decisão|Data disponível?",
                            "Resposta|Confirmar ou avisar",
                            sel=1,
                            f="O que decide?",
                        )
                    ),
                ),
                (
                    "o que sai para",
                    big(
                        rows(
                            "Pedido de reserva",
                            "Entrada|Data e hora",
                            "Decisão|Data disponível?",
                            "Resposta|Confirmar ou avisar",
                            sel=2,
                            f="Cada pessoa recebe uma resposta",
                        )
                    ),
                ),
            ),
            one("Quem precisa mais?", people, "Qual dado permite conferir?"),
            exitshot("Uma resposta por pedido", envelope),
        ],
    )
    scene(
        2,
        2,
        [
            duo("Sexta de feijoada", hand, meal, "10 marmitas"),
            one("Pedidos chegando", envelope, "Confirmar agora?"),
            "fala",
            big(grid("12 pedidos confirmados", 12, 12, "10 marmitas prontas")),
            duo("Confirmações e marmitas", "12", "10", "Quantas vão faltar?", False),
            big(grid("2 pessoas sem marmita", 12, 12, "12 pedidos menos 10 marmitas", 2)),
            rows(
                "O que aconteceu?",
                "1|Confirmou",
                "2|Só depois contou",
                sel=0,
                f="A ordem muda o resultado",
            ),
            duo("Antes de confirmar", meal, notebook, "Quando conferir e registrar?"),
            exitshot("Defina a regra e ordene as etapas", notebook),
        ],
    )


def car(x, y, k):
    return g(
        outline("M-117 20L-100 -7L-66 -63H44L90 -9L125 6V53H-117Z", U)
        + p("M-80 -10L-54 -50H-21V-10ZM-8 -50H37L71 -10H-8Z", C)
        + dot(-70, 53, 27, W, 10)
        + dot(73, 53, 27, W, 10)
        + b(96, 13, 22, 15, 3, G),
        x,
        y,
        k,
    )


def third():
    scene(
        3,
        1,
        [
            duo("Estacionamento", car, "P", "Vagas livres por andar"),
            big(one("Vagas livres", "Total  −  ocupadas", "Mesma regra em cada andar")),
            seq(
                duo("Entrada", car, "De 5 a 4", "Uma vaga a menos"),
                ("quando sai, sobe", duo("Saída", car, "De 4 a 5", "Uma vaga a mais")),
            ),
            grid("Térreo", 26, 30, "30 lugares, 26 carros. Quantas vagas?"),
            big(grid("4 vagas livres", 26, 30, "30 − 26 = 4")),
            duo("Subsolo", car, "18", "Outro total de lugares"),
            big(
                rows(
                    "Exemplo",
                    "Térreo|30 − 26|4 vagas",
                    "Subsolo|18 − 12|6 vagas",
                    sel=1,
                    f="Muda a entrada, fica a regra",
                )
            ),
            duo("O que muda?", car, "?", "E o que deve ser igual?"),
            exitshot("Calcule o saldo de cada turno"),
        ],
    )
    scene(
        3,
        2,
        [
            one("Passeio do bairro", lambda x, y, k: van(206, 172, 0.8), "16 lugares"),
            rows("Regra em teste", "Inscritos|Até 16", "Ação|Aceitar mais um", sel=0),
            grid("Inscrições", 15, 16, "Um lugar livre"),
            big(grid("16 inscritos", 16, 16, "A regra ainda aceita mais um?")),
            big(duo("16 está dentro do limite", "16", "+ 1", "A regra aceita outro pedido")),
            big(duo("Um banco a menos", "17", "16", "17 passageiros, 16 lugares", False)),
            rows(
                "Onde a resposta muda?",
                "15 inscritos|1 lugar",
                "16 inscritos|Nenhum",
                sel=1,
                f="Teste de fronteira",
            ),
            one("Antes de abrir a lista", notebook, "Quais casos testar?"),
            seq(
                big(
                    rows(
                        "Saldo de vagas", "1 vaga|1 pedido", "Saldo zero|Bloquear o próximo", sel=1
                    )
                ),
                (
                    "Agora imagine duas pessoas",
                    duo("Última vaga", people, "1", "Dois pedidos simultâneos"),
                ),
                (
                    "Se duas pessoas leem",
                    big(
                        rows(
                            "Estoque de exemplo",
                            "A lê 2|B lê 2",
                            "A salva 1|B salva 1",
                            sel=1,
                            f="Uma retirada desapareceu",
                        )
                    ),
                ),
                (
                    "No laboratório vou comparar",
                    big(
                        rows(
                            "Uma retirada por vez",
                            "A lê 2|A salva 1",
                            "B lê 1|B salva 0",
                            sel=1,
                            f="Duas retiradas registradas",
                        )
                    ),
                ),
            ),
            duo("Estúdio opcional", notebook, clock, "Uma regra, dois turnos"),
            exitshot("Calcule o saldo e corrija o limite"),
        ],
    )


def fourth():
    scene(
        4,
        1,
        [
            duo("Vaquinha do futebol", people, hand, "Comprovantes no grupo"),
            grid("Comprovantes", 12, 12, "12 linhas recebidas"),
            big(rows("Mesmo código", "Linha 1|P24", "Linha 2|P24", sel=1, f="Dois envios")),
            rows("Devolução", "P24|Recebido", "P28|Devolvido", sel=1, f="Uma desistência"),
            duo("E os dois envios?", "P24", "P24", "São dois pagamentos?", False),
            big(duo("Mesmo Pix", "P24", "1", "Um pagamento, dois comprovantes")),
            seq(
                rows("Consulta", "1|Escolher os válidos", "2|Contar códigos distintos", sel=0),
                (
                    "depois contar códigos",
                    big(
                        rows(
                            "Consulta",
                            "12 linhas|1 devolução",
                            "11 linhas|1 repetição",
                            sel=1,
                            f="10 pagamentos diferentes",
                        )
                    ),
                ),
            ),
            duo("Ordenar por nome", paper, notebook, "A ordem altera o total?"),
            exitshot("Conte as reservas que ocupam lugar", people),
        ],
    )

    def table(i):
        a = ["#9|Leste|Rua Azul", "#8|Sul|Rua Rosa", "#7|Centro|Rua Sol"]
        if i >= 2:
            a = [a[2], a[0], a[1]]
        if i == 5:
            a[0] = "#7|Centro|Rua Lua"
        return rows(
            "Clientes   •   código, bairro e rua",
            *a,
            sel=[-1, 2, -1, 2, 0, 0][i],
            f=[
                "Lista de entregas",
                "Mudança no cadastro 7",
                "Em ordem de bairro",
                "Onde está o código 7?",
                "O 7 agora está no alto",
                "Só o endereço mudou",
            ][i],
        )

    scene(
        4,
        2,
        [
            table(0),
            big(table(1)),
            big(table(2)),
            "fala",
            table(3),
            big(
                rows(
                    "A linha 3 mudou",
                    "Antes|#7|Centro",
                    "Agora|#8|Sul",
                    sel=1,
                    f="A alteração atingiu outra pessoa",
                )
            ),
            big(table(4)),
            point(table(5), 838, 224),
            duo("Mesmo nome", "7", "8", "Qual dado separa os clientes?", False),
            seq(
                big(
                    rows(
                        "Reservas   •   exemplo",
                        "41|Ativa",
                        "47|Em espera",
                        f="Uma linha por número",
                    )
                ),
                (
                    "Inserir outra linha",
                    big(
                        rows("Conflito", "47|Em espera", "47|Ativa", sel=1, f="O número já existe")
                    ),
                ),
                (
                    "Vou corrigir o registro",
                    point(
                        rows(
                            "Registro atualizado",
                            "41|Ativa",
                            "47|Ativa",
                            sel=1,
                            f="Filtro de ativas   •   2",
                        ),
                        809,
                        388,
                    ),
                ),
            ),
            exitshot("Conte as reservas e mude o turno", notebook),
        ],
    )


def fifth():
    def matrix(k):
        return board(
            "Comparações",
            "".join(
                b(341 + x * 320 / k, 150 + y * 320 / k, 300 / k, 300 / k, 3, G if x == y else U)
                for y in range(k)
                for x in range(k)
            ),
            f"{k} × {k} = {k * k} posições",
        )

    scene(
        5,
        1,
        [
            duo("Lista de convidados", envelope, people, "Algum nome repetido?"),
            big(
                rows(
                    "Um nome por vez",
                    "Ana|Ana|Bia|Dani",
                    "Bia|Ana|Bia|Dani",
                    "Dani|Ana|Bia|Dani",
                    sel=0,
                    f="Não marque a própria posição",
                )
            ),
            big(matrix(10)),
            duo("O dobro de nomes", "10", "20", "Quantas posições visitar?"),
            big(matrix(20)),
            big(
                rows(
                    "Lista já ordenada",
                    "Ana|Bia|Bia|Dani",
                    "Par 1|Par 2|Par 3|Fim",
                    f="20 nomes, 19 pares vizinhos",
                )
            ),
            rows(
                "Com vinte nomes",
                "Lista inteira|400 visitas",
                "Já ordenada|19 pares",
                sel=1,
                f="Mesmo resultado, trabalho diferente",
            ),
            duo("E na sua lista?", "5", "500", "Quando o esforço faz diferença?", False),
            exitshot("Compare o esforço das rotinas", clock),
        ],
    )

    def form(i):
        return rows(
            "Inscrição pelo teclado",
            "Rede|Escola",
            "Entrada|Teclado",
            "Formulário|Versão " + str(i),
            sel=2,
            f="Foco não chega a Salvar" if i == 1 else "Salvar recebeu o foco",
        )

    scene(
        5,
        2,
        [
            duo("Inscrição no curso", meal, paper, "20 campos no formulário"),
            big(rows("Abertura e salvamento", "2 s|Só no fim", "6 s|Campo a campo")),
            "fala",
            duo("No ônibus", hand, off, "O sinal caiu"),
            grid("Aplicativo rápido", 14, 20, "Campo 15   •   o que ficou salvo?"),
            big(grid("De volta ao início", 0, 20, "Nenhum campo salvo")),
            duo("Tempo da tarefa", clock, notebook, "Abertura e retrabalho"),
            one("Além da abertura", clock, "O que mais você mediria?"),
            seq(
                big(form(1)),
                ("trocar a versão", point(form(2), 794, 446)),
                ("Depois dos dois casos", duo("Compare o teste", paper, notebook, "O que mudou?")),
            ),
            exitshot("Escolha a rotina e a ferramenta", hand),
        ],
    )


def terminal(x, y, k):
    keys = "".join(
        b(-68 + 48 * (i % 3), -10 + 28 * (i // 3), 40, 21, 6, W if i < 9 else [R, G, Q][i - 9])
        for i in range(12)
    )
    return g(
        rect(-90, -118, 180, 248, N, 24, 5)
        + rect(-58, -159, 116, 56, W, 6, 4)
        + l("M-35 -141H35M-35 -126H9", V, 6)
        + b(-69, -95, 138, 69, 6, M)
        + txt("R$ 20", 0, -49, 33, N, 118)
        + keys
        + l("M-41 116H41", "#87acbf", 5),
        x,
        y,
        k,
    )


def route(i, pay=False):
    s = ""
    for j, (icon, label) in enumerate(
        [
            (terminal if pay else hand, "Maquininha" if pay else "Celular"),
            (wifi, "Roteador"),
            (house, "Provedor"),
            (server, "Servidor"),
        ]
    ):
        x = 155 + j * 230
        s += icon(x, 278, 0.68) + txt(label, x, 441, 37, N, 201)
        if j:
            s += arr(x - 116, 278, 0.58, 0, Q if j <= i else "#bec9d7")
    return board(
        "Do pedido ao servidor" if pay else "O caminho da consulta",
        s,
        "Rota até o banco"
        if pay
        else [
            "O sinal chega até onde?",
            "Wi-Fi   •   ligação local",
            "Acesso à internet",
            "Agenda do posto",
            "Protocolos   •   regras em comum",
        ][i],
    )


def sixth():
    scene(
        6,
        1,
        [
            duo("Consulta no posto", hand, clock, "O aplicativo não responde"),
            "fala",
            duo("Sinal forte", wifi, "?", "O que ele mede?"),
            big(route(1)),
            big(route(2)),
            big(route(3)),
            big(route(4)),
            big(route(0)),
            big(route(1)),
            duo("Onde está a falha?", hand, server, "Como testar cada trecho?"),
            exitshot("Siga o pedido e a resposta", wifi),
        ],
    )
    scene(
        6,
        2,
        [
            duo("Na feira", shop, meal, "Marmitas de sábado"),
            duo("11h   •   pagamento", terminal, alert, "Sem aprovação"),
            big(duo("Falha no banco", server, alert, "Serviço fora do ar")),
            duo("Outra maquininha", terminal, terminal, "Mesmo banco. Resolve?", False),
            big(duo("Mesmo serviço", terminal, server, "A falha continua")),
            rows("Controle de vendas", "Pedido 8|Pendente", "Pagamento|A confirmar", sel=0),
            big(
                duo("Anotado e pago", notebook, terminal, "Um registro não confirma o outro", False)
            ),
            one("Pedido pendente", meal, "O que falta conferir?"),
            seq(
                big(route(3, True)),
                (
                    "Primeiro vejo",
                    big(rows("Teste da rede", "Rota|Disponível", "Serviço|A testar", sel=0)),
                ),
                (
                    "Depois verifico",
                    big(
                        rows(
                            "Teste da rede",
                            "Rota|Disponível",
                            "Serviço|Sem resposta",
                            sel=1,
                            f="A rede chega até o servidor",
                        )
                    ),
                ),
            ),
            exitshot("Atenda com o serviço fora do ar", server),
        ],
    )


def seventh():
    scene(
        7,
        1,
        [
            duo("Grupo de caminhada", people, paper, "Inscrições pela internet"),
            big(
                rows(
                    "O que a ficha pede?",
                    "Nome|Telefone",
                    "Endereço|Documento",
                    "Remédios|Para quê?",
                    sel=2,
                )
            ),
            duo("Link aberto", paper, people, "Qualquer pessoa pode ver"),
            duo("Avisar o horário", clock, paper, "Para que pedir documento?"),
            duo("Para avisar", clock, hand, "Um meio de contato"),
            big(rows("LGPD", "Finalidade|Para que usar?", "Necessidade|O que é essencial?", sel=1)),
            big(duo("Dados de saúde", paper, lock, "Informação sensível")),
            duo("Acesso à ficha", people, lock, "Quem precisa ver?"),
            exitshot("Confira a finalidade de cada campo", lock),
        ],
    )
    scene(
        7,
        2,
        [
            duo("Número novo", hand, people, "É mesmo o sobrinho?"),
            big(
                rows(
                    "Mensagem recebida",
                    "Troquei de número",
                    "Preciso de um Pix urgente",
                    sel=1,
                    f="Contato desconhecido",
                )
            ),
            "fala",
            one("Urgência", clock, "Pressão para decidir depressa"),
            one("Foto de perfil", pic, "Prova a identidade?"),
            big(duo("Uma foto pode ser copiada", pic, pic, "A identidade continua em dúvida")),
            big(
                rows(
                    "Use outro canal",
                    "Contato antigo|Ligar",
                    "Família|Confirmar",
                    f="Escolha um contato já conhecido",
                )
            ),
            duo("Se for golpe", hand, lock, "Aplicativo oficial do banco"),
            duo("Dois caminhos", envelope, hand, "Com quem você está falando?", False),
            seq(
                big(
                    rows(
                        "Retorno de ligação", "Telefone|Necessário", "Documento|Dispensável", sel=1
                    )
                ),
                (
                    "Agora comparo",
                    big(
                        rows(
                            "Prévia da ficha",
                            "Recepção|Telefone visível",
                            "Visitante|Contato oculto",
                            sel=1,
                            f="O acesso depende da função",
                        )
                    ),
                ),
            ),
            exitshot("Monte a ficha e confira a mensagem", envelope),
        ],
    )


def seats(count, f):
    return board(
        "Restaurante   •   25 cadeiras",
        "".join(
            dot(
                195 + (j % 9) * 76,
                215 + (j // 9) * 90,
                28,
                R if j >= 25 else V if j < count else W,
                3,
            )
            + (txt(str(j + 1), 195 + (j % 9) * 76, 224 + (j // 9) * 90, 25, W) if j < count else "")
            for j in range(max(25, count))
        ),
        f,
    )


def eighth():
    scene(
        8,
        1,
        [
            seats(0, "Capacidade da sala"),
            duo("Registro por hora", clock, notebook, "Entradas e saídas"),
            seq(
                big(seats(0, "12h   •   sala vazia")),
                ("Entram 18 pessoas", big(seats(18, "18 entradas"))),
            ),
            seats(18, "6 saídas. Quantas pessoas ficam?"),
            big(seats(12, "18 − 6 = 12")),
            big(seats(27, "12 + 15 = 27 antes das saídas")),
            big(seats(7, "27 − 20 = 7 ao fim da hora")),
            big(seats(27, "Pico   •   2 pessoas sem cadeira")),
            rows(
                "A cada mudança",
                "Início|12",
                "Chegadas|27",
                "Saídas|7",
                sel=1,
                f="O pico está no meio do caminho",
            ),
            one("Só a última contagem?", clock, "Que decisão pode dar errado?"),
            exitshot("Observe o pico de ocupação", people),
        ],
    )
    scene(
        8,
        2,
        [
            duo("Dia de pagamento", shop, people, "Na lotérica"),
            duo("Atendimento", clock, "20", "A cada meia hora"),
            big(
                rows(
                    "Chegada distribuída",
                    "1º intervalo|20",
                    "2º intervalo|20",
                    "3º intervalo|20",
                    "4º intervalo|20",
                    f="80 pessoas na manhã",
                )
            ),
            one("Na abertura", people, "50 pessoas chegam juntas"),
            big(duo("Primeira meia hora", "50", "− 20", "Quantas pessoas ainda esperam?", False)),
            big(duo("Restam na fila", "50 − 20", "30", "A espera passa para o próximo intervalo")),
            rows("Próxima meia hora", "Fila anterior|30", "Novas chegadas|Somar", sel=0),
            big(
                rows(
                    "Duas manhãs, 80 pessoas",
                    "20|20|20|20",
                    "50|10|10|10",
                    sel=1,
                    f="Explicite a hipótese de chegada",
                )
            ),
            one("Como prever a fila?", clock, "O que falta além do total?"),
            seq(
                big(
                    rows(
                        "Espera em minutos",
                        "Primeiros quatro|2, 3, 4, 3",
                        "Amostra inicial|Máximo 4",
                        sel=0,
                    )
                ),
                (
                    "Se a fila cresce",
                    big(
                        rows(
                            "Turno do exemplo",
                            "Início|2, 3, 4, 3",
                            "Mais tarde|6, 9, 12, 11",
                            sel=1,
                            f="O máximo agora é 12 minutos",
                        )
                    ),
                ),
            ),
            seq(
                duo("Dados de treino", paper, people, "Quem ficou de fora?"),
                (
                    "Vou acrescentar um exemplo",
                    big(
                        rows(
                            "Mesmo teste   •   exemplo",
                            "Antes|Curta|Curta",
                            "Depois|Curta|Longa",
                            sel=1,
                            f="Uma previsão mudou",
                        )
                    ),
                ),
            ),
            exitshot("Encontre o pico e a maior fila", clock),
        ],
    )


def ninth():
    scene(
        9,
        1,
        [
            duo("Mensagem no grupo", hand, alert, "Recadastro até segunda?"),
            rows("Aviso recebido", "Autor|Desconhecido", "Data|Ausente", "Repasses|500", sel=2),
            "fala",
            duo("500 repasses", people, "?", "É prova?"),
            duo("Alcance", envelope, people, "Muita gente recebeu"),
            big(duo("Onde conferir?", hand, shop, "Aplicativo ou atendimento oficial", False)),
            big(
                rows(
                    "Antes de confiar",
                    "Autoria|Quem publicou?",
                    "Data|Quando?",
                    "Evidência|Com base em quê?",
                )
            ),
            one("Informação sem confirmação", alert, "Ainda é uma alegação"),
            one("Primeira consulta", hand, "Por onde começar?"),
            exitshot("Investigue a origem do anúncio", paper),
        ],
    )
    scene(
        9,
        2,
        [
            duo("Conta de luz", paper, hand, "Resumo feito com IA"),
            big(
                rows(
                    "Data de vencimento",
                    "Resumo|Dia 15",
                    "Conta|Dia 10",
                    sel=1,
                    f="As datas são diferentes",
                )
            ),
            "fala",
            one("Um texto convincente", paper, "Pode conter um erro"),
            duo("Geração de texto", notebook, paper, "O dado ainda precisa de conferência"),
            duo("Qual é a fonte?", "Resumo", "Conta", "Onde conferir a data?", False),
            big(
                rows(
                    "Vencimento confirmado", "Conta de luz|Dia 10", "Resumo corrigido|Dia 10", sel=0
                )
            ),
            duo("Ao compartilhar", paper, people, "Redação com IA e revisão humana"),
            one("Transparência", people, "Por que informar quem revisou?"),
            seq(
                big(
                    rows(
                        "Navegador   •   fontes",
                        "Página A|Aviso original",
                        "Página B|Cópia de A",
                        sel=1,
                        f="Duas páginas, uma origem",
                    )
                ),
                (
                    "Vou procurar um registro",
                    big(
                        rows(
                            "Confirmação independente",
                            "Página A|Aviso original",
                            "Página C|Registro próprio",
                            sel=1,
                            f="Compare autor, data e origem",
                        )
                    ),
                ),
            ),
            seq(
                duo("Classificar", paper, folder, "Organizar por categoria"),
                (
                    "Um gerador de texto",
                    big(rows("Expedição   •   exemplo", "Previstas|5", "Concluídas|4", sel=1)),
                ),
                (
                    "Vou conferir os dois",
                    big(
                        rows(
                            "Ficha   •   4 entregas",
                            "Resumo gerado|5 entregas",
                            "Relato humano|3 entregas",
                            f="Ambos precisam de revisão",
                        )
                    ),
                ),
            ),
            exitshot("Verifique o anúncio e corrija o aviso", notebook),
        ],
    )


def progress(stuck):
    return board(
        "Atualização do sistema",
        b(106, 254, 788, 92, 20, C)
        + b(106, 254, 779 if stuck else 516, 92, 20, V)
        + txt("99%" if stuck else "65%", 498, 320, 55, W),
        "Há 20 minutos" if stuck else "Atualizando",
    )


def tenth():
    scene(
        10,
        1,
        [
            duo("Lembretes no celular", clock, hand, "Intervalo de 8 horas por 2 dias"),
            big(
                rows(
                    "Exemplo de alarmes",
                    "Primeiro|6h",
                    "Intervalo|8 horas",
                    "Duração|2 dias",
                    f="O aplicativo cria comandos",
                )
            ),
            duo("Execução", paper, clock, "Cada alarme tem dia e hora"),
            one("Dois dias", clock, "Quantos alarmes?"),
            big(
                rows(
                    "6 alarmes",
                    "Dia 1|6h|14h|22h",
                    "Dia 2|6h|14h|22h",
                    f="3 por dia durante 2 dias",
                )
            ),
            big(duo("Metaprogramação", "Gerador", paper, "Um programa escreve comandos")),
            duo("Bilhete na geladeira", paper, clock, "O papel não executa o lembrete", False),
            one("Confira antes", clock, "Os horários estão certos?"),
            exitshot("Confira a primeira e a última senha", ticket),
        ],
    )
    scene(
        10,
        2,
        [
            progress(False),
            big(progress(True)),
            duo("O que aconteceu?", "99%", clock, "Travou ou ainda está trabalhando?", False),
            one("Ainda não dá para saber", clock, "Pode estar demorando"),
            big(duo("Limite de tempo", clock, alert, "O teste foi interrompido")),
            "fala",
            duo("Um programa vigia outro", notebook, hand, "Funciona em todos os casos?"),
            big(
                rows(
                    "Limite da computação",
                    "Um teste|Observa este caso",
                    "Vigia universal|Não existe",
                    sel=1,
                )
            ),
            one("Por que limitar?", clock, "O programa ainda poderia terminar?"),
            seq(
                point(
                    rows(
                        "Fluxograma   •   exemplo",
                        "Entrada|7",
                        "Operação|Somar 1",
                        "Saída|?",
                        sel=1,
                        f="Um passo",
                    ),
                    610,
                    581,
                ),
                (
                    "conferir a saída",
                    big(
                        rows(
                            "Fluxograma   •   exemplo",
                            "Entrada|7",
                            "Operação|Somar 1",
                            "Saída|8",
                            sel=2,
                            f="Saída conferida",
                        )
                    ),
                ),
            ),
            seq(
                big(
                    rows(
                        "Intervalo de 2 a 3",
                        "Emitir 2|Comando",
                        "Emitir 3|Comando",
                        f="Aguardando execução",
                    )
                ),
                (
                    "Só quando executo",
                    big(duo("Impressora", "02", "03", "Duas senhas emitidas", False)),
                ),
                (
                    "Vou mudar o intervalo",
                    big(rows("Novo teste", "De 5 a 7|5, 6, 7", "Conferência|3 senhas", sel=1)),
                ),
            ),
            exitshot("Gere as senhas e interprete o teste", clock),
        ],
    )


def vacuum(x, y, k):
    return g(
        dot(0, 0, 74, N, 5) + dot(0, 0, 60, W) + dot(0, -18, 26, V) + b(-20, 27, 40, 8, 3, Q),
        x,
        y,
        k,
    )


def floorplan(phase):
    s = "".join(
        rect(179 + x * 130, 137 + y * 120, 121, 112, C, 11) for y in range(3) for x in range(5)
    )
    s += (
        rect(442, 265, 114, 95, V, 12, 4)
        + rect(452, 276, 94, 58, M, 8, 3)
        + txt("Sofá", 498, 318, 34, N, 90)
    )
    s += txt("Porta", 105, 328, 36, N, 119) + txt("Janela", 892, 328, 36, N, 132)
    if phase == 1:
        s += l("M235 313H415", R, 10) + mark(424, 313, False, 0.69)
    if phase == 2:
        s += l("M235 313V192H759V313", V, 10) + mark(757, 313, True, 0.72)
    return board(
        "Planta da sala", s, ["Teste no mapa", "Caminho bloqueado", "Desvio pelo corredor"][phase]
    )


def gate(i):
    s = rect(194, 159, 612, 326, N, 4, 5) + b(213, 170, 574, 303, 0, C)
    s += "".join(rect(216, 168 + 32 * j, 568, 32, "#829eac", 4, 2) for j in range(2 + i))
    s += (
        l("M220 419H778", R if i == 3 else Q, 8) + dot(211, 419, 13, G, 3) + dot(789, 419, 13, G, 3)
    )
    if i >= 2:
        s += car(498, 403, 0.83)
    return board(
        "Sensor da garagem",
        s,
        [
            "Portão aberto",
            "A cada movimento, uma leitura",
            "Veículo no caminho",
            "Movimento interrompido",
        ][i],
    )


def eleventh():
    scene(
        11,
        1,
        [
            one("Robô aspirador", vacuum, "Da porta à janela"),
            big(floorplan(0)),
            big(floorplan(0)),
            floorplan(0),
            big(floorplan(1)),
            duo("Programa de movimento", vacuum, arr, "Andar, virar e andar"),
            big(floorplan(2)),
            duo("Teste antes de sair", vacuum, notebook, "O que o teste revela?"),
            exitshot("Teste a rota até a bancada", parcel),
        ],
    )
    scene(
        11,
        2,
        [
            gate(0),
            big(gate(1)),
            "fala",
            gate(2),
            big(gate(3)),
            big(rows("Decisão do portão", "Livre|Continuar", "Obstáculo|Parar", sel=1)),
            seq(big(gate(1)), ("porque o mundo muda", big(gate(3)))),
            duo("Lista fixa", paper, car, "O caminho pode mudar"),
            one("Por que conferir de novo?", car, "E se o carro chegar depois?"),
            seq(
                big(rows("Exemplo   •   margem de 10 cm", "Sensor|12 cm", "Avanço|2 cm", sel=1)),
                (
                    "No fluxograma vou testar",
                    big(
                        rows(
                            "Testes   •   margem de 10 cm",
                            "9 cm|Parar",
                            "10 cm|Parar",
                            "11 cm|Avançar 1 cm",
                            sel=1,
                        )
                    ),
                ),
                (
                    "Depois dos dois casos",
                    duo("No fluxograma", paper, notebook, "Use a margem indicada na atividade"),
                ),
            ),
            exitshot("Leve o carrinho e teste o sensor", parcel),
        ],
    )


def twelfth():
    scene(
        12,
        1,
        [
            duo("Fechamento do mês", meal, notebook, "1 hora de trabalho"),
            big(duo("Importação do extrato", paper, clock, "5 minutos")),
            "fala",
            big(
                rows(
                    "Classificação incorreta",
                    "Planilha|Venda",
                    "Pix da irmã|Devolução",
                    sel=1,
                    f="Revisão manual   •   15 min",
                )
            ),
            duo("Tempo total", "5 min", "+ 15 min", "Quanto tempo agora?", False),
            big(
                rows(
                    "20 minutos no total",
                    "Antes|60 min",
                    "Agora|5 + 15 min",
                    sel=1,
                    f="40 minutos a menos",
                )
            ),
            duo("Automação e revisão", notebook, people, "A pessoa conhece o contexto"),
            one("O que pede revisão?", paper, "Em que caso você conferiria?"),
            exitshot("10 pedidos   •   qual rotina usar?", clock),
        ],
    )
    scene(
        12,
        2,
        [
            duo("Ata da reunião", people, paper, "Documento compartilhado"),
            duo("Turno da noite", clock, notebook, "Revisão em outro horário"),
            big(rows("Compartilhamento", "Acesso|Qualquer pessoa", "Permissão|Editar", sel=1)),
            big(
                rows(
                    "Histórico da ata",
                    "Versão 1|Três parágrafos",
                    "Versão 2|Dois parágrafos",
                    sel=1,
                    f="Um trecho sumiu",
                )
            ),
            one("Link aberto", people, "Quem consegue editar?"),
            big(duo("Qualquer pessoa com o link", people, paper, "Até quem não é da diretoria")),
            rows(
                "Combinar antes",
                "Acesso|Quem edita?",
                "Revisão|Como sugerir?",
                "Histórico|Como voltar?",
            ),
            big(duo("Acesso pelo teclado", "Tab", "Enter", "Navegar e confirmar")),
            duo("Revisão da Débora", clock, paper, "Como preservar as sugestões?"),
            seq(
                big(rows("Acesso ao documento", "Equipe|Editar", "Visitante|Sem acesso", sel=0)),
                (
                    "Vou verificar também",
                    big(
                        rows(
                            "Separar as funções", "Autoria|Preparar", "Revisão|Outra pessoa", sel=1
                        )
                    ),
                ),
            ),
            seq(
                big(
                    rows(
                        "Escala de exemplo", "Reserva|9h|3 pessoas", "Sugestão|10h|4 pessoas", sel=1
                    )
                ),
                (
                    "Antes de aceitar tudo",
                    big(
                        rows(
                            "Compare campo a campo",
                            "Sala|9h|Reservada",
                            "Equipe|4 pessoas|Confirmadas",
                            sel=0,
                        )
                    ),
                ),
                (
                    "Na simulação",
                    duo(
                        "Revisão em equipe",
                        envelope,
                        notebook,
                        "Confira a resposta antes de revisar",
                    ),
                ),
            ),
            exitshot("Registro de pedidos e revisão da agenda", notebook),
        ],
    )


def thirteenth():
    scene(
        13,
        1,
        [
            duo("Grupo do trabalho", hand, people, "Comentário ofensivo sobre o sotaque"),
            one("A colega saiu do grupo", hand, "Ela foi exposta"),
            duo("Repassar a captura?", hand, people, "Isso ajuda ou espalha?"),
            big(duo("Mais exposição", envelope, people, "O conteúdo alcança outras pessoas")),
            one("Discriminação", people, "Respeito também no ambiente digital"),
            big(duo("Apoio em particular", envelope, lock, "Sem exigir explicações")),
            rows(
                "Relato responsável", "Destino|Canal responsável", "Conteúdo|Só o necessário", sel=1
            ),
            one("Mensagem privada", envelope, "Como oferecer apoio?"),
            exitshot("Intervenha sem expor a pessoa", lock),
        ],
    )
    scene(
        13,
        2,
        [
            duo("Pedidos a toda hora", meal, hand, "Respostas até meia-noite"),
            duo("Manhã seguinte", clock, meal, "Pouco descanso"),
            one("23h   •   pedido para amanhã", hand, "Precisa responder agora?"),
            duo("Pode esperar", clock, sun, "Retomar de manhã"),
            one("Disponibilidade contínua", clock, "Descanso e atenção"),
            seq(
                big(
                    rows(
                        "Atendimento   •   exemplo",
                        "Horário|8h às 18h",
                        "Fora do horário|Aviso automático",
                        "Pendências|Lista de retorno",
                        sel=0,
                    )
                ),
                (
                    "uma resposta automática",
                    big(
                        rows(
                            "Mensagem automática",
                            "Pedido recebido",
                            "Retorno a partir das 8h",
                            sel=1,
                        )
                    ),
                ),
                ("uma anotação do que", duo("Pendências", notebook, clock, "Retomar pela manhã")),
            ),
            duo("E se for urgente?", people, hand, "Como dividir a responsabilidade?"),
            exitshot("Apoie a pessoa e organize os avisos", envelope),
        ],
    )


def shirt(x, y, k):
    return g(
        l("M0 -95C-40 -125 41 -152 12 -101L0 -91L-127 -30H127L0 -90", N, 8)
        + outline("M-55 -66Q0 -9 55 -66L142 -8L98 48L69 31V119H-69V31L-98 48L-142 -8Z", Q)
        + l("M-59 94H59", W, 6),
        x,
        y,
        k,
    )


def fourteenth():
    scene(
        14,
        1,
        [
            duo("Cartaz do bazar", shirt, paper, "Qual imagem usar?"),
            duo("Busca de imagens", camera, shirt, "Foto de roupas"),
            "fala",
            one("Citar o nome basta?", pic, "A imagem pode ser usada?"),
            big(duo("Crédito e permissão", paper, lock, "Dar crédito não autoriza o uso", False)),
            big(
                rows(
                    "Licença de uso",
                    "Permissão|Posso publicar?",
                    "Condições|O que devo incluir?",
                    sel=0,
                    f="Exemplo   •   CC BY",
                )
            ),
            big(
                rows(
                    "Registro da imagem",
                    "Quem criou|Nome e obra",
                    "De onde veio|Fonte e licença",
                    "O que mudou|Alterações",
                    sel=1,
                )
            ),
            duo("Sua escolha", pic, paper, "O que você guardaria?"),
            exitshot("Confira a origem da imagem", camera),
        ],
    )
    scene(
        14,
        2,
        [
            duo("Folheto do bairro", paper, house, "Campanha de vacinação"),
            big(
                rows(
                    "Rua das Flores", "Folheto|120", "Local correto|210", sel=1, f="O número mudou"
                )
            ),
            duo("Postagem apagada", hand, binart, "E as cópias?"),
            duo("Quem já repassou?", envelope, people, "Recebeu a correção?"),
            big(duo("A cópia ainda circula", people, "120", "Endereço incorreto")),
            big(
                rows(
                    "Correção   •   exemplo",
                    "Rua das Flores|210",
                    "Antes constava|120",
                    "Fonte|Posto, hoje",
                    sel=0,
                )
            ),
            duo("Mesmos canais", hand, people, "Leve a correção a quem recebeu"),
            duo("Leitor de tela", paper, hand, "Endereço no próprio texto"),
            one("Qual endereço vale?", house, "Como escrever sem deixar dúvida?"),
            seq(
                big(
                    rows(
                        "Mural   •   exemplo",
                        "Com imagem|Sábado, 14h",
                        "Só texto|Sábado",
                        sel=1,
                        f="Falta o horário",
                    )
                ),
                (
                    "Vou testar a versão",
                    big(
                        rows(
                            "Prévia sem imagem",
                            "Texto|Sábado, 14h",
                            "Arte|Equipe do bazar",
                            sel=0,
                            f="Dia, hora e crédito preservados",
                        )
                    ),
                ),
                (
                    "Na simulação",
                    duo("Confira o retorno", envelope, notebook, "Corrija no mesmo mural"),
                ),
            ),
            exitshot("Prepare o aviso e corrija o horário", paper),
        ],
    )


def fifteenth():
    scene(
        15,
        1,
        [
            duo("Posto de saúde", clock, people, "12 consultas por dia"),
            big(
                rows(
                    "Procura por turno",
                    "Manhã|9 pessoas",
                    "Tarde|3 pessoas",
                    f="12 pessoas ao todo",
                )
            ),
            "fala",
            rows(
                "Seis vagas por turno",
                "Manhã|9 pedidos|6 vagas",
                "Tarde|3 pedidos|6 vagas",
                sel=0,
                f="Quantas ficam sem consulta de manhã?",
            ),
            big(
                rows("Três de manhã sem consulta", "Manhã|3 na fila", "Tarde|3 vagas livres", sel=0)
            ),
            duo(
                "Mesmo total, horários diferentes", clock, people, "A vaga precisa servir à pessoa"
            ),
            one("Negociação", people, "Qual é a restrição?"),
            big(
                rows(
                    "Limite da direção",
                    "Manhã|Até 8 consultas",
                    "Tarde|Vagas restantes",
                    sel=0,
                    f="Que proposta você defenderia?",
                )
            ),
            exitshot("Distribua conforme a procura", clock),
        ],
    )
    scene(
        15,
        2,
        [
            duo("Cozinha do André", meal, people, "Almoço e jantar"),
            rows("Segunda   •   exemplo", "Almoço|8 pedidos", "Jantar|4 pedidos", sel=0),
            rows("Sexta   •   exemplo", "Almoço|4 pedidos", "Jantar|8 pedidos", sel=1),
            duo("Plano feito na segunda", "8", "4", "Almoço e jantar", False),
            duo("E na sexta?", clock, meal, "A divisão funciona?"),
            big(rows("Sexta com o plano de segunda", "Almoço|Sobram 4", "Jantar|Faltam 4", sel=1)),
            big(rows("Plano de 8 e 4", "Segunda|Sem falta", "Sexta|Faltam 4 no jantar", sel=1)),
            rows(
                "Apresente o plano",
                "Escolha|Como dividir",
                "Resultado|O que resolveu",
                "Limite|O que falta testar",
            ),
            one("Para a equipe", people, "Qual limite você explicaria?"),
            seq(
                big(rows("Teste por turno", "Pedidos|3", "Vagas|4", "Espera|0")),
                (
                    "Vou testar também",
                    big(rows("Último pedido", "Pedidos|4", "Vagas|4", "Espera|0", sel=1)),
                ),
            ),
            seq(
                big(rows("Planilha   •   exemplo", "Pedidos|4", "Vagas|3", "Fila|1 pessoa", sel=2)),
                (
                    "Se a demanda mudar",
                    big(
                        rows(
                            "Nova procura",
                            "Manhã|Recalcular",
                            "Tarde|Recalcular",
                            f="Mantenha o total de vagas",
                        )
                    ),
                ),
                (
                    "Na simulação",
                    duo("Contraproposta", envelope, notebook, "Compare, responda e justifique"),
                ),
            ),
            exitshot("Teste a agenda nos dois cenários", clock),
        ],
    )


if __name__ == "__main__":
    aulas = [
        first,
        second,
        third,
        fourth,
        fifth,
        sixth,
        seventh,
        eighth,
        ninth,
        tenth,
        eleventh,
        twelfth,
        thirteenth,
        fourteenth,
        fifteenth,
    ]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("aulas", nargs="+", type=int, choices=range(1, len(aulas) + 1))
    args = parser.parse_args()
    setup()
    for numero in args.aulas:
        aulas[numero - 1]()
