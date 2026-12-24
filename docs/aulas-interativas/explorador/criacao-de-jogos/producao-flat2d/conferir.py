"""Confere a produção flat 2D dos oito cursos da trilha Criação de Jogos do Explorador.

Uso, na raiz do repositório: python docs/aulas-interativas/explorador/criacao-de-jogos/producao-flat2d/conferir.py
Com --vozes, grava antes os textos para voz do Zappy, do Dedé e da Debinha (o gerador chama assim).

Confere que:
- todo clipe dos roteiros está em cenas.json e nos storyboards, na mesma ordem;
- toda âncora existe uma vez só na fala do clipe, e as âncoras seguem a ordem da fala;
- a fala dos roteiros é a de helena-videos.elevenlabs.txt e a do vídeo planejado no manifesto;
- as falas usam só as tags de voz do contrato e não têm travessão;
- cada vídeo tem pausa de participação e termina na vez da criança;
- no convite para brincar, a pausa tem os personagens fazendo o gesto junto com a criança;
- a resposta de uma pergunta só aparece no palco depois da pausa (a pausa vem logo depois da pergunta);
- cada instrução da vez da criança tem o próprio plano, com o sinal na tela, na palavra que a manda;
- a abertura só promete o que o jogo daquele curso faz;
- cada pergunta da Helena vem sozinha, com a pausa logo depois dela (na vez da criança, “Funcionou?” é a exceção);
- Verificar projeto e Enviar meu projeto aparecem onde ficam na tela, nunca soltos;
- o Zappy, o Dedé e a Debinha seguem o contrato (zappy_no_video.py), com uma voz convidada por aula, no máximo.
- os quizzes ilustrados não têm vídeo e ficam fora da contagem das partes.
O que a fala manda tocar é testado no Estúdio por scripts/cursos/estudio/conferir-passos-explorador.ts.
Só usa a biblioteca padrão.
"""

