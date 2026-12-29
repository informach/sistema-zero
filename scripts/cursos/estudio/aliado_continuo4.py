"""Corte da aula 4. Entrada: pasta com unidade.json e três partes verificadas."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

from aliado_continuo import captions, reading_time, stamp, FPS, RATE, SPF, volume, nivel

TITLE = 'Pais - Transformando o vilão em aliado - Aula 4 - Programar é um bicho de sete cabeças'
PARTS = ['blocos', 'passo', 'olhar']
COLORS = ['0x2254AA','0x0D7777','0xDBF1FC','0x162F56']

def revisar_legendas(trechos):
    # Evitar cortes no meio da pergunta, do nome do botão e da expressão "de cada vez".
    juntar={
        'O Júlio ia chegar sem':'O Júlio ia chegar sem a chave\ne ela ia ficar fechada.',
        'Ih,':'Ih, faltou um passo\npra chegar até a pia!',
        'Agora eu vou colocar mais uma casa e levar a':'Agora eu vou colocar mais uma casa\ne levar a pia lá pro fim.',
        'Quantas setas você daria pro robô chegar até':'Quantas setas você daria pro robô\nchegar até a pia agora?',
        'Na prática O robô da cozinha, toque em Ver o':'Na prática “O robô da cozinha”,\ntoque em “Ver o caminho do Dedé”.',
        'Avance um passo de cada':'Avance um passo de cada vez\ne veja onde ele para.',
    }
    ajustar={
        'que ele fez, experimenta perguntar E se a gente':'que ele fez, experimenta\nperguntar “E se a gente',
        'mudar só isso aqui, o que você acha que acontece?':'mudar só isso aqui, o que você\nacha que acontece?”',
        'Na prática desta aula, abra a Pista do Dedé':'Na prática desta aula,\nabra a “Pista do Dedé”',
        'Até onde ele foi do jeito que você queria?':'“Até onde ele foi\ndo jeito que você queria?”',
        '[Dedé] Aí, pegou! Vai, pai! Olha lá, abriu!':'[Dedé] Aí, pegou! Vai, pai!\nOlha lá, abriu!',
        'É bem nessa hora que a gente fica com vontade':'É bem nessa hora que\na gente fica com vontade',
        'Pra sorte do Júlio, por enquanto ele só precisa':'Pra sorte do Júlio,\npor enquanto ele só precisa',
    }
    remover=str.maketrans('','','“”')
    fila=iter(trechos)
    for a,b,frase in fila:
        original=frase.replace('\n',' ')
        saida=ajustar.get(original,frase)
        if original in juntar:
            saida=juntar[original]
            _,b,resto=next(fila)
            original+=' '+resto.replace('\n',' ')
        if saida.replace('\n',' ').translate(remover)!=original.translate(remover):
            raise ValueError(original)
        yield a,b,saida

def main(src, dst):
    meta=json.loads((src/'unidade.json').read_text('utf8'))
    parts=meta['partes']
    if (meta['curso'],meta['aula'],meta['fps'])!=('transformando-o-vilao-em-aliado',4,FPS):
        raise ValueError('Confira a aula.')
    files=[]
    for p, name in zip(parts, PARTS, strict=True):
        file=src/p['pasta']/'aula.mp4'
        if p['id']!=meta['curso']+'/video-a4-'+name or hashlib.sha256(file.read_bytes()).hexdigest()!=p['hash']:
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
        # Helena deixa cinco segundos para a família contar os passos até a pia.
        # O intervalo de três segundos entre partes vem depois desse tempo de escuta.
        if i==1:
            if not 6.22<parts[i]['frames']/FPS-end<7.15:
                raise ValueError('Verifique a pausa de escuta da segunda parte.')
            end+=5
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
    items=list(revisar_legendas(reading_time(cues)))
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
        espera=5 if t==boundaries[1] else 0
        if abs(b-a-3-espera)>.018: raise ValueError((a,b))
        print('Reflexão',espera,'Transição',a+espera,b,round(b-a-espera,4))
    print(video,frames,len(items),frames/FPS,hashlib.sha256(video.read_bytes()).hexdigest())

if __name__=='__main__':
    main(Path(sys.argv[1]),Path(sys.argv[2]))
