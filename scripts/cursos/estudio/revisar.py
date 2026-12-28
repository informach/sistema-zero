"""Direção complementar por ID. O texto, as respostas e as chaves de origem permanecem na pasta editorial."""
import hashlib,json,re,unicodedata,os
from pathlib import Path
from shutil import which
from subprocess import PIPE, run
from tempfile import NamedTemporaryFile
from time import sleep
from direcao import infantil
root=Path(__file__).resolve().parents[3]
base=root/'docs/aulas-interativas'
dest=root/'art/aulas/direcao'
dest.mkdir(exist_ok=True,parents=True)
def read(p):return p.read_text(encoding='utf8')
def publish_json(path, data):
 # Cada montagem deve ler uma versão completa, mesmo com dois lotes em paralelo.
 content=json.dumps(data,ensure_ascii=False,indent=2)+'\n'
 # Não regrave a direção só porque o formatador compactou as listas.
 if path.exists():
  current=read(path)
  if current==content:return
  try:
   if json.dumps(json.loads(current),ensure_ascii=False,indent=2)+'\n'==content:return
  except json.JSONDecodeError:
   pass
 # Uma edição de roteiro altera o JSON inteiro. Formate só a direção versionada
 # que mudou, antes da troca atômica. O catálogo de trabalho continua independente.
 biome=root/'node_modules/@biomejs/biome/bin/biome'
 runtime=which('node') or which('bun')
 if path.parent==dest and biome.is_file() and runtime:
  formatted=run(
   [runtime,str(biome),'format','--stdin-file-path='+path.relative_to(root).as_posix()],
   cwd=root,input=content.encode('utf8'),stdout=PIPE,check=True,
  ).stdout.decode('utf8')
  if json.loads(formatted)!=json.loads(content):
   raise ValueError(f'O formatador alterou a direção de {path.name}')
  content=formatted
 with NamedTemporaryFile(dir=path.parent,suffix='.tmp',delete=False) as stream:
  temp=Path(stream.name)
 try:
  temp.write_text(content,encoding='utf8',newline='\n')
  for attempt in range(8):
   try:
    temp.replace(path)
    break
   except PermissionError:
    if attempt==7:raise
    sleep(.025*(attempt+1))
 finally:
  temp.unlink(missing_ok=True)
def slug(s):return re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()).strip('-')
catalog=[]
def register(course,c,raw,p):
 key=course+'/'+c['clipe']
 catalog.append(dict(id=key,arquivo=source(p),texto=raw.strip(),hash=hashlib.sha256(raw.strip().encode()).hexdigest()))
def spoken(s):return re.sub(r'\s+',' ',re.sub(r'\[[^\]]+\]',' ',s)).strip()
def tokens(t):return re.findall(r'[^\W_]+',spoken(t).lower())
def write(clips,course,role,faixa='faisca'):
 sources={s['id']:s['texto'] for s in catalog}
 for c in clips:
  raw=sources[course+'/'+c['clipe']]
  text=spoken(raw)
  words=tokens(text)
  for cue in c['eventos']+c['planos']:
   phrase=cue['ancora']
   target=tokens(phrase)
   starts=[i for i in range(len(words)) if words[i:i+len(target)]==target]
   assert starts and target,(c['clipe'],phrase)
   if len(starts)>1 and not cue.get('ocorrencia'):
    original=raw if raw.count(phrase)==1 else text
    assert original.count(phrase)==1,(c['clipe'],phrase)
    cue['ocorrencia']=1+starts.index(len(tokens(original[:original.index(phrase)])))
   assert 1<=cue.get('ocorrencia',1)<=len(starts),(c['clipe'],phrase)
 assert len({c['clipe'] for c in clips})==len(clips)
 doc=dict(versao=1,curso=course,papel=role,area='kids',faixa='realizador' if role=='pais' else faixa,clipes=clips)
 publish_json(dest/(course+'.json'),doc)
 print(course,len(clips),sum(len(c['planos']) for c in clips),'planos')
