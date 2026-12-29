"""Validação de entrega do curso Pulso Verde. Não altera as mídias."""

import json
import re
import subprocess
from pathlib import Path
from zipfile import ZipFile

from conferir_cortes import conferir, medir_silencios
from indice_visionario import BASE, COURSE, PROJECTS, ROOT, VIDEOS


def validate(lesson, clips):
    record = PROJECTS / f"corte-{lesson:02}.json"
    n, _, _, frame, _, duration, loudness, peak, name, archive = json.loads(
        record.read_bytes()
    )
    if n != lesson or not (-20 <= loudness <= -16 and peak <= -1):
        raise ValueError(f"Nível ou número de aula inesperado em {record}")
    video = VIDEOS / name
    sub = video.with_suffix(".pt-BR.vtt")
    package = BASE / "Editaveis" / COURSE / archive
    latest = max(
        p.parent
        for p in (PROJECTS / f"aula-{n}").glob("*/unidade.json")
        if not p.parent.name.startswith(".")
    )
    conferir(latest, video, sub, package)

    with ZipFile(package) as project:
        if (
            project.testzip()
            or sum(v.endswith(".ediaula") for v in project.namelist()) != 1
        ):
            raise ValueError(f"Pacote inválido em {archive}")
        for clip in clips:
            key = clip["clipe"]
            folder = ROOT / ".cache/estudio-aulas/producao" / COURSE / key / "gravado"
            revision = json.loads((folder / "atual.json").read_bytes())["revisao"]
            if (
                project.read("media/" + key + ".edisvg")
                != (folder / revision / (key + ".edisvg")).read_bytes()
            ):
                raise ValueError(f"Atualize o projeto de {key}")

    cut = frame / 30
    silence = medir_silencios(video)
    if not any(a < cut < b and b - a >= 3 for a, b in silence):
        raise ValueError(f"Confira o intervalo para corte de {name}")
    for clip, start, end in zip(clips, (0, cut), (cut, duration), strict=True):
        expected = [e["pausaS"] for e in clip["eventos"] if e.get("pausaS")]
        heard = [(a, b) for a, b in silence if a > start + 0.2 and b < end - 0.2]
        if len(heard) != len(expected) or any(
            abs(b - a - target) > 0.6 for (a, b), target in zip(heard, expected)
        ):
            raise ValueError(
                f"Ouça as pausas de {clip['clipe']}. Medidas {heard}, previstas {expected}"
            )

    return round(duration * 30)


def decode(video: Path, count: int):
    decoded = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-nostats",
            "-xerror",
            "-threads",
            "2",
            "-i",
            str(video),
            "-filter_threads",
            "1",
            "-vf",
            "scale=96:54:flags=neighbor,blackdetect=d=0.06:pix_th=0.07",
            "-progress",
            "pipe:1",
            "-f",
            "null",
            "-",
        ],
        check=True,
        capture_output=True,
    )
    actual = int(re.findall(rb"frame=(\d+)", decoded.stdout)[-1])
    if b"black_start" in decoded.stderr or actual != count:
        raise ValueError(f"Quadros pretos ou faltantes em {video}")


if __name__ == "__main__":
    from argparse import ArgumentParser

    parser = ArgumentParser(description=__doc__)
    parser.add_argument(
        "--decodificar", action="store_true", help="Percorrer também todos os quadros."
    )
    parser.add_argument("aulas", type=int, nargs="*")
    args = parser.parse_args()
    data = json.loads((ROOT / f"art/aulas/direcao/{COURSE}.json").read_bytes())[
        "clipes"
    ]
    total = 0
    for lesson in args.aulas or range(1, 16):
        selected = [clip for clip in data if clip["aula"] == lesson]
        frames = validate(lesson, selected)
        if args.decodificar:
            name = json.loads((PROJECTS / f"corte-{lesson:02}.json").read_bytes())[-2]
            decode(VIDEOS / name, frames)
        total += frames
    print(f"Conferidos {total} quadros de duração a 30 fps.")
