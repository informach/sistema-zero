"""Gerador da produção flat 2D de Pensar também se treina. Uso, na raiz do repositório:

    python docs/aulas-interativas/pais/pensar-tambem-se-treina/producao-flat2d/gerador/gerar.py [--escrever]

Sem --escrever, só confere e mostra tamanho, duração estimada, pausas e quem fala em cada clipe.
Com --escrever, refaz o Na tela de cada clipe nos roteiros, os storyboards, o cenas.json e os lotes de voz
do Zappy, da Debinha e do Dedé. A fala não é gerada aqui: ela mora nos roteiros. Detalhes no README.md desta pasta.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
AQUI = Path(__file__).resolve().parent
PROD = AQUI.parent
CURSO = PROD.parent
RAIZ = CURSO.parents[3]
sys.path.insert(0, str(AQUI))
sys.path.insert(0, str(RAIZ / 'docs/propostas/aulas-animadas-2026-12-21'))
from cenas_dados import CENARIOS, CLIPES, ELENCO_NOME, FACA, NOMES  # noqa: E402
from zappy_no_video import POSES as POSES_ZAPPY  # noqa: E402
from zappy_no_video import conferir_criancas, conferir_zappy, falas_do_elenco, linha_da_voz, lotes, tom  # noqa: E402

BASE = 'pensar-tambem-se-treina-aula-'
ESCREVER = '--escrever' in sys.argv
TAGS = set(json.loads((RAIZ / 'docs/aulas-interativas-tecnico/qa/direcoes-voz.json').read_text(encoding='utf-8')))
PLANO = {'conjunto': 'conjunto', 'medio-da-professora': 'médio da professora', 'proximo': 'próximo',
         'detalhe': 'detalhe', 'comparacao': 'comparação', 'superior': 'superior'}
MECS = {'aparecer', 'contorno-progressivo', 'contar', 'mover', 'copiar', 'separar-e-juntar', 'comparar-lado-a-lado',
        'barra-em-escala-fixa', 'trajeto', 'troca-de-estado', 'lugar-vazio-pulsando'}
POSES = {'repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar',
         'contar-dedos', 'surpresa', 'comemorar'}
EXPRS = {'neutra', 'curiosa', 'duvida', 'descoberta', 'atencao', 'satisfeita'}
ELENCO = {'helena', 'julio', 'debinha-crianca', 'dede-inventor', 'zappy'}
# Para pais (18 anos ou mais), o Zappy no vídeo é raro: a abertura e, no máximo, mais um clipe.
MAX_ZAPPY_NO_CURSO = 2
CLIPE = re.compile(r'^\*\*Clipe:\*\* `([^`]+)`\s*$', re.M)
FALA = re.compile(r'\*\*Fala para ElevenLabs:\*\*\s*\n```text\n([\s\S]*?)\n```')


def limpa(fala):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()


def ler_roteiros():
    """[(aula, id, título da parte, fala com tags)] na ordem dos roteiros."""
    clipes = []
    for n in range(1, 9):
        texto = (CURSO / f'{BASE}{n}.roteiro.md').read_text(encoding='utf-8')
        for parte in re.split(r'^## ', texto, flags=re.M)[1:]:
            titulo = re.sub(r'^Parte \d+\. ', '', parte.split('\n', 1)[0].strip())
            m, f = CLIPE.search(parte), FALA.search(parte)
            clipes.append((n, m.group(1), titulo, f.group(1).strip()))
    return clipes


def eventos(c):
    ev = []
    for r in c['linhas']:
        if r['mec']:
            ev.append({'ancora': r['ancora'], 'alvo': r['alvo'], 'mecanismo': r['mec'], 'detalhe': r['imagem'].rstrip('.')})
        h = {'ancora': r['ancora'], 'alvo': 'helena', 'pose': r['pose'], 'expressao': r['expr']}
        if r['pausa']:
            h['pausaS'] = r['pausa']
        ev.append(h)
        ev += [{'ancora': r['ancora'], 'alvo': a, 'pose': p} for a, p in r['outros']]
        if r['voz']:
            v = {'ancora': r['ancora'], 'alvo': r['voz'], 'pose': 'falando'}
            if r['tom']:
                v['tom'] = r['tom']
            ev.append(v)
    return ev


def atuacao(r):
    if r['pausa']:
        partes = ['Helena `escuta`, boca em repouso']
    elif r['voz']:
        partes = [f"{NOMES[r['voz']]} `falando`", f"Helena `{r['pose']}`, de boca parada"]
    else:
        partes = [f"Helena `{r['pose']}`"]
    return '; '.join(partes + [f'{NOMES[a]} `{p}`' for a, p in r['outros']])


problemas = []
roteiros = ler_roteiros()
ids = [cid for _, cid, _, _ in roteiros]
if ids != list(CLIPES):
    problemas.append(f'os clipes dos dados ({list(CLIPES)}) diferem dos roteiros ({ids})')
zappy_clipes, criancas_por_aula = [], {}
info = {}
for n, cid, titulo, fala in roteiros:
    c = CLIPES.get(cid)
    if not c:
        continue
    f = limpa(fala)
    info[cid] = dict(aula=n, titulo=titulo, fala=fala, limpa=f)
    if '—' in fala or '–' in fala:
        problemas.append(f'{cid}: travessão na fala')
    problemas += [f'{cid}: direção de voz fora da lista da casa {t}' for t in re.findall(r'\[[^\]]*\]', fala) if t not in TAGS or t == '[long pause]']
    fora = set(c['elenco']) - ELENCO
    if fora or 'helena' not in c['elenco']:
        problemas.append(f'{cid}: elenco fora da família do curso ou sem a Helena: {c["elenco"]}')
    if c['cenario'] not in CENARIOS:
        problemas.append(f'{cid}: cenário sem descrição: {c["cenario"]}')
    pecas = set(c['objetos']) | set(c['elenco'])
    pos = -1
    for r in c['linhas']:
        a = r['ancora']
        if f.count(a) != 1:
            problemas.append(f'{cid}: âncora ausente ou repetida na fala: "{a}"')
        elif f.index(a) < pos:
            problemas.append(f'{cid}: âncora fora de ordem: "{a}"')
        else:
            pos = f.index(a)
        if r['plano'] not in PLANO:
            problemas.append(f'{cid}: plano {r["plano"]}')
        if r['mec'] and r['mec'] not in MECS:
            problemas.append(f'{cid}: mecanismo {r["mec"]}')
        if r['alvo'] not in pecas:
            problemas.append(f'{cid}: alvo {r["alvo"]} fora dos objetos e do elenco')
        if r['pose'] not in POSES or r['expr'] not in EXPRS:
            problemas.append(f'{cid}: pose ou expressão da Helena fora do vocabulário: {r["pose"]} {r["expr"]}')
        for ator, pose in r['outros'] + ([(r['voz'], 'falando')] if r['voz'] else []):
            if ator not in c['elenco']:
                problemas.append(f'{cid}: {ator} atua e não está no elenco')
            if ator == 'zappy' and pose not in POSES_ZAPPY:
                problemas.append(f'{cid}: pose do Zappy fora da arte oficial: {pose}')
            if ator != 'zappy' and pose not in POSES | {'falando'}:
                problemas.append(f'{cid}: pose fora do vocabulário: {ator} {pose}')
        if r['pausa'] and (r['outros'] or r['voz']):
            problemas.append(f'{cid}: na pausa "{a}" ninguém se mexe além da Helena em escuta')
        if r['voz']:
            antes = re.search(r'(\[[^\]]*\])\s*' + re.escape(a), fala)
            esperado = tom(a, {'tom': r['tom']}).strip()
            if not antes or antes.group(1) != esperado:
                problemas.append(f'{cid}: a fala "{a}" precisa vir logo depois de {esperado} na voz da Helena')
    pausas = sum(1 for r in c['linhas'] if r['pausa'])
    if pausas == 0 or pausas != fala.count('[short pause]'):
        problemas.append(f'{cid}: {fala.count("[short pause]")} [short pause] na fala e {pausas} pausas no storyboard')
    clipe = {'elenco': c['elenco'], 'eventos': eventos(c)}
    problemas += [f'{cid}: {e}' for e in conferir_zappy(clipe, f) + conferir_criancas(clipe, f)]
    quem = [q for q, _ in falas_do_elenco(clipe['eventos'])]
    if 'zappy' in c['elenco']:
        zappy_clipes.append(cid)
    if any(q != 'zappy' for q in quem):
        criancas_por_aula[n] = criancas_por_aula.get(n, 0) + 1
    c['dur'] = round(len(f) / 13.5 + sum(r['pausa'] or 0 for r in c['linhas']))
    print(cid, len(f), 'car', c['dur'], 's', pausas, 'pausas', ' '.join(quem))
if 'video-a1-abertura' not in zappy_clipes or len(zappy_clipes) > MAX_ZAPPY_NO_CURSO:
    problemas.append(f'o Zappy entra na abertura e, para adultos, em no máximo {MAX_ZAPPY_NO_CURSO} clipes: {zappy_clipes}')
problemas += [f'aula {a}: a Debinha ou o Dedé falam em {v} clipes; no máximo um por aula' for a, v in criancas_por_aula.items() if v > 1]
if problemas:
    print('\n'.join(problemas))
    sys.exit(1)
print(f"total: {sum(c['dur'] for c in CLIPES.values())} s em {len(CLIPES)} clipes")
if not ESCREVER:
    sys.exit(0)


def na_tela(cid, c):
    frases = []
    for r in c['linhas']:
        img = r['imagem'].rstrip('.')
        img = img[0].lower() + img[1:] if not img.startswith(tuple(NOMES.values()) + ('Captura',)) else img
        if r['pausa']:
            img += f', e a cena espera {r["pausa"]} s'
        frases.append(f'No "{r["ancora"].rstrip(",:;")}", {img}.')
    n = info[cid]['aula']
    return ' '.join(frases) + f' Plano a plano em [aula-{n}.storyboard.md](producao-flat2d/aula-{n}.storyboard.md).'


# ---------------------------------------------------------------- Na tela dos roteiros
for n in range(1, 9):
    arq = CURSO / f'{BASE}{n}.roteiro.md'
    texto = arq.read_text(encoding='utf-8')
    partes = re.split(r'(?=^\*\*Clipe:\*\* )', texto, flags=re.M)
    novas = [partes[0]]
    for p in partes[1:]:
        cid = CLIPE.search(p).group(1)
        novas.append(re.sub(r'^\*\*Na tela:\*\* .*$', lambda _: '**Na tela:** ' + na_tela(cid, CLIPES[cid]), p, count=1, flags=re.M))
    arq.write_text(''.join(novas), encoding='utf-8', newline='\n')

# ---------------------------------------------------------------- storyboards e cenas.json
modulos = (CURSO / 'modulos.md').read_text(encoding='utf-8')
objetivos = {int(a): (t, o) for a, t, o in re.findall(r'^### \[Aula (\d+) · ([^\]]+)\]\([^)]+\)\n\n(.+)$', modulos, flags=re.M)}
cenas = {'curso': 'pensar-tambem-se-treina', 'versao': 1, 'clipes': []}
for n in range(1, 9):
    titulo_aula, objetivo = objetivos[n]
    out = [f'# Aula {n} · {titulo_aula}', '',
           *(['Quando a Helena começar a falar, mostrar a [identificação em duas linhas](../../../../../art/aulas/estudio/identificacao-pais-helena.svg) por cinco segundos. Na primeira linha, “Helena Oliveira”. Na segunda, “Educadora e engenheira de software”. Deixar a faixa das legendas livre e manter a fala original.', ''] if n == 1 else []),
           f'Objetivo observável: {objetivo} · Faça você em casa: {FACA[n]}', '',
           f'Fala: [roteiro da aula](../{BASE}{n}.roteiro.md). Voz da professora: [{BASE}{n}.elevenlabs.txt](../{BASE}{n}.elevenlabs.txt). '
           'Guia de Perfis e BNCC dos filhos: [ALINHAMENTO.md](ALINHAMENTO.md). Acervo e poses: [README](README.md).', '']
    for cid, c in CLIPES.items():
        i = info[cid]
        if i['aula'] != n:
            continue
        elenco = ', '.join(ELENCO_NOME[e] for e in c['elenco'])
        out += [f"## Clipe {cid} · {i['titulo']}", '',
                f"Duração estimada: {c['dur']} s (pela fala, com as pausas) · Elenco: {elenco} · Cenário: `{c['cenario']}` ({CENARIOS[c['cenario']]})", '',
                '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
                '| --- | --- | --- | --- | --- | --- | --- |']
        planos, ultimo = [], None
        for k, r in enumerate(c['linhas'], 1):
            img = r['imagem'] + (f" **Pausa de {r['pausa']} s.**" if r['pausa'] else '')
            out.append(f"| {k} | “{r['ancora']}” | {PLANO[r['plano']]} | {img} | {atuacao(r)} | {r['fica']} | {r['funcao']} |")
            alvo = r['alvo'] if r['plano'] in ('proximo', 'detalhe') and r['alvo'] != 'helena' else None
            if (r['plano'], alvo) != ultimo:
                pl = {'ancora': r['ancora'], 'plano': r['plano']}
                if alvo:
                    pl['alvo'] = alvo
                planos.append(pl)
                ultimo = (r['plano'], alvo)
        ev = eventos(c)
        pausas = [r['pausa'] for r in c['linhas'] if r['pausa']]
        out += linha_da_voz(ev)
        out += ['', f'**Pausas de participação:** {len(pausas)}, somando {sum(pausas)} s. A imagem fica parada, a Helena fica em `escuta` com a boca em repouso, ninguém se mexe, nenhum som toca e nada se revela antes do fim.',
                '', f"**Termina em:** {c['termina']}.", '',
                f"**Acervo usado:** {', '.join(f'`{e}`' for e in c['elenco'])}; cenário `{c['cenario']}`; objetos {', '.join(f'`{o}`' for o in c['objetos'])}.", '']
        cenas['clipes'].append({'clipe': cid, 'aula': n, 'titulo': i['titulo'], 'duracaoEstimadaS': c['dur'],
                                'elenco': c['elenco'], 'cenario': c['cenario'], 'objetos': c['objetos'],
                                'planos': planos, 'eventos': ev, 'terminaEm': c['termina']})
    (PROD / f'aula-{n}.storyboard.md').write_text('\n'.join(out).rstrip('\n') + '\n', encoding='utf-8', newline='\n')
(PROD / 'cenas.json').write_text(json.dumps(cenas, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
(CURSO / 'vozes').mkdir(exist_ok=True)
for arquivo, texto in lotes(cenas['clipes']).items():
    (CURSO / 'vozes' / arquivo).write_text(texto, encoding='utf-8', newline='\n')
biome = RAIZ / 'node_modules/.bin' / ('biome.exe' if sys.platform == 'win32' else 'biome')
if not biome.exists():
    biome = RAIZ / 'node_modules/.bin/biome'
if biome.exists():
    subprocess.run([str(biome), 'format', '--write', (PROD / 'cenas.json').relative_to(RAIZ).as_posix()],
                   cwd=RAIZ, check=True, capture_output=True, shell=sys.platform == 'win32')
print('escrito')
