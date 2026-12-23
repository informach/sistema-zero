"""Confere a produção em flat 2D do curso Educação financeira em família (pais e responsáveis).

Uso, na raiz do repositório:
    python docs/aulas-interativas/pais/educacao-financeira/producao-flat2d/conferir.py

Só usa a biblioteca padrão. Confere os 26 clipes próprios do curso (os catorze Em casa das aulas 1 a 14 e os doze
das aulas 15 a 20; os 28 clipes reaproveitados do Realizador têm a conferência dele):
1. roteiros/curso.json tem a Helena como apresentadora, as seis aulas próprias com dois clipes e os catorze Em casa
   em foundationModule.homeParts, na ordem das aulas, e a fala é a de falas.py;
2. a fala do roteiro é a mesma do .elevenlabs.txt e do bloco copiável do .roteiro.md, as tags de voz estão na lista
   da casa (uma por parágrafo), cada fala tem pelo menos 65 palavras, ideia e exemplo para a apostila;
3. o molde da casa: a fala termina em "Nesta semana" e tem uma pergunta com pausa; cada Em casa fala de mais de uma
   idade (das crianças pequenas ou da Debinha, e do adolescente);
4. cenas.json e storyboards: todo clipe uma vez, na aula certa, com âncoras literais, planos, poses e mecanismos do
   vocabulário, pausa da Helena em escuta, último quadro; Debinha e Dedé seguem zappy_no_video.py, no máximo num
   clipe por aula, e os lotes de vozes/ batem; o Júlio não fala; o Zappy não entra nos clipes dos pais;
5. o Na tela cita as mesmas âncoras do cenas.json;
6. nada entrega a resposta das práticas: o Em casa não diz os números dos dois casos do Faça você da aula (os do
   Realizador, em praticas-adultos/fundamentos.txt), e os clipes das aulas 15 a 20 não dizem a resposta dos casos
   de praticas-adultos/responsaveis.txt;
7. a palavra pais não aparece na fala, e nenhum arquivo da produção ou dos roteiros próprios usa travessão ou
   meia-risca.
"""
import json
import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
CURSO = AQUI.parent
RAIZ = CURSO.parents[3]
ROTEIROS = CURSO / 'roteiros'
PRATICAS = RAIZ / 'docs/aulas-interativas-tecnico/educacao-financeira/_producao/praticas-adultos'
TAGS = set(json.loads((RAIZ / 'docs/aulas-interativas-tecnico/qa/direcoes-voz.json').read_text(encoding='utf-8')))
POSES = {'repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar', 'contar-dedos', 'surpresa', 'comemorar', 'falando'}
ELENCO = {'helena', 'julio', 'debinha-crianca', 'dede-inventor', 'dede-visionario'}
MECANISMOS = {'aparecer', 'contorno progressivo', 'contar', 'mover', 'copiar', 'separar e juntar', 'comparar lado a lado',
              'barra em escala fixa', 'trajeto', 'troca de estado', 'lugar vazio pulsando'}
PLANOS = {'conjunto', 'médio', 'próximo', 'detalhe', 'comparação', 'superior'}
TRACOS = (chr(0x2014), chr(0x2013))
TAG = re.compile(r'\[[^\]]+\]')
CHAVE = 'olitef-realizador-responsaveis'

sys.path.insert(0, str(RAIZ / 'docs/propostas/aulas-animadas-2026-12-21'))
sys.path.insert(0, str(AQUI))
import falas as fonte  # noqa: E402
from zappy_no_video import conferir_criancas, conferir_zappy, lotes  # noqa: E402

erros = []
falha = erros.append

# 1. a fonte
curso = json.loads((ROTEIROS / 'curso.json').read_text(encoding='utf-8'))
if curso.get('presenterAvatar') != 'Helena':
    falha('curso.json: a apresentadora é a Helena.')
casa = curso.get('foundationModule', {}).get('homeParts', [])
if [p.get('foundationLesson') for p in casa] != list(range(1, 15)):
    falha('curso.json: foundationModule.homeParts precisa ter o Em casa das aulas 1 a 14, na ordem.')
if len(curso['lessons']) != 6 or any(len(l['parts']) != 2 for l in curso['lessons']):
    falha('curso.json: o módulo próprio tem seis aulas com dois clipes cada.')
falas = {}   # chave: (aula, parte)
for p in casa:
    falas[p['key']] = (p['foundationLesson'], p)
for i, licao in enumerate(curso['lessons'], 15):
    for p in licao['parts']:
        falas[p['key']] = (i, p)
