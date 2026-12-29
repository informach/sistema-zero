"""Índice local para revisar Pulso Verde ou Oficina do Bairro sem servidor ou rede."""

import json
import os
from pathlib import Path
from urllib.parse import quote

BASE = Path.home() / "Videos/Sistema Zero - Estudio SVG"

FAIXA = "Realizador" if os.getenv("EDISVG_SOMENTE_REALIZADOR") == "1" else "Visionário"
COURSE = "computacao-" + FAIXA.lower().replace("á", "a")
VIDEOS = BASE / FAIXA / "Computação"
PROJECTS = BASE / "Projetos" / COURSE
ROOT = Path(__file__).resolve().parents[3]


def relative(file):
    return quote("../../" + file.relative_to(BASE).as_posix())


def catalog():
    clips = json.loads((ROOT / f"art/aulas/direcao/{COURSE}.json").read_bytes())[
        "clipes"
    ]
    for path in sorted(PROJECTS.glob("corte-*.json")):
        n, title, _, frame, _, duration, _, _, name, package = json.loads(
            path.read_bytes()
        )
        video = VIDEOS / name
        edit = BASE / "Editaveis" / COURSE / package
        subs = video.with_suffix(".pt-BR.vtt")
        assert video.is_file() and edit.is_file()
        titles = [c["titulo"] for c in clips if c["aula"] == n]
        assert len(titles) == 2
        yield {
            "n": n,
            "title": title,
            "parts": titles,
            "frame": frame,
            "duration": duration,
            "video": quote(name),
            "zip": relative(edit),
            "vtt": quote(subs.name),
            "captions": subs.read_text(encoding="utf-8-sig"),
        }


def build():
    data = list(catalog())
    if not data:
        raise ValueError("Ainda não há aulas conferidas.")
    payload = json.dumps(data, ensure_ascii=False).replace("<", r"\u003c")
    csv = PROJECTS / f"Cortes - Computacao do {FAIXA}.csv"
    assert csv.is_file()
    template = TEMPLATE
    if FAIXA == "Realizador":
        template = template.replace("Pulso Verde", "Oficina do Bairro").replace("VISIONÁRIO", "REALIZADOR").replace("Visionário", FAIXA)
        icon = template[template.index("<svg "):template.index("</svg>")+6]
        template = template.replace(icon, '''<svg width="52" height="52" viewBox="0 0 56 56" aria-hidden="true">
        <path d="M10 22V46H46V22M17 46V29H26V46M33 30H39V36H33Z" fill="none" stroke="white" stroke-width="3"/>
        <path d="M5 17L11 7H45L51 17Q51 28 40 22Q34 28 28 22Q22 28 16 22Q5 28 5 17" fill="#64e4c5"/>
        </svg>''')
    page = template.replace("@CSV@", relative(csv)).replace("@DATA@", payload)
    (VIDEOS / "index.html").write_text(page, encoding="utf8")