import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
AQUI = Path(__file__).resolve().parent
FAIXA = AQUI.parent
RAIZ = AQUI.parents[4]
CURSO = 'criacao-de-jogos-explorador'
SLUGS = ['o-robo-explorador', 'cade-o-passaro', 'o-peixe-vai-e-volta', 'guarda-estrelas', 'decola-foguete', 'o-resgate-do-sapo', 'o-foguete-na-mesa-3d', 'meu-jogo-de-explorador']
TAGS = {
    '[upbeat, welcoming voice]', '[engaging, energetic, conversational voice]', '[upbeat, encouraging voice]', '[curious]', '[thoughtful]',
    '[pleased, lively voice]', '[interested, animated voice]', '[confident, clear, unhurried voice]', '[reassuring, encouraging voice]', '[short pause]',
}
# O lugar de cada botão na tela da criança: o que o plano precisa dizer.
LUGAR = {
    'botao-verificar': ('direita', 'Objetivos do projeto', 'embaixo do editor'),
    'botao-enviar': ('barra superior', 'ao lado de Reduzir'),
    'botao-confirmar': ('Na janela de confirmação',),
}
# O que a abertura diz e a marca disso no jogo que a criança monta (`<curso>.szproject.json`).
PROMESSAS = {
    r'acend|\bluz\b': 'pronta:lampada', r'\bestrela\b': 'pronta:estrela', r'\bsapo\b': 'pronta:sapo', r'\bgato': 'pronta:gato',
    r'\brobô\b': 'pronta:robo', r'\bfoguete\b': 'pronta:foguete', r'\bcachorro\b': 'pronta:cachorro', r'\bpássaro\b': 'pronta:passaro', r'\bpeixe\b': 'pronta:peixe',
    r'mesa 3D': 'palco: "3d"', r'para lá e para cá': 'eu.repetir(', r'termina com uma música': 'eu.nota(', r'some e aparece': 'eu.mostrar("aparecer")',
    r'sobe e desce, e escolher quando ele acaba': 'eu.retirarEstrelas(', r'só sobe quando': 'eu.se("luz-acesa"', r'pede ajuda': 'eu.enviarSinal(', r'você vai desenhar um personagem': '"meu-heroi"',
}
CONVITE = re.compile(r'\b(comigo|com a gente|com a Debinha|com o Dedé|junto|valendo)\b[^?]*$', re.I)
INSTRUCAO = re.compile(r'\b(ponha|toque|mude|escolha|experimente|leve|siga)\b', re.I)
sys.path.insert(0, str(RAIZ / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import conferir_criancas, conferir_zappy, falas_do_elenco, lotes  # noqa: E402

erros: list[str] = []
cenas = json.loads((AQUI / 'cenas.json').read_text(encoding='utf-8'))
clipes = cenas['clipes']


def falha(msg):
    erros.append(msg)


def limpa(fala):
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()


if '--vozes' in sys.argv:
    for arquivo, texto in lotes(clipes).items():
        (FAIXA / 'vozes' / arquivo).write_text(texto, encoding='utf-8', newline='\n')

# Roteiros.
falas, titulos = {}, {}
for slug in SLUGS:
    texto = (FAIXA / 'roteiros' / f'{slug}.md').read_text(encoding='utf-8')
    for parte in re.split(r'^## ', texto, flags=re.M)[1:]:
        m = re.match(rf'(.+?)\n\n({CURSO}-a\d\d-p\d\d)\n\n(.+?)\n\n\*\*Na tela\.\*\*', parte, flags=re.S)
        if m:
            titulos[m[2]], falas[m[2]] = m[1], m[3]
def manifestos(slug):
    """As aulas do curso, na ordem: um curso maior tem duas ou três, e as partes seguem a contagem."""
    aulas = sorted((FAIXA / slug).glob('aula-*.manifesto.json'), key=lambda p: int(re.search(r'\d+', p.name)[0]))
    return [json.loads(p.read_text(encoding='utf-8')) for p in aulas]


def partes(m):
    """As partes com vídeo: o quiz ilustrado tem a própria seção, sem vídeo."""
    return [s for s in m['sections'] if any(k.startswith('video-') for k in s['blockKeys'])]


ids = [f'{CURSO}-a{a:02d}-p{p:02d}' for a, slug in enumerate(SLUGS, 1) for p in range(1, sum(len(partes(m)) for m in manifestos(slug)) + 1)]
if list(falas) != ids or [c['clipe'] for c in clipes] != ids or cenas['curso'] != CURSO:
    falha('os clipes dos roteiros e do cenas.json não são os das partes dos manifestos, na ordem')

voz = (FAIXA / 'vozes' / 'helena-videos.elevenlabs.txt').read_text(encoding='utf-8')
if re.search(rf'{CURSO}|^#|\*\*|Na tela', voz, flags=re.M):
    falha('voz: o arquivo tem ID, título, Markdown ou nota de produção')
if [b.strip() for b in re.split(r'^\[long pause\]$', voz, flags=re.M)] != list(falas.values()):
    falha('voz: helena-videos.elevenlabs.txt difere dos roteiros')
for arquivo, texto in lotes(clipes).items():
    caminho = FAIXA / 'vozes' / arquivo
    if not caminho.exists() or caminho.read_text(encoding='utf-8') != texto:
        falha(f'voz: {arquivo} difere das falas do cenas.json (rode com --vozes)')

convidados = {}
for c in clipes:
    cid, bruta = c['clipe'], falas.get(c['clipe'], '')
    fala, fim = limpa(bruta), 0
    for tag in re.findall(r'\[[^\]]*\]', bruta):
        if tag not in TAGS:
            falha(f'{cid}: tag fora do contrato {tag}')
    if re.search('[—–]', bruta):
        falha(f'{cid}: travessão na fala')
    for p in c['planos']:
        if fala.count(p['ancora']) != 1:
            falha(f"{cid}: âncora repetida ou ausente: {p['ancora']}")
        elif fala.index(p['ancora']) < fim:
            falha(f"{cid}: âncora fora da ordem da fala: {p['ancora']}")
        else:
            fim = fala.index(p['ancora'])
    if {e['ancora'] for e in c['eventos']} - {p['ancora'] for p in c['planos']}:
        falha(f'{cid}: evento com âncora sem plano')
    if 'helena' not in c['elenco'] or not c.get('terminaEm'):
        falha(f'{cid}: falta a Helena ou o último quadro')
    pausas = [e for e in c['eventos'] if e.get('pausaS')]
    if not pausas or any(e['alvo'] != 'helena' or e['pose'] != 'escuta' for e in pausas):
        falha(f'{cid}: a pausa de participação precisa existir e ser da Helena em escuta')
    # A pausa é da fala: num convite para brincar, os personagens fazem o gesto junto com a criança.
    for e in pausas:
        ate = fala.find(e['ancora']) + len(e['ancora'])
        convite = CONVITE.search(fala, max(0, ate - 110), ate)
        if convite and not e.get('junto'):
            falha(f"{cid}: “{convite[1]}” convida para brincar, e a pausa não tem ninguém fazendo junto (`junto`)")
    if not cid.endswith('p01'):
        if not re.search(r'Agora é a sua vez!', fala):
            falha(f'{cid}: o vídeo de montagem não passa a vez')
    if cid.endswith('p01'):
        slug = SLUGS[c['aula'] - 1]
        jogo = json.loads((FAIXA / slug / f'{slug}.szproject.json').read_text(encoding='utf-8'))['files']['script.js']
        # A promessa é o que vem antes de "Vamos começar?"; depois vem a brincadeira de verdade, com outros objetos.
        promessa = fala[:fala.find('Vamos começar?')]
        for palavra, marca in PROMESSAS.items():
            dita = re.search(palavra, promessa, flags=re.I)
            if dita and marca not in jogo:
                falha(f'{cid}: a abertura fala em “{dita[0]}”, e o jogo deste curso não tem')
    if True:
        vez = fala.find('Agora é a sua vez!') if not cid.endswith('p01') else len(fala) - len(limpa(bruta.strip().split('\n\n')[-1]))
        ancoras = [p['ancora'] for p in c['planos']]
        inicios = [fala.find(a) for a in ancoras] + [len(fala)]
        com_sinal = {e['ancora'] for e in c['eventos'] if e.get('mecanismo')}
        for a, de, ate in zip(ancoras, inicios, inicios[1:]):
            verbos = [v for v in INSTRUCAO.finditer(fala, max(de, vez), ate)] if ate > vez else []
            if len(verbos) > 1:
                falha(f"{cid}: o plano “{a}” cobre mais de uma instrução ({', '.join(v[0] for v in verbos)})")
            elif verbos and (a not in com_sinal or verbos[0].start() >= de + len(a)):
                falha(f'{cid}: a instrução “{fala[verbos[0].start():][:40]}” passa sem sinal na tela')
        # Pergunta sem pausa, ou com outra ordem antes da pausa, parece ter resposta na frase seguinte.
        # A que fecha o vídeo não tem frase seguinte: os 3 s entre as partes já são o tempo de pensar.
        fins = {fala.find(e['ancora']) + len(e['ancora']) for e in pausas}
        convidados_falam = [(fala.find(a), fala.find(a) + len(a)) for quem, a in falas_do_elenco(c['eventos'])]
        # “Oi! Lembra do sapo?” na primeira frase é o cumprimento da aula seguinte, não uma pergunta para responder.
        saudacao = re.match(r'\s*Oi! Lembra [^.!?]*\?', fala)
        for m in re.finditer(r'\?', fala if cid.endswith('p01') else fala[:vez]):
            if saudacao and m.end() == saudacao.end():
                continue
            if m.end() < len(fala.rstrip()) and m.end() not in fins and not any(de <= m.start() < ate for de, ate in convidados_falam):
                falha(f'{cid}: pergunta sem pausa logo depois: “{fala[:m.end()][-50:]}”')
        for botao, frase in (('botao-verificar', 'em Verificar projeto'), ('botao-enviar', 'em Enviar meu projeto'), ('botao-confirmar', 'em Enviar meu projeto')):
            onde = [e for e in c['eventos'] if e['alvo'] == botao]
            if frase in fala and not onde:
                falha(f'{cid}: a fala pede {frase[3:]}, e o botão não aparece')
            for e in onde:
                if e['mecanismo'] == 'aparecer' or any(t not in e['detalhe'] for t in LUGAR[botao]):
                    falha(f'{cid}: {botao} sem o lugar que tem na tela')
    for erro in conferir_zappy(c, fala) + conferir_criancas(c, fala):
        falha(f'{cid}: {erro}')
    for quem, _ in falas_do_elenco(c['eventos']):
        convidados.setdefault((c['aula'], 'zappy' if quem == 'zappy' else 'criança'), []).append(cid)
for (aula, quem), onde in convidados.items():
    if len(onde) > 1:
        falha(f'aula {aula}: {quem} fala em mais de um clipe ({onde})')

# Manifestos e storyboards.
for n, slug in enumerate(SLUGS, 1):
    da_aula = [cid for cid in ids if f'-a{n:02d}-' in cid]
    m, *outras = manifestos(slug)
    for outra in outras:
        for chave in ('blocks', 'sections'):
            m[chave].extend(outra[chave])
    videos = {b['key']: b['plannedVideo'] for b in m['blocks'] if 'plannedVideo' in b}
    texto = (AQUI / f'{slug}.storyboard.md').read_text(encoding='utf-8')
    secoes = re.split(r'^## Clipe ', texto, flags=re.M)[1:]
    if [s.split(' ', 1)[0] for s in secoes] != da_aula:
        falha(f'{slug}: storyboard com outros clipes')
    for i, (cid, s) in enumerate(zip(da_aula, secoes)):
        if videos.get(f'video-parte-{i + 1}', '').split('\n\n')[:2] != [f'Título: {titulos.get(cid)}', limpa(falas.get(cid, ''))]:
            falha(f'{cid}: o vídeo planejado no manifesto difere do roteiro')
        if partes(m)[i]['title'] != titulos.get(cid):
            falha(f'{cid}: a parte da aula tem outro título')
        if re.findall(r'^\| \d+ \| “(.+?)” \|', s, flags=re.M) != [p['ancora'] for p in clipes[ids.index(cid)]['planos']]:
            falha(f'{cid}: âncoras do storyboard diferentes das do cenas.json')

if erros:
    print('\n'.join(erros))
    print(f'{len(erros)} problema(s).')
    sys.exit(1)
print(f"ok: {len(clipes)} clipes, {sum(len(c['planos']) for c in clipes)} planos, {sum(c['duracaoEstimadaS'] for c in clipes) // 60} min de vídeo estimados, vozes e manifestos coerentes.")
