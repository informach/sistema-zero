import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, str(Path(__file__).parent))
from dados import CLIPES, FACA, JUNTO, TOM  # noqa: E402

REPO = Path(__file__).resolve().parents[6]
CURSO = REPO / 'docs/aulas-interativas/explorador/computacao'
PROD = CURSO / 'producao-flat2d'
ESCREVER = '--escrever' in sys.argv
sys.path.insert(0, str(REPO / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import POSES as POSES_ZAPPY  # noqa: E402
from zappy_no_video import conferir_criancas, conferir_zappy, falas_do_elenco, linha_da_voz, lotes  # noqa: E402

NOME = {'helena': 'Helena', 'dede-crianca': 'Dedé', 'debinha-crianca': 'Debinha', 'zappy': 'Zappy'}
ELENCO_NOME = {'helena': 'Helena', 'dede-crianca': 'Dedé criança', 'debinha-crianca': 'Debinha criança', 'zappy': 'Zappy'}
PLANO = {'conjunto': 'conjunto', 'medio-da-professora': 'médio da professora', 'proximo': 'próximo',
         'detalhe': 'detalhe', 'comparacao': 'comparação', 'superior': 'superior'}
MECS = {'aparecer', 'contorno-progressivo', 'contar', 'mover', 'copiar', 'separar-e-juntar',
        'comparar-lado-a-lado', 'barra-em-escala-fixa', 'trajeto', 'troca-de-estado', 'lugar-vazio-pulsando'}


def limpa(fala):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()


def cid(c):
    return f"computacao-explorador-a{c['aula']:02d}-p{c['p']:02d}"


# Intervalos de reprodução inseridos na montagem, sem mudar a locução.
ESCUTA_DE_SOM = {'Escute as palmas da festa!': 1.6, 'Agora ouça o canto do sabiá!': 1.4}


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
                if r[0] in JUNTO:
                    ev['junto'] = True
            if pose == 'escuta' and r[0] in ESCUTA_DE_SOM:
                ev.update(pausaS=ESCUTA_DE_SOM[r[0]], junto=True)
            eventos.append(ev)
        if r[8] and r[0] in JUNTO:
            eventos += [{'ancora': r[0], 'alvo': a, 'pose': JUNTO[r[0]], 'expressao': 'duvida' if JUNTO[r[0]] == 'pensar' else 'satisfeita', 'junto': True}
                        for a in c['elenco'] if a in ('dede-crianca', 'debinha-crianca')]
    return eventos


def historia(c):
    """A história do momento é a fala sem tags; na página, a fala do Zappy, do Dedé e da Debinha vai entre aspas.
    A apresentação do curso (aula 1) não faz parte da situação da atividade."""
    texto = c['limpa']
    for _, f in falas_do_elenco(eventos_do_clipe(c)):
        texto = texto.replace(f, f'“{f}”')
    return texto.split('Vamos começar? ', 1)[-1]


problemas = []
_falas = {r[0] for c in CLIPES for r in c['rows'] if any(p == 'falando' for _, p, _ in r[5])}
problemas += [f'TOM sem fala correspondente: {k}' for k in TOM if k not in _falas]
problemas += [f'JUNTO sem pausa correspondente: {k}' for k in JUNTO if k not in {r[0] for c in CLIPES for r in c['rows'] if r[8]}]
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
        for ator, pose, _ in r[5]:
            if ator not in c['elenco']:
                problemas.append(f"{c['id']}: {ator} fora do elenco")
            if ator == 'zappy' and pose not in POSES_ZAPPY:
                problemas.append(f"{c['id']}: pose do Zappy fora da arte oficial: {pose}")
        if r[8] and not any(ev[1] == 'escuta' for ev in r[5]):
            problemas.append(f"{c['id']}: pausa sem escuta em {a}")
        if r[8] and any(ev[0] == 'zappy' for ev in r[5]):
            problemas.append(f"{c['id']}: o Zappy atua na pausa em {a}: a pausa é da professora")
    clipe = {'elenco': c['elenco'], 'eventos': eventos_do_clipe(c)}
    problemas += [f"{c['id']}: {e}" for e in conferir_zappy(clipe, f) + conferir_criancas(clipe, f)]
    c['dur'] = round(len(f) / 13.5 + sum(r[8] or 0 for r in c['rows']))
    print(c['id'], len(f), 'car', c['dur'], 's', pausas_fala, 'pausas')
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
    if not img.startswith(('Helena', 'Dedé', 'Debinha', 'O Dedé', 'A Debinha', 'O Zappy')):
        img = img[0].lower() + img[1:]
    for nome in ('O Dedé', 'A Debinha', 'O Zappy'):
        if img.startswith(nome):
            img = nome[0].lower() + nome[1:] + img[len(nome):]
    if r[8]:
        img += ', e a cena espera'
    return f'No "{r[0].rstrip(",:;")}", {img}.'


def atuacao(c, r):
    txt = atuacao_da_linha(r)
    quem = [NOME[a] for a in c['elenco'] if a in ('dede-crianca', 'debinha-crianca')]
    if r[8] and r[0] in JUNTO and quem:
        txt += f"; {' e '.join(quem)} `{JUNTO[r[0]]}`, junto com a criança" + (', de mãos fechadas até a resposta' if JUNTO[r[0]] == 'pensar' else '')
    return txt


def atuacao_da_linha(r):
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


# ---------------------------------------------------------------- roteiros
for n, clipes in por_aula.items():
    arq = CURSO / 'roteiros' / f'aula-{n}.md'
    texto = arq.read_text(encoding='utf-8')
    partes = re.split(r'^## ', texto, flags=re.M)
    cab = partes[0]
    novas = [cab]
    k = 0
    for parte in partes[1:]:
        m = re.match(r'([^\n]*)\n\n(computacao-explorador-a\d{2}-p\d{2})\n\n(.+?)\n\n\*\*Na tela\.\*\* (.+?)\n\n(\*\*Faça você\.\*\*.*)$', parte, flags=re.S)
        if not m:
            novas.append('## ' + parte)
            continue
        c = clipes[k]
        k += 1
        assert m.group(2) == c['id'], (m.group(2), c['id'])
        # Faça você e Pistas vêm do manifesto (o pedido e as pistas do momento deste clipe).
        it = json.loads((CURSO / 'nativo' / f'aula-{n}.manifesto.json').read_text(encoding='utf-8'))[
            'blocks'][-1]['content']['activity']['momentos'][k - 1]['interaction']
        faca = re.sub(r'^\*\*Faça você\.\*\* .*$', lambda _: f"**Faça você.** {it['prompt']}", m.group(5), count=1, flags=re.M)
        faca = re.sub(r'^\*\*Pistas\.\*\* .*$', lambda _: f"**Pistas.** {' '.join(it['hints'])}", faca, count=1, flags=re.M)
        natela = ' '.join(frase_na_tela(r) for r in c['rows'])
        natela += f' Plano a plano em [aula-{n}.storyboard.md](../producao-flat2d/aula-{n}.storyboard.md).'
        novas.append(f"## {c['titulo']}\n\n{c['id']}\n\n{c['fala']}\n\n**Na tela.** {natela}\n\n{faca}")
    assert k == len(clipes)
    arq.write_text(''.join(novas), encoding='utf-8', newline='\n')

# ---------------------------------------------------------------- manifestos
zappy = []
for n, clipes in por_aula.items():
    arq = CURSO / 'nativo' / f'aula-{n}.manifesto.json'
    texto = arq.read_text(encoding='utf-8')
    m = json.loads(texto)
    momentos = m['blocks'][-1]['content']['activity']['momentos']
    for j, (mo, c) in enumerate(zip(momentos, clipes)):
        cfg = mo['interaction']['config']
        enc = lambda s: json.dumps(s, ensure_ascii=False)  # noqa: E731
        trocas = [
            (f'"historia": {enc(cfg["historia"])}', f'"historia": {enc(historia(c))}'),
            (f'"titulo": {enc(cfg["titulo"])}', f'"titulo": {enc(c["titulo"])}'),
            (f'"rever": {enc(mo["rever"])}', f'"rever": {enc(c["rever"])}'),
            (f'"title": {enc(m["sections"][j]["title"])}', f'"title": {enc(c["titulo"])}'),
        ]
        pv = m['blocks'][j]['plannedVideo']
        trocas.append((enc(pv), enc(pv.replace(f'Título: {cfg["titulo"]}\n', f'Título: {c["titulo"]}\n', 1))))
        for velho, novo in trocas:
            if velho == novo:
                continue
            assert texto.count(velho) == 1, (arq.name, velho[:60], texto.count(velho))
            texto = texto.replace(velho, novo)
    arq.write_text(texto, encoding='utf-8', newline='\n')
    m = json.loads(texto)
    for mo in m['blocks'][-1]['content']['activity']['momentos']:
        i = mo['interaction']
        cfg, sol = i['config'], i['solution']
        zappy += [cfg['historia'], i['prompt'], *i['hints'], mo['rever']]
        if cfg.get('depois'):
            zappy.append(cfg['depois'])
        zappy += [sol['ajuste'], sol['tente'], sol['explanation']]

# ---------------------------------------------------------------- vozes
(CURSO / 'vozes' / 'aulas-explorador.elevenlabs.txt').write_text(
    '\n\n[long pause]\n\n'.join(c['fala'] for c in CLIPES) + '\n', encoding='utf-8', newline='\n')
(CURSO / 'vozes' / 'zappy-atividades.elevenlabs.txt').write_text(
    '\n\n'.join(zappy) + '\n', encoding='utf-8', newline='\n')

# ---------------------------------------------------------------- storyboards e cenas.json
PROD.mkdir(exist_ok=True)
cenas = {'curso': 'computacao-explorador', 'versao': 1, 'clipes': []}
for n, clipes in por_aula.items():
    mf = json.loads((CURSO / 'nativo' / f'aula-{n}.manifesto.json').read_text(encoding='utf-8'))
    roteiro = (CURSO / 'roteiros' / f'aula-{n}.md').read_text(encoding='utf-8')
    linhas_r = roteiro.split('\n')
    objetivo = linhas_r[2].strip()
    bncc = linhas_r[4].strip()
    out = [f"# Aula {n} · {mf['title']}", '',
           f'Objetivo observável: {objetivo} · BNCC: {bncc} · Faça você: {FACA[n]}', '',
           f'Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-{n}.md). Voz da professora: [aulas-explorador.elevenlabs.txt](../vozes/aulas-explorador.elevenlabs.txt). Acervo e poses: [README](README.md).', '']
    for c in clipes:
        elenco = ', '.join(ELENCO_NOME[e] for e in c['elenco'])
        out += [f"## Clipe {c['id']} · {c['titulo']}", '',
                f"Duração estimada: {c['dur']} s (pela fala) · Elenco: {elenco} · Cenário: `{c['cenario']}`", '',
                '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
                '| --- | --- | --- | --- | --- | --- | --- |']
        planos = []
        for i, r in enumerate(c['rows'], 1):
            img = r[4] + (f' **Pausa de {r[8]} s.**' if r[8] else '')
            out.append(f'| {i} | “{r[0]}” | {PLANO[r[1]]} | {img} | {atuacao(c, r)} | {r[6]} | {r[7]} |')
            pl = {'ancora': r[0], 'plano': r[1]}
            if r[1] in ('proximo', 'detalhe') and r[2] not in ('helena',):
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
