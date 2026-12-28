"""Tomadas MCP alinhadas em português para a aula da corrida. Não chama a API."""
from jantar_vozes import cache, root, course, get, put, sha, samples, save, voice
import re

def recortes():
    cortes={}
    for k in range(8):
        nome=f'aliado-pista-{k}'
        m=get(cache/(nome+'.json'))
        nums=get(cache/(nome+'.origem.json'))['linhas']
        w=[(a,b,t) for a,b,t in m['tiers']['words']['entries'] if t and t!='<eps>']
        for j,t in zip(nums,(cache/(nome+'.txt')).read_text('utf8').split('[long pause]'),strict=True):
            n=len(re.findall(r'\w+',re.sub(r'\[.*?\]','',t)))
            a,b=w[0][0],w[n-1][1]
            # A conjunção de "E se você" é breve e vem depois da pausa.
            if j==104:a=31.53
            cortes[j]=(nome,max(0,a-.13),min(m['end'],b+.20))
            w=w[n:]
        assert not w
    return cortes

def main():
    cortes=recortes()
    info=get(cache/('catalogo-pais-'+course+'.json'))
    roteiro=root/'docs/aulas-interativas-tecnico/recursos'/course/'aulas-1-3.txt'
    ids=[i for i,t in enumerate(roteiro.read_text('utf8').splitlines(),1) if 50<=i<=106 and '@' in t]
    for clip in get(root/'art/aulas/direcao'/(course+'.json'))['clipes'][2:6]:
        cid=clip['clipe']
        text=next(r['texto'] for r in info if r['id']==course+'/'+cid)
        guests={e['ancora']:e['alvo'] for e in clip['eventos'] if e.get('pose')=='falando'}
        total=b''; marks={'phones':[],'words':[]}; refs=[]; dialogues=[]; times={}
        for line in text.split('\n\n'):
            i=ids.pop(0)
            speech=re.sub(r'\[.*?\]','',line).strip()
            j=i
            name,a,b=cortes[j]
            pcm,meta=voice(name)
            raw=pcm[samples(a):samples(b)]
            chunks={k:[[round(max(x-a,0),5),round(min(y,b)-a,5),w] for x,y,w in meta['tiers'][k]['entries'] if (k!='words' or w) and x<b and y>a and min(y,b)-max(a,x)>.00001] for k in marks}
            if j==103:
                chunks['words']=[w for w in chunks['words'] if w[2]!='e' or w[0]+a<30.55]
            if j==104:
                chunks['words'][0]=[0,.213,'e']
            words=[w for x,y,w in chunks['words'] if w!='<eps>']
            check=re.findall(r'\w+',speech.lower())
            assert words==check,(j,words,check)
            ref=dict(nome=name,inicio=a,fim=b,sha256=meta['voice'])
            if speech in guests:
                take='aliado-pista-fala-'+str(i)+'-'+sha(raw)[:12]
                save(take,raw,chunks,speech,[ref])
                dialogues.append(dict(ator=guests[speech],fala=speech,tomada=take))
            gap={50:2.12,51:.48,53:.44,54:.34,55:.43,56:.45,57:.35,58:.4,59:.38,60:.23,61:.78,
                 64:2.53,65:.40,66:.49,68:2.55,69:.31,70:.42,71:.27,72:.23,73:.37,74:.68,75:.61,
                 76:.59,77:.52,78:.29,79:.27,82:2.32,83:.46,84:.39,85:.40,86:.31,87:.34,88:.31,
                 89:.26,91:.54,92:.63,93:.22,94:.47,95:.36,96:.57,97:.6,100:2.09,101:.36,
                 102:.37,103:.25,104:.41,106:.57}[j]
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
        print(cid,take,round(len(total)/96000,2))
    assert not ids
if __name__=='__main__':main()
