"""Alinhamento local de uma tomada. Usar o ambiente MFA 3.3.7.

    alinha.py TOMADA [SEGUNDOS:PALAVRAS ...] [--soltar]

Quando o alinhamento põe uma palavra dentro da pausa, corte a tomada nas pausas de verdade (`silencedetect` do ffmpeg):
`21.1:39` alinha as 39 primeiras palavras até 21,1 s e o resto dali em diante.

`--soltar` devolve às palavras a fala que o alinhador marcou como silêncio (`solta_fala.py`).
Use em toda tomada nova: sem ele a boca fecha antes de a palavra acabar. Repetir o comando com `--soltar` aproveita o alinhamento já feito.
"""
from pathlib import Path
import atexit, hashlib, json, re, os, shutil, subprocess, sys, unicodedata
from solta_fala import solta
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
cuts=[(float(a),int(b)) for a,b in (c.split(':') for c in sys.argv[2:] if c!='--soltar')]
soltar='--soltar' in sys.argv[2:]
if cuts!=sorted(cuts) or any(not 0<n<len(words) for _,n in cuts):raise ValueError(cuts)
base=text+digest(voice)+digest(ac)+digest(dictionary)+digest(g2p)+(json.dumps(cuts) if cuts else '')
key=hashlib.sha256((base+('soltar' if soltar else '')).encode()).hexdigest()
folder=work/name/key
folder.mkdir(exist_ok=True,parents=True)
# O MFA reescreve command_history.yaml e limpa a pasta de trabalho a cada chamada.
# Duas aulas em paralelo precisam de históricos separados, inclusive para as vozes convidadas.
local=work/'mfa'/key[:16]
local.mkdir(parents=True,exist_ok=True)
# A pasta do MFA guarda só a cópia do modelo desta chamada (110 MB): sai junto com ela, mesmo na falha.
# O resultado que se reaproveita fica em work/NOME/CHAVE.
atexit.register(shutil.rmtree,local,ignore_errors=True)
os.environ.update(MFA_ROOT_DIR=str(local),OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',MKL_NUM_THREADS='1',PYTHONUTF8='1')
result=folder/'aligned.json'
# Soltar a fala é uma conta sobre o alinhamento: o que já foi alinhado não roda de novo.
pronto=work/name/hashlib.sha256(base.encode()).hexdigest()
if soltar and not result.exists() and (pronto/'aligned.json').exists() and (pronto/'voz.wav').exists():
 data=json.loads((pronto/'aligned.json').read_text(encoding='utf8'))
 print('trechos soltos:',solta(data,pronto/'voz.wav'))
 (folder/'tmp.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
 (folder/'tmp.json').replace(result)
if not result.exists():
 audio=folder/'voz.wav'
 run('ffmpeg','-loglevel','error','-y','-i',voice,'-ac','1','-ar','16000',audio)
 (folder/'voz.lab').write_text(' '.join(words),encoding='utf8')
 lines=dictionary.read_text(encoding='utf8').splitlines()
 known={row.split()[0] for row in lines if row}
 missing=sorted(set(words)-known)
 # O G2P remove o algarismo de B3. Preserve o identificador das
 # legendas com a pronúncia de "bê" e "três" no léxico brasileiro.
 extra=[]
 # Coordenadas, coluna e código do binóculo da Estação da Mata.
 for termo,sons in {'b2':'b e d o j s','c3':'s e t ɾ e j s','2':'d o j s','4':'k w a t ɾ u'}.items():
  if termo in missing:
   extra.append(termo+'\t'+sons)
   missing.remove(termo)
 if 'b3' in missing:
  extra.append('b3\tb e t ɾ e j s')
  missing.remove('b3')
 if '3d' in missing:
  # “Três dê” permanece uma unidade na legenda e na marcação de boca.
  extra.append('3d\tt ɾ e j s d e')
  missing.remove('3d')
 if missing:
  oov=folder/'nomes.txt'
  oov.write_text('\n'.join(missing),encoding='utf8')
  run('mfa','g2p',oov,g2p,folder/'novos.dict','--clean','-j','1')
  extra+=(folder/'novos.dict').read_text(encoding='utf8').splitlines()
  if set(missing)-{row.split()[0] for row in extra}:raise ValueError(missing)
 lex=folder/'pt.dict'
 lex.write_text('\n'.join([row.split()[0]+'\t'+' '.join(row.split()[5:]) for row in lines if row and row.split()[0] in words]+extra)+'\n',encoding='utf8')
 def align(sound,script,out):
  cmd=['mfa','align_one',sound,script,lex,ac,out,'--output_format','json','--clean']
  # Uma fala breve e expressiva pode exigir uma busca maior. Só repita
  # esse erro, com o mesmo áudio e texto, sem pedir outra gravação.
  tentativa=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
  log=tentativa.stdout.decode('utf8','replace')
  if tentativa.returncode and 'Could not align the file with the current beam size' in log:
   print('MFA ampliou a busca. Confira a boca e as bordas desta fala:',sound)
   run(*cmd,'--beam','100','--retry_beam','400')
  else:
   if log:print(log,end='')
   tentativa.check_returncode()
  data=json.loads(out.read_text(encoding='utf8'))
  if not data.get('tiers'):raise ValueError('Sem fonemas')
  return data
 if not cuts:align(audio,folder/'voz.lab',folder/'tmp.json')
 else:
  whole=None
  limits=[(0,0),*cuts,(None,len(words))]
  for i,((a,m),(b,n)) in enumerate(zip(limits,limits[1:])):
   part=folder/f'parte{i}.wav'
   run('ffmpeg','-loglevel','error','-y','-i',audio,'-ss',a,*(['-to',b] if b else []),part)
   part.with_suffix('.lab').write_text(' '.join(words[m:n]),encoding='utf8')
   data=align(part,part.with_suffix('.lab'),folder/f'parte{i}.json')
   for tier in data['tiers'].values():
    tier['entries']=[[round(s+a,4),round(e+a,4),*rest] for s,e,*rest in tier['entries'] if e-s>.0005]
   if whole is None:whole=data
   else:
    whole['end']=round(data['end']+a,4)
    for tier_name,tier in data['tiers'].items():whole['tiers'][tier_name]['entries']+=tier['entries']
  (folder/'tmp.json').write_text(json.dumps(whole,ensure_ascii=False),encoding='utf8')
 if soltar:
  data=json.loads((folder/'tmp.json').read_text(encoding='utf8'))
  print('trechos soltos:',solta(data,audio))
  (folder/'tmp.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
 (folder/'tmp.json').replace(result)
data=json.loads(result.read_text(encoding='utf8'))
# No fim exato do áudio, o MFA às vezes inclui uma linha vazia sem duração.
for tier in data['tiers'].values():
 entries=tier['entries']
 if entries and entries[-1][0]==entries[-1][1] and not entries[-1][2]:
  entries.pop()
(work/(name+'.json')).write_text(json.dumps(dict(data,source=key,voice=digest(voice),script=hashlib.sha256(text.encode()).hexdigest()),ensure_ascii=False),encoding='utf8')
print(name,key)
