"""Gerador da Computação do Arquiteto. Uso, na raiz do repositório:

    python docs/aulas-interativas/arquiteto/computacao/producao-flat2d/gerador/gerar.py [--escrever]

Sem --escrever, só confere e mostra tamanho, duração estimada e pausas de cada clipe.
Detalhes no README.md desta pasta.
"""

import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, str(Path(__file__).parent))
from dados import CLIPES, FACA  # noqa: E402

REPO = Path(__file__).resolve().parents[6]
CURSO = REPO / 'docs/aulas-interativas/arquiteto/computacao'
PROD = CURSO / 'producao-flat2d'
ESCREVER = '--escrever' in sys.argv

NOME = {'helena': 'Helena', 'dede-arquiteto': 'Dedé', 'debinha-arquiteto': 'Debinha'}
ELENCO_NOME = {'helena': 'Helena', 'dede-arquiteto': 'Dedé Arquiteto', 'debinha-arquiteto': 'Debinha Arquiteto'}
PLANO = {'conjunto': 'conjunto', 'medio-da-professora': 'médio da professora', 'proximo': 'próximo',
         'detalhe': 'detalhe', 'comparacao': 'comparação', 'superior': 'superior'}
MECS = {'aparecer', 'contorno-progressivo', 'contar', 'mover', 'copiar', 'separar-e-juntar',
        'comparar-lado-a-lado', 'barra-em-escala-fixa', 'trajeto', 'troca-de-estado', 'lugar-vazio-pulsando'}
POSES = {'repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar',
         'contar-dedos', 'surpresa', 'comemorar', 'joinha-cima', 'joinha-baixo'}
EXPRS = {'neutra', 'curiosa', 'duvida', 'descoberta', 'atencao', 'satisfeita'}


def limpa(fala):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()


def cid(c):
    return f"computacao-arquiteto-a{c['aula']:02d}-p{c['p']:02d}"


problemas = []
for c in CLIPES:
    f = limpa(c['fala'])
    c['id'] = cid(c)
    c['limpa'] = f
    if len(f) > 800:
        problemas.append(f"{c['id']}: fala com {len(f)} caracteres")
    if '—' in c['fala'] or '–' in c['fala']:
        problemas.append(f"{c['id']}: travessão")
    if len(c['rever']) > 600:
        problemas.append(f"{c['id']}: rever longo")
    if len(c['titulo']) > 200:
        problemas.append(f"{c['id']}: título longo")
    pausas_fala = c['fala'].count('[short pause]')
    pausas_rows = sum(1 for r in c['rows'] if r[8])
    if pausas_fala != pausas_rows:
        problemas.append(f"{c['id']}: {pausas_fala} [short pause] na fala e {pausas_rows} pausas no storyboard")
    vistos = set()
    pos = -1
    for r in c['rows']:
        a = r[0]
        if a not in f:
            problemas.append(f"{c['id']}: âncora ausente: {a}")
        elif f.count(a) > 1:
            problemas.append(f"{c['id']}: âncora repetida na fala: {a}")
        else:
            p = f.index(a)
            if p < pos:
                problemas.append(f"{c['id']}: âncora fora de ordem: {a}")
            pos = p
        if a in vistos:
            problemas.append(f"{c['id']}: âncora duplicada: {a}")
        vistos.add(a)
        if r[1] not in PLANO:
            problemas.append(f"{c['id']}: plano {r[1]}")
        if r[3] and r[3] not in MECS:
            problemas.append(f"{c['id']}: mecanismo {r[3]}")
        if r[2] not in set(c['objetos']) | set(c['elenco']):
            problemas.append(f"{c['id']}: alvo {r[2]} fora dos objetos e do elenco")
        for ator, pose, expr in r[5]:
            if ator not in c['elenco']:
                problemas.append(f"{c['id']}: {ator} fora do elenco")
            if pose not in POSES or expr not in EXPRS:
                problemas.append(f"{c['id']}: pose ou expressão fora do vocabulário: {pose} {expr}")
        for gesto in re.findall(r'`([a-z-]+)`', r[9] or ''):
            if gesto not in POSES:
                problemas.append(f"{c['id']}: gesto fora do vocabulário: {gesto}")
        if r[8] and not any(ev[0] == 'helena' and ev[1] == 'escuta' for ev in r[5]):
            problemas.append(f"{c['id']}: pausa sem a Helena em escuta em {a}")
    c['dur'] = round(len(f) / 13.5 + sum(r[8] or 0 for r in c['rows']))
    print(c['id'], len(f), 'car', c['dur'], 's', pausas_fala, 'pausas')
