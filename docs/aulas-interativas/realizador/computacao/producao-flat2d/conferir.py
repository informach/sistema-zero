"""Confere a produção flat 2D do curso de Computação do Realizador (Oficina do Bairro).

Uso, na raiz do repositório: python docs/aulas-interativas/realizador/computacao/producao-flat2d/conferir.py

Confere que:
- todo clipe dos roteiros está em cenas.json e nos storyboards, na mesma ordem;
- toda âncora de cenas.json e dos storyboards existe literalmente na fala do clipe (sem as tags de voz);
- toda citação do Na tela existe na fala da mesma parte;
- a fala dos roteiros é a do aulas-realizador.elevenlabs.txt, com as mesmas tags, separadas por [long pause];
- a história de cada momento no manifesto é a fala do vídeo sem tags (com as falas do Zappy, do
  André e da Débora entre aspas), com o mesmo título;
- o Faça você, o Rever e as Pistas do roteiro são o pedido, a retomada e as pistas da atividade;
- os textos da atividade (pedido, pistas, quadro, previsão, retornos e retomada) não usam o "nós" de
  sala de aula;
- todo momento tem o plano do "Ver exemplo" (config.exemplo);
- o arquivo do Zappy da atividade reúne, na ordem, os textos que a atividade lê, e os lotes dos
  vídeos (zappy-videos, andre-videos, debora-videos) reúnem as falas de cada um no cenas.json;
- as falas usam só as direções de voz da casa (qa/direcoes-voz.json) e não têm travessão;
- a história cabe nos 800 caracteres e a retomada nos 600 que a atividade aceita;
- o primeiro vídeo da aula termina guardando a ideia (a atividade só abre depois do segundo)
  e o segundo convida para os dois momentos;
- todo pedido ao estudante tem pausa: há pelo menos um [short pause] em cada fala, e cada
  [short pause] tem uma pausa marcada (pausaS) em cenas.json;
- todo alvo de plano ou evento está nos objetos ou no elenco do clipe;
- o elenco usa só a Helena, o André e a Débora adultos e, quando a cena precisa, o Zappy;
- o Zappy segue o contrato (zappy_no_video.py), entra no máximo em um clipe por aula e, como pede o
  contrato para 18 anos ou mais ("no vídeo, raramente"), em no máximo cinco clipes do curso;
- o André e a Débora seguem o contrato (conferir_criancas) e falam no máximo em um clipe por aula;
- o storyboard traz a linha da voz de cada fala do Zappy, do André e da Débora;
- a leitura de cada parte (leituras.json, que as formações de pais e de educadores usam) existe para
  as 15 aulas e não tem a voz do vídeo (apresentação, pausa, pergunta, gancho, fala de personagem);
- a fala não usa o "nós" de sala de aula (nosso, nossa, precisamos, podemos, vamos); a única
  exceção é o "Vamos começar?" da abertura do curso (a01-p01), que fica fora da história do manifesto.
Só usa a biblioteca padrão.
"""

