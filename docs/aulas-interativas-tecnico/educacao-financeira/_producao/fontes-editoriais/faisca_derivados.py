"""Regera só os derivados leves de uma faixa a partir de roteiros/curso.json, sem Chromium nem LibreOffice.

Uso, na raiz do repositório:
    python docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais/faisca_derivados.py [--faixa explorador] [--check]

Sem --faixa, regera a Faísca; --faixa aceita explorador, construtor, inventor, arquiteto, visionario e realizador. Chama as mesmas funções do gerador comum, restritas à faixa pedida:
- roteiros: a montagem de construir.derivatives() e o layout de portal_entrega (roteiro.md,
  elevenlabs.txt, roteiro.html e a fala com tags no próprio curso.json), com a troca de links do distribuir;
- nativo: nativo.courses() (aula-N.manifesto.json com a prática de faisca_pratica, modulos.md,
  curso.json, fontes.md) e a entrada da faixa em _producao/catalogo-nativo.json;
- _producao/cursos-compilados.json: a entrada da faixa;
- mediacao/apoio-adulto.md e materiais/apostila-conteudo.json, como em visual_por_faixa.generate(): até o
  Construtor, as legendas de cenas_didaticas.captions(); do Inventor ao Realizador, o resumo da fala (summary),
  o exemplo resolvido (resolvedExample, ou o último parágrafo) e a ideia para guardar (takeaway, ou TAKE).

O HTML, o PDF e o Word da apostila continuam no workflow olitef-review. Com --check nada é gravado
e o comando falha se algum derivado estiver fora da fonte. Os JSON são comparados pelo conteúdo,
porque o repositório os formata com o Biome; os que mudarem são formatados ao final.
"""
import html
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

from projeto import BASE, COMMON, REPO, TARGETS

# visual_educacao lê o design da pasta de construção, que o "preparar" monta; basta a cópia do design.
(BASE / 'autoria').mkdir(parents=True, exist_ok=True)
shutil.copy2(COMMON / '_producao/design-repositorio.json', BASE / 'autoria/design-repositorio.json')

import markdown  # noqa: E402

import nativo  # noqa: E402
from acessibilidade import finish_html  # noqa: E402
from cenas_didaticas import captions  # noqa: E402
from perfis import PROFILES  # noqa: E402
from portal_entrega import layout  # noqa: E402
from visual_educacao import TAKE, summary  # noqa: E402

CHECK = '--check' in sys.argv
FAIXA = sys.argv[sys.argv.index('--faixa') + 1] if '--faixa' in sys.argv else 'faisca'
# Só as faixas já revisadas para a produção em flat 2D; as outras saem do workflow completo.
if FAIXA not in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'):
    raise SystemExit('Faixa sem derivados leves: ' + FAIXA)
FOLDER = TARGETS[FAIXA]
NOME = {'faisca': 'da Faísca', 'explorador': 'do Explorador', 'construtor': 'do Construtor', 'inventor': 'do Inventor', 'arquiteto': 'do Arquiteto', 'visionario': 'do Visionário', 'realizador': 'do Realizador'}[FAIXA]
alterados = []


def gravar(path, text):
    antigo = path.read_text(encoding='utf-8') if path.exists() else None
    if antigo is not None and path.suffix == '.json' and json.loads(antigo) == json.loads(text):
        return
    if antigo != text:
        alterados.append(path)
        if not CHECK:
            path.write_bytes(text.encode('utf-8'))


def dump(value):
    return json.dumps(value, ensure_ascii=False, indent=2)


curso = json.loads((FOLDER / 'roteiros/curso.json').read_text(encoding='utf-8'))
for aula in curso['lessons']:
    quem = 'o estudante' if FAIXA in ('arquiteto', 'visionario', 'realizador') else 'a criança'
    md = ['# ' + aula['title'], '', f'Fonte de produção. Depois dos {"três" if len(aula["parts"]) == 3 else "dois"} vídeos, {quem} participa da seção Faça você.', '']
    voz = []
    for i, parte in enumerate(aula['parts'], 1):
        paragrafos = parte['script'].split('\n\n')
        ancoras = [p.split('. ')[0].rstrip('.') for p in paragrafos]
        tags = parte.get('voiceTags')
        if tags is not None and len(tags) != len(paragrafos):
            raise ValueError('voiceTags fora do número de parágrafos: ' + parte['key'])
        parte['audioScript'] = '\n\n'.join(((tags[n] + ' ') if tags else ('[curious] ' if n == 0 else '[engaging, conversational voice] ')) + p for n, p in enumerate(paragrafos))
        if parte.get('presentationPlan'):
            parte['presentationPlan']['visualBeats'] = ancoras
        md += ['## Parte ' + str(i) + '. ' + parte['title'], '', '**Objetivo:** ' + parte['objective'], '', '**Clipe:** `' + parte['key'] + '`', '', '**Na tela:** ' + parte['screenDirection'], '', '**Fala para ElevenLabs:**', '', '```text', parte['audioScript'], '```', '']
        voz.append(parte['audioScript'])
    fonte = '\n'.join(md)
    gravar(FOLDER / 'roteiros' / (aula['key'] + '.roteiro.md'), fonte)
    gravar(FOLDER / 'roteiros' / (aula['key'] + '.elevenlabs.txt'), '\n\n[long pause]\n\n'.join(voz))
    pagina = finish_html(layout(aula['title'], '<article class="panel prose">' + markdown.markdown(fonte, extensions=['tables', 'fenced_code']) + '</article>', 2, aula['title']))
    pagina = re.sub(r'\b(href|src)="([^"]+)"', lambda m: m[1] + '="' + html.escape(m[2].replace('../../COMECE-AQUI.html', '../../../../aulas-interativas-tecnico/educacao-financeira/index.html'), quote=True) + '"', pagina)
    gravar(FOLDER / 'roteiros' / (aula['key'] + '.roteiro.html'), pagina)