TEMPLATE = """<!doctype html>
<html lang="pt-BR">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pulso Verde • Computação do Visionário</title>
<style>
*{box-sizing:border-box}body{--mint:#70f8bd;--ink:#13254a;--green:#12615d;background:#edf5f1;color:var(--ink);margin:0;font:16px/1.4 system-ui,sans-serif}
button,a{font:inherit;cursor:pointer;color:inherit}button{border:none;background:transparent}a{text-underline-offset:4px}button:focus-visible,a:focus-visible{outline:3px solid #da8435;outline-offset:-3px}
header{background:var(--ink);color:white;border-bottom:4px solid var(--mint)}
header div,main{max-width:1560px;margin:auto;padding:22px 4vw;display:flex;align-items:center;gap:20px}
header small{color:var(--mint);display:block;font-size:13px;font-weight:600}header strong{font-size:25px;letter-spacing:-.7px}
header a{margin-left:auto;font-size:14px}main{align-items:start;display:grid;grid-template-columns:minmax(0,1fr) minmax(310px,31%);gap:28px}
video{aspect-ratio:16/9;width:100%;background:var(--ink);border-radius:15px;display:block}
h1{font-size:clamp(21px,2vw,32px);letter-spacing:-.7px;margin:16px 0 12px;line-height:1.22}
nav,.parts button{background:white;border:1px solid #ccdfdb;border-radius:16px;overflow:hidden}
nav h2{margin:0;padding:16px 17px;background:var(--green);font-size:16px;color:white}
#items{max-height:calc(100vh - 230px);overflow:auto;scrollbar-width:thin}
#items button{width:100%;display:grid;grid-template-columns:auto 1fr auto;align-items:center;text-align:left;gap:12px;font-size:15px;padding:15px;border-bottom:1px solid #ebefef;font-weight:600}
#items b{font-size:13px;font-variant-numeric:tabular-nums;color:var(--green)}#items small{font-size:13px;font-weight:400}
#items button:hover,.parts button:hover{background:#ecfffa}#items [aria-current=true]{background:#c5f9df;box-shadow:inset 4px 0 var(--green)}
.parts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.parts button{padding:13px 16px;text-align:left;font-weight:600}.parts button[aria-pressed=true]{border-color:var(--green);box-shadow:inset 0 0 0 1px var(--green)}
.parts span{display:block;font-size:13px;color:var(--green);margin-bottom:4px}
footer{display:flex;flex-wrap:wrap;gap:12px 22px;font-size:14px;margin-top:19px}
footer span{color:#465977;margin-right:auto}
@media(max-width:860px){main{grid-template-columns:1fr}#items{max-height:none}header svg{display:none}.parts{grid-template-columns:1fr}}
</style>
<header><div><svg width="52" height="52" viewBox="0 0 56 56" aria-hidden="true"><path fill="#70f8bd" d="M28 35Q5 38 5 13Q27 12 28 35M29 28Q28 5 51 5Q53 26 29 28"/><path fill="none" stroke="white" stroke-width="3" d="M28 45V29L41 15M28 35L15 23M10 46H46"/></svg>
<section><small>VISIONÁRIO &nbsp; / &nbsp; COMPUTAÇÃO</small><strong>Pulso Verde</strong></section><a href="@CSV@" download>Cortes para edição ↓</a></div></header>
<main><section>
<video id="movie" controls preload="metadata" playsinline aria-label="Aula de computação"></video>
<h1 id="title"></h1>
<div class="parts"><button id="p1"></button><button id="p2"></button></div>
<footer><span id="cut"></span><a id="movieLink" download>MP4</a><a id="captions" download>Legendas</a><a id="pack" download>Projeto editável ↓</a></footer>
</section><nav aria-label="Aulas"><h2 id="summary"></h2><div id="items"></div></nav></main>
<script>
const list=@DATA@;
const $=id=>document.getElementById(id);
const movie=$('movie'), buttons=[$('p1'),$('p2')];
const pad=value=>String(value).padStart(2,'0');
const clock=value=>pad(Math.floor(value/60))+':'+pad(Math.floor(value%60));
let url,active;
function pick(row,play){
  active=row;
  for(const item of $('items').children)item.setAttribute('aria-current',String(item.value===String(row.n)));
  movie.pause();
  movie.replaceChildren();
  if(url)URL.revokeObjectURL(url);
  movie.src=row.video;
  const track=document.createElement('track');
  track.kind='captions';
  track.label='Português';
  track.srclang='pt-BR';
  url=URL.createObjectURL(new Blob([row.captions],{type:'text/vtt'}));
  track.src=url;
  movie.append(track);
  $('title').textContent=pad(row.n)+'  ·  '+row.title;
  $('movieLink').href=row.video;
  $('captions').href=row.vtt;
  $('pack').href=row.zip;
  $('cut').textContent='Corte em '+clock(row.frame/30)+':'+pad(row.frame%30)+' (30 fps)';
  buttons.forEach((button,i)=>{
    const tag=document.createElement('span');
    tag.textContent='▶  Parte '+(i+1)+'   ·   '+clock(i?row.frame/30:0);
    button.replaceChildren(tag,row.parts[i]);
    button.onclick=()=>{movie.currentTime=i?row.frame/30:0;movie.play()};
  });
  highlight();
  if(play){movie.scrollIntoView({block:'nearest'});movie.play()}
}
function highlight(){
 const second=movie.currentTime>=active.frame/30;
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(Boolean(i)===second)));
}
movie.ontimeupdate=highlight;
$('summary').textContent=list.length+' aulas  ·  '+clock(Math.round(list.reduce((a,r)=>a+r.duration,0)))+' no total';
for(const row of list){
 const button=document.createElement('button'), number=document.createElement('b'), duration=document.createElement('small');
 number.textContent=pad(row.n);
 duration.textContent=clock(Math.round(row.duration));
 button.append(number,row.title,duration);
 button.value=row.n;
 button.onclick=()=>pick(row,true);
 $('items').append(button);
}
pick(list[0],false);
</script></html>"""

if __name__ == "__main__":
    build()
