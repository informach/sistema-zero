"""A aula de jogos do Explorador em peças de SVG, para os vídeos da trilha.

    bun packages/community-kids/e2e-scenes/fixtures/aula-cena-viva/serve.ts
    node scripts/cursos/estudio/captura-explorador.mjs .cache/estudio-aulas/explorador.json
    python -B scripts/cursos/estudio/arte_explorador.py

Cada peça vem do player de verdade, na tela de 1366 × 965: a aula com o botão Expandir, o Estúdio expandido de cada
parte, as gavetas, os blocos, os menus, o palco e a janela do envio. Os personagens e os cenários do palco são os da
Faísca (faisca-cv-ator-*, faisca-cv-cenario-*). Escreve art/aulas/estudio/explorador-cv-*.svg e as posições em
scripts/cursos/estudio/explorador-medidas.json.
"""
import json
import sys
from pathlib import Path

import arte_cena_viva as A
from json_editorial import salvar_json

TELA = (1366, 965)
MEDIDAS = A.RAIZ / 'scripts/cursos/estudio/explorador-medidas.json'
CAPTURA = A.RAIZ / '.cache/estudio-aulas/explorador.json'
# O primeiro bloco tocado na gaveta entra aqui; no projeto aberto, ele encosta no canto da mesa.
ENTRADA = (146, 189)
A.PREFIXO = 'explorador-cv-'
MESA_COR = '#e9eef6'
# Onde o cenário entra na tela, com a escala dele (1180 × 600): no Estúdio expandido e no jogo pronto da página.
CENA = [794.98, 403.81, .44397]
CENA_PRONTA = [784.97, 317.25, .3975]


def caixa_da_mesa(d):
    """A bancada dos blocos: a maior caixa com a cor dela."""
    caixas = [(q['w'] * q['h'], i, q) for i, q in enumerate(d) if q['t'] == 'caixa' and q.get('fill') == MESA_COR and q['w'] > 400]
    return max(caixas, key=lambda c: c[0])[1:] if caixas else (None, None)


def perto_do_expandir(q):
    """Da aula inteira, o vídeo só mostra a volta do botão Expandir. O resto pesaria no projeto sem aparecer."""
    x, y = (q['x'], q['y']) if 'x' in q else q['m'][4:6]
    w, h = q.get('w', 0), q.get('h', 0)
    return x + w > 560 and x < TELA[0] and y + h > 150 and y < 690


def lixeira(x, y):
    """Os botões da mesa (centro, mais, menos e a lixeira): no editor eles são um pedaço de imagem, e aqui, traço."""
    risco = 'fill="none" stroke="#959595" stroke-width="2.2" stroke-linecap="round"'
    cx = x + 29
    alvo = f'<circle cx="{cx}" cy="{y - 119}" r="11"/><path d="M{cx} {y - 134}v4M{cx} {y - 108}v4M{cx - 15} {y - 119}h4M{cx + 11} {y - 119}h4"/>'
    mais = f'<circle cx="{cx}" cy="{y - 76}" r="15"/><path d="M{cx - 6} {y - 76}h12M{cx} {y - 82}v12"/>'
    menos = f'<circle cx="{cx}" cy="{y - 42}" r="15"/><path d="M{cx - 6} {y - 42}h12"/>'
    return (f'<g {risco}>{alvo}{mais}{menos}</g><circle cx="{cx}" cy="{y - 119}" r="4" fill="#959595"/>'
            f'<g transform="translate({A.n(x)} {A.n(y)})" fill="#959595"><rect y="3" width="42" height="7"/><rect x="11" width="20" height="5" rx="2"/>'
            '<path d="M3 13H39V50A5 5 0 0 1 34 55H8A5 5 0 0 1 3 50Z"/></g>')


def gerar(slug, pecas):
    m = {'cena': CENA, 'cena-pronta': CENA_PRONTA}
    comeco = next(c for n, c in pecas.items() if n.startswith('bloco-um-0'))
    x0, y0, *_ = A.contorno(comeco['d'][0])
    dx, dy = ENTRADA[0] - x0, ENTRADA[1] - y0
    for nome, c in pecas.items():
        inteiro = f'{slug}-{A.simples(nome)}'
        solto = nome.split('-')[0] in ('bloco', 'menu', 'campo', 'item')
        if not c:
            raise SystemExit(f'Peça sem desenho: {nome}')
        if not c['d']:
            m[inteiro] = [round(v, 2) for v in (c['x'] + dx * solto, c['y'] + dy * solto, c['w'], c['h'])]
        elif nome == 'aula' or nome.startswith('base-'):
            # Na aula, a maior caixa é o fundo da página, e a mesa dos blocos nem aparece no quadro do vídeo.
            i, mesa = caixa_da_mesa(c['d']) if nome != 'aula' else (None, None)
            if nome == 'aula':
                c['d'] = [q for q in c['d'] if perto_do_expandir(q)]
            if mesa:
                x, y, w, h = (mesa[k] for k in 'xywh')
                pontos = ''.join(f'M{a} {b}h.01' for b in range(round(y) + 15, round(min(y + h, TELA[1])), 24) for a in range(round(x) + 20, round(x + w), 24))
                c['d'].insert(i + 1, dict(t='path', a=dict(d=pontos), fill='none', stroke='#d3dcea', sw=1.6, cap='round', join='miter', dash=None, op=1, m=[1, 0, 0, 1, 0, 0]))
            A.da_tela(inteiro, c, m, caixa=(0, 0, *TELA), depois='' if nome == 'aula' else lixeira(669, 680))
        elif nome in ('palco', 'pronto'):
            fundo = [q for q in c['d'] if q['t'] == 'caixa' and q['w'] > 500]
            c['d'] = [*fundo[:1], fundo[-1], *[q for q in c['d'] if q not in fundo]]
            A.da_tela(inteiro, c, m, dx=c['dx'], dy=c['dy'])
        elif nome.startswith('bloco-'):
            A.da_tela(inteiro, c, m, A.contorno(c['d'][0]), dx=dx, dy=dy)
        else:
            A.da_tela(inteiro, c, m, dx=dx * solto, dy=dy * solto)
    return m


def main():
    captura = json.loads(CAPTURA.read_text(encoding='utf8'))
    medidas = json.loads(MEDIDAS.read_text(encoding='utf8')) if MEDIDAS.exists() else {}
    for slug, pecas in captura.items():
        if len(sys.argv) > 1 and slug != sys.argv[1]:
            continue
        for velho in A.SAIDA.glob(f'explorador-cv-{slug}-*.svg'):
            velho.unlink()
        medidas[slug] = gerar(slug, pecas)
        print(slug, len(medidas[slug]), 'medidas')
    salvar_json(MEDIDAS, medidas)


if __name__ == '__main__':
    main()
