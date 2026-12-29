"""Grava as receitas e as medidas no mesmo formato verificado pelo CI."""
import json
import shutil
import subprocess
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def salvar_json(alvo: Path, dados) -> None:
    conteudo = json.dumps(dados, ensure_ascii=False, indent=2) + '\n'
    # Use a versão do repositório. O Estúdio também roda em estações com apenas Python.
    biome = RAIZ / 'node_modules/@biomejs/biome/bin/biome'
    node = shutil.which('node')
    if node and biome.is_file():
        conteudo = subprocess.run(
            [node, str(biome), 'format', f'--stdin-file-path={alvo.relative_to(RAIZ).as_posix()}'],
            cwd=RAIZ, input=conteudo, stdout=subprocess.PIPE, check=True, encoding='utf8',
        ).stdout
    else:
        print(f'Antes de integrar, rode bunx biome format --write {alvo.relative_to(RAIZ).as_posix()}')
    alvo.write_text(conteudo, encoding='utf8', newline='\n')
