"""Compõe os roteiros de gravação a partir dos manifestos e das cenas de cada faixa."""

import argparse
import json
import re
from pathlib import Path

def ler(p):
    return json.loads(p.read_text(encoding="utf-8-sig"))


def falas(curso):
    if curso.name == "educacao-financeira":
        return [
            p["audioScript"]
            for a in ler(curso / "roteiros/curso.json")["lessons"]
            for p in a["parts"]
        ]
    arquivos = (
        sorted((curso / "aulas").glob("*.elevenlabs.txt"))
        if curso.name == "matematica-olimpica"
        else [curso / f"vozes/aulas-{curso.parent.name}.elevenlabs.txt"]
    )
    return [
        t.strip()
        for p in arquivos
        for t in p.read_text(encoding="utf-8-sig").split("[long pause]")
        if t.strip()
    ]


def limpo(s):
    return " ".join(re.sub(r"\[.*?\]", " ", s).split())


def inserir(parte, pos, exemplo, alvo, gesto):
    cena, voz = parte["cena"], parte["voz"]
    antes, depois = voz[:pos].strip(), voz[pos:].strip()
    trecho = "[engaging, energetic, conversational voice] " + exemplo
    ancora = exemplo.split(".")[0]
    if alvo not in cena["objetos"]:
        cena["objetos"].append(alvo)
    for trilha, acao in [
        ("planos", {"plano": "detalhe"}),
        ("eventos", {"mecanismo": "aparecer", "detalhe": gesto}),
    ]:
        lista = cena[trilha]
        ponto = next(
            (
                i
                for i, e in enumerate(lista)
                if limpo(e["ancora"]) in limpo(depois)
                and limpo(e["ancora"]) not in limpo(antes)
            ),
            len(lista),
        )
        lista.insert(ponto, dict(alvo=alvo, ancora=ancora, **acao))
    parte["voz"] = f"{antes}\n\n{trecho}\n\n{depois}"
    cena["duracaoEstimadaS"] += round(len(exemplo.split()) / 2.4)


def demonstrar(faixa, nome, aula, parte, bloco, video, indice=0, trecho=1):
    adicionais = bloco["content"]["activity"]["momentos"][2:]
    voz = parte["voz"]
    if faixa == "Visionário" and nome == "computacao" and aula == 1:
        inserir(
            parte,
            voz.index("[upbeat, encouraging voice] Agora é a sua vez"),
            "Tem um desafio opcional no Estúdio. A função já está montada. Teste um valor abaixo do limite, outro igual e outro acima. Se algum resultado surpreender, revise a comparação e execute de novo.",
            "estudio-alerta",
            "Mostrar o projeto O alerta da horta no Estúdio. Localizar a comparação, as três leituras e a saída antes da edição. Não antecipar a correção.",
        )
    if faixa == "Realizador" and nome == "computacao" and aula == 3:
        inserir(
            parte,
            voz.index("[upbeat, encouraging voice] Agora é a sua vez"),
            "No Estúdio, você tem uma experiência opcional. Monte a regra do saldo uma vez e teste os dois turnos. Observe em que momento a última vaga se esgota.",
            "estudio-saldo",
            "Mostrar o projeto da aula, localizar a função saldo e acompanhar os dois testes sem preencher a resposta.",
        )
    if not adicionais:
        return
    extra = adicionais[indice]
    c = extra["interaction"]["config"]
    marca = "Reserve os dados do desafio para a tentativa individual.\n"
    exemplo = video["plannedVideo"].split(marca)[trecho].splitlines()[0].strip()
    if faixa == "Realizador":
        if c.get("estudo"):
            convite = "Depois dos dois casos, registre sua primeira tentativa e compare com a revisão."
        elif c.get("lab"):
            convite = "No fim da atividade, compare as suas duas versões e explique a diferença."
        elif c.get("flow"):
            convite = "Depois dos dois casos, monte a sua regra e teste as entradas no fluxograma."
        elif c.get("workshop"):
            convite = "Na última etapa da prática, use o simulador para conferir sua previsão."
        elif c["apps"][0] == "Arquivos":
            convite = "Depois dos dois casos, você vai guardar uma cópia no computador da aula."
        else:
            convite = "Ao final da prática, escolha as fontes no navegador da aula."
        if c.get("estudo") in ("escalaTurno", "agendaTurno", "muralOficina"):
            convite = "Na simulação, envie a primeira versão e confira a resposta antes de revisar."
        if indice == len(adicionais) - 1:
            exemplo += " " + convite
    # A demonstração termina antes de apresentar o plano da atividade.
    if nome == "educacao-financeira":
        pos = voz.rindex("\n\n")
    elif faixa == "Realizador" and nome == "matematica-olimpica" and parte["cena"]["clipe"].endswith("-ideia"):
        pos = voz.rindex("[upbeat, encouraging voice] Identifique")
    else:
        pos = voz.rindex("[upbeat, encouraging voice] Agora é a sua vez")
    gesto = f"Abrir {c['apps'][0]} no computador do {faixa}. "
    if c.get("estudo") in ("muralOficina", "agendaTurno", "escalaTurno"):
        gesto += "Enquadrar pedido e dados. Montar mensagem editável e mostrar a prévia. Usar Enviar proposta simulada, esperar a resposta e apontar a nova condição. Não preencher a revisão do aluno. "
    elif c.get("estudo") == "giroNivel":
        gesto += "Registrar início e animar. Mostrar a cabine e o cursor juntos por uma volta. Mover a linha, apontar os dois cruzamentos e medir o intervalo destacado. "
    elif c.get("estudo"):
        gesto += f"Mostrar {c['title']}. Registrar início, manipular os controles, observar a prévia e comparar as duas versões no portfólio. "
    elif c.get("flow"):
        gesto += "Mostrar Adicionar bloco, a entrada e o caminho com Um passo. Rodar e conferir a saída. "
    elif c.get("lab"):
        gesto += "Usar Registrar versão. Variar o controle do exemplo. Mostrar a segunda medida e a comparação em Minhas versões. "
    elif c["apps"][0] == "Arquivos":
        if faixa == "Realizador":
            gesto += "Copiar a escala para Este PC. Mostrar a origem preservada. Em Ajustes, desligar a rede e reabrir a cópia local. "
        else:
            gesto += "Conferir a versão, copiar, colar em Este PC e abrir a cópia. Mostrar a via da Nuvem intacta. "
    elif c.get("workshop"):
        gesto += "Indicar os controles e usar Testar. Conferir os resultados em Comparar testes. "
    else:
        gesto += "Mostrar a busca local. Destacar autoria, origem e data de dois resultados antes de citar. "
    gesto += "Manter a escala legível e a saída em quadro. Voltar ao caso da atividade sem revelar a solução."
    inserir(parte, pos, exemplo, "computador-" + c["id"], gesto)


