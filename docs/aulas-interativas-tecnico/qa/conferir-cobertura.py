"""Conferência reproduzível dos vínculos curriculares e dos formatos de avaliação."""

import csv
import json
import re
from collections import Counter
from pathlib import Path

DOCS = Path(__file__).resolve().parents[2]
ROOT = DOCS / "aulas-interativas"
TECNICO = DOCS / "aulas-interativas-tecnico"
MATH = TECNICO / "matematica-olimpica"
FIN = TECNICO / "educacao-financeira"
BANDS = {
    "faisca": ("EI03", "EF01"),
    "explorador": ("EF02", "EF03"),
    "construtor": ("EF04", "EF05"),
    "inventor": ("EF06", "EF07"),
    "arquiteto": ("EF08", "EF09"),
    "visionario": ("EM13",),
    "realizador": ("EM13",),
}
LEVELS = ("basico", "intermediario", "avancado")


def read(file):
    return json.loads(file.read_text(encoding="utf-8"))


def table(name):
    with (MATH / name).open(encoding="utf-8-sig") as file:
        return list(csv.DictReader(file, delimiter=";"))


def require(condition, where):
    if not condition:
        raise ValueError(str(where))


def codes(text):
    return set(
        re.findall(r"(?:EI|E[FM])\d{2}CO\d{2,3}", text.replace("EF05CO011", "EF05CO11"))
    )


def bncc():
    annex = (
        DOCS
        / "familias-e-escolas/especificacao/bncc-computacao-anexo-parecer-cne-ceb-2-2022.txt"
    )
    official = codes(annex.read_text(encoding="utf-8"))
    require(len(official) == 141, annex)
    total, union = 0, set()
    for band, grades in BANDS.items():
        folder = ROOT / band / "computacao"
        expected = {code for code in official if code.startswith(grades)}
        lessons, practice = set(), set()
        for path in (folder / "roteiros").glob("aula-*.md"):
            lesson = read(folder / "nativo" / (path.stem + ".manifesto.json"))
            require(
                any(
                    x.get("content", {}).get("kind") == "interactive"
                    for x in lesson["blocks"]
                ),
                path,
            )
            labels = codes(path.read_text(encoding="utf-8"))
            require(labels and not labels - official, (path, labels - official))
            lessons.update(labels)
        for tier in LEVELS:
            path = ROOT / band / "bibliotecas/computacao" / (tier + ".json")
            for item in read(path)["activities"]:
                labels = codes(json.dumps(item))
                require(
                    labels and not labels - official,
                    (band, item["key"], labels - official),
                )
                practice.update(labels)
        for pool in (lessons, practice):
            require(expected <= pool, (band, expected - pool))
        tested = codes(
            next((folder / "avaliacoes").glob("*.json")).read_text(encoding="utf-8")
        )
        require(tested and tested <= official, band)
        print(
            band, "BNCC anual ou EM", len(expected), "avaliação", len(expected & tested)
        )
        union.update(lessons | practice)
        total += len(expected)
    require(official == union, official - union)
    print(
        "BNCC incluindo referências de ciclo",
        len(union),
        "incidências por faixa",
        total,
    )


