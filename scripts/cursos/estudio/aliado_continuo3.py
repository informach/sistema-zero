"""Corte da aula 3. Entrada: pasta com unidade.json e três partes verificadas."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

from aliado_continuo import captions, reading_time, stamp, FPS, RATE, SPF, volume, nivel

TITLE = 'Pais - Transformando o vilão em aliado - Aula 3 - De onde veio essa ideia e por onde começar'
PARTS = ['historia', 'reconhece', 'mundo']
COLORS = ['0x2254AA','0x0D7777','0x2254AA','0x162F56']

def main(src, dst):
    meta=json.loads((src/'unidade.json').read_text('utf8'))
    parts=meta['partes']
    if (meta['curso'],meta['aula'],meta['fps'])!=('transformando-o-vilao-em-aliado',3,FPS):
        raise ValueError('Confira a aula.')
    files=[]
    for p, name in zip(parts, PARTS, strict=True):
        file=src/p['pasta']/'aula.mp4'
        if p['id']!=meta['curso']+'/video-a3-'+name or hashlib.sha256(file.read_bytes()).hexdigest()!=p['hash']:
            raise ValueError(p)
        files.append(file)
    args=['ffmpeg','-hide_banner','-v','error','-nostdin','-y']
    video=dst/(TITLE+'.mp4')
    subs=dst/(TITLE+'.pt-BR.vtt')
    dst.mkdir(parents=True,exist_ok=True)
    chains=[]; boundaries=[]; cues=[]; frames=0
    # Os cortes de áudio são medidos em amostras. As cartelas ficam visíveis por cerca de 2,15 s.
    for i,file in enumerate(files):
        args.extend(['-i',file])
        gain=nivel(file)
        gaps=volume(file,filt=gain)
        start,end=gaps[0][1],gaps[-1][0]
        # Ao fim da história, Helena deixa seis segundos para recordar uma situação.
        # O intervalo de três segundos entre partes vem depois desse tempo de escuta.
        if i==0:
            if not 7.31<parts[i]['frames']/FPS-end<7.95:
                raise ValueError('Verifique a pausa de escuta da primeira parte.')
            end+=6
        elif not 2.5<parts[i]['frames']/FPS-end<3.1:
            raise ValueError('Confira a margem do fim de '+str(file))
        if not 3.2<start<4.6:
            raise ValueError('Confira as margens de '+str(file))
        lead=round((start-2.15)*FPS)
        first=round(start*RATE)-(RATE*3-lag) if i else lead*SPF
        if i:boundaries.append((frames*SPF-lag)/RATE)
        finish=round((end+(.85 if i<2 else 1.34))*FPS)
        still=round((end+.40)*FPS)
        length=finish-lead
        final_sample=first+length*SPF
        lag=final_sample-round(end*RATE)
        if not .74*RATE<lag<1.55*RATE or abs(first-lead*SPF)>SPF:
            raise ValueError('Margens de transição incompatíveis.')
        cues.extend(captions(file.parent,round((frames*SPF-first)/48)))
        n=10 if i<2 else 21
        chains.append(f'[{i}:v]trim=start_frame={lead}:end_frame={still},setpts=PTS-STARTPTS,'
                      f'tpad=stop_mode=clone:stop={finish-still},fade=t=in:s=0:n=6:color={COLORS[i]},'
                      f'fade=t=out:s={length-n-1}:n={n}:color={COLORS[i+1]}[v{i}]')
        chains.append(f'[{i}:a]aresample={RATE},{gain},atrim=start_sample={first}:end_sample={final_sample},'
                      f'asetpts=PTS-STARTPTS[a{i}]')
        print(PARTS[i],round(frames/FPS,3),round((frames*SPF-first)/RATE,5),length,flush=True)
        frames+=length
    for k in ['v','a']:
        chains.append(''.join(f'[{k}{i}]' for i in range(3))+f'concat=n=3:v={int(k=="v")}:a={int(k=="a")}[{k}]')
    items=list(reading_time(cues))
    prev=0
    for a,b,line in items:
        if not prev<=a<b<=1000*frames/FPS:raise ValueError((prev,a,b,line))
        prev=b
    subs.write_text('WEBVTT\n\n'+''.join(f'{stamp(a)} --> {stamp(b)}\n{line}\n\n' for a,b,line in items),'utf8',newline='\n')
    subprocess.run(args+['-i',subs,'-filter_complex',';'.join(chains),'-map','[v]','-map','[a]','-map','3:s:0',
        '-c:v','libx264','-threads','6','-preset','veryfast','-crf','15','-pix_fmt','yuv420p',
        '-c:a','aac','-b:a','160k','-ar',str(RATE),'-c:s','mov_text','-disposition:s:0','0',
        '-metadata:s:s:0','language=por','-metadata:s:a:0','language=por','-metadata:s:s:0','handler_name=Português (Brasil)',
        '-metadata','title='+TITLE+'?','-movflags','+faststart',video],check=True)
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',video]))
    v,au,sub=info['streams']
    if (v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']),au['sample_rate'],sub['codec_name'])!=(1920,1080,'30/1',frames,'48000','mov_text'):
        raise ValueError('Formato divergente')
    gaps=volume(video,length=frames/FPS)
    for t in boundaries:
        a,b=next((a,b) for a,b in gaps if a<t+1<b)
        espera=6 if t==boundaries[0] else 0
        if abs(b-a-3-espera)>.018: raise ValueError((a,b))
        print('Reflexão',espera,'Transição',a+espera,b,round(b-a-espera,4))
    print(video,frames,len(items),frames/FPS,hashlib.sha256(video.read_bytes()).hexdigest())

if __name__=='__main__':
    main(Path(sys.argv[1]),Path(sys.argv[2]))