for n, dados in fonte.CASA.items():
    p = falas.get(f'{CHAVE}-casa-a{n:02d}', (0, {}))[1]
    if p.get('script') != '\n\n'.join(t for _, t in dados['falas']):
        falha(f'Em casa {n}: a fala do curso.json não é a de falas.py (rode gerar.py).')
for i, modulo in enumerate(fonte.MODULO, 15):
    for j, dados in enumerate(modulo['partes'], 1):
        p = falas.get(f'{CHAVE}-a{i - 14:02d}-p{j:02d}', (0, {}))[1]
        if p.get('script') != '\n\n'.join(t for _, t in dados['falas']):
            falha(f'aula {i}, clipe {j}: a fala do curso.json não é a de falas.py (rode gerar.py).')

# 2. voz, roteiro e apostila
for chave, (aula, p) in falas.items():
    paragrafos = p['script'].split('\n\n')
    tags = p.get('voiceTags') or []
    if len(tags) != len(paragrafos) or any(t not in TAGS for t in tags):
        falha(f'{chave}: uma direção de voz da lista da casa por parágrafo.')
    if p['audioScript'] != '\n\n'.join(f'{t} {x}' for t, x in zip(tags, paragrafos)):
        falha(f'{chave}: a fala do ElevenLabs não é a fala com as tags (rode gerar.py).')
    if '\n\n'.join(TAG.sub('', x).strip() for x in p['audioScript'].split('\n\n')) != p['script']:
        falha(f'{chave}: a fala do ElevenLabs sem as tags não é o texto da fonte.')
    if len(p['script'].split()) < 65:
        falha(f'{chave}: fala com menos de 65 palavras.')
    for campo in ('takeaway', 'resolvedExample', 'objective', 'title'):
        if not p.get(campo):
            falha(f'{chave}: sem {campo}.')
    if re.search(r'\bpais\b', p['script'], flags=re.I):
        falha(f'{chave}: a fala usa "pais"; fale com você, a família ou quem cuida.')
for base, partes in [(f'{CHAVE}-casa-a{n:02d}', [falas[f'{CHAVE}-casa-a{n:02d}'][1]]) for n in range(1, 15)] + \
                    [(l['key'], l['parts']) for l in curso['lessons']]:
    audios = [p['audioScript'] for p in partes]
    voz = ROTEIROS / f'{base}.elevenlabs.txt'
    if not voz.exists() or voz.read_text(encoding='utf-8') != '\n\n[long pause]\n\n'.join(audios):
        falha(f'{base}.elevenlabs.txt difere da fala do roteiro.')
    md = ROTEIROS / f'{base}.roteiro.md'
    if not md.exists() or re.findall(r'```text\n(.*?)\n```', md.read_text(encoding='utf-8'), flags=re.S) != audios:
        falha(f'{base}.roteiro.md: o bloco copiável difere da fala.')
    edicao = ROTEIROS / f'{base}.edicao.json'
    if not edicao.exists() or [c['clipKey'] for c in json.loads(edicao.read_text(encoding='utf-8'))['clips']] != [p['key'] for p in partes]:
        falha(f'{base}.edicao.json fora dos clipes da aula.')

# 3. o molde: situação, ideia, demonstração, pergunta com pausa e o que fazer nesta semana
for chave, (aula, p) in falas.items():
    if not p['script'].split('\n\n')[-1].startswith('Nesta semana'):
        falha(f'{chave}: a fala termina no que fazer nesta semana.')
    if '?' not in p['script']:
        falha(f'{chave}: falta a pergunta que passa a vez.')
    if '-casa-' in chave and not ('adolescente' in p['script'] and ('cinco ou seis anos' in p['script'] or 'Debinha' in p['script'])):
        falha(f'{chave}: o Em casa leva a ideia a mais de uma idade (os pequenos ou a Debinha, e o adolescente).')

# 4. cenas.json, vozes e storyboards
cenas = json.loads((AQUI / 'cenas.json').read_text(encoding='utf-8'))
for arquivo, texto in lotes(cenas['clipes']).items():
    caminho = CURSO / 'vozes' / arquivo
    if not caminho.exists() or caminho.read_text(encoding='utf-8') != texto:
        falha(f'vozes/{arquivo} difere das falas do cenas.json (rode gerar.py).')
