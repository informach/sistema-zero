"""Confere a FONTE dos vídeos do Realizador contra o jogo do Faça você, sem gerar nem escrever nada.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/checar.py             (todas as aulas)
    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/checar.py 9-12        (só essas aulas)
    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/checar.py --sem-core  (o rever da fonte
        ainda não foi copiado para o core: confere o da fonte e não compara com o do jogo)

Roda antes do `gerar_conteudo.py --faixa realizador`; o `conferir.py` da pasta `producao-flat2d/` confere depois
os arquivos gerados. No Windows, com `PYTHONIOENCODING=utf-8`. Aqui:
1. cada aula tem objetivo e 3 clipes (aulas 1 a 47) ou 2 (aulas 48 a 68); o último segmento é o convite certo
   (síntese, convite à prática e, quando houver, revisão do argumento);
2. a âncora de cada linha está no trecho, há no mínimo duas pausas por clipe, a última linha é uma pausa e o
   clipe cabe em MAXIMO_S segundos estimados (uma ideia por clipe; mais VOZ_S com as vozes e ABERTURA_S na abertura
   do curso);
3. elenco, figurino, cenário, poses, expressões, planos, mecanismos e transições existem no vocabulário e no
   acervo (`FIGURINOS`, `CENARIOS`); todo clipe tem e cita o André ou a Débora (a situação real é de um deles); as
   vozes seguem o contrato (`vozes_no_video.py`, com `zappy_no_video.py`): o Zappy fala com a voz dele, uma frase
   inteira de até catorze palavras, nunca na pausa nem no palco do jogo, a Helena responde pelo nome, e ele entra no
   máximo uma vez por aula; o André ou a Débora dizem uma frase curta com a própria voz em um clipe por aula no
   máximo, nunca no clipe do Zappy; o primeiro clipe do curso abre com a Helena, o Zappy e “Vamos começar?”;
4. a fala não tem algarismos (número se escreve por extenso, para a voz), travessão, “criança”, “aperte”,
   “pause o vídeo”, “vamos investigar” nem os nomes de criança do Dedé e da Debinha (no Realizador, são o André e a
   Débora);
5. nenhum clipe diz a resposta do Faça você (os números de 11 para cima das respostas dos dois momentos,
   lidas do catálogo `AULAS_REALIZADOR`: os `certo` da solução, os números soltos dela e o resultado do caminho
   certo da situação nova), a não ser um dado do próprio caso do momento 1 (um número da fala do começo dele);
6. o clipe que vem antes do jogo compara dois métodos (um plano `comparacao`), mostra o plano do momento 1
   com as mesmas palavras do jogo (entre aspas) e termina no palco do jogo; antes do jogo, algum clipe põe uma
   decisão à prova no quadro de decisão (alvo `quadro-de-decisao`, o gesto da situação nova do jogo), e
   o clipe 3 das aulas 1 a 47 escreve uma solução em linhas (alvo `solucao-em-linhas`) e a confere;
7. o `rever` de cada momento (na fonte, `rever=(…, …)`, e no core) começa com “No vídeo: ”, cada frase dele é
   dita nos vídeos que vêm ANTES do jogo, ele não traz a resposta e os dois são diferentes; sem `--sem-core`, o
   do core é o da fonte.
"""
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

AQUI = Path(__file__).resolve().parent
ROOT = AQUI.parents[4]
sys.path.insert(0, str(AQUI.parent))
from realizador_video import REALIZADOR_VIDEO, CENARIOS, FIGURINOS, H, chaves, montar  # noqa: E402
from vozes_no_video import ABERTURA_S, VOZ_S, conferir_aula, conferir_clipe, tem_voz  # noqa: E402

