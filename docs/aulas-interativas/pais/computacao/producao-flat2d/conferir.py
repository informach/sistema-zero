"""Confere a produção flat 2D e a camada da família de "Pensamento computacional em família".

Uso, na raiz do repositório: python docs/aulas-interativas/pais/computacao/producao-flat2d/conferir.py

Confere que:
- os 42 clipes próprios (dois por aula) estão em cenas.json, nos storyboards e no arquivo de voz da Helena,
  na mesma ordem, e que o arquivo de voz usa só as direções da casa, sem travessão;
- toda âncora do cenas.json e do storyboard existe, uma vez só, na fala do clipe (sem as tags);
- cada [short pause] da fala tem uma pausa da Helena no cenas.json (4 s e depois 7 s), e ninguém fala na pausa;
- o elenco é só a família do curso (Helena, Júlio, Debinha criança e Dedé Inventor), sem o Zappy, e a
  Debinha e o Dedé seguem o contrato (conferir_criancas): uma frase curta, no máximo um clipe por aula;
- os lotes de voz da Debinha e do Dedé reúnem, na ordem, as falas deles no cenas.json;
- os roteiros de voz da formação (roteiros/falas.txt) são as falas destes clipes, sem tags, com os mesmos ids
  (o Estúdio lê esse arquivo por id);
- cada manifesto da formação traz, na segunda parte, o Em família, a situação para discutir, a pista e a
  proposta sem tela de familia.json; nas aulas 1 a 15, o Faça você é o da Computação do Realizador;
- no catálogo, as aulas 1 a 15 reaproveitam na primeira parte os dois vídeos do Realizador (que existem no
  cenas.json dele) e têm os dois vídeos próprios na segunda; as aulas 16 a 21 têm um vídeo próprio em cada parte;
- nenhum texto da formação usa "pais" nem o "nós" de sala de aula, e nenhum vídeo próprio diz a resposta
  ou a situação da prática da aula.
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
from zappy_no_video import conferir_criancas, falas_do_elenco, lotes  # noqa: E402

PREFIXO = 'computacao-realizador-responsaveis'
ELENCO = {'helena', 'julio', 'debinha-crianca', 'dede-inventor'}
TAGS = set(json.loads((REPO / 'docs/aulas-interativas-tecnico/qa/direcoes-voz.json').read_text(encoding='utf-8')))
NOS = re.compile(r'\b(nosso|nossa|nossos|nossas|precisamos|podemos|vamos)\b', re.I)
PAIS = re.compile(r'\bpais\b', re.I)
IDS = [f'{PREFIXO}-a{n:02d}-p{p:02d}' for n in range(1, 22) for p in (1, 2)]


def ler(p):
    return json.loads(Path(p).read_text(encoding='utf-8'))


def limpa(t):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', t)).strip()


erros = []
cenas = ler(AQUI / 'cenas.json')
familia = ler(AQUI / 'familia.json')
clipes = cenas['clipes']
if [c['clipe'] for c in clipes] != IDS:
    erros.append('cenas.json precisa ter os 42 clipes próprios, na ordem')
voz = (CURSO / 'vozes/aulas-familia.elevenlabs.txt').read_text(encoding='utf-8')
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
for c, fala in zip(clipes, falas):
    cid, n = c['clipe'], c['aula']
    f = limpa(fala)
    if no_roteiro.get(cid, '').strip() != f:
        erros.append(f'{cid}: a fala do roteiro de voz não é a do arquivo de voz')
    if familia[str(n)]['clipes'][int(cid[-1]) - 1]['fala'] != f:
        erros.append(f'{cid}: familia.json desatualizado; rode o gerador')
    if not set(c['elenco']) <= ELENCO or 'helena' not in c['elenco']:
        erros.append(f'{cid}: elenco fora da família do curso')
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
    if any(e.get('pausaS') and e['alvo'] != 'helena' for e in c['eventos']):
        erros.append(f'{cid}: a pausa é da Helena')
    erros += [f'{cid}: {e}' for e in conferir_criancas(c, f)]
    vozes_por_aula[n] = vozes_por_aula.get(n, 0) + bool(falas_do_elenco(c['eventos']))
    if NOS.search(f) or PAIS.search(f):
        erros.append(f'{cid}: "nós" de sala de aula ou "pais" na fala')
    caso = familia[str(n)]['caso']
    for proibido in (caso[1], caso[9]):
        if len(proibido.split()) >= 3 and proibido.rstrip('.?').lower() in f.lower():
            erros.append(f'{cid}: a fala entrega a situação ou a resposta da prática')
erros += [f'aula {n}: Debinha ou Dedé falam em {k} clipes' for n, k in vozes_por_aula.items() if k > 1]
for arquivo, texto in lotes(clipes).items():
    if (CURSO / 'vozes' / arquivo).read_text(encoding='utf-8') != texto:
        erros.append(f'vozes/{arquivo} desatualizado')
if sorted(p.name for p in (CURSO / 'vozes').iterdir()) != sorted(['aulas-familia.elevenlabs.txt', *lotes(clipes)]):
    erros.append('vozes/ tem arquivos a mais ou a menos')

# ---------------------------------------------------------------- manifestos e catálogo
catalogo = ler(AULAS.parent / 'aulas-interativas-tecnico/computacao/_producao/catalogo-nativo.json')
curso = next(c for c in catalogo['courses'] if c['slug'] == PREFIXO)
realizador = {c['clipe'] for c in ler(AULAS / 'realizador/computacao/producao-flat2d/cenas.json')['clipes']}
for n in range(1, 22):
    m = ler(CURSO / f'nativo/aula-{n}.manifesto.json')
    blocos = {b['key']: b['content'] for b in m['blocks']}
    fam = familia[str(n)]
    if blocos['leitura-2']['markdown'] != '\n\n'.join(fam['familia']):
        erros.append(f'aula {n}: o Em família do manifesto não é o de familia.json')
    html = blocos['mediacao']['activity']['html']
    if json.dumps(fam['caso'][1], ensure_ascii=False).replace('<', r'\u003c') not in html or blocos['mediacao']['hints'] != [fam['pista']]:
        erros.append(f'aula {n}: a situação para discutir ou a pista do manifesto não são as de familia.json')
    if fam['caso'][-1] not in blocos['plano']['markdown']:
        erros.append(f'aula {n}: a proposta sem tela do manifesto não é a de familia.json')
    textos = [blocos['leitura-2']['markdown'], blocos['plano']['markdown'], blocos['mediacao']['checkpoint']['prompt'],
              *[ch['label'] for ch in blocos['mediacao']['checkpoint']['choices']], *fam['caso']]
    if any(PAIS.search(t) or NOS.search(t) or '—' in t for t in textos):
        erros.append(f'aula {n}: "pais", "nós" de sala de aula ou travessão nos textos da família')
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
      f'{sum(vozes_por_aula.values())} clipes com a Debinha ou o Dedé falando, 21 manifestos e o catálogo conferidos')
