"""Confere a produção em flat 2D da Educação financeira do Visionário contra a fonte dos roteiros.

Uso, na raiz do repositório:
    python docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/conferir.py

Só usa a biblioteca padrão. Confere:
1. todo clipe de roteiros/curso.json está em cenas.json (uma vez, na aula certa) e em aula-NN.storyboard.md;
2. toda âncora de cenas.json e dos storyboards existe literalmente na fala do clipe;
3. a fala do roteiro é a mesma do .elevenlabs.txt e do bloco copiável do .roteiro.md,
   e a fala sem as tags de voz é o texto da fonte;
4. as citações do Na tela estão na fala, cada fala tem pelo menos 65 palavras e as tags de voz
   estão na lista da casa;
5. pausas, poses, elenco, as vozes do Zappy, do Dedé e da Debinha (zappy_no_video.py, com os lotes de vozes/ e a
   Helena respondendo ao Zappy pelo nome), a abertura do curso e o último quadro seguem o contrato do STORYBOARD-EDISVG.md;
6. a apresentadora é Helena, toda parte tem voiceTags, resolvedExample e takeaway, a fala não volta aos termos
   que saíram da faixa, o primeiro clipe não diz a previsão, a montagem, a mudança nem a justificativa do
   momento Como no vídeo e o segundo clipe não diz as do momento Agora outro caso;
7. o Na tela de cada parte cita as mesmas âncoras do cenas.json (os dois saem de cenas_dados.py), os
   textos do Faça você que davam a resposta não voltaram ao faca-voce.json, o tente é a dica 3 e o ajuste e a
   variação não repetem as dicas;
8. nenhum arquivo da produção ou dos roteiros usa travessão ou meia-risca.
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
ELENCO = {'helena', 'debinha-visionario', 'dede-visionario', 'zappy'}
MECANISMOS = {'aparecer', 'contorno progressivo', 'contar', 'mover', 'copiar', 'separar e juntar', 'comparar lado a lado',
              'barra em escala fixa', 'trajeto', 'troca de estado', 'lugar vazio pulsando'}
PLANOS = {'conjunto', 'médio', 'próximo', 'detalhe', 'comparação', 'superior'}
TRACOS = (chr(0x2014), chr(0x2013))
TAG = re.compile(r'\[[^\]]+\]')

sys.path.insert(0, str(RAIZ / 'docs/propostas/aulas-animadas-2026-12-21'))
sys.path.insert(0, str(AQUI))
from zappy_no_video import conferir_criancas, conferir_zappy, falas_do_zappy, lotes  # noqa: E402
from aplicar_revisao_20261222 import FV_TROCAS  # noqa: E402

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
if not primeiro.startswith('Oi, eu sou a Helena.') or 'Vamos começar?' not in primeiro or 'Zappy' not in primeiro:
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
# Saíram da fala: os órgãos do sistema financeiro além do Banco Central, índices e siglas que a atividade não usa,
# a história da bolsa e o "nós" de sala de aula. Ficam (a atividade usa): TR, CET, RDC, FII, Fiagro, BDR e ETF.
FORA_DA_FAIXA = ('Conselho Monetário', 'Comissão de Valores', 'CVM', 'Sistema Financeiro Nacional', 'IGP-M', 'LCA', 'FGCoop',
                 'Bovespa', 'bolsa de mercadorias', 'mensalizada', 'interbancário', 'garantia ordinária', 'nossa conta',
                 'nós vamos', 'Vamos estudar', 'precisamos')
# O clipe 1 monta o caso do momento Como no vídeo e para na previsão; o clipe 2 ensina com outro caso e monta o
# momento Agora outro caso. Nenhum dos dois diz o resultado que o estudante vai achar (previsão, montagem, mudança)
# nem a justificativa com os dados do caso.
RESPOSTAS_GUARDADAS = {
    'a01-p01': ('cento e sessenta', 'duzentos e vinte e cinco', 'as duas cabem', 'ambas cabem', 'só a lona',
                'quatrocentos e noventa e seis', 'duzentos e cinquenta e três', 'oito por cento', 'setecentos e cinquenta', 'reajuste'),
    'a01-p02': ('quatrocentos e oitenta e sete', 'seiscentos e trinta e cinco', 'quatrocentos e quatro', 'dois reais e cinquenta',
                'tarifa', 'não passa', 'fica abaixo de quinhentos'),
    'a02-p01': ('duzentos e setenta', 'de noventa', 'oito sessões', 'oito aluguéis', 'dez sessões', 'nove sessões', 'manutenção',
                'alugar sai', 'alugar custa menos', 'alugar é mais barato'),
    'a02-p02': ('trinta reais', 'saldo de trinta', 'duzentos e noventa', 'cento e trinta', 'cento e cinquenta', 'dia quinze', 'atras'),
    'a03-p01': ('oitenta reais', 'vinte e cinco reais', 'cento e cinco', 'cento e sete reais', 'noventa reais', 'oitenta e oito',
                'cento e vinte folhas', 'A vence', 'B vence', 'a gráfica A sai'),
    'a03-p02': ('setecentos e vinte', 'cento e vinte reais', 'setecentos e dez', 'cento e sessenta', 'novecentos e vinte',
                'quatrocentos e setenta', 'quarenta a mais', 'não bastam', 'terceiro mês'),
    'a04-p01': ('são duzentos', 'reserva de duzentos', 'seiscentos', 'cento e oitenta', 'vinte e dois', 'vinte e quatro por cento', 'cento e noventa e dois',
                'vinte por cento'),
    'a04-p02': ('seiscentos', 'quinhentos e quarenta', 'duzentos e dez', 'vinte e oito', 'setenta e dois', 'não chega',
                'o produto se mantém', 'qualquer ordem'),
    'a05-p01': ('um e meio', 'um vírgula cinco', 'doze reais', 'noventa e seis', 'oitocentos e noventa e seis', 'onze meses',
                'novecentos e trinta e dois', 'cento e trinta e dois'),
    'a05-p02': ('seiscentos e trinta', 'seiscentos e sessenta', 'seiscentos e noventa', 'um vírgula zero cinco', 'trinta reais',
                'um real e cinquenta', 'segundo período', 'saldo anterior vezes'),
    'a06-p01': ('seiscentos e oitenta', 'oitocentos e sessenta', 'sessenta a mais', 'sessenta reais', 'seiscentos e quarenta',
                'doze reais e oitenta', 'cento e cinquenta e sete', 'dois por cento'),
    'a06-p02': ('trezentos e trinta', 'cento e noventa', 'quinhentos e vinte', 'quatro por cento', 'dois vírgula cinco',
                'pesos iguais', 'trezentos para alimentação'),
    'a07-p01': ('dois pontos', 'vinte por cento', 'um quinto', 'dezesseis', 'dezessete', 'voltasse', 'volta a dez', 'a base mudou'),
    'a07-p02': ('quinhentos milhões', 'um vírgula dois zero', 'vinte mil reais', 'dezoito mil', 'trinta e dois mil', 'ficou estável',
                'não cresceu', 'o volume ficou igual'),
    'a08-p01': ('oitocentos', 'cem reais', 'trinta e cinco', 'quatro por cento', 'catorze', 'quatorze', 'cinco por cento',
                'aporte líquido'),
    'a08-p02': ('A atende', 'só a A', 'a opção A é', 'trinta reais', 'quatro por cento', 'chega tarde', 'B chega depois'),
    'a09-p01': ('onze vírgula três', 'um vírgula zero seis', 'um vírgula zero cinco', 'nove vírgula dois', 'quatro por cento',
                'C supera', 'C passa A.', 'inflação menor'),
    'a09-p02': ('dez vírgula oito', 'um vírgula dois', 'Y lidera', 'Y fica', 'CDI de dez', 'em dez por cento', 'empate'),
    'a10-p01': ('três reais', 'cinco de junho', 'quinze de junho', 'cinco reais', 'dois reais', 'segundo ciclo', 'em curso'),
    'a10-p02': ('sessenta parcelas', 'sessenta meses', 'sessenta pagamentos', 'duzentos e quarenta', 'trinta e seis mil',
                'quarenta e três mil', 'cento e cinquenta', 'taxa de desconto'),
    'a11-p01': ('quarenta e cinco', 'trinta por cento', 'quatrocentos e cinquenta', 'cento e cinquenta', 'concentr',
                'aumenta a exposição'),
    'a11-p02': ('duzentos e noventa', 'quarenta mil', 'quinhentos mil', 'quatrocentos e sessenta', 'um único conglomerado',
                'agrupamento'),
    'a12-p01': ('quinze reais', 'ganho de quinze', 'é positivo', 'foi positivo', 'seis por cento', 'trinta reais',
                'quatrocentos e noventa', 'garantia de repetição'),
    'a12-p02': ('um por cento', 'sete pontos', 'seis pontos', 'quatro por cento', 'oitenta por cento', 'sobe um'),
    'a13-p01': ('oitocentos e oitenta', 'dez por cento', 'quatro vírgula', 'um vírgula dez', 'um vírgula zero cinco seis',
                'um vírgula oito', 'oito por cento'),
    'a13-p02': ('um vírgula vinte e um', 'trezentos reais', 'valem trezentos', 'seiscentos e trinta', 'empat',
                'trezentos e noventa e nove', 'valem o mesmo'),
    'a14-p01': ('duzentos e setenta e oito', 'duzentos e oitenta e dois', 'quarenta e dois', 'trinta e dois', 'cinco meses',
                'trezentos e dez', 'A custa menos que', 'A é mais barata', 'a oferta A'),
    'a14-p02': ('um vírgula vinte e um', 'um vírgula dez', 'quinhentos e cinquenta', 'dez por cento', 'seiscentos reais',
                'dez vírgula cinco', 'vinte e um por cento'),
}
# No último parágrafo, que monta o caso da atividade, o vídeo não classifica nem liga nada por ela.
FIM_SEM = {
    'a09-p01': ('prefixad', 'pós-fixad', 'híbrid'),
    'a11-p01': ('é um banco', 'é uma cooperativa', 'é uma empresa', 'emitido por'),
    'a07-p01': ('referência dos empréstimos', 'acompanha os preços'),
    'a12-p02': ('acompanhar um índice', 'imóveis', 'agronegócio', 'de fora'),
}
for n, aula in enumerate(curso['lessons'], 1):
    for parte in aula['parts']:
        chave = parte['key']
        curta = chave.split('fundamentos-')[1]
        if not parte.get('voiceTags'):
            falha(f'{chave}: sem voiceTags (uma direção de voz por parágrafo).')
        for termo in FORA_DA_FAIXA:
            if re.search(r'\b' + re.escape(termo) + r'\b', parte['script']):
                falha(f'{chave}: a fala voltou a usar "{termo}", que saiu da faixa.')
        for resposta in RESPOSTAS_GUARDADAS.get(curta, ()):
            if resposta.casefold() in parte['script'].casefold():
                falha(f'{chave}: o clipe diz "{resposta}", que é resposta do Faça você.')
        fim = parte['script'].split('\n\n')[-1].casefold()
        for termo in FIM_SEM.get(curta, ()):
            if termo.casefold() in fim:
                falha(f'{chave}: o último parágrafo resolve o caso da atividade ("{termo}").')
        for campo in ('resolvedExample', 'takeaway'):
            if not parte.get(campo):
                falha(f'{chave}: sem {campo} (a apostila do Visionário usa os dois).')
        clipe = next((c for c in cenas['clipes'] if c['clipe'] == chave), None)
        if clipe:
            do_storyboard = [e['ancora'] for e in clipe['eventos']]
            citadas = re.findall(r'No "([^"]+)"', parte['screenDirection'])
            if [a for a in dict.fromkeys(do_storyboard)] != citadas:
                falha(f'{chave}: o Na tela não cita as mesmas âncoras do cenas.json (rode aplicar_revisao_20261222.py).')

# textos do Faça você que davam a resposta (ver aplicar_revisao_20261222.py)
fv_texto = (ROTEIROS / 'faca-voce.json').read_text(encoding='utf-8')
for cena, trocas in FV_TROCAS.items():
    for velho, _ in trocas:
        if velho in fv_texto:
            falha(f'faca-voce.json: voltou o texto que dá a resposta (cena {cena}): "{velho}"')
for aula in json.loads(fv_texto):
    for caso in aula['casos']:
        dicas = caso['hints']
        # Revisão do Faça você (22/12/2026): o ajuste e a variação dizem o que observar com palavras próprias, sem
        # repetir a dica nem começar por "Confira o quadro." ou "Confira a conta."; o tente segue sendo a dica 3.
        if (len(dicas) != 3 or caso['tente'] != dicas[2]
                or caso['ajuste'] in dicas or caso['ajuste'].startswith('Confira o quadro. ')
                or caso['variacao'] in dicas or caso['variacao'].startswith('Confira a conta. ')):
            falha(f'faca-voce.json: cena {caso["cena"]} com ajuste ou variação repetindo a dica, ou tente fora da dica 3.')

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
