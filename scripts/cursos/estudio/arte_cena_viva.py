"""O Estúdio da Cena Viva em peças de SVG, para os vídeos dos cursos de criação de jogos da Faísca.

    node scripts/cursos/estudio/captura-cena-viva.mjs .cache/estudio-aulas/cena-viva.json   (com o playground no ar)
    python scripts/cursos/estudio/arte_cena_viva.py [.cache/estudio-aulas/cena-viva.json [curso]]

Com o nome de um curso, só as peças da tela dele mudam: use quando a captura tem só esse curso em dia.

Cada peça vem do editor de verdade, no tamanho da tela de 1280 × 800: a base de cada aula, as gavetas abertas, os blocos
soltos, os menus, os botões do palco, os cenários e os personagens. As letras viram curvas, com as fontes do próprio editor.
Escreve art/aulas/estudio/faisca-cv-*.svg e as posições em scripts/cursos/estudio/cena-viva-medidas.json.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

from json_editorial import salvar_json

RAIZ = Path(__file__).resolve().parents[3]
SAIDA = RAIZ / 'art/aulas/estudio'
MEDIDAS = RAIZ / 'scripts/cursos/estudio/cena-viva-medidas.json'
FONTES = RAIZ / 'packages/studio/node_modules/@fontsource'
TELA = (1280, 800)
PALCO = (1180, 600)
DEGRAU = 6
CASA = (PALCO[0] / 6, PALCO[1] / 4)

PREFIXO = 'faisca-cv-'

_fontes = {}
_recortes = []


def fonte(familia, peso):
    baloo = 'Baloo' in familia.split(',')[0]
    peso = min(max(int(peso), 600), 800 if baloo else 900) // 100 * 100
    chave = ('baloo-2' if baloo else 'nunito', peso)
    if chave not in _fontes:
        f = TTFont(FONTES / chave[0] / f'files/{chave[0]}-latin-{peso}-normal.woff2')
        _fontes[chave] = (f, f.getGlyphSet(), f.getBestCmap(), f['hhea'], f['head'].unitsPerEm)
    return _fontes[chave]


def n(v):
    return f'{v:.2f}'.rstrip('0').rstrip('.') or '0'


def curvas(texto, familia, peso, tam=None, altura=None):
    """O contorno do texto com a linha de base em y = 0. Devolve (desenho, largura, subida, tamanho)."""
    f, glifos, mapa, hhea, em = fonte(familia, peso)
    if altura:
        tam = altura * em / (hhea.ascent - hhea.descent)
    k, x, pen = tam / em, 0, SVGPathPen(glifos, ntos=n)
    kern = {}
    for c in texto:
        nome = mapa.get(ord(c)) or mapa[ord('?')]
        glifos[nome].draw(TransformPen(pen, (k, 0, 0, -k, x + kern.get(c, 0), 0)))
        x += glifos[nome].width * k
    return pen.getCommands(), x, hhea.ascent * k, tam


def atributos(q, chaves):
    return ''.join(f' {c}="{v}"' for c, v in chaves if v not in (None, '', 'none') or c == 'fill')


def recorte(forma):
    _recortes.append(f'<clipPath id="r{len(_recortes) + 1}">{forma}</clipPath>')
    return f'<g clip-path="url(#r{len(_recortes)})">'


def arredondado(x, y, w, h, cantos):
    a, b, c, d = cantos
    arco = lambda r, px, py: f'A{n(r)} {n(r)} 0 0 1 {n(px)} {n(py)}' if r else ''
    return (f'M{n(x + a)} {n(y)}H{n(x + w - b)}{arco(b, x + w, y + b)}V{n(y + h - c)}{arco(c, x + w - c, y + h)}'
            f'H{n(x + d)}{arco(d, x, y + h - d)}V{n(y + a)}{arco(a, x + a, y)}Z')


def pecinha(q):
    if q['t'] == 'recorte':
        return recorte(f'<rect x="{n(q["x"])}" y="{n(q["y"])}" width="{n(q["w"])}" height="{n(q["h"])}" rx="{n(q["r"])}"/>')
    if q['t'] == 'fim-do-recorte':
        return '</g>'
    op = q.get('op', 1)
    op = None if op is None or op >= .999 else n(op)
    if q['t'] in ('caixa', 'borda', 'degrau'):
        x, y, w, h, r = (q[k] for k in ('x', 'y', 'w', 'h', 'r'))
        r = min(r, w / 2, h / 2)
        if q.get('cantos') and q['t'] in ('caixa', 'borda'):      # cada canto com o raio dele
            m = q['sw'] / 2 if q['t'] == 'borda' else 0
            d = arredondado(x + m, y + m, w - 2 * m, h - 2 * m, [max(c - m, 0) for c in q['cantos']])
            pinta = [('fill', q['fill'])] if not m else [('fill', 'none'), ('stroke', q['stroke']), ('stroke-width', n(q['sw'])), ('stroke-dasharray', f'{n(q["sw"] * 2.4)} {n(q["sw"] * 1.6)}' if q['tracejada'] else None)]
            return f'<path d="{d}"' + atributos(q, [*pinta, ('opacity', op)]) + '/>'
        if q['t'] == 'caixa':
            return f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" rx="{n(r)}"' + atributos(q, [('fill', q['fill']), ('opacity', op)]) + '/>'
        if q['t'] == 'borda':
            m = q['sw'] / 2
            traco = f'{n(q["sw"] * 2.4)} {n(q["sw"] * 1.6)}' if q['tracejada'] else None
            return f'<rect x="{n(x + m)}" y="{n(y + m)}" width="{n(w - 2 * m)}" height="{n(h - 2 * m)}" rx="{n(max(r - m, 0))}"' + atributos(q, [('fill', 'none'), ('stroke', q['stroke']), ('stroke-width', n(q['sw'])), ('stroke-dasharray', traco), ('opacity', op)]) + '/>'
        # O degrau é a sombra de dentro: a faixa entre a borda de baixo e a mesma borda, mais alta.
        d = -q['dy']
        if d <= 0:
            return ''
        b = y + h
        f = (f'M{n(x)} {n(b - r - d)}A{n(r)} {n(r)} 0 0 0 {n(x + r)} {n(b - d)}H{n(x + w - r)}A{n(r)} {n(r)} 0 0 0 {n(x + w)} {n(b - r - d)}'
             f'V{n(b - r)}A{n(r)} {n(r)} 0 0 1 {n(x + w - r)} {n(b)}H{n(x + r)}A{n(r)} {n(r)} 0 0 1 {n(x)} {n(b - r)}Z')
        return f'<path d="{f}"' + atributos(q, [('fill', q['fill']), ('opacity', op)]) + '/>'
    if q['t'] == 'letras':
        # O navegador recorre à fonte do sistema para estes sinais. A Nunito sozinha produz um "?".
        if q['texto'] in ('✕', '✓'):
            d = 'M-7-7L7 7M-7 7L7-7' if q['texto']=='✕' else 'M-8 0L-2 6L8-7'
            x,y = q['x']+q['w']/2,q['y']+q['h']/2
            return (f'<path transform="translate({n(x)} {n(y)}) scale({n(q["tam"]/24)})" d="{d}" '
                    'stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="3"'
                    + atributos(q, [('stroke',q['fill']),('opacity',op)]) + '/>')
        d, largura, subida, _ = curvas(q['texto'], q['familia'], q['peso'], altura=q['h'])
        sx = q['w'] / largura if largura else 1
        letra = lambda dy, tinta, o: f'<path transform="matrix({sx:.4f} 0 0 1 {n(q["x"])} {n(q["y"] + subida + dy)})" d="{d}"' + atributos(q, [('fill', tinta), ('opacity', o)]) + '/>'
        return (letra(2, '#000000', '.22') if q.get('sombra') else '') + letra(0, q['fill'], op)
    m = ' '.join(f'{v:.4f}'.rstrip('0').rstrip('.') for v in q['m'])
    if q['t'] == 'text':
        d, largura, _, _ = curvas(q['texto'], 'Nunito', q['peso'], tam=q['tam'])
        x = q['x'] - (largura / 2 if q['ancora'] == 'middle' else largura if q['ancora'] == 'end' else 0)
        y = q['y'] + (q['tam'] * .33 if q.get('base') in ('central', 'middle') else 0)
        return f'<g transform="matrix({m})"><path transform="translate({n(x)} {n(y)})" d="{d}" fill="{q["fill"]}"/></g>'
    if q['t'] == 'falta':
        raise SystemExit(f'Figura que não é SVG: {q["o"]}')
    forma = ''.join(f' {c}="{" ".join(v.split())}"' for c, v in q['a'].items() if v is not None)
    if q.get('degrau'):
        # O bloco tem a borda de baixo mais escura: a mesma forma, escura, com a clara um pouco acima dela.
        d = f' d="{" ".join(q["a"]["d"].split())}"'
        return f'<g transform="matrix({m})">' + recorte(f'<path{d}/>') + f'<path{d} fill="{escuro(q["fill"])}"/><path{d} fill="{q["fill"]}" transform="translate(0 -{DEGRAU})"/></g></g>'
    traco = q['stroke'] not in (None, 'none')
    return f'<{q["t"]}{forma} transform="matrix({m})"' + atributos(q, [
        ('fill', q['fill']), ('fill-rule', 'evenodd' if q.get('regra') == 'evenodd' else None),
        *([('stroke', q['stroke']), ('stroke-width', n(q['sw'])), ('stroke-linecap', q['cap']), ('stroke-linejoin', q['join']),
           ('stroke-dasharray', (q['dash'] or '').replace('px', '').replace(',', ' ') or None)] if traco else []), ('opacity', op)]) + '/>'


def escuro(cor, k=.18):
    return '#' + ''.join(f'{round(int(cor[i:i + 2], 16) * (1 - k)):02x}' for i in (1, 3, 5))


def contorno(q):
    """A caixa do contorno do bloco na tela. O bloco sozinho não inclui os que estão encaixados nele."""
    pen = BoundsPen(None)
    parse_path(q['a']['d'], TransformPen(pen, q['m']))
    x0, y0, x1, y1 = pen.bounds
    return x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2


BANCADA = '#e9eef6'
PONTINHOS = ''.join(f'M{x} {y}h.01' for y in range(108, 800, 24) for x in range(144, 714, 24))
LIXEIRA = ('<g fill="#565656" opacity=".6"><rect x="623" y="648" width="42" height="6"/><rect x="636" y="644" width="16" height="5" rx="2"/>'
           '<path d="M626 657H662V695A4 4 0 0 1 658 699H630A4 4 0 0 1 626 695Z"/></g>')


def grava(nome, desenho, w, h):
    recortes = f'<defs>{"".join(_recortes)}</defs>' if _recortes else ''
    _recortes.clear()
    (SAIDA / f'{PREFIXO}{nome}.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(w)} {n(h)}">{recortes}{desenho}</svg>\n', encoding='utf8', newline='\n')


def da_tela(nome, captura, medidas, caixa=None, dx=0, dy=0, antes='', depois=''):
    x, y, w, h = caixa or (captura['x'], captura['y'], captura['w'], captura['h'])
    corpo = antes + ''.join(pecinha(q) for q in captura['d']) + depois
    grava(nome, f'<g transform="translate({n(-x)} {n(-y)})">{corpo}</g>', w, h)
    medidas[nome] = [round(v, 2) for v in (x + dx, y + dy, w, h)]


def simples(s):
    troca = str.maketrans('áàâãéêíóôõúç', 'aaaaeeiooouc')
    return re.sub(r'[^a-z0-9]+', '-', s.lower().translate(troca)).strip('-')


def do_palco():
    """Os cenários e os personagens são os do jogo: a mesma arte do core, no palco de 1180 × 600 com a grade de 6 × 4."""
    codigo = "import {CENA_READY_ART as a} from './packages/core/src/cena-art/index.ts';console.log(JSON.stringify(a))"
    artes = json.loads(subprocess.run(['bun', '-e', codigo], cwd=RAIZ, capture_output=True, check=True, encoding='utf8').stdout)
    grade = ''.join(f'M{n(CASA[0] * i)} 0V600' for i in range(1, 6)) + ''.join(f'M0 {n(CASA[1] * i)}H1180' for i in range(1, 4))
    for a in artes:
        corpo = re.sub(r'^<svg[^>]*>|</svg>$', '', a['svg'])
        if a['kind'] == 'scene':
            linhas = f'<path d="{grade}M2 2H1178V598H2Z" fill="none" stroke="#ffffff" stroke-width="3" stroke-dasharray="11 11" opacity=".45"/>'
            grava(f'cenario-{a["id"]}', recorte('<rect width="1180" height="600" rx="14"/>') + corpo + linhas + '</g>', *PALCO)
            continue
        for v, desenho in (('', a['svg']), ('-2', a.get('svg2'))):
            if desenho:
                c = re.sub(r'^<svg[^>]*>|</svg>$', '', desenho)
                grava(f'ator-{a["id"]}{v}', f'<ellipse cx="55" cy="102" rx="46" ry="10" fill="#0f1a33" opacity=".22"/><g transform="translate(55 54) scale(1.35)">{c}</g>', 110, 114)
    estrela = 'M24 5l5.8 12 13.2 1.9-9.5 9.3 2.2 13.1L24 35l-11.7 6.3 2.2-13.1L5 18.9 18.2 17z'
    grava('estrela-acesa', f'<path d="{estrela}" fill="#ffc02e" stroke="#ffc02e" stroke-width="3.4" stroke-linejoin="round"/>', 48, 48)
    grava('gaveta-escolhida', '<rect x="1.5" y="1.5" width="95" height="95" rx="27" fill="none" stroke="#1d4ed8" stroke-width="3"/><rect x="4.5" y="4.5" width="89" height="89" rx="24" fill="none" stroke="#ffffff" stroke-width="3"/>', 98, 98)
    casa = f'<rect x="4" y="4" width="{n(CASA[0] - 8)}" height="{n(CASA[1] - 8)}" rx="11"'
    grava('casa-escolhida', f'{casa} fill="#ffc02e" opacity=".12"/>{casa} fill="none" stroke="#ffc02e" stroke-width="6.5"/>', *CASA)
    # A mesa de brinquedo (3D), nas medidas da tela.
    A, B, C, D = (250, 0), (672, 206), (421, 330), (0, 124)
    ponto = lambda u, v: (A[0] + (B[0] - A[0]) * u + (D[0] - A[0]) * v, A[1] + (B[1] - A[1]) * u + (D[1] - A[1]) * v)
    p = lambda q: f'{n(q[0])} {n(q[1])}'
    s = f'<path d="M-14 132L421 346V367L-14 153Z" fill="#478a3c"/><path d="M421 346L686 212V233L421 367Z" fill="#3a7031"/><path d="M-14 132L421 346L686 212L672 206L421 330L0 124Z" fill="#6aa35c"/>'
    s += f'<path d="M{p(A)}L{p(B)}L{p(C)}L{p(D)}Z" fill="#87c772"/>'
    linhas = ''.join(f'M{p(ponto(i / 6, 0))}L{p(ponto(i / 6, 1))}' for i in range(7)) + ''.join(f'M{p(ponto(0, i / 4))}L{p(ponto(1, i / 4))}' for i in range(5))
    grava('cenario-mesa-3d', f'<g transform="translate(16 2)">{s}<path d="{linhas}" fill="none" stroke="#ffffff" stroke-width="2" stroke-dasharray="7 5" opacity=".7"/></g>', 704, 372)


# A ponta do dedo fica em DEDO, na arte de 330 × 430.
DEDO = (62, 24)


def da_cena():
    """O que não é do editor: a mão da criança, os contornos, a moldura da tela e o botão da aula."""
    contorno_ = lambda d, cor, o=1: f'<path d="{d}" fill="{cor}"' + (f' opacity="{o}"' if o != 1 else '') + '/>'
    dedo = 'M62 12A25 25 0 0 1 87 37V170H37V37A25 25 0 0 1 62 12Z'
    palma = 'M37 160C37 140 60 132 87 140L232 150C262 152 274 176 272 208L262 292C258 322 236 338 208 338H122C92 338 74 322 62 298L4 214C-8 194 14 172 34 186L50 202Z'
    s = '<g transform="translate(8 6) rotate(-14 62 24)">'
    s += f'<g transform="translate(0 9)">{contorno_(dedo, "#e2875f")}{contorno_(palma, "#e2875f")}</g>'
    s += contorno_('M104 318H238L262 430H92Z', '#3f7bea') + contorno_('M98 312H242A12 12 0 0 1 254 324V346A12 12 0 0 1 242 358H98A12 12 0 0 1 86 346V324A12 12 0 0 1 98 312Z', '#5b95ff')
    s += contorno_(dedo, '#ffbc90') + contorno_(palma, '#ffbc90') + contorno_('M48 40A14 16 0 0 1 76 40V54A14 10 0 0 1 48 54Z', '#ffd9bd')
    for x in (92, 148, 204):
        s += f'<rect x="{x}" y="128" width="54" height="86" rx="26" fill="#ffbc90" stroke="#e2875f" stroke-width="5"/>'
    s += '<path d="M52 214C74 234 82 254 80 276" fill="none" stroke="#e2875f" stroke-width="5" stroke-linecap="round"/></g>'
    grava('mao', s, 330, 430)
    grava('toque', '<circle cx="60" cy="60" r="50" fill="#ffffff" opacity=".55"/><circle cx="60" cy="60" r="50" fill="none" stroke="#1d4ed8" stroke-width="7"/>', 120, 120)
    grava('contorno-redondo', '<circle cx="60" cy="60" r="49" fill="none" stroke="#ffffff" stroke-width="15"/><circle cx="60" cy="60" r="49" fill="none" stroke="#ffc02e" stroke-width="8"/>', 120, 120)
    grava('moldura', '<rect width="1328" height="848" rx="42" fill="#0f1a33"/><rect x="6" y="6" width="1316" height="836" rx="38" fill="#2b3a66"/><rect x="14" y="14" width="1300" height="820" rx="30" fill="#0f1a33"/>', 1328, 848)
    for nome, w, h in (('andar', 330, 82), ('pular', 141, 75), ('vaga', 330, 82)):
        r = f'x="7" y="7" width="{w}" height="{h}" rx="14" fill="none"'
        grava(f'contorno-{nome}', (f'<rect {r} stroke="#1d4ed8" stroke-width="5" stroke-dasharray="14 10"/>' if nome == 'vaga' else f'<rect {r} stroke="#ffffff" stroke-width="13"/><rect {r} stroke="#ffc02e" stroke-width="7"/>'), w + 14, h + 14)
    d, largura, _, _ = curvas('?', 'Baloo', 800, tam=150)
    grava('interrogacao', f'<circle cx="75" cy="75" r="72" fill="#1d4ed8"/><circle cx="75" cy="72" r="66" fill="#ffffff"/><path transform="translate({n(75 - largura / 2)} 120)" d="{d}" fill="#1d4ed8"/>', 150, 150)
    d, largura, _, _ = curvas('Verificar projeto', 'Baloo', 800, tam=40)
    w = largura + 96
    grava('botao-verificar', f'<rect y="6" width="{n(w)}" height="84" rx="24" fill="#1741ad"/><rect width="{n(w)}" height="84" rx="24" fill="#2563eb"/><path transform="translate(48 56)" d="{d}" fill="#ffffff"/>', w, 90)


def main():
    captura = json.loads(Path(sys.argv[1] if len(sys.argv) > 1 else RAIZ / '.cache/estudio-aulas/cena-viva.json').read_text(encoding='utf8'))
    so = sys.argv[2] if len(sys.argv) > 2 else None
    for velho in SAIDA.glob(f'faisca-cv-{so}-*.svg' if so else 'faisca-cv-*.svg'):
        velho.unlink()
    medidas = {}
    if so:
        captura = {so: captura[so]}
        medidas = json.loads(MEDIDAS.read_text(encoding='utf8'))
    for slug, pecas in captura.items():
        m = medidas[slug] = {}
        for nome, c in pecas.items():
            if nome.startswith('escolhida-'):
                m[f'{slug}-gaveta-{simples(nome[10:])}-botao'] = [round(c[k], 2) for k in 'xywh']
                continue
            if not c or not c['d']:
                continue
            tipo, _, resto = nome.partition('-')
            if tipo == 'bloco':
                ordem, _, cv = resto.partition('-')
                # Preserva os IDs de blocos já usados nos outros filmes quando o gato vem antes da estrela.
                if slug == 'pega-tres-estrelas' and 'bloco-00-sz_frame_cv_comecar' in pecas:
                    ordem = f'{(4,5,6,7,0,1,2,3,8,10)[int(ordem)]:02d}'
                da_tela(f'{slug}-bloco-{ordem}-{cv.replace("sz_frame_cv_", "").replace("sz_cv_", "")}', c, m, contorno(c['d'][0]))
                # Oi, Gato! e O caminho da estrela importam Andar na posição do primeiro grupo.
                if slug == 'pega-tres-estrelas' and ordem == '01' and cv == 'sz_cv_andar':
                    m[f'{slug}-bloco-01-andar'][1] = 181.0
            elif tipo == 'variacao':
                da_tela(f'{slug}-{resto.replace("-sz_cv_", "-")}', c, m, contorno(c['d'][0]))
            elif nome == 'palco':
                fundo = [q for q in c['d'] if q['t'] == 'caixa' and q['w'] > 500]
                c['d'] = [*fundo[:1], fundo[-1], *[q for q in c['d'] if q not in fundo]]
                da_tela(f'{slug}-palco', c, m, dx=c['dx'], dy=c['dy'])
                x, y, w, h = m[f'{slug}-palco']
                k = min(w * .9 / PALCO[0], (h - 100) * .9 / PALCO[1])
                m['cena'] = [round(x + (w - PALCO[0] * k) / 2, 2), round(y + 100 + (h - 100 - PALCO[1] * k) / 2, 2), round(k, 5)]
            elif nome == 'base' or nome.startswith('base-'):
                mesa = max(i for i, q in enumerate(c['d']) if q.get('fill') == BANCADA)
                c['d'].insert(mesa + 1, dict(t='path', a=dict(d=PONTINHOS), fill='none', stroke='#d3dcea', sw=1.6, cap='round', join='miter', dash=None, op=1, m=[1, 0, 0, 1, 0, 0]))
                da_tela(f'{slug}-{nome}', c, m, caixa=(0, 0, *TELA), depois=LIXEIRA)
            else:
                da_tela(f'{slug}-{simples(nome)}', c, m)
    if so:
        if so == 'meu-jogo-na-mesa-3d':
            import arte_mesa_3d
            arte_mesa_3d.gerar()
        salvar_json(MEDIDAS, medidas)
        return
    do_palco()
    da_cena()
    import arte_oi_gato
    arte_oi_gato.gerar()
    import arte_oi_gato_final
    arte_oi_gato_final.gerar()
    import arte_toca_que_eu_pulo
    arte_toca_que_eu_pulo.gerar()
    import arte_estrela
    arte_estrela.gerar()
    import arte_de_novo_de_novo
    arte_de_novo_de_novo.gerar()
    import arte_acende_e_apaga
    arte_acende_e_apaga.gerar()
    import arte_pega_tres
    arte_pega_tres.gerar()
    import arte_mesa_3d
    arte_mesa_3d.gerar()
    salvar_json(MEDIDAS, medidas)
    print(len(list(SAIDA.glob('faisca-cv-*.svg'))), 'peças')


if __name__ == '__main__':
    main()