if [c['id'] for c in CLIPES] != [f'computacao-arquiteto-a{a:02d}-p{p:02d}' for a in range(1, 16) for p in (1, 2)]:
    problemas.append('os clipes precisam ser os 30 do curso, na ordem')
if problemas:
    print('\n'.join(problemas))
    sys.exit(1)
if not ESCREVER:
    sys.exit(0)

por_aula = {}
for c in CLIPES:
    por_aula.setdefault(c['aula'], []).append(c)


def frase_na_tela(r):
    img = r[4].rstrip('.')
    if not img.startswith(('Helena', 'Dedé', 'Debinha', 'O Dedé', 'A Debinha')):
        img = img[0].lower() + img[1:]
    img = img.replace('O Dedé', 'o Dedé', 1) if img.startswith('O Dedé') else img
    img = img.replace('A Debinha', 'a Debinha', 1) if img.startswith('A Debinha') else img
    if r[8]:
        img += ', e a cena espera'
    return f'No "{r[0].rstrip(",:;")}", {img}.'


def atuacao(r):
    nota = r[9]
    if r[8] and nota:
        outros = [f'{NOME[a]} `{p}`' for a, p, _ in r[5] if a != 'helena']
        return '; '.join([f'Helena {nota} e fica em `escuta`, boca em repouso', *outros])
    txt = '; '.join(f'{NOME[a]} `{p}`' for a, p, _ in r[5])
    if nota:
        txt += f', {nota}'
    if r[8]:
        txt += ', boca em repouso'
    return txt


def ler_manifesto(n):
    return json.loads((CURSO / 'nativo' / f'aula-{n}.manifesto.json').read_text(encoding='utf-8'))


def momentos_de(m):
    return m['blocks'][-1]['content']['activity']['momentos']