POSES = ['repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar', 'contar-dedos', 'surpresa', 'comemorar', 'sentado', 'agachado', 'olhos-fechados', 'falando']
EXPRESSOES = ['neutra', 'curiosa', 'duvida', 'descoberta', 'atencao', 'satisfeita']
PLANOS = ['conjunto', 'medio', 'proximo', 'detalhe', 'comparacao', 'superior']
MECANISMOS = ['aparecer', 'contorno', 'contar', 'mover', 'copiar', 'separar-juntar', 'comparar', 'barra', 'trajeto', 'troca-estado', 'lugar-vazio', 'analogia', 'nenhum']
TRANSICOES = [None, 'corte', 'fusao', 'deslocamento', 'iris']
QUEM = {'h': 'helena', 'd': 'andre', 'b': 'debora', 'z': 'zappy'}
# Teto de um clipe, pela fala (2,4 palavras por segundo) e com as pausas.
MAXIMO_S = 120

FORA_DAS_RESPOSTAS = {'previsao', 'revisao', 'fronteira', 'situacao', 'erros', 'mechanic', 'explanation'}



def dados_na_tela(m1):
    """Os números que o momento 1 do Faça você já dá a quem joga: os do pedido, os do primeiro nível da config
    (números e listas de números), os da pergunta da previsão e, no tempo (`aula_con_tempo`), a duração que a tela
    mostra em blocos. Desde a revisão do Faça você (22/12/2026) o pedido não repete o dado que a tela mostra, e o vídeo
    pode dizer esse dado."""
    cfg = m1['config']
    dados = {int(x) for x in re.findall(r'\d+', m1['prompt'])}
    for v in cfg.values():
        for x in v if isinstance(v, list) else [v]:
            if isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer():
                dados.add(int(x))
    pergunta = (cfg.get('previsao') or {}).get('pergunta', '')
    dados |= {int(x) for x in re.findall(r'\d+', pergunta)}
    if cfg.get('mechanic') == 'aula_con_tempo' and 'passo' in cfg and 'blocos' in cfg:
        dados.add(cfg['passo'] * cfg['blocos'])
    return dados

def respostas_do_momento(momento):
    """As respostas de um momento, lidas da solução: os valores `certo` (e `certa`) numéricos e os números soltos
    no primeiro nível (o resultado), fora da previsão, da revisão e dos erros."""
    achados = set()

    def numeros(v):
        if isinstance(v, bool):
            return
        if isinstance(v, (int, float)):
            if float(v).is_integer():
                achados.add(int(v))
        elif isinstance(v, list):
            for x in v:
                numeros(x)

    def andar(v, nivel):
        if isinstance(v, dict):
            for k, x in v.items():
                if k in FORA_DAS_RESPOSTAS:
                    continue
                if k in ('certo', 'certa') or (nivel == 0 and not isinstance(x, (dict, list))):
                    numeros(x)
                andar(x, nivel + 1)
        elif isinstance(v, list):
            for x in v:
                andar(x, nivel + 1)

    andar(momento['solution'], 0)
    # O resultado do caminho certo da situação nova (a fala dele, depois do acerto) também é resposta do jogo.
    s = momento['solution'].get('situacao')
    if isinstance(s, dict) and s.get('falasMetodos'):
        achados.update(int(x) for x in re.findall(r'\d+', s['falasMetodos'][s['metodo']].replace('.', '')))
    return sorted(achados)


UNIDADES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze',
            'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove']
DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']
CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos']


