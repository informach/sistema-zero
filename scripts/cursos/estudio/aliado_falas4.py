"""Tomadas MCP alinhadas em português para a aula do robô. Não chama a API."""
from jantar_vozes import cache, root, course, get, put, sha, samples, save, voice
import re

def ajustar_debinha(meta):
    # Nas duas interjeições, o alinhador colocou o começo da fala na pausa.
    # Remapear os fonemas de cada palavra sobre o áudio ouvido, sem regravar a voz.
    cortes=[(3.34,3.79),(3.82,4.42),(4.59,4.89),(4.91,5.06),(5.08,5.38),
            (5.40,5.49),(5.50,5.93),(5.93,6.10),(6.11,6.78),
            (7.99,8.41),(8.43,9.12),(9.25,9.78),(9.80,10.34)]
    words=meta['tiers']['words']['entries']
    phones=meta['tiers']['phones']['entries']
    for k,key in [('words','<eps>'),('phones','sil')]:
        out=[x for x in meta['tiers'][k]['entries'] if x[1]<=1.65]
        for (a,b,t),(x,y) in zip([w for w in words if w[0]>3 and w[2]!='<eps>'],cortes,strict=True):
            if x>out[-1][1]:out.append([out[-1][1],x,key])
            if k=='words':
                out.append([x,y,t])
            else:
                def marco(n):return round(x+(n-a)*(y-x)/(b-a),5)
                out.extend([[marco(l),marco(r),p] for l,r,p in phones if l>=a and r<=b])
        out.append([out[-1][1],meta['end'],key])
        meta['tiers'][k]['entries']=out

def recortes():
    cortes={}
    for k in range(7):
        nome=f'aliado-blocos-{k}'
        m=get(cache/(nome+'.json'))
        if k==2:ajustar_debinha(m)
        nums=get(cache/(nome+'.origem.json'))['linhas']
        w=[(a,b,t) for a,b,t in m['tiers']['words']['entries'] if t and t!='<eps>']
        for j,t in zip(nums,(cache/(nome+'.txt')).read_text('utf8').split('[long pause]'),strict=True):
            n=len(re.findall(r'\w+',re.sub(r'\[.*?\]','',t)))
            a,b=w[0][0],w[n-1][1]
            cortes[j]=(nome,max(0,a-.13),min(m['end'],b+.20))
            w=w[n:]
        assert not w
    return cortes

def main():
    cortes=recortes()
    info=get(cache/('catalogo-pais-'+course+'.json'))
    roteiro=root/'docs/aulas-interativas-tecnico/recursos'/course/'aulas-4-5.txt'
    ids=[i for i,t in enumerate(roteiro.read_text('utf8').splitlines(),1) if 4<=i<=53 and '@' in t]
    for clip in get(root/'art/aulas/direcao'/(course+'.json'))['clipes'][9:12]:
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
            if j==30:ajustar_debinha(meta)
            raw=pcm[samples(a):samples(b)]
            chunks={k:[[round(max(x-a,0),5),round(min(y,b)-a,5),w] for x,y,w in meta['tiers'][k]['entries'] if (k!='words' or w) and x<b and y>a and min(y,b)-max(a,x)>.00001] for k in marks}
            words=[w for x,y,w in chunks['words'] if w!='<eps>']
            check=re.findall(r'\w+',speech.lower())
            assert words==check,(j,words,check)
            ref=dict(nome=name,inicio=a,fim=b,sha256=meta['voice'])
            if speech in guests:
                take='aliado-blocos-fala-'+str(i)+'-'+sha(raw)[:12]
                save(take,raw,chunks,speech,[ref])
                dialogues.append(dict(ator=guests[speech],fala=speech,tomada=take))
            gap={4:2.14,5:.50,6:.61,8:.36,9:.27,10:.55,11:.42,12:.37,14:2.6,15:.58,16:.51,17:.91,
                 18:.68,19:.44,20:.44,21:.18,22:.55,23:.38,24:.37,25:.62,26:.42,
                 29:2.11,30:.26,31:.54,32:.57,33:.41,34:.36,35:.24,36:.47,37:.48,
                 40:2.11,41:.45,42:.17,44:2.37,46:2.37,47:.51,48:.59,49:.48,50:.45,51:2.13,53:.51}[j]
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
