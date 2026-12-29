"""Transporte de tomadas entre o acervo privado e o Estúdio. Nunca envia dados pela rede."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import shutil

ROOT = Path(__file__).resolve().parents[3]
WORK = ROOT / '.cache/estudio-aulas'
STORE = ROOT.parent / 'sistema-zero-aulas-producao'
TAKE = r'(?:voz-[a-f0-9]{24}|fala-[a-z0-9-]+)'
MEDIA = re.compile(r'[a-z0-9-]+\.(?:mp3|txt|(?:origem\.)?json)')
MODELS = {'acoustic-portuguese_mfa.zip', 'dictionary-portuguese_brazil_mfa.dict',
          'g2p-portuguese_brazil_mfa.zip', 'vivi-voz.mp4', 'realizador.png', 'realizador.edisvg'}


def sha(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def put(files):
    # Detectar conflitos antes da primeira cópia. Repetir nunca sobrescreve uma revisão.
    todo = []
    for src, dst, expected in files:
        if src.is_symlink() or sha(src) != expected:
            raise ValueError(f'Origem divergente: {src}')
        if dst.is_symlink() or (dst.exists() and sha(dst) != expected):
            raise ValueError(f'Preserve a versão local antes de importar: {dst}')
        if not dst.exists():
            todo.append((src, dst, expected))
    for src, dst, expected in todo:
        dst.parent.mkdir(parents=True, exist_ok=True)
        with src.open('rb') as original, dst.open('xb') as copy:
            shutil.copyfileobj(original, copy)
        if sha(dst) != expected:
            raise ValueError(f'Cópia incompleta: {dst}')
    print(f'{len(files)} arquivos conferidos, {len(todo)} copiados.')


def restore():
    files = []
    names = set()
    for index in [STORE / 'insumos.json', *sorted((STORE / 'tomadas').glob('*/arquivos.json'))]:
        base = STORE / 'insumos' if index.parent == STORE else index.parent
        for name, digest in json.loads(index.read_text('utf8')).items():
            if name in names or not (MEDIA.fullmatch(name) or name in MODELS):
                raise ValueError(f'Arquivo duplicado ou desconhecido: {name}')
            names.add(name)
            files.append((base / name, WORK / name, digest))
    put(files)


def share(take):
    if not re.fullmatch(TAKE, take):
        raise ValueError('Indique o código voz-… ou fala-… de uma única tomada.')
    source = json.loads((WORK / (take + '.json')).read_text('utf8'))
    text = (WORK / (take + '.txt')).read_text('utf8').strip()
    if (source['voice'] != sha(WORK / (take + '.mp3')) or
            source['script'] != hashlib.sha256(text.encode()).hexdigest()):
        raise ValueError('A voz ou o texto mudou. Refaça o alinhamento.')
    folder = STORE / 'tomadas' / take
    files = [take + ext for ext in ('.txt', '.mp3', '.json', '.origem.json')]
    initial = json.loads((STORE / 'insumos.json').read_text('utf8'))
    if any(f in initial for f in files):
        raise ValueError('A tomada já pertence ao acervo inicial.')
    index = {f: sha(WORK / f) for f in files}
    put([(WORK / f, folder / f, index[f]) for f in files])
    path = folder / 'arquivos.json'
    if path.exists() and json.loads(path.read_text('utf8')) != index:
        raise ValueError('Outra versão já foi registrada.')
    if not path.exists():
        with path.open('x', encoding='utf8', newline='\n') as stream:
            stream.write(json.dumps(index, indent=2) + '\n')
    print(folder)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--separar', metavar='TOMADA')
    args = parser.parse_args()
    if args.separar:
        share(args.separar)
    else:
        restore()
