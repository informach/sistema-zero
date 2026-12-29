"""Confira a unidade antes de repassá-la para edição. Não altera os arquivos."""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path


def conferir_hash(arquivo, esperado):
    with arquivo.open("rb") as entrada:
        resultado = hashlib.file_digest(entrada, "sha256").hexdigest()
    if resultado != esperado:
        raise ValueError(f"Arquivo diferente da montagem: {arquivo}")


def segundos(marca):
    h, m, s = marca.split(":")
    return int(h) * 3600 + int(m) * 60 + float(s)


def ler_legenda(vtt, duracao):
    pares = re.findall(r"([\d:.]+) --> ([\d:.]+)", vtt)
    if not pares or len(pares) != vtt.count("-->"):
        raise ValueError("Legenda ausente ou ilegível")
    fim = 0
    intervalos = []
    for inicio, termino in pares:
        a, b = segundos(inicio), segundos(termino)
        if not fim <= a < b <= duracao + 0.05:
            raise ValueError(f"Legenda fora de ordem ou do vídeo em {inicio}")
        intervalos.append((a, b))
        fim = b
    return intervalos


def medir_silencios(video):
    saida = subprocess.run([
        "ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-threads", "1",
        "-i", str(video), "-map", "0:a:0", "-af", "silencedetect=noise=-36dB:d=1",
        "-f", "null", "-",
    ], check=True, stderr=subprocess.PIPE).stderr.decode("utf8", "replace")
    return [(float(a), float(b)) for a, b in re.findall(
        r"silence_start: ([0-9.]+).*?silence_end: ([0-9.]+)", saida, re.S
    )]


def relatar_ritmo(silencios, cortes, duracao):
    """Indique trechos para ouvir. Silêncio no áudio não distingue gesto, explicação e teste."""
    for i, (de, ate) in enumerate(zip([0, *cortes], [*cortes, duracao]), 1):
        # As margens de edição nas duas pontas de cada parte não entram na contagem.
        internas = [(a, b) for a, b in silencios if de + 1.3 < a < b < ate - 1.3]
        tempo = sum(b - a for a, b in internas)
        unidade = "intervalo interno" if len(internas) == 1 else "intervalos internos"
        print(f"  Parte {i} · {len(internas)} {unidade} de pelo menos 1 s · {tempo:.1f} s em silêncio")
        grupo = []
        for a, b in internas + [(float("inf"), float("inf"))]:
            # Uma contagem também pode gerar essa sequência. É uma pista, sem reprovação automática.
            if grupo and a - grupo[-1][1] > 6:
                if len(grupo) >= 4:
                    print(f"    Ouça de {max(de, grupo[0][0] - 3):.1f} a {min(ate, grupo[-1][1] + 3):.1f} s "
                          f"· {len(grupo)} pausas próximas. Confira se a conversa está fluindo.")
                grupo = []
            grupo.append((a, b))


def conferir(pasta, video=None, legenda=None, pacote=None):
    meta = json.loads((pasta / "unidade.json").read_bytes())
    video = video or pasta / "aula.mp4"
    legenda = legenda or pasta / "legendas.vtt"
    pacote = pacote or pasta / meta["editavel"]["arquivo"].replace("\\", "/")
    conferir_hash(video, meta["video"])
    conferir_hash(pacote, meta["editavel"]["sha256"])
    if legenda.read_bytes() != (pasta / "legendas.vtt").read_bytes():
        raise ValueError("A legenda da entrega difere da montagem.")
    tempos = ler_legenda(legenda.read_text("utf-8-sig"), meta["duracao"])
    cortes = [p["inicio"] / meta["fps"] for p in meta["partes"][1:]]
    silencios = medir_silencios(video)
    print(f"{meta['curso']} · aula {meta['aula']} · {len(tempos)} legendas")
    relatar_ritmo(silencios, cortes, meta['duracao'])
    for t in cortes:
        inicio, fim = next(((a, b) for a, b in silencios if a <= t <= b), (t, t))
        margem = min(t - inicio, fim - t)
        folga = min(max(a - t, t - b, 0) for a, b in tempos)
        print(f"  {t:.2f} s · silêncio {fim - inicio:.2f} s · menor margem "
              f"{margem:.2f} s · legenda a {folga:.2f} s")
        # A respiração do locutor pode ocupar alguns quadros na borda.
        if fim - inicio < 2.9 or margem < 1.3 or folga < 1.3:
            raise ValueError(f"Ouça e reveja o corte em {t:.2f} s.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pasta", type=Path, help="Pasta com unidade.json")
    for nome in ("video", "legenda", "pacote"):
        parser.add_argument("--" + nome, type=Path, help="Cópia de entrega")
    conferir(**vars(parser.parse_args()))
