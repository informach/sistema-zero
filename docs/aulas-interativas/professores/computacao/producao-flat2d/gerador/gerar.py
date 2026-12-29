"""Gerador da camada da sala de aula de "Ensinar pensamento computacional". Uso, na raiz do repositório:

    python docs/aulas-interativas/professores/computacao/producao-flat2d/gerador/gerar.py [--escrever]

Sem --escrever, só confere e mostra tamanho, duração estimada e quem fala em cada clipe.
Com --escrever, escreve os storyboards, o cenas.json, os lotes de voz e o educadores.json, que o gerador das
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
from educadores import AULAS, TOM  # noqa: E402

REPO = Path(__file__).resolve().parents[6]
CURSO = REPO / 'docs/aulas-interativas/professores/computacao'
PROD = CURSO / 'producao-flat2d'
ESCREVER = '--escrever' in sys.argv
sys.path.insert(0, str(REPO / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import conferir_criancas, conferir_zappy, falas_do_elenco, tom  # noqa: E402

PREFIXO = 'computacao-realizador-educadores'
J = 'julio'
CRIANCAS = {'debinha-crianca', 'dede-crianca'}
JOVENS = {f'{q}-{v}' for q in ('debinha', 'dede') for v in ('inventor', 'arquiteto', 'visionario')}
ELENCO = {J} | CRIANCAS | JOVENS
VERSAO = {'crianca': 'criança', 'inventor': 'Inventor', 'arquiteto': 'Arquiteto', 'visionario': 'Visionário'}
IDADE = {'crianca': '5 a 10 anos', 'inventor': '11 e 12 anos', 'arquiteto': '13 e 14 anos', 'visionario': '15 a 17 anos'}


def nome(ator):
    return 'Júlio' if ator == J else ('Debinha' if ator.startswith('debinha') else 'Dedé')


def nome_no_elenco(ator):
    if ator == J:
        return 'Júlio (professor)'
    v = ator.split('-')[1]
    return f'{nome(ator)} {VERSAO[v]}, {IDADE[v]}'


TAGS = set(json.loads((REPO / 'docs/aulas-interativas-tecnico/qa/direcoes-voz.json').read_text(encoding='utf-8'))) - {'[long pause]'}
PLANO = {'conjunto': 'conjunto', 'medio-da-professora': 'médio do professor', 'proximo': 'próximo',
         'detalhe': 'detalhe', 'comparacao': 'comparação', 'superior': 'superior'}
MECS = {'aparecer', 'contorno-progressivo', 'contar', 'mover', 'copiar', 'separar-e-juntar',
        'comparar-lado-a-lado', 'barra-em-escala-fixa', 'trajeto', 'troca-de-estado', 'lugar-vazio-pulsando'}
POSES = {'repouso', 'apontar-e', 'apontar-d', 'apresentar', 'palma', 'maos-ao-alto', 'escuta', 'pensar',
         'contar-dedos', 'surpresa', 'comemorar', 'joinha-cima', 'joinha-baixo'}
EXPRS = {'neutra', 'curiosa', 'duvida', 'descoberta', 'atencao', 'satisfeita'}
# O "nós" de sala de aula (DIRETRIZES-PEDAGOGICAS.md): o Júlio fala de professor para professor, com "você".
NOS = re.compile(r'\b(nosso|nossa|nossos|nossas|precisamos|podemos|vamos)\b', re.I)
# Habilidades da BNCC Computação citadas no Na sala de aula: precisam existir no anexo oficial transcrito.
BNCC_TXT = (REPO / 'docs/familias-e-escolas/especificacao/bncc-computacao-anexo-parecer-cne-ceb-2-2022.txt').read_text(encoding='utf-8')
CODIGO = re.compile(r'\b(E[IFM]\d{2}CO\d{2,3})\b')
CENAS = {**C1, **C2, **C3}


def bncc_do_codigo(codigo):
    """O texto da habilidade, como está no roteiro de BNCC da faixa (a mesma fonte do gerador das formações)."""
    for faixa in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario'):
        texto = (REPO / f'docs/aulas-interativas/{faixa}/computacao/roteiros/BNCC.md').read_text(encoding='utf-8')
        m = re.search('## ' + codigo + r'[^\n]*\n\n([^\n]+)', texto)
        if m:
            return m[1]
    m = re.search(r'\(' + codigo + r'\) ([^\n]+)', BNCC_TXT)
    return m[1].strip() if m else None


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


def linha_da_voz(eventos):
    """A linha "Voz da Debinha" ou "Voz do Dedé" do storyboard. Neste curso quem grava o clipe inteiro é o Júlio."""
    linhas = []
    for quem, f in falas_do_elenco(eventos):
        v = quem.split('-')[1]
        de = 'da Debinha' if quem.startswith('debinha') else 'do Dedé'
        linhas.append(f'**Voz {de} ({VERSAO[v]}, {IDADE[v]}):** “{f}” O Júlio grava o clipe inteiro, com esta frase; '
                      f'na montagem, a voz {"dela" if quem.startswith("debinha") else "dele"} entra no lugar '
                      f'(`vozes/{lote_de(quem)}`).')
    return ['', *linhas] if linhas else []


def lote_de(quem):
    """Uma tomada por versão do acervo: neste curso há turmas de várias idades, e a voz tem a idade da versão."""
    return f'{quem}-videos.elevenlabs.txt'


def lotes_por_versao(clipes):
    por = {}
    for c in clipes:
        for e in c['eventos']:
            if e.get('pose') == 'falando' and e.get('alvo') in CRIANCAS | JOVENS:
                por.setdefault(lote_de(e['alvo']), []).append(tom(e['ancora'], e) + e['ancora'])
    return {a: '\n\n[long pause]\n\n'.join(v) + '\n' for a, v in sorted(por.items())}


def caso_em_linha(a):
    """A linha do caso no formato do gerador das formações (14 campos)."""
    k = a['caso']
    linha = [a['nome'], k['situacao']]
    for texto, efeito in k['intervencoes']:
        linha += [texto, efeito]
    return linha + [k['pergunta'], k['certa'], *k['erradas'], k['explicacao'], a['sem_tela']]


def paragrafos(a):
    return list(a['sala']) if isinstance(a['sala'], tuple) else [a['sala']]


problemas = []
clipes = []
if [a['aula'] for a in AULAS] != list(range(1, 22)):
    problemas.append('educadores.py precisa ter as 21 aulas, na ordem')
if sorted(CENAS) != [(n, p) for n in range(1, 22) for p in (1, 2)]:
    problemas.append(f'as cenas precisam cobrir os 42 clipes; faltam {sorted(set((n, p) for n in range(1, 22) for p in (1, 2)) - set(CENAS))}')
_falas = set()
apresentacoes = []
for a in AULAS:
    n = a['aula']
    k = a['caso']
    textos = [a['nome'], *paragrafos(a), a['pista'], a['sem_tela'], *caso_em_linha(a)]
    for t in textos:
        if '—' in t or '–' in t or '|' in t or '\n' in t:
            problemas.append(f'aula {n}: travessão, barra vertical ou quebra de linha em "{t[:50]}"')
        if NOS.search(t):
            problemas.append(f'aula {n}: "nós" de sala de aula em "{t[:60]}"')
    sala = paragrafos(a)
    if n <= 15:
        if len(sala) != 2 or not sala[0].startswith('Com turmas de 5 a 10 anos') or not sala[1].startswith('Com turmas de 11 a 17 anos'):
            problemas.append(f'aula {n}: o Na sala de aula das aulas 1 a 15 tem um parágrafo para turmas de 5 a 10 anos e outro para 11 a 17')
        for par in sala:
            codigos = CODIGO.findall(par)
            if len(codigos) != 1 or codigos[0] not in BNCC_TXT or not bncc_do_codigo(codigos[0]):
                problemas.append(f'aula {n}: cada parágrafo cita uma habilidade da BNCC Computação da turma, que existe no anexo: {codigos}')
    elif len(sala) != 1 or not sala[0].startswith('Com turmas de'):
        problemas.append(f'aula {n}: o Na sala de aula das aulas 16 a 21 é um parágrafo da faixa da turma')
    # O texto lido logo antes da situação não pode trazer a resposta nem a intervenção recomendada.
    for proibido in (k['certa'], k['intervencoes'][0][0], k['situacao']):
        if len(proibido.split()) >= 3 and any(proibido.rstrip('.?').lower() in p.lower() for p in sala):
            problemas.append(f'aula {n}: o Na sala de aula entrega a prática ("{proibido[:50]}")')
    if len({k['certa'], *k['erradas']}) != 3 or len(k['intervencoes']) != 3:
        problemas.append(f'aula {n}: o caso precisa de três intervenções e de três respostas diferentes')
    vozes_na_aula = 0
    for c in a['clipes']:
        c['aula'] = n
        c['id'] = cid(n, c['p'])
        c.update(CENAS.get((n, c['p']), {}))
        f = limpa(c['fala'])
        c['limpa'] = f
        if 'Eu sou o Júlio' in f:
            apresentacoes.append(c['id'])
        if not c.get('rows'):
            problemas.append(f"{c['id']}: sem cena (cenas_*.py)")
            continue
        if '—' in c['fala'] or '–' in c['fala']:
            problemas.append(f"{c['id']}: travessão")
        problemas += [f"{c['id']}: tag fora da lista da casa {t}" for t in re.findall(r'\[[^\]]*\]', c['fala']) if t not in TAGS]
        if NOS.search(f):
            problemas.append(f"{c['id']}: \"nós\" de sala de aula na fala")
        if 'Helena' in f or 'Zappy' in f:
            problemas.append(f"{c['id']}: a Helena e o Zappy não entram nos clipes próprios dos educadores")
        # O vídeo explica e passa a vez: nunca diz a resposta nem conta a situação da prática.
        for proibido in (k['certa'], k['situacao'], *[t for t, _ in k['intervencoes']]):
            # Respostas de uma ou duas palavras aparecem em qualquer fala; conferem-se as frases.
            if len(proibido.split()) >= 3 and proibido.rstrip('.?').lower() in f.lower():
                problemas.append(f"{c['id']}: a fala entrega a prática (\"{proibido}\")")
        fim = re.split(r'(?<=[.?!])\s+', f)[-1]
        if n <= 15 and c['p'] == 1 and not fim.startswith('No próximo vídeo'):
            problemas.append(f"{c['id']}: o vídeo da turma de 5 a 10 anos termina apontando o próximo vídeo")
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
                    problemas.append(f"{c['id']}: a fala \"{r[0]}\" precisa vir depois de {esperado} na voz do Júlio")
        pausas_fala = c['fala'].count('[short pause]')
        pausas = [r[8] for r in c['rows'] if r[8]]
        if pausas_fala != len(pausas) or pausas != [4, 7]:
            problemas.append(f"{c['id']}: {pausas_fala} [short pause] na fala e pausas {pausas} no storyboard (o contrato do curso é 4 s e 7 s)")
        elenco = c.get('elenco', [])
        if not set(elenco) <= ELENCO or J not in elenco:
            problemas.append(f"{c['id']}: elenco fora do curso: {elenco}")
        if n <= 15 and c['p'] == 1 and not set(elenco) & CRIANCAS:
            problemas.append(f"{c['id']}: o vídeo da turma de 5 a 10 anos tem a Debinha ou o Dedé criança")
        if n <= 15 and c['p'] == 2 and not set(elenco) & JOVENS:
            problemas.append(f"{c['id']}: o vídeo da turma de 11 a 17 anos tem a Debinha ou o Dedé adolescente")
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
                if pose not in POSES | ({'falando'} if ator != J else set()) or expr not in EXPRS:
                    problemas.append(f"{c['id']}: pose ou expressão fora do vocabulário: {ator} {pose} {expr}")
            if r[8] and not any(ev[0] == J and ev[1] == 'escuta' for ev in r[5]):
                problemas.append(f"{c['id']}: pausa sem o Júlio em escuta em {ancora}")
            if r[8] and any(ev[1] not in ('escuta', 'pensar', 'repouso') for ev in r[5]):
                problemas.append(f"{c['id']}: alguém se mexe na pausa em {ancora}")
        usados = {r[2] for r in c['rows']}
        problemas += [f"{c['id']}: objeto sem uso no storyboard: {o}" for o in c['objetos'] if o not in usados]
        problemas += [f"{c['id']}: {e} no elenco sem nenhuma atuação" for e in elenco
                      if not any(ator == e for r in c['rows'] for ator, _, _ in r[5])]
        clipe = {'elenco': elenco, 'eventos': eventos_do_clipe(c)}
        problemas += [f"{c['id']}: {e}" for e in conferir_zappy(clipe, f) + conferir_criancas(clipe, f)]
        vozes = [q for q, _ in falas_do_elenco(clipe['eventos'])]
        vozes_na_aula += bool(vozes)
        c['dur'] = round(len(f) / 13.5 + sum(pausas))
        c['vozes'] = vozes
        clipes.append(c)
        print(c['id'], len(f), 'car', c['dur'], 's', ' '.join(vozes))
    if vozes_na_aula > 1:
        problemas.append(f'aula {n}: a Debinha ou o Dedé falam em mais de um clipe da aula')
if apresentacoes != [cid(1, 1)]:
    problemas.append(f'o Júlio se apresenta uma vez, no primeiro clipe próprio do curso: {apresentacoes}')
problemas += [f'TOM sem fala correspondente: {k}' for k in TOM if k not in _falas]
if problemas:
    print('\n'.join(problemas))
    sys.exit(1)
print(f"total: {sum(c['dur'] for c in clipes)} s em {len(clipes)} clipes, {sum(bool(c['vozes']) for c in clipes)} com a voz de um estudante")
if not ESCREVER:
    sys.exit(0)


def frase(r):
    img = r[4].rstrip('.')
    return img + (f'. **Pausa de {r[8]} s.**' if r[8] else '.')


def atuacao(r):
    partes = [f'{nome(a)} `{p}`' for a, p, _ in r[5]]
    txt = '; '.join(partes)
    if r[8]:
        txt += ', boca em repouso, ninguém se mexe'
    return txt


referencias = json.loads((CURSO / 'nativo/referencias-bncc.json').read_text(encoding='utf-8'))
cenas = {'curso': PREFIXO, 'versao': 1, 'clipes': []}
educadores_json = {}
for a in AULAS:
    n = a['aula']
    codigos = ', '.join(x['code'] for x in referencias[f'{PREFIXO}-aula-{n}'])
    k = a['caso']
    if n <= 15:
        parte1 = (f'**Parte 1, entender a ideia:** os dois vídeos da Computação do Realizador, sem nenhuma mudança '
                  f'(`computacao-realizador-a{n:02d}-p01` e `computacao-realizador-a{n:02d}-p02`, '
                  f'[storyboard](../../../realizador/computacao/producao-flat2d/aula-{n}.storyboard.md)), a leitura e o Faça você da Oficina do Bairro.')
        parte2 = ('**Parte 2, na sala de aula:** o clipe com a turma de 5 a 10 anos, o clipe com a turma de 11 a 17, '
                  'o texto Na sala de aula, a situação para discutir e a proposta sem tela.')
        da_turma = [f'{c} ({bncc_do_codigo(c)})' for p in paragrafos(a) for c in CODIGO.findall(p)]
        bncc = (f'BNCC Computação do adulto: {codigos} · BNCC da turma, no Na sala de aula: ' + '; '.join(da_turma))
    else:
        parte1 = '**Parte 1:** o primeiro clipe abaixo, a leitura e a experiência da faixa.'
        parte2 = '**Parte 2, na sala de aula:** o segundo clipe, o texto Na sala de aula, a situação para discutir e a proposta sem tela.'
        bncc = f'BNCC Computação da faixa da turma: {codigos}'
    out = [f"# Aula {n} · {a['nome']}", '', parte1, '', parte2, '',
           f"{bncc} · Situação para discutir: {k['situacao']} · Sem tela: {a['sem_tela']}", '',
           'Fala e voz: [aulas-educadores.elevenlabs.txt](../vozes/aulas-educadores.elevenlabs.txt). Acervo, poses e regras de cena: [README](README.md). Por que o curso é assim: [REVIEW](REVIEW.md).', '']
    for c in a['clipes']:
        elenco = ', '.join(nome_no_elenco(e) for e in c['elenco'])
        out += [f"## Clipe {c['id']} · {c['titulo']}", '',
                f"Duração estimada: {c['dur']} s (pela fala) · Elenco: {elenco} · Cenário: `{c['cenario']}`", '',
                '| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |',
                '| --- | --- | --- | --- | --- | --- | --- |']
        planos = []
        for i, r in enumerate(c['rows'], 1):
            out.append(f'| {i} | “{r[0]}” | {PLANO[r[1]]} | {frase(r)} | {atuacao(r)} | {r[6]} | {r[7]} |')
            pl = {'ancora': r[0], 'plano': r[1]}
            if r[1] in ('proximo', 'detalhe') and r[2] != J:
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
    educadores_json[str(n)] = {
        'nome': a['nome'],
        'sala': paragrafos(a),
        'caso': caso_em_linha(a),
        'pista': a['pista'],
        'clipes': [{'clipe': c['id'], 'titulo': c['titulo'], 'fala': c['limpa']} for c in a['clipes']],
    }
(PROD / 'cenas.json').write_text(json.dumps(cenas, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
(PROD / 'educadores.json').write_text(json.dumps(educadores_json, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
(CURSO / 'vozes').mkdir(exist_ok=True)
(CURSO / 'vozes' / 'aulas-educadores.elevenlabs.txt').write_text(
    '\n\n[long pause]\n\n'.join(c['fala'] for c in clipes) + '\n', encoding='utf-8', newline='\n')
for arquivo, texto in lotes_por_versao(cenas['clipes']).items():
    (CURSO / 'vozes' / arquivo).write_text(texto, encoding='utf-8', newline='\n')
print('escrito')
