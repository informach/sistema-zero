"""Envio dos canvases. A conversa guarda os resultados das ferramentas; daqui saem os ids das artes e a lista do que falta.
   python gen/envio.py ids [faixa]                 lê a conversa e grava gen/blobs/<faixa>.json (nome da arte -> id e sha256; arte que mudou pede envio de novo)
   python gen/envio.py artes <faixa>       lotes de até 25 artes que ainda não têm id
   python gen/envio.py telas <faixa>       troca os nomes pelos ids e lista, em lotes, o que mudou desde o último list_files
   Os endereços ficam em gen/canvases.json: { "explorador": "<slug>", ..., "design-system": "<slug>" }
   No design-system, as artes são as fotos das páginas (pasta paginas/ do padrão)."""
import glob, hashlib, json, os, re, sys
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
AQUI = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/'); R = AQUI + '/../'; PROP = R + '../'
CONVERSA = os.environ.get('CONVERSA', '')
le = lambda p, d=None: json.load(open(p, encoding='utf8')) if os.path.exists(p) else d
CAN = le(AQUI + '/canvases.json', {})
ARTES = {}
for d in ['explorador-plataforma-2026-12-24/assets/', 'faisca-uniformizacao-2026-12-24/assets/', 'faixas-no-padrao-2026-12-24/assets/']:
    for a in sorted(os.listdir(PROP + d)): ARTES[re.sub(r'\.\w+$', '', a)] = os.path.abspath(PROP + d + a)
PAG = PROP + 'padrao-plataforma-2026-12-24/paginas/'
for a in sorted(os.listdir(PAG)) if os.path.isdir(PAG) else []:
    if a.endswith('.webp'): ARTES['pag-' + a[:-5]] = os.path.abspath(PAG + a)
CURTA = os.path.abspath(R + '../../../.cache/c').replace('\\', '/')  # fora do git, com caminho curto
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
ids = lambda f: {n: v['id'] for n, v in le(f'{AQUI}/blobs/{f}.json', {}).items() if n in ARTES and v['sha'] == sha(ARTES[n])}
def usadas(f): return [n for n in ARTES if n.startswith('pag-')] if f == 'design-system' else sorted({n for p in glob.glob(f'{R}out/{f}/project/*.dc.html') for n in re.findall(r'/_blob/([\w.-]+)', open(p, encoding='utf8').read())})
def linhas():
    for a in [CONVERSA] + sorted(glob.glob(CONVERSA[:-6] + '/subagents/*.jsonl'), key=os.path.getmtime): yield from open(a, encoding='utf8')
def conversa():
    pedidos = {}
    for l in linhas():
        if 'claude-artifacts' not in l and 'tool_result' not in l: continue
        try: c = (json.loads(l).get('message') or {}).get('content')
        except Exception: continue
        for b in c if isinstance(c, list) else []:
            if not isinstance(b, dict): continue
            if b.get('type') == 'tool_use': pedidos[b['id']] = (b['name'], b.get('input') or {})
            elif b.get('type') == 'tool_result':
                nome, ent = pedidos.get(b.get('tool_use_id'), ('', {}))
                if 'claude-artifacts' not in nome: continue
                t = b.get('content'); t = t if isinstance(t, str) else ''.join(x.get('text', '') for x in t or [] if isinstance(x, dict))
                g = re.search(r'saved to:?\s+(\S+\.(?:txt|json))', t)
                if g and os.path.exists(g[1]): t = open(g[1], encoding='utf8').read()
                i = t.find('{"')
                if i < 0: continue
                try: yield nome, ent, json.JSONDecoder().raw_decode(t[i:])[0]
                except Exception: pass
