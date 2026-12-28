"""Tomadas MCP alinhadas em português para a aula da conversa. Não chama a API."""
from jantar_vozes import cache, root, course, get, put, sha, samples, save, voice
import re

def recortes():
    cortes={}
    for k in range(6):
        nome=f'aliado-conversa-{k}'
        m=get(cache/(nome+'.json'))
        nums=get(cache/(nome+'.origem.json'))['linhas']
        w=[(a,b,t) for a,b,t in m['tiers']['words']['entries'] if t and t!='<eps>']
        for j,t in zip(nums,(cache/(nome+'.txt')).read_text('utf8').split('[long pause]'),strict=True):
            n=len(re.findall(r'\w+',re.sub(r'\[.*?\]','',t)))
            a,b=w[0][0],w[n-1][1]
            if j==134:a=76.72  # O "E" de "E tem dia" começa depois do silêncio.
            if j==128:b=.78
            if j==123:a=4.78
            cortes[j]=(nome,max(0,a-.13),min(m['end'],b+.20))
            w=w[n:]
        assert not w
    return cortes

def main():
    cortes=recortes()
    info=get(cache/('catalogo-pais-'+course+'.json'))
    roteiro=root/'docs/aulas-interativas-tecnico/recursos'/course/'aulas-1-3.txt'
    ids=[i for i,t in enumerate(roteiro.read_text('utf8').splitlines(),1) if 111<=i<=159 and '@' in t]
    for clip in get(root/'art/aulas/direcao'/(course+'.json'))['clipes'][6:9]:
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
            if j==133:
                chunks['words']=[v for v in chunks['words'] if v[0]+a<76.009]
                chunks['phones']=[v for v in chunks['phones'] if v[0]+a<76.009]
            if j==134:
                chunks['words'][0]=[0,.13,'<eps>']
                chunks['words'][1][0]=.23
                chunks['words'].insert(1,[.13,.23,'e'])
                chunks['phones']=[[0,.13,'sil'],[.13,.23,'i_S'],[.23,.29,'t_B'],[.29,.38,'ẽ_I'],[.38,.47,'j̃_E']]+[v for v in chunks['phones'] if v[0]>=.36]
            words=[w for x,y,w in chunks['words'] if w!='<eps>']
            check=re.findall(r'\w+',speech.lower())
            assert words==check,(j,words,check)
            ref=dict(nome=name,inicio=a,fim=b,sha256=meta['voice'])
            if speech in guests:
                take='aliado-conversa-fala-'+str(i)+'-'+sha(raw)[:12]
                save(take,raw,chunks,speech,[ref])
                dialogues.append(dict(ator=guests[speech],fala=speech,tomada=take))
            gap={111:2.13,112:.55,114:.71,115:.58,116:.74,
                 119:2.18,120:.57,121:.25,122:.28,123:.21,124:.57,126:.65,127:.4,128:.38,129:.44,130:.47,
                 131:.35,133:2.55,134:.59,135:.47,136:.23,137:.29,
                 140:2.16,141:.47,142:.22,143:.41,144:1.31,145:.21,146:.29,147:.12,148:.15,149:.12,
                 151:.72,152:.57,153:.61,154:.55,155:.44,156:.65,157:.44,159:2.58}[j]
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