vistos, criancas_por_aula = {}, {}
for clipe in cenas['clipes']:
    chave = clipe['clipe']
    vistos[chave] = vistos.get(chave, 0) + 1
    if chave not in falas:
        falha(f'cenas.json: clipe desconhecido {chave}')
        continue
    aula, p = falas[chave]
    fala = p['script']
    if clipe['aula'] != aula:
        falha(f'cenas.json: {chave} está na aula {clipe["aula"]}, mas a fonte diz {aula}.')
    if not set(clipe['elenco']) <= ELENCO or 'helena' not in clipe['elenco']:
        falha(f'cenas.json: elenco fora do curso em {chave}: {clipe["elenco"]}')
    for problema in conferir_zappy(clipe, fala) + conferir_criancas(clipe, fala):
        falha(f'cenas.json: {chave}: {problema}')
    if not clipe.get('terminaEm', '').strip() or not clipe.get('duracaoEstimadaS', 0) > 0:
        falha(f'cenas.json: {chave} sem último quadro ou duração.')
    for item in clipe['planos'] + clipe['eventos']:
        if item['ancora'] not in fala:
            falha(f'cenas.json: âncora fora da fala em {chave}: "{item["ancora"]}"')
    for plano in clipe['planos']:
        if plano['plano'] not in PLANOS:
            falha(f'cenas.json: plano desconhecido em {chave}: {plano["plano"]}')
    pausas = 0
    for e in clipe['eventos']:
        if e.get('pose') and e['pose'] not in POSES:
            falha(f'cenas.json: pose fora do vocabulário em {chave}: {e["pose"]}')
        if e.get('mecanismo') and e['mecanismo'] not in MECANISMOS:
            falha(f'cenas.json: mecanismo fora do vocabulário em {chave}: {e["mecanismo"]}')
        if e.get('alvo') == 'julio' and e.get('pose') == 'falando':
            falha(f'cenas.json: {chave}: o Júlio é o pai da família e não fala nos vídeos.')
        if e.get('alvo') == 'zappy':
            falha(f'cenas.json: {chave}: o Zappy fica nas atividades; nos clipes dos pais ele não entra.')
        if e.get('pose') == 'falando':
            criancas_por_aula.setdefault(aula, set()).add(chave)
        if 'pausaS' in e:
            pausas += 1
            if e.get('alvo') != 'helena' or e.get('pose') != 'escuta':
                falha(f'cenas.json: na pausa de participação a Helena fica em escuta ({chave}).')
    if not pausas:
        falha(f'cenas.json: {chave} sem pausa de participação.')
    citadas = re.findall(r'No "([^"]+)"', p['screenDirection'])
    if list(dict.fromkeys(e['ancora'] for e in clipe['eventos'])) != citadas:
        falha(f'{chave}: o Na tela não cita as mesmas âncoras do cenas.json (rode gerar.py).')
for aula, clipes in sorted(criancas_por_aula.items()):
    if len(clipes) > 1:
        falha(f'cenas.json: na aula {aula}, a Debinha ou o Dedé falam em {len(clipes)} clipes: no máximo um.')
for chave in falas:
    if vistos.get(chave) != 1:
        falha(f'cenas.json: {chave} aparece {vistos.get(chave, 0)} vezes.')
for n in range(1, 21):
    arquivo = AQUI / f'aula-{n:02d}.storyboard.md'
    if not arquivo.exists():
        falha(f'Falta {arquivo.name}')
        continue
    texto = arquivo.read_text(encoding='utf-8')
    achados = set()
    for secao in re.split(r'^## Clipe ', texto, flags=re.M)[1:]:
        chave = secao.split(' ', 1)[0].strip()
        achados.add(chave)
        if chave not in falas or falas[chave][0] != n:
            falha(f'{arquivo.name}: clipe fora desta aula: {chave}')
            continue
        for linha in [x for x in secao.splitlines() if re.match(r'^\| \d+ \|', x)]:
            ancora = re.search(r'“([^”]+)”', linha.split('|')[2])
            if not ancora or ancora[1] not in falas[chave][1]['script']:
                falha(f'{arquivo.name}: âncora fora da fala em {chave}: {linha[:70]}')
        if 'Pausa de' not in secao or '**Último quadro:**' not in secao:
            falha(f'{arquivo.name}: {chave} sem pausa marcada ou sem último quadro.')
    for chave in {k for k, (a, _) in falas.items() if a == n} - achados:
        falha(f'{arquivo.name}: falta o clipe {chave}')

# 6. nada entrega a resposta das práticas
UNIDADES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze',
            'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove']
DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']
CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos']