def source(p):return str(p.relative_to(root)).replace(chr(92),'/')
def normalize(c):
  for p in c['planos']:
   shot=slug(p['plano'])
   p['plano']='medio-da-professora' if shot=='medio' else shot
   p['transicao']='corte' if shot in ('superior','comparacao') else 'continuidade'
  for e in c['eventos']:
   if e.get('pausaS'):
    e['espera']={'apos':'fim-da-ancora','camara':'fixa','boca':'rest','revelar':False,'somDeResposta':False}
   if e.get('mecanismo') in ('trajeto','copiar','mover','contar'):
    e['manterOrigemVisivel']=True
somente_faisca=os.environ.get('EDISVG_SOMENTE_FAISCA')=='1'
somente_pais=os.environ.get('EDISVG_CURSO_PAIS')
cursos_pais=('computacao','educacao-financeira','apoiar-a-preparacao-matematica','pensar-tambem-se-treina','transformando-o-vilao-em-aliado')
if somente_pais and (somente_faisca or somente_pais not in cursos_pais):
 raise SystemExit('Confira o curso de pais e não combine os filtros de faixa.')
somente_explorador=os.environ.get('EDISVG_SOMENTE_EXPLORADOR')=='1'
if somente_explorador and (somente_faisca or os.environ.get('EDISVG_CURSO_PAIS')):
 raise SystemExit('Escolha apenas uma faixa de produção.')
somente_construtor=os.environ.get('EDISVG_SOMENTE_CONSTRUTOR')=='1'
if somente_construtor and (somente_faisca or somente_explorador or somente_pais):
 raise SystemExit('Escolha apenas uma faixa de produção.')
def rever_elenco(p):
 # As etiquetas desenhadas em curvas no SVG também precisam de revisão visual.
 nome=re.search(r'\b(?:Lia|Léo|Ana|Beto|Caio)\b',read(p))
 if nome:
  raise ValueError(f"{source(p)}: confira o personagem {nome[0]} antes de gravar o Explorador")

# Os cursos de criação de jogos mostram o Estúdio em SVG: a direção de cada clipe está no próprio plano.
for faixa,folder,edits in [('construtor','computacao',None),*(('faisca',*item) for item in infantil.items()),('faisca','criacao-de-jogos',None),
                           *(('explorador',area,None) for area in ('criacao-de-jogos','computacao','matematica-olimpica','educacao-financeira'))]:
 if somente_construtor and faixa!='construtor':continue
 if somente_pais or (somente_faisca and faixa!='faisca'):continue
 if somente_explorador and faixa!='explorador':continue
 jogos=folder=='criacao-de-jogos'
 path=base/faixa/folder/'producao-flat2d/cenas.json'
 if faixa=='explorador':
  rever_elenco(path)
  for pasta in ('aulas','roteiros'):
   for p in (base/faixa/folder/pasta).glob('*.md'):
    rever_elenco(p)
  for p in (base/faixa/folder).rglob('*.manifesto.json'):
   rever_elenco(p)
 doc=json.loads(read(path))
 for c,note in zip(doc['clipes'],edits or [c['terminaEm'] for c in doc['clipes']],strict=True):
  assert c['terminaEm'] and any(e.get('pausaS') for e in c['eventos'])
  if folder=='computacao' or jogos:
   scripts=base/faixa/folder/'roteiros'
   src=next(p for p in scripts.glob('*.md') if '\n'+c['clipe']+'\n' in read(p)) if jogos else scripts/('aula-'+str(c['aula'])+'.md')
   raw=read(src).split('\n'+c['clipe']+'\n\n')[1].split('\n\n**Na tela.**')[0]
  else:
   scripts=base/faixa/folder/('aulas' if folder=='matematica-olimpica' else 'roteiros')
   found=[(p,part) for p in scripts.glob('*.roteiro.md') for part in re.split('^## Parte ',read(p),flags=re.M)[1:] if ('`'+c['clipe']+'`') in part]
   (src,part),=found
   raw=re.search(r'```text\s*(.*?)```',part,re.S)[1].strip()
   c.setdefault('titulo',re.sub(r'^[0-9]+[. ·]*','',part.splitlines()[0]))
  register(doc['curso'],c,raw,src)
  c['origem']=source(path)
  c['direcao']=note
  c['locutor']='helena'
  normalize(c)
 write(doc['clipes'],doc['curso'],'aluno',faixa)
if somente_faisca or somente_explorador or somente_construtor:
 cache=root/'.cache/estudio-aulas'
 cache.mkdir(parents=True,exist_ok=True)
 publish_json(cache/('catalogo-construtor.json' if somente_construtor else 'catalogo-explorador.json' if somente_explorador else 'catalogo-faisca.json'),catalog)
 raise SystemExit(0)
