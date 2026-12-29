"""Versão contínua para assistir. A unidade original guarda a pausa de reflexão completa.

Uso: python -B scripts/cursos/estudio/jantar_continuo.py PASTA_DA_UNIDADE DIRETORIO_DE_ENTREGA
"""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

def run(*args):
    return subprocess.run(args, capture_output=True, check=True, encoding='utf8', errors='replace')

def volume(file, start=0, length=200):
    log = run('ffmpeg','-hide_banner','-nostats','-ss',str(start),'-i',file,
              '-t',str(length),'-vn','-af','silencedetect=n=-45dB:d=0.8','-f','null','-').stderr
    return [(float(a), float(b)) for a,b in re.findall(
        r'silence_start: ([\d.]+).*?silence_end: ([\d.]+)',log,re.S)]

def stamp(ms):
    h,r = divmod(ms,3600000)
    m,r = divmod(r,60000)
    return f'{h:02}:{m:02}:{r//1000:02}.{r%1000:03}'

def read_cues(file,offset):
    def ms(mark):
        h,m,s,k = map(int,re.split('[:.]',mark))
        return ((h*60+m)*60+s)*1000+k+offset
    cues = []
    for a,b,t in re.findall(r'([\d:.]+) --> ([\d:.]+)\n([^\n]+)',file.read_text('utf-8-sig')):
        lo,hi = ms(a),ms(b)
        cues.append([lo,hi,t])
    # Quebras de leitura para esta gravação, em milissegundos da própria parte.
    def regroup(prefix,count,phrases):
        i=next(j for j,cue in enumerate(cues) if cue[2].startswith(prefix))
        original=cues[i:i+count]
        def words(t):
            return re.findall(r'\w+', t.casefold())
        if words(' '.join(row[2] for row in original))!=words(' '.join(t for _,t in phrases)):
            raise ValueError('Confira a legenda de '+prefix)
        begin=original[0][0]
        replacement=[]
        for until,phrase in phrases:
            last=until+offset if until else original[-1][1]
            replacement.append([begin,last,phrase])
            begin=last
        cues[i:i+count]=replacement
    if offset==0:
        regroup('Oi!',2,[(None,'Oi! Eu sou a Helena.')])
        regroup('Na do Dedé',2,[(37100,'Na do Dedé, que tem doze anos,'),(None,'ainda dava pra jogar mais uma.')])
        regroup('E olha quem',4,[(55200,'E olha quem tá sentada à mesa'),(56800,'com o celular na mão.'),(None,'Eu. Vou guardar o meu também.')])
        regroup('Na hora de desligar',2,[(76750,'Na hora de desligar,'),(None,'o que você já falou umas cem vezes aí na sua casa?')])
    else:
        regroup('Eu já cheguei',2,[(4200,'Eu já cheguei do lado do Dedé com a chave na mão,'),(5400,'pronta pra sair,'),(None,'e soltei um “pausa aí rapidinho”.')])
        regroup('Agora, quando',2,[(19210,'Agora, quando a gente tem hora pra sair,'),(None,'eu já aviso antes.')])
        regroup('Com a Debinha',2,[(31900,'Com a Debinha, que tem oito anos,'),(None,'o que me desgasta é ficar indo e voltando.')])
        regroup('Quando eu aparecer',2,[(43920,'Quando eu aparecer com esse prato,'),(45400,'você salva o desenho'),(None,'e vem me ajudar a pôr a mesa, tá?')])
        regroup('Agora, se já',2,[(65600,'Agora, se já deu seis horas,'),(67900,'ele tá bravo e eu tô atrasada,'),(None,'a conversa é bem mais curta.')])
        regroup('Se despede',2,[(73600,'Se despede do pessoal'),(None,'e pega o tênis, que a gente já vai.')])
    for cue in cues:
        line=cue[2]
        if len(line)>35:
            spaces=[m.start() for m in re.finditer(' ',line)]
            j=min(spaces,key=lambda x:abs(len(line)/2-x)-(6 if line[x-1] in ',.?!' else 0))
            cue[2]=line[:j]+'\n'+line[j+1:]
    return cues

