"""Alinhamento local de uma tomada. Usar o ambiente MFA 3.3.7."""
from pathlib import Path
import hashlib, json, re, os, subprocess, sys, unicodedata
root=Path(__file__).resolve().parents[3]
work=root/'.cache/estudio-aulas'
name=sys.argv[1]
if not re.fullmatch(r'[a-z0-9-]+',name): raise ValueError(name)
voice=work/(name+'.mp3')
text=unicodedata.normalize('NFC',(work/(name+'.txt')).read_text(encoding='utf8').strip())
words=re.findall(r'[^\W_]+',re.sub(r'\[[^\]]+\]',' ',text).lower())
def run(*args):
 subprocess.run(list(map(str,args)),check=True)
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
ac=work/'acoustic-portuguese_mfa.zip'
dictionary=work/'dictionary-portuguese_brazil_mfa.dict'
g2p=work/'g2p-portuguese_brazil_mfa.zip'
key=hashlib.sha256((text+digest(voice)+digest(ac)+digest(dictionary)+digest(g2p)).encode()).hexdigest()
folder=work/name/key
folder.mkdir(exist_ok=True,parents=True)
os.environ.update(MFA_ROOT_DIR=str(work/'local'),OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',MKL_NUM_THREADS='1',PYTHONUTF8='1')
result=folder/'aligned.json'
if not result.exists():
 audio=folder/'voz.wav'
 run('ffmpeg','-loglevel','error','-y','-i',voice,'-ac','1','-ar','16000',audio)
 (folder/'voz.lab').write_text(' '.join(words),encoding='utf8')
 lines=dictionary.read_text(encoding='utf8').splitlines()
 known={row.split()[0] for row in lines if row}
 missing=sorted(set(words)-known)
 extra=[]
 if missing:
  oov=folder/'nomes.txt'
  oov.write_text('\n'.join(missing),encoding='utf8')
  run('mfa','g2p',oov,g2p,folder/'novos.dict','--clean','-j','1')
  extra=(folder/'novos.dict').read_text(encoding='utf8').splitlines()
  if set(missing)-{row.split()[0] for row in extra}:raise ValueError(missing)
 lex=folder/'pt.dict'
 lex.write_text('\n'.join([row.split()[0]+'\t'+' '.join(row.split()[5:]) for row in lines if row and row.split()[0] in words]+extra)+'\n',encoding='utf8')
 run('mfa','align_one',audio,folder/'voz.lab',lex,ac,folder/'tmp.json','--output_format','json','--clean')
 data=json.loads((folder/'tmp.json').read_text(encoding='utf8'))
 if not data.get('tiers'):raise ValueError('Sem fonemas')
 (folder/'tmp.json').replace(result)
(work/(name+'.json')).write_text(json.dumps(dict(json.loads(result.read_text(encoding='utf8')),source=key,voice=digest(voice),script=hashlib.sha256(text.encode()).hexdigest()),ensure_ascii=False),encoding='utf8')
print(name,key)
