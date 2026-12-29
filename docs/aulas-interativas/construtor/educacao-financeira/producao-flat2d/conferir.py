"""Confere a produção em flat 2D da Educação financeira do Construtor contra a fonte dos roteiros.

Uso, na raiz do repositório:
    python docs/aulas-interativas/construtor/educacao-financeira/producao-flat2d/conferir.py

Só usa a biblioteca padrão. Confere:
1. todo clipe de roteiros/curso.json está em cenas.json (uma vez, na aula certa) e em aula-NN.storyboard.md;
2. toda âncora de cenas.json e dos storyboards existe literalmente na fala do clipe;
3. a fala do roteiro é a mesma do .elevenlabs.txt e do bloco copiável do .roteiro.md,
   e a fala sem as tags de voz é o texto da fonte;
4. as citações do Na tela estão na fala, cada fala tem pelo menos 65 palavras e as tags de voz
   estão na lista da casa;
5. pausas, poses, elenco, as vozes do Zappy, do Dedé e da Debinha (zappy_no_video.py, com os lotes de vozes/ e a
   Helena respondendo ao Zappy pelo nome), a abertura do curso e o último quadro seguem o contrato do STORYBOARD-EDISVG.md;
6. a apresentadora é Helena, toda parte tem voiceTags, a fala não volta aos termos que saíram da faixa
   e o segundo clipe não diz a resposta do momento Agora outro caso;
7. nenhum arquivo da produção ou dos roteiros usa travessão ou meia-risca.
"""
import json
import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
CURSO = AQUI.parent
RAIZ = CURSO.parents[3]
ROTEIROS = CURSO / 'roteiros'
TAGS_PERMITIDAS = set(json.loads((RAIZ / 'docs/aulas-interativas-tecnico/qa/direcoes-voz.json').read_text(encoding='utf-8')))
POSES = {'repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar', 'contar-dedos', 'surpresa', 'comemorar', 'falando'}
ELENCO = {'helena', 'debinha-crianca', 'dede-crianca', 'zappy'}
MECANISMOS = {'aparecer', 'contorno progressivo', 'contar', 'mover', 'copiar', 'separar e juntar', 'comparar lado a lado',
              'barra em escala fixa', 'trajeto', 'troca de estado', 'lugar vazio pulsando'}
PLANOS = {'conjunto', 'médio', 'próximo', 'detalhe', 'comparação', 'superior'}
TRACOS = (chr(0x2014), chr(0x2013))
TAG = re.compile(r'\[[^\]]+\]')