def olitef():
    research = FIN / "pesquisa"
    rows = read(research / "cobertura-autoral.json")
    catalog = read(FIN / "_producao/catalogo-nativo.json")
    sources = {r["id"]: r["url"] for r in read(research / "inventario.json")}
    topics = {r["concept"] for r in rows}
    questions = read(research / "mapa-questoes.json")
    require(
        len({(q["sourceId"], q["question"]) for q in questions})
        == len(questions)
        == 165,
        "acervo",
    )
    for q in questions:
        require(
            q["topic"] in topics and q["sourceUrl"] == sources[q["sourceId"]],
            q["sourceId"],
        )
    require(
        len(rows) == len({(r["profile"], r["concept"]) for r in rows}) == 174,
        "cobertura",
    )
    require(len(topics) == 28, "conceitos")
    for band in BANDS:
        folder = ROOT / band / "educacao-financeira"
        videos = "".join(
            f.read_text(encoding="utf-8")
            for f in (folder / "nativo").glob("aula-*.json")
        )
        covered = [r for r in rows if r["profile"] == band]
        for row in covered:
            require(
                row["videoPart"] in videos
                and all(s in sources for s in re.findall("S[0-9]+", row["source"])),
                row["videoPart"],
            )
        libraries = [r for r in catalog["libraries"] if r["profile"] == band]
        require(len(libraries) == 4, band)
        for lib in libraries:
            items = [
                a for f in lib["files"] for a in read(DOCS.parent / f)["activities"]
            ]
            keys = {a["key"] for a in items}
            require(len(items) == len(keys) == lib["activities"], lib["slug"])
            if lib["tier"] in LEVELS:
                if band != "faisca":
                    for row in covered:
                        require(
                            keys.intersection(row["tiers"][lib["tier"]]["activities"]),
                            (lib["slug"], row["concept"]),
                        )
                continue
            initial = band in {"explorador", "construtor"}
            name = "desafio-final" if band == "faisca" else "simulado"
            exam = read(folder / "avaliacao" / (name + ".json"))
            steps = items[0]["content"]["variants"][0]["steps"]
            require(len(steps) == len(exam["questions"]), band)
            if band == "faisca":
                require(len(steps) == 6 and exam["notFormalExam"], name)
                continue
            # OLITEF 2027, itens 6.2 a 6.6. Os dígitos são pontos por questão.
            weights = (
                ["33334455", "33345", "33"]
                if initial
                else ["3333344455", "33344455", "33"]
            )
            expected = [
                (f"MA0{i}", int(p)) for i, group in enumerate(weights, 1) for p in group
            ]
            require(
                len(steps) == len(expected)
                and exam["durationMinutes"] == (90 if initial else 100),
                band,
            )
            for q, step, (macro, points) in zip(exam["questions"], steps, expected):
                require((q["macro"], q["points"]) == (macro, points), q["key"])
                require(
                    q["targetDifficulty"]
                    == {3: "fácil", 4: "médio", 5: "difícil"}[points],
                    q["key"],
                )
                require(
                    len(set(q["options"])) == 5 and q["correctAnswer"] in q["options"],
                    q["key"],
                )
                test = step["workspace"]["interaction"]
                require(
                    test["kind"] == "choice" and test["prompt"] == q["prompt"], q["key"]
                )
                choices = {x["id"]: x["label"] for x in test["config"]["choices"]}
                require(
                    choices[test["solution"]["answerId"]] == q["correctAnswer"],
                    q["key"],
                )
        print(
            band, "conceitos", len(covered), "itens financeiros", len(exam["questions"])
        )


