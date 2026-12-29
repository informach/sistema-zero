"""Empacota uma revisão local em pasta nova, sem alterar os projetos de trabalho."""
import hashlib, json, re, shutil, subprocess, sys
from pathlib import Path

root=Path(__file__).resolve().parents[3]
work=root/'.cache/estudio-aulas'
out=Path(sys.argv[1]).resolve()

tools=Path(__file__).parent
def ff(*args):
 subprocess.run(['ffmpeg','-nostdin','-v','error','-n',*map(str,args)],check=True)
def load(file):
 return json.loads(file.read_text(encoding='utf8'))
def write(file,data):
 file.write_text(data,encoding='utf8',newline='\n')
def stamp(s):
 ms=round(s*1000)
 return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02}.{ms%1000:03}'
def seconds(t):
 h,m,s=map(float,t.split(':'))
 return h*3600+m*60+s
def captions(src,offset=0):
 rows=[]
 for line in src.read_text(encoding='utf8').strip().split('\n\n')[1:]:
  times,label=line.split('\n',1)
  t,u=[seconds(v)+offset for v in times.split(' --> ')]
  if rows:
   a,b,c=rows[-1]
   if not (label.startswith('[') or c.startswith('[')) and (b-a<.8 or u-t<.8) and t-b<1 and u-a<5.4 and len(c)+len(label)<75:
    rows[-1]=(a,u,c+' '+label)
    continue
  rows.append((t,u,label))
 return rows
def vtt(rows):
 return 'WEBVTT\n\n'+'\n\n'.join(f'{stamp(t)} --> {stamp(u)}\n{label}' for t,u,label in rows)+'\n'
def validate(file,length):
 streams=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',file]))['streams']
 video,audio=streams
 assert video['codec_name']=='h264' and audio['codec_name']=='aac'
 assert (video['width'],video['height'],video['r_frame_rate'])==(1920,1080,'30/1')
 assert int(video['nb_frames'])==round(length*30)
 assert all(abs(float(s['duration'])-length)<.05 for s in streams)
 print(file.name,video['nb_frames'],video['duration'],audio['duration'])
 return float(video['duration'])

parts={}
lookup="""import {catalog} from './scripts/cursos/estudio/receita'
import {published} from './scripts/cursos/estudio/producao'
import {editable} from './scripts/cursos/estudio/editavel'
const entries=catalog()
const ids={'faisca-1':'computacao-faisca-a01-p01','faisca-2':'computacao-faisca-a01-p02','arquiteto-1':'olitef-arquiteto-fundamentos-a01-p01','pais':'video-a1-abertura'}
const media={}
for(const [id,clip] of Object.entries(ids)){
 const e=entries.find(x=>x.c.clipe===clip)
 const dir=published(e)
 if(!dir)throw Error('Render pendente '+clip)
 media[id]={dir,file:e.file,zip:await editable([e],false,process.argv.at(-1))}
}
media['faisca-1'].aula=await editable(entries.filter(e=>e.curso==='computacao-faisca' && e.c.aula===1),false,process.argv.at(-1))
console.log(JSON.stringify(media))"""
media=json.loads(subprocess.check_output(['bun','-e',lookup,str(work/'revisoes/editaveis')],cwd=root))
out.mkdir(parents=True,exist_ok=False)
for key,entry in media.items():
 src=Path(entry['dir'])
 dest=out/'projetos'/key
 dest.mkdir(parents=True)
 spec=load(src/'origem.json')
 clip=spec['clip']
 shutil.copy2(entry['file'],dest/'direcao.json')
 for f in ('aula.mp4','origem.json','narracao.mp3','voz.mp3','gestos.json','sons.json','pausas.json',clip+'.edisvg'):
  shutil.copy2(src/f,dest/f)
 for turn in load(dest/'direcao.json').get('dialogos',[]):
  for ext in ['.mp3','.txt','.json']:shutil.copy2(work/(turn['tomada']+ext),dest/(turn['tomada']+ext))
 duration=validate(dest/'aula.mp4',spec['duration'])
 write(dest/'legendas.vtt',vtt(captions(src/'legendas.vtt')))
 shutil.copy2(entry['zip'],dest/(clip+'.zip'))
 if 'aula' in entry:shutil.copy2(entry['aula'],out/'projetos/faisca-aula-1.zip')
 parts[key]=dict(folder=dest.relative_to(out).as_posix(),clip=clip,duration=duration)

