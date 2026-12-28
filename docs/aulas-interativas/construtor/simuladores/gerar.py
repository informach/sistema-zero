"""Monta as atividades obrigatórias e os nove lotes incrementais do Construtor."""

import argparse
import json
import subprocess
from copy import deepcopy
from pathlib import Path

OUT = Path(__file__).resolve().parent
BASE = OUT.parent
ROOT = OUT.parents[3]
GENERATED = []
MODELS = {}
ADMIN = ROOT / "packages/admin/src/lib/modelos-laboratorio.json"
PC = "Arquivos Ajustes Lixeira Navegador Texto Desenho Slides Planilha Calculadora Mensagens"


def read(p):
    return json.loads(p.read_text("utf-8-sig"))


def save(path, obj):
    if path.is_relative_to(OUT) or path == ADMIN:
        GENERATED.append(path.relative_to(ROOT))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf8", newline="\n"
    )


def file(id, name, body, folder="pc", kind="texto"):
    return {"id": id, "name": name, "body": body, "folder": folder, "kind": kind}


def task(
    title,
    goal,
    help,
    apps,
    model,
    steps,
    rules,
    explanation,
    *,
    data=(),
    labels=(),
    files=(),
    pages=(),
    question=None,
):
    c = {
        "mechanic": "simulador",
        "version": 1,
        "band": "construtor",
        "title": title,
        "goal": goal,
        "help": help,
        "apps": apps.split(),
        "model": model,
        "data": data,
        "labels": labels,
        "files": files,
        "pages": pages,
        "fields": [],
    }
    if apps == PC:
        if not pages:
            c["pages"] = research(12, "Ponte")["config"]["pages"]
        if not labels:
            c["labels"] = ["Aves", "Répteis", "Insetos"]
            c["data"] = [12, 4, 8]
    example = [[k, str(v)] for k, v in steps]
    checks = [{"key": k, "accept": [str(v)], "hint": h} for k, v, h in rules]
    if question:
        q, options, answer, hint = question
        c["fields"].append({"id": "fim", "label": q, "choices": options})
        example.append(["campo:fim", answer])
        checks.append({"key": "campo:fim", "accept": [answer], "hint": hint})
    return {
        "version": 1,
        "kind": "faisca_game",
        "prompt": goal,
        "hints": [help],
        "config": c,
        "solution": {
            "mechanic": "simulador",
            "rules": checks,
            "example": example,
            "explanation": explanation,
        },
    }


def research(day, place):
    state = "fechada" if day % 2 == 0 else "aberta"
    opposite = "aberta" if day % 2 == 0 else "fechada"

    def page(id, author, source, date, body, ad=False):
        return {
            "id": id,
            "title": f"{place} da reserva · {author}",
            "source": source,
            "author": author,
            "date": f"Dia {date}",
            "body": body,
            "tags": "parque trilha acesso passagem vistoria caminho mata pode passar noticia",
            "ad": ad,
        }

    pages = [
        page(
            "blog",
            "Diário de viagem",
            "viajante",
            day - 5,
            f"Na minha visita a passagem estava {opposite}.",
        ),
        page(
            "aviso",
            "Equipe da reserva",
            "reserva",
            day,
            f"Fizemos a inspeção de hoje. Passagem {state}.",
        ),
        page(
            "copia",
            "Mural da vila",
            "reserva",
            day,
            f"Copiamos a nota da equipe da reserva. Passagem {state}.",
        ),
        page("loja", "Loja de botas", "loja", day, "Vem caminhar! Compre hoje com desconto.", True),
        page(
            "guarda",
            "Guarda ambiental",
            "guarda",
            day,
            f"Fomos até a entrada conferir. Encontramos a passagem {state}.",
        ),
    ]
    if day % 2:
        pages.reverse()
    return task(
        f"Uma notícia sobre a {place.lower()}",
        f"Hoje é dia {day}. No Navegador, pesquise a {place.lower()} da reserva. Cite duas fontes de hoje que viram o local por conta própria.",
        "Procure pelo nome do lugar. Abra uma notícia, cite a fonte e volte pela seta. Uma cópia repete a mesma visita.",
        "Navegador Arquivos",
        "pesquisa",
        [
            ("busca", place),
            ("pagina", "aviso"),
            ("citar", "aviso"),
            ("pagina", "guarda"),
            ("citar", "guarda"),
        ],
        [
            (
                "independentes",
                "sim",
                "Cite duas fontes diferentes. Quem viu o lugar com os próprios olhos?",
            ),
            (
                "citar",
                "aviso,guarda",
                "Veja a data. Um anúncio ou uma visita antiga não confirma a situação de hoje.",
            ),
        ],
        "As duas equipes foram ao local hoje. A postagem copiada não é outra visita.",
        pages=pages,
        question=(
            "A passagem está…",
            ["aberta", "fechada"],
            state,
            "Releia o que as equipes observaram hoje.",
        ),
    )


