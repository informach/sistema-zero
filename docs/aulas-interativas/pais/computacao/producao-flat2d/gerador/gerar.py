"""Gerador da camada da família de "Pensamento computacional em família". Uso, na raiz do repositório:

    python docs/aulas-interativas/pais/computacao/producao-flat2d/gerador/gerar.py [--escrever]

Sem --escrever, só confere e mostra tamanho, duração estimada, pausas e quem fala em cada clipe.
Com --escrever, escreve os storyboards, o cenas.json, os lotes de voz e o familia.json, que o gerador das
formações (docs/aulas-interativas-tecnico/computacao-adultos/gerar.py) usa na segunda parte de cada aula.
Detalhes no README.md desta pasta.
"""

import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, str(Path(__file__).parent))
from cenas_01_07 import CENAS as C1  # noqa: E402
from cenas_08_14 import CENAS as C2  # noqa: E402
from cenas_15_21 import CENAS as C3  # noqa: E402
from familia import AULAS, TOM  # noqa: E402

REPO = Path(__file__).resolve().parents[6]
CURSO = REPO / 'docs/aulas-interativas/pais/computacao'
PROD = CURSO / 'producao-flat2d'
REALIZADOR = REPO / 'docs/aulas-interativas/realizador/computacao'
ESCREVER = '--escrever' in sys.argv
sys.path.insert(0, str(REPO / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import conferir_criancas, conferir_zappy, falas_do_elenco, linha_da_voz, lotes, tom  # noqa: E402

PREFIXO = 'computacao-realizador-responsaveis'
H, J, B, D = 'helena', 'julio', 'debinha-crianca', 'dede-inventor'
ELENCO = {H, J, B, D}
NOME = {H: 'Helena', J: 'Júlio', B: 'Debinha', D: 'Dedé'}
ELENCO_NOME = {H: 'Helena (mãe)', J: 'Júlio (pai)', B: 'Debinha criança, 8 anos', D: 'Dedé Inventor, 12 anos'}
TAGS = set(json.loads((REPO / 'docs/aulas-interativas-tecnico/qa/direcoes-voz.json').read_text(encoding='utf-8'))) - {'[long pause]'}
PLANO = {'conjunto': 'conjunto', 'medio-da-professora': 'médio da professora', 'proximo': 'próximo',
         'detalhe': 'detalhe', 'comparacao': 'comparação', 'superior': 'superior'}
MECS = {'aparecer', 'contorno-progressivo', 'contar', 'mover', 'copiar', 'separar-e-juntar',
        'comparar-lado-a-lado', 'barra-em-escala-fixa', 'trajeto', 'troca-de-estado', 'lugar-vazio-pulsando'}
POSES = {'repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar',
         'contar-dedos', 'surpresa', 'comemorar', 'joinha-cima', 'joinha-baixo'}
EXPRS = {'neutra', 'curiosa', 'duvida', 'descoberta', 'atencao', 'satisfeita'}
# O "nós" de sala de aula (DIRETRIZES-PEDAGOGICAS.md); "a gente" e "aqui em casa" são a voz da mãe.
NOS = re.compile(r'\b(nosso|nossa|nossos|nossas|precisamos|podemos|vamos)\b', re.I)
# "Pais" não aparece na tela nem na fala: quem faz o curso pode ser avó, tio, padrasto ou responsável.
PAIS = re.compile(r'\bpais\b', re.I)
CENAS = {**C1, **C2, **C3}


def limpa(fala):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()


def cid(aula, p):
    return f'{PREFIXO}-a{aula:02d}-p{p:02d}'


def eventos_do_clipe(c):
    eventos = []
    for r in c['rows']:
        if r[3]:
            eventos.append({'ancora': r[0], 'alvo': r[2], 'mecanismo': r[3], 'detalhe': r[4].rstrip('.')})
        for ator, pose, expr in r[5]:
            ev = {'ancora': r[0], 'alvo': ator, 'pose': pose, 'expressao': expr}
            if pose == 'falando' and r[0] in TOM:
                ev['tom'] = TOM[r[0]]
            if r[8] and pose == 'escuta':
                ev['pausaS'] = r[8]
            eventos.append(ev)
    return eventos


def caso_em_linha(a):
    """A linha do caso no formato do gerador das formações (14 campos)."""
    k = a['caso']
    linha = [a['nome'], k['situacao']]
    for texto, efeito in k['intervencoes']:
        linha += [texto, efeito]
    return linha + [k['pergunta'], k['certa'], *k['erradas'], k['explicacao'], a['sem_tela']]


problemas = []
clipes = []
if [a['aula'] for a in AULAS] != list(range(1, 22)):
    problemas.append('familia.py precisa ter as 21 aulas, na ordem')
if sorted(CENAS) != [(n, p) for n in range(1, 22) for p in (1, 2)]:
    problemas.append(f'as cenas precisam cobrir os 42 clipes; faltam {sorted(set((n, p) for n in range(1, 22) for p in (1, 2)) - set(CENAS))}')
_falas = set()
for a in AULAS:
    n = a['aula']
    textos = [a['nome'], *(a['familia'] if isinstance(a['familia'], tuple) else [a['familia']]), a['pista'], a['sem_tela'], *caso_em_linha(a)]
    for t in textos:
        if '—' in t or '–' in t or '|' in t or '\n' in t:
            problemas.append(f'aula {n}: travessão, barra vertical ou quebra de linha em "{t[:50]}"')
        if NOS.search(t) or PAIS.search(t):
            problemas.append(f'aula {n}: "nós" de sala de aula ou "pais" em "{t[:60]}"')
    if n <= 15 and (not isinstance(a['familia'], tuple) or not a['familia'][0].startswith('Com crianças de 5 a 10 anos')
                    or not a['familia'][1].startswith('Com quem tem de 11 a 17 anos')):
        problemas.append(f'aula {n}: o Em família das aulas 1 a 15 tem um parágrafo para 5 a 10 anos e outro para 11 a 17')
    k = a['caso']
    if len({k['certa'], *k['erradas']}) != 3 or len(k['intervencoes']) != 3:
        problemas.append(f'aula {n}: o caso precisa de três intervenções e de três respostas diferentes')
    vozes_na_aula = 0
    for c in a['clipes']:
        c['aula'] = n
        c['id'] = cid(n, c['p'])
        c.update(CENAS.get((n, c['p']), {}))
        f = limpa(c['fala'])
        c['limpa'] = f
        if not c.get('rows'):
            problemas.append(f"{c['id']}: sem cena (cenas_*.py)")
            continue
        if '—' in c['fala'] or '–' in c['fala']:
            problemas.append(f"{c['id']}: travessão")
        problemas += [f"{c['id']}: tag fora da lista da casa {t}" for t in re.findall(r'\[[^\]]*\]', c['fala']) if t not in TAGS]
        if NOS.search(f) or PAIS.search(f):
            problemas.append(f"{c['id']}: \"nós\" de sala de aula ou \"pais\" na fala")
        # O vídeo explica e passa a vez: nunca diz a resposta nem conta a situação da prática.
        for proibido in (k['certa'], k['situacao'], *[t for t, _ in k['intervencoes']]):
            # Respostas de uma ou duas palavras ("Duas.") aparecem em qualquer fala; conferem-se as frases.
            if len(proibido.split()) >= 3 and proibido.rstrip('.?').lower() in f.lower():
                problemas.append(f"{c['id']}: a fala entrega a prática (\"{proibido}\")")
        fim = re.split(r'(?<=[.?!])\s+', f)[-1]
        if n <= 15 and c['p'] == 1 and not fim.startswith('No próximo vídeo'):
            problemas.append(f"{c['id']}: o vídeo com a Debinha termina apontando o vídeo do Dedé")
        if n > 15 and c['p'] == 1 and not fim.startswith('Agora experimente:'):
            problemas.append(f"{c['id']}: o primeiro vídeo das aulas 16 a 21 termina convidando para a experiência")
        if c['p'] == 2 and not fim.startswith('Agora é a sua vez: escolha como'):
            problemas.append(f"{c['id']}: o segundo vídeo termina convidando para a situação para discutir")
        for r in c['rows']:
            if any(p == 'falando' for _, p, _ in r[5]):
                _falas.add(r[0])
                antes = re.search(r'(\[[^\]]*\])\s*' + re.escape(r[0]), c['fala'])
                esperado = tom(r[0], {'tom': TOM.get(r[0])}).strip()
                if not antes or antes.group(1) != esperado:
                    problemas.append(f"{c['id']}: a fala \"{r[0]}\" precisa vir depois de {esperado} na voz da Helena")
        pausas_fala = c['fala'].count('[short pause]')
        pausas = [r[8] for r in c['rows'] if r[8]]
        if pausas_fala != len(pausas) or pausas != [4, 7]:
            problemas.append(f"{c['id']}: {pausas_fala} [short pause] na fala e pausas {pausas} no storyboard (o contrato do curso é 4 s e 7 s)")
        elenco = c.get('elenco', [])
        if not set(elenco) <= ELENCO or H not in elenco:
            problemas.append(f"{c['id']}: elenco fora da família do curso: {elenco}")
        if n <= 15 and (B if c['p'] == 1 else D) not in elenco:
            problemas.append(f"{c['id']}: {'a Debinha' if c['p'] == 1 else 'o Dedé'} precisa estar no elenco")
        vistos, pos = set(), -1
        for r in c['rows']:
            if len(r) != 9:
                problemas.append(f"{c['id']}: linha com {len(r)} campos: {r[0]}")
                continue
            ancora = r[0]
            if ancora not in f:
                problemas.append(f"{c['id']}: âncora ausente: {ancora}")
            elif f.count(ancora) > 1:
                problemas.append(f"{c['id']}: âncora repetida na fala: {ancora}")
            else:
                if f.index(ancora) < pos:
                    problemas.append(f"{c['id']}: âncora fora de ordem: {ancora}")
                pos = f.index(ancora)
            if ancora in vistos:
                problemas.append(f"{c['id']}: âncora duplicada: {ancora}")
            vistos.add(ancora)
            if r[1] not in PLANO:
                problemas.append(f"{c['id']}: plano {r[1]}")
            if r[3] and r[3] not in MECS:
                problemas.append(f"{c['id']}: mecanismo {r[3]}")
            if r[2] not in set(c['objetos']) | set(elenco):
                problemas.append(f"{c['id']}: alvo {r[2]} fora dos objetos e do elenco")
            for ator, pose, expr in r[5]:
                if ator not in elenco:
                    problemas.append(f"{c['id']}: {ator} fora do elenco")
                if pose not in POSES | ({'falando'} if ator in (B, D) else set()) or expr not in EXPRS:
                    problemas.append(f"{c['id']}: pose ou expressão fora do vocabulário: {ator} {pose} {expr}")
            if r[8] and not any(ev[0] == H and ev[1] == 'escuta' for ev in r[5]):
                problemas.append(f"{c['id']}: pausa sem a Helena em escuta em {ancora}")
            if r[8] and any(ev[1] not in ('escuta', 'pensar', 'repouso') for ev in r[5]):
                problemas.append(f"{c['id']}: alguém se mexe na pausa em {ancora}")
        clipe = {'elenco': elenco, 'eventos': eventos_do_clipe(c)}
        problemas += [f"{c['id']}: {e}" for e in conferir_zappy(clipe, f) + conferir_criancas(clipe, f)]
        if 'zappy' in elenco:
            problemas.append(f"{c['id']}: o Zappy fica nas atividades e nos vídeos do Realizador; a camada da família não o usa")
        vozes = [q for q, _ in falas_do_elenco(clipe['eventos'])]
        vozes_na_aula += bool(vozes)
        c['dur'] = round(len(f) / 13.5 + sum(pausas))
        c['vozes'] = vozes
        clipes.append(c)
        print(c['id'], len(f), 'car', c['dur'], 's', ' '.join(vozes))
    if vozes_na_aula > 1:
        problemas.append(f'aula {n}: a Debinha ou o Dedé falam em mais de um clipe da aula')
problemas += [f'TOM sem fala correspondente: {k}' for k in TOM if k not in _falas]
if problemas:
    print('\n'.join(problemas))
    sys.exit(1)
print(f"total: {sum(c['dur'] for c in clipes)} s em {len(clipes)} clipes")
if not ESCREVER:
    sys.exit(0)


def frase(r):
    img = r[4].rstrip('.')
    return img + (f'. **Pausa de {r[8]} s.**' if r[8] else '.')


def atuacao(r):
    partes = [f'{NOME[a]} `{p}`' for a, p, _ in r[5]]
    txt = '; '.join(partes)
    if r[8]:
        txt += ', boca em repouso, ninguém se mexe'
    return txt


referencias = json.loads((CURSO / 'nativo/referencias-bncc.json').read_text(encoding='utf-8'))
cenas = {'curso': PREFIXO, 'versao': 1, 'clipes': []}
familia_json = {}
for a in AULAS:
    n = a['aula']
    codigos = ', '.join(x['code'] for x in referencias[f'{PREFIXO}-aula-{n}'])
    k = a['caso']
    if n <= 15:
        parte1 = (f'**Parte 1, entender a ideia:** os dois vídeos da Computação do Realizador, sem nenhuma mudança '
                  f'(`computacao-realizador-a{n:02d}-p01` e `computacao-realizador-a{n:02d}-p02`, '
                  f'[storyboard](../../../realizador/computacao/producao-flat2d/aula-{n}.storyboard.md)), a leitura e o Faça você da Oficina do Bairro.')
        parte2 = '**Parte 2, em família:** o clipe com a Debinha (crianças de 5 a 10 anos), o clipe com o Dedé (de 11 a 17), o texto Em família, a situação para discutir e a proposta sem tela.'
    else:
        parte1 = '**Parte 1:** o primeiro clipe abaixo, a leitura e a experiência da faixa.'
        parte2 = '**Parte 2, em família:** o segundo clipe, o texto Em família, a situação para discutir e a proposta sem tela.'
    out = [f"# Aula {n} · {a['nome']}", '',
           *(['Na primeira fala da Helena no trecho exclusivo dos pais, depois dos dois vídeos compartilhados, mostrar a [identificação em duas linhas](../../../../../art/aulas/estudio/identificacao-pais-helena.svg) por cinco segundos. Na primeira linha, “Helena Oliveira”. Na segunda, “Educadora e engenheira de software”. Deixar a faixa das legendas livre e manter a fala original.', ''] if n == 1 else []),
           parte1, '', parte2, '',
           f"BNCC Computação: {codigos} · Situação para discutir: {k['situacao']} · Sem tela: {a['sem_tela']}", '',
           'Fala e voz: [aulas-familia.elevenlabs.txt](../vozes/aulas-familia.elevenlabs.txt). Acervo, poses e regras de cena: [README](README.md). Por que o curso é assim: [REVIEW](REVIEW.md).', '']
    for c in a['clipes']:
        elenco = ', '.join(ELENCO_NOME[e] for e in c['elenco'])
        out += [f"## Clipe {c['id']} · {c['titulo']}", '',
                f"Duração estimada: {c['dur']} s (pela fala) · Elenco: {elenco} · Cenário: `{c['cenario']}`", '',
                '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
                '| --- | --- | --- | --- | --- | --- | --- |']
        planos = []
        for i, r in enumerate(c['rows'], 1):
            out.append(f'| {i} | “{r[0]}” | {PLANO[r[1]]} | {frase(r)} | {atuacao(r)} | {r[6]} | {r[7]} |')
            pl = {'ancora': r[0], 'plano': r[1]}
            if r[1] in ('proximo', 'detalhe') and r[2] != H:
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
    familia_json[str(n)] = {
        'nome': a['nome'],
        'familia': list(a['familia']) if isinstance(a['familia'], tuple) else [a['familia']],
        'caso': caso_em_linha(a),
        'pista': a['pista'],
        'clipes': [{'clipe': c['id'], 'titulo': c['titulo'], 'fala': c['limpa']} for c in a['clipes']],
    }
(PROD / 'cenas.json').write_text(json.dumps(cenas, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
(PROD / 'familia.json').write_text(json.dumps(familia_json, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
(CURSO / 'vozes').mkdir(exist_ok=True)
(CURSO / 'vozes' / 'aulas-familia.elevenlabs.txt').write_text(
    '\n\n[long pause]\n\n'.join(c['fala'] for c in clipes) + '\n', encoding='utf-8', newline='\n')
# Uma fala por bloco, um arquivo por personagem que fala nos vídeos (zappy_no_video.lotes): debinha e dede.
for arquivo, texto in lotes(cenas['clipes']).items():
    (CURSO / 'vozes' / arquivo).write_text(texto, encoding='utf-8', newline='\n')
print('escrito')
