"""Confere as fontes e a ordem de produção do Construtor sem gerar voz nem publicar."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from collections import Counter

PASTA = Path(__file__).resolve().parent
RAIZ = PASTA.parents[2]
TECNICO = RAIZ / 'docs/aulas-interativas-tecnico'
CURSOS = {'computacao': (14, 28), 'educacao-financeira': (13, 26), 'matematica-olimpica': (45, 138)}


def conferir(*args):
    resultado = subprocess.run(
        args, cwd=RAIZ, capture_output=True, encoding='utf-8', errors='replace',
        env={**os.environ, 'PYTHONUTF8': '1', 'PYTHONDONTWRITEBYTECODE': '1'},
    )
    if resultado.returncode:
        sys.exit(f'Falha em {args[1]}\n{resultado.stdout}{resultado.stderr}')


def ler(arquivo):
    return json.loads(arquivo.read_text(encoding='utf-8'))


def verificar_mapa():
    """Cruza os links usados pela produção com as cenas e o manifesto que chega ao aluno."""
    mapa = (PASTA / 'REVISAO-2026-12-28.md').read_text(encoding='utf-8')
    linhas = [linha for linha in mapa.splitlines() if '[Manifesto](' in linha]
    erros = []
    totais = Counter()
    for curso, (naulas, nclipes) in CURSOS.items():
        pasta = PASTA / curso
        producao = pasta / 'producao-flat2d'
        clipes = ler(producao / 'cenas.json')['clipes']
        por_aula = Counter(c['aula'] for c in clipes)
        if len(clipes) != nclipes or len(por_aula) != naulas:
            erros.append(f'{curso} precisa de {nclipes} clipes em {naulas} aulas.')
        origem = pasta / ('aulas' if curso == 'matematica-olimpica' else 'nativo')
        for n in range(1, naulas + 1):
            padrao = f'{n:02}-*.manifesto.json' if origem.name == 'aulas' else f'aula-{n}.manifesto.json'
            base, = origem.glob(padrao)
            montado = PASTA / 'simuladores/cursos' / curso / base.name
            arquivo = montado if montado.exists() else base
            doc = ler(arquivo)
            nome = arquivo.relative_to(PASTA).as_posix()
            entradas = [l for l in linhas if f'[Manifesto]({nome})' in l]
            if len(entradas) != 1:
                erros.append(f'{nome} precisa de um link único no mapa.')
                continue
            linha = entradas[0]
            for link in re.findall(r'\]\(([^)]+)\)', linha):
                if not (PASTA / link).is_file():
                    erros.append(f'Link sem arquivo em {nome} — {link}')
            blocos = doc['blocks']
            pratica, = [b for b in blocos if b['key'] == 'faca-voce']
            videos = [b for b in blocos if 'plannedVideo' in b]
            antes = [b for b in blocos[:blocos.index(pratica)] if 'plannedVideo' in b]
            if len(videos) != por_aula[n] or not antes or not pratica['content']['required']:
                erros.append(f'{nome} — confira os vídeos e a prática obrigatória.')
                continue
            momentos = pratica['content']['activity']['momentos']
            demonstracoes = []
            for i, momento in enumerate(momentos, 1):
                jogo = momento['interaction']
                if f"**{i}.** {jogo['prompt']}" not in linha:
                    erros.append(f'{nome} — pedido {i} diferente no mapa.')
                if jogo['config']['mechanic'] == 'simulador':
                    demonstracoes.append(jogo['prompt'])
            marca = 'Demonstração dentro da plataforma. '
            for video in videos:
                orientacoes = video['plannedVideo'].split(marca)[1:]
                esperadas = demonstracoes if video is antes[-1] else []
                if len(orientacoes) != len(esperadas) or any(
                    not texto.startswith(pedido) for texto, pedido in zip(orientacoes, esperadas)
                ):
                    erros.append(f"{nome} — reveja as demonstrações em {video['key']}.")
            totais.update(aulas=1, clipes=len(videos), etapas=len(momentos), missoes=len(demonstracoes))
    if erros:
        sys.exit('\n'.join(erros))
    print(dict(totais))


if __name__ == '__main__':
    mat = TECNICO / 'matematica-olimpica/producao'
    fin = TECNICO / 'educacao-financeira/_producao/fontes-editoriais'
    conferir(sys.executable, mat / 'construtor_video/checar.py')
    conferir(sys.executable, mat / 'gerar_conteudo.py', '--faixa', 'construtor', '--check')
    conferir(sys.executable, fin / 'faisca_derivados.py', '--faixa', 'construtor', '--check')
    conferir(sys.executable, PASTA / 'computacao/producao-flat2d/gerador/gerar.py', '--check')
    conferir(sys.executable, PASTA / 'educacao-financeira/producao-flat2d/gerar_storyboards.py', '--check')
    conferir(sys.executable, PASTA / 'matematica-olimpica/producao-flat2d/storyboards.py', '--check')
    for curso in CURSOS:
        conferir(sys.executable, PASTA / curso / 'producao-flat2d/conferir.py')
    conferir('bun', TECNICO / 'computador/gerar.ts', 'construtor', '--conferir')
    conferir('bun', TECNICO / 'computador/validar.ts', 'construtor')
    verificar_mapa()
