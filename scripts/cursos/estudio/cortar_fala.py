"""Tira um trecho de uma tomada já aprovada, sem regravar o resto.

    python scripts/cursos/estudio/cortar_fala.py CLIPE --velha TOMADA --tira 31.95:33.69

`--tira`: o começo e o fim do que sai, em segundos. Os dois cortes ficam no silêncio entre as palavras (`silencedetect` do
ffmpeg) e deixam uma pausa natural entre as frases. O texto novo vem do catálogo (`revisar.py`), e a tomada nasce com o nome
que o catálogo espera. A tomada velha não muda. Depois, `alinha.py`.
"""
from pathlib import Path
import argparse, hashlib, json, os, re, subprocess

work = Path(__file__).resolve().parents[3] / '.cache/estudio-aulas'
digest = lambda b: hashlib.sha256(b).hexdigest()
palavras = lambda t: re.findall(r'[^\W_]+', re.sub(r'\[[^\]]+\]', ' ', t).lower())


def main():
    a = argparse.ArgumentParser()
    a.add_argument('clipe'), a.add_argument('--velha', required=True), a.add_argument('--tira', required=True)
    o = a.parse_args()
    ate, de = map(float, o.tira.split(':'))
    if not 0 < ate < de:
        raise SystemExit('--tira precisa de começo:fim')
    catalogo = 'catalogo-faisca.json' if os.environ.get('EDISVG_SOMENTE_FAISCA') == '1' else 'catalogo.json'
    if os.environ.get('EDISVG_SOMENTE_EXPLORADOR') == '1':
        catalogo = 'catalogo-explorador.json'
    fala = next(c for c in json.loads((work / catalogo).read_text('utf8')) if c['id'] == o.clipe)
    curso, clipe = o.clipe.split('/')
    direcao = json.loads((work.parents[1] / f'art/aulas/direcao/{curso}.json').read_text('utf8'))
    locutor = next(c['locutor'] for c in direcao['clipes'] if c['clipe'] == clipe)
    base, velha = work / ('voz-' + digest(f"{locutor}\n{fala['texto']}".encode())[:24]), work / o.velha
    if base.with_suffix('.mp3').exists():
        raise SystemExit(f'{base.name} já existe')
    # O texto novo é o velho sem um trecho seguido.
    antes, agora = palavras(Path(f'{velha}.txt').read_text('utf8')), palavras(fala['texto'])
    n = len(antes) - len(agora)
    fora = next((antes[i:i + n] for i in range(len(agora) + 1) if antes[:i] + antes[i + n:] == agora), None) if n > 0 else None
    if not fora:
        raise SystemExit('O texto do catálogo não é o da tomada velha sem um trecho seguido.')
    origem = json.loads(Path(f'{velha}.origem.json').read_text('utf8'))
    filtro = (f'[0:a]atrim=end={ate},afade=t=out:st={ate - .02}:d=0.02,asetpts=PTS-STARTPTS[a];'
              f'[0:a]atrim=start={de},asetpts=PTS-STARTPTS,afade=t=in:d=0.02[b];[a][b]concat=n=2:v=0:a=1[f]')
    subprocess.run(['ffmpeg', '-v', 'error', '-n', '-i', f'{velha}.mp3', '-filter_complex', filtro,
                    '-map', '[f]', '-ac', '1', '-ar', '48000', '-b:a', '192k', f'{base}.mp3'], check=True)
    Path(f'{base}.txt').write_text(fala['texto'], 'utf8', newline='\n')
    Path(f'{base}.origem.json').write_text(json.dumps(dict(
        **{k: origem[k] for k in ('geracao', 'geracoes', 'voz') if k in origem},
        cortes=[dict(arquivo=o.velha, fim=ate), dict(arquivo=o.velha, inicio=de)],
        sha256Texto=fala['hash'], sha256Audio=digest(Path(f'{base}.mp3').read_bytes())), indent=2) + '\n', 'utf8', newline='\n')
    print(base.name, 'sem:', ' '.join(fora))


if __name__ == '__main__':
    main()
