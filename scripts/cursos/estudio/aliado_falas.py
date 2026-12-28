"""Tomadas MCP alinhadas em português para a aula do gato. Não chama a API."""
from jantar_vozes import cache, root, course, get, put, sha, samples, save, voice
import re

def recortes():
    cortes={0:('voz-b8ba0ed268dc01477f7a4ced',0,5.64)}
    for k in range(4):
        nome=f'aliado-gato-{k}'
        m=get(cache/(nome+'.json'))
        nums=get(cache/(nome+'.origem.json'))['linhas']
        w=[(a,b,t) for a,b,t in m['tiers']['words']['entries'] if t and t!='<eps>']
        for j,t in zip(nums,(cache/(nome+'.txt')).read_text('utf8').split('[long pause]'),strict=True):
            n=len(re.findall(r'\w+',re.sub(r'\[.*?\]','',t)))
            a,b=w[0][0],w[n-1][1]
            # O /e/ de "longe" foi atribuído à linha seguinte. Preservar a vogal completa.
            if j==25:a=103.19
            cortes[j]=(nome,max(0,a-.09),min(m['end'],b+.16))
            if j==7:cortes[j]=(nome,0,2.69)
            w=w[n:]
        assert not w
    return cortes

def main():
    cortes=recortes()
    info=get(cache/('catalogo-pais-'+course+'.json'))
    roteiro=root/'docs/aulas-interativas-tecnico/recursos'/course/'aulas-1-3.txt'
    ids=[i for i,t in enumerate(roteiro.read_text('utf8').splitlines(),1) if i<=45 and '@' in t]
    for clip in get(root/'art/aulas/direcao'/(course+'.json'))['clipes'][:2]:
        cid=clip['clipe']
        text=next(r['texto'] for r in info if r['id']==course+'/'+cid)
        guests={e['ancora']:e['alvo'] for e in clip['eventos'] if e.get('pose')=='falando'}
        total=b''; marks={'phones':[],'words':[]}; refs=[]; dialogues=[]; times={}
        for line in text.split('\n\n'):
            i=ids.pop(0)
            speech=re.sub(r'\[.*?\]','',line).strip()
            for j in ([0,4] if i==4 else [i]):
                name,a,b=cortes[j]
                pcm,meta=voice(name)
                raw=pcm[samples(a):samples(b)]
                chunks={k:[[round(max(x-a,0),5),round(min(y,b)-a,5),w] for x,y,w in meta['tiers'][k]['entries'] if (k!='words' or w) and x<b and y>a and min(y,b)-max(a,x)>.00001] for k in marks}
                if j==24:
                    chunks['words']=[w for w in chunks['words'] if w[0]+a<102.139]
                    chunks['words'][-1][1]=102.2-a
                if j==25:
                    chunks['words'][0][1]=.09
                    chunks['words'][1][0]=.14
                    chunks['words'].insert(1,[.09,.14,'e'])
                words=[w for x,y,w in chunks['words'] if w!='<eps>']
                check=re.findall(r'\w+',speech.lower())
                assert words==(check[:15] if j==0 else check[15:] if j==4 else check),(j,words,check)
                ref=dict(nome=name,inicio=a,fim=b,sha256=meta['voice'])
                if speech in guests:
                    take='aliado-fala-'+str(i)+'-'+sha(raw)[:12]
                    save(take,raw,chunks,speech,[ref])
                    dialogues.append(dict(ator=guests[speech],fala=speech,tomada=take))
                gap={0:.18,4:.19,5:2.23,8:.38,9:.51,13:.37,16:.26,17:1.39,19:2.42,20:.36,21:.27,23:.42,24:.29,25:.32,28:2.15,29:.36,31:.36,33:2.92,34:.29,36:.48,38:.34,39:.30,41:.47,43:3.19,44:.38,45:.45}.get(j,.16)
                at=len(total)/96000
                for k in marks:
                    marks[k].append([at,at+gap,'<eps>' if k=='words' else ''])
                    marks[k].extend([[round(x+at+gap,5),round(y+at+gap,5),w] for x,y,w in chunks[k]])
                total+=bytes(samples(gap))+raw;refs.append(ref)
                times[j]=[round(at+gap,3),round(len(total)/96000,3)]
        assert len(dialogues)==len(guests)
        take='voz-'+sha(('helena\n'+text).encode())[:24]
        total+=bytes(samples(1.18))
        save(take,total,marks,text,refs)
        put(cache/(cid+'-aliado-dialogos.json'),dialogues)
        print(take,len(total)/96000,times)
    assert not ids
if __name__=='__main__':main()
