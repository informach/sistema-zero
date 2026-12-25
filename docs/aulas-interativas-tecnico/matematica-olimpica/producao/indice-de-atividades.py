"""Refaz `pesquisa/indice-atividades.json` e `pesquisa/resumo-bibliotecas.json` pelos manifestos
vigentes do catálogo da staging.

Rodar depois de `preparar-cadastro.py`. Uso: python .../producao/indice-de-atividades.py [--conferir]
Não escreve em serviços remotos."""
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[4]
COMMON = ROOT / 'docs/aulas-interativas-tecnico/matematica-olimpica'
NOVAS = 'sistemazero.matematica.olimpica'

def ler(caminho):
    return json.loads(caminho.read_text(encoding='utf-8'))

def indice():
    linhas = []
    for biblioteca in ler(COMMON / 'producao/catalogo-staging.json')['libraries']:
        # Só a prática dos três níveis; simulados e desafios têm o próprio registro.
        if biblioteca['kind'] != 'bibliotecas':
            continue
        for arquivo in biblioteca['files']:
            for a in ler(ROOT / arquivo)['activities']:
                nivel = a['content']['record']['pedagogicalClassifications'][0]['difficulty']
                if nivel['from'] != nivel['to']:
                    raise SystemExit(f"Dificuldade sem nível único: {a['key']}")
                linhas.append({
                    'faixa': biblioteca['profile'],
                    'dificuldade': nivel['from'],
                    'namespace': a['sourceNamespace'],
                    'key': a['key'],
                    'titulo': a['content']['title'],
                    'biblioteca': biblioteca['slug'],
                })
    return linhas

def resumo(linhas):
    """Uma linha por biblioteca: o que veio do acervo, o que é novo e quantas são oficinas de peças."""
    grupos = {}
    for x in linhas:
        g = grupos.setdefault((x['faixa'], x['dificuldade']), {
            'faixa': x['faixa'], 'dificuldade': x['dificuldade'], 'existentes': 0, 'novas': 0, 'total': 0, 'oficinas': 0,
        })
        g['novas' if x['namespace'] == NOVAS else 'existentes'] += 1
        g['total'] += 1
        g['oficinas'] += 'oficina-pecas' in x['key']
    faixas = list(dict.fromkeys(x['faixa'] for x in linhas))
    niveis = ['basic', 'intermediate', 'advanced']
    return sorted(grupos.values(), key=lambda g: (faixas.index(g['faixa']), niveis.index(g['dificuldade'])))

if __name__ == '__main__':
    linhas = indice()
    chaves = [(x['namespace'], x['key']) for x in linhas]
    if len(set(chaves)) != len(chaves):
        raise SystemExit('Atividade repetida no índice.')
    for nome, valor in (('indice-atividades', linhas), ('resumo-bibliotecas', resumo(linhas))):
        saida = COMMON / f'pesquisa/{nome}.json'
        texto = json.dumps(valor, ensure_ascii=False, indent=2) + '\n'
        if '--conferir' in sys.argv:
            if saida.read_text(encoding='utf-8') != texto:
                raise SystemExit(f'{nome} está diferente dos manifestos: rode sem --conferir.')
        else:
            saida.write_text(texto, encoding='utf-8', newline='\n')
    print(f'{len(linhas)} atividades em {len({x["biblioteca"] for x in linhas})} bibliotecas')
