"""Confere a FONTE dos vídeos do Visionário contra o jogo do Faça você, sem gerar nem escrever nada.

    python docs/aulas-interativas/matematica-olimpica/producao/visionario_video/checar.py             (todas as aulas)
    python docs/aulas-interativas/matematica-olimpica/producao/visionario_video/checar.py 9-12        (só essas aulas)
    python docs/aulas-interativas/matematica-olimpica/producao/visionario_video/checar.py --sem-core  (o rever da fonte
        ainda não foi copiado para o core: confere o da fonte e não compara com o do jogo)

Roda antes do `gerar_conteudo.py --faixa visionario`; o `conferir.py` da pasta `producao-flat2d/` confere depois
os arquivos gerados. Aqui:
1. cada aula tem objetivo e 3 clipes (aulas 1 a 23) ou 2 (aulas 24 a 42); o último segmento é o convite certo
   (“Agora clique em Próxima parte.”, “Para descobrir, clique em Próxima parte.” no clipe que vem antes do jogo,
   “Quando terminar, clique em Concluir aula.” no clipe “Prova ou contraexemplo”, que fecha a aula);
2. a âncora de cada linha está no trecho, há no mínimo duas pausas por clipe, a última linha é uma pausa e o
   clipe cabe em MAXIMO_S segundos estimados (uma ideia por clipe);
3. elenco, figurino, cenário, poses, expressões, planos, mecanismos e transições existem no vocabulário e no
   acervo (`FIGURINOS`, `CENARIOS`); todo clipe tem e cita o Dedé ou a Debinha (versão Visionário); o Zappy
   segue o contrato (`zappy_no_video.py`: fala com a voz dele, uma frase inteira de até catorze palavras, nunca
   na pausa) e entra no máximo uma vez por aula, fora do palco do jogo;
4. a fala não tem algarismos (número se escreve por extenso, para a voz), travessão, “criança”, “aperte”,
   “pause o vídeo” nem “vamos investigar”;
5. nenhum clipe diz a resposta do Faça você (os números de 11 para cima das respostas dos dois momentos,
   lidas do catálogo `AULAS_VISIONARIO`: os `certo` da solução e os números soltos dela), a não ser um dado do
   próprio caso do momento 1 (um número da fala do começo dele);
6. o clipe que vem antes do jogo compara dois métodos (um plano `comparacao`), mostra o plano do momento 1
   com as mesmas palavras do jogo (entre aspas) e termina no palco do jogo; antes do jogo, algum clipe põe uma
   afirmação geral à prova no quadro de fronteira (alvo `quadro-de-fronteira`, o gesto da fronteira do jogo), e
   o clipe 3 das aulas 1 a 23 escreve um argumento em linhas (alvo `prova-em-linhas`) e testa a fronteira dele;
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
sys.path.insert(0, str(ROOT / 'docs/propostas/aulas-animadas-2026-12-21'))
from visionario_video import VISIONARIO_VIDEO, CENARIOS, FIGURINOS, H, chaves, montar  # noqa: E402
from zappy_no_video import POSES as POSES_DO_ZAPPY, conferir_zappy  # noqa: E402

POSES = ['repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar', 'contar-dedos', 'surpresa', 'comemorar', 'sentado', 'agachado', 'olhos-fechados']
EXPRESSOES = ['neutra', 'curiosa', 'duvida', 'descoberta', 'atencao', 'satisfeita']
PLANOS = ['conjunto', 'medio', 'proximo', 'detalhe', 'comparacao', 'superior']
MECANISMOS = ['aparecer', 'contorno', 'contar', 'mover', 'copiar', 'separar-juntar', 'comparar', 'barra', 'trajeto', 'troca-estado', 'lugar-vazio', 'analogia', 'nenhum']
TRANSICOES = [None, 'corte', 'fusao', 'deslocamento', 'iris']
QUEM = {'h': 'helena', 'd': 'dede-visionario', 'b': 'debinha-visionario', 'z': 'zappy'}
# Teto de um clipe, pela fala (2,4 palavras por segundo) e com as pausas.
MAXIMO_S = 120
# A abertura do curso (25 a 30 s) vem antes da história, no primeiro clipe da aula 1.
ABERTURA_S = 35

FORA_DAS_RESPOSTAS = {'previsao', 'revisao', 'fronteira', 'erros', 'mechanic', 'explanation'}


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
            if re.match(r'\s+(?:mil\b|e\s+(?:um|uma|dois|duas|três|quatro|cinco|seis|sete|oito|nove)\b)', depois):
                continue
            if re.search(r'\bmil\s+$', antes):
                continue
            return True
    return False


def normal(texto):
    return unicodedata.normalize('NFC', re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', texto))).strip().lower()


def catalogo():
    codigo = ("import { AULAS_VISIONARIO } from './packages/core/src/activity-games/aulas-visionario';"
              "console.log(JSON.stringify(AULAS_VISIONARIO))")
    saida = subprocess.run(['bun', '-e', codigo], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', check=True)
    return {int(k): v for k, v in json.loads(saida.stdout).items()}


def convite_esperado(numero, indice, total):
    if indice == total - 1:
        return 'Quando terminar, clique em Concluir aula.' if numero <= 23 else 'Para descobrir, clique em Próxima parte.'
    if indice == 1:
        return 'Para descobrir, clique em Próxima parte.'
    return 'Agora clique em Próxima parte.'


def frases_do_rever(rever):
    return [normal(f).rstrip('.') for f in re.split(r'(?<=[.?!])\s+', rever[len('No vídeo: '):]) if f.strip()]


def conferir(aulas, jogo, com_core=True):
    erros = []
    resumo = []
    for n in aulas:
        v = VISIONARIO_VIDEO.get(n)
        if not v:
            erros.append(f'aula {n}: falta na fonte')
            continue
        if not v.get('objetivo'):
            erros.append(f'aula {n}: sem objetivo')
        clipes = v['clipes']
        if len(clipes) != len(chaves(n)):
            erros.append(f'aula {n}: {len(clipes)} clipes, esperava {len(chaves(n))}')
        m1, m2 = jogo[n]
        dados_m1 = {int(x) for x in re.findall(r'\d+', m1['prompt'])}
        respostas = sorted(set(respostas_do_momento(m1)) | set(respostas_do_momento(m2)))
        fronteira_antes = False
        antes_do_jogo = ''
        clipes_com_zappy = 0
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
                fronteira_antes = fronteira_antes or any(l['alvo'] == 'quadro-de-fronteira' for l in linhas)
            elif not any(l['alvo'] == 'prova-em-linhas' for l in linhas):
                erros.append(f'{nome}: “Prova ou contraexemplo” não mostra o argumento em linhas (alvo prova-em-linhas)')
            resumo.append((n, i + 1, len(texto.split()), sum(l['pausaS'] or 0 for l in linhas)))
            segundos = round(len(texto.split()) / 2.4) + sum(l['pausaS'] or 0 for l in linhas)
            abertura = n == 1 and i == 0
            if abertura and ('Vamos começar?' not in fala or 'zappy' not in c['elenco']):
                erros.append(f'{nome}: o primeiro clipe do curso abre com a Helena, o Zappy e “Vamos começar?” (STORYBOARD-EDISVG.md, A abertura do curso)')
            if segundos > MAXIMO_S + (ABERTURA_S if abertura else 0):
                erros.append(f'{nome}: {segundos} s estimados; o máximo por clipe é {MAXIMO_S} s (uma ideia por clipe)')
            # 1. convite
            ultimo = c['segmentos'][-1]
            esperado = convite_esperado(n, i, len(clipes))
            if ultimo['linha'] is not None or ultimo['texto'] != esperado:
                erros.append(f'{nome}: o último segmento precisa ser X(..., "{esperado}")')
            # 2. pausas
            pausas = [l for l in linhas if l['pausaS']]
            if len(pausas) < 2:
                erros.append(f'{nome}: {len(pausas)} pausa(s); o mínimo é 2')
            if linhas and not linhas[-1]['pausaS']:
                erros.append(f'{nome}: a última linha não é uma pausa de participação')
            # 3. elenco e vocabulário
            if not {'dede-visionario', 'debinha-visionario'} & set(c['elenco']):
                erros.append(f'{nome}: sem Dedé nem Debinha no elenco')
            if not re.search(r'\b(Dedé|Debinha)\b', fala):
                erros.append(f'{nome}: a fala não cita o Dedé nem a Debinha')
            if c['elenco'][0] != H:
                erros.append(f'{nome}: a Helena conduz (primeira do elenco)')
            for quem in c['elenco']:
                if quem not in QUEM.values():
                    erros.append(f'{nome}: {quem} fora do elenco do Visionário')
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
                    if quem == 'z':
                        if pose not in POSES_DO_ZAPPY or l['pausaS']:
                            erros.append(f'{nome}: o Zappy fora da arte oficial ou na pausa ({parte})')
                        if l['alvo'] == 'palco-do-jogo':
                            erros.append(f'{nome}: o Zappy no palco do jogo, perto do resultado')
                    elif pose not in POSES or (expr and expr not in EXPRESSOES):
                        erros.append(f'{nome}: pose ou expressão fora do vocabulário ({parte})')
            # 3b. o Zappy, pelo contrato comum (os eventos saem da atuação, como no cenas.json)
            eventos = []
            for l in linhas:
                for parte in l['atuacao'].split():
                    quem, _, resto = parte.partition(':')
                    if quem in QUEM:
                        e = dict(ancora=l['ancora'], alvo=QUEM[quem], pose=resto.partition('/')[0])
                        if quem == 'h' and l['pausaS']:
                            e['pausaS'] = l['pausaS']
                        eventos.append(e)
            for problema in conferir_zappy(dict(elenco=c['elenco'], eventos=eventos), re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()):
                erros.append(f'{nome}: {problema}')
            if 'zappy' in c['elenco']:
                clipes_com_zappy += 1
            # A Helena não cita nem repete a fala do Zappy: ela responde pelo nome ("Boa pergunta, Zappy!").
            segs = c['segmentos']
            for k, sg in enumerate(segs):
                if sg['linha'] is not None and 'z:falando' in sg['linha']['atuacao']:
                    seguinte = segs[k + 1]['texto'] if k + 1 < len(segs) else ''
                    if 'Zappy' not in seguinte:
                        erros.append(f'{nome}: depois da fala do Zappy, a Helena responde pelo nome (“Boa pergunta, Zappy!”)')
            # 4. linguagem
            sem = re.sub(r'\[[^\]]*\]', ' ', fala)
            if re.search(r'\d', sem):
                erros.append(f'{nome}: algarismo na fala (escreva o número por extenso): {re.findall(r"[^.?!]*\d[^.?!]*", sem)[:1]}')
            for padrao, motivo in ((r'[\u2014\u2013\u2015]', 'travessão'), (r'\bcrianças?\b', 'chama quem assiste de criança'),
                                   (r'\baperte\b', '"aperte"'), (r'\bpause o vídeo\b', '"pause o vídeo"'),
                                   (r'\bvamos investigar\b', '"vamos investigar"')):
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
            erros.append(f'aula {n}: nenhum clipe antes do jogo põe uma afirmação à prova no quadro de fronteira (alvo quadro-de-fronteira)')
        if clipes_com_zappy > 1:
            erros.append(f'aula {n}: o Zappy entra em {clipes_com_zappy} clipes; no máximo um por aula')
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
    aulas = sorted(VISIONARIO_VIDEO) or list(range(1, 43))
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
