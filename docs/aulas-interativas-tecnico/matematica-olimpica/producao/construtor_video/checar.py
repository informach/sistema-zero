"""Confere a FONTE dos vídeos do Construtor contra o jogo do Faça você, sem gerar nem escrever nada.

    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/construtor_video/checar.py          (todas as aulas)
    python docs/aulas-interativas-tecnico/matematica-olimpica/producao/construtor_video/checar.py 6-10     (só essas aulas)

Roda antes do `gerar_conteudo.py --faixa construtor`; o `conferir.py` da pasta `producao-flat2d/` confere depois
os arquivos gerados. Aqui:
1. cada aula tem objetivo, resumo, engano e verificação, e de 3 a 4 clipes (duas ou três ideias e o engano comum); o
   último segmento é o convite certo
   (“Agora clique em Próxima parte.”, “Para descobrir, clique em Próxima parte.” no clipe que vem antes do jogo,
   “Quando terminar, clique em Concluir aula.” no engano que fecha a aula);
2. a âncora de cada linha está no trecho, há no mínimo duas pausas por clipe, a última linha é uma pausa e o
   clipe cabe em MAXIMO_S segundos estimados (mais VOZ_S com as vozes e ABERTURA_S na abertura do curso);
3. elenco, figurino, cenário, poses, expressões, planos, mecanismos e transições existem no vocabulário e no
   acervo (`FIGURINOS`, `CENARIOS`); todo clipe tem e cita o Dedé ou a Debinha; as vozes seguem o
   contrato (`vozes_no_video.py`, com `zappy_no_video.py`): o Zappy fala com a voz dele, uma frase inteira de até
   catorze palavras, nunca na pausa nem no palco do jogo, a Helena responde pelo nome, e ele entra no máximo uma
   vez por aula; o Dedé ou a Debinha dizem uma frase curta com a própria voz em um clipe por aula no máximo, nunca
   no clipe do Zappy; o primeiro clipe do curso abre com a Helena, o Zappy e “Vamos começar?”;
4. a fala não tem algarismos (número se escreve por extenso, para a voz), travessão, “criança”, “aperte”,
   “pause o vídeo”;
5. nenhum clipe diz a resposta do Faça você (os números que o jogo pede, de 11 para cima, por extenso, lidos da
   solução de cada momento), a não ser um dado do próprio caso do momento 1 ou o que está em LIBERADOS;
6. o clipe que vem antes do jogo mostra o plano do momento 1 com as mesmas palavras do jogo (entre aspas) e
   termina no palco do jogo;
7. o “rever” de cada momento (packages/core/src/activity-games/explorador/construtor-ano-1.ts a -3.ts) começa com
   “No vídeo: ”, cada frase dele é dita nos vídeos que vêm ANTES do jogo e ele não traz a resposta.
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
from construtor_video import CENARIOS, CONSTRUTOR_VIDEO, FIGURINOS, H, TITULOS, montar  # noqa: E402
from vozes_no_video import ABERTURA_S, VOZ_S, conferir_aula, conferir_clipe, tem_voz  # noqa: E402

POSES = ['repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar', 'contar-dedos', 'surpresa', 'comemorar', 'sentado', 'agachado', 'olhos-fechados', 'falando']
EXPRESSOES = ['neutra', 'curiosa', 'duvida', 'descoberta', 'atencao', 'satisfeita']
PLANOS = ['conjunto', 'medio', 'proximo', 'detalhe', 'comparacao', 'superior']
MECANISMOS = ['aparecer', 'contorno', 'contar', 'mover', 'copiar', 'separar-juntar', 'comparar', 'barra', 'trajeto', 'troca-estado', 'lugar-vazio', 'analogia', 'nenhum']
TRANSICOES = [None, 'corte', 'fusao', 'deslocamento', 'iris']
QUEM = {'h': 'helena', 'd': 'dede-crianca', 'b': 'debinha-crianca', 'z': 'zappy'}
# Teto de um clipe, pela fala (2,4 palavras por segundo) e com as pausas.
MAXIMO_S = 90

# Números que são resposta de alguma lacuna e mesmo assim podem ser ditos no vídeo, com o motivo: partes de uma conta que
# aparecem em qualquer exemplo (dezenas redondas) ou o nome de uma casa. As potências de dez já ficam de fora.
LIBERADOS = {
    6: {200, 60, 30, 300, 40},  # os pedaços redondos do retângulo; a soma continua proibida
}


def _certos(valor):
    """Os números que a solução de um momento pede (os `certo` do registro e das lacunas)."""
    out = []
    if isinstance(valor, dict):
        for k, v in valor.items():
            if k == 'certo' and isinstance(v, (int, float)) and not isinstance(v, bool):
                out.append(v)
            elif k != 'erros':
                out += _certos(v)
    elif isinstance(valor, list):
        for v in valor:
            out += _certos(v)
    return out


def respostas_da_aula(numero, momentos):
    certos = [int(x) for m in momentos for x in _certos(m.get('solution')) if float(x).is_integer()]
    return sorted({x for x in certos if x not in LIBERADOS.get(numero, ()) and not re.fullmatch(r'10*', str(x))})


UNIDADES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze',
            'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove']
DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']
CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos']



def dados_na_tela(m1):
    """Os números que o momento 1 do Faça você já dá a quem joga: os do pedido, os do primeiro nível da config
    (números e listas de números), os da pergunta da previsão e, no tempo (`aula_con_tempo`), a duração que a tela
    mostra em blocos. Desde a revisão do Faça você (22/12/2026) o pedido não repete o dado que a tela mostra, e o vídeo
    pode dizer esse dado."""
    cfg = m1['config']
    # O ponto separa os milhares e a vírgula, os centavos: lidos inteiros e em pedaços.
    dados = {int(x) for x in re.findall(r'\d+', m1['prompt'].replace('.', ''))}

    def andar(v):
        if isinstance(v, dict):
            for k, x in v.items():
                if k not in ('registro', 'lacunas'):
                    andar(x)
        elif isinstance(v, list):
            for x in v:
                andar(x)
        elif isinstance(v, str):
            dados.update(int(x) for x in re.findall(r'\d+', v.replace('.', '')))
        elif isinstance(v, (int, float)) and not isinstance(v, bool) and float(v).is_integer():
            dados.add(int(v))

    andar(cfg)
    pergunta = (cfg.get('previsao') or {}).get('pergunta', '')
    dados |= {int(x) for x in re.findall(r'\d+', pergunta)}
    if cfg.get('mechanic') == 'aula_con_tempo' and 'passo' in cfg and 'blocos' in cfg:
        dados.add(cfg['passo'] * cfg['blocos'])
    return dados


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


def contem_por_extenso(texto, n):
    """O número n aparece por extenso no texto, inteiro ou como parte de um maior."""
    return any(re.search(rf'(?<![\wà-ú]){re.escape(f)}(?![\wà-ú])', texto.lower()) for f in formas(n))


def normal(texto):
    return unicodedata.normalize('NFC', re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', texto))).strip().lower()


def catalogo():
    codigo = ("import { AULAS_CONSTRUTOR_ANO } from './packages/core/src/activity-games/aulas-construtor-ano';"
              "console.log(JSON.stringify(AULAS_CONSTRUTOR_ANO))")
    saida = subprocess.run(['bun', '-e', codigo], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', check=True)
    return {int(k): v for k, v in json.loads(saida.stdout).items()}


def convite_esperado(indice, total):
    if indice == total - 1:
        return 'Quando terminar, clique em Concluir aula.'
    if indice == total - 2:
        return 'Para descobrir, clique em Próxima parte.'
    return 'Agora clique em Próxima parte.'


def conferir(aulas, jogo):
    erros = []
    resumo = []
    for n in aulas:
        v = CONSTRUTOR_VIDEO.get(n)
        if not v:
            erros.append(f'aula {n}: falta na fonte')
            continue
        for campo in ('objetivo', 'teoria', 'erro', 'experiencia', 'verificacao', 'prerequisitos'):
            if not v.get(campo):
                erros.append(f'aula {n}: sem {campo}')
        clipes = v['clipes']
        if not 3 <= len(clipes) <= 4:
            erros.append(f'aula {n}: {len(clipes)} clipes; são duas ou três ideias e o engano comum')
        if clipes and not clipes[-1]['titulo'].startswith('Olho no engano: '):
            erros.append(f'aula {n}: o último clipe é o “Olho no engano: …”')
        momentos = jogo[n]
        m1 = momentos[0]
        ultimo_antes = len(clipes) - 2
        respostas = respostas_da_aula(n, momentos)
        # O pedido também traz número por extenso ("Monte nas casas o número duzentos e cinco mil e quarenta").
        dados_m1 = dados_na_tela(m1) | {x for x in respostas if x >= 11 and contem_por_extenso(m1['prompt'], x)}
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
            if i <= ultimo_antes:
                antes_do_jogo += ' ' + texto
            resumo.append((n, i + 1, len(texto.split()), sum(l['pausaS'] or 0 for l in linhas)))
            segundos = round(len(texto.split()) / 2.4) + sum(l['pausaS'] or 0 for l in linhas)
            abertura = n == 1 and i == 0
            montados.append((c, linhas))
            teto = MAXIMO_S + (VOZ_S if tem_voz(linhas) else 0) + (ABERTURA_S if abertura else 0)
            if segundos > teto:
                erros.append(f'{nome}: {segundos} s estimados; o máximo deste clipe é {teto} s (uma ideia por clipe)')
            # 1. convite
            ultimo = c['segmentos'][-1]
            esperado = convite_esperado(i, len(clipes))
            if ultimo['linha'] is not None or ultimo['texto'] != esperado:
                erros.append(f'{nome}: o último segmento precisa ser X(..., "{esperado}")')
            # 2. pausas
            pausas = [l for l in linhas if l['pausaS']]
            if len(pausas) < 2:
                erros.append(f'{nome}: {len(pausas)} pausa(s); o mínimo é 2')
            if linhas and not linhas[-1]['pausaS']:
                erros.append(f'{nome}: a última linha não é uma pausa de participação')
            # 3. elenco e vocabulário
            if not {'dede-crianca', 'debinha-crianca'} & set(c['elenco']):
                erros.append(f'{nome}: sem Dedé nem Debinha no elenco')
            if not re.search(r'\b(Dedé|Debinha)\b', fala):
                erros.append(f'{nome}: a fala não cita o Dedé nem a Debinha')
            if c['elenco'][0] != H:
                erros.append(f'{nome}: a Helena conduz (primeira do elenco)')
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
                                   (r'\baperte\b', '"aperte"'), (r'\bpause o vídeo\b', '"pause o vídeo"')):
                if re.search(padrao, sem, re.I):
                    erros.append(f'{nome}: {motivo}')
            # 5. respostas do jogo
            for x in respostas:
                if x >= 11 and x not in dados_m1 and diz_o_numero(texto, x):
                    erros.append(f'{nome}: diz a resposta do Faça você ({extenso(x)})')
            # 6. plano e palco no clipe antes do jogo
            if i == ultimo_antes:
                imagens = ' '.join(l['imagem'] for l in linhas)
                for passo in m1['config'].get('plano', []):
                    if f'“{passo}”' not in imagens:
                        erros.append(f'{nome}: o cartão do plano não mostra “{passo}” (o passo do jogo)')
                if not any(l['alvo'] == 'palco-do-jogo' and l['transicao'] == 'fusao' for l in linhas):
                    erros.append(f'{nome}: não termina no palco do jogo (linha com alvo palco-do-jogo e fusão)')
        erros += conferir_aula(n, montados)
        # 7. rever
        for k, m in enumerate(momentos, 1):
            rever = m['rever']
            if not rever.startswith('No vídeo: '):
                erros.append(f'aula {n}, momento {k}: rever sem “No vídeo: ”')
                continue
            for frase in re.split(r'(?<=[.?!])\s+', rever[len('No vídeo: '):]):
                frase = normal(frase).rstrip('.')
                if frase and frase not in antes_do_jogo:
                    erros.append(f'aula {n}, momento {k}: o rever cita “{frase}”, que os vídeos antes do jogo não dizem')
            for x in respostas:
                if re.search(rf'(?<!\d){x}(?!\d)', rever) or (x >= 11 and x not in dados_m1 and diz_o_numero(rever, x)):
                    erros.append(f'aula {n}, momento {k}: o rever traz uma resposta ({x})')
    return erros, resumo


def main():
    aulas = list(range(1, len(TITULOS) + 1))
    if len(sys.argv) > 1:
        a, _, b = sys.argv[1].partition('-')
        aulas = list(range(int(a), int(b or a) + 1))
    erros, resumo = conferir(aulas, catalogo())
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