def organize(name, folder, move=False):
    verb = "recortar" if move else "copiar"
    goal = f"Em Arquivos, crie a pasta {folder} em Este PC. " + (
        f"Mova {name} para ela, sem deixar o original fora."
        if move
        else f"Copie {name} para ela. Deixe o original no lugar."
    )
    return task(
        "A pasta " + folder,
        goal,
        "Use + Pasta. Selecione o arquivo e use " + verb + ". Abra a pasta nova e cole.",
        PC,
        "desktop",
        [("nova:pc", folder), (verb, "item"), ("colar", "novo-1")],
        [
            (
                "moveu" if move else "copiou",
                "item",
                "Use Recortar para mover." if move else "Use Copiar antes de colar.",
            ),
            ("local:item", folder if move else "pc", "Confira onde ficou o original."),
            ("destino:registro", folder, "Abra a pasta com o nome pedido e cole dentro dela."),
        ],
        "Recortar e colar muda o arquivo de lugar."
        if move
        else "A cópia fica na pasta e o original continua disponível.",
        files=[file("item", name, "registro"), file("outro", "Lista", "materiais")],
    )


def notes(word):
    return task(
        "Notas sem rede",
        f"Em Ajustes, desligue a internet. Em Texto, escreva “{word}”. Salve em Este PC com o nome Notas.",
        "Em Texto, digite na área grande. Na caixa menor coloque o nome do arquivo.",
        "Ajustes Texto Arquivos",
        "desktop",
        [("net", "off"), ("salvar:pc", "texto|Notas|" + word)],
        [
            ("escreveuOffline", word, "Desligue a internet antes de salvar a observação."),
            ("texto:notas", word, "Confira o texto e o nome Notas."),
        ],
        "O editor gravou os dados no aparelho. Para gravar na nuvem seria preciso ter conexão.",
    )


def slides(topic):
    return task(
        "Dois slides",
        f"Em Slides, faça duas telas sobre {topic}. Na primeira, escreva o assunto. Na segunda, uma ideia para cuidar desse lugar. Dê um nome, salve e apresente.",
        "Use uma frase curta em cada caixa. Salve em Este PC antes de apresentar.",
        "Slides Arquivos",
        "desktop",
        [
            ("salvar:pc", f"slides|Visita|{topic}~Não deixe lixo."),
            ("apresentar", f"{topic}~Não deixe lixo."),
        ],
        [("apresentar", "sim", "Preencha os dois slides, salve e use Apresentar.")],
        "Você organizou o assunto e a ideia em telas diferentes.",
    )


def draw(shape):
    art = "0" * 25 + "1" * 6 + "0" * 33
    return task(
        "Duas versões",
        f"Em Desenho, pinte {shape}. Dê um nome. Salve o projeto em Este PC e exporte também uma imagem.",
        "Escolha uma cor e toque nos quadrados. Salvar guarda o projeto. Exportar gera uma figura.",
        "Desenho Arquivos Lixeira",
        "desktop",
        [("salvar:pc", "projeto|Arte|" + art), ("salvar:pc", "imagem|Arte.png|" + art)],
        [
            ("pintou", "sim", "Pinte antes de salvar."),
            ("exportou", "sim", "Mantenha o projeto e uma imagem do mesmo desenho."),
        ],
        "Você pode abrir o projeto para mudar o desenho e enviar a imagem para alguém ver.",
    )


def letter(name):
    return task(
        "Envio seguro",
        f"Em Mensagens, anexe {name} e mande um recado de treino à equipe. Preserve os dados pessoais.",
        "Veja os nomes dos arquivos. Não envie a lista particular.",
        "Mensagens Arquivos",
        "desktop",
        [("anexo", "publico"), ("enviar", "Segue o registro.")],
        [("remessa", "contagem", "Anexe somente o registro público e envie de novo.")],
        "A contagem não identifica as pessoas.",
        files=[
            file("privado", "Lista particular", "dados privados"),
            file("publico", name, "contagem"),
        ],
    )