def por_extenso(n):
    if n < 20:
        return UNIDADES[n]
    if n < 100:
        return DEZENAS[n // 10] + ('' if n % 10 == 0 else ' e ' + UNIDADES[n % 10])
    if n == 100:
        return 'cem'
    if n < 1000:
        return CENTENAS[n // 100] + ('' if n % 100 == 0 else ' e ' + por_extenso(n % 100))
    mil = 'mil' if n // 1000 == 1 else por_extenso(n // 1000) + ' mil'
    resto = n % 1000
    if not resto:
        return mil
    return mil + (' e ' if resto < 100 or resto % 100 == 0 else ' ') + por_extenso(resto)


def diz_numero(texto, numero):
    """O número por extenso aparece sozinho, e não dentro de outro (cento e vinte não é vinte)."""
    frase = por_extenso(numero)
    palavras = '|'.join(UNIDADES + DEZENAS[2:] + CENTENAS[1:])
    for m in re.finditer(r'(?<!\w)' + re.escape(frase) + r'(?!\w)', texto):
        antes, depois = texto[:m.start()], texto[m.end():]
        if re.search(r'\b(e|mil|cento)\s$', antes) or re.match(r'\s(e\s(' + palavras + r')\b|mil\b)', depois):
            continue
        return True
    return False


def numeros(texto):
    """Inteiros de 20 em diante escritos com algarismos (R$ 1.000, 25%), sem os decimais."""
    return {int(x.replace('.', '')) for x in re.findall(r'(?<!\d)(?<!\d,)\d{1,3}(?:\.\d{3})*(?!\d|,\d|\s?(?:g|kg)\b)', texto) if int(x.replace('.', '')) >= 20}


# Números que o Em casa usa por outro motivo, sem relação com o caso (aula: {número: por quê}).
PERMITIDOS = {
    4: {30: 'o desconto do tênis do Dedé, que mostra a base; o caso pergunta outra coisa (a parte do restante)'},
}
fundamentos = [l for l in (PRATICAS / 'fundamentos.txt').read_text(encoding='utf-8').splitlines() if l and not l.startswith('#')]
for n in range(1, 15):
    chave = f'{CHAVE}-casa-a{n:02d}'
    fala = falas[chave][1]['script']
    guardados = set()
    for linha in fundamentos[(n - 1) * 2:(n - 1) * 2 + 2]:
        pergunta, _, _, _, _, devolutiva = linha.split('|')
        guardados |= numeros(pergunta) | numeros(devolutiva)
    for numero in sorted(guardados - set(PERMITIDOS.get(n, {}))):
        if diz_numero(fala, numero):
            falha(f'{chave}: o Em casa diz "{por_extenso(numero)}", número de um caso do Faça você desta aula.')

# A resposta certa de cada caso das aulas 15 a 20 e o que a entrega por outras palavras.
GUARDADAS = {
    15: ('mover as fichas', 'valor de ninguém'),
    16: ('quanto volta e quando', 'de qual gasto você precisará primeiro'),
    17: ('complete a diferença', 'teto por mês'),
    18: ('cada ficha à sua linha', 'linha do tempo'),
    19: ('quem paga se ninguém mais entrar', 'somar as parcelas'),
    20: ('marcar itens', 'data de revisão'),
}
responsaveis = [l for l in (PRATICAS / 'responsaveis.txt').read_text(encoding='utf-8').splitlines() if l and not l.startswith('#')]
for i, licao in enumerate(curso['lessons'], 15):
    texto = ' '.join(p['script'] for p in licao['parts']).casefold()
    casos = responsaveis[(i - 15) * 2:(i - 15) * 2 + 2]
    for termo in [c.split('|')[2] for c in casos] + list(GUARDADAS[i]):
        if termo.casefold().rstrip('?') in texto:
            falha(f'aula {i}: o vídeo diz "{termo}", que é a resposta do Faça você.')

# 7. pontuação da casa
proprios = [*AQUI.iterdir(), ROTEIROS / 'curso.json', ROTEIROS / 'README-producao.md', *CURSO.joinpath('vozes').iterdir(),
            *[f for f in ROTEIROS.iterdir() if f.name.startswith(CHAVE) and f.suffix in {'.md', '.txt', '.json'}]]
for caminho in proprios:
    if caminho.is_file() and caminho.suffix in {'.md', '.json', '.txt', '.py'}:
        if any(t in caminho.read_text(encoding='utf-8') for t in TRACOS):
            falha(f'{caminho.relative_to(RAIZ).as_posix()}: travessão ou meia-risca.')

if erros:
    print(f'{len(erros)} problema(s):')
    for e in erros:
        print(' -', e)
    sys.exit(1)
total = sum(c['duracaoEstimadaS'] for c in cenas['clipes'])
vozes = sum(any(e.get('pose') == 'falando' for e in c['eventos']) for c in cenas['clipes'])
print(f'Tudo certo: {len(falas)} clipes próprios (14 Em casa e 12 das aulas 15 a 20) nos roteiros, no cenas.json e nos storyboards; âncoras literais; fala igual ao ElevenLabs; Debinha ou Dedé falam em {vozes}; nada entrega o Faça você. Duração estimada: {total} s.')