sys.path.insert(0, str(RAIZ / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import conferir_criancas, conferir_zappy, falas_do_zappy, lotes  # noqa: E402

erros = []


def falha(msg):
    erros.append(msg)


curso = json.loads((ROTEIROS / 'curso.json').read_text(encoding='utf-8'))
falas = {}
for n, aula in enumerate(curso['lessons'], 1):
    audios = []
    for parte in aula['parts']:
        chave = parte['key']
        falas[chave] = (n, parte['script'])
        audio = parte['audioScript']
        audios.append(audio)
        sem_tags = '\n\n'.join(TAG.sub('', p).strip() for p in audio.split('\n\n'))
        if sem_tags != parte['script']:
            falha(f'{chave}: a fala do ElevenLabs sem as tags não é o texto da fonte (rode a regeneração).')
        for tag in TAG.findall(audio):
            if tag not in TAGS_PERMITIDAS:
                falha(f'{chave}: tag de voz fora da lista da casa: {tag}')
        if len(parte['script'].split()) < 65:
            falha(f'{chave}: fala com menos de 65 palavras.')
        for citacao in re.findall(r'No "([^"]+)"', parte['screenDirection']):
            if citacao not in parte['script']:
                falha(f'{chave}: citação do Na tela fora da fala: "{citacao}"')
    voz = (ROTEIROS / f'{aula["key"]}.elevenlabs.txt').read_text(encoding='utf-8')
    if voz != '\n\n[long pause]\n\n'.join(audios):
        falha(f'{aula["key"]}.elevenlabs.txt difere da fala do roteiro.')
    roteiro = (ROTEIROS / f'{aula["key"]}.roteiro.md').read_text(encoding='utf-8')
    blocos = re.findall(r'```text\n(.*?)\n```', roteiro, flags=re.S)
    if blocos != audios:
        falha(f'{aula["key"]}.roteiro.md: o bloco copiável difere da fala.')

# cenas.json
cenas = json.loads((AQUI / 'cenas.json').read_text(encoding='utf-8'))
for arquivo, texto in lotes(cenas['clipes']).items():
    caminho = CURSO / 'vozes' / arquivo
    if not caminho.exists() or caminho.read_text(encoding='utf-8') != texto:
        falha(f'vozes/{arquivo} difere das falas do cenas.json (rode gerar_storyboards.py).')
vistos = {}
for clipe in cenas['clipes']:
    chave = clipe['clipe']
    vistos[chave] = vistos.get(chave, 0) + 1
    if chave not in falas:
        falha(f'cenas.json: clipe desconhecido {chave}')
        continue
    aula, fala = falas[chave]
    if clipe['aula'] != aula:
        falha(f'cenas.json: {chave} está na aula {clipe["aula"]}, mas a fonte diz {aula}.')
    if not set(clipe['elenco']) <= ELENCO or 'helena' not in clipe['elenco']:
        falha(f'cenas.json: elenco fora do contrato em {chave}: {clipe["elenco"]}')
    for problema in conferir_zappy(clipe, fala) + conferir_criancas(clipe, fala):
        falha(f'cenas.json: {chave}: {problema}')
    # A Helena não repete a fala do Zappy: responde pelo nome na frase seguinte (STORYBOARD-EDISVG.md, Zappy).
    for dita in falas_do_zappy(clipe['eventos']):
        seguinte = re.split(r'(?<=[.?!])\s', fala.split(dita, 1)[-1].strip(), maxsplit=1)[0]
        if 'Zappy' not in seguinte:
            falha(f'cenas.json: {chave}: depois da fala do Zappy, a Helena responde pelo nome ("{seguinte}").')
    if not clipe.get('terminaEm', '').strip():
        falha(f'cenas.json: {chave} sem terminaEm.')
    if not clipe.get('duracaoEstimadaS', 0) > 0:
        falha(f'cenas.json: {chave} sem duração estimada.')
    for item in clipe['planos'] + clipe['eventos']:
        if item['ancora'] not in fala:
            falha(f'cenas.json: âncora fora da fala em {chave}: "{item["ancora"]}"')
    for plano in clipe['planos']:
        if plano['plano'] not in PLANOS:
            falha(f'cenas.json: plano desconhecido em {chave}: {plano["plano"]}')
    pausas = 0
    for evento in clipe['eventos']:
        if 'pose' in evento and evento.get('alvo') != 'zappy' and evento['pose'] not in POSES:
            falha(f'cenas.json: pose fora do vocabulário em {chave}: {evento["pose"]}')
        if 'mecanismo' in evento and evento['mecanismo'] not in MECANISMOS:
            falha(f'cenas.json: mecanismo fora do vocabulário em {chave}: {evento["mecanismo"]}')
        if 'pausaS' in evento:
            pausas += 1
            if not (isinstance(evento['pausaS'], (int, float)) and evento['pausaS'] > 0):
                falha(f'cenas.json: pausa inválida em {chave}.')
            if evento.get('alvo') != 'helena' or evento.get('pose') != 'escuta':
                falha(f'cenas.json: na pausa de participação Helena fica em escuta ({chave}).')
    if not pausas:
        falha(f'cenas.json: {chave} sem pausa de participação.')
# A abertura do curso (STORYBOARD-EDISVG.md): o primeiro clipe apresenta o curso, com a Helena e uma frase do Zappy.
primeiro = curso['lessons'][0]['parts'][0]['script'].split('\n\n')[0]
if not re.match(r'Oi[!,] [Ee]u sou a Helena', primeiro) or 'Vamos começar?' not in primeiro or 'Zappy' not in primeiro:
    falha('O primeiro clipe não abre o curso (Helena se apresenta, o Zappy fala e ela termina em "Vamos começar?").')
for chave in falas:
    if vistos.get(chave) != 1:
        falha(f'cenas.json: {chave} aparece {vistos.get(chave, 0)} vezes.')

# storyboards
for n in range(1, len(curso['lessons']) + 1):
    arquivo = AQUI / f'aula-{n:02d}.storyboard.md'
    if not arquivo.exists():
        falha(f'Falta {arquivo.name}')
        continue
    texto = arquivo.read_text(encoding='utf-8')
    secoes = re.split(r'^## Clipe ', texto, flags=re.M)[1:]
    achados = set()
    for secao in secoes:
        chave = secao.split(' ', 1)[0].strip()
        achados.add(chave)
        if chave not in falas or falas[chave][0] != n:
            falha(f'{arquivo.name}: clipe fora desta aula: {chave}')
            continue
        fala = falas[chave][1]
        linhas = [l for l in secao.splitlines() if re.match(r'^\| \d+ \|', l)]
        if not linhas:
            falha(f'{arquivo.name}: {chave} sem tabela de cena.')
        for linha in linhas:
            coluna = linha.split('|')[2]
            ancora = re.search(r'“([^”]+)”', coluna)
            if not ancora:
                falha(f'{arquivo.name}: linha sem âncora em {chave}: {linha[:60]}')
            elif ancora[1] not in fala:
                falha(f'{arquivo.name}: âncora fora da fala em {chave}: "{ancora[1]}"')
        if 'Pausa de' not in secao:
            falha(f'{arquivo.name}: {chave} sem pausa de participação marcada.')
        if '**Último quadro:**' not in secao:
            falha(f'{arquivo.name}: {chave} sem último quadro.')
    esperados = {k for k, (a, _) in falas.items() if a == n}
    for chave in esperados - achados:
        falha(f'{arquivo.name}: falta o clipe {chave}')

# apresentadora, voz e o que saiu da fala na revisão de 22/12/2026 (ver REVIEW.md)
if curso.get('presenterAvatar') != 'Helena':
    falha('curso.json: a apresentadora é Helena.')
FORA_DA_FAIXA = ('amortização', 'conglomerado', 'FGCoop', 'Previc', 'Susep', 'CVM', 'Taxa Referencial', 'LCI', 'LCA',
                 'Fiagro', 'ETF', 'BDR', 'Educa mais', 'Renda mais', 'intermediação')
# O segundo clipe monta o momento Agora outro caso, mas não diz o resultado que a criança vai achar nele.
RESPOSTAS_GUARDADAS = {
    'a01-p02': ('vinte e cinco', 'quarenta reais que ficaram'),
    'a02-p02': ('vinte e oito', 'vinte e quatro'),
    'a03-p02': ('cinco semanas', 'quinta semana', 'sessenta e cinco'),
    'a04-p02': ('oitenta e um', 'noventa'),
    'a05-p02': ('cento e vinte', 'onze'),
    'a06-p02': ('faltam dez', 'falta dez'),
    'a07-p02': ('distribu',),
    'a08-p02': ('risco de crédito', 'risco de mercado'),
    'a09-p02': ('falta saber', 'precisamos consultar'),
    'a11-p02': ('duzentos', 'contam juntos.'),
    'a12-p02': ('FII', 'B3 é a bolsa e'),
    'a13-p02': ('vinte reais', 'diferença é de vinte'),
}
for n, aula in enumerate(curso['lessons'], 1):
    for parte in aula['parts']:
        chave = parte['key']
        if not parte.get('voiceTags'):
            falha(f'{chave}: sem voiceTags (uma direção de voz por parágrafo).')
        for termo in FORA_DA_FAIXA:
            if re.search(r'\b' + re.escape(termo) + r'\b', parte['script']):
                falha(f'{chave}: a fala voltou a usar "{termo}", que saiu da faixa.')
        for resposta in RESPOSTAS_GUARDADAS.get(chave.split('fundamentos-')[1], ()):
            if resposta.casefold() in parte['script'].casefold():
                falha(f'{chave}: o clipe diz "{resposta}", que é resposta do momento Agora outro caso.')

# pontuação da casa
for pasta in (AQUI, ROTEIROS):
    for caminho in pasta.iterdir():
        if caminho.is_file() and caminho.suffix in {'.md', '.json', '.txt', '.py'}:
            if any(t in caminho.read_text(encoding='utf-8') for t in TRACOS):
                falha(f'{caminho.relative_to(RAIZ).as_posix()}: travessão ou meia-risca.')

if erros:
    print(f'{len(erros)} problema(s):')
    for e in erros:
        print(' -', e)
    sys.exit(1)
total = sum(c['duracaoEstimadaS'] for c in cenas['clipes'])
zappy = sum('zappy' in c['elenco'] for c in cenas['clipes'])
criancas = sum(any(e.get('pose') == 'falando' and e['alvo'] != 'zappy' for e in c['eventos']) for c in cenas['clipes'])
print(f'Tudo certo: {len(falas)} clipes nos roteiros, no cenas.json e nos storyboards; âncoras literais; fala igual ao ElevenLabs; Zappy em {zappy} clipes; Dedé ou Debinha falam em {criancas}. Duração estimada: {total} s.')