def table(names, values):
    best = names[values.index(max(values))]
    return task(
        "Oficina de dados",
        "Na Planilha, copie cada número da ficha para a coluna B. Crie um gráfico de barras e compare.",
        "As barras mostram os valores que você digitou. Compare o comprimento delas.",
        "Planilha Calculadora Arquivos",
        "tabela",
        [(f"cel:{i}", n) for i, n in enumerate(values)] + [("grafico", 2)],
        [(f"cel:{i}", n, "Confira a linha de " + names[i] + ".") for i, n in enumerate(values)]
        + [("grafico", 2, "Agora escolha o gráfico de barras.")],
        "A barra mais comprida corresponde ao maior número.",
        labels=names,
        data=values,
        question=(
            "Qual tem o maior valor?",
            names,
            best,
            "Compare as barras a partir da mesma linha de início.",
        ),
    )


def poll(names, values):
    return task(
        "Uma resposta de cada vez",
        "No Laboratório, registre cada resposta na coluna do sabor escolhido. No fim, conte quantas crianças responderam.",
        "Leia a resposta no alto e toque no mesmo sabor. Cada voto aumenta uma barra.",
        "Laboratório Calculadora",
        "votos",
        [("voto", n) for n in values],
        [("total", len(values), "Ainda há votos para registrar.")],
        "Cada criança entrou na contagem uma vez.",
        labels=names,
        data=values,
        question=(
            "Quantas respostas?",
            list(map(str, sorted([len(values), len(values) - 2, len(values) + 1]))),
            str(len(values)),
            "Some os números das barras.",
        ),
    )


def market(price, shipping, other, coupon=0):
    total = price + shipping - coupon
    best = "A" if total < other else "B" if total > other else "Empate"
    return task(
        "A entrega também custa",
        "No Mercado, compare os dois carrinhos com uma caixa. Deixe aberto o carrinho A. Confira o frete e o desconto antes de decidir.",
        "A entrega entra no total. Se houver desconto confirmado, retire esse valor uma vez.",
        "Mercado Calculadora",
        "loja",
        [("produto", 1), ("produto", 0)],
        [
            ("comparou:1", "sim", "Confira também a entrega no carrinho B com uma caixa."),
            ("comparou:0", "sim", "Confira a entrega no carrinho A com uma caixa."),
            ("caixas", 1, "Volte a uma caixa."),
            ("produto", 0, "Abra o carrinho A para conferir o valor pago."),
        ],
        f"A custa R$ {total} com a entrega. B custa R$ {other}.",
        data=[price, shipping, other, 0, coupon],
        question=(
            "Onde sai mais barato?",
            ["A", "B", "Empate"],
            best,
            "Compare os totais com a mesma quantidade.",
        ),
    )


def time(start, add, n, interest=False):
    total = round(start * (1 + add / 100) ** n, 2) if interest else start + add * n
    label = "períodos" if interest else "semanas"
    q = "Qual é o saldo na base atual?" if interest else "Quanto ficou guardado?"
    options = ["R$ " + (f"{v:g}").replace(".", ",") for v in [start, total, start + add]]
    return task(
        "O tempo passa",
        "Abra "
        + ("Investimentos" if interest else "Banco")
        + f". Avance {n} {label} e veja o que acontece com o saldo.",
        "Use + uma vez por período. Olhe de onde parte cada aumento.",
        "Investimentos Calculadora" if interest else "Banco Calculadora",
        "juros" if interest else "orcamento",
        [("periodos", n)],
        [("periodos", n, "Confira a quantidade de " + label + ".")],
        "Quando a base muda, muda também o rendimento."
        if interest
        else "O saldo inclui o que já havia e cada novo depósito.",
        data=[start, add],
        question=(q, options, options[1], "Veja a barra do saldo depois de avançar."),
    )


def bank(amount, pay):
    return task(
        "No caixa da feira",
        f"No Banco, simule um Pix de R$ {pay} para a feira. Confira o saldo após o pagamento.",
        "Digite só o valor da compra. Se pagar outro valor, use Desfazer.",
        "Banco Calculadora",
        "banco",
        [("pago", pay), ("pix", pay)],
        [("pix", pay, "Confira o valor antes de confirmar. Use Desfazer se precisar.")],
        "O pagamento saiu do saldo uma vez.",
        data=[amount],
        question=(
            "Quanto sobrou?",
            list(map(str, [pay, amount, amount - pay])),
            str(amount - pay),
            "Subtraia do saldo inicial só o que saiu.",
        ),
    )


