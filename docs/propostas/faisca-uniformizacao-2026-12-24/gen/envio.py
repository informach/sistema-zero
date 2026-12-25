"""Envio do canvas da Faísca. Lê na conversa os ids das artes e o último list_files, troca nos arquivos prontos e lista o que falta mandar.
   CONVERSA=... python gen/envio.py"""
import glob, hashlib, json, os, re, sys
R = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/..').replace('\\', '/') + '/'; SLUG = '1228a874-623b-4304-9b95-b8bedba0befb'
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
ARTE = {}
for d in (R + '../explorador-plataforma-2026-12-24/assets/', R + 'assets/'):
    for a in os.listdir(d): ARTE[a.rsplit('.', 1)[0]] = d + a
por = {}
for n, p in ARTE.items(): por.setdefault(sha(p), []).append(n)
B = json.load(open(R + 'gen/blobs.json', encoding='utf8')); ped, la, ver = {}, {}, ''
for l in open(os.environ['CONVERSA'], encoding='utf8'):
    if 'claude-artifacts' not in l and 'tool_result' not in l: continue
    try: c = (json.loads(l).get('message') or {}).get('content')
    except Exception: continue
    for b in c if isinstance(c, list) else []:
        if not isinstance(b, dict): continue
        if b.get('type') == 'tool_use': ped[b['id']] = (b['name'], b.get('input') or {})
        elif b.get('type') == 'tool_result':
            nome, ent = ped.get(b.get('tool_use_id'), ('', {}))
            if 'claude-artifacts' not in nome or ent.get('slug') != SLUG: continue
            t = b.get('content'); t = t if isinstance(t, str) else ''.join(x.get('text', '') for x in t or [] if isinstance(x, dict))
            g = re.search(r'saved to:?\s+(\S+\.(?:txt|json))', t)
            if g and os.path.exists(g[1]): t = open(g[1], encoding='utf8').read()
            i = t.find('{"')
            if i < 0: continue
            try: r = json.JSONDecoder().raw_decode(t[i:])[0]
            except Exception: continue
            if nome.endswith('upload_asset'):
                for a in r.get('assets', []):
                    for n in por.get(a.get('source_sha256'), []): B[n] = a['opaque_id']
            if nome.endswith('list_files'): la, ver = {x['path']: x.get('sha256') for x in r['files'] if not x.get('of_type')}, r['version']
open(R + 'gen/blobs.json', 'w', encoding='utf8', newline='\n').write(json.dumps(B, ensure_ascii=False, indent=1) + '\n')
quer, sem = set(json.load(open(R + 'project/canvas.json', encoding='utf8'))['boards']), set()
def troca(m):
    if m[1] in B: return '/_blob/' + B[m[1]]
    if not re.fullmatch(r'[0-9a-f]{32}', m[1]): sem.add(m[1])
    return m[0]
for q in quer:
    t = open(R + 'project/' + q, encoding='utf8', newline='').read(); n = re.sub(r'/_blob/([\w.-]+)', troca, t)
    if n != t: open(R + 'project/' + q, 'w', encoding='utf8', newline='').write(n)
if sem: print('SEM ID', sorted(sem))
mud = [q for q in sorted(quer) + ['canvas.json'] if la.get('project/' + q) != sha(R + 'project/' + q)]
print('no ar', ver, '|', len(quer), 'pranchas,', len(mud), 'para enviar, tirar', [p for p in la if p.startswith('project/') and p[8:] not in quer and p != 'project/canvas.json'])
for i in range(0, len(mud), 90): print(f'--- lote {i // 90 + 1}'); print(json.dumps([{'as': 'project/' + q, 'path': R + 'project/' + q} for q in mud[i:i + 90]], separators=(',', ':')))