def main(src,dst):
    meta=json.loads((src/'unidade.json').read_text('utf8'))
    if (meta['curso'],meta['aula'],meta['fps'],len(meta['partes']))!=('transformando-o-vilao-em-aliado',1,30,2):
        raise ValueError('Use a unidade completa da primeira aula do curso dos pais.')
    a,b=[src/p['pasta'] for p in meta['partes']]
    files=[p/'aula.mp4' for p in (a,b)]
    for file,part in zip(files,meta['partes']):
        if hashlib.sha256(file.read_bytes()).hexdigest()!=part['hash']:
            raise ValueError('Confira a versão da parte.')
    left=volume(files[0])[-1][0]
    right=volume(files[1])[0][1]
    if abs(left-79.60)>.15 or abs(right-1.6)>.15:
        raise ValueError('Reconferir os limites com as novas tomadas.')
    end=round(left*30)+45
    start=round(right*30)-45
    total=end+meta['partes'][1]['frames']-start
    # Preservar as sílabas completas. A folga extra é apenas o arredondamento do áudio ao quadro.
    samples=round((left+3-right)*48000)
    cut=round((left+1.5)*48000)
    shift=round(samples/48)
    cues=read_cues(a/'legendas.vtt',0)+read_cues(b/'legendas.vtt',shift)
    for u,v in zip(cues,cues[1:]):
        if not 0<=u[0]<u[1]<=v[0]<v[1]<=total*1000/30:
            raise ValueError((u,v))
    dst.mkdir(parents=True,exist_ok=True)
    base='Pais - Transformando o vilão em aliado - Aula 1 - Só mais uma partida'
    vtt=dst/(base+'.pt-BR.vtt')
    video=dst/(base+'.mp4')
    if video.exists() or vtt.exists():
        raise FileExistsError('Escolha uma pasta nova para a revisão.')
    vtt.write_text('WEBVTT\n\n'+''.join(f'{stamp(i)} --> {stamp(j)}\n{line}\n\n' for i,j,line in cues),encoding='utf8')
    fc=(f'[0:v]trim=end_frame={end},setpts=PTS-STARTPTS[v0];'
        f'[1:v]trim=start_frame={start},setpts=PTS-STARTPTS[v1];'
        '[v0][v1]concat=n=2:v=1:a=0[v];'
        f'[0:a]aresample=48000,atrim=end_sample={cut},asetpts=PTS-STARTPTS[a0];'
        f'[1:a]aresample=48000,atrim=start_sample={cut-samples},asetpts=PTS-STARTPTS[a1];'
        f'[a0][a1]concat=n=2:v=0:a=1,apad,atrim=end_sample={total*1600}[a]')
    subprocess.run(['ffmpeg','-v','error','-n','-i',files[0],'-i',files[1],'-i',vtt,
        '-filter_complex',fc,'-map','[v]','-map','[a]','-map','2:s:0',
        '-c:v','libx264','-threads','4','-preset','veryfast','-crf','15','-pix_fmt','yuv420p',
        '-c:a','aac','-b:a','160k','-ar','48000','-c:s','mov_text','-disposition:s:0','0',
        '-metadata:s:s:0','language=por','-metadata:s:s:0','handler_name=Português (Brasil)',
        '-metadata:s:a:0','language=por','-metadata','title=Só mais uma partida?',
        '-movflags','+faststart',video],check=True)
    streams=json.loads(run('ffprobe','-v','error','-show_streams','-of','json',video).stdout)['streams']
    v,audio,sub=streams
    if (v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']),audio['sample_rate'],sub['codec_name'])!=(1920,1080,'30/1',total,'48000','mov_text'):
        raise ValueError('Formato divergente')
    edge=end/30
    silence=next((p,q) for p,q in volume(video) if p<edge<q)
    if abs(silence[1]-silence[0]-3)>.02 or abs(edge-silence[0]-1.5)>.04:
        raise ValueError(silence)
    print(video,total,len(cues),edge,silence,round(silence[1]-silence[0],4))

if __name__=='__main__':
    main(Path(sys.argv[1]),Path(sys.argv[2]))