def stocks(price, div, sale):
    profit = sale + div - price
    return task(
        "No caixa do Dedé",
        "Em Investimentos, acompanhe a compra, o dividendo e a venda de uma ação fictícia. Termine na venda.",
        "A compra tira dinheiro do caixa. O dividendo e a venda colocam dinheiro nele.",
        "Investimentos Calculadora",
        "bolsa",
        [("mes", 1), ("mes", 2), ("mes", 3)],
        [
            ("mes:1", "sim", "Veja quanto saiu na compra."),
            ("mes:2", "sim", "Veja o dividendo recebido."),
            ("mes", 3, "Confira o que entrou na venda."),
        ],
        "Para achar a mudança no caixa, some as entradas e subtraia a compra.",
        data=[price, div, sale],
        question=(
            "Mudança no caixa em reais",
            list(map(str, [sale - price, profit, div + sale])),
            str(profit),
            "Inclua também o dividendo.",
        ),
    )


def journal(start, end):
    return task(
        "O jornal da reserva",
        "No Jornal, compare as duas edições e deixe aberta a mais recente. Quanto subiu a taxa fictícia?",
        "Leia os dois percentuais. Subtraia o antigo do atual.",
        "Jornal Calculadora",
        "jornal",
        [("linha", 0), ("linha", 1)],
        [
            ("linha:0", "sim", "Leia a edição anterior primeiro."),
            ("linha", 1, "Abra a segunda edição."),
        ],
        "A diferença entre as duas taxas é medida em pontos percentuais.",
        labels=[
            f"Ontem · meta anual de {start}%. Pão a R$ 2.",
            f"Hoje · meta anual de {end}%. Pão a R$ 2.",
        ],
        question=(
            "Aumento em pontos percentuais",
            list(map(str, [end, end - start, start])),
            str(end - start),
            "Compare só as metas anuais.",
        ),
    )


def geometry(w, h):
    return task(
        "Uma horta na malha",
        f"No Laboratório, construa um canteiro de {w} quadradinhos de largura por {h} de altura. Observe a volta e a parte de dentro.",
        "Mude uma medida de cada vez. Cada linha terá a mesma largura.",
        "Laboratório Calculadora",
        "geometria",
        [("lado", w), ("altura", h)],
        [
            ("lado", w, "Conte os quadrados na horizontal."),
            ("altura", h, "Conte as linhas completas."),
        ],
        "A área conta quadradinhos. O contorno soma os lados de fora.",
        question=(
            "Qual é a área?",
            list(map(str, [w + h, w * h, 2 * (w + h)])),
            str(w * h),
            "Multiplique o número de linhas pela largura.",
        ),
    )


def temp(v):
    diff = [v[i + 1] - v[i] for i in range(0, 6, 2)]
    days = ["Segunda", "Terça", "Quarta"]
    i = diff.index(max(diff))
    return task(
        "A maior variação",
        "No Laboratório, compare as temperaturas dos três dias. Deixe aberto o dia em que a temperatura mais variou.",
        "A variação é a diferença entre a temperatura mais alta e a mais baixa.",
        "Laboratório Calculadora",
        "temperatura",
        [("linha", 0), ("linha", 1), ("linha", 2), ("linha", i)],
        [("linha", i, "Compare as diferenças, e não só as máximas.")],
        "O maior intervalo indica a maior variação.",
        labels=days,
        data=v,
    )


def recovery(name):
    return task(
        "De volta à pasta",
        f"Em Arquivos, exclua {name}. Abra a Lixeira e restaure o arquivo. Volte para conferir.",
        "Selecione pelo nome. Depois de excluir, minimize a janela e procure a Lixeira.",
        "Arquivos Lixeira",
        "desktop",
        [("excluir", "alvo"), ("restaurar", "alvo")],
        [
            ("restaurou", "alvo", "Você já procurou o arquivo na Lixeira?"),
            ("local:alvo", "pc", "Restaure o arquivo em Este PC."),
        ],
        "Restaurar devolve o arquivo ao lugar de onde saiu.",
        files=[file("alvo", name, "Ponto de encontro"), file("extra", "Horário", "10 horas")],
    )


def rename(name, new):
    return task(
        "Nomes que ajudam",
        f"Em Arquivos, mude o nome de {name} para {new}. Abra para conferir.",
        "Selecione o arquivo, use Renomear e confirme o nome antes de abrir.",
        "Arquivos Texto Lixeira",
        "desktop",
        [("renomear:alvo", new), ("abrir", "alvo")],
        [
            ("nome:alvo", new, "Confira o novo nome."),
            ("aberto", "alvo", "Selecione o arquivo e toque em Abrir."),
        ],
        "Renomear muda o nome e conserva o conteúdo.",
        files=[file("alvo", name, "Registro da equipe"), file("extra", "Fotos", "Imagens")],
    )