def parent_scripts(d):
 if d.name=='computacao':
  p=d/'roteiros/falas.txt'
  for cid,raw in re.findall(r'\[(computacao-[\w-]+)\]\s*([^\[]+)',read(p)):
   yield cid,raw.strip(),p,None
 elif d.name=='educacao-financeira':
  p=d/'roteiros/curso.json'
  doc=json.loads(read(p))
  parts=doc['foundationModule']['homeParts']+[part for lesson in doc['lessons'] for part in lesson['parts']]
  for part in parts:
   yield part['key'],part['audioScript'],p,part['title']
 else:
  for p in sorted(d.rglob('*.roteiro.md')):
   for part in re.split('^## Parte ',read(p),flags=re.M)[1:]:
    cid=re.search(r'\*\*Clipe:\*\* `([\w-]+)`',part)[1]
    raw=re.search(r'```text\s*(.*?)```',part,re.S)[1].strip()
    yield cid,raw,p,None

def parents(folder):
 d=base/'pais'/folder
 # O identificador da formação no catálogo pode ser diferente do prefixo de produção.
 course=folder if folder not in ('computacao','educacao-financeira') else json.loads(read(d/'nativo/curso.json'))['courseSlug']
 clips=json.loads(read(d/'producao-flat2d/cenas.json'))['clipes']
 # A numeração do módulo de Finanças recomeça depois dos catorze clipes Em casa.
 # Use a aula da cena e ligue as falas pela chave, nunca pela posição do arquivo.
 scripts={}
 for cid,raw,p,title in parent_scripts(d):
  if cid in scripts:raise ValueError('Clipe duplicado: '+cid)
  scripts[cid]=(raw,p,title)
 if set(scripts)!={c['clipe'] for c in clips}:raise ValueError('Cenas e roteiros divergentes: '+course)
 for c in clips:
  raw,p,title=scripts[c['clipe']]
  register(course,c,raw,p)
  if title:c['titulo']=title
  c.update(origem=source(p),hashFala=hashlib.sha256(raw.encode()).hexdigest(),locutor='helena',direcao=c['terminaEm'])
  normalize(c)
 from identificacao_pais import aplicar
 aplicar(clips)
 write(clips,course,'pais')

if somente_pais:
 # A preparação isolada não altera o catálogo de trabalho de outras gravações.
 parents(somente_pais)
 cache=root/'.cache/estudio-aulas'
 cache.mkdir(parents=True,exist_ok=True)
 publish_json(cache/('catalogo-pais-'+somente_pais+'.json'),catalog)
 raise SystemExit(0)
for folder in cursos_pais:
 parents(folder)
# Cursos adicionais com roteiro estruturado e perfil editorial declarado.
for config in sorted((root/'art/aulas/cursos').glob('*.json')):
 info=json.loads(read(config))
 folder=(base/info['pasta']).resolve()
 assert folder.is_relative_to(base.resolve()) and folder.is_dir()
 for n,p in enumerate(sorted(folder.glob('*.roteiro.md')),1):
  for part in re.split('^## Parte ',read(p),flags=re.M)[1:]:
   cid=re.search(r'\*\*Clipe:\*\* `([\w-]+)`',part)[1]
   raw=re.search(r'```text\s*(.*?)```',part,re.S)[1].strip()
   shot=re.search(r'\*\*Na tela[:.]\*\*\s*(.*)',part)
   cue=dict(clipe=cid,aula=n,titulo=re.sub(r'^[0-9]+[. ·]*','',part.splitlines()[0]),locutor=info['locutor'],elenco=info['elenco'],planos=[],eventos=[],direcao=shot[1] if shot else '')
   cue.update(info.get('excecoes',{}).get(cid,{}))
   register(info['curso'],cue,raw,p)
   catalog[-1]['extra']=dict(curso=info['curso'],area=info['area'],faixa=info['faixa'],papel=info['papel'],clipes=[cue])
assert len({c['id'] for c in catalog})==len(catalog)
cache=root/'.cache/estudio-aulas'
cache.mkdir(parents=True,exist_ok=True)
publish_json(cache/'catalogo.json',catalog)
