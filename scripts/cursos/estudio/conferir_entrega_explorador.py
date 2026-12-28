"""Audite o conjunto local do Explorador antes de separar as aulas na edição."""

import argparse
import hashlib
import json
import subprocess
import zipfile
from collections import Counter
from pathlib import Path

from conferir_cortes import conferir

AULAS = {
    "computacao-explorador": 12,
    "matematica-olimpica-explorador": 32,
    "olitef-explorador-fundamentos": 19,
    "criacao-de-jogos-explorador": 15,
}
RECEITAS = Path(__file__).resolve().parents[3] / "art/aulas/receitas"


def sha(arquivo):
    with arquivo.open("rb") as entrada:
        return hashlib.file_digest(entrada, "sha256").hexdigest()


def conferir_midia(video, duracao):
    dados = json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "stream=width,height,codec_name,duration,r_frame_rate",
                "-of",
                "json",
                video,
            ]
        )
    )
    faixas = {f["codec_name"]: f for f in dados["streams"]}
    if len(dados["streams"]) != 2 or set(faixas) != {"h264", "aac"}:
        raise ValueError(f"Faixas inesperadas em {video}")
    imagem = faixas["h264"]
    if (imagem["width"], imagem["height"], imagem["r_frame_rate"]) != (
        1920,
        1080,
        "30/1",
    ):
        raise ValueError(f"Formato inesperado em {video}")
    tempos = [float(f["duration"]) for f in faixas.values()] + [duracao]
    if max(tempos) - min(tempos) >= 0.09:
        raise ValueError(f"Duração incompatível em {video} • {tempos}")


def auditar(base):
    projetos = {}
    pacotes = {}
    esperadas = set()
    for curso in AULAS:
        esperadas.update(f"{curso}/{f.stem}" for f in (RECEITAS / curso).glob("*.json"))
        for arquivo in (base / "Editaveis" / curso).glob("*.zip"):
            chave = sha(arquivo)
            if chave in pacotes:
                raise ValueError(f"Pacote repetido • {arquivo}")
            pacotes[chave] = arquivo
        # A área de trabalho guarda montagens antigas. Só a cópia de entrega conta.
        for arquivo in (base / "Projetos" / curso).glob("aula-*/*/unidade.json"):
            meta = json.loads(arquivo.read_bytes())
            if meta["editavel"]["sha256"] in pacotes:
                projetos[meta["video"]] = (arquivo.parent, meta)
    pasta = base / "Explorador"
    videos = sorted(pasta.rglob("*.mp4"))
    legendas = set(pasta.rglob("*.vtt"))
    aulas = Counter()
    partes = Counter()
    for video in videos:
        origem = projetos.get(sha(video))
        if not origem:
            raise ValueError(f"MP4 sem montagem e ZIP correspondentes • {video}")
        diretorio, meta = origem
        pacote = pacotes.pop(meta["editavel"]["sha256"], None)
        legenda = video.with_suffix(".pt-BR.vtt")
        if not pacote or legenda not in legendas:
            raise ValueError(f"Confira a legenda ou o uso repetido do ZIP • {video}")
        legendas.remove(legenda)
        with zipfile.ZipFile(pacote) as z:
            arquivos = z.namelist()
            if (
                z.testzip()
                or not any(a.endswith(".ediaula") for a in arquivos)
                or not any(a.endswith(".edisvg") for a in arquivos)
            ):
                raise ValueError(f"Pacote incompleto ou corrompido • {pacote}")
        conferir_midia(video, meta["duracao"])
        conferir(diretorio, video, legenda, pacote)
        partes.update(p["id"] for p in meta["partes"])
        aulas[meta["curso"]] += 1
    if pacotes or legendas:
        raise ValueError(f"Arquivos sem vídeo • {list(pacotes.values())} {legendas}")
    if aulas != AULAS or partes != Counter(esperadas):
        raise ValueError(
            f"Aulas {aulas} • faltam {esperadas - set(partes)} • a mais {partes - Counter(esperadas)}"
        )
    print(f"Total {len(videos)} aulas, {len(partes)} partes • {aulas}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "base",
        type=Path,
        nargs="?",
        default=Path.home() / "Videos" / "Sistema Zero - Estudio SVG",
    )
    auditar(parser.parse_args().base)
