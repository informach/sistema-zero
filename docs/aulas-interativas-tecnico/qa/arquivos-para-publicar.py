"""Lista os arquivos de biblioteca que se importam no Admin, só na versão mais nova.

O repositório guarda também as versões antigas (`-parte-01`, `canguru-b.json`, `.v2.json`…) como
histórico. Importar a antiga devolveria o texto velho. Aqui, um arquivo só entra se traz alguma
atividade na maior versão que existe dela. Fora também o acervo da Missão Saber e as primeiras partes
da Faísca e do Explorador, que já saíram da biblioteca (na staging estão sem publicação).

Uso, na raiz do repositório:
  python docs/aulas-interativas-tecnico/qa/arquivos-para-publicar.py [sha já publicado]
Com o sha, ficam só os arquivos que mudaram desde ele. Escreve um JSON na saída.
"""
import collections
import json
import re
import subprocess
import sys

PASTAS = ('docs/aulas-interativas', 'docs/aulas-interativas-tecnico')
PARTE_VIGENTE = {
    ('faisca', 'basico'): '-02.',
    ('faisca', 'intermediario'): '-02.',
    ('faisca', 'avancado'): '-02.',
    ('explorador', 'basico'): '-04.',
    ('explorador', 'intermediario'): '-04.',
    ('explorador', 'avancado'): '-03.',
}


def git(*args):
    return subprocess.run(
        ['git', *args], capture_output=True, text=True, encoding='utf8', check=True
    ).stdout.split('\n')


def fora(caminho):
    if 'missao-saber' in caminho or 'educacao-financeira-faisca-basico-parte-01' in caminho:
        return True
    m = re.search(r'/(faisca|explorador)/bibliotecas/matematica-olimpica/importacao/', caminho)
    if not m:
        return False
    nivel = re.search(r'-(basico|intermediario|avancado)', caminho.rsplit('/', 1)[1])
    return not nivel or PARTE_VIGENTE[(m[1], nivel[1])] not in caminho


def listar(desde=None):
    mudou = set(git('diff', '--name-only', desde, 'HEAD', '--', *PASTAS)) if desde else None
    por = collections.defaultdict(list)
    for caminho in git('ls-files', *PASTAS):
        if not caminho.endswith('.json') or fora(caminho):
            continue
        try:
            with open(caminho, encoding='utf8') as arquivo:
                dado = json.load(arquivo)
        except (OSError, ValueError):
            continue
        if (
            isinstance(dado, dict)
            and isinstance(dado.get('library'), dict)
            and isinstance(dado.get('activities'), list)
        ):
            por[dado['library']['slug']].append((caminho, dado))
    saida = []
    for slug, arquivos in sorted(por.items()):
        maior = collections.defaultdict(int)
        for _, dado in arquivos:
            for a in dado['activities']:
                maior[a['key']] = max(maior[a['key']], a['contentVersion'])
        escolhidos, vistas = [], collections.Counter()
        for caminho, dado in arquivos:
            novas = [a['key'] for a in dado['activities'] if a['contentVersion'] == maior[a['key']]]
            if not novas:
                continue
            if len(novas) != len(dado['activities']):
                raise SystemExit(f'{caminho} mistura versões antigas e novas')
            vistas.update(novas)
            escolhidos.append((caminho, len(novas)))
        repetidas = [k for k, n in vistas.items() if n > 1]
        if repetidas:
            raise SystemExit(f'{slug}: a mesma atividade em dois arquivos: {repetidas[:3]}')
        for caminho, atividades in escolhidos:
            if mudou is None or caminho in mudou:
                saida.append({'biblioteca': slug, 'arquivo': caminho, 'atividades': atividades})
    return saida


if __name__ == '__main__':
    print(json.dumps(listar(sys.argv[1] if len(sys.argv) > 1 else None), ensure_ascii=False))
