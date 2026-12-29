"""Confere a produção flat 2D de Pensar também se treina.

Uso, na raiz do repositório: python docs/aulas-interativas/pais/pensar-tambem-se-treina/producao-flat2d/conferir.py

Confere que:
- o gerador passa (âncoras na fala, na ordem e sem repetir; vocabulário de plano, mecanismo, pose e expressão;
  alvos no acervo do clipe; um [short pause] por pausa marcada e pelo menos uma pausa por clipe; o Zappy, a Debinha
  e o Dedé no contrato de zappy_no_video.py; o Zappy na abertura e em no máximo dois clipes; a Debinha ou o Dedé
  em no máximo um clipe por aula; o tom da frase de cada um na voz da Helena);
- cenas.json, os storyboards, o Na tela dos roteiros e os lotes de voz estão como o gerador os escreveria;
- o .elevenlabs.txt e o .edicao.json de cada aula correspondem ao roteiro, e a leitura e as fichas estão em dia;
- a abertura do curso segue o contrato (Helena se apresenta, o Zappy fala, três coisas, como as aulas funcionam,
  "Vamos começar?") e nenhum clipe conta o que alguém disse ("o Dedé disse…");
- a tela nunca chama o público de pais e o curso não usa marca de brinquedo;
- o Faça você e o desafio de cada aula não repetem o caso que o vídeo já resolveu.
Só usa a biblioteca padrão.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
AQUI = Path(__file__).resolve().parent
CURSO = AQUI.parent
RAIZ = CURSO.parents[3]
BASE = 'pensar-tambem-se-treina-aula-'
sys.path.insert(0, str(RAIZ / 'docs/propostas/aulas-animadas-2026-12-21'))
from zappy_no_video import DE_QUEM, falas_do_elenco, lotes  # noqa: E402

erros: list[str] = []
GERADOS = [AQUI / 'cenas.json', *(AQUI / f'aula-{n}.storyboard.md' for n in range(1, 9)),
           *(CURSO / f'{BASE}{n}.roteiro.md' for n in range(1, 9))]


def limpa(fala: str) -> str:
    return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', fala)).strip()


# 1. O gerador confere as regras; depois, regerado num lugar à parte, nada pode mudar.
r = subprocess.run([sys.executable, str(AQUI / 'gerador/gerar.py')], capture_output=True, text=True, encoding='utf-8')
if r.returncode:
    erros.append('gerador: ' + r.stdout.strip().splitlines()[-1] if r.stdout.strip() else r.stderr)
antes = {p: p.read_bytes() for p in GERADOS}
vozes_antes = {p.name: p.read_bytes() for p in (CURSO / 'vozes').glob('*.elevenlabs.txt')}
r = subprocess.run([sys.executable, str(AQUI / 'gerador/gerar.py'), '--escrever'], capture_output=True, text=True, encoding='utf-8')
mudou = [p.relative_to(RAIZ).as_posix() for p in GERADOS if p.read_bytes() != antes[p]]
vozes_depois = {p.name: p.read_bytes() for p in (CURSO / 'vozes').glob('*.elevenlabs.txt')}
for p, b in antes.items():  # devolve como estava: conferir nunca escreve
    p.write_bytes(b)
for nome in set(vozes_depois) | set(vozes_antes):
    if vozes_depois.get(nome) != vozes_antes.get(nome):
        mudou.append(f'vozes/{nome}')
        if nome in vozes_antes:
            (CURSO / 'vozes' / nome).write_bytes(vozes_antes[nome])
        else:
            (CURSO / 'vozes' / nome).unlink()
if mudou:
    erros.append('desatualizado (rode gerador/gerar.py --escrever): ' + ', '.join(mudou))

# 2. Voz da professora, edição, leitura e fichas.
for cmd in (['bun', 'docs/aulas-interativas-tecnico/qa/gerar-falas-elevenlabs.ts', 'pensar-tambem-se-treina', '--check'],
            [sys.executable, 'docs/aulas-interativas-tecnico/recursos/pensar-tambem-se-treina/gerar-fichas.py', '--conferir']):
    r = subprocess.run(cmd, cwd=RAIZ, capture_output=True, text=True, encoding='utf-8', shell=sys.platform == 'win32')
    if r.returncode:
        erros.append(f'{cmd[1]}: {(r.stdout + r.stderr).strip()[-300:]}')
leitura_antes = (CURSO / 'leitura.md').read_bytes()
subprocess.run([sys.executable, 'docs/aulas-interativas-tecnico/recursos/pensar-tambem-se-treina/gerar-leitura.py'], cwd=RAIZ, check=True)
if (CURSO / 'leitura.md').read_bytes() != leitura_antes:
    erros.append('leitura.md desatualizada (rode gerar-leitura.py)')
    (CURSO / 'leitura.md').write_bytes(leitura_antes)

# 3. Regras de texto que o contrato do vídeo não cobre.
cenas = json.loads((AQUI / 'cenas.json').read_text(encoding='utf-8'))
falas = {}
for n in range(1, 9):
    t = (CURSO / f'{BASE}{n}.roteiro.md').read_text(encoding='utf-8')
    for m in re.finditer(r'\*\*Clipe:\*\* `([^`]+)`[\s\S]*?```text\n([\s\S]*?)\n```', t):
        falas[m.group(1)] = m.group(2)
CITA = re.compile(r'\b(?:Debinha|Dedé|Júlio|Zappy|[Ee]la|[Ee]le) (?:\w+ )?(?:disse|falou|respondeu|propôs|perguntou)\b')
for cid, fala in falas.items():
    f = limpa(fala)
    if CITA.search(f):
        erros.append(f'{cid}: a Helena conta o que alguém disse ("{CITA.search(f).group(0)}"): a frase é de quem fala ou vira ação')
    if re.search(r'\bpais\b', f, flags=re.I):
        erros.append(f'{cid}: "pais" na fala (a tela fala com você, nunca com "os pais")')
    if re.search(r'\blego\b', f, flags=re.I):
        erros.append(f'{cid}: marca de brinquedo na fala')
abertura = limpa(falas['video-a1-abertura'])
for trecho in ('Eu sou a Helena', 'Comigo está o Zappy.', 'Primeiro você assiste', 'Vamos começar?'):
    if trecho not in abertura:
        erros.append(f'abertura do curso sem "{trecho}"')
if abertura.index('Vamos começar?') > abertura.index('Imagine uma semana'):
    erros.append('a abertura do curso precisa terminar antes da história da família')
for c in cenas['clipes']:
    for quem, frase in falas_do_elenco(c['eventos']):
        sb = (AQUI / f"aula-{c['aula']}.storyboard.md").read_text(encoding='utf-8')
        if f'**Voz {DE_QUEM[quem]}:** “{frase}”' not in sb:
            erros.append(f"{c['clipe']}: storyboard sem a linha da voz {DE_QUEM[quem]}")
for arquivo, texto in lotes(cenas['clipes']).items():
    if (CURSO / 'vozes' / arquivo).read_text(encoding='utf-8') != texto:
        erros.append(f'vozes/{arquivo} difere das falas do cenas.json')

# 4. O vídeo resolve um caso; a prática e o desafio usam outro (transferência, sem dar a resposta).
CASO_DO_VIDEO = {3: ['chave', 'farol'], 4: ['placar', 'moeda'], 5: ['cartaz', 'gata'],
                 6: ['R$ 70', 'R$ 15', 'fone'], 7: ['Marte', 'planeta']}
for n, termos in CASO_DO_VIDEO.items():
    m = json.loads((CURSO / f'{BASE}{n}.manifesto.json').read_text(encoding='utf-8'))
    for b in m['blocks']:
        conteudo = b.get('content') or {}
        if conteudo.get('kind') == 'quiz' or b['key'].startswith('atividade-'):
            texto = json.dumps(conteudo, ensure_ascii=False)
            achados = [t for t in termos if t in texto]
            if achados:
                erros.append(f"aula {n}, {b['key']}: repete o caso que o vídeo já resolveu ({', '.join(achados)})")

if erros:
    print('\n'.join(erros))
    print(f'{len(erros)} problema(s).')
    sys.exit(1)
pausas = sum(1 for c in cenas['clipes'] for e in c['eventos'] if e.get('pausaS'))
vozes = sum(len(falas_do_elenco(c['eventos'])) for c in cenas['clipes'])
print(f"ok: {len(cenas['clipes'])} clipes, {pausas} pausas, {vozes} falas do Zappy, da Debinha e do Dedé; "
      'roteiros, voz, storyboards, cenas.json, leitura e fichas coerentes.')
