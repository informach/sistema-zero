"""Confere a produção flat 2D e a camada da sala de aula de "Ensinar pensamento computacional".

Uso, na raiz do repositório: python docs/aulas-interativas/professores/computacao/producao-flat2d/conferir.py

Confere que:
- os 42 clipes próprios (dois por aula) estão em cenas.json, nos storyboards e no arquivo de voz do Júlio,
  na mesma ordem, e que o arquivo de voz usa só as direções da casa, sem travessão;
- toda âncora do cenas.json e do storyboard existe, uma vez só, na fala do clipe (sem as tags);
- o Júlio conduz: cada [short pause] da fala tem uma pausa dele no cenas.json (4 s e depois 7 s), ele se
  apresenta uma vez só, no primeiro clipe próprio, e a Helena e o Zappy não entram nos clipes próprios;
- o elenco é o Júlio e a Debinha e o Dedé na versão da faixa da turma (criança no vídeo da turma de 5 a 10
  anos, Inventor, Arquiteto ou Visionário no da turma de 11 a 17), e os estudantes seguem o contrato
  (conferir_criancas): uma frase curta, no máximo um clipe por aula, nunca na pausa;
- os lotes de voz dos estudantes, um por versão do acervo (a voz tem a idade da faixa), reúnem na ordem as
  falas de cada versão no cenas.json, e vozes/ não tem arquivo a mais nem a menos;
- os roteiros de voz da formação (roteiros/falas.txt) são as falas destes clipes, sem tags, com os mesmos ids
  (o Estúdio lê esse arquivo por id);
- cada manifesto da formação traz, na segunda parte, o Na sala de aula, a situação para discutir, a pista e a
  proposta sem tela de educadores.json; nas aulas 1 a 15, o Faça você é o da Computação do Realizador e o Na
  sala de aula tem um parágrafo para turmas de 5 a 10 anos e outro para 11 a 17, cada um com uma habilidade
  da BNCC Computação que existe no anexo oficial;
- no catálogo, as aulas 1 a 15 reaproveitam na primeira parte os dois vídeos do Realizador (que existem no
  cenas.json dele) e têm os dois vídeos próprios na segunda; as aulas 16 a 21 têm um vídeo próprio em cada parte;
- nenhum texto da formação usa o "nós" de sala de aula, e nenhum vídeo próprio diz a resposta ou a situação
  da prática da aula.
Só usa a biblioteca padrão.
"""

