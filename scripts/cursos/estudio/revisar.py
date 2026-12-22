"""Direção complementar por ID. O texto, as respostas e as chaves de origem permanecem na pasta editorial."""
import hashlib,json,re,unicodedata,os
from pathlib import Path
from tempfile import NamedTemporaryFile
from time import sleep
from direcao import infantil,matematica,computacao,financeira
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
def write(clips,course,role):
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
 doc=dict(versao=1,curso=course,papel=role,area='kids',faixa='realizador' if role=='pais' else 'faisca',clipes=clips)
 publish_json(dest/(course+'.json'),doc)
 print(course,len(clips),sum(len(c['planos']) for c in clips),'planos')
def source(p):return str(p.relative_to(root)).replace(chr(92),'/')
somente_faisca=os.environ.get('EDISVG_SOMENTE_FAISCA')=='1'
for folder,edits in infantil.items():
 path=base/'faisca'/folder/'producao-flat2d/cenas.json'
 doc=json.loads(read(path))
 for c,note in zip(doc['clipes'],edits,strict=True):
  assert c['terminaEm'] and any(e.get('pausaS') for e in c['eventos'])
  if folder=='computacao':
   src=base/'faisca'/folder/'roteiros'/('aula-'+str(c['aula'])+'.md')
   raw=read(src).split('\n'+c['clipe']+'\n\n')[1].split('\n\n**Na tela.**')[0]
  else:
   scripts=base/'faisca'/folder/('aulas' if folder=='matematica-olimpica' else 'roteiros')
   found=[(p,part) for p in scripts.glob('*.roteiro.md') for part in re.split('^## Parte ',read(p),flags=re.M)[1:] if ('`'+c['clipe']+'`') in part]
   (src,part),=found
   raw=re.search(r'```text\s*(.*?)```',part,re.S)[1].strip()
   c.setdefault('titulo',re.sub(r'^[0-9]+[. ·]*','',part.splitlines()[0]))
  register(doc['curso'],c,raw,src)
  c['origem']=source(path)
  c['direcao']=note
  c['locutor']='helena'
  for p in c['planos']:
   shot=slug(p['plano'])
   p['plano']='medio-da-professora' if shot=='medio' else shot
   p['transicao']='corte' if shot in ('superior','comparacao') else 'continuidade'
  for e in c['eventos']:
   if e.get('pausaS'):
    e['espera']={'apos':'fim-da-ancora','camara':'fixa','boca':'rest','revelar':False,'somDeResposta':False}
   if e.get('mecanismo') in ('trajeto','copiar','mover','contar'):
    e['manterOrigemVisivel']=True
 write(doc['clipes'],doc['curso'],'aluno')
if somente_faisca:
 cache=root/'.cache/estudio-aulas'
 cache.mkdir(parents=True,exist_ok=True)
 publish_json(cache/'catalogo-faisca.json',catalog)
 raise SystemExit(0)
def segments(t):
 # Cortes em frases completas. Ocor­rências repetidas ganham uma âncora mais longa.
 sentences=list(re.finditer(r'[^.!?]+[.!?]*',t))
 if len(sentences)<3:sentences=list(re.finditer(r'[^,.;!?]+[,.;!?]*',t))
 spans=[]
 for j,s in enumerate(sentences):
  phrase=s.group(0).strip()
  if len(phrase)<7:continue
  if j and spans and s.start()-spans[-1][0]<45:continue
  anchor=' '.join(phrase.split()[:10])
  if t.count(anchor)>1:anchor=phrase
  if t.count(anchor)==1:spans.append((s.start(),anchor))
 if not spans:return [t[:85]]
 return [a for _,a in spans]