pilots=[
 dict(name='Faísca',course='Computação',title='Quem vem depois?',scope='Aula 1 · Partes 1 e 2',summary='Helena e as crianças repetem um par com o corpo. O jardim vira céu de noite e o desafio continua com outras figuras.',ids=['faisca-1','faisca-2'],jumps=[[6.3,'O par'],[19.3,'A primeira palma'],[23.8,'Palma e mãos ao alto'],[26.2,'Braços da Debinha'],[38.2,'Tempo para pensar'],[46.7,'Céu da noite']],poster=25.1),
 dict(name='Arquiteto',course='Educação financeira',title='Para que existe dinheiro?',scope='Aula 1 de 14 · O dinheiro e as instituições · Parte 1 de 2',summary='A turma da Debinha precisa imprimir e pendurar fotos. A reserva aumenta de R$ 40 para R$ 55. Que suporte ainda cabe no orçamento? A segunda parte aborda conta, Pix e instituições.',ids=['arquiteto-1'],jumps=[[4.1,'A troca'],[14.1,'Orçamento'],[27.8,'Painel ou varal'],[34,'A reserva muda']],poster=2),
 dict(name='Pais',course='Pensar também se treina',title='Uma semana na nossa casa',scope='Aula 1 · Parte 1 de 3',summary='Helena imagina uma semana com Júlio e os filhos. Dedé, de 12 anos, e Debinha, de 8, contam o que está difícil. A folha de papel ajuda a escolher por onde começar.',ids=['pais'],jumps=[[14,'A família'],[24.4,'Jantar'],[35.5,'Fala do Dedé'],[50,'Fala da Debinha'],[56,'Figurinhas'],[79,'Pergunta aos pais'],[92,'A folha'],[106,'O treino']],poster=34.7)]
for i,p in enumerate(pilots,1):
 name=f'{i:02}-'+['faisca','arquiteto','pais'][i-1]
 video=out/(name+'.mp4')
 paths=[out/parts[k]['folder'] for k in p['ids']]
 if i==1:
  frames=[round(parts[k]['duration']*30) for k in p['ids']]
  filters=';'.join(f'[{j}:v]setpts=PTS-STARTPTS[v{j}];[{j}:a]aresample=48000,apad,atrim=end_sample={n*1600},asetpts=PTS-STARTPTS[a{j}]' for j,n in enumerate(frames))+';[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]'
  ff('-i',paths[0]/'aula.mp4','-i',paths[1]/'aula.mp4','-filter_complex',filters,'-map','[v]','-map','[a]','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-r','30','-c:a','aac','-b:a','160k','-movflags','+faststart',video)
 else: shutil.copy2(paths[0]/'aula.mp4',video)
 ff('-ss',p['poster'],'-i',video,'-frames:v','1','-vf','scale=1280:-2','-q:v','2',out/(name+'.jpg'))
 rows=[];length=0
 for k,path in zip(p['ids'],paths):
  rows.extend(captions(path/'legendas.vtt',length))
  length+=parts[k]['duration']
 p.update(file=name,revision=hashlib.sha256(video.read_bytes()).hexdigest()[:12],duration=validate(video,length),cc=vtt(rows))
 write(out/(name+'.vtt'),p['cc'])
proof=out/'projetos/provas'
proof.mkdir()
subprocess.run(['bun',tools/'figurino.ts',proof],check=True,cwd=root)
for folder,name in [('prototipos','vivi.svg'),('edisvg','vivi.edisvg')]:
 shutil.copy2(root/'art/aulas/flat-2d'/folder/name,proof/name)
shutil.copy2(work/'vivi-voz.mp4',proof/'vivi-voz.mp4')
# Gere a prancha a partir dos quadros de prova do mesmo motor.
roster=[row for row in load(root/'art/aulas/flat-2d/prototipos.json')['assets'] if row['id']!='zappy']
qa=work/'gestos-revisao'
rig=root.parent/'informach-apps/packages/edi-motion/src/acting.ts'
inputs=[rig,tools/'montar.ts',tools/'render.ts',tools/'gestos.ts',*[root/v['path'] for v in roster]]
proofs=[qa/(v['id']+'-poses.png') for v in roster]
proofs.extend(qa/roster[j]['id']/'quadro-107.png' for j in range(0,len(roster),3))
if not all(p.exists() for p in proofs) or min(p.stat().st_mtime_ns for p in proofs)<max(p.stat().st_mtime_ns for p in inputs):
 subprocess.run(['bun',tools/'gestos.ts'],cwd=root,check=True)
if len(set(hashlib.sha256(p.read_bytes()).hexdigest() for p in proofs[:len(roster)]))!=len(roster):
 raise RuntimeError('Confira os personagens repetidos na prancha.')
