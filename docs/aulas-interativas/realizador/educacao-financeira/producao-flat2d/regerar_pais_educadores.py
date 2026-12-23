"""Regera as aulas de fundação dos cursos de Educação financeira para pais e para educadores.

Os cursos `realizador-responsaveis` (docs/aulas-interativas/pais/educacao-financeira) e `realizador-educadores`
(docs/aulas-interativas/professores/educacao-financeira) reaproveitam as 14 aulas do Realizador como módulo de
fundação (`foundationModule`, `sharedVideoReuse`): os vídeos, os títulos e os objetivos das aulas 1 a 14 deles são
os do Realizador. Quando a fonte do Realizador muda (roteiros/curso.json), as duas formações precisam ser
regeradas pelo mesmo caminho do gerador oficial, em duas etapas:
1. nativo.courses(), só para as duas formações: manifestos das 20 aulas, modulos.md, curso.json, fontes.md e as
   entradas delas em _producao/catalogo-nativo.json;
2. _producao/praticas-adultos/fundamentos.py: a prática das aulas 1 a 14, que resolve os dois casos que os vídeos
   do Realizador deixam em aberto (os do Faça você dele, roteiros/faca-voce.json);
3. _producao/praticas-adultos/gerar.ts: as práticas "Faça você" de cada aula e o certificado separado.
Nas duas formações, cada aula de fundação tem ainda um terceiro vídeo próprio (foundationModule.homeParts do
curso.json de cada uma): Em casa, nos pais (pais/educacao-financeira/producao-flat2d/gerar.py), e Na sala, nos
educadores (professores/educacao-financeira/producao-flat2d/gerar.py).

Uso, na raiz do repositório:
    python docs/aulas-interativas/realizador/educacao-financeira/producao-flat2d/regerar_pais_educadores.py [--check]
Com --check nada é gravado: a etapa 1 é comparada sem as partes que a etapa 3 escreve (blocos e seção do Faça
você, a fala da última ponte e o certificado), e as etapas 2 e 3 rodam com --check.
"""
import json
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[5]
FONTES = RAIZ / 'docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes-editoriais'
sys.path.insert(0, str(FONTES))
import shutil  # noqa: E402

from projeto import BASE, COMMON  # noqa: E402

(BASE / 'autoria').mkdir(parents=True, exist_ok=True)
shutil.copy2(COMMON / '_producao/design-repositorio.json', BASE / 'autoria/design-repositorio.json')
import nativo  # noqa: E402

CHECK = '--check' in sys.argv
FORMACOES = ('realizador-responsaveis', 'realizador-educadores')
DA_PRATICA = ('faca-voce-explorar', 'faca-voce-aplicar')


def dump(valor):
    return json.dumps(valor, ensure_ascii=False, indent=2)


class SoAsFormacoes(dict):
    def items(self):
        return [(b, self[b]) for b in FORMACOES]


def sem_pratica(manifesto):
    """O manifesto como a etapa 1 o deixa: sem o que a etapa 2 acrescenta ou retira."""
    m = json.loads(json.dumps(manifesto))
    m.pop('retireBlockKeys', None)
    m['blocks'] = [b for b in m['blocks'] if b['key'] not in DA_PRATICA and b['key'] != 'certificado']
    # A prática reescreve a fala da última ponte (a 2 ou, nas aulas de fundação dos pais, a 3, depois do Em casa).
    ultima = 'ponte-' + str(sum('plannedVideo' in b for b in m['blocks']))
    for b in m['blocks']:
        if b['key'] == ultima:
            b['content'].pop('text', None)
    m['sections'] = [s for s in m['sections'] if s['key'] != 'faca-voce']
    for s in m['sections']:
        s['blockKeys'] = [k for k in s['blockKeys'] if k != 'certificado']
        if s.get('completion'):
            s['completion']['blockIds'] = [k for k in s['completion']['blockIds'] if k != 'certificado']
    return m


capturas = {}
salvar, escrever, alvos = nativo.save, Path.write_text, nativo.TARGETS
nativo.save = lambda caminho, valor: capturas.__setitem__(Path(caminho), dump(valor))
Path.write_text = lambda self, data, encoding=None, errors=None, newline=None: capturas.__setitem__(Path(self), data)
nativo.TARGETS = SoAsFormacoes(alvos)
catalogo = dict(courses=[])
try:
    nativo.courses(catalogo)
finally:
    nativo.save, Path.write_text, nativo.TARGETS = salvar, escrever, alvos

fora = []
for caminho, texto in sorted(capturas.items()):
    antigo = caminho.read_text(encoding='utf-8') if caminho.exists() else None
    if caminho.suffix == '.json':
        novo = json.loads(texto)
        velho = json.loads(antigo) if antigo is not None else None
        if caminho.name.endswith('.manifesto.json') and velho is not None:
            igual = sem_pratica(velho) == sem_pratica(novo)
            # O certificado já saiu da última aula para o simulado final (gerar.ts, separarCertificado): a marca de
            # retirada é histórica e o gerador não a refaz, então passa do manifesto antigo para o novo.
            if not igual and velho.get('retireBlockKeys') and 'retireBlockKeys' not in novo:
                novo['retireBlockKeys'] = velho['retireBlockKeys']
                texto = dump(novo)
        else:
            igual = velho == novo
    else:
        igual = antigo is not None and antigo.rstrip('\n') == texto.rstrip('\n')
        if antigo is not None and antigo.endswith('\n') and not texto.endswith('\n'):
            texto += '\n'
    if igual:
        continue
    fora.append(caminho.relative_to(RAIZ).as_posix())
    if not CHECK:
        caminho.write_bytes(texto.encode('utf-8'))

caminho_catalogo = COMMON / '_producao/catalogo-nativo.json'
geral = json.loads(caminho_catalogo.read_text(encoding='utf-8'))
novos = {c['profile']: c for c in catalogo['courses']}
atualizado = dict(geral, courses=[novos.get(c['profile'], c) for c in geral['courses']])
if atualizado != geral:
    fora.append(caminho_catalogo.relative_to(RAIZ).as_posix())
    if not CHECK:
        caminho_catalogo.write_bytes((dump(atualizado) + '\n').encode('utf-8'))

if CHECK and fora:
    print('Fundação das formações fora da fonte do Realizador:', *fora, sep='\n  ')
    raise SystemExit(1)
biome = RAIZ / 'node_modules/.bin' / ('biome.exe' if sys.platform == 'win32' else 'biome')
if not biome.exists():
    biome = RAIZ / 'node_modules/.bin/biome'
jsons = [f for f in fora if f.endswith('.json')]
if jsons and biome.exists():
    subprocess.run([str(biome), 'format', '--write', *jsons], cwd=RAIZ, check=True, capture_output=True, shell=sys.platform == 'win32')
subprocess.run([sys.executable, 'docs/aulas-interativas-tecnico/educacao-financeira/_producao/praticas-adultos/fundamentos.py', *(['--check'] if CHECK else [])],
               cwd=RAIZ, check=True)
pratica = ['bun', 'docs/aulas-interativas-tecnico/educacao-financeira/_producao/praticas-adultos/gerar.ts', *(['--check'] if CHECK else [])]
subprocess.run(pratica, cwd=RAIZ, check=True, shell=sys.platform == 'win32')
print('Fundação das formações em dia com o Realizador.' if CHECK else f'{len(fora)} arquivo(s) da fundação atualizado(s).')
for f in fora:
    print(' ', f)
