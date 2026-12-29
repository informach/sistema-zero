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
from dados import CLIPES, FACA, TOM  # noqa: E402

REPO = Path(__file__).resolve().parents[6]
CURSO = REPO / 'docs/aulas-interativas/arquiteto/computacao'
PROD = CURSO / 'producao-flat2d'
ESCREVER = '--escrever' in sys.argv
sys.path.insert(0, str(REPO / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import POSES as POSES_ZAPPY  # noqa: E402
from zappy_no_video import conferir_criancas, conferir_zappy, falas_do_elenco, linha_da_voz, lotes  # noqa: E402

PREFIXO = 'computacao-arquiteto'
NOME = {'helena': 'Helena', 'dede-arquiteto': 'Dedé', 'debinha-arquiteto': 'Debinha', 'zappy': 'Zappy'}
ELENCO_NOME = {'helena': 'Helena', 'dede-arquiteto': 'Dedé Arquiteto', 'debinha-arquiteto': 'Debinha Arquiteto', 'zappy': 'Zappy'}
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
    return f"{PREFIXO}-a{c['aula']:02d}-p{c['p']:02d}"


def historia(c):
    """A história do momento é a fala do vídeo sem tags; na página, a fala do Zappy, do Dedé e da Debinha vai
    entre aspas. A apresentação do curso (aula 1) não faz parte da situação da atividade."""
    texto = limpa(c['fala'].rsplit('[thoughtful]', 1)[0])
    for _, f in falas_do_elenco(eventos_do_clipe(c)):
        texto = texto.replace(f, f'“{f}”')
    # Na atividade, recupere o caso e a previsão sem antecipar a resposta da discussão.
    return texto.split('Vamos começar? ', 1)[-1].strip()


def eventos_do_clipe(c):
    eventos = []
    for r in c['rows']:
        if r[3]:
            eventos.append({'ancora': r[0], 'alvo': r[2], 'mecanismo': r[3], 'detalhe': r[4].rstrip('.')})
        for gesto in re.findall(r'`([a-z-]+)`', r[9] or ''):
            eventos.append({'ancora': r[0], 'alvo': 'helena', 'pose': gesto, 'expressao': r[5][0][2]})
        for ator, pose, expr in r[5]:
            ev = {'ancora': r[0], 'alvo': ator, 'pose': pose, 'expressao': expr}
            if pose == 'falando' and r[0] in TOM:
                ev['tom'] = TOM[r[0]]
            if r[8] and pose == 'escuta':
                ev['pausaS'] = r[8]
            eventos.append(ev)
    return eventos


problemas = []
_falas = {r[0] for c in CLIPES for r in c['rows'] if any(p == 'falando' for _, p, _ in r[5])}
problemas += [f'TOM sem fala correspondente: {k}' for k in TOM if k not in _falas]
for c in CLIPES:
    f = limpa(c['fala'])
    c['id'] = cid(c)
    c['limpa'] = f
    if len(historia(c)) > 800:
        problemas.append(f"{c['id']}: história com {len(historia(c))} caracteres (a atividade aceita 800)")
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
            # Dedé e Debinha também falam com a própria voz (pose `falando`, como o Zappy).
            permitidas = POSES_ZAPPY if ator == 'zappy' else POSES if ator == 'helena' else POSES | {'falando'}
            if pose not in permitidas or expr not in EXPRS:
                problemas.append(f"{c['id']}: pose ou expressão fora do vocabulário: {ator} {pose} {expr}")
        for gesto in re.findall(r'`([a-z-]+)`', r[9] or ''):
            if gesto not in POSES:
                problemas.append(f"{c['id']}: gesto fora do vocabulário: {gesto}")
        if r[8] and not any(ev[0] == 'helena' and ev[1] == 'escuta' for ev in r[5]):
            problemas.append(f"{c['id']}: pausa sem a Helena em escuta em {a}")
        if r[8] and any(ev[0] == 'zappy' for ev in r[5]):
            problemas.append(f"{c['id']}: o Zappy atua na pausa em {a}: a pausa é da professora")
    clipe = {'elenco': c['elenco'], 'eventos': eventos_do_clipe(c)}
    problemas += [f"{c['id']}: {e}" for e in conferir_zappy(clipe, f) + conferir_criancas(clipe, f)]
    c['dur'] = round(len(f) / 13.5 + sum(r[8] or 0 for r in c['rows']))
    print(c['id'], len(f), 'car', c['dur'], 's', pausas_fala, 'pausas', 'Zappy' if 'zappy' in c['elenco'] else '')
if [c['id'] for c in CLIPES] != [f'{PREFIXO}-a{a:02d}-p{p:02d}' for a in range(1, 16) for p in (1, 2)]:
    problemas.append('os clipes precisam ser os 30 do curso, na ordem')
if problemas:
    print('\n'.join(problemas))
    sys.exit(1)
print(f"total: {sum(c['dur'] for c in CLIPES)} s em {len(CLIPES)} clipes")
if not ESCREVER:
    sys.exit(0)

por_aula = {}
for c in CLIPES:
    por_aula.setdefault(c['aula'], []).append(c)


def frase_na_tela(r):
    img = r[4].rstrip('.')
    if not img.startswith(('Helena', 'Dedé', 'Debinha', 'O Dedé', 'A Debinha', 'O Zappy')):
        img = img[0].lower() + img[1:]
    for nome in ('O Dedé', 'A Debinha', 'O Zappy'):
        if img.startswith(nome):
            img = nome[0].lower() + nome[1:] + img[len(nome):]
    if r[8]:
        img += ', e a cena espera'
    return f'No "{r[0].rstrip(",:;")}", {img}.'


def atuacao(r):
    nota = r[9]
    if r[8] and nota:
        outros = [f'{NOME[a]} `{p}`' for a, p, _ in r[5] if a != 'helena']
        return '; '.join([f'Helena {nota} e fica em `escuta`, boca em repouso', *outros])
    partes = [f'{NOME[a]} `{p}`' for a, p, _ in r[5]]
    if nota and nota.startswith('`'):
        # Gesto da Helena (joinha): vai junto da Helena, que pode não ser a última da lista.
        h = next((k for k, (a, _, _) in enumerate(r[5]) if a == 'helena'), None)
        if h is None:
            partes.insert(0, f'Helena {nota}')
        else:
            partes[h] += f' e {nota}'
        nota = None
    txt = '; '.join(partes)
    if nota:
        txt += f', {nota}'
    if r[8]:
        txt += ', boca em repouso'
    return txt


def ler_manifesto(n):
    return json.loads((CURSO / 'nativo' / f'aula-{n}.manifesto.json').read_text(encoding='utf-8'))


def momentos_de(m):
    return next(b for b in m['blocks'] if b['key'] == 'faca-voce')['content']['activity']['momentos']


# ---------------------------------------------------------------- manifestos
# Só os textos do vídeo: a história e o título de cada momento, a retomada (rever), o título de cada
# seção de vídeo e o título no plannedVideo. A atividade é editada direto nos manifestos.
for n, clipes in por_aula.items():
    arq = CURSO / 'nativo' / f'aula-{n}.manifesto.json'
    m = ler_manifesto(n)
    for j, (mo, c) in enumerate(zip(momentos_de(m), clipes)):
        chave = f'video-{j + 1}'
        video = next(b for b in m['blocks'] if b['key'] == chave)
        secao = next(s for s in m['sections'] if chave in s['blockKeys'])
        cfg = mo['interaction']['config']
        cfg['historia'] = historia(c)
        cfg['titulo'] = c['titulo']
        mo['rever'] = c['rever']
        secao['title'] = c['titulo']
        pv = video['plannedVideo']
        pv = re.sub(r'^Título: [^\n]*\n', f"Título: {c['titulo']}\n", pv, count=1)
        video['plannedVideo'] = pv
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
        m = re.match(rf'([^\n]*)\n\n({PREFIXO}-a\d{{2}}-p\d{{2}})\n\n(.+?)\n\n\*\*Na tela\.\*\* (.+?)\n\n\*\*Faça você\.\*\*.*$', parte, flags=re.S)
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
cenas = {'curso': PREFIXO, 'versao': 1, 'clipes': []}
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
        planos = []
        for i, r in enumerate(c['rows'], 1):
            img = r[4] + (f' **Pausa de {r[8]} s.**' if r[8] else '')
            out.append(f'| {i} | “{r[0]}” | {PLANO[r[1]]} | {img} | {atuacao(r)} | {r[6]} | {r[7]} |')
            pl = {'ancora': r[0], 'plano': r[1]}
            if r[1] in ('proximo', 'detalhe') and r[2] != 'helena':
                pl['alvo'] = r[2]
            planos.append(pl)
        eventos = eventos_do_clipe(c)
        out += linha_da_voz(eventos)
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
# Uma fala por bloco, um arquivo por personagem que fala nos vídeos (zappy_no_video.lotes).
for arquivo, texto in lotes(cenas['clipes']).items():
    (CURSO / 'vozes' / arquivo).write_text(texto, encoding='utf-8', newline='\n')
print('escrito')