def finish(t, key):
    t = deepcopy(t)
    t["config"]["id"] = t["solution"]["id"] = key
    return t


def explain(t, label, choices, index, hint):
    id = "p" + str(len(t["config"]["fields"]))
    t["config"]["fields"].append({"id": id, "label": label, "choices": choices})
    t["solution"]["example"].append(["campo:" + id, choices[index]])
    t["solution"]["rules"].append({"key": "campo:" + id, "accept": [choices[index]], "hint": hint})


def report():
    t = letter("Total de aves")
    t["config"]["title"] = "Um relatório seguro"
    explain(
        t,
        "Onde guardar os dados da equipe?",
        ["Pasta pública", "Pasta restrita"],
        1,
        "Quem realmente precisa ver as fichas?",
    )
    return t


def bulletin():
    t = task(
        "A edição de hoje",
        "Em Mensagens, envie à equipe o desenho autorizado com um recado. Confira a contagem e dê o crédito abaixo.",
        "A turma permitiu usar o desenho. A fotografia não tem autorização. Só valem os registros 1 e 4.",
        "Arquivos Mensagens",
        "desktop",
        [("anexo", "arte"), ("enviar", "Segue a arte da turma.")],
        [("remessa", "arte da turma", "Veja qual imagem tem autorização antes de enviar.")],
        "O boletim traz duas observações verdadeiras e o crédito da turma.",
        files=[
            file("foto", "Foto sem permissão", "foto privada"),
            file("arte", "Desenho autorizado", "arte da turma"),
        ],
    )
    explain(t, "Manchete", ["4 observações", "2 observações"], 1, "Exclua o ensaio e a repetição.")
    explain(t, "Crédito", ["Arte da turma", "Sem crédito"], 0, "Indique quem fez o desenho.")
    return t


def cost():
    return task(
        "A mochila",
        "Na Planilha, registre as quatro parcelas e some a coluna. A mochila custa R$ 80 à vista. Compare os dois jeitos de pagar.",
        "Só as parcelas entram na soma. A compra à vista é uma alternativa.",
        "Planilha Calculadora",
        "tabela",
        [(f"cel:{i}", 25) for i in range(4)] + [("grafico", 1)],
        [(f"cel:{i}", 25, f"Confira a parcela {i + 1}.") for i in range(4)]
        + [("grafico", 1, "Escolha Somar coluna.")],
        "Quatro vezes 25 dá 100 reais. A diferença para 80 é de 20 reais.",
        data=[25] * 4,
        labels=["1ª parcela", "2ª parcela", "3ª parcela", "4ª parcela"],
        question=(
            "Qual o custo a mais ao parcelar?",
            ["R$ 100", "R$ 20", "R$ 80"],
            "R$ 20",
            "Compare o total das quatro parcelas com o preço à vista.",
        ),
    )


def camera():
    t = task(
        "A câmera da trilha",
        "Em Texto, escreva uma nota sobre a câmera da trilha. Salve com um nome à sua escolha. Marque também uma vantagem e um cuidado.",
        "Conte o que a câmera ajuda a observar e que proteção as imagens precisam. Não escreva dados pessoais.",
        "Texto Arquivos",
        "desktop",
        [("salvar:pc", "texto|Trilha|Dá para observar à noite. Vou proteger as imagens.")],
        [("escreveu", "sim", "Escreva uma frase curta e salve o texto.")],
        "A câmera registra a noite. Ainda precisamos revisar e proteger as imagens.",
    )
    explain(
        t,
        "Vantagem",
        ["Observar à noite", "Eliminar toda revisão"],
        0,
        "A câmera registra. Quem confere?",
    )
    explain(
        t,
        "Cuidado",
        ["Publicar tudo", "Revisar e proteger as imagens"],
        1,
        "Uma pessoa pode ter aparecido sem querer.",
    )
    return t


