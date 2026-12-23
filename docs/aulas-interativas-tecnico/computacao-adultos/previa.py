import base64
import json
import subprocess
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]


def render(out, data):
    font = ROOT / 'docs/aulas-interativas-tecnico/matematica-olimpica/assets/fontes/Nunito.woff2'
    engine = ROOT / 'packages/member-shell/src/components/activity-library/games/explorador/oficina-simulador.ts'
    with tempfile.TemporaryDirectory() as tmp:
        entry = Path(tmp)/'oficina.ts'
        # as_posix: no Windows, a barra invertida do caminho viraria escape dentro do import.
        entry.write_text(f"import {{simularOficina}} from '{engine.as_posix()}'; window.simularOficina=simularOficina")
        js = subprocess.check_output(['bun','build',str(entry),'--format=iife','--minify-whitespace'],text=True,encoding='utf-8')
    for lesson in data['lessons']:
        for key in ('first','second'):
            block = lesson[key]
            if block['activity']['type'] == 'html':
                snippet = block['activity']['html'].split('const data=')[1].split(',main=document')[0]
                lesson[key] = dict(**json.loads(snippet),check=block['checkpoint'],hint=block['hints'][0])
            else:
                # A prévia não mostra a história do momento (a fala do vídeo do Realizador); a leitura da
                # aula é o `concept`, escrito para ler.
                lesson[key] = [{**m['interaction'], 'config': {k: v for k, v in m['interaction']['config'].items()
                                                                if k != 'historia'}}
                               for m in block['activity']['momentos']]
    payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    template=(HERE/'curso.html').read_text(encoding='utf-8')
    result=template.replace('__FONT__',base64.b64encode(font.read_bytes()).decode())
    result=result.replace('__ENGINE__',js).replace('__TITLE__',data['title']).replace('__COURSE__',payload)
    (out/'index.html').write_text(result, encoding='utf-8', newline='\n')