cmd = sys.argv[1]
if cmd == 'ids':
    por = {}
    for n in ARTES: por.setdefault(sha(ARTES[n]), []).append(n)
    ach = {f: le(f'{AQUI}/blobs/{f}.json', {}) for f in CAN}; inv = {s: f for f, s in CAN.items()}
    for nome, ent, r in conversa():
        f = inv.get(ent.get('slug'))
        if f and nome.endswith(('upload_asset', 'list_assets')):
            for a in r.get('assets', []):
                for n in por.get(a.get('source_sha256'), []) + por.get(a.get('sha256'), []): ach[f][n] = {'id': a['opaque_id'], 'sha': sha(ARTES[n])}
    os.makedirs(AQUI + '/blobs', exist_ok=True)
    for f, m in ach.items():
        if sys.argv[2:] and f not in sys.argv[2:]: continue  # várias faixas enviam ao mesmo tempo
        json.dump(dict(sorted(m.items())), open(f'{AQUI}/blobs/{f}.json', 'w', encoding='utf8', newline='\n'), indent=0); tem = ids(f); print(f, len(tem), 'artes, faltam', len([n for n in usadas(f) if n not in tem]))
elif cmd == 'artes':
    f = sys.argv[2]; tem = ids(f); fal = [n for n in usadas(f) if n not in tem]
    for n in fal:
        if n not in ARTES: print('SEM ARQUIVO', n)
    for i in range(0, len(fal), 25): print(json.dumps([{'name': os.path.basename(ARTES[n]), 'path': ARTES[n]} for n in fal[i:i + 25]]))
elif cmd == 'telas':
    f = sys.argv[2]; B = ids(f); S = f'{CURTA}/{f[:3]}/'; os.makedirs(S, exist_ok=True); sem = set()
    canvas = le(f'{R}out/{f}/project/canvas.json')
    if sys.argv[3:]:  # só algumas páginas, para uma parte pronta chegar antes ao link
        so = set(sys.argv[3:]); canvas['pages'] = [x for x in canvas['pages'] if x['id'] in so]; canvas['launch']['page'] = canvas['pages'][0]['id']
        for k in ('boards', 'notes'): canvas[k] = {a: b for a, b in canvas[k].items() if b['page'] in so}
        canvas['order'] = [x for x in canvas['order'] if x in canvas['boards']]
    quer = set(canvas['boards'])
    def troca(m):
        if m[1] not in B: sem.add(m[1]); return m[0]
        return '/_blob/' + B[m[1]]
    for p in glob.glob(S + '*'):
        if os.path.basename(p) not in quer: os.remove(p)
    for q in quer:
        t = re.sub(r'/_blob/([\w.-]+)', troca, open(f'{R}out/{f}/project/{q}', encoding='utf8').read()); open(S + q, 'w', encoding='utf8', newline='\n').write(t)
    open(S + 'canvas.json', 'w', encoding='utf8', newline='\n').write(json.dumps(canvas, ensure_ascii=False))
    if sem: print('SEM ID', sorted(sem))
    la = {}
    for nome, ent, r in conversa():
        if nome.endswith('list_files') and r.get('slug') == CAN.get(f): la = {x['path']: x.get('sha256') for x in r['files'] if not x.get('of_type')}
    # Medida nova da régua que a prancha não usa não muda o desenho: essas não precisam ir de novo.
    def igual(q):
        x = open(S + q, encoding='utf8', newline='').read()
        for m in re.findall(r'--fx-espera:[^;]+;', x):
            if 'var(--fx-espera' not in x: x = x.replace(m, '')
        return la.get('project/' + q) in (sha(S + q), hashlib.sha256(x.encode('utf8')).hexdigest())
    mud = [q for q in sorted(quer) + ['canvas.json'] if not igual(q)]
    some = [p for p in la if p.startswith('project/') and p[8:] not in quer and p != 'project/canvas.json']
    print(f, len(quer), 'pranchas,', len(mud), 'para enviar, tirar', some)
    for i in range(0, len(mud), 90): print(f'--- lote {i // 90 + 1}'); print(json.dumps([{'as': 'project/' + q, 'path': S + q} for q in mud[i:i + 90]], separators=(',', ':')))
