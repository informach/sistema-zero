"""A aula de jogos do Explorador em peças de SVG, para os vídeos da trilha.

    bun packages/community-kids/e2e-scenes/fixtures/aula-cena-viva/serve.ts
    node scripts/cursos/estudio/captura-explorador.mjs .cache/estudio-aulas/explorador.json
    python -B scripts/cursos/estudio/arte_explorador.py

Cada peça vem do player de verdade, na tela de 1366 × 965: o Estúdio expandido de cada parte, o "Começar" tracejado da
mesa vazia, as gavetas, os blocos, os menus, o palco e a janela do envio. Os personagens e os cenários do palco são os da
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
# O primeiro bloco tocado na gaveta entra aqui; no projeto aberto, ele encosta no canto da mesa. A captura com a peça
# `entrada` traz o lugar medido, e a com a peça `cena`, o do cenário: os números fixos são os da tela de antes de 25/12/2026.
ENTRADA = (168, 184)
A.PREFIXO = 'explorador-cv-'
MESA_COR = '#e9eef6'
# Onde o cenário entra na tela, com a escala dele (1180 × 600): no Estúdio expandido e no jogo pronto da página.
CENA = [794.98, 367.81, .44397]
CENA_PRONTA = [784.97, 327.25, .3975]


def caixa_da_mesa(d):
    """A bancada dos blocos: a maior caixa com a cor dela."""
    caixas = [(q['w'] * q['h'], i, q) for i, q in enumerate(d) if q['t'] == 'caixa' and q.get('fill') == MESA_COR and q['w'] > 400]
    return max(caixas, key=lambda c: c[0])[1:] if caixas else (None, None)


def lixeira(x, y):
    """Os botões da mesa (centro, mais, menos e a lixeira): no editor eles são um pedaço de imagem, e aqui, traço."""
    cx = x + 29
    centros = (y - 119, y - 76, y - 42)
    fundos = ''.join(f'<circle cx="{cx}" cy="{c}" r="15"/>' for c in centros)
    alvo, mais, menos = centros
    sinais = f'M{cx} {alvo - 9}v5M{cx} {alvo + 4}v5M{cx - 9} {alvo}h5M{cx + 4} {alvo}h5M{cx} {alvo - .1}v.2M{cx} {mais - 6}v12M{cx - 6} {mais}h12M{cx - 6} {menos}h12'
    return (f'<g fill="#ffffff" stroke="#c9d3e6" stroke-width="2">{fundos}</g><path d="{sinais}" fill="none" stroke="#0f1a33" stroke-width="3" stroke-linecap="round"/>'
            f'<path d="M{cx - 21} {y - 16}h42" stroke="#c9d3e6" stroke-width="2"/>'
            f'<g transform="translate({A.n(x)} {A.n(y)})" fill="#959595"><rect y="3" width="42" height="7"/><rect x="11" width="20" height="5" rx="2"/>'
            '<path d="M3 13H39V50A5 5 0 0 1 34 55H8A5 5 0 0 1 3 50Z"/></g>')


def gerar(slug, pecas):
    novo = 'cena' in pecas
    m = {'cena': CENA, 'cena-pronta': CENA_PRONTA}
    for chave in ('cena-inicial','cena-pronto-teste','cena-palco-teste'):
        if chave in pecas:
            m[chave] = CENA
    for nome in m:
        if nome in pecas:
            c = pecas[nome]
            m[nome] = [round(c['x'], 2), round(c['y'], 2), round(c['w'] / A.PALCO[0], 5)]
    comeco = next(c for n, c in pecas.items() if n.startswith('bloco-um-0'))
    x0, y0, *_ = A.contorno(comeco['d'][0])
    # A coluna larga das gavetas empurra a mesa junto.
    folga = max(0, pecas['escolhida-Quando']['w'] - 72)
    dx, dy = ENTRADA[0] + folga - x0, ENTRADA[1] - y0
    if 'entrada' in pecas:
        dx, dy = (pecas['entrada'][k] - v for k, v in (('x', x0 + 1), ('y', y0 + 1)))
    for nome, c in pecas.items():
        inteiro = f'{slug}-{A.simples(nome)}'
        solto = nome.split('-')[0] in ('bloco', 'menu', 'campo', 'item')
        if not c:
            raise SystemExit(f'Peça sem desenho: {nome}')
        if nome in m:
            continue
        if not c['d']:
            m[inteiro] = [round(v, 2) for v in (c['x'] + dx * solto, c['y'] + dy * solto, c['w'], c['h'])]
        elif nome.startswith('base-'):
            i, mesa = caixa_da_mesa(c['d'])
            if mesa:
                x, y, w, h = (mesa[k] for k in 'xywh')
                if novo:        # a bancada passa por baixo da barra, das gavetas e do jogo: os pontinhos só aparecem no meio
                    x, y, w = pecas['gaveta-Quando']['x'], pecas['gaveta-Quando']['y'], pecas['cena']['x'] - pecas['gaveta-Quando']['x'] - 18
                pontos = ''.join(f'M{a} {b}h.01' for b in range(round(y) + 15, round(min(y + h, TELA[1])), 24) for a in range(round(x) + 20, round(x + w), 24))
                c['d'].insert(i + 1, dict(t='path', a=dict(d=pontos), fill='none', stroke='#d3dcea', sw=1.6, cap='round', join='miter', dash=None, op=1, m=[1, 0, 0, 1, 0, 0]))
            A.da_tela(inteiro, c, m, caixa=(0, 0, *TELA), depois='' if novo else lixeira(669, 680))
        elif nome.startswith('gaveta-'):
            # Aberta, a gaveta ganha o anel azul em volta do quadrado dela, na coluna.
            q = pecas['escolhida-' + nome.split('-', 1)[1]]
            # O nome comprido alarga a coluna: o quadrado tem 72 px e fica no meio dela.
            lado = min(q['w'], 72)
            x, y = q['x'] + (q['w'] - lado) / 2, q['y'] + 2
            anel = ''.join(f'<rect x="{A.n(x - d)}" y="{A.n(y - d)}" width="{A.n(lado + 2 * d)}" height="{A.n(lado + 2 * d)}" rx="{20 + d}" fill="none" stroke="{cor}" stroke-width="3"/>' for d, cor in ((1.5, '#ffffff'), (4.5, '#1f6bff')))
            A.da_tela(inteiro, c, m, caixa=(x - 8, c['y'], c['x'] + c['w'] - x + 8, c['h']), depois=anel)
        elif nome.startswith('arrumacao-'):
            # O painel não traz o fundo dele: sem isso, o nome do personagem de antes aparece por baixo do novo.
            cor = '#fff' if novo else '#1b2547'
            fundo = f'<rect x="{A.n(c["x"])}" y="{A.n(c["y"])}" width="{A.n(c["w"])}" height="{A.n(c["h"])}" fill="{cor}"/>'
            A.da_tela(inteiro, c, m, antes=fundo)
        elif nome == 'envio' and novo:
            # A sombra da janela passa um pouco da borda de baixo.
            A.da_tela(inteiro, c, m, caixa=(c['x'], c['y'], c['w'], c['h'] + 10))
        elif nome in ('palco', 'palco-inicial', 'pronto', 'pronto-teste', 'palco-teste'):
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
