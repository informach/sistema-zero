import json,glob,re,sys,os,collections,unicodedata
S=os.path.dirname(os.path.abspath(__file__)); f=sys.argv[1]; e=[]
item={}
for p in sorted(glob.glob(f'{S}/{f}-[0-9].jsonl')):
    for l in open(p,encoding='utf8'): x=json.loads(l); item[x['k']]=x
N=json.load(open(f'{S}/../../../../matematica-olimpica/producao/nomes/{f}.json',encoding='utf8')); tem={t.lower() for t in json.load(open(f'{S}/{f}-ja-existem.json',encoding='utf8'))}
n=lambda s:re.sub(r'[^a-z0-9 ]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()).strip()
for k in item: 
    if k not in N: e.append('falta '+k)
for k in N:
    if k not in item: e.append('chave que não existe '+k)
v=collections.defaultdict(list)
for k,t in N.items():
    v[n(t)].append(k); w=t.split()
    if t.lower() in tem or n(t) in {n(x) for x in tem}: e.append(f'já existe: {t} ({k})')
    if not 2<=len(w)<=6 or len(t)>38: e.append(f'tamanho: {t} ({len(t)}) ({k})')
    if re.search(r'[.!·•]|["“”]|\d+$|: ',t): e.append(f'sinal: {t} ({k})')
    if re.search(r'\b(básico|intermediário|avançado|rodada|encontro|habilidade|exercício|questão|vivi|nível|de novo|outra vez)\b',t.lower()): e.append(f'palavra interna: {t} ({k})')
    if t[:1]!=t[:1].upper() or t!=t.strip() or '  ' in t: e.append(f'escrita: {t} ({k})')
    if re.search(r'\b(a|o) (debinha|dedé|helena|júlio)\b',t.lower()): e.append(f'artigo: {t} ({k})')
    j=item.get(k,{}).get('jogo')
    if j and n(j)==n(t): e.append(f'igual ao lugar do mapa: {t} ({k})')
for a,b in v.items():
    if len(b)>1: e.append(f'repetido: {N[b[0]]} {b}')
q=len(N) or 1
ini=sum(1 for t in N.values() if re.match(r'(O|A|Os|As) ',t)); per=sum(1 for t in N.values() if t.endswith('?'))
if ini>q*.25: e.append(f'{ini} de {q} começam com O/A/Os/As (máximo {q//4})')
if per>q*.2: e.append(f'{per} de {q} são perguntas (máximo {q//5})')
for m in ['mistério','segredo','desafio','enigma','código','missão']:
    c=sum(1 for t in N.values() if m in t.lower())
    if c>3: e.append(f'"{m}" aparece {c} vezes (máximo 3)')
print('\n'.join(e[:80]) or 'OK', '| total', len(N),'de',len(item),'| problemas',len(e))
