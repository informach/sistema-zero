"""Troca o fim de uma tomada já aprovada por uma frase nova, sem regravar o resto.

    python scripts/cursos/estudio/emendar_fala.py CLIPE ARQUIVO.mp3 GERACAO "texto pedido" --velha TOMADA --ate 45.0 --de 3.98 [--ganho -1]

`--ate`: onde a tomada aprovada para. `--de`: onde a frase nova começa. Os dois cortes ficam no silêncio entre as palavras
(`silencedetect` do ffmpeg). O texto vem do catálogo, e a tomada nasce com o nome que o catálogo espera. Depois, `alinha.py`.
"""
from pathlib import Path
import argparse, hashlib, json, os, subprocess

work = Path(__file__).resolve().parents[3] / '.cache/estudio-aulas'
digest = lambda b: hashlib.sha256(b).hexdigest()


def main():
    a = argparse.ArgumentParser()
    a.add_argument('clipe'), a.add_argument('nova'), a.add_argument('geracao'), a.add_argument('texto')
    a.add_argument('--velha', required=True)
    a.add_argument('--ate', type=float, required=True), a.add_argument('--de', type=float, required=True)
    a.add_argument('--ganho', type=float, default=0)
    o = a.parse_args()
    catalogo = 'catalogo-faisca.json' if os.environ.get('EDISVG_SOMENTE_FAISCA') == '1' else 'catalogo.json'
    if os.environ.get('EDISVG_SOMENTE_EXPLORADOR') == '1':
        catalogo = 'catalogo-explorador.json'
    fala = next(c for c in json.loads((work / catalogo).read_text('utf8')) if c['id'] == o.clipe)
    curso, clipe = o.clipe.split('/')
    direcao = json.loads((work.parents[1] / f'art/aulas/direcao/{curso}.json').read_text('utf8'))
    locutor = next(c['locutor'] for c in direcao['clipes'] if c['clipe'] == clipe)
    nome = 'voz-' + digest(f"{locutor}\n{fala['texto']}".encode())[:24]
    base, velha = work / nome, work / o.velha
    if base.with_suffix('.mp3').exists():
        raise SystemExit(f'{nome} já existe')
    antes = json.loads(Path(f'{velha}.origem.json').read_text('utf8'))
    # A frase nova também fica guardada, inteira, como uma fala à parte.
    som = Path(o.nova).read_bytes()
    parte = f'fala-{locutor}-{digest(som)[:20]}'
    guarda = lambda fim, dados: Path(f'{work / parte}{fim}').write_bytes(dados)
    guarda('.mp3', som), guarda('.txt', o.texto.encode())
    guarda('.origem.json', (json.dumps(dict(geracao=o.geracao, voz=antes['voz'], sha256Audio=digest(som), sha256Texto=digest(o.texto.encode())), indent=2) + '\n').encode())
    filtro = (f'[0:a]atrim=end={o.ate},afade=t=out:st={o.ate - .02}:d=0.02,asetpts=PTS-STARTPTS[a];'
              f'[1:a]atrim=start={o.de},volume={o.ganho}dB,asetpts=PTS-STARTPTS,afade=t=in:d=0.02[b];[a][b]concat=n=2:v=0:a=1[f]')
    subprocess.run(['ffmpeg', '-v', 'error', '-n', '-i', f'{velha}.mp3', '-i', str(work / f'{parte}.mp3'), '-filter_complex', filtro,
                    '-map', '[f]', '-ac', '1', '-ar', '48000', '-b:a', '192k', f'{base}.mp3'], check=True)
    Path(f'{base}.txt').write_text(fala['texto'], 'utf8', newline='\n')
    Path(f'{base}.origem.json').write_text(json.dumps(dict(
        geracoes=[antes['geracao'], o.geracao], voz=antes['voz'],
        cortes=[dict(arquivo=o.velha, fim=o.ate), dict(arquivo=parte, inicio=o.de, ganho=o.ganho)],
        sha256Texto=fala['hash'], sha256Audio=digest(Path(f'{base}.mp3').read_bytes())), indent=2) + '\n', 'utf8', newline='\n')
    print(nome)


if __name__ == '__main__':
    main()
