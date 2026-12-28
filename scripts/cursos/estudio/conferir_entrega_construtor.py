"""Confere a entrega de Computação do Construtor. Use números de aula para uma revisão parcial."""

import argparse
import json
import re
import subprocess
import zipfile
from pathlib import Path

from conferir_cortes import conferir
from conferir_entrega_explorador import conferir_midia, sha

CURSO = "computacao-construtor"
AULAS = range(1, 15)
BASE = Path.home() / "Videos" / "Sistema Zero - Estudio SVG"


def nivel(video):
    processo = subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-hide_banner",
            "-nostats",
            "-threads",
            "1",
            "-i",
            str(video),
            "-map",
            "0:a:0",
            "-af",
            "ebur128=framelog=verbose:peak=true",
            "-f",
            "null",
            "-",
        ],
        stderr=subprocess.PIPE,
        check=True,
    )
    resumo = processo.stderr.decode("utf-8", errors="replace").split("Summary:")[-1]
    volume = re.search(r"\bI:\s*(-?[\d.]+) LUFS", resumo)
    pico = re.search(r"Peak:\s*(-?[\d.]+) dBFS", resumo)
    if not volume or not pico:
        raise ValueError(f"Não foi possível medir a faixa de áudio de {video}")
    return float(volume[1]), float(pico[1])


def auditar(base, aulas):
    pasta = base / "Construtor" / "Computação"
    pacotes = base / "Editaveis" / CURSO
    projetos = base / "Projetos" / CURSO
    vistos = set()
    niveis = []
    for n in aulas:
        videos = list(pasta.glob(f"* Aula {n:02d} - *.mp4"))
        if len(videos) != 1:
            raise ValueError(f"Aula {n} sem vídeo único em {pasta}")
        video = videos[0]
        legenda = video.with_suffix(".pt-BR.vtt")
        pacote = pacotes / f"{CURSO}-aula-{n:02d}.zip"
        resumo = sha(video)
        for unidade in sorted((projetos / f"aula-{n}").glob("*/unidade.json"), reverse=True):
            meta = json.loads(unidade.read_bytes())
            if meta["video"] == resumo and meta["editavel"]["sha256"] == sha(pacote):
                break
        else:
            raise ValueError(f"Aula {n} sem montagem correspondente ao vídeo e ao ZIP.")
        nomes = [f"{CURSO}-a{n:02d}-p0{p}" for p in (1, 2)]
        if (
            meta["curso"] != CURSO
            or meta["aula"] != n
            or [p["id"] for p in meta["partes"]] != [f"{CURSO}/{nome}" for nome in nomes]
        ):
            raise ValueError(f"Aula {n} com partes divergentes.")
        with zipfile.ZipFile(pacote) as z:
            arquivos = z.namelist()
            if (
                z.testzip()
                or sum(f.endswith(".ediaula") for f in arquivos) != 1
                or sorted(Path(f).stem for f in arquivos if f.endswith(".edisvg")) != nomes
            ):
                raise ValueError(f"Pacote incompleto ou corrompido em {pacote}")
        conferir_midia(video, meta["duracao"])
        conferir(unidade.parent, video, legenda, pacote)
        volume, pico = nivel(video)
        print(f"  {volume} LUFS • pico real de {pico} dBTP")
        if not -20 <= volume <= -16 or pico > -1:
            raise ValueError(f"Confira a mixagem de {video}")
        niveis.append(volume)
        vistos.update([video, legenda, pacote])
    if set(aulas) == set(AULAS):
        arquivos = set(pasta.glob("*.mp4")) | set(pasta.glob("*.vtt")) | set(pacotes.glob("*.zip"))
        if arquivos != vistos:
            raise ValueError(f"Confira os arquivos extras na entrega {arquivos - vistos}")
    print(f"{len(aulas)} aulas • {2 * len(aulas)} partes • {min(niveis)} a {max(niveis)} LUFS")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("aulas", type=int, nargs="*", metavar="N")
    parser.add_argument("--base", type=Path, default=BASE)
    args = parser.parse_args()
    if any(n not in AULAS for n in args.aulas):
        parser.error("Aulas de 1 a 14")
    auditar(args.base, sorted(set(args.aulas)) or AULAS)