def courses(destino=None):
    audio = task(
        "O som para a turma",
        "Em Ajustes, escolha a saída que permite à turma toda ouvir o canto da ave.",
        "Fones ficam perto dos ouvidos de uma pessoa. Procure uma saída para o ambiente.",
        "Ajustes Arquivos",
        "desktop",
        [("saida", "Caixas")],
        [("saida", "Caixas", "Escolha a saída para o grupo.")],
        "As caixas espalham o som pelo ambiente.",
    )
    offline = task(
        "O mapa de hoje",
        "Em Arquivos, copie Mapa de hoje da Nuvem para Este PC. Desligue a internet em Ajustes e abra a cópia.",
        "Abra Nuvem, selecione o mapa e copie. Entre em Este PC e cole. Minimize a janela para abrir Ajustes.",
        PC,
        "desktop",
        [("copiar", "hoje"), ("colar", "pc"), ("net", "off"), ("abrir", "novo-1")],
        [
            ("copiou", "hoje", "Copie o arquivo de hoje. Um link só guarda o endereço."),
            ("local:hoje", "nuvem", "Mantenha o original na nuvem."),
            ("offline", "Trilha azul", "Desligue a internet e abra o mapa de hoje em Este PC."),
        ],
        "A cópia local abriu sem sinal. O arquivo da nuvem continuou guardado.",
        files=[
            file("hoje", "Mapa de hoje", "Trilha azul", "nuvem"),
            file("link", "Link do mapa", "Endereço do servidor", "pc", "link"),
            file("ontem", "Mapa de ontem", "Trilha verde"),
        ],
    )
    shared = task(
        "Um único mapa",
        "Em Arquivos, abra a Nuvem. Selecione Mapa e permita que as duas equipes editem o mesmo arquivo.",
        "Use Compartilhar. Leitura deixa ver. Edição também permite alterar.",
        "Arquivos",
        "desktop",
        [("acesso:mapa", "Edição")],
        [
            ("acesso:mapa", "Edição", "Quem vai mudar o mapa precisa de permissão para editar."),
            ("local:mapa", "nuvem", "Deixe o mapa na nuvem."),
        ],
        "O arquivo compartilhado continua na nuvem e as equipes podem editar a mesma versão.",
        files=[file("mapa", "Mapa", "Equipes da reserva", "nuvem")],
    )
    tasks = {
        "computacao": {
            (7, 2): audio,
            (8, 1): offline,
            (8, 2): draw("uma seta para o cartaz da trilha"),
            (9, 2): slides("a reserva"),
            (10, 1): research(12, "Ponte"),
            (11, 1): report(),
            (12, 2): camera(),
            (14, 2): bulletin(),
            (13, 1): notes("Três aves"),
            (13, 2): shared,
        },
        "educacao-financeira": {
            (3, 1): market(40, 6, 44),
            (3, 2): time(20, 15, 5),
            (5, 2): time(100, 10, 2, True),
            (6, 1): cost(),
            (7, 1): journal(10, 12),
            (12, 1): stocks(50, 4, 48),
            (13, 1): market(40, 15, 50, 5),
        },
        "matematica-olimpica": {
            (43, 3): table(["Teatro", "Xadrez", "Robótica", "Coral"], [30, 20, 60, 40]),
            (45, 1): poll(
                ["Morango", "Uva", "Coco", "Manga"], [0, 1, 0, 3, 2, 0, 1, 0, 3, 0, 2, 1, 0, 3, 1, 0]
            ),
        },
    }
    review = [
        "# Guia de produção do Construtor",
        "",
        "Use as aulas montadas em cursos quando houver uma substituição. Para as demais, use o manifesto da disciplina. Cada item segue a ordem do Faça você.",
        "",
    ]
    for code, (course, changes) in enumerate(tasks.items()):
        review.extend(["## " + ["Computação", "Educação Financeira", "Matemática"][code], ""])
        for n in range(1, [15, 14, 46][code]):
            path = (
                next((BASE / course / "aulas").glob(f"{n:02}-*.manifesto.json"))
                if code == 2
                else BASE / course / f"nativo/aula-{n}.manifesto.json"
            )
            doc = read(path)
            b = next(b["content"] for b in doc["blocks"] if b["key"] == "faca-voce")
            revised = False
            review.extend(["### " + str(n) + " · " + doc["title"], ""])
            for j, m in enumerate(b["activity"]["momentos"], 1):
                if (n, j) in changes:
                    revised = True
                    t = finish(changes[n, j], f"ct-{code}-{n}-{j}")
                    if code == 1:
                        old = m["interaction"]
                        config = old["config"]
                        label = config["depois"]
                        if n == 3 and j == 2:
                            label = "A meta é R$ 95. " + label
                        explain(
                            t,
                            label,
                            config["respostas"],
                            old["solution"]["fim"],
                            old["solution"]["tente"],
                        )
                    if code == 0 and (n, j) == (8, 2):
                        explain(
                            t,
                            "Para corrigir o título depois, qual arquivo você abre?",
                            ["Imagem exportada", "Projeto editável"],
                            1,
                            "Uma imagem exportada reúne as partes em uma figura só.",
                        )
                    if code == 0 and (n, j) == (13, 1):
                        explain(
                            t,
                            "Por que funcionou?",
                            ["Enviei para a nuvem", "Gravei no aparelho"],
                            1,
                            "A nuvem precisa de conexão.",
                        )
                    m.update(interaction=t, title=t["config"]["title"], rever=t["config"]["help"])
                    MODELS.setdefault(t["config"]["title"], t)
                    review.extend(
                        [
                            "- **Laboratório obrigatório** · " + t["prompt"],
                            "  - " + t["config"]["help"],
                            "  - Aguarde o resultado antes do corte. " + t["solution"]["explanation"],
                        ]
                    )
                else:
                    review.append("- " + m["interaction"]["prompt"])
            if revised:
                b["instructions"] = (
                    "Faça cada missão na tela. Use a dica se precisar e confira o resultado."
                )
                videos = [x for x in doc["blocks"] if "plannedVideo" in x]
                for index, m in enumerate(b["activity"]["momentos"]):
                    t = m["interaction"]
                    if t["config"]["mechanic"] != "simulador":
                        continue
                    v = videos[min(index, len(videos) - 1)]
                    v["plannedVideo"] += (
                        "\n\nDemonstração dentro da plataforma. "
                        + t["prompt"]
                        + " "
                        + t["config"]["help"]
                        + " Mostre o resultado antes de mudar a cena. Reserve a tentativa da criança para o Faça você."
                    )
                save(OUT / "cursos" / course / path.name, doc)
            if destino:
                save(destino / "cursos" / course / path.name, doc)
            review.append("")
    (OUT / "producao.md").write_text("\n".join(review), encoding="utf8", newline="\n")


