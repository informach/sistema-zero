import json,glob,re,sys,os
S=os.path.dirname(os.path.abspath(__file__)); fora={}
def sol(i):
    s=i.get('solution') or {}
    return (s.get('explanation') or '')[:170]
for f in ['construtor','inventor','arquiteto','visionario','realizador']:
    linhas=[]; tem=[]
    for p in sorted(glob.glob(f'docs/aulas-interativas/{f}/bibliotecas/matematica-olimpica/importacao/*.json')):
        d=json.load(open(p,encoding='utf8')); niv=d['library']['slug'].split('-')[-1]
        for a in d['activities']:
            c=a['content']; t=c['title']
            if re.match(r'(Básico|Intermediário|Avançado) · Desafio \d',t) or 'novo encontro' in t:
                m=re.match(r'Mapa d[oae] \w+ · (\d+) · ([^.?!]+)[.?!]',c.get('startingInstructions') or '')
                i=c['variants'][0]['steps'][0]['workspace'].get('interaction') or {}
                linhas.append({'k':a['key'],'n':niv,'jogo':m.group(2) if m else None,'hoje':t if 'novo' in t else None,'q':re.sub(r'\s+',' ',str(i.get('prompt') or '')),'r':sol(i)})
            else: tem.append(t.split(' · ')[0])
    json.dump(sorted(set(tem)),open(f'{S}/{f}-ja-existem.json','w',encoding='utf8'),ensure_ascii=False)
    n=0
    # partes de até 270, sem partir um jogo do mapa
    partes=[[]]
    for x in linhas:
        if len(partes[-1])>=250 and x['jogo']!=partes[-1][-1]['jogo']: partes.append([])
        partes[-1].append(x)
    for j,pt in enumerate(partes,1):
        with open(f'{S}/{f}-{j}.jsonl','w',encoding='utf8',newline='\n') as o:
            for x in pt: o.write(json.dumps({k:v for k,v in x.items() if v},ensure_ascii=False)+'\n')
        print(f,j,len(pt),os.path.getsize(f'{S}/{f}-{j}.jsonl')//1024,'KB', sum(1 for x in pt if not x['q']),'sem pergunta')
