from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
import json,re,shutil
from projeto import BASE
record=json.loads((BASE/'autoria/distribuicao-repositorio.json').read_text(encoding='utf-8'))
files=[Path(p) for p in record['mapping'].values()]
errors=[];links=0
class Links(HTMLParser):
    def __init__(self):super().__init__();self.links=[]
    def handle_starttag(self,tag,attrs):
        self.links.extend(v for k,v in attrs if k in ['href','src'] and v)
for path in files:
    if path.suffix not in ['.html','.md']:continue
    text=path.read_text(encoding='utf-8')
    if path.suffix=='.html':parser=Links();parser.feed(text);refs=parser.links
    else:refs=[m[1] for m in re.finditer(r'\[[^\]]+\]\(([^)]+)\)',text)]
    for ref in refs:
        parts=urlsplit(ref)
        if parts.scheme and parts.scheme!='file':continue
        if not parts.path:continue
        links+=1
        if parts.scheme=='file':errors.append(dict(file=str(path),ref=ref,error='URI absoluta de construcao'));continue
        target=(path.parent/unquote(parts.path)).resolve()
        if not target.exists():errors.append(dict(file=str(path),ref=ref,error='destino ausente'))
for band,folder in record['courses'].items():
    dst=Path(folder)
    for name in ['index.html','apostila.html','apostila.pdf','apostila.docx','roteiros/curso.json','../bibliotecas/educacao-financeira/cartoes-consulta.html']:
        if not (dst/name).is_file():errors.append(dict(profile=band,missing=name))
report=dict(files=len(files),localLinksChecked=links,errors=errors)
(BASE/'autoria/qa-distribuicao.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
common=Path(record['central'])/'_producao'
for name in ['qa-distribuicao.json','qa-html-repositorio.json']:
    if (BASE/'autoria'/name).exists():shutil.copy2(BASE/'autoria'/name,common/name)
print(json.dumps(report,ensure_ascii=False))
if errors:raise SystemExit(1)