thinking=[
'Passar da sala para a mesa. Cobrir quatro pedidos sem apagar a folha original e revelar o ciclo ação por ação.',
'Separar o que o estudo observou da pergunta sobre o treino. Manter a unidade visível ao comparar os dois preços.',
'Mostrar passe e partida em planos equivalentes. Parar a seta antes de sugerir transferência automática.',
'Manter o exemplo concreto na tela enquanto a função recebe nome. Tirar o nome antes da segunda tentativa.',
'Comparar as duas larguras da ponte com a mesma peça. Deixar o apoio recebido ao lado do registro.',
'Substituir objetos por desenhos, um por vez. Retirar a lista só depois da escolha.',
'Fixar 1, 2 e 4 em duas linhas. Aguardar a previsão antes de abrir cada continuação.',
'Mudar uma condição por vez. Manter a chave e a distância visíveis na hora do teste.',
'Mostrar a interpretação literal em plano conjunto. Esperar a revisão da instrução antes de voltar ao pão.',
'Marcar duas patas por cabeça no início. Acrescentar pares sem alterar a quantidade de cabeças.',
'Sincronizar as duas sequências do placar. Congelar a primeira divergência e rever só a jogada correspondente.',
'Interromper o movimento quando Dedé pede para parar. Voltar ao último passo que ele reconhece.',
'Manter os dois prazos na borda da folha. Revelar uma tarefa de cada vez e destacar a primeira.',
'Fixar chão e escala do salto. Comparar as alturas com o mesmo instante do movimento.',
'Manter as pistas na porta e esperar a reação do irmão. Não mostrar dados de uma conta real.',
'Mover só as fichas usadas. Voltar à disposição inicial antes de propor uma escolha diferente.',
'Alinhar preço e frete em colunas. Esperar o cálculo antes de revelar cada total e separar o dinheiro do passeio.',
'Deixar a terceira semana sem depósito. Estender a linha até o quinto depósito sem apagar o intervalo.',
'Fixar a mesa como recurso comum. Só deslocar para a linha paralela as tarefas que não a usam.',
'Marcar as duas ocorrências de Marte. Conservar a divisão anterior ao lado da proposta revisada.',
'Manter o plano curto. Mostrar a autonomia aumentando de segunda para quarta e deixar sexta para conferir.',
'Mover a mesma figura de garrafa para perto da porta. Mostrar a diferença entre iniciar e cumprir o prazo.']
def parents(folder,notes):
 d=base/'pais'/folder
 seq=[]
 if folder=='computacao':
  p=d/'roteiros/falas.txt'
  for cid,raw in re.findall(r'\[(computacao-[\w-]+)\]\s*([^\[]+)',read(p)):
   n=int(cid.split('-a')[-1].split('-')[0])
   title=json.loads(read(d/f'nativo/aula-{n}.manifesto.json'))['title']
   seq.append((cid,n,title,raw.strip(),p))
 else:
  for n,p in enumerate(sorted(d.rglob('*.roteiro.md')),1):
   for part in re.split('^## Parte ',read(p),flags=re.M)[1:]:
    cid=re.search(r'\*\*Clipe:\*\* `([\w-]+)`',part)[1]
    raw=re.search(r'```text\s*(.*?)```',part,re.S)[1].strip()
    title=part.splitlines()[0].split(' ',1)[-1].removeprefix('· ')
    seq.append((cid,n,title,raw,p))
 course=folder if folder not in ('computacao','educacao-financeira') else json.loads(read(d/'nativo/curso.json'))['courseSlug']
 clips=[]
 for (cid,n,title,raw,p),action in zip(seq,notes,strict=True):
  register(course,dict(clipe=cid),raw,p)
  text=spoken(raw)
  cues=segments(text)
  cast=['helena']
  for token,ref in [('Júlio','julio'),('Dedé','dede-inventor'),('Debinha','debinha-crianca')]:
   if token in text or token in action:cast.append(ref)
  # Um plano por mudança de foco. As falas continuam integrais no arquivo de origem.
  cuts=sorted(set([0,len(cues)//3,len(cues)*2//3,len(cues)-1]))
  plans=[];events=[]
  for j,i in enumerate(cuts):
   anchor=cues[i]
   assert anchor in text and text.count(anchor)==1
   last=i==cuts[-1]
   plan='medio-da-professora' if j==0 else 'conjunto' if last else 'detalhe' if j==1 else 'comparacao'
   plans.append(dict(ancora=anchor,plano=plan,alvo='helena' if j==0 else 'exemplo',transicao='corte'))
   pose='apresentar' if j==0 else 'escuta' if last else 'repouso'
   events.append(dict(ancora=anchor,alvo='helena',pose=pose))
   if j==1:events.append(dict(ancora=anchor,alvo='exemplo',mecanismo='troca-de-estado',detalhe=action))
  if folder=='pensar-tambem-se-treina' and cid=='video-a1-abertura':
   shots=[('Eu vou te acompanhar','proximo','helena'),('Imagine uma semana','conjunto','familia'),('recolhendo os pratos','detalhe','agenda'),('no mesmo dia','medio-da-professora','caderno'),('no sábado','medio-da-professora','mesada'),('Talvez você','medio-da-professora','pergunta'),('me mostra onde','detalhe','folha'),('Quando eu falar','medio-da-professora','ciclo'),('Escolher uma ação','detalhe','ciclo'),('Ao longo das','medio-da-professora','plano'),('Você pode começar','medio-da-professora','fim')]
   def exact(token):
    assert text.casefold().count(token.casefold())==1,token
    start=text.casefold().index(token.casefold())
    return text[start:start+len(token)]
   plans=[dict(ancora=exact(a),plano=b,alvo=c,transicao='continuidade') for a,b,c in shots]
   events=[dict(ancora=exact('que pergunta faria'),alvo='helena',pose='escuta',pausaS=2,apos='fim-da-ancora'),dict(ancora=exact('cobri quatro'),alvo='folha',mecanismo='cobrir',detalhe=action),dict(ancora=exact('primeira com calma'),alvo='helena',pose='apontar-d')]
  else:
   for quote in re.findall(r'[^.?!]+\?',text):
    if re.search(r'\b(você faria|sua vez|você escolheria|você responderia|na sua casa|o que você acha)\b',quote,re.I) and text.count(quote.strip())==1:
     events.append(dict(ancora=quote.strip(),alvo='helena',pose='escuta',pausaS=2,apos='fim-da-ancora'))
     break
  clips.append(dict(clipe=cid,aula=n,titulo=title,origem=source(p),hashFala=hashlib.sha256(raw.encode()).hexdigest(),locutor='helena',elenco=cast,cenario='sala' if folder.startswith('pensar') else 'mesa-de-estudo',direcao=action,planos=plans,eventos=sorted(events,key=lambda e:text.index(e['ancora'])),terminaEm='Resultado do exemplo em repouso. Manter disponível a pergunta ou a próxima ação da fala.'))
 write(clips,course,'pais')
parents('computacao',sum(computacao,()))
parents('educacao-financeira',financeira)
parents('apoiar-a-preparacao-matematica',sum(matematica,()))
parents('pensar-tambem-se-treina',thinking)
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