def math():
    matrix = table("matriz-de-cobertura.csv")
    program = table("programa-para-curso.csv")
    require(len(matrix) == 255 and len(program) == 537, "matrizes")
    paths = {(m["faixa"], m["teoria"]) for m in matrix}
    require(len(paths) == len(matrix), "roteiros duplicados")
    for band, path in paths:
        require((ROOT / band / "matematica-olimpica" / path).is_file(), (band, path))
    # Um tema pode agrupar mais de um item do programa. Conferimos o acúmulo
    # de grupos de cada edição da plataforma, inclusive nas faixas de transição.
    order = "PEBCJS"
    groups = set()
    for level, size in zip(order, (13, 26, 36, 45, 52, 59)):
        groups.update(
            (level, r["conteudo"]) for r in program if r["origemCumulativa"] == level
        )
        require(len(groups) == size, (level, len(groups)))
        for band, levels in zip(BANDS, ("", "P", "PE", "EB", "BC", "JS", order)):
            if level not in levels:
                continue
            current = [
                (r["origemCumulativa"], r["conteudo"])
                for r in program
                if (r["faixa"], r["nivelDaProva"]) == (band, level)
            ]
            require(
                len(current) == size and set(current) == groups,
                (band, level, groups - set(current)),
            )
    for row in program:
        band = row["faixa"]
        for path in row["ensino"].split(" | "):
            require((band, path) in paths, (band, path))
        for key in ("pratica", "avaliacao"):
            require(
                (ROOT / band / "matematica-olimpica" / row[key]).is_file(), row[key]
            )
    counts = Counter()
    for band in BANDS:
        folder = ROOT / band / "matematica-olimpica/simulados"
        # O Explorador ganhou as aulas do ano (19 a 32), que não estão na matriz da olimpíada.
        lessons = {
            int(f.name.split("-")[0])
            for f in (folder.parent / "aulas").glob("[0-9][0-9]-*.roteiro.md")
        }
        trials = read(folder / "percursos.json")
        if not trials:
            require(band == "faisca", band)
            continue
        files = read(folder / "composicao.json")
        require(len(files) == len(trials), band)
        for trial in trials:
            name = trial["id"]
            (entry,) = [
                f
                for f in files
                if any(
                    a["key"]
                    in {trial["atividadeNativa"], trial["atividadeNativa"] + "." + band}
                    for a in f["atividades"]
                )
            ]
            (filename,) = entry["arquivos"]
            manifest = read(folder / "importacao" / filename)["activities"][0]
            steps = manifest["content"]["variants"][0]["steps"]
            items = read(folder / filename.replace(".json", ".privado.json"))["items"]
            require(len(items) == trial["questoes"], name)
            if name == "mirim-2-fase-2":
                previous = read(folder / "mirim-2-fase-2.v2.privado.json")["items"]
                require(len(previous) == len(items), name)
                # O enunciado que continua mantém a resposta. A versão 4 (as 45 aulas) trocou uma questão, a das
                # diagonais do hexágono, por uma de temperatura, e pôs o ponto do milhar.
                def sem_ponto(texto):
                    return re.sub(r"(?<=\d)\.(?=\d{3})", "", str(texto))

                before = {sem_ponto(q["prompt"]): sem_ponto(q["answer"]) for q in previous}
                after = {sem_ponto(q["prompt"]): sem_ponto(q["answer"]) for q in items}
                same = before.keys() & after.keys()
                require(len(same) == len(items) - 1, (name, len(same)))
                for prompt in same:
                    require(before[prompt] == after[prompt], (name, prompt))
            for i, item in enumerate(items, 1):
                require(
                    item["numero"] == i and item["aula"] in lessons,
                    (band, name, i),
                )
                require(
                    item["prompt"] and (item.get("answer") or item.get("itens")),
                    (band, name, i),
                )
            if "mirim" in name:
                expected = ("Mirim", 15, 90)
            elif "canguru" in name:
                size = 24 if name.endswith(("-p", "-e")) else 30
                expected = ("Canguru", size, 100)
                require(
                    [q["points"] for q in items]
                    == [p for p in (3, 4, 5) for _ in range(size // 3)],
                    (band, name),
                )
            elif "obmep" in name:
                expected = (
                    ("OBMEP", 20, 150) if name.endswith("-1") else ("OBMEP", 6, 180)
                )
            else:
                require(band == "realizador", name)
                continue
            family, n, minutes = expected
            require((len(items), trial["minutos"]) == (n, minutes), (band, name))
            counts[family] += n
            if family == "OBMEP" and n == 6:
                require(len(steps) == sum(len(q["itens"]) for q in items), name)
                require(
                    any(
                        s["workspace"]["interaction"]["kind"] == "justification"
                        for s in steps
                    ),
                    name,
                )
                continue
            require(len(steps) == n, name)
            for step in steps:
                test = step["workspace"]["interaction"]
                require(test["kind"] == "choice", (band, name, test["kind"]))
                choices = [
                    x["id"] for x in test["config"]["choices"] if x["id"] != "blank"
                ]
                require(
                    len(set(choices)) == 5 and test["solution"]["answerId"] in choices,
                    (name, choices),
                )
    print("Questões por família nos percursos", dict(counts))


if __name__ == "__main__":
    bncc()
    olitef()
    math()
