"""Envio do design system. CONVERSA=<conversa.jsonl> python gen/envio-ds.py : guarda os ids das artes novas em gen/blobs.json e, comparando com o
   último list_files, lista os arquivos que mudaram (para o publish_files) e os que saíram (remove). Rode node gen/ds.mjs entre as duas vezes."""
import glob, hashlib, json, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/'); R = AQUI + '/../'; sys.argv = [sys.argv[0], 'nada']
exec(open(R + '../faixas-no-padrao-2026-12-24/gen/envio.py', encoding='utf8').read().replace("os.path.dirname(os.path.abspath(__file__)).replace('\\\\', '/')", "R + '../faixas-no-padrao-2026-12-24/gen'"), g := {'__file__': __file__, 'R': R})
slug = g['CAN']['design-system']; por = {g['sha'](p): n for n, p in g['ARTES'].items() if not n.startswith('pag-')}
fb = AQUI + '/blobs.json'; B = json.load(open(fb, encoding='utf8')); la = {}; novos = 0; velho = 0
for nome, ent, r in g['conversa']():
    if nome.endswith('upload_asset') and ent.get('slug') == slug:
        for a in r.get('assets', []):
            n = por.get(a.get('source_sha256')) or por.get(a.get('sha256'))
            if n and B.get(n) != a['opaque_id']: B[n] = a['opaque_id']; novos += 1
    if nome.endswith('list_files') and r.get('slug') == slug: la = {x['path']: x.get('sha256') for x in r['files'] if not x.get('of_type')}
    if nome.endswith('list_files') and r.get('slug') == slug: velho = 0
    if nome.endswith('publish_files') and ent.get('slug') == slug and r.get('version'): velho = 1
json.dump(B, open(fb, 'w', encoding='utf8', newline='\n'), indent=1); print('artes novas:', novos, '| CHAME list_files: houve envio depois da última lista' if velho else '')
S = os.path.abspath(R + 'design-system').replace('\\', '/') + '/'; aqui = [p.replace('\\', '/')[len(S):] for p in glob.glob(S + 'project/**/*', recursive=True) if os.path.isfile(p)]
mud = [p for p in aqui if la.get(p) != g['sha'](S + p)]; mud.sort(key=lambda p: p.endswith('design-system.json'))
print(len(mud), 'para enviar'); print(json.dumps([{'as': p, 'path': S + p} for p in mud])); print('tirar', json.dumps([p for p in la if p.startswith('project/') and p not in aqui]))