# ---------------------------------------------------------------- manifestos
# Só os textos do vídeo: a história (fala sem tags) e o título de cada momento, a retomada (rever),
# o título de cada seção de vídeo e o título no plannedVideo. A atividade fica como está.
for n, clipes in por_aula.items():
    arq = CURSO / 'nativo' / f'aula-{n}.manifesto.json'
    m = ler_manifesto(n)
    for j, (mo, c) in enumerate(zip(momentos_de(m), clipes)):
        cfg = mo['interaction']['config']
        velho = cfg['titulo']
        cfg['historia'] = c['limpa']
        cfg['titulo'] = c['titulo']
        mo['rever'] = c['rever']
        m['sections'][j]['title'] = c['titulo']
        pv = m['blocks'][j]['plannedVideo']
        pv = re.sub(r'^Título: [^\n]*\n', f"Título: {c['titulo']}\n", pv, count=1)
        m['blocks'][j]['plannedVideo'] = pv
        assert velho  # o título antigo existia
    arq.write_text(json.dumps(m, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')

# ---------------------------------------------------------------- roteiros
# Título, fala e Na tela de cada clipe vêm daqui; Faça você e Pistas vêm do manifesto (o pedido e
# as pistas da atividade), para o roteiro nunca divergir da tela. Para observar fica como está.
for n, clipes in por_aula.items():
    arq = CURSO / 'roteiros' / f'aula-{n}.md'
    texto = arq.read_text(encoding='utf-8')
    momentos = momentos_de(ler_manifesto(n))
    partes = re.split(r'^## ', texto, flags=re.M)
    novas = [partes[0]]
    k = 0
    for parte in partes[1:]:
        m = re.match(r'([^\n]*)\n\n(computacao-arquiteto-a\d{2}-p\d{2})\n\n(.+?)\n\n\*\*Na tela\.\*\* (.+?)\n\n\*\*Faça você\.\*\*.*$', parte, flags=re.S)
        if not m:
            novas.append('## ' + parte)
            continue
        c = clipes[k]
        i = momentos[k]['interaction']
        k += 1
        assert m.group(2) == c['id'], (m.group(2), c['id'])
        natela = ' '.join(frase_na_tela(r) for r in c['rows'])
        natela += f' Plano a plano em [aula-{n}.storyboard.md](../producao-flat2d/aula-{n}.storyboard.md).'
        pistas = ' '.join(i['hints'])
        novas.append(f"## {c['titulo']}\n\n{c['id']}\n\n{c['fala']}\n\n**Na tela.** {natela}\n\n"
                     f"**Faça você.** {i['prompt']}\n\n**Pistas.** {pistas}\n\n")
    assert k == len(clipes)
    arq.write_text(''.join(novas), encoding='utf-8', newline='\n')

# ---------------------------------------------------------------- vozes
zappy = []
for n in por_aula:
    for mo in momentos_de(ler_manifesto(n)):
        i = mo['interaction']
        cfg, sol = i['config'], i['solution']
        zappy += [cfg['historia'], i['prompt'], *i['hints'], mo['rever'], sol['ajuste'], sol['tente'], sol['explanation']]
(CURSO / 'vozes' / 'aulas-arquiteto.elevenlabs.txt').write_text(
    '\n\n[long pause]\n\n'.join(c['fala'] for c in CLIPES) + '\n', encoding='utf-8', newline='\n')
(CURSO / 'vozes' / 'zappy-atividades.elevenlabs.txt').write_text(
    '\n\n'.join(zappy) + '\n', encoding='utf-8', newline='\n')

# ---------------------------------------------------------------- storyboards e cenas.json
cenas = {'curso': 'computacao-arquiteto', 'versao': 1, 'clipes': []}
for n, clipes in por_aula.items():
    mf = ler_manifesto(n)
    linhas_r = (CURSO / 'roteiros' / f'aula-{n}.md').read_text(encoding='utf-8').split('\n')
    objetivo = linhas_r[2].strip()
    bncc = linhas_r[4].strip()
    out = [f"# Aula {n} · {mf['title']}", '',
           f'Objetivo observável: {objetivo} · BNCC: {bncc} · Faça você: {FACA[n]}', '',
           f'Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-{n}.md). Voz da professora: [aulas-arquiteto.elevenlabs.txt](../vozes/aulas-arquiteto.elevenlabs.txt). Acervo e poses: [README](README.md).', '']
    for c in clipes:
        elenco = ', '.join(ELENCO_NOME[e] for e in c['elenco'])
        out += [f"## Clipe {c['id']} · {c['titulo']}", '',
                f"Duração estimada: {c['dur']} s (pela fala) · Elenco: {elenco} · Cenário: `{c['cenario']}`", '',
                '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
                '| --- | --- | --- | --- | --- | --- | --- |']
        planos, eventos = [], []
        for i, r in enumerate(c['rows'], 1):
            img = r[4] + (f' **Pausa de {r[8]} s.**' if r[8] else '')
            out.append(f'| {i} | “{r[0]}” | {PLANO[r[1]]} | {img} | {atuacao(r)} | {r[6]} | {r[7]} |')
            pl = {'ancora': r[0], 'plano': r[1]}
            if r[1] in ('proximo', 'detalhe') and r[2] != 'helena':
                pl['alvo'] = r[2]
            planos.append(pl)
            if r[3]:
                eventos.append({'ancora': r[0], 'alvo': r[2], 'mecanismo': r[3], 'detalhe': r[4].rstrip('.')})
            for gesto in re.findall(r'`([a-z-]+)`', r[9] or ''):
                eventos.append({'ancora': r[0], 'alvo': 'helena', 'pose': gesto, 'expressao': r[5][0][2]})
            for ator, pose, expr in r[5]:
                ev = {'ancora': r[0], 'alvo': ator, 'pose': pose, 'expressao': expr}
                if r[8] and pose == 'escuta':
                    ev['pausaS'] = r[8]
                eventos.append(ev)
        out += ['', f"**Termina em:** {c['termina']}.", '']
        objs = ', '.join(f'`{o}`' for o in c['objetos'])
        atores = ', '.join(f'`{e}`' for e in c['elenco'])
        out += [f"**Acervo usado:** {atores}; cenário `{c['cenario']}`; objetos {objs}.", '']
        cenas['clipes'].append({
            'clipe': c['id'], 'aula': n, 'titulo': c['titulo'], 'duracaoEstimadaS': c['dur'],
            'elenco': c['elenco'], 'cenario': c['cenario'], 'objetos': c['objetos'],
            'planos': planos, 'eventos': eventos, 'terminaEm': c['termina'],
        })
    (PROD / f'aula-{n}.storyboard.md').write_text('\n'.join(out).rstrip('\n') + '\n', encoding='utf-8', newline='\n')
(PROD / 'cenas.json').write_text(json.dumps(cenas, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
print('escrito')