gravar(FOLDER / 'roteiros/curso.json', dump(curso))

# O índice do percurso guarda o título de cada aula e de cada parte: só essas linhas acompanham a fonte.
indice_path = FOLDER / 'index.html'
if indice_path.exists():
    indice = indice_path.read_bytes().decode('utf-8')
    for n, aula in enumerate(curso['lessons'], 1):
        linha = f'<strong>{n:02d} · {html.escape(aula["title"])}</strong><p>{html.escape(" · ".join(p["title"] for p in aula["parts"]))}</p>'
        indice = re.sub(r'<strong>' + f'{n:02d}' + r' · [^<]*</strong><p>[^<]*</p>', lambda _: linha, indice, count=1)
    gravar(indice_path, indice)

compilados_path = COMMON / '_producao/cursos-compilados.json'
compilados = json.loads(compilados_path.read_text(encoding='utf-8'))
compilados = [curso if c['profile'] == FAIXA else c for c in compilados]
gravar(compilados_path, dump(compilados))


class SoAFaixa(dict):
    def items(self):
        return [(FAIXA, self[FAIXA])]


# nativo.courses() grava direto; aqui as gravações são capturadas para comparar antes.
capturas = {}
salvar_original, write_text_original, targets_original = nativo.save, Path.write_text, nativo.TARGETS
nativo.save = lambda path, value: capturas.__setitem__(Path(path), dump(value))
Path.write_text = lambda self, data, encoding=None, errors=None, newline=None: capturas.__setitem__(Path(self), data)
nativo.TARGETS = SoAFaixa(targets_original)
catalogo = dict(courses=[])
try:
    nativo.courses(catalogo)
finally:
    nativo.save, Path.write_text, nativo.TARGETS = salvar_original, write_text_original, targets_original
for path, texto in capturas.items():
    antigo = path.read_text(encoding='utf-8') if path.exists() else None
    if antigo is not None and antigo.endswith('\n') and not texto.endswith('\n'):
        texto += '\n'
    gravar(path, texto)
catalogo_path = COMMON / '_producao/catalogo-nativo.json'
geral = json.loads(catalogo_path.read_text(encoding='utf-8'))
geral['courses'] = [catalogo['courses'][0] if c['profile'] == FAIXA else c for c in geral['courses']]
for trilha in geral['tracks']:
    if trilha['profile'] == FAIXA:
        trilha['title'] = curso['name']
gravar(catalogo_path, dump(geral))

perfil = next(p for p in PROFILES if p['slug'] == FAIXA)
paginas = []
for li, aula in enumerate(curso['lessons'], 1):
    for si, parte in enumerate(aula['parts'], 1):
        simples = captions(parte['topic'], perfil, parte)
        if simples:
            paginas.append(dict(part=parte, lesson=li, position=si, summary=simples['main'], example=simples['example'], takeaway=simples['question'], presentation='imagem-conduz-a-compreensao', independentReadingRequired=False, wordBudget=simples['maxWords']))
        else:
            # Do Inventor em diante (Inventor, Arquiteto, Visionário e Realizador) captions() não tem legenda: a apostila usa o mesmo cálculo de visual_por_faixa.generate().
            paginas.append(dict(part=parte, lesson=li, position=si, summary=summary(parte['script']), example=parte.get('resolvedExample', parte['script'].split('\n\n')[-1]), takeaway=parte.get('takeaway', TAKE.get(parte['topic'], parte['objective'])), presentation='diagrama-e-raciocinio', independentReadingRequired=False, wordBudget=300))
gravar(FOLDER / 'materiais/apostila-conteudo.json', dump(paginas))
publico = 'quem estuda' if FAIXA == 'realizador' else 'a criança'
apoio = f'# Apoio do adulto • {perfil["name"]}\n\nEste documento é do acompanhante ou da equipe. Não faz parte da fala para {publico} nem da apostila ilustrada.\n\n{perfil["support"]}\n\n{perfil["limit"]}\n\n'
for linha in paginas:
    parte = linha['part']
    apoio += f'## {parte["title"]}\n\nObjetivo: {parte["objective"]}\n\nVídeo: `{parte["key"]}`.\n\n'
    if parte['optionalActivity']:
        x = parte['optionalActivity']
        apoio += x['instructions'] + '\n\nDevolutiva: ' + x['feedback'] + '\n\nObservar: ' + x['evidence'] + '\n\n'
gravar(FOLDER / 'mediacao/apoio-adulto.md', apoio)

relativos = [p.relative_to(REPO).as_posix() for p in alterados]
if CHECK:
    if relativos:
        print('Derivados ' + NOME + ' fora da fonte:')
        for r in relativos:
            print(' ', r)
        raise SystemExit(1)
    print('Derivados ' + NOME + ' em dia com roteiros/curso.json.')
else:
    jsons = [r for r in relativos if r.endswith('.json')]
    biome = REPO / 'node_modules/.bin' / ('biome.exe' if sys.platform == 'win32' else 'biome')
    if jsons and biome.exists():
        subprocess.run([str(biome), 'format', '--write', *jsons], cwd=REPO, check=True)
    print(f'{len(relativos)} derivado(s) {NOME} atualizado(s).')
    for r in relativos:
        print(' ', r)
