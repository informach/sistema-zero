"""Revisão de fragmentos SVG sem reserializar a arte. Todas as saídas são locais."""
import argparse
import hashlib
import json
import re
import time
from pathlib import Path
from xml.etree import ElementTree as ET

here = Path(__file__).resolve().parent
archive = here.parents[2]/'.cache/estudio-aulas/pecas'
base = here/'prototipos'
lock = here/'pecas-fixas'
actors = [a['id'] for a in json.loads((here/'prototipos.json').read_text(encoding='utf8'))['assets'] if a['id']!='zappy']
def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()

def groups(svg):
    """Limites internos. Atributos do encaixe e da orientação pertencem ao rig."""
    stack, parts = [], {}
    for m in re.finditer(r'<g\b[^>]*>|</g>',svg):
        if m[0]=='</g>':
            key,start,side=stack.pop()
            if key:
                if key in parts: raise ValueError(key)
                parts[key]=(start,m.start())
        elif not m[0].endswith('/>'):
            attrs=dict(re.findall(r'([\w-]+)="([^"]*)"',m[0]))
            side=attrs.get('data-hand-anatomy',stack[-1][2] if stack else None)
            name=attrs.get('data-part')
            key=None
            if name in ('olhos','oculos','sobrancelha-d','sobrancelha-e','cabelo-frente','cabelo-tras','pescoco'): key=name
            if 'data-hand' in attrs:key=attrs['data-hand']+'-'+side
            if 'data-viseme' in attrs:key='boca-'+attrs['data-viseme']
            stack.append((key,m.end(),side))
    if stack: raise ValueError('SVG incompleto')
    return parts

def fragment(svg,key):
    a,b=groups(svg)[key]
    return svg[a:b]

def apply(svg,key,part):
    a,b=groups(svg)[key]
    result=svg[:a]+part+svg[b:]
    ET.fromstring(result)
    if groups(svg).keys()!=groups(result).keys(): raise ValueError('Contrato de peças incompatível')
    return result

def resolve(actor,svg):
    for file in sorted((lock/actor).glob('*.json')):
        data=json.loads(file.read_text(encoding='utf8'))
        original=fragment(svg,file.stem)
        if digest(original) not in [data['origem'],digest(data['svg'])]:
            raise ValueError(f'Revise {actor}/{file.stem} antes de substituir uma peça já fixada')
        svg=apply(svg,file.stem,data['svg'])
    return svg

def store(actor,svg):
    ET.fromstring(svg)
    p=archive/actor/(digest(svg)+'.svg')
    p.parent.mkdir(parents=True,exist_ok=True)
    if not p.exists():p.write_text(svg,encoding='utf8',newline='\n')
    if p.read_text(encoding='utf8')!=svg:raise ValueError('Cópia divergente')
    return p

def proof(svg,key):
    hand=key.split('-')[0] in ('open','present','point','alto','palma')
    if hand or key.startswith('boca-'):
        attr='data-hand' if hand else 'data-viseme'
        chosen=key.split('-')[0 if hand else 1]
        def show(m):
            group=m[0].replace(' style="display:none"','')
            return group if m[1]==chosen else group[:-1]+' style="display:none">'
        svg=re.sub('<g '+attr+'="([^"]+)"[^>]*>',show,svg)
    if hand:
        view='-40 -53 80 108'
        scale='-1' if key.endswith('-e') else '1'
        body=f'<g transform="scale({scale} 1)">{fragment(svg,key)}</g>'
    elif key.startswith('boca-'):
        view='-27 -22 54 44'
        body=fragment(svg,key)
    else:
        view='75 0 330 300'
        body=svg[svg.index('>')+1:svg.rindex('</svg>')]
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}">{body}</svg>'+svg

def compare(actor,version,key,fix=False):
    start=time.monotonic()
    active=(base/(actor+'.svg')).read_text(encoding='utf8')
    store(actor,active)
    if not re.fullmatch('[0-9a-f]{8,64}',version):raise ValueError('Versão inválida')
    paths=list((archive/actor).glob(version+'*.svg'))
    if len(paths)!=1:raise ValueError('Escolha uma versão sem ambiguidade')
    old=paths[0].read_text(encoding='utf8')
    if digest(old)!=paths[0].stem:raise ValueError('Cópia alterada')
    piece=fragment(old,key)
    changed=apply(active,key,piece)
    rest=lambda svg: digest(apply(svg,key,''))
    if rest(changed)!=rest(active):raise ValueError('Outras peças mudaram')
    target=archive/actor/'comparacoes'/f'{key}-{digest(active)[:10]}-{digest(changed)[:10]}'
    target.mkdir(parents=True,exist_ok=True)
    (target/'candidato.svg').write_text(changed,encoding='utf8',newline='\n')
    text=f'''<!doctype html><html lang="pt-BR"><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'">
    <title>{actor} · {key}</title><style>body{{background:#f0f4fc;color:#213653;font:17px Segoe UI;text-align:center}}
    section{{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:auto;max-width:1160px}}
    article{{background:white;border-radius:16px;padding:20px}}svg{{width:50%;height:auto;vertical-align:middle}}</style>
    <h1>{actor} · {key}</h1><p>Encaixe e demais peças idênticos · {rest(active)[:16]}</p>
    <section><article><h2>Atual</h2>{proof(active,key)}</article>
    <article><h2>Prévia da recuperação</h2>{proof(changed,key)}</article></section></html>'''
    (target/'index.html').write_text(text,encoding='utf8')
    if fix:
        path=lock/actor/(key+'.json')
        path.parent.mkdir(parents=True,exist_ok=True)
        with path.open('x',encoding='utf8') as out:
            json.dump(dict(origem=digest(fragment(active,key)),versao=digest(old),svg=piece),out,indent=2)
    print(target/'index.html',round(1000*(time.monotonic()-start)),'ms')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('acao',choices=['arquivar','comparar','fixar'])
    p.add_argument('ator',choices=actors+['todos'])
    p.add_argument('versao',nargs='?')
    p.add_argument('peca',nargs='?')
    args=p.parse_args()
    if args.acao=='arquivar':
        for actor in actors if args.ator=='todos' else [args.ator]:
            print(actor,store(actor,(base/(actor+'.svg')).read_text(encoding='utf8')).stem[:12])
    else:
        if not args.peca or not args.versao or args.ator=='todos':p.error('Informe ator, versão e peça')
        compare(args.ator,args.versao,args.peca,args.acao=='fixar')
