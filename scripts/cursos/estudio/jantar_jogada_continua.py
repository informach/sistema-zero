"""Versão contínua para assistir. Revisão com a jogada do Dedé e o gol de copos.

Uso: python -B scripts/cursos/estudio/jantar_jogada_continua.py PASTA_DA_UNIDADE DIRETORIO_DE_ENTREGA
"""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

def run(*args):
    return subprocess.run(args, capture_output=True, check=True, encoding='utf8', errors='replace')

def nivel(file):
    log=run('ffmpeg','-hide_banner','-nostats','-i',file,'-vn','-af','ebur128=framelog=verbose','-f','null','-').stderr
    level=float(re.search(r'\bI:\s*(-?[\d.]+) LUFS',log)[1])
    assert -29 < level < -14
    return f'volume={-17-level:.2f}dB,alimiter=limit=0.77:attack=5:release=80:level=0:latency=1'

def volume(file, start=0, length=300, filt='anull'):
    log = run('ffmpeg','-hide_banner','-nostats','-ss',str(start),'-i',file,
              '-t',str(length),'-vn','-af',f'{filt},silencedetect=n=-45dB:d=0.8','-f','null','-').stderr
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
    # O alinhador pode separar um artigo ou completar uma ideia na próxima legenda.
    # Mantenha os instantes externos e ajuste só as fronteiras internas das falas.
    for cue in cues:
        cue[2]=cue[2].replace('[julio]', '[Júlio]')
    def divide(inicio,apos):
        i=next(i for i,c in enumerate(cues) if c[2].startswith(inicio))
        a,b=cues[i:i+2]
        tag=re.match(r'^\[[^]]+\] ',a[2])
        tag=tag[0] if tag else ''
        assert b[2].startswith(tag)
        line=a[2][len(tag):]+' '+b[2][len(tag):]
        pos=line.index(apos+' ')+len(apos)
        t=a[0]+round((b[1]-a[0])*pos/len(line))
        a[1]=b[0]=t
        a[2]=tag+line[:pos]
        b[2]=tag+line[pos+1:]
    if not offset:
        divide('Pra começar,','essa cena')
        divide('Quando o Júlio disse','jogar,')
        divide('Na hora que o Júlio','chamou,')
    else:
        pos=next(i for i,c in enumerate(cues) if c[2]=='O')
        cues[pos-1][1]=cues[pos+1][0]=offset+58350
        cues[pos+1][2]='O '+cues[pos+1][2]
        del cues[pos]
        divide('[Júlio] Quando eu for','macarrão,')
        divide('Pra parar de jogar','o Dedé')
        divide('Se fosse seu filho','perguntaria')
        divide('Os dois deixaram','de lado')
        divide('No videogame, ele','jogando')
        divide('Na mesa, foi','decidiu')
        divide('A gente vai ver','conversa')
        divide('a partir do que','gosta,')
        divide('Na próxima aula,','Debinha')
        divide('Quero ver se','percebe')
        divide('Quando ele te chamar','jogada,')
    for cue in cues:
        line=cue[2]
        if len(line)<=35: continue
        def penalty(i):
            return (abs(len(line)-2*i)
                + (17 if line[:i].split()[-1].lower() in 'e a o as os ao aos na no na nas nos uma um de que do da pra se ou com em pro pelo pela'.split() else 0)
                - (9 if line[i-1] in ',.?!' else 0))
        positions=[i for i,ch in enumerate(line) if ch==' ' and max(i,len(line)-1-i)<=37]
        j=min(positions,key=penalty)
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
    gain1,gain2=map(nivel,files)
    left=volume(files[0],filt=gain1)[-1][0]
    right=volume(files[1],filt=gain2)[0][1]
    if abs(left-86.13)>.35 or abs(right-1.53)>.15:
        raise ValueError('Reconferir os limites com as novas tomadas.')
    end=round(left*30)+45
    start=round(right*30)-45
    lead=30
    tail=41
    total=end-lead-tail+meta['partes'][1]['frames']-start
    # Preservar as sílabas completas. A folga extra é apenas o arredondamento do áudio ao quadro.
    samples=round((left+3-right)*48000)
    cut=round((left+1.5)*48000)
    shift=round(samples/48)
    cues=read_cues(a/'legendas.vtt',0)+read_cues(b/'legendas.vtt',shift)
    for cue in cues:
        cue[0]-=lead*1000//30
        cue[1]-=lead*1000//30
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
    # Sustentar o plano de Helena. Abrir a segunda parte já na cartela.
    freeze=round(left*30)
    card=49
    fc=(f'[0:v]trim=start_frame={lead}:end_frame={freeze},setpts=PTS-STARTPTS,'
        f'tpad=stop_mode=clone:stop={end-freeze},fade=t=out:s={end-lead-13}:n=13:color=0x142e56[v0];'
        f'[1:v]trim=start_frame={card}:end_frame={meta["partes"][1]["frames"]-tail},setpts=PTS-STARTPTS,'
        f'tpad=start_mode=clone:start={card-start},fade=t=in:s=0:n=11:color=0x142e56[v1];'
        '[v0][v1]concat=n=2:v=1:a=0[v];'
        f'[0:a]aresample=48000,{gain1},atrim=start_sample={lead*1600}:end_sample={cut},asetpts=PTS-STARTPTS[a0];'
        f'[1:a]aresample=48000,{gain2},atrim=start_sample={cut-samples},asetpts=PTS-STARTPTS[a1];'
        f'[a0][a1]concat=n=2:v=0:a=1,apad,atrim=end_sample={total*1600}[a]')
    subprocess.run(['ffmpeg','-v','error','-n','-i',files[0],'-i',files[1],'-i',vtt,
        '-filter_complex',fc,'-map','[v]','-map','[a]','-map','2:s:0',
        '-c:v','libx264','-threads','6','-preset','veryfast','-crf','15','-pix_fmt','yuv420p',
        '-c:a','aac','-b:a','160k','-ar','48000','-c:s','mov_text','-disposition:s:0','0',
        '-metadata:s:s:0','language=por','-metadata:s:s:0','handler_name=Português (Brasil)',
        '-metadata:s:a:0','language=por','-metadata','title=Só mais uma partida?',
        '-movflags','+faststart',video],check=True)
    streams=json.loads(run('ffprobe','-v','error','-show_streams','-of','json',video).stdout)['streams']
    v,audio,sub=streams
    if (v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']),audio['sample_rate'],sub['codec_name'])!=(1920,1080,'30/1',total,'48000','mov_text'):
        raise ValueError('Formato divergente')
    edge=(end-lead)/30
    silence=next((p,q) for p,q in volume(video) if p<edge<q)
    if abs(silence[1]-silence[0]-3)>.02 or abs(edge-silence[0]-1.5)>.04:
        raise ValueError(silence)
    print(video,total,len(cues),edge,silence,round(silence[1]-silence[0],4))

if __name__=='__main__':
    main(Path(sys.argv[1]),Path(sys.argv[2]))