import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
AQUI = Path(__file__).resolve().parent
CURSO = AQUI.parent
AULAS = CURSO.parent.parent
REPO = AULAS.parents[1]
sys.path.insert(0, str(REPO / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import conferir_criancas, falas_do_elenco, tom  # noqa: E402

PREFIXO = 'computacao-realizador-educadores'
CONDUTOR = 'julio'
CRIANCAS = {'debinha-crianca', 'dede-crianca'}
JOVENS = {f'{q}-{v}' for q in ('debinha', 'dede') for v in ('inventor', 'arquiteto', 'visionario')}
ELENCO = {CONDUTOR} | CRIANCAS | JOVENS
TAGS = set(json.loads((REPO / 'docs/aulas-interativas-tecnico/qa/direcoes-voz.json').read_text(encoding='utf-8')))
NOS = re.compile(r'\b(nosso|nossa|nossos|nossas|precisamos|podemos|vamos)\b', re.I)
CODIGO = re.compile(r'\b(E[IFM]\d{2}CO\d{2,3})\b')
BNCC_TXT = (REPO / 'docs/familias-e-escolas/especificacao/bncc-computacao-anexo-parecer-cne-ceb-2-2022.txt').read_text(encoding='utf-8')
IDS = [f'{PREFIXO}-a{n:02d}-p{p:02d}' for n in range(1, 22) for p in (1, 2)]


def ler(p):
    return json.loads(Path(p).read_text(encoding='utf-8'))


def limpa(t):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', t)).strip()


def lotes(clipes):
    """Um arquivo por versão do acervo que fala no curso, com uma fala por bloco e o tom da casa."""
    por = {}
    for c in clipes:
        for quem, f in falas_do_elenco(c['eventos']):
            evento = next(e for e in c['eventos'] if e.get('alvo') == quem and e.get('pose') == 'falando')
            por.setdefault(f'{quem}-videos.elevenlabs.txt', []).append(tom(f, evento) + f)
    return {a: '\n\n[long pause]\n\n'.join(v) + '\n' for a, v in por.items()}


erros = []
cenas = ler(AQUI / 'cenas.json')
camada = ler(AQUI / 'educadores.json')
clipes = cenas['clipes']
if [c['clipe'] for c in clipes] != IDS:
    erros.append('cenas.json precisa ter os 42 clipes próprios, na ordem')
voz = (CURSO / 'vozes/aulas-educadores.elevenlabs.txt').read_text(encoding='utf-8')
falas = voz.rstrip('\n').split('\n\n[long pause]\n\n')
if len(falas) != len(clipes):
    erros.append(f'o arquivo de voz tem {len(falas)} falas para {len(clipes)} clipes')
if '—' in voz or '–' in voz:
    erros.append('travessão no arquivo de voz')
erros += [f'direção de voz fora da lista da casa: {t}' for t in set(re.findall(r'\[[^\]]*\]', voz)) - TAGS]
roteiro = (CURSO / 'roteiros/falas.txt').read_text(encoding='utf-8')
no_roteiro = dict(re.findall(r'\[(computacao-[\w-]+)\]\n([^\[]+)', roteiro))
if list(no_roteiro) != IDS:
    erros.append('roteiros/falas.txt precisa ter os 42 clipes próprios, na ordem (o Estúdio lê por id)')
storyboards = {n: (AQUI / f'aula-{n}.storyboard.md').read_text(encoding='utf-8') for n in range(1, 22)}
vozes_por_aula = {}
apresentacoes = []
for c, fala in zip(clipes, falas):
    cid, n, p = c['clipe'], c['aula'], int(c['clipe'][-1])
    f = limpa(fala)
    if 'Eu sou o Júlio' in f:
        apresentacoes.append(cid)
    if 'Helena' in f or 'Zappy' in f or 'helena' in c['elenco'] or 'zappy' in c['elenco']:
        erros.append(f'{cid}: a Helena e o Zappy não entram nos clipes próprios dos educadores')
    if no_roteiro.get(cid, '').strip() != f:
        erros.append(f'{cid}: a fala do roteiro de voz não é a do arquivo de voz')
    if camada[str(n)]['clipes'][p - 1]['fala'] != f:
        erros.append(f'{cid}: educadores.json desatualizado; rode o gerador')
    if not set(c['elenco']) <= ELENCO or CONDUTOR not in c['elenco']:
        erros.append(f'{cid}: elenco fora do curso')
    if n <= 15 and not set(c['elenco']) & (CRIANCAS if p == 1 else JOVENS):
        erros.append(f'{cid}: a turma do vídeo precisa da Debinha ou do Dedé na versão da faixa')
    sb = storyboards[n]
    if f'## Clipe {cid} ' not in sb:
        erros.append(f'{cid}: fora do storyboard da aula {n}')
    for x in c['planos'] + c['eventos']:
        if f.count(x['ancora']) != 1:
            erros.append(f"{cid}: âncora ausente ou repetida: {x['ancora']}")
        if f"“{x['ancora']}”" not in sb:
            erros.append(f"{cid}: âncora fora do storyboard: {x['ancora']}")
        if x.get('alvo') and x['alvo'] not in set(c['objetos']) | set(c['elenco']):
            erros.append(f"{cid}: alvo {x['alvo']} fora dos objetos e do elenco")
    pausas = [e['pausaS'] for e in c['eventos'] if e.get('pausaS')]
    if fala.count('[short pause]') != len(pausas) or pausas != [4, 7]:
        erros.append(f'{cid}: pausas {pausas} para {fala.count("[short pause]")} [short pause]')
    if any(e.get('pausaS') and e['alvo'] != CONDUTOR for e in c['eventos']):
        erros.append(f'{cid}: a pausa é do Júlio')
    erros += [f'{cid}: {e}' for e in conferir_criancas(c, f)]
    vozes_por_aula[n] = vozes_por_aula.get(n, 0) + bool(falas_do_elenco(c['eventos']))
    if NOS.search(f):
        erros.append(f'{cid}: "nós" de sala de aula na fala')
    caso = camada[str(n)]['caso']
    for proibido in (caso[1], caso[2], caso[9]):
        if len(proibido.split()) >= 3 and proibido.rstrip('.?').lower() in f.lower():
            erros.append(f'{cid}: a fala entrega a situação, a intervenção recomendada ou a resposta da prática')
if apresentacoes != [IDS[0]]:
    erros.append(f'o Júlio se apresenta uma vez, no primeiro clipe próprio: {apresentacoes}')
erros += [f'aula {n}: Debinha ou Dedé falam em {k} clipes' for n, k in vozes_por_aula.items() if k > 1]
esperados = lotes(clipes)
for arquivo, texto in esperados.items():
    caminho = CURSO / 'vozes' / arquivo
    if not caminho.exists() or caminho.read_text(encoding='utf-8') != texto:
        erros.append(f'vozes/{arquivo} desatualizado')
if sorted(q.name for q in (CURSO / 'vozes').iterdir()) != sorted(['aulas-educadores.elevenlabs.txt', *esperados]):
    erros.append('vozes/ tem arquivos a mais ou a menos')

# ---------------------------------------------------------------- manifestos e catálogo
catalogo = ler(AULAS.parent / 'aulas-interativas-tecnico/computacao/_producao/catalogo-nativo.json')
curso = next(c for c in catalogo['courses'] if c['slug'] == PREFIXO)
realizador = {c['clipe'] for c in ler(AULAS / 'realizador/computacao/producao-flat2d/cenas.json')['clipes']}
for n in range(1, 22):
    m = ler(CURSO / f'nativo/aula-{n}.manifesto.json')
    blocos = {b['key']: b['content'] for b in m['blocks']}
    sala = camada[str(n)]
    if blocos['leitura-2']['markdown'] != '\n\n'.join(sala['sala']):
        erros.append(f'aula {n}: o Na sala de aula do manifesto não é o de educadores.json')
    if n <= 15:
        if len(sala['sala']) != 2 or not sala['sala'][0].startswith('Com turmas de 5 a 10 anos') \
                or not sala['sala'][1].startswith('Com turmas de 11 a 17 anos'):
            erros.append(f'aula {n}: o Na sala de aula tem um parágrafo para turmas de 5 a 10 anos e outro para 11 a 17')
        for par in sala['sala']:
            codigos = CODIGO.findall(par)
            if len(codigos) != 1 or f'({codigos[0]})' not in BNCC_TXT:
                erros.append(f'aula {n}: cada parágrafo cita uma habilidade da BNCC Computação que existe no anexo: {codigos}')
    html = blocos['mediacao']['activity']['html']
    if json.dumps(sala['caso'][1], ensure_ascii=False).replace('<', r'\u003c') not in html or blocos['mediacao']['hints'] != [sala['pista']]:
        erros.append(f'aula {n}: a situação para discutir ou a pista do manifesto não são as de educadores.json')
    if sala['caso'][-1] not in blocos['plano']['markdown']:
        erros.append(f'aula {n}: a proposta sem tela do manifesto não é a de educadores.json')
    textos = [blocos['leitura-2']['markdown'], blocos['plano']['markdown'], blocos['mediacao']['checkpoint']['prompt'],
              *[ch['label'] for ch in blocos['mediacao']['checkpoint']['choices']], *sala['caso']]
    if any(NOS.search(t) or '—' in t for t in textos):
        erros.append(f'aula {n}: "nós" de sala de aula ou travessão nos textos da sala de aula')
    if n <= 15:
        original = ler(AULAS / f'realizador/computacao/nativo/aula-{n}.manifesto.json')
        if blocos['faca-voce'] != original['blocks'][-1]['content']:
            erros.append(f'aula {n}: o Faça você não é o da Computação do Realizador')
    partes = [(v['sectionKey'], v['partKey']) for v in curso['videoParts'] if v['lessonSlug'] == f'{PREFIXO}-aula-{n}']
    proprios = [(('parte-2' if n <= 15 or p == 2 else 'parte-1'), f'{PREFIXO}-a{n:02d}-p{p:02d}') for p in (1, 2)]
    reaproveitados = [('parte-1', f'computacao-realizador-a{n:02d}-p{p:02d}') for p in (1, 2)] if n <= 15 else []
    if partes != reaproveitados + proprios:
        erros.append(f'aula {n}: vídeos do catálogo {partes}')
    erros += [f'aula {n}: o vídeo {k} não existe no Realizador' for _, k in reaproveitados if k not in realizador]

if erros:
    print('\n'.join(erros))
    sys.exit(1)
print(f'ok: {len(clipes)} clipes próprios, {sum(c["duracaoEstimadaS"] for c in clipes)} s estimados, '
      f'{sum(vozes_por_aula.values())} clipes com um estudante falando, 21 manifestos e o catálogo conferidos')