def libraries(destino=None):
    template = read(
        BASE / "bibliotecas/matematica-olimpica/importacao/matematica-construtor-basico-05.json"
    )["activities"][0]
    for level, tier in enumerate(("basico", "intermediario", "avancado")):
        j = level
        fruit = ["Coco", "Uva", "Manga"]
        subjects = {
            "computacao": [
                (
                    "A mochila digital",
                    [
                        rename("Dados", ["Pegadas", "Espécies", "Observações"][j]),
                        organize("Fotos", ["Dia", "Trilha", "Expedição"][j], j > 0),
                        recovery(["Diário", "Mapa", "Guia"][j]),
                    ],
                ),
                (
                    "Notícias da mata",
                    [
                        research(15 + j, ["Trilha", "Passarela", "Estrada"][j]),
                        notes(["Trilha sul", "Passarela alta", "Estrada norte"][j]),
                        letter(["Contagem", "Censo", "Totais"][j]),
                    ],
                ),
                (
                    "Uma visita à reserva",
                    [
                        draw(["um sol", "uma árvore", "uma placa"][j]),
                        slides(["o lago", "a floresta", "o rio"][j]),
                        organize(
                            ["Visita", "Álbum", "Rascunho"][j], ["Lago", "Floresta", "Rio"][j], j > 0
                        ),
                    ],
                ),
            ],
            "matematica-olimpica": [
                (
                    "Horta quadriculada",
                    [geometry(3 + j, 2 + j), geometry(5 + j, 3 + j), geometry(6 + j, 4 + j)],
                ),
                (
                    "Diário do clima",
                    [
                        temp([16, 20, 14, 21 + j, 22, 25]),
                        temp([21, 24, 10, 14, 16, 26 + j]),
                        temp([11, 20 + j, 16, 21, 22, 25]),
                    ],
                ),
                (
                    "A pesquisa dos sabores",
                    [
                        poll(fruit, [0, 1, 2, 1, 0, 2, 1] + [2] * j),
                        table(fruit, [6 + j, 5, 2]),
                        table(["Manhã", "Tarde", "Noite"], [12 + j, 21, 15]),
                    ],
                ),
            ],
            "educacao-financeira": [
                (
                    "Compras na feira",
                    [market(10 + j, 4, 13), market(23 + j, 5, 31, 2 * j), bank(60 + j * 10, 19 + j)],
                ),
                (
                    "A meta da equipe",
                    [time(25, 5 + j, 3 + j), bank(80 + j * 5, 30 + j), time(100, 5 + j, 2, True)],
                ),
                (
                    "Acompanhe o mercado",
                    [journal(6 + j, 8 + 2 * j), stocks(30 + j, 2, 34), stocks(40 + j, 3, 35)],
                ),
            ],
        }
        for k, (course, jobs) in enumerate(subjects.items()):
            folder = BASE / "bibliotecas" / course
            path = [
                folder / f"{tier}.json",
                folder / f"importacao/matematica-construtor-{tier}-01.json",
                folder / f"importacao/educacao-financeira-construtor-{tier}-parte-01.biblioteca.json",
            ][k]
            batch = read(path)
            batch["activities"] = []
            for i, (title, rounds) in enumerate(jobs):
                entry = deepcopy(template)
                key = f"ct.lab.{k}.{j}.{i}"
                entry.update(sourceNamespace=batch["sourceNamespace"], key=key, contentVersion=3)
                refs = [
                    ["EF05CO07", "EF05CO08", "EF04CO06"],
                    ["EF04MA21", "EF04MA23", "EF04MA27"],
                    ["EF04MA25", "EF05MA06", "EF05MA07"],
                ]
                url = (
                    "https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf"
                    if k == 0
                    else "https://cdn.mec.gov.br/basenacionalcomum.mec.gov.br/images/BNCC_EI_EF_110518_versaofinal_site.pdf"
                )
                c = entry["content"]
                c["curricularReferences"] = [
                    {
                        "framework": "BNCC",
                        "code": refs[k][i],
                        "sourceDocument": url,
                        "practice": "playing",
                    }
                ]
                c.update(
                    title="Laboratório · " + title,
                    description=rounds[0]["prompt"],
                    startingInstructions="Abra o aplicativo indicado em cada missão. Confira antes de seguir.",
                    homeGuidance=["Use os controles da tela e compare o resultado com o pedido."],
                    professionalGuidance=[t["config"]["help"] for t in rounds],
                )
                c["objectives"][0]["observableResult"] = (
                    "Completar as três experiências de " + title + "."
                )
                skill = [
                    "pc-dados-organizados",
                    "ma-formas-transformacoes" if not i else "ma-dados-graficos",
                    "ma-tempo-dinheiro",
                ][k]
                c["learning"].update(
                    sourceNamespace=batch["sourceNamespace"], sourceKey=key, skillKeys=[skill]
                )
                c["record"].update(
                    primaryArea=skill, learningArea="computacao" if not k else "matematica"
                )
                levelname = ["basic", "intermediate", "advanced"][j]
                c["record"]["pedagogicalClassifications"][0].update(
                    topic=title,
                    difficulty={"from": levelname, "to": levelname},
                    rationale="Três aplicações na tela, com conferência de cada tentativa.",
                    objective=c["objectives"][0]["observableResult"],
                    prerequisites=["Usar os ícones da área de trabalho."],
                    supports=["Dicas na tela e opção de desfazer."],
                )
                v = c["variants"][0]
                v["supports"] = ["Dica e controle para desfazer."]
                for r, step in enumerate(v["steps"]):
                    step["workspace"]["interaction"] = finish(rounds[r], f"lab-{k}-{j}-{i}-{r}")
                    step["learning"].update(
                        skillKey=skill,
                        problemFamilyKey=f"ct:lab:{k}-{i}",
                        sourceItemId=key + ":" + str(r + 1),
                    )
                    step["title"] = rounds[r]["config"]["title"]
                    if j == 0 and (k, i, r) in {
                        (0, 0, 0),
                        (0, 0, 1),
                        (0, 0, 2),
                        (1, 0, 0),
                        (1, 1, 0),
                        (2, 0, 2),
                    }:
                        MODELS.setdefault(step["title"], step["workspace"]["interaction"])
                batch["activities"].append(entry)
            save(OUT / "bibliotecas" / (batch["key"] + ".json"), batch)
            if destino:
                save(destino / "bibliotecas" / (batch["key"] + ".json"), batch)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument(
        "--destino",
        type=Path,
        help="Pasta nova para as 72 aulas completas e os nove lotes de biblioteca.",
    )
    destino = cli.parse_args().destino
    biome = ROOT / "node_modules/.bin/biome"
    if not biome.is_file():
        biome = next(
            (p for p in (biome.with_suffix(".exe"), biome.with_suffix(".cmd")) if p.is_file()), biome
        )
    if not biome.is_file():
        cli.error(
            "Instale as dependências do repositório com bun install antes de gerar os manifestos."
        )
    if destino:
        destino = destino.resolve()
        if destino.is_relative_to(BASE):
            cli.error("Use uma pasta fora do conteúdo do Construtor.")
        destino.mkdir(parents=True, exist_ok=False)
    courses(destino)
    libraries(destino)
    save(ADMIN, list(MODELS.values()))
    # Formate só os manifestos versionados criados nesta execução, como no CI.
    subprocess.run([str(biome), "format", "--write", *GENERATED], cwd=ROOT, check=True)