import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
AQUI = Path(__file__).resolve().parent
CURSO = AQUI.parent
sys.path.insert(0, str(AQUI.parents[3] / 'propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import DE_QUEM, conferir_criancas, conferir_zappy, falas_do_elenco, lotes  # noqa: E402

PREFIXO = 'computacao-realizador'
ELENCO = {'helena', 'andre', 'debora', 'zappy'}
MAX_ZAPPY_NO_CURSO = 5
TAGS = {
    '[upbeat, welcoming voice]',
    '[engaging, energetic, conversational voice]',
    '[upbeat, encouraging voice]',
    '[curious]',
    '[thoughtful]',
    '[pleased, lively voice]',
    '[interested, animated voice]',
    '[confident, clear, unhurried voice]',
    '[reassuring, encouraging voice]',
    '[warmly]',
    '[excited]',
    '[short pause]',
}
erros: list[str] = []


def falha(msg: str) -> None:
    erros.append(msg)


def limpa(fala: str) -> str:
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()


def ler_roteiros():
    clipes = []
    for n in range(1, 16):
        texto = (CURSO / 'roteiros' / f'aula-{n}.md').read_text(encoding='utf-8')
        partes = re.split(r'^## ', texto, flags=re.M)[1:]
        for parte in partes:
            linhas = parte.split('\n')
            titulo = linhas[0].strip()
            corpo = '\n'.join(linhas[1:])
            m = re.search(rf'^({PREFIXO}-a\d{{2}}-p\d{{2}})\n\n(.+?)\n\n\*\*Na tela\.\*\* (.+?)\n\n\*\*Faça você\.\*\* (.+?)\n\n\*\*Rever\.\*\* (.+?)\n\n\*\*Pistas\.\*\* (.+?)\n', corpo, flags=re.M | re.S)
            if not m:
                continue
            clipes.append({'aula': n, 'id': m.group(1), 'titulo': titulo, 'fala': m.group(2).strip(),
                           'natela': m.group(3), 'faca': m.group(4).strip(), 'rever': m.group(5).strip(),
                           'pistas': m.group(6).strip()})
    return clipes


clipes = ler_roteiros()
ids = [c['id'] for c in clipes]
esperados = [f'{PREFIXO}-a{a:02d}-p{p:02d}' for a in range(1, 16) for p in (1, 2)]
if ids != esperados:
    falha(f'roteiros: clipes {ids} diferentes de {esperados}')
por_id = {c['id']: c for c in clipes}

# Falas: tags do contrato, sem travessão, fecho, pausas e sem o "nós" de sala de aula.
for c in clipes:
    for tag in re.findall(r'\[[^\]]*\]', c['fala']):
        if tag not in TAGS:
            falha(f"{c['id']}: tag fora do contrato {tag}")
    if '—' in c['fala'] or '–' in c['fala']:
        falha(f"{c['id']}: travessão na fala")
    fim = limpa(c['fala'])
    if c['id'].endswith('-p01') and 'Guarde essa ideia' not in fim:
        falha(f"{c['id']}: o primeiro vídeo precisa terminar guardando a ideia, sem mandar fazer a atividade")
    if c['id'].endswith('-p02') and 'Agora é a sua vez:' not in fim:
        falha(f"{c['id']}: o segundo vídeo precisa terminar no convite para os dois momentos")
    if '[short pause]' not in c['fala']:
        falha(f"{c['id']}: nenhum [short pause] de participação")
    # A abertura do curso (a01-p01) termina no "Vamos começar?" do contrato; fora dela, nada de "nós".
    sem_abertura = fim.replace('Vamos começar?', '', 1) if c['id'] == f'{PREFIXO}-a01-p01' else fim
    nos = re.findall(r'\b(nosso|nossa|nossos|nossas|precisamos|podemos|vamos)\b', sem_abertura, flags=re.I)
    if nos:
        falha(f"{c['id']}: nós de sala de aula na fala: {', '.join(nos)}")
    for cit in re.findall(r'(?:^|\. )No "([^"]+)"', c['natela']):
        if cit not in fim:
            falha(f"{c['id']}: Na tela cita \"{cit}\", que não está na fala")

# Voz da professora.
voz = (CURSO / 'vozes' / 'aulas-realizador.elevenlabs.txt').read_text(encoding='utf-8')
if re.search(rf'{PREFIXO}|^#|\*\*|Na tela', voz, flags=re.M):
    falha('voz: o arquivo tem ID, título, Markdown ou nota de produção')
blocos = [b.strip() for b in re.split(r'^\[long pause\]$', voz, flags=re.M)]
if len(blocos) != len(clipes):
    falha(f'voz: {len(blocos)} partes, esperadas {len(clipes)}')
for c, b in zip(clipes, blocos):
    if re.sub(r'\s+', ' ', b) != re.sub(r'\s+', ' ', c['fala']):
        falha(f"voz: a parte de {c['id']} difere da fala do roteiro")

# Vozes do Zappy, do André e da Débora nos vídeos.
cenas = json.loads((AQUI / 'cenas.json').read_text(encoding='utf-8'))
falas_do_clipe = {x['clipe']: falas_do_elenco(x['eventos']) for x in cenas['clipes']}
for arquivo, texto in lotes(cenas['clipes']).items():
    caminho = CURSO / 'vozes' / arquivo
    if not caminho.exists() or caminho.read_text(encoding='utf-8') != texto:
        falha(f'voz: {arquivo} difere das falas do cenas.json')


def historia(cid: str, fala: str) -> str:
    """Na página, as falas do Zappy, do André e da Débora vão entre aspas."""
    texto = limpa(fala)
    for _, f in falas_do_clipe.get(cid, []):
        texto = texto.replace(f, f'“{f}”')
    return texto.split('Vamos começar? ', 1)[-1]


# Manifestos e Zappy da atividade.
zappy_esperado = []
for n in range(1, 16):
    m = json.loads((CURSO / 'nativo' / f'aula-{n}.manifesto.json').read_text(encoding='utf-8'))
    por_chave = {b['key']: b for b in m['blocks']}
    ordem = [por_chave[k] for sec in m['sections'] for k in sec['blockKeys']]
    videos = [b for b in ordem if 'plannedVideo' in b]
    if len(videos) != 2 or ordem.index(videos[1]) >= ordem.index(por_chave['faca-voce']):
        falha(f'Aula {n}: esperados dois vídeos antes do Faça você')
        continue
    momentos = por_chave['faca-voce']['content']['activity']['momentos']
    for j, mo in enumerate(momentos):
        cid = f'{PREFIXO}-a{n:02d}-p{j + 1:02d}'
        c = por_id.get(cid)
        i = mo['interaction']
        cfg, sol = i['config'], i['solution']
        if len(cfg['historia']) > 800 or len(mo.get('rever', '')) > 600:
            falha(f'{cid}: história ou retomada acima do limite da atividade')
        if not cfg.get('exemplo'):
            falha(f'{cid}: momento sem o plano do Ver exemplo')
        if c:
            if cfg['historia'] != historia(cid, c['fala']):
                falha(f'{cid}: a história do manifesto difere da fala do vídeo')
            if cfg['titulo'] != c['titulo'] or m['sections'][j]['title'] != c['titulo']:
                falha(f'{cid}: título do manifesto difere do roteiro')
            if f"Título: {c['titulo']}\n" not in videos[j]['plannedVideo']:
                falha(f'{cid}: plannedVideo com outro título')
            if c['faca'] != i['prompt'] or c['pistas'] != ' '.join(i['hints']) or c['rever'] != mo['rever']:
                falha(f'{cid}: Faça você, Rever ou Pistas do roteiro diferentes do pedido, da retomada e das pistas da atividade')
        textos = [i['prompt'], *i['hints'], cfg['quadro'], cfg.get('previsao', {}).get('nome', ''), mo['rever'],
                  sol['ajuste'], sol['tente'], sol['explanation']]
        for t in textos:
            nos = re.findall(r'\b(nosso|nossa|nossos|nossas|precisamos|podemos|vamos|sabemos)\b', t, flags=re.I)
            if nos:
                falha(f'{cid}: nós de sala de aula na atividade: {", ".join(nos)} ("{t}")')
        zappy_esperado += [cfg['historia'], i['prompt'], *i['hints'], mo['rever'], sol['ajuste'], sol['tente'], sol['explanation']]
zappy = (CURSO / 'vozes' / 'zappy-atividades.elevenlabs.txt').read_text(encoding='utf-8')
if [t.strip() for t in zappy.strip().split('\n\n')] != zappy_esperado:
    falha('zappy: zappy-atividades.elevenlabs.txt não corresponde aos textos dos manifestos')

# Leituras das formações de pais e de educadores.
leituras = json.loads((AQUI / 'leituras.json').read_text(encoding='utf-8'))
if sorted(leituras) != sorted(f'{PREFIXO}-aula-{n}' for n in range(1, 16)) or any(len(v) != 2 for v in leituras.values()):
    falha('leituras.json: precisa de duas leituras para cada uma das 15 aulas')
for slug, partes in leituras.items():
    for t in partes:
        m = re.search(r'Responda|Pense e|Diga o|Aponte|Guarde essa ideia|Agora é a sua vez|Vamos começar|Eu acompanho|'
                      r'\b[Vv]ocê\b|\bEu\b|Zappy|\?|[“”"]', t)
        if m:
            falha(f'leituras.json {slug}: a leitura tem a voz do vídeo ("{m.group(0)}")')

# cenas.json.
if cenas.get('curso') != PREFIXO:
    falha('cenas.json: curso errado')
cena_ids = [x['clipe'] for x in cenas['clipes']]
if cena_ids != ids:
    falha(f'cenas.json: clipes {cena_ids} diferentes dos roteiros')
ancoras_json: dict[str, set[str]] = {}
zappy_por_aula: dict[int, int] = {}
criancas_por_aula: dict[int, int] = {}
for x in cenas['clipes']:
    c = por_id.get(x['clipe'])
    if not c:
        continue
    fala = limpa(c['fala'])
    ancoras_json[x['clipe']] = set()
    for item in x['planos'] + x['eventos']:
        a = item['ancora']
        ancoras_json[x['clipe']].add(a)
        if a not in fala:
            falha(f"cenas.json {x['clipe']}: âncora \"{a}\" não está na fala")
    if not x.get('terminaEm'):
        falha(f"cenas.json {x['clipe']}: falta terminaEm")
    if 'helena' not in x['elenco']:
        falha(f"cenas.json {x['clipe']}: elenco precisa da Helena")
    fora = set(x['elenco']) - ELENCO
    if fora:
        falha(f"cenas.json {x['clipe']}: elenco fora da faixa Realizador: {sorted(fora)}")
    for erro in conferir_zappy(x, fala) + conferir_criancas(x, fala):
        falha(f"cenas.json {x['clipe']}: {erro}")
    if 'zappy' in x['elenco']:
        zappy_por_aula[x['aula']] = zappy_por_aula.get(x['aula'], 0) + 1
    if any(q != 'zappy' for q, _ in falas_do_clipe[x['clipe']]):
        criancas_por_aula[x['aula']] = criancas_por_aula.get(x['aula'], 0) + 1
    if x['aula'] != int(re.search(r'-a(\d{2})-', x['clipe']).group(1)):
        falha(f"cenas.json {x['clipe']}: aula errada")
    pecas = set(x['objetos']) | set(x['elenco'])
    for item in x['planos'] + x['eventos']:
        if item.get('alvo') and item['alvo'] not in pecas:
            falha(f"cenas.json {x['clipe']}: alvo {item['alvo']} fora dos objetos e do elenco")
    pausas = [e for e in x['eventos'] if e.get('pausaS')]
    if not pausas:
        falha(f"cenas.json {x['clipe']}: nenhuma pausa de participação")
    if len(pausas) != c['fala'].count('[short pause]'):
        falha(f"cenas.json {x['clipe']}: {len(pausas)} pausas para {c['fala'].count('[short pause]')} [short pause] na fala")
    for p in pausas:
        if any(e.get('alvo') == 'zappy' and e['ancora'] == p['ancora'] for e in x['eventos']):
            falha(f"cenas.json {x['clipe']}: o Zappy atua na pausa \"{p['ancora']}\"")
for aula, vezes in zappy_por_aula.items():
    if vezes > 1:
        falha(f'aula {aula}: o Zappy entra em {vezes} clipes; o curso o usa no máximo uma vez por aula')
if sum(zappy_por_aula.values()) > MAX_ZAPPY_NO_CURSO:
    falha(f'o Zappy entra em {sum(zappy_por_aula.values())} clipes; para 18 anos ou mais, no vídeo, raramente')
for aula, vezes in criancas_por_aula.items():
    if vezes > 1:
        falha(f'aula {aula}: o André ou a Débora falam em {vezes} clipes; no máximo um por aula')

# Storyboards.
for n in range(1, 16):
    texto = (AQUI / f'aula-{n}.storyboard.md').read_text(encoding='utf-8')
    secoes = re.split(r'^## Clipe ', texto, flags=re.M)[1:]
    vistos = []
    for s in secoes:
        cid = s.split(' ', 1)[0]
        vistos.append(cid)
        c = por_id.get(cid)
        if not c:
            falha(f'aula-{n}.storyboard.md: clipe desconhecido {cid}')
            continue
        fala = limpa(c['fala'])
        anc = set()
        for linha in s.split('\n'):
            m = re.match(r'^\| \d+ \| “(.+?)” \|', linha)
            if m:
                anc.add(m.group(1))
                if m.group(1) not in fala:
                    falha(f'{cid}: âncora do storyboard "{m.group(1)}" não está na fala')
        if anc != ancoras_json.get(cid, set()):
            falha(f'{cid}: âncoras do storyboard diferentes das de cenas.json')
        if '**Pausa de' not in s:
            falha(f'{cid}: storyboard sem pausa de participação marcada')
        for quem, f in falas_do_clipe.get(cid, []):
            if f'**Voz {DE_QUEM[quem]}:** “{f}”' not in s:
                falha(f'{cid}: storyboard sem a linha da voz {DE_QUEM[quem]}')
    if vistos != [i for i in ids if i.startswith(f'{PREFIXO}-a{n:02d}')]:
        falha(f'aula-{n}.storyboard.md: clipes {vistos}')

if erros:
    print('\n'.join(erros))
    print(f'{len(erros)} problema(s).')
    sys.exit(1)
print(f'ok: {len(clipes)} clipes, {sum(len(v) for v in ancoras_json.values())} âncoras, '
      f'{sum(zappy_por_aula.values())} clipes com o Zappy, {sum(criancas_por_aula.values())} com o André ou a Débora, '
      'voz, manifestos e atividade coerentes.')
