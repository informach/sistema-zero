"""Gera a guia de montagem a partir das tomadas reais, sem pedir voz na montagem."""
from pathlib import Path
import json,hashlib,re,subprocess
from functools import lru_cache
root=Path(__file__).resolve().parents[3]
cache=root/'.cache/estudio-aulas'
course='transformando-o-vilao-em-aliado'
get=lambda f:json.loads(f.read_text('utf8'))
put=lambda f,obj:f.write_text(json.dumps(obj,ensure_ascii=False,indent=2) if not isinstance(obj,str) else obj,encoding='utf8',newline='\n')
sha=lambda b:hashlib.sha256(b).hexdigest()
def run(*args,pcm=None):
 return subprocess.run(['ffmpeg','-hide_banner','-nostats',*args],input=pcm,stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True)
def samples(s):return round(48000*s)*2
@lru_cache(None)
def voice(name):
 f=cache/name
 meta=get(f.with_suffix('.json'))
 file=f.with_suffix('.mp3')
 assert sha(file.read_bytes())==meta['voice']
 measure=run('-i',file,'-af','ebur128=framelog=verbose','-f','null','-').stderr.decode(errors='ignore')
 lu=float(re.search(r'\bI:\s*(-?[\d.]+) LUFS',measure)[1])
 gain=-19-lu
 pcm=run('-i',file,'-af',f'volume={gain:.2f}dB,alimiter=limit=0.74:attack=5:release=75:level=0:latency=1','-ac','1','-ar','48000','-f','s16le','-').stdout
 return pcm,meta
def save(name,pcm,tiers,script,refs):
 f=cache/name
 audio=f.with_suffix('.mp3')
 if not audio.exists():
  run('-v','error','-n','-f','s16le','-ar','48000','-ac','1','-i','-','-b:a','192k',audio,pcm=pcm)
 elif get(f.with_suffix('.origem.json'))['pcm']!=sha(pcm):
  raise ValueError('Preserve a tomada original. Confira a revisão de '+name)
 digest=sha(audio.read_bytes())
 put(f.with_suffix('.txt'),script)
 put(f.with_suffix('.json'),dict(start=0,end=len(pcm)/96000,tiers={k:dict(type='IntervalTier',entries=v) for k,v in tiers.items()},source=sha(pcm),voice=digest,script=sha(script.encode())))
 put(f.with_suffix('.origem.json'),dict(fontes=refs,pcm=sha(pcm),sha256Audio=digest,sha256Texto=sha(script.encode())))
def recortes():
 # Em cada lote o intervalo silencioso entre falas é só uma margem de edição.
 src={}
 for i,group in enumerate([[9,11,12,23,25,27,28,31,34,37,44],[3,4,6,13,16,18,20,21,29,32,35,42],[2,5,17,19,26,30,33,36,38,40,43,45],[22],[1,25,37,39]]):
  name='vilao-dialogos-'+str(i)
  pcm,raw=voice(name)
  labels=(cache/(name+'.txt')).read_text('utf8').split('[long pause]')
  w=[(a,b,t) for a,b,t in raw['tiers']['words']['entries'] if t!='<eps>']
  for idx,label in zip(group,labels,strict=True):
   n=len(re.findall(r'\w+',re.sub(r'\[.*?\]','',label)))
   a,b=w[0][0],w[n-1][1]
   w=w[n:]
   src[idx]=(name,max(0,a-.095),min(len(pcm)/96000,b+.115))
  assert not w
 src[2]=('vilao-dialogos-2',0,2.83)
 src[5]=('vilao-dialogos-2',3.79,6.51)
 src[25]=('vilao-dialogos-4',14.17,34.66)
 for i,marks in enumerate([{0:(0,13.87),8:(44.18,47.02),10:(55.80,59.12),14:(75.5,78.24)},{15:(0,3.83),41:(103.26,115.08),46:(131.68,152.65),47:(152.81,163.13),48:(163.15,170.96)},{7:(0,2.32)},{24:(0,3.76)}]):
  for k,(a,b) in marks.items():src[k]=(["voz-b8ba0ed268dc01477f7a4ced","voz-f1e4fabf8184e57b48bb25aa","fala-dede-inventor-vilao-1-v2","fala-zappy-vilao-1-v2"][i],a,b)
 return src
def main():
 clips=get(root/'art/aulas/direcao'/(course+'.json'))['clipes']
 if 'jantar' not in json.dumps(clips[:2]).lower():
  raise SystemExit('Estas tomadas pertencem ao piloto do jantar. A edição atual usa outro roteiro.')
 src=recortes()
 info=get(cache/('catalogo-pais-'+course+'.json'))
 lines=0
 for clip in clips[:2]:
  uid=clip['clipe']
  text=next(r['texto'] for r in info if r['id']==course+'/'+uid)
  guests={e['ancora']:e['alvo'] for e in clip['eventos'] if e.get('pose')=='falando'}
  whole=b''; marks={'phones':[],'words':[]}; cuts=[]; refs=[]
  for line in text.split('\n\n'):
   i=lines;lines+=1
   speech=re.sub(r'\[.*?\]','',line).strip()
   name,a,b=src[i]
   pcm,meta=voice(name)
   raw=pcm[samples(a):samples(b)]
   part={}
   for k in marks:
    part[k]=[[round(max(0,x-a),5),round(min(y,b)-a,5),w] for x,y,w in meta['tiers'][k]['entries'] if x<b and y>a and min(y,b)-max(a,x)>.0001]
   words=[t for x,y,t in part['words'] if t!='<eps>']
   assert words==re.findall(r'\w+',speech.lower()),(i,words,speech)
   ref=dict(nome=name,inicio=a,fim=b,sha256=meta['voice'])
   if speech in guests:
    take='jogada-'+str(i)+'-'+sha(raw)[:12]
    save(take,raw,part,speech,[ref])
    cuts.append(dict(ator=guests[speech],fala=speech,tomada=take))
   # Reservar tempo para ler a mudança de cena, para o aviso e para ver o chute.
   gap={1:.47,4:1.12,9:.74,21:1.89,22:.62,23:.68,25:.69,26:1.83,29:.47,31:.58,33:.47,37:.65,40:.67,41:.88,46:1.12}.get(i,.24 if whole else 0)
   dt=len(whole)/96000
   if gap:
    for k in marks:marks[k].append([dt,dt+gap,'<eps>' if k=='words' else ''])
    whole+=bytes(samples(gap))
   dt=len(whole)/96000
   for k in marks:marks[k].extend([[round(x+dt,5),round(y+dt,5),w] for x,y,w in part[k]])
   whole+=raw;refs.append(ref)
   print(i,round(dt,2),round(len(whole)/96000,2),speech[:17])
  assert len(cuts)==len(guests)
  take='voz-'+sha(('helena\n'+text).encode())[:24]
  save(take,whole,marks,text,refs)
  put(cache/(uid+'-jogada-dialogos.json'),cuts)
 assert lines==49
if __name__=='__main__':main()
