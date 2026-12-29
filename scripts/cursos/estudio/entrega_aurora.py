"""Valida e copia a unidade de Computação para edição. Não publica nem altera outras revisões."""

import os
import csv
import json
import shutil
import sys
import unicodedata
from pathlib import Path
from zipfile import ZipFile

from conferir_cortes import conferir, medir_silencios
from conferir_entrega_construtor import BASE, nivel
from conferir_entrega_explorador import conferir_midia, sha

FAIXA = "Arquiteto" if os.getenv("EDISVG_SOMENTE_ARQUITETO") == "1" else "Inventor"
if os.getenv("EDISVG_SOMENTE_VISIONARIO") == "1":
    FAIXA = "Visionário"
if os.getenv("EDISVG_SOMENTE_REALIZADOR") == "1":
    FAIXA = "Realizador"
SLUG = FAIXA.lower().replace("á","a")
CURSO = "computacao-" + SLUG
FONTES = (
    Path(__file__).resolve().parents[3]
    / f"docs/aulas-interativas/{SLUG}/simuladores/producao/computacao"
)
PROJETOS = BASE / "Projetos" / CURSO
ENTREGA = BASE / FAIXA / "Computação"
PACOTES = BASE / "Editaveis" / CURSO


def validar(n):
    pasta = max(
        p.parent
        for p in (PROJETOS / f"aula-{n}").glob("*/unidade.json")
        if not p.parent.name.startswith(".")
    )
    meta = json.loads((pasta / "unidade.json").read_bytes())
    aula = json.loads((FONTES / f"aula-{n:02}.json").read_bytes())
    nomes = [p["cena"]["clipe"] for p in aula["partes"]]
    if (
        meta["curso"] != CURSO
        or meta["aula"] != n
        or [p["id"] for p in meta["partes"]] != [CURSO + "/" + c for c in nomes]
    ):
        raise ValueError("Partes fora de ordem")
    titulo = (
        unicodedata.normalize("NFKD", aula["titulo"])
        .encode("ascii", "ignore")
        .decode()
        .replace("?", "")
        .replace(":", " -")
    )
    video = pasta / "aula.mp4"
    zipfile = pasta / meta["editavel"]["arquivo"]
    base = ENTREGA / f"{FAIXA} - Computacao - Aula {n:02} - {titulo}.mp4"
    pacote = PACOTES / f"{CURSO}-aula-{n:02}.zip"
    with ZipFile(zipfile) as z:
        itens = z.namelist()
        if (
            z.testzip()
            or sum(f.endswith(".ediaula") for f in itens) != 1
            or sorted(Path(f).stem for f in itens if f.endswith(".edisvg")) != nomes
        ):
            raise ValueError("Reveja os vínculos do projeto")
    conferir_midia(video, meta["duracao"])
    conferir(pasta, video, pasta / "legendas.vtt", zipfile)
    volume, pico = nivel(video)
    print(volume, "LUFS", pico, "dBTP")
    if not -20 <= volume <= -16 or pico > -1:
        raise ValueError("Reveja o volume")
    corte = meta["partes"][1]["inicio"] / meta["fps"]
    ini, fim = next((a, b) for a, b in medir_silencios(video) if a <= corte <= b)
    for src, dst in [
        (video, base),
        (pasta / "legendas.vtt", base.with_suffix(".pt-BR.vtt")),
        (zipfile, pacote),
    ]:
        dst.parent.mkdir(parents=True, exist_ok=True)
        tmp = dst.with_suffix(".parcial")
        shutil.copyfile(src, tmp)
        if sha(tmp) != sha(src):
            raise ValueError("Falha na cópia")
        tmp.replace(dst)
    print(base)
    return [
        n,
        aula["titulo"],
        round(corte, 3),
        meta["partes"][1]["inicio"],
        round(fim - ini, 3),
        round(meta["duracao"], 3),
        volume,
        pico,
        base.name,
        pacote.name,
    ]


if __name__ == "__main__":
    for a in sys.argv[1:]:
        linha = validar(int(a))
        (PROJETOS / f"corte-{int(a):02}.json").write_text(
            json.dumps(linha, ensure_ascii=False), encoding="utf8"
        )
    with (PROJETOS / f"Cortes - Computacao do {FAIXA}.csv").open(
        "w", encoding="utf-8-sig", newline=""
    ) as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(
            [
                "Aula",
                "Título",
                "Corte (s)",
                "Quadro parte 2",
                "Silêncio (s)",
                "Duração (s)",
                "LUFS",
                "Pico (dBTP)",
                "Vídeo",
                "Editável",
            ]
        )
        for p in sorted(PROJETOS.glob("corte-*.json")):
            w.writerow(
                [
                    str(x).replace(".", ",") if isinstance(x, float) else x
                    for x in json.loads(p.read_bytes())
                ]
            )
