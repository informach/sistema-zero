"""Confere a produção em flat 2D da Educação financeira do Realizador contra a fonte dos roteiros.

Uso, na raiz do repositório:
    python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/conferir.py

Só usa a biblioteca padrão. Confere:
1. todo clipe de roteiros/curso.json está em cenas.json (uma vez, na aula certa) e em aula-NN.storyboard.md;
2. toda âncora de cenas.json e dos storyboards existe literalmente na fala do clipe;
3. a fala do roteiro é a mesma do .elevenlabs.txt e do bloco copiável do .roteiro.md,
   e a fala sem as tags de voz é o texto da fonte;
4. as citações do Na tela estão na fala, cada fala tem pelo menos 65 palavras e as tags de voz
   estão na lista da casa;
5. pausas, poses, elenco, as vozes do Zappy, do André e da Débora (zappy_no_video.py, com os lotes de vozes/ e a
   Helena respondendo ao Zappy pelo nome; André e Débora no máximo num clipe por aula, o Zappy em geral uma vez por
   aula), a abertura do curso e o último quadro seguem o contrato do STORYBOARD-EDISVG.md;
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
ELENCO = {'helena', 'andre', 'debora', 'zappy'}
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
# André e Débora falam no máximo num clipe por aula; o Zappy, em geral, uma vez por aula (STORYBOARD-EDISVG.md, Elenco).
por_aula = {}
for clipe in cenas['clipes']:
    for evento in clipe['eventos']:
        if evento.get('pose') == 'falando':
            por_aula.setdefault((clipe['aula'], evento['alvo'] == 'zappy'), set()).add(clipe['clipe'])
for (aula, zappy), clipes in sorted(por_aula.items()):
    if len(clipes) > 1:
        falha(f"cenas.json: na aula {aula}, {'o Zappy' if zappy else 'André ou Débora'} fala em {len(clipes)} clipes: no máximo um.")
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
    'a01-p01': ('trezentos reais', 'duzentos e sessenta e cinco', 'cento e quarenta', 'cento e cinco', 'quatrocentos e cinquenta e cinco',
                'as duas cabem', 'ambas cabem', 'só a fosca', 'trinta reais'),
    'a01-p02': ('seiscentos e trinta e cinco', 'seiscentos e vinte', 'cento e dezesseis', 'duzentos e oito', 'boleto', 'paga sim',
                'cobre'),
    'a02-p01': ('oitenta reais', 'doze viagens', 'dezesseis', 'trinta e dois', 'cento e vinte e oito', 'franquia',
                'vinte e quatro viagens', 'não custa menos'),
    'a02-p02': ('quatrocentos e quarenta', 'quarenta reais', 'saldo de quarenta', 'trezentos e vinte', 'cem reais', 'dia oito',
                'dia nove', 'vencimento para', 'renegoci'),
    'a03-p01': ('setenta e oito', 'setenta e seis', 'setenta e dois', 'oito pacotes', 'quatro pacotes', 'cinco reais e cinquenta',
                'sete reais e cinquenta', 'dois reais', 'B custa menos', 'B sai'),
    'a03-p02': ('setecentos e vinte', 'cento e vinte reais', 'quatrocentos e cinquenta', 'cento e sessenta', 'oitocentos e setenta',
                'quatro depósitos', 'não bastam', 'mais um mês'),
    'a04-p01': ('duzentos e oitenta e oito', 'trinta por cento', 'setecentos e vinte', 'duzentos e quarenta', 'trinta e dois',
                'oitenta por cento do total'),
    'a04-p02': ('duzentos e cinquenta', 'trezentos e vinte', 'trinta e sete', 'sessenta por cento', 'volta a duzentos', 'fica igual'),
    'a05-p01': ('dois por cento', 'quinze reais', 'setenta e cinco', 'oitocentos e vinte e cinco', 'cento e cinco',
                'oitocentos e cinquenta e cinco', 'sete meses', 'não chegam'),
    'a05-p02': ('oitocentos e dezesseis', 'trinta e dois centavos', 'segundo mês', 'noventa e sete', 'um vírgula zero dois',
                'oitocentos e quarenta e oito'),
    'a06-p01': ('setecentos e oitenta', 'novecentos e noventa', 'noventa reais', 'dez por cento', 'catorze', 'quatorze',
                'cento e quinze', 'setecentos e vinte', 'passa sim'),
    'a06-p02': ('trinta e seis', 'seis reais', 'seiscentos e trinta', 'cinco por cento', 'dois por cento', 'quatrocentos e oitenta e seis',
                'cento e quarenta e quatro', 'pesos iguais', 'trezentos reais'),
    'a07-p01': ('vinte e cinco por cento', 'dois pontos', 'quinze por cento', 'oito e meio', 'um ponto e meio', 'taxa pactuada',
                'contrato já assinado', 'a base mudou'),
    'a07-p02': ('um vírgula um cinco cinco', 'um vírgula cento', 'um vírgula zero cinco', 'ficou estável', 'não cresceu',
                'o volume por habitante não'),
    'a08-p01': ('vinte e quatro', 'cento e quatro', 'setecentos e quarenta e quatro', 'oitenta reais', 'quatro vírgula',
                'vinte e oito', 'quatro reais', 'entrada líquida'),
    'a08-p02': ('A atende', 'só a A', 'a opção A é', 'trinta e dois', 'quatro por cento', 'setecentos e sessenta e oito', 'dia dez ', 'dia dez.', 'dia dez,',
                'B chega depois', 'liquida'),
    'a09-p01': ('nove vírgula dois', 'um vírgula zero cinco', 'um vírgula zero quatro', 'onze vírgula', 'sete por cento',
                'A rende mais', 'falta o CDI', 'CDI acumulado'),
    'a09-p02': ('oitenta e oito', 'oitenta e quatro', 'oitenta reais', 'sessenta e seis', 'oito vírgula oito', 'onze por cento',
                'X fica', 'Y passa', 'Y fica'),
    'a10-p01': ('dois reais e cinquenta', 'um real e cinquenta', 'oitocentos e quatro', 'quatro de maio', 'dezoito de maio',
                'começaram seus ciclos', 'ainda não'),
    'a10-p02': ('quarenta e oito mil', 'quarenta e cinco mil', 'sessenta parcelas', 'sessenta meses', 'sessenta pagamentos',
                'duzentos e quarenta', 'duzentos reais', 'Educa mais soma', 'Educa mais tem a maior'),
    'a11-p01': ('quarenta e dois', 'quatrocentos e vinte', 'cento e vinte', 'cinquenta por cento'),
    'a11-p02': ('duzentos e noventa', 'ficam quarenta mil', 'quarenta mil ficam', 'excedem quarenta', 'quatrocentos e trinta', 'cento e setenta', 'trezentos mil', 'teto restante',
                'não cobre'),
    'a12-p01': ('dez reais', 'ganho de dez', 'é positivo', 'catorze', 'quatorze', 'seiscentos e cinquenta e oito',
                'seiscentos e quarenta e oito', 'vinte e quatro'),
    'a12-p02': ('seis pontos', 'oito pontos', 'cinco por cento', 'oitenta por cento', 'ganhou peso', 'contribuição de seis'),
    'a13-p01': ('noventa reais', 'doze por cento', 'três vírgula sete', 'um vírgula oito', 'um vírgula doze', 'um vírgula zero oito',
                'cento e cinco', 'dez por cento', 'quatro pontos'),
    'a13-p02': ('quatrocentos reais', 'valem oitocentos', 'oitocentos reais', 'setecentos e oitenta e dois', 'oito reais', 'dezoito',
                'um vírgula um zero dois cinco', 'oitocentos e sessenta e um'),
    'a14-p01': ('trezentos e vinte e sete', 'trezentos e setenta e dois', 'cinquenta e dois', 'seis meses', 'seis mensalidades',
                'A custa menos que', 'a oferta A custa', 'A é mais barata'),
    'a14-p02': ('um vírgula vinte e um', 'um vírgula dez', 'um vírgula um ', 'quatrocentos e quarenta', 'dez por cento',
                'dez vírgula cinco', 'quarenta e dois', 'vinte e um por cento'),
}
# No último parágrafo, que monta o caso da atividade, o vídeo não classifica nem liga nada por ela.
FIM_SEM = {
    'a09-p01': ('prefixad', 'pós-fixad', 'híbrid'),
    'a11-p01': ('é um banco', 'é uma cooperativa', 'é uma empresa', 'emitido por', 'de cooperativa', 'de uma empresa'),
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
                falha(f'{chave}: sem {campo} (a apostila do Realizador usa os dois).')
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
print(f'Tudo certo: {len(falas)} clipes nos roteiros, no cenas.json e nos storyboards; âncoras literais; fala igual ao ElevenLabs; Zappy em {zappy} clipes; André ou Débora falam em {criancas}. Duração estimada: {total} s.')