def ajustar_esperas(parte):
    """Sincroniza o fim da pergunta com a espera já prevista no storyboard."""
    voz = parte["voz"]
    pausas = [e for e in parte["cena"]["eventos"] if e.get("pausaS")]
    marca = "[short pause]"
    if marca not in voz:
        for e in pausas:
            a = e["ancora"]
            instrucao = " Pense antes de responder."
            if a + instrucao in voz:
                a += instrucao
            if voz.count(a) != 1:
                raise ValueError(f"Espera sem referência única em {a}")
            voz = voz.replace(a, a + " " + marca, 1)
    for e, trecho in zip(pausas, voz.split(marca)[:-1], strict=True):
        trecho = limpo(trecho)
        inicio = trecho.index(limpo(e["ancora"]))
        e["ancora"] = trecho[inicio:]
    parte["voz"] = voz


def permitir_registro(valor, faixa):
    """A fala e as âncoras devem oferecer a mesma alternativa de expressão."""
    if isinstance(valor, dict):
        return {k: permitir_registro(v, faixa) for k, v in valor.items()}
    if isinstance(valor, list):
        return [permitir_registro(v, faixa) for v in valor]
    if isinstance(valor, str):
        if faixa == "Realizador":
            return (valor.replace("Diga em voz alta.", "Pense na resposta.")
                    .replace("Responda em voz alta.", "Pense na resposta.")
                    .replace("Refaça a conta em voz alta", "Refaça a conta"))
        return (valor.replace("Diga em voz alta.", "Pode responder falando ou escrever no caderno da atividade.")
                .replace("Diga em voz alta", "Diga ou escreva")
                .replace("diga em voz alta", "diga ou escreva")
                .replace("Enuncie em voz alta", "Formule com suas palavras")
                .replace("Explique em voz alta", "Explique com suas palavras")
                .replace("Leia em voz alta", "Leia no seu ritmo")
                .replace("em voz alta", "falando ou por escrito"))
    return valor


def conferir(parte):
    s = limpo(parte["voz"])
    cena = parte["cena"]
    if re.search("Próxima parte|Concluir aula", s, re.IGNORECASE):
        raise ValueError(cena["clipe"] + " com comando de navegação")
    for chave in ("planos", "eventos"):
        anterior = -1
        for item in cena[chave]:
            a = limpo(item["ancora"])
            if s.count(a) != 1 or s.find(a) < anterior:
                raise ValueError(
                    f"{cena['clipe']} · {chave} · {a} · {s.count(a)} vezes"
                )
            anterior = s.index(a)


