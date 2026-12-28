"""Monta a cópia de exibição da aula 1, com uma pausa de 3 s e legendas opcionais.

python -B scripts/cursos/estudio/aliado_continuo.py PASTA_DA_UNIDADE DIRETORIO_DE_ENTREGA
"""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

from jantar_jogada_continua import nivel, stamp, volume

TITLE = "Pais - Transformando o vilão em aliado - Aula 1 - O vilão que não dá pra tirar"
FPS = 30
RATE = 48000
SPF = RATE // FPS


def ms(value):
    h, m, s = value.split(':')
    return (int(h) * 60 + int(m)) * 60000 + round(float(s) * 1000)


def lines(text):
    if len(text) <= 36:
        return text
    avoid = set('a o as os de da do dos das um uma no na em e se pra que com'.split())
    def cost(i):
        penalty = 10 if text[:i].split()[-1].lower() in avoid else 0
        return abs(len(text) - 2 * i - 1) + penalty - 5 * (text[i-1] in ',.!?')
    cut = min((i for i, char in enumerate(text) if char == ' ' and
               max(i, len(text)-i-1) <= 38), key=cost)
    return text[:cut] + '\n' + text[cut+1:]


def captions(folder, offset):
    source = (folder / 'legendas.vtt').read_text('utf-8-sig')
    groups = re.findall(r'([\d:.]+) --> ([\d:.]+)\n([^\n]+)', source)
    if not groups or len(groups) != source.count(' --> '):
        raise ValueError('Confira a fonte das legendas.')
    for a, b, text in groups:
        text = text.replace('[julio]', '[Júlio]').replace('vezes Como é', 'vezes. Como é')
        yield ms(a) + offset, ms(b) + offset, text


def reading_time(cues):
    # Uma identificação por turno. Não avançar sobre a resposta do outro personagem.
    grouped = []
    for begin, end, raw in cues:
        text = raw.replace('\n', ' ')
        speaker = re.match(r'^\[[^]]+\] ', text)
        if grouped and speaker:
            tag = speaker[0]
            start, last, prev = grouped[-1]
            merged = prev + ' ' + text[len(tag):]
            if prev.startswith(tag) and begin-last <= 450 and len(merged) <= 71:
                grouped[-1] = start, end, merged
                continue
        grouped.append((begin, end, text))
    for i, (begin, end, text) in enumerate(grouped):
        if i+1 < len(grouped):
            space = grouped[i+1][0] - end
            goal = max(1000, round(len(text)*1000/17))
            end += max(0, min(space-40, goal-(end-begin), 550))
        yield begin, end, lines(text)


def main(src, dst):
    meta = json.loads((src / 'unidade.json').read_text('utf8'))
    if (meta['curso'], meta['aula'], meta['fps'], [p['frames'] for p in meta['partes']]) != (
            'transformando-o-vilao-em-aliado', 1, FPS, [4560, 5160]):
        raise ValueError('Reveja os pontos de montagem da aula 1 com o vídeo do gato.')
    a, b = [src / p['pasta'] for p in meta['partes']]
    files = [p / 'aula.mp4' for p in (a, b)]
    for file, part in zip(files, meta['partes']):
        if hashlib.sha256(file.read_bytes()).hexdigest() != part['hash']:
            raise ValueError('Versão divergente da unidade.')
    gain1, gain2 = map(nivel, files)
    left = volume(files[0], filt=gain1)[-1][0]
    right = volume(files[1], filt=gain2)[0][1]
    if not (149.05 < left < 149.35 and 3.4 < right < 3.9):
        raise ValueError((left, right))

    # Um segundo com a Helena, dois com o título da comparação. O áudio é cortado em amostras.
    samples = round((left + 3 - right) * RATE)
    cut = round((left + 1) * RATE)
    lead = 33
    end = round(cut / SPF)
    start2 = end - round(samples / SPF)
    freeze = round((left + .35) * FPS)
    hold = round(169.60 * FPS)
    pad = 25
    total = end - lead + hold - start2 + pad
    offset = -lead * 1000 // FPS
    cues = [*captions(a, offset), *captions(b, offset + round(samples / 48))]
    cues = list(reading_time(cues))
    prev = 0
    for begin, finish, text in cues:
        if not prev <= begin < finish <= total * 1000 / FPS:
            raise ValueError((begin, finish, text))
        prev = finish
    dst.mkdir(parents=True, exist_ok=True)
    video = dst / (TITLE + '.mp4')
    vtt = dst / (TITLE + '.pt-BR.vtt')
    vtt.write_text('WEBVTT\n\n' + ''.join(f'{stamp(u)} --> {stamp(v)}\n{t}\n\n'
                                        for u, v, t in cues), encoding='utf8')
    # Segura a última pose antes de a sala esvaziar. Suprime só a repetição do suspiro do Júlio.
    fc = (
        f'[0:v]trim=start_frame={lead}:end_frame={freeze},setpts=PTS-STARTPTS,'
        f'tpad=stop_mode=clone:stop={end-freeze},fade=t=out:s={end-lead-10}:n=10:color=0x2254AA[v0];'
        f'[1:v]trim=start_frame={start2}:end_frame={hold},setpts=PTS-STARTPTS,'
        f'tpad=stop_mode=clone:stop={pad},fade=t=in:s=0:n=8:color=0x2254AA,'
        f'fade=t=out:s={hold-start2+pad-19}:n=18:color=0x162F56[v1];'
        '[v0][v1]concat=n=2:v=1:a=0[v];'
        f"[0:a]aresample={RATE},{gain1},volume=0:enable='between(t,30.80,31.55)',"
        f'atrim=start_sample={lead*SPF}:end_sample={cut},asetpts=PTS-STARTPTS[a0];'
        f'[1:a]aresample={RATE},{gain2},atrim=start_sample={cut-samples},asetpts=PTS-STARTPTS[a1];'
        f'[a0][a1]concat=n=2:v=0:a=1,apad,atrim=end_sample={total*SPF}[a]')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', files[0], '-i', files[1], '-i', vtt,
                    '-filter_complex', fc, '-map', '[v]', '-map', '[a]', '-map', '2:s:0',
                    '-c:v', 'libx264', '-threads', '5', '-preset', 'veryfast', '-crf', '15',
                    '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ar', str(RATE),
                    '-c:s', 'mov_text', '-disposition:s:0', '0', '-metadata:s:s:0', 'language=por',
                    '-metadata:s:a:0', 'language=por', '-metadata:s:s:0', 'handler_name=Português (Brasil)',
                    '-metadata', 'title=' + TITLE, '-movflags', '+faststart', video], check=True)
    info = json.loads(subprocess.check_output(
        ['ffprobe', '-v', 'error', '-show_streams', '-of', 'json', video]))
    v, audio, sub = info['streams']
    if (v['width'], v['height'], v['r_frame_rate'], int(v['nb_frames']), audio['sample_rate'],
            sub['codec_name']) != (1920, 1080, '30/1', total, '48000', 'mov_text'):
        raise ValueError('Formato divergente.')
    edge = (end-lead) / FPS
    silence = next((p, q) for p, q in volume(video, length=total/FPS) if p < edge < q)
    if abs(silence[1]-silence[0]-3) > .02:
        raise ValueError(silence)
    print(video, total, total / FPS, len(cues), edge, silence, silence[1]-silence[0])


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