target=proof/'elenco'
target.mkdir()
for j in range(0,len(roster),3):
 group=roster[j:j+3]
 folder=qa/group[0]['id']
 if not (folder/'quadro-107.png').exists():
  raise RuntimeError('Execute bun scripts/cursos/estudio/gestos.ts')
 for i,actor in enumerate(group):
  name=actor['id']
  shutil.copy2(qa/(name+'-poses.png'),target/(name+'-poses.png'))
  ff('-start_number','83','-i',folder/'quadro-%d.png','-vf',
     f'crop=640:600:{640*i}:60,scale=320:300,tile=25x1','-frames:v','1',target/(name+'-movimento.png'))
write(proof/'gestos.html',(tools/'gestos.html').read_text(encoding='utf8').replace('__ELENCO__',json.dumps([{'id':v['id'],'nome':v['nome']} for v in roster],ensure_ascii=False)))
g=load(out/parts['faisca-1']['folder']/'gestos.json')
t=next(v['quadro'] for v in g if v['pose']=='maos-ao-alto' and v['actor']=='debinha-crianca')
ff('-ss',(t-12)/30,'-i',out/'01-faisca.mp4','-filter_complex',
   '[0:v]split[adult][child];[adult]crop=476:518:0:124[a];[child]crop=476:518:1444:256[b];[a][b]hstack=inputs=2,scale=1428:778,setpts=4*(PTS-STARTPTS)[v]',
   '-map','[v]','-an','-t','5','-r','30','-c:v','libx264','-threads','2','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',proof/'bracos.mp4')
# Compare as mesmas fases do gesto nas duas partes, alinhando pelo quadro do som.
def clap_start(key,actor):
 gestures=load(out/parts[key]['folder']/'gestos.json')
 return (next(g['quadro'] for g in gestures if g['actor']==actor and g['pose']=='palma')-14)/30
ff('-ss',clap_start('faisca-1','debinha-crianca'),'-i',out/'projetos/faisca-1/aula.mp4',
   '-ss',clap_start('faisca-2','dede-crianca'),'-i',out/'projetos/faisca-2/aula.mp4',
   '-filter_complex','[0:v]split[adult][child];[adult]crop=364:430:42:182[a];[child]crop=364:430:1490:300[b];[1:v]crop=364:430:1496:312[c];[a][b][c]hstack=inputs=3,scale=1638:646,setpts=4*(PTS-STARTPTS)[v]',
   '-map','[v]','-an','-t','5','-r','30','-c:v','libx264','-threads','3','-crf','15','-movflags','+faststart',proof/'palmas.mp4')
# Recortes físicos da prova a ¼×, antes, durante e depois do contato.
ff('-i',proof/'palmas.mp4','-vf',
   "select='eq(n,40)+eq(n,56)+eq(n,80)',crop=1638:284:0:264,tile=1x3:padding=8:color=white",
   '-frames:v','1',proof/'palmas.png')
for f in ['realizador.png','realizador.edisvg']:shutil.copy2(work/f,proof/f)
for clip,start in [('faisca-1',15),('pais',33.5)]:
 ff('-ss',start,'-i',out/parts[clip]['folder']/'aula.mp4','-t','20','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-c:a','aac','-movflags','+faststart',proof/(clip+'.mp4'))
 validate(proof/(clip+'.mp4'),20)
courses=[]
for source in sorted((root/'art/aulas/direcao').glob('*.json')):
 doc=load(source)
 courses.append(doc)
 shutil.copy2(source,out/'projetos'/source.name)
groups={}
for row in load(work/'catalogo.json'):
 if 'extra' not in row:continue
 v=row['extra']
 groups.setdefault(v['curso'],{**v,'clipes':[]})['clipes'].extend(v['clipes'])
for key,v in groups.items():
 courses.append(v)
 write(out/'projetos'/(key+'.json'),json.dumps(v,ensure_ascii=False,indent=2))
assert sum(len(c['clipes']) for c in courses)==len(load(work/'catalogo.json'))
data=json.dumps(dict(parts=parts,pilots=pilots,courses=courses),ensure_ascii=False).replace('<','\\u003c')
write(out/'index.html',(tools/'revisao.html').read_text(encoding='utf8').replace('"__DADOS__"',data))
write(out/'projetos/sha256.txt',''.join(hashlib.sha256(f.read_bytes()).hexdigest()+'  '+f.relative_to(out).as_posix()+'\n' for f in sorted(out.rglob('*')) if f.is_file()))
print(out/'index.html')
