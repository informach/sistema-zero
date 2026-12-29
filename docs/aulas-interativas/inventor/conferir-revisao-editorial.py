"""Confira as aulas do Inventor. Com --mapa, reescreve só a tabela da revisão."""
import argparse
import csv
import json
import os
from pathlib import Path
import re
import subprocess
import sys

BASE = Path(__file__).resolve().parent
ROOT = BASE.parents[2]
TEC = BASE.parents[1] / 'aulas-interativas-tecnico'
MAT = TEC / 'matematica-olimpica' / 'producao'
FIN = TEC / 'educacao-financeira' / '_producao' / 'fontes-editoriais'
CURSOS = {
    'computacao': ('Computação', 15),
    'educacao-financeira': ('Educação financeira', 13),
    'matematica-olimpica': ('Matemática', 32),
}
REVISAO = BASE / 'REVISAO-2026-12-28.md'
INICIO = '<!-- mapa-inventor -->'


def ler(p):
    return json.loads(p.read_text(encoding='utf-8-sig'))


def exigir(condicao, mensagem):
    if not condicao:
        raise ValueError(mensagem)


def executar(script, *args):
    resultado = subprocess.run(
        [sys.executable, '-B', '-X', 'utf8', str(script), *args],
        cwd=script.parent if script.parent == FIN else ROOT,
        env={**os.environ, 'PYTHONUTF8': '1'},
        capture_output=True, encoding='utf-8', errors='replace',
    )
    print(script.relative_to(ROOT), 'OK' if not resultado.returncode else 'FALHOU', flush=True)
    if resultado.returncode:
        sys.exit(resultado.stdout + resultado.stderr)


def conferir_matematica(curso, arquivos):
    aulas = ler(curso / 'curso-editorial.json')['aulas']
    catalogo = ler(MAT / 'catalogo-staging.json')['courses']
    modulos = next(c for c in catalogo if c['profile'] == 'inventor')['modules']
    resumo = (curso / 'modulos.md').read_text(encoding='utf-8')
    for i, modulo in enumerate(modulos, 1):
        trecho = f"## Módulo {i} · {modulo['title']}\n\n**Resumo:** {modulo['summary']}"
        exigir(trecho in resumo, f'Módulo {i} diverge do catálogo')
    caminhos = [ROOT / p for m in modulos for p in m['lessons']]
    exigir(caminhos == arquivos, 'Ordem de Matemática diferente da ordem do catálogo')
    with (MAT.parent / 'matriz-de-cobertura.csv').open(encoding='utf-8-sig', newline='') as entrada:
        linhas = [r for r in csv.DictReader(entrada, delimiter=';') if r['faixa'] == 'inventor']
    exigir(len(aulas) == len(linhas) == len(arquivos), 'Matriz de Matemática incompleta')
    for a, linha, p in zip(aulas, linhas, arquivos):
        titulo = a['titulo']
        exigir(titulo == linha['conteudo'] == ler(p)['title'] and a['experiencia'] == linha['tecnologia']
               and a['id'] == linha['id'] and titulo in resumo, f'Matriz ou título divergente em {p.name}')
        n = a['numero']
        primeiro = (n - 1) // 4 * 4 + 1
        fonte = MAT / 'apostilas' / 'aulas' / f'inventor-{primeiro:02}-{primeiro + 3:02}.ts'
        exigir(f"titulo: '{titulo}'" in fonte.read_text(encoding='utf-8'), f'Apostila desatualizada na aula {n}')


def link(p, texto):
    exigir(p.is_file(), f'Arquivo ausente em {p}')
    return f'[{texto}]({p.relative_to(BASE).as_posix()})'