def leitura(aula, pratica):
    """Mostra as falas na ordem de uso, inclusive nas aulas com revisão após o jogo."""
    elenco = {"zappy": "Zappy", "andre": "André", "debora": "Débora"}
    linhas = [f"## {aula['aula']} · {aula['titulo']}", "",
              f"[Direção e voz](../producao/{aula['manifesto'].split('/')[1]}/aula-{aula['aula']:02}.json) · [Manifesto](../{aula['manifesto']})", ""]
    for i, parte in enumerate(aula["partes"], 1):
        cena = parte["cena"]
        linhas += [f"### {i} · {cena['titulo']}", ""]
        s = parte["voz"]
        esperas = []
        for e in cena["eventos"]:
            if e.get("pausaS"):
                esperas.append(e["pausaS"])
            if e.get("pose") == "falando" and e["alvo"] in elenco:
                fala = e["ancora"]
                if s.count(fala) != 1:
                    raise ValueError(f"Confira a voz em {cena['clipe']}")
                s = s.replace(fala, f"\n**{elenco[e['alvo']]}** · {fala}\n")
        for segundos in esperas:
            s = s.replace("[short pause]", f"\n_Pausa de {segundos} s._\n", 1)
        for trecho in s.splitlines():
            texto = limpo(trecho)
            if texto:
                linhas += [texto if texto.startswith(("**", "_")) else "**Helena** · " + texto, ""]
        if i == aula["praticarDepoisDaParte"]:
            momentos = pratica["momentos"]
            linhas += ["### Faça você", ""]
            for j, m in enumerate(momentos, 1):
                linhas.append(f"{j}. **{m['title']}** · {m['interaction']['prompt']}")
            linhas += ["", "**Caderno opcional** · " + momentos[0]["desafio"], ""]
    return linhas


def salvar_leitura(base, nome, linhas, check):
    caminho = base / "leitura" / f"{nome}.md"
    texto = "\n".join(linhas)
    if check:
        if caminho.read_text(encoding="utf8") != texto:
            raise ValueError(f"Atualize {caminho}")
    else:
        caminho.parent.mkdir(exist_ok=True)
        caminho.write_text(texto, encoding="utf8", newline="\n")


def gerar(base, cursos, faixa, check, contextualizar):
    for nome, total in cursos.items():
        curso = base.parent / nome
        disciplinas = {"computacao":"Computação", "educacao-financeira":"Educação financeira", "matematica-olimpica":"Matemática olímpica"}
        linhas = [f"# {disciplinas[nome]} · {faixa}", "", "As pausas abaixo são de raciocínio. Separe as partes por três segundos na edição. O texto da prática orienta a atividade e não entra na locução.", ""]
        cenas = ler(curso / "producao-flat2d/cenas.json")["clipes"]
        partes = [
            {"voz": voz, "cena": cena}
            for cena, voz in zip(cenas, falas(curso), strict=True)
        ]
        pasta = base / "producao" / nome
        if not check:
            pasta.mkdir(parents=True, exist_ok=True)
        arquivos = sorted(
            (base / "cursos" / nome).glob("*.manifesto.json"),
            key=lambda f: int(re.search(r"\d+", f.name)[0]),
        )
        if len(arquivos) != total:
            raise ValueError(nome)
        for n, caminho in enumerate(arquivos, 1):
            doc = ler(caminho)
            blocos = {b["key"]: b for b in doc["blocks"]}
            ordem = [blocos[k] for sec in doc["sections"] for k in sec["blockKeys"]]
            videos = [b for b in ordem if "plannedVideo" in b]
            atividade = blocos["faca-voce"]
            aula = [p for p in partes if p["cena"]["aula"] == n]
            if (
                len([b for b in ordem[: ordem.index(atividade)] if "plannedVideo" in b])
                != 2
            ):
                raise ValueError(caminho)
            extras = atividade["content"]["activity"]["momentos"][2:]
            marca = "Reserve os dados do desafio para a tentativa individual."
            posicoes = [
                (i, j + 1)
                for i, video in enumerate(videos)
                for j in range(video["plannedVideo"].count(marca))
            ]
            if len(posicoes) != len(extras) or any(i >= 2 for i, _ in posicoes):
                raise ValueError(f"Demonstração fora da sequência em {caminho}")
            if not extras:
                demonstrar(faixa, nome, n, aula[1], atividade, videos[1])
            for indice, (i, trecho) in enumerate(posicoes):
                demonstrar(faixa, nome, n, aula[i], atividade, videos[i], indice, trecho)
            for parte, video in zip(aula, videos, strict=True):
                parte["bloco"] = video["key"]
                parte["cena"].setdefault(
                    "titulo",
                    video["plannedVideo"].splitlines()[0].removeprefix("Título: "),
                )
                if contextualizar:
                    contextualizar(nome, parte)
                ajustar_esperas(parte)
                parte.update(permitir_registro(parte, faixa))
                conferir(parte)
            pacote = {
                "aula": n,
                "titulo": doc["title"],
                "manifesto": caminho.relative_to(base).as_posix(),
                "pausaEntrePartesS": 3,
                "praticarDepoisDaParte": 2,
                "partes": aula,
            }
            if faixa == "Realizador":
                linhas += leitura(pacote, atividade["content"]["activity"])
            destino = pasta / f"aula-{n:02}.json"
            if check:
                if ler(destino) != pacote:
                    raise ValueError(f"Atualize {destino}")
            else:
                destino.write_text(
                    json.dumps(pacote, ensure_ascii=False, indent=2) + "\n",
                    encoding="utf8",
                    newline="\n",
                )
        if faixa == "Realizador":
            salvar_leitura(base, nome, linhas, check)
        print(nome, total, "aulas", len(partes), "clipes")



def compor(arquivo, faixa, matematica, contextualizar=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    cursos = {"computacao": 15, "educacao-financeira": 14, "matematica-olimpica": matematica}
    gerar(Path(arquivo).resolve().parent, cursos, faixa, parser.parse_args().check, contextualizar)