def extenso(n):
    if n < 20:
        return UNIDADES[n]
    if n < 100:
        return DEZENAS[n // 10] + ('' if n % 10 == 0 else ' e ' + UNIDADES[n % 10])
    if n == 100:
        return 'cem'
    if n < 1000:
        return CENTENAS[n // 100] + ('' if n % 100 == 0 else ' e ' + extenso(n % 100))
    milhar, resto = divmod(n, 1000)
    base = 'mil' if milhar == 1 else extenso(milhar) + ' mil'
    if resto == 0:
        return base
    return base + (' e ' if resto < 100 or resto % 100 == 0 else ' ') + extenso(resto)


def formas(n):
    """As maneiras de dizer n: masculino, feminino e “quatorze”."""
    m = extenso(n)
    f = re.sub(r'\bum\b', 'uma', re.sub(r'\bdois\b', 'duas', re.sub(r'entos\b', 'entas', m)))
    return {m, f, m.replace('catorze', 'quatorze'), f.replace('catorze', 'quatorze')}


def diz_o_numero(texto, n):
    """O número n aparece dito por inteiro (não como pedaço de um número maior)."""
    t = texto.lower()
    for forma in formas(n):
        for m in re.finditer(rf'(?<![\wà-ú]){re.escape(forma)}(?![\wà-ú])', t):
            antes, depois = t[:m.start()], t[m.end():]
            if re.search(r'(?:cento|centos|centas|mil|vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa)\s+e\s+$', antes):
                continue
            # "duzentos e trinta e cinco" não diz duzentos; "vinte e um" não diz vinte (o número continua depois do "e").
            if re.match(r'\s+(?:mil\b|e\s+(?:um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa|cem|cento|duzent[oa]s|trezent[oa]s|quatrocent[oa]s|quinhent[oa]s|seiscent[oa]s|setecent[oa]s|oitocent[oa]s|novecent[oa]s)\b)', depois) and re.search(r'(?:entos|entas|cento|mil)$', forma.split()[-1]) or re.match(r'\s+(?:mil\b|e\s+(?:um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove)\b)', depois):
                continue
            if re.search(r'\bmil\s+$', antes):
                continue
            return True
    return False


def normal(texto):
    return unicodedata.normalize('NFC', re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', texto))).strip().lower()


def catalogo():
    codigo = ("import { AULAS_REALIZADOR } from './packages/core/src/activity-games/aulas-realizador';"
              "console.log(JSON.stringify(AULAS_REALIZADOR))")
    saida = subprocess.run(['bun', '-e', codigo], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', check=True)
    return {int(k): v for k, v in json.loads(saida.stdout).items()}


def conferir_fecho(segmento, indice):
    texto = segmento['texto'].strip()
    if segmento['linha'] is not None or not texto.endswith(('.', '?')):
        return False
    if re.search(r'clique|próxima parte|concluir aula|em voz alta', texto, re.I):
        return False
    if indice == 1:
        return texto in ('Teste sua previsão na atividade.', 'Compare sua ideia com o resultado.', 'Faça o teste e confira.', 'Experimente e revise sua previsão.', 'Confira sua hipótese na prática.')
    if indice == 2:
        return texto in ('Confira se a condição vale.', 'Volte ao motivo da escolha.', 'Que detalhe decidiu o caso?', 'Confira o argumento, linha por linha.', 'Guarde o critério que usou.')
    return 3 <= len(texto.split()) <= 14


def frases_do_rever(rever):
    return [normal(f).rstrip('.') for f in re.split(r'(?<=[.?!])\s+', rever[len('No vídeo: '):]) if f.strip()]


def conferir(aulas, jogo, com_core=True):
    erros = []
    resumo = []
    for n in aulas:
        v = REALIZADOR_VIDEO.get(n)
        if not v:
            erros.append(f'aula {n}: falta na fonte')
            continue
        if not v.get('objetivo'):
            erros.append(f'aula {n}: sem objetivo')
        clipes = v['clipes']
        if len(clipes) != len(chaves(n)):
            erros.append(f'aula {n}: {len(clipes)} clipes, esperava {len(chaves(n))}')
        m1, m2 = jogo[n]
        dados_m1 = dados_na_tela(m1)
        respostas = sorted(set(respostas_do_momento(m1)) | set(respostas_do_momento(m2)))
        fronteira_antes = False
        antes_do_jogo = ''
        montados = []
        for i, c in enumerate(clipes):
            nome = f'aula {n}, clipe {i + 1} ({c["titulo"]})'
            try:
                fala, linhas = montar(c)
            except ValueError as e:
                erros.append(f'{nome}: {e}')
                continue
            texto = normal(fala)
            if i < 2:
                antes_do_jogo += ' ' + texto
                fronteira_antes = fronteira_antes or any(l['alvo'] == 'quadro-de-decisao' for l in linhas)
            elif not any(l['alvo'] == 'solucao-em-linhas' for l in linhas):
                erros.append(f'{nome}: “Conferir a solução” não mostra a solução em linhas (alvo solucao-em-linhas)')
            resumo.append((n, i + 1, len(texto.split()), sum(l['pausaS'] or 0 for l in linhas)))
            segundos = round(len(texto.split()) / 2.4) + sum(l['pausaS'] or 0 for l in linhas)
            abertura = n == 1 and i == 0
            montados.append((c, linhas))
            teto = MAXIMO_S + (VOZ_S if tem_voz(linhas) else 0) + (ABERTURA_S if abertura else 0)
            if segundos > teto:
                erros.append(f'{nome}: {segundos} s estimados; o máximo deste clipe é {teto} s (uma ideia por clipe)')
            # 1. convite
            ultimo = c['segmentos'][-1]
            if not conferir_fecho(ultimo, i):
                erros.append(f'{nome}: reveja a síntese, o convite à prática ou o fecho da revisão')
            # 2. pausas
            pausas = [l for l in linhas if l['pausaS']]
            if len(pausas) < 2:
                erros.append(f'{nome}: {len(pausas)} pausa(s); o mínimo é 2')
            if linhas and not linhas[-1]['pausaS']:
                erros.append(f'{nome}: a última linha não é uma pausa de participação')
            # 3. elenco e vocabulário
            if not {'andre', 'debora'} & set(c['elenco']):
                erros.append(f'{nome}: sem André nem Débora no elenco')
            if not re.search(r'\b(André|Débora)\b', fala):
                erros.append(f'{nome}: a fala não cita o André nem a Débora')
            if c['elenco'][0] != H:
                erros.append(f'{nome}: a Helena conduz (primeira do elenco)')
            for quem in c['elenco']:
                if quem not in QUEM.values():
                    erros.append(f'{nome}: {quem} fora do elenco do Realizador')
            for quem in c['elenco'][1:]:
                if quem != 'zappy' and quem not in c['figurino']:
                    erros.append(f'{nome}: {quem} sem figurino')
            for fig in c['figurino'].values():
                if fig not in FIGURINOS:
                    erros.append(f'{nome}: figurino {fig} sem descrição em FIGURINOS')
            if c['cenario'] not in CENARIOS:
                erros.append(f'{nome}: cenário {c["cenario"]} sem descrição em CENARIOS')
            for l in linhas:
                if l['plano'] not in PLANOS or l['transicao'] not in TRANSICOES or l['mecanismo'] not in MECANISMOS:
                    erros.append(f'{nome}: plano, transição ou mecanismo fora do vocabulário em “{l["ancora"]}”')
                for parte in l['atuacao'].split():
                    quem, _, resto = parte.partition(':')
                    pose, _, expr = resto.partition('/')
                    if quem not in QUEM or QUEM[quem] not in c['elenco']:
                        erros.append(f'{nome}: {parte} atua sem estar no elenco')
                    if quem != 'z' and (pose not in POSES or (expr and expr not in EXPRESSOES)):
                        erros.append(f'{nome}: pose ou expressão fora do vocabulário ({parte})')
            # 3b. as vozes do Zappy, do Dedé e da Debinha (contrato comum)
            erros += conferir_clipe(nome, c, fala, linhas, QUEM, abertura=abertura)
            # 4. linguagem
            sem = re.sub(r'\[[^\]]*\]', ' ', fala)
            if re.search(r'\d', sem):
                erros.append(f'{nome}: algarismo na fala (escreva o número por extenso): {re.findall(r"[^.?!]*\d[^.?!]*", sem)[:1]}')
            for padrao, motivo in ((r'[\u2014\u2013\u2015]', 'travessão'), (r'\bcrianças?\b', 'chama quem assiste de criança'),
                                   (r'\baperte\b', '"aperte"'), (r'\bpause o vídeo\b', '"pause o vídeo"'),
                                   (r'\bvamos investigar\b', '"vamos investigar"'),
                                   (r'\b(?:Dedé|Debinha)\b', 'o Dedé e a Debinha adultos são o André e a Débora')):
                if re.search(padrao, sem, re.I):
                    erros.append(f'{nome}: {motivo}')
            # 5. respostas do jogo
            for x in respostas:
                if x >= 11 and x not in dados_m1 and diz_o_numero(texto, x):
                    erros.append(f'{nome}: diz a resposta do Faça você ({extenso(x)})')
            # 6. comparação, plano e palco no clipe antes do jogo
            if i == 1:
                if not any(l['plano'] == 'comparacao' for l in linhas):
                    erros.append(f'{nome}: sem plano de comparação (duas estratégias, o mesmo estado inicial)')
                imagens = ' '.join(l['imagem'] for l in linhas)
                for passo in m1['config'].get('plano', []):
                    if f'“{passo}”' not in imagens:
                        erros.append(f'{nome}: o cartão do plano não mostra “{passo}” (o passo do jogo)')
                if not any(l['alvo'] == 'palco-do-jogo' and l['transicao'] == 'fusao' for l in linhas):
                    erros.append(f'{nome}: não termina no palco do jogo (linha com alvo palco-do-jogo e fusão)')
        if not fronteira_antes:
            erros.append(f'aula {n}: nenhum clipe antes do jogo põe uma decisão à prova no quadro de decisão (alvo quadro-de-decisao)')
        erros += conferir_aula(n, montados)
        # 7. rever
        fonte = v.get('rever') or ()
        if len(fonte) == 2 and fonte[0] == fonte[1]:
            erros.append(f'aula {n}: o rever dos dois momentos é o mesmo')
        if len(fonte) != 2:
            erros.append(f'aula {n}: a fonte precisa de rever=(momento 1, momento 2)')
            fonte = ('', '')
        for k, (m, rever) in enumerate(zip((m1, m2), fonte), 1):
            if com_core and m['rever'] != rever:
                erros.append(f'aula {n}, momento {k}: o rever do core não é o da fonte (core: “{m["rever"]}”)')
            if not rever.startswith('No vídeo: '):
                erros.append(f'aula {n}, momento {k}: rever sem “No vídeo: ”')
                continue
            for frase in frases_do_rever(rever):
                if frase not in antes_do_jogo:
                    erros.append(f'aula {n}, momento {k}: o rever cita “{frase}”, que os vídeos antes do jogo não dizem')
            for x in respostas:
                if re.search(rf'(?<!\d){x}(?!\d)', rever) or (x >= 11 and x not in dados_m1 and diz_o_numero(rever, x)):
                    erros.append(f'aula {n}, momento {k}: o rever traz uma resposta ({x})')
    return erros, resumo


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    aulas = sorted(REALIZADOR_VIDEO) or list(range(1, 69))
    if args:
        a, _, b = args[0].partition('-')
        aulas = list(range(int(a), int(b or a) + 1))
    erros, resumo = conferir(aulas, catalogo(), com_core='--sem-core' not in sys.argv)
    palavras = sum(r[2] for r in resumo)
    segundos = sum(round(r[2] / 2.4) + r[3] for r in resumo)
    if erros:
        print('\n'.join(erros))
        print(f'{len(erros)} problema(s).')
        sys.exit(1)
    print(json.dumps(dict(aulas=len(aulas), clipes=len(resumo), palavras=palavras, segundosEstimados=segundos,
                          maisLongoS=max(round(r[2] / 2.4) + r[3] for r in resumo)), ensure_ascii=False))


if __name__ == '__main__':
    main()