def mapa():
    tabela = []
    for nome, (titulo, total) in CURSOS.items():
        curso = BASE / nome
        prod = curso / 'producao-flat2d'
        mat = nome == 'matematica-olimpica'
        arquivos = sorted((curso / ('aulas' if mat else 'nativo')).glob('*.manifesto.json'),
                          key=lambda p: int(re.search(r'\d+', p.name)[0]))
        exigir(len(arquivos) == total, f'{titulo} precisa de {total} manifestos')
        if mat:
            conferir_matematica(curso, arquivos)
        clipes = ler(prod / 'cenas.json')['clipes']
        ordem = [n for n in range(1, total + 1) for _ in range(3 if mat and n <= 18 else 2)]
        exigir([c['aula'] for c in clipes] == ordem, f'Ordem de clipes incorreta em {titulo}')
        tabela += [f'## {titulo} · {total} aulas e {len(clipes)} clipes', '',
                   '| Aula e roteiro | Arquivos | Primeiro desafio | Segundo desafio | Prática no computador |',
                   '| --- | --- | --- | --- | --- |']
        for n, p in enumerate(arquivos, 1):
            original = ler(p)
            p = BASE/'simuladores/cursos'/nome/p.name
            doc = ler(p)
            pacote = BASE/'simuladores/producao'/nome/f'aula-{n:02}.json'
            exigir(int(re.search(r'\d+', p.name)[0]) == n, f'Número incorreto em {p.name}')
            blocos = {b['key']: b for b in doc['blocks']}
            ordem = []
            for secao in doc['sections']:
                for k in secao['blockKeys']:
                    if k.startswith('video-') or k == 'faca-voce':
                        exigir(k in blocos and k in secao['completion']['blockIds'], f'{p.name} não exige {k}')
                        ordem.append(k)
            videos = [c['clipe'] for c in clipes if c['aula'] == n] if mat else ['video-1', 'video-2']
            exigir(ordem == [*videos[:2], 'faca-voce', *videos[2:]], f'Ordem incorreta em {p.name}')
            momentos = blocos['faca-voce']['content']['activity']['momentos']
            fonte = next(b for b in original['blocks'] if b['key'] == 'faca-voce')
            exigir(momentos[:2] == fonte['content']['activity']['momentos'], f'Momentos-base divergentes em {p.name}')
            exigir(doc['sections'] == original['sections'], f'Ordem ou conclusão alterada em {p.name}')
            exigir([b['key'] for b in doc['blocks']] == [b['key'] for b in original['blocks']],
                   f'Chaves de progresso divergentes em {p.name}')
            exigir(all(item['interaction']['config']['mechanic']=='simulador' for item in momentos[2:]),
                   f'Prática do computador ausente em {p.name}')
            perguntas = []
            for item in momentos:
                interacao = item['interaction']
                exigir(all(interacao[k] for k in ('config', 'prompt', 'hints', 'solution')), f'Desafio incompleto em {p.name}')
                perguntas.append(' '.join(interacao['prompt'].split()).replace('|', r'\|'))
            exigir(3 <= len(perguntas) == len(set(perguntas)) <= 4, f'Rever desafios de {p.name}')
            numero = str(n) if nome == 'computacao' else f'{n:02}'
            cena = prod / f'aula-{numero}.storyboard.md'
            if mat:
                roteiro = (curso/'aulas'/p.name).with_name(p.name.replace('manifesto.json', 'roteiro.md'))
            elif nome == 'computacao':
                roteiro = curso / 'roteiros' / f'aula-{n}.md'
            else:
                roteiro = curso / 'roteiros' / f'olitef-inventor-fundamentos-a{numero}.roteiro.md'
            aula = link(roteiro, f"{n}. {doc['title']}")
            arquivos_aula = link(pacote, 'Vozes e cenas') + ' · ' + link(p, 'Atividade')
            tabela.append(f'| {aula} | {arquivos_aula} | {perguntas[0]} | {perguntas[1]} | {" · ".join(perguntas[2:])} |')
        tabela.append('')
    return '\n'.join(tabela)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--mapa', action='store_true', help='Atualizar a tabela a partir dos manifestos')
    args = parser.parse_args()
    executar(FIN / 'faisca_derivados.py', '--faixa', 'inventor', '--check')
    executar(FIN / 'faisca_pratica.py', '--inventor', '--check')
    executar(MAT / 'inventor_video/checar.py')
    executar(MAT / 'gerar_conteudo.py', '--faixa', 'inventor', '--check')
    executar(BASE / 'matematica-olimpica/producao-flat2d/storyboards.py', '--check')
    for nome in CURSOS:
        executar(BASE / nome / 'producao-flat2d/conferir.py')
    # Os cadernos têm cortes e revisões manuais. Confira a versão editada sem regenerá-la.
    executar(BASE / 'conferir-producao.py')
    anterior = REVISAO.read_text(encoding='utf-8')
    exigir(anterior.count(INICIO) == 1, 'Falta o marcador da tabela de revisão')
    atualizado = anterior.split(INICIO)[0] + INICIO + '\n\n' + mapa()
    if args.mapa:
        REVISAO.write_text(atualizado, encoding='utf-8', newline='\n')
    exigir(args.mapa or anterior == atualizado, 'Rever a tabela e atualizar com --mapa')
    total = sum(len(b['content']['activity']['momentos'])
                for arq in (BASE/'simuladores/cursos').glob('*/*.manifesto.json')
                for b in ler(arq)['blocks'] if b['key']=='faca-voce')
    print(f'Inventor OK · 60 aulas, 138 clipes e {total} desafios.')
