"""Gera a mesa de revisão local a partir de entregas validadas, sem rede."""

import json
from pathlib import Path
from zipfile import ZipFile

from entrega_aurora import FAIXA, ENTREGA, FONTES, PACOTES, PROJETOS


def validar_vinculos(pacote, nomes, quadro_corte, duracao):
    with ZipFile(pacote) as z:
        projeto = json.loads(z.read("aula.ediaula"))
        fps = projeto["settings"]["fps"]
        inicio = 0
        for i, nome in enumerate(nomes):
            clips = {
                c["trackId"]: c
                for c in projeto["clips"]
                if round(c["start"] * fps) == inicio
            }
            visual = clips["visual"]
            som = clips["som"]
            if som["duration"] != visual["duration"] or som["start"] != visual["start"]:
                raise ValueError(f"{nome} com voz e vídeo desalinhados")
            assets = {m["id"]: m for m in projeto["assets"]}
            for clip in [visual, som]:
                midia = assets[clip["assetId"]]
                if z.getinfo(midia["path"]).file_size != midia["size"]:
                    raise ValueError(f"{nome} com arquivo incompleto")
            link = assets[visual["assetId"]]["link"]
            if link["app"] != "edisvg" or link["project"] != f"media/{nome}.edisvg":
                raise ValueError(f"{nome} sem projeto editável correspondente")
            svg = json.loads(z.read(link["project"]))
            if link["artboardId"] not in {a["id"] for a in svg["artboards"]}:
                raise ValueError(f"{nome} sem prancheta")
            animacao = next(
                a for a in svg["motion"]["animations"] if a["id"] == link["animationId"]
            )
            if (
                not animacao["tracks"]
                or animacao["fps"] != fps
                or animacao["frames"] != round(visual["duration"] * fps)
            ):
                raise ValueError(f"{nome} com animação ausente ou cortada")
            inicio += animacao["frames"]
            if inicio != (quadro_corte if i == 0 else round(duracao * fps)):
                raise ValueError(f"{nome} com duração incorreta")


def detalhes(arquivo):
    n, titulo, corte, frame, silencio, duracao, volume, pico, nome, zip_nome = (
        json.loads(arquivo.read_bytes())
    )
    dados = json.loads((FONTES / f"aula-{n:02}.json").read_bytes())
    manifesto = json.loads((FONTES.parents[1] / dados["manifesto"]).read_bytes())
    etapas = next(
        bloco["content"]["activity"]["momentos"]
        for bloco in manifesto["blocks"]
        if bloco["key"] == "faca-voce"
    )
    video = ENTREGA / nome
    zip_aula = PACOTES / zip_nome
    legenda = video.with_suffix(".pt-BR.vtt")
    if not video.is_file() or not zip_aula.is_file():
        raise FileNotFoundError(f"Confira o MP4 e o editável da aula {n}")
    validar_vinculos(
        zip_aula, [p["cena"]["clipe"] for p in dados["partes"]], frame, duracao
    )
    return {
        "n": n,
        "titulo": titulo,
        "corte": corte,
        "frame": frame,
        "silencio": silencio,
        "duracao": duracao,
        "volume": volume,
        "pico": pico,
        "mp4": "../../" + video.relative_to(PROJETOS.parents[1]).as_posix(),
        "zip": "../../" + zip_aula.relative_to(PROJETOS.parents[1]).as_posix(),
        "vtt": legenda.read_text(encoding="utf-8-sig"),
        "atividades": [[m["title"], m["interaction"]["prompt"]] for m in etapas],
    }


def gerar():
    aulas = [detalhes(p) for p in sorted(PROJETOS.glob("corte-*.json"))]
    if not aulas:
        raise ValueError("Primeiro confira e entregue uma aula com entrega_aurora.py")
    conteudo = json.dumps(aulas, ensure_ascii=False).replace("<", "\\u003c")
    modelo = Path(__file__).with_name("revisao_aurora.html").read_text(encoding="utf-8")
    if FAIXA == "Arquiteto":
        modelo = modelo.replace("Missão Aurora", "Estação Aberta").replace(
            "do Inventor", "do Arquiteto"
        )
    destino = PROJETOS / "index.html"
    destino.write_text(modelo.replace("/*AULAS*/[]", conteudo), encoding="utf-8")
    print(len(aulas), "aulas em", destino)


if __name__ == "__main__":
    gerar()
