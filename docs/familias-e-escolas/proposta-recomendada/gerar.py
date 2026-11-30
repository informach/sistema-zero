"""Gera a proposta editorial local. Não altera catálogo, ofertas nem a aplicação."""
from pathlib import Path
from html import escape
import base64
import gzip
import json
import re
import zipfile
from bibliotecas import EXEMPLOS, integrar
from revisao3 import aplicar as aplicar_revisao3
from precificacao import PRECOS, aplicar_precos, script_precos, brl, reserve_total
from revisao4 import aplicar_revisao4
from atendimento4 import aplicar_atendimento4

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'output' / 'proposta-familias-escolas-2026-11-29'
OUT.mkdir(parents=True, exist_ok=True)
SOURCE = Path.home() / 'Downloads' / 'Sistema Zero Famílias e Escolas.html'

def data_url(path, mime='image/webp'):
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode()

original = SOURCE.read_text(encoding='utf-8')
font_license = re.search(r'<!--(.*?)-->', original, re.S)[1]
manifest = json.loads(re.search(r'<script type="__bundler/manifest">(.*?)</script>', original, re.S)[1])
page = next(v for v in manifest.values() if v['mime'] == 'text/html')
decoded = gzip.decompress(base64.b64decode(page['data'])).decode()
assets = json.loads(re.search(r'<script type="__bundler/manifest">(.*?)</script>', decoded, re.S)[1])
fonts = []
for asset in assets.values():
    if asset['mime'] == 'font/woff2':
        content = base64.b64decode(asset['data'])
        if asset.get('compressed'):
            content = gzip.decompress(content)
        fonts.append(base64.b64encode(content).decode())
FONT_CSS = ''.join(f'@font-face{{font-family:{name};src:url(data:font/woff2;base64,{font}) format("woff2");font-weight:100 900;font-display:swap;}}' for name, font in zip(['Atkinson', 'Bricolage'], fonts))
IMG = ROOT / 'packages/funnel/public/img/comunidade-dos-criadores'
FAROL = data_url(IMG / 'jogo-farol.webp')
NAVE = data_url(IMG / 'jogo-nave.webp')
LOGO = data_url(ROOT / 'packages/funnel/public/logo_dark.svg', 'image/svg+xml')

CSS = r'''
:root{--ink:#15251d;--muted:#52635a;--paper:#f4f7f2;--line:#d8e2d6;--accent:#c8ed7a;--deep:#172c23;--soft:#e6efdf;--white:#fff;--radius:24px;--display:Bricolage,Georgia,serif;--body:Atkinson,'Trebuchet MS',sans-serif}
*{box-sizing:border-box}[hidden]{display:none!important}html{scroll-behavior:smooth;scroll-padding-top:100px}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.65 var(--body);-webkit-font-smoothing:antialiased}button,input,select,textarea{font:inherit}button,a,input,select,summary{-webkit-tap-highlight-color:transparent}a{color:inherit;text-underline-offset:4px}button{cursor:pointer}button:disabled{opacity:.4;cursor:default}:focus-visible{outline:3px solid #d75b29;outline-offset:4px}h1,h2,h3,h4{font-family:var(--display);font-weight:600;line-height:1.08;margin:0 0 22px;letter-spacing:-.035em}h1{font-size:clamp(48px,6.3vw,98px);max-width:1050px}h2{font-size:clamp(32px,4vw,55px);max-width:850px}h3{font-size:27px}h4{font-size:22px}p{margin:0 0 18px}strong{font-weight:700}small{font-size:14px}ul,ol{padding-left:22px;margin:12px 0 20px}li{padding-left:3px;margin-bottom:8px}img{max-width:100%;height:auto;display:block}button{border:0}svg{display:block}figure{margin:0}figcaption{font-size:14px;color:var(--muted);padding:12px 3px}.skip{position:fixed;top:-100px;left:20px;z-index:200;background:white;padding:12px}.skip:focus{top:10px}
.topbar{height:80px;position:sticky;top:0;z-index:40;background:var(--deep);color:white;display:flex;align-items:center;justify-content:space-between;padding:0 38px;gap:20px;border-bottom:1px solid #ffffff20}.brand{display:flex;align-items:center;gap:18px;text-decoration:none}.brand img{width:190px;height:24px;object-fit:contain}.brand-tag{border-left:1px solid #ffffff45;padding-left:18px;font-size:14px;color:#dce8df}.actions{display:flex;gap:9px}.button,.btn{display:inline-flex;justify-content:center;align-items:center;gap:8px;min-height:46px;padding:11px 19px;border-radius:100px;text-decoration:none;line-height:1.2;font-weight:700;background:var(--ink);color:white;border:1px solid transparent}.button:hover,.btn:hover{filter:brightness(.94)}.button.secondary{background:transparent;color:inherit;border-color:currentColor}.topbar .button{font-size:14px;background:#ffffff10;color:#fff;border-color:#ffffff30}.topbar .button.primary{background:var(--accent);color:var(--deep);border-color:var(--accent)}.menu-button{display:none}.layout{display:grid;grid-template-columns:230px minmax(0,1fr);max-width:1680px;margin:auto}.sidebar{position:sticky;top:80px;align-self:start;height:calc(100vh - 80px);padding:35px 22px 30px 28px;overflow:auto;border-right:1px solid var(--line);scrollbar-width:thin}.sidebar p{font-size:13px;text-transform:uppercase;letter-spacing:.14em;font-weight:700;margin-bottom:17px}.sidebar nav{display:flex;flex-direction:column;gap:4px}.sidebar a{display:block;text-decoration:none;font-size:14px;line-height:1.35;color:var(--muted);padding:9px 10px;border-radius:8px}.sidebar a:hover,.sidebar a.active{background:var(--soft);color:var(--ink)}.sidebar a.active{font-weight:700;border-left:3px solid var(--ink)}.search{width:100%;border:1px solid var(--line);border-radius:9px;padding:10px 12px;background:white;margin-bottom:12px;font-size:14px}.search-result{font-size:13px!important;text-transform:none!important;letter-spacing:0!important}.main{min-width:0}.hero{padding:74px 60px 62px;background:var(--deep);color:white;position:relative;overflow:hidden}.hero:after{content:'';position:absolute;right:-160px;top:-170px;width:600px;height:600px;border-radius:50%;border:1px solid #ffffff15;pointer-events:none}.hero h1 em{font-style:normal;color:var(--accent)}.eyebrow{display:flex;align-items:center;gap:10px;font-size:13px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;margin-bottom:26px}.eyebrow:before{content:'';width:22px;height:3px;background:currentColor;flex-shrink:0}.hero .eyebrow{color:var(--accent)}.lead{font-size:clamp(19px,2vw,23px);line-height:1.5;max-width:770px;color:var(--muted)}.hero .lead{color:#dbe7df;max-width:680px}.hero-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:42px;align-items:center}.hero-grid h1{font-size:clamp(47px,5vw,77px)}.hero-buttons{display:flex;gap:12px;flex-wrap:wrap;margin-top:30px}.hero .btn{background:var(--accent);color:var(--deep)}.hero .btn.secondary{color:white;background:transparent;border-color:#ffffff60}.hero-meta{display:flex;gap:10px;flex-wrap:wrap;margin-top:30px}.pill{display:inline-block;padding:6px 12px;border-radius:99px;background:var(--soft);color:var(--ink);font-size:13px;font-weight:700;line-height:1.4}.hero .pill{background:#ffffff10;color:#e7f2e9;border:1px solid #ffffff25}.chapter{padding:66px 60px;border-bottom:1px solid var(--line);scroll-margin-top:80px}.chapter:nth-of-type(even){background:#fff}.chapter>.lead{margin-bottom:30px}.chapter[hidden]{display:none!important}.section-label{font-size:13px;letter-spacing:.13em;text-transform:uppercase;font-weight:700;color:var(--muted);margin-bottom:15px}.grid{display:grid;gap:20px}.grid.two{grid-template-columns:repeat(2,minmax(0,1fr))}.grid.three{grid-template-columns:repeat(3,minmax(0,1fr))}.grid.four{grid-template-columns:repeat(4,minmax(0,1fr))}.card{background:white;border:1px solid var(--line);border-radius:var(--radius);padding:27px;min-width:0}.card.soft{background:var(--soft);border-color:transparent}.card.dark{background:var(--deep);color:white;border-color:transparent}.card.dark p{color:#dce8df}.card h3{font-size:25px;margin:12px 0}.card p:last-child{margin-bottom:0}.icon{height:47px;width:47px;border-radius:14px;display:grid;place-items:center;background:var(--soft);color:var(--ink)}.icon svg{width:25px;height:25px}.card.dark .icon{background:var(--accent)}.note{border-left:4px solid var(--ink);background:var(--soft);border-radius:0 15px 15px 0;padding:22px 25px;margin:25px 0}.note p:last-child{margin-bottom:0}.note.orange{background:#fff0e6;border-color:#b34b21}.note.blue{background:#eaf0ff;border-color:#315ede}.note.dark{background:var(--deep);color:white;border-color:var(--accent)}.note a{font-weight:700}.quote{font-family:var(--display);font-size:clamp(25px,3vw,40px);line-height:1.25;letter-spacing:-.025em;padding:32px;border-left:4px solid var(--ink);margin:28px 0;background:var(--soft)}.quote small{display:block;font:14px/1.5 var(--body);margin-top:15px;color:var(--muted)}.table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:18px;margin:24px 0;background:#fff}table{border-collapse:collapse;width:100%;font-size:15px;min-width:580px}thead{background:var(--deep);color:white;text-align:left}th{padding:17px 20px;font-weight:700;line-height:1.35}td{padding:16px 20px;vertical-align:top;border-bottom:1px solid var(--line);line-height:1.55}td:first-child{font-weight:700;width:24%}tr:last-child td{border-bottom:0}tbody tr:nth-child(even){background:#f5f8f2}.table-wrap caption{text-align:left;padding:15px 20px;font-weight:700;color:var(--muted);font-size:14px}.price{font-family:var(--display);font-size:49px;line-height:1.05;letter-spacing:-.06em;margin:15px 0}.price span{font:16px/1.4 var(--body);letter-spacing:0}.price small{font:17px var(--body);letter-spacing:0}.price-card{position:relative;display:flex;flex-direction:column}.price-card.featured{border:2px solid var(--ink);background:var(--soft)}.price-card .btn{margin-top:auto}.price-card ul{font-size:16px}.tag{font-size:13px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.08em}.step{display:grid;grid-template-columns:48px minmax(0,1fr);gap:17px;padding:23px 0;border-bottom:1px solid var(--line)}.step:last-child{border:0}.step .num{font:600 21px var(--display);display:grid;place-items:center;height:43px;width:43px;border:1px solid var(--line);border-radius:50%;background:var(--soft)}.step h3{font-size:25px;margin:0 0 9px}.step p{margin-bottom:0}.facts{display:flex;flex-wrap:wrap;gap:30px;margin-top:36px;padding-top:25px;border-top:1px solid #ffffff30}.fact{flex:1;min-width:120px}.fact strong{display:block;font:600 35px var(--display);letter-spacing:-.04em;color:var(--accent)}.fact span{font-size:14px;color:#dce8df}.demo{background:#fff;border:1px solid var(--line);border-radius:22px;padding:25px;color:var(--ink);box-shadow:0 18px 35px #00000013;position:relative}.demo .tag{font-size:12px}.demo h3{font-size:27px;margin-top:20px}.demo-row{display:flex;justify-content:space-between;gap:14px;align-items:center;padding:12px 0;border-top:1px solid var(--line);font-size:15px}.check{width:25px;height:25px;display:inline-grid;place-items:center;border-radius:50%;background:#dff1d1;font-weight:700;flex-shrink:0}.check:before{content:'✓'}.game-frame{border:8px solid #ffffff15;background:#ffffff10;border-radius:22px;overflow:hidden;box-shadow:0 20px 50px #0003;transform:rotate(-2deg)}.game-frame img{width:100%;height:auto;aspect-ratio:1.6;object-fit:cover}.game-caption{padding:15px 18px;font-size:14px;color:#dce8df;display:flex;justify-content:space-between;gap:10px}.float-note{background:var(--accent);color:var(--deep);padding:17px 20px;border-radius:16px;font-size:16px;position:relative;max-width:310px;margin:-8px -10px 0 auto;transform:rotate(2deg);box-shadow:0 10px 30px #0002}.float-note strong{display:block}.skills{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:25px}.skill{border-top:2px solid var(--ink);padding:20px 4px}.skill h3{font-size:25px;margin-bottom:10px}.skill p{font-size:16px;color:var(--muted)}.flow{display:flex;align-items:stretch;gap:13px;margin:30px 0}.flow .card{flex:1;padding:22px}.flow .card h3{font-size:24px}.flow .card p{font-size:15px}.connector{align-self:center;color:var(--muted);font-size:25px}.split{display:grid;grid-template-columns:1fr 1fr;gap:42px;align-items:start}.quiet{color:var(--muted);font-size:15px}.divider{height:1px;background:var(--line);margin:32px 0}.faq{margin-top:25px;border-top:1px solid var(--line)}details{border-bottom:1px solid var(--line);padding:0}summary{font-family:var(--display);font-size:22px;font-weight:600;line-height:1.3;padding:24px 45px 24px 0;position:relative;cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}summary:after{content:'+';position:absolute;right:8px;top:22px;font:24px var(--body)}details[open] summary:after{content:'−'}details>div{padding:0 25px 22px 0}details p:last-child{margin-bottom:0}.calculator{background:var(--deep);color:white;border-radius:25px;padding:30px;margin:30px 0}.calculator h3{color:white}.form-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.field label{display:block;font-size:14px;font-weight:700;margin-bottom:8px}.field input,.field select,.field textarea{width:100%;background:white;color:var(--ink);border:1px solid var(--line);border-radius:9px;min-height:48px;padding:10px 12px}.field textarea{min-height:100px;resize:vertical}.calc-result{border-top:1px solid #ffffff30;margin-top:24px;padding-top:22px;font-size:19px}.calc-result strong{color:var(--accent);font-family:var(--display);font-size:37px;letter-spacing:-.04em;display:block;line-height:1.2}.calc-result small{color:#dce8df;display:block;margin-top:12px}.form-grid .field .hint{font-size:13px;line-height:1.4;color:#dce8df;margin-top:6px}.cta-panel{background:var(--deep);color:white;border-radius:28px;padding:40px;margin-top:30px}.cta-panel h3{font-size:35px}.cta-panel p{color:#dce8df}.cta-panel .btn{background:var(--accent);color:var(--deep)}.contact-summary{white-space:pre-wrap;overflow-wrap:anywhere;background:#ffffff10;border:1px solid #ffffff25;padding:22px;border-radius:12px;font-size:16px;margin-top:20px}.copy-feedback{font-size:14px;min-height:24px;margin-top:12px;color:var(--accent)}.footer{padding:35px 60px;font-size:14px;color:var(--muted);display:flex;justify-content:space-between;gap:20px}.footer a{font-weight:700}.sources a{overflow-wrap:anywhere}.sources li{margin-bottom:18px}.sources p{font-size:15px}.callout-label{display:block;font-size:13px;letter-spacing:.1em;text-transform:uppercase;font-weight:700;margin-bottom:10px}.overview-link{display:flex;flex-direction:column;text-decoration:none;min-height:310px;position:relative;padding:30px;border-radius:24px;border:1px solid var(--line);background:white;transition:transform .18s ease}.overview-link:hover{transform:translateY(-4px)}.overview-link h2{font-size:35px;margin:25px 0 15px}.overview-link p{font-size:17px;color:var(--muted)}.overview-link .link-foot{margin-top:auto;padding-top:22px;border-top:1px solid var(--line);font-size:14px;font-weight:700}.overview-link.internal{background:var(--deep);color:white}.overview-link.internal p{color:#dce8df}.overview-link.internal .tag{color:var(--accent)}.overview .main{max-width:1240px;margin:auto}.overview .chapter{padding-left:40px;padding-right:40px}.overview .hero{padding:75px 60px}.overview .topbar{position:relative}.overview h1{max-width:900px}.coverage-pill{display:inline-block;padding:5px 10px;border-radius:6px;background:#dcead3;font-size:13px;font-weight:700}.legend-list{display:flex;flex-wrap:wrap;gap:9px;margin:20px 0}.empty-search{display:none;padding:50px;font-size:22px}.no-results .empty-search{display:block}.no-results .hero{display:none}.present-controls{display:none;gap:12px;align-items:center}.present-controls button{font-size:14px;padding:7px 15px;border:1px solid #ffffff40;color:white;background:transparent;border-radius:20px;min-height:38px}.present-counter{font-size:14px;min-width:65px;text-align:center}body.present .layout{display:block;max-width:1380px}body.present .sidebar,body.present .footer,body.present .regular-actions{display:none}body.present .present-controls{display:flex}body.present .chapter{display:none;min-height:calc(100vh - 80px);padding-top:50px}body.present .chapter.active-slide{display:block}body.present .hero.active-slide{display:block}body.present .hero:not(.active-slide){display:none}.progress{height:3px;position:fixed;top:77px;left:0;width:0;background:var(--accent);z-index:50}.present .progress{display:none}.mobile-nav-label{display:none}.family{--deep:#243629;--accent:#f9c67b;--soft:#fff1dc}.institution{--deep:#153e3a;--accent:#bde5d0;--soft:#e5f3ed}.school{--deep:#162e61;--accent:#cce282;--soft:#edf1fc}.school .card.dark p,.school .cta-panel p{color:#e0e6f7}.screen-only{}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media(min-width:1500px){.hero,.chapter{padding-left:75px;padding-right:75px}}
@media(max-width:1150px){.layout{grid-template-columns:195px minmax(0,1fr)}.sidebar{padding:28px 15px}.hero,.chapter{padding:48px 36px}.hero-grid{grid-template-columns:1fr}.hero-art{max-width:580px}.hero-grid h1{font-size:66px}.grid.three{grid-template-columns:1fr}.grid.four{grid-template-columns:repeat(2,minmax(0,1fr))}.price-card ul{flex:1}.skills{grid-template-columns:repeat(2,minmax(0,1fr))}.flow{flex-wrap:wrap}.flow .card{min-width:200px}.connector{display:none}.form-grid{grid-template-columns:1fr 1fr}.brand-tag{max-width:180px}.brand img{width:155px}}
@media(max-width:760px){body{font-size:16px}.topbar{height:70px;padding:0 18px;gap:8px}.brand img{width:135px}.brand-tag{display:none}.topbar .button{padding:9px 12px;min-height:40px}.topbar .present-button{display:none}.menu-button{display:inline-flex}.layout{display:block}.sidebar{display:none;position:fixed;inset:70px 0 0;z-index:35;height:auto;background:var(--paper);padding:25px;overflow:auto;border:0}.sidebar.open{display:block}.sidebar a{font-size:17px;padding:12px}.hero,.chapter{padding:43px 23px}.hero h1,.hero-grid h1{font-size:49px}.hero:after{width:420px;height:420px;right:-280px}.hero-grid{gap:35px}.lead{font-size:20px}.grid.two,.grid.three,.grid.four,.split,.form-grid{grid-template-columns:1fr}.grid{gap:15px}.card{padding:23px}.skills{grid-template-columns:1fr 1fr;gap:18px}.skill h3{font-size:23px}.skill p{font-size:15px}.quote{padding:25px;font-size:28px}.calculator,.cta-panel{padding:24px}.cta-panel h3{font-size:30px}.footer{padding:28px 23px;flex-direction:column}.overview .hero{padding:48px 23px}.overview .chapter{padding:35px 23px}.overview-link{min-height:270px}.facts{gap:15px}.fact{min-width:90px}.fact strong{font-size:30px}.price{font-size:45px}.present-controls{gap:5px}.present-counter{min-width:47px}.present-controls button{padding:7px 10px}.present .topbar .brand img{width:100px}.progress{top:67px}.game-frame{transform:none}.float-note{margin-right:0}.table-wrap{margin:20px 0}.chapter{scroll-margin-top:70px}html{scroll-padding-top:85px}.flow{display:grid;grid-template-columns:1fr}.flow .card{min-width:0}body.present .chapter{padding:35px 23px}.note{padding:19px 20px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{transition:none!important;animation:none!important}}
@media print{@page{size:A4;margin:16mm 14mm}html{scroll-behavior:auto}body{font-size:10pt;background:white;color:#111;line-height:1.5}.topbar,.sidebar,.progress,.present-controls,.screen-only,.skip,.hero-buttons,.calculator button,.cta-panel .button,.cta-panel .btn,.copy-feedback{display:none!important}.layout{display:block;max-width:none}.hero{display:block!important;padding:25px 15px 35px!important;background:var(--deep)!important;color:white!important;print-color-adjust:exact;-webkit-print-color-adjust:exact;break-after:page}.hero-grid{grid-template-columns:1fr 1fr}.hero h1,.hero-grid h1{font-size:36pt}.hero .lead{font-size:13pt}.hero-art{max-width:100%}.hero:after{display:none}.chapter,.overview .chapter{display:block!important;min-height:0!important;padding:25px 0!important;break-before:page;border:0}.chapter h2{font-size:27pt}.chapter h3{font-size:17pt}.chapter h4{font-size:14pt}.lead{font-size:13pt}.card,.note,.quote,details,.step,figure{break-inside:avoid}.card{padding:17px;border-radius:12px}.grid.three{grid-template-columns:1fr 1fr 1fr}.grid.two{grid-template-columns:1fr 1fr}.skills{grid-template-columns:repeat(3,1fr)}.skill h3{font-size:17pt}.skill p{font-size:10pt}.table-wrap{overflow:visible;border-radius:0}table{font-size:9pt;min-width:0}thead{display:table-header-group}tr{break-inside:avoid}th,td{padding:9px}thead,.card.dark,.note.dark,.calculator,.cta-panel{print-color-adjust:exact;-webkit-print-color-adjust:exact}.calculator,.cta-panel{padding:20px;background:var(--deep)!important;color:white!important}summary{font-size:14pt;padding:14px 0}summary:after{display:none}details>div{padding:0 0 14px}.price{font-size:30pt}.footer{padding:20px 0;font-size:9pt}.quiet,small,figcaption{font-size:9pt}.game-caption{font-size:9pt}.brand-tag{display:none}.overview-link{min-height:220px}.overview-link h2{font-size:24pt}.present .hero{display:block!important}.form-grid{grid-template-columns:repeat(3,1fr)}.empty-search{display:none!important}.chapter[hidden]{display:block!important}}
'''

CSS += '@media print{body.guide .chapter{break-before:auto!important;padding-top:28px!important}body.guide .chapter h2,body.guide .chapter h3{break-after:avoid}body.guide details.activity-example{break-inside:auto}body.guide details.activity-example summary{break-after:avoid}}'

JS = r'''
(()=>{'use strict';
const $$=(q,r=document)=>[...r.querySelectorAll(q)],$=q=>document.querySelector(q);
const chapters=$$('.main > .hero,.main > .chapter');let slide=0;
function showSlide(n){slide=Math.max(0,Math.min(chapters.length-1,n));chapters.forEach((s,i)=>s.classList.toggle('active-slide',i===slide));$('.present-counter').textContent=`${slide+1} / ${chapters.length}`;$('#prev').disabled=slide===0;$('#next').disabled=slide===chapters.length-1;window.scrollTo(0,0)}
function presenting(on){document.body.classList.toggle('present',on);if(on){const search=$('#section-search');if(search){search.value='';filterSections('')}const target=chapters.findIndex(s=>s.getBoundingClientRect().bottom>110);showSlide(Math.max(0,target))}else chapters[slide]?.scrollIntoView({block:'start'})}
$$('.present-button').forEach(b=>b.addEventListener('click',()=>presenting(true)));$('#exit-present')?.addEventListener('click',()=>presenting(false));$('#prev')?.addEventListener('click',()=>showSlide(slide-1));$('#next')?.addEventListener('click',()=>showSlide(slide+1));
document.addEventListener('keydown',e=>{if(!document.body.classList.contains('present'))return;if(e.key==='Escape'){presenting(false);e.preventDefault();return}if(e.target.closest('input,select,textarea,summary,button'))return;if(e.key==='ArrowRight'){showSlide(slide+1);e.preventDefault()}if(e.key==='ArrowLeft'){showSlide(slide-1);e.preventDefault()}});
$$('.print-button').forEach(b=>b.addEventListener('click',()=>window.print()));let printState=[];window.addEventListener('beforeprint',()=>{printState=$$('details').map(d=>[d,d.open]);printState.forEach(([d])=>d.open=true)});window.addEventListener('afterprint',()=>printState.forEach(([d,open])=>d.open=open));
$('#menu-toggle')?.addEventListener('click',()=>{const open=$('.sidebar').classList.toggle('open');$('#menu-toggle').setAttribute('aria-expanded',String(open))});
$$('.sidebar a').forEach(a=>a.addEventListener('click',e=>{const target=$(a.getAttribute('href'));if(!target)return;$('.sidebar').classList.remove('open');$('#menu-toggle')?.setAttribute('aria-expanded','false');if(document.body.classList.contains('present')){e.preventDefault();showSlide(chapters.indexOf(target))}else if(target.hidden){$('#section-search').value='';filterSections('')}}));
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function filterSections(q){const words=normalize(q).trim().split(/\s+/).filter(Boolean);let found=0;$$('.main > .chapter').forEach(s=>{const match=words.every(w=>normalize(s.textContent).includes(w));s.hidden=!match;if(match)found++;$$('.sidebar a').filter(a=>a.getAttribute('href')==='#'+s.id).forEach(a=>a.hidden=!match)});document.body.classList.toggle('no-results',found===0);if($('#search-result'))$('#search-result').textContent=words.length?`${found} seções encontradas`:'Buscar em todo o documento'}
$('#section-search')?.addEventListener('input',e=>filterSections(e.target.value));
if('IntersectionObserver'in window){const obs=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){$$('.sidebar a').forEach(a=>{const active=a.getAttribute('href')==='#'+e.target.id;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}},{rootMargin:'-15% 0px -65% 0px'});chapters.forEach(s=>obs.observe(s))}
const progress=$('.progress');function updateProgress(){const max=document.documentElement.scrollHeight-innerHeight;if(progress)progress.style.width=(max>0?100*scrollY/max:0)+'%'}addEventListener('scroll',updateProgress,{passive:true});updateProgress();
const brl=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const number=(id,fallback,min,max)=>{const input=$('#'+id);if(!input)return fallback;const n=Number(input.value);return Number.isFinite(n)?Math.min(max,Math.max(min,Math.round(n))):fallback};
function familyCalc(){if(!$('#family-result'))return;const plan=$('#family-plan').value;const period=$('#family-period').value;const children=number('family-children',2,1,50);const months=period==='long'?(plan==='partner'?6:12):1;const base=period==='long'?(plan==='partner'?399:970):(plan==='partner'?69.9:97);const extras=Math.max(0,children-2)*39.9*months;$('#family-result').innerHTML=`<strong>${brl(base+extras)}${months===1?' por mês':` por ${months} meses`}</strong>${children} ${children===1?'criança':'crianças'} · ${plan==='partner'?'Essencial Parceiro':'Comunidade dos Criadores'}<small>Plano: ${brl(base)}. Perfis extras: ${brl(extras)}${months===1?' por mês':` no período`}. ${months===1?'Cobrança mensal no cartão, até cancelar.':months===6?'Pagamento único no Pix. Sem renovação automática.':'Pagamento único no Pix ou cartão à vista. Sem renovação automática.'} O Essencial Parceiro exige vínculo ativo com uma instituição conveniada; o acompanhamento segue o acordo com ela.</small>`}
$$('[data-family-calc]').forEach(e=>e.addEventListener('input',familyCalc));familyCalc();
function schoolCalc(){if(!$('#school-result'))return;const n=number('school-students',50,1,20000);const flex=n*49.9;const reserved=Math.max(50,n)*39.9;const mode=$('#school-model').value;const total=mode==='annual'?reserved:flex;$('#school-result').innerHTML=`<strong>${brl(total)} por mês</strong>${mode==='annual'?`${Math.max(50,n)} vagas contratadas · compromisso de 12 meses`:`${n} alunos ativos · contratação mensal`}<small>${mode==='annual'?`Total contratual de 12 meses: ${brl(total*12)}. O mínimo de 50 vagas permanece durante o contrato; expansões aumentam o valor.`:'Saída com aviso de 30 dias. O total de 12 meses abaixo é uma projeção, sem compromisso anual.'}<br>Comparação para esta quantidade: Flexível ${brl(flex)}/mês; Anual com reserva ${brl(reserved)}/mês. Professor, equipamentos e eventuais encontros presenciais da escola são custeados por ela.</small>`}
$$('[data-school-calc]').forEach(e=>e.addEventListener('input',schoolCalc));schoolCalc();
function marginCalc(){if(!$('#margin-result'))return;const revenue=number('margin-revenue',1995,0,1000000);const hours=number('margin-hours',6,0,10000);const hourly=number('margin-hourly',60,0,10000);const other=number('margin-other',500,0,1000000);const remainder=revenue-hours*hourly-other;$('#margin-result').innerHTML=`<strong>${brl(remainder)} de contribuição no mês</strong>${revenue?Math.round(100*remainder/revenue):0}% da receita após os custos informados<small>Simulação gerencial. Não é lucro líquido nem previsão. Inclua em outros custos: impostos, meios de pagamento, uso da plataforma, moderação, implantação amortizada e aquisição de clientes. Conte as horas dos fundadores.</small>`}
$$('[data-margin-calc]').forEach(e=>e.addEventListener('input',marginCalc));marginCalc();
function brief(){const output=$('#brief-output');if(!output)return;const audience=output.dataset.audience;const val=id=>$('#'+id)?.value.trim()||'A combinar';let text='';if(audience==='family'){text=`Quero conhecer o Sistema Zero para minha família.\nCrianças: ${val('brief-children')}.\nExperiência com criação de jogos: ${val('brief-level')}.\nEntrada: ${val('brief-entry')}.\nQuero ver uma demonstração e confirmar o plano, os conteúdos disponíveis e as condições antes de contratar.`}else if(audience==='school'){text=`Interesse no Sistema Zero para a escola.\nModalidade: ${val('brief-mode')}.\nAlunos estimados: ${val('brief-students')}.\nSegmento: ${val('brief-segment')}.\nGostaríamos de uma demonstração com a coordenação, conferência dos equipamentos e proposta formal com calendário, formação, preço e responsabilidades.`}else{text=`Interesse no Sistema Zero para a instituição.\nTipo: ${val('brief-kind')}.\nCrianças estimadas: ${val('brief-people')}.\nContratação: ${val('brief-contract')}.\nGostaríamos de uma demonstração para avaliar o uso educacional, o acompanhamento e as condições da parceria.`}output.textContent=text}
$$('[data-brief]').forEach(e=>e.addEventListener('input',brief));brief();
$('#copy-brief')?.addEventListener('click',async()=>{const text=$('#brief-output').textContent;try{if(!navigator.clipboard)throw new Error('clipboard');await navigator.clipboard.writeText(text);$('#copy-feedback').textContent='Resumo copiado. Envie pelo canal em que recebeu esta apresentação.'}catch{const range=document.createRange();range.selectNodeContents($('#brief-output'));const selection=getSelection();selection.removeAllRanges();selection.addRange(range);$('#copy-feedback').textContent='Resumo selecionado. Use Ctrl+C ou a opção Copiar do aparelho.'}});
})();
'''

ICONS = {
 'plan':'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 8h8M8 12h8M8 16h4"/>',
 'split':'<path d="M12 3v6M5 21v-6h14v6M12 9v6"/><circle cx="12" cy="4" r="2"/><circle cx="5" cy="21" r="1"/><circle cx="19" cy="21" r="1"/>',
 'steps':'<path d="M3 18h6v-6h6V6h6M17 3h4v4"/>',
 'test':'<path d="M20 7a8 8 0 1 0 0 10M20 3v5h-5M8 12l3 3 5-6"/>',
 'persist':'<path d="M5 19L19 5M5 5h5M19 19v-5"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>',
 'create':'<path d="M12 3l2.5 6 6.5 3-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-3z"/>',
 'family':'<circle cx="8" cy="7" r="3"/><circle cx="17" cy="10" r="2"/><path d="M2 21v-4a6 6 0 0 1 12 0v4M14 15a4 4 0 0 1 7 3v3"/>',
 'school':'<path d="M3 21V9l9-6 9 6v12M2 21h20M9 21v-6h6v6M7 10h2M15 10h2"/>',
 'institution':'<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 21v-5h6v5M8 8h2M14 8h2M8 12h2M14 12h2"/>',
 'shield':'<path d="M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6"/>',
}
def icon(name):
    return '<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+ICONS.get(name,ICONS['create'])+'</svg></span>'

def section(id,title,subtitle,body,label='',cls=''):
    return f'<section class="chapter {cls}" id="{id}" aria-labelledby="title-{id}">'+(f'<p class="section-label">{label}</p>' if label else '')+f'<h2 id="title-{id}">{title}</h2>'+ (f'<p class="lead">{subtitle}</p>' if subtitle else '')+body+'</section>'

def card(title,body,ic='',cls=''):
    return f'<article class="card {cls}">{icon(ic) if ic else ""}<h3>{title}</h3>{body}</article>'

def grid(items,n='two'):
    return f'<div class="grid {n}">'+''.join(items)+'</div>'

def table(headers,rows,caption=''):
    return '<div class="table-wrap"><table>'+ (f'<caption>{caption}</caption>' if caption else '')+'<thead><tr>'+''.join(f'<th scope="col">{h}</th>' for h in headers)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{cell}</td>' for cell in row)+'</tr>' for row in rows)+'</tbody></table></div>'

def note(text,cls=''):
    return f'<div class="note {cls}">{text}</div>'

def bullets(items):
    return '<ul>'+''.join(f'<li>{x}</li>' for x in items)+'</ul>'

def faq(items):
    return '<div class="faq">'+''.join(f'<details><summary>{q}</summary><div><p>{a}</p></div></details>' for q,a in items)+'</div>'

def steps(items):
    return ''.join(f'<div class="step"><span class="num" aria-hidden="true">{i+1}</span><div><h3>{title}</h3><p>{body}</p></div></div>' for i,(title,body) in enumerate(items))

SKILL_DATA=[
 ('plan','Planejar','Decidir o que construir e organizar os primeiros passos.','Antes de montar, conta a ideia e escolhe por onde começar.'),
 ('split','Dividir o problema','Separar um desafio em partes que podem ser resolvidas.','Separa personagem, cenário e regras e resolve uma parte de cada vez.'),
 ('steps','Pensar em passos','Criar sequências, condições e repetições.','Organiza as instruções que fazem o personagem responder.'),
 ('test','Testar e corrigir','Observar o resultado, mudar uma regra e testar de novo.','Percebe que o tiro não desaparece, ajusta e confere o que mudou.'),
 ('persist','Persistir','Retomar um desafio, pedir uma pista e experimentar outra solução.','Volta ao projeto depois de uma dificuldade e dá o próximo passo.'),
 ('create','Criar e mostrar','Fazer escolhas próprias, concluir e apresentar uma criação.','Personaliza o jogo e explica uma escolha para outra pessoa.'),
]
def skills():
    return '<div class="skills">'+''.join(f'<article class="skill">{icon(ic)}<h3>{title}</h3><p>{description}</p></article>' for ic,title,description,_ in SKILL_DATA)+'</div>'

def hero(title,lead,audience,art='',buttons='',meta=''):
    return f'<section class="hero" id="inicio" aria-labelledby="hero-title"><div class="eyebrow">Sistema Zero · {audience}</div><div class="{"hero-grid" if art else "hero-text"}"><div><h1 id="hero-title">{title}</h1><p class="lead">{lead}</p>{buttons}{meta}</div>'+ (f'<div class="hero-art">{art}</div>' if art else '')+'</div></section>'

def game_art(image=FAROL):
    return f'<div class="game-frame"><img src="{image}" width="1280" height="800" alt="Exemplo de jogo do Sistema Zero: personagem, cenário e regras de uma aventura."><div class="game-caption"><span>Uma ideia ganha forma.</span><span>Criação de jogos</span></div></div><div class="float-note"><strong>Planejar. Criar. Testar.</strong>O próximo passo fica visível.</div>'

def report_demo(context='family'):
    title='Uma semana de criação' if context=='family' else 'Um projeto, fatos para acompanhar'
    return f'<div class="demo"><span class="tag">Exemplo ilustrativo de acompanhamento</span><h3>{title}</h3><p><strong>Testar e corrigir</strong></p><p>O projeto foi verificado quatro vezes até o tiro desaparecer ao sair da tela.</p><div class="demo-row"><span>Objetivo do projeto</span><span class="check" aria-label="Cumprido"></span></div><div class="demo-row"><span>O que foi treinado</span><strong>Testar e corrigir</strong></div><div class="note"><strong>Para conversar:</strong><br>“O que você mudou entre uma tentativa e a outra?”</div><p class="quiet">O relato descreve a atividade. A explicação da criança e a observação do adulto ajudam a entender sua aprendizagem.</p></div>'

def family_calc():
    family=PRECOS['family_complete']
    return f'''<div class="calculator"><h3>Veja o valor para sua família</h3><div class="form-grid"><div class="field"><label for="family-plan">Plano</label><select id="family-plan" data-family-calc><option value="community">Comunidade dos Criadores</option><option value="partner">Comunidade pela parceria, com vínculo</option></select></div><div class="field"><label for="family-children">Número de crianças</label><input type="number" id="family-children" value="{family['profiles']}" min="1" max="50" inputmode="numeric" data-family-calc></div><div class="field"><label for="family-period">Pagamento</label><select id="family-period" data-family-calc><option value="monthly">Mensal</option><option value="long">Período antecipado</option></select></div></div><div id="family-result" class="calc-result" aria-live="polite"><strong>{brl(family['monthly_cents'])} por mês</strong>Para até {family['profiles']} crianças. Ative JavaScript para simular outras opções.</div></div>'''

def school_calc():
    quantity=PRECOS['educational_reserved']['min_seats']
    return f'''<div class="calculator"><h3>Compare as duas formas de contratação</h3><div class="form-grid"><div class="field"><label for="school-students">Alunos na grade</label><input id="school-students" type="number" value="{quantity}" min="1" max="20000" inputmode="numeric" data-school-calc></div><div class="field"><label for="school-model">Modalidade</label><select id="school-model" data-school-calc><option value="annual">Anual, reserva mínima de {quantity} vagas</option><option value="flex">Flexível, mês a mês</option></select></div></div><div id="school-result" class="calc-result" aria-live="polite"><strong>{brl(reserve_total(quantity))} por mês</strong>Anual com {quantity} vagas. Ative JavaScript para comparar quantidades.</div></div>'''

def brief_form(kind):
    fields={
      'family': [('brief-children','Crianças','<option>1 criança</option><option selected>2 crianças</option><option>3 ou mais</option>'),('brief-level','Experiência','<option>Está começando</option><option>Já cria jogos</option><option>Quero orientação para escolher</option>'),('brief-entry','Como chega','<option>Direto pela família</option><option>Pela escola</option><option>Por uma instituição parceira</option>')],
      'school': [('brief-mode','Interesse','<option>Contraturno</option><option>Grade curricular</option><option>Comparar os dois</option>'),('brief-students','Alunos previstos','<option>Até 9</option><option>10 a 20</option><option>21 a 49</option><option>50 a 100</option><option>Mais de 100</option>'),('brief-segment','Segmento','<option>3º ao 5º ano</option><option>6º ao 9º ano</option><option>Mais de um segmento</option><option>Ensino médio, percurso específico</option>')],
      'institution': [('brief-kind','Instituição','<option>Clínica ou consultório</option><option>Projeto educativo</option><option>Espaço maker ou reforço</option>'),('brief-people','Crianças previstas','<option>Até 9</option><option>10 a 20</option><option>Mais de 20</option>'),('brief-contract','Modelo de interesse','<option>A família paga a plataforma</option><option>A instituição contrata as vagas</option><option>Quero comparar</option>')],
    }[kind]
    return '<div class="cta-panel"><h3>Prepare a próxima conversa</h3><p>Escolha o cenário e copie o resumo para enviar pelo canal em que recebeu esta apresentação. Nenhum dado é enviado por este documento.</p><div class="form-grid">'+''.join(f'<div class="field"><label for="{id}">{label}</label><select id="{id}" data-brief>{options}</select></div>' for id,label,options in fields)+f'</div><div class="contact-summary" id="brief-output" data-audience="{kind}">Converse com a equipe para uma demonstração e confirmação das condições.</div><button class="btn" id="copy-brief" style="margin-top:18px" type="button">Copiar meu resumo</button><p class="copy-feedback" id="copy-feedback" role="status"></p></div>'

def render(filename,title,kind,hero_html,sections,internal=False,internal_label='Manual interno'):
    nav='<a href="#inicio">Visão geral</a>'+''.join(f'<a href="#{id}">{label}</a>' for id,label,_ in sections)
    search='<label class="sr-only" for="section-search">Buscar no documento</label><input class="search" type="search" id="section-search" placeholder="Buscar no documento"><p class="search-result" id="search-result" role="status">Buscar em todo o documento</p>' if internal else ''
    footer='Uso interno · Revisão 7 · Proposta integrada · 29/11/2026' if internal else 'Proposta comercial · Revisão 7 · Famílias e Escolas · Novembro de 2026'
    hero_html=hero_html.replace('Revisão 7','Revisão 7')
    html=f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="description" content="{escape(title)}"><title>{escape(title)} | Sistema Zero</title><!--{font_license}--><style>{FONT_CSS}{CSS}</style></head><body class="{kind}"><a class="skip" href="#conteudo">Ir ao conteúdo</a><header class="topbar"><a class="brand" href="#inicio" aria-label="Sistema Zero, início"><img src="{LOGO}" width="190" height="24" alt="Sistema Zero"><span class="brand-tag">{internal_label if internal else {'family':'Para famílias','school':'Para escolas','institution':'Para instituições'}[kind]}</span></a><div class="actions regular-actions"><button class="button menu-button" id="menu-toggle" type="button" aria-expanded="false" aria-controls="indice">Índice</button><button class="button print-button" type="button">Imprimir / PDF</button><button class="button primary present-button" type="button">Apresentar</button></div><div class="present-controls"><button id="prev" type="button" aria-label="Seção anterior">Anterior</button><span class="present-counter" aria-live="polite"></span><button id="next" type="button" aria-label="Próxima seção">Próxima</button><button id="exit-present" type="button">Sair</button></div></header><div class="progress" aria-hidden="true"></div><div class="layout"><aside class="sidebar" id="indice" aria-label="Índice da proposta"><p>{'Referência da equipe' if internal else 'Nesta apresentação'}</p>{search}<nav>{nav}</nav><p class="quiet" style="margin-top:30px;text-transform:none;letter-spacing:0;font-weight:400">Leitura por seções.<br>Use “Apresentar” para conduzir a conversa.</p></aside><main class="main" id="conteudo">{hero_html}<p class="empty-search">Nenhuma seção encontrada. Tente outro termo na busca.</p>{''.join(content for _,_,content in sections)}</main></div><footer class="footer"><span>{footer}</span><span>Sistema Zero · Criar jogos. Treinar habilidades.</span></footer><script>{JS}</script></body></html>'''
    (OUT/filename).write_text(html,encoding='utf-8')

INTERNAL=[]
FAMILY=[]
INSTITUTION=[]
SCHOOL=[]
def add(target,id,label,title,subtitle,body):
    target.append((id,label,section(id,title,subtitle,body,label)))

add(INTERNAL,'direcao','Direção e decisões','Uma criança. Uma Jornada. Adultos que sabem como apoiar.','O Sistema Zero é um programa de criação de jogos em que crianças e adolescentes treinam habilidades ao planejar, construir, testar e apresentar projetos.',
note('<strong>Natureza desta entrega.</strong> Esta é uma proposta recomendada, de 29/11/2026, para decisão de Helena e Júlio. Os preços e compromissos abaixo formam um desenho completo de oferta; não representam alteração das regras aprovadas, de contratos ou da plataforma em produção. As três apresentações comerciais descrevem este desenho proposto. Sua circulação como oferta depende da liberação da modalidade correspondente.')+
grid([
card('O que a criança conquista','<p>Uma criação que funciona, escolhas que consegue explicar e uma trajetória que continua entre casa e instituição.</p>','create'),
card('O que o adulto acompanha','<p>O que foi proposto, o que foi feito, as dificuldades encontradas e maneiras de apoiar o próximo passo.</p>','family'),
card('O que a instituição contrata','<p>Conteúdo, ferramentas, formação, acompanhamento educacional e registros com um escopo de entrega definido.</p>','school')
],'three')+
'<div class="quote">Seu filho treina planejamento, resolução de problemas e criatividade construindo os próprios jogos. Você acompanha o que ele praticou e aprende como apoiar.<small>Mensagem central para famílias. Para escolas, o foco passa à condução da turma e aos registros do percurso.</small></div>'+
'<h3>As decisões que organizam o negócio</h3>'+bullets([
'A criança mantém uma Jornada; cada instituição acompanha apenas as atividades que propôs.',
'O treino é descrito por ações concretas. O desenvolvimento é acompanhado ao longo do percurso, sem classificar a criança por cliques ou frequência.',
'Há três ofertas de acesso: Educacional, Essencial Parceiro e Comunidade dos Criadores. Elas têm nomes e entregas próprios.',
'O responsável paga um plano familiar por vez. Uma vaga escolar e um plano familiar cobrem serviços distintos e podem coexistir.',
'A escola e a instituição oferecem o mediador. O Sistema Zero oferece conteúdo, formação e suporte definidos.',
'A expansão de cada modalidade depende de conteúdo pronto, capacidade de atendimento e um piloto observado.',
'A comunidade adulta mantém seus contratos e materiais. A formação de mediadores é um acesso institucional próprio, sem transformar o professor em comprador obrigatório.'
]))

add(INTERNAL,'mudancas','O que muda','Preservar a direção. Fechar as regras.','Comparação das recomendações com a proposta de referência. Cada mudança precisa ser adotada conscientemente antes de virar compromisso comercial.',
table(['Tema','Referência de novembro','Recomendação desta versão'],[
['Promessa','Aprender a pensar criando jogos.','Treinar habilidades criando jogos, com exemplos do treino e oportunidades de aplicação.'],
['Plano de R$ 69,90','Promoção pelo código, com menos benefícios.','Nome próprio: Essencial Parceiro. Comparação transparente com a Comunidade.'],
['Grade anual','R$ 39,90 com 50 alunos ou mais.','R$ 39,90 por vaga contratada, mínimo de 50 vagas por 12 meses. O piso não muda com saídas mensais.'],
['Menor volume na grade','R$ 49,90 abaixo de 50 alunos.','Modalidade Flexível de R$ 49,90 por aluno ativo/mês, com aviso de 30 dias. Pode optar pela reserva anual de 50 vagas.'],
['Vagas da parceira','R$ 49,90 por criança, mês a mês.','Mesmo preço, com mínimo de 10 vagas contratadas; abaixo disso, a família contrata pelo código.'],
['Formação inicial','Cerca de duas horas gravadas.','Quatro horas: duas de preparação, uma de ensaio e uma de planejamento orientado.'],
['Adiantamento','Período pago sem devolução após sete dias.','Sete dias de devolução integral; depois, cancelamento com devolução proporcional dos dias futuros não usados.'],
['Dois perfis da mesma criança','Escolha de um; outro arquivado sem soma.','Um perfil principal e preservação consultável do trabalho anterior. Sem soma automática de conquistas.'],
['Quem o plano cobre','Prioridade pela origem ou criação do perfil.','Responsável escolhe os perfis cobertos; cada licença escolar continua ligada ao aluno correto.'],
['Cortesia a cada 20 pagantes','Bolsa vinculada ao volume de indicações.','Fundo de bolsas com orçamento próprio e critérios educacionais, sem proporção de vendas.'],
['Prova de aprendizagem','Contagens e objetivos como fatos.','Fatos + breve explicação da criança + observação do mediador nas atividades selecionadas.'],
['Oferta escolar inicial','3º ano ao ensino médio.','Percursos do 3º ao 9º ano; ensino médio somente com percurso específico pronto e acordado.'],
['Saída do espaço','Apagamento em 90 dias como regra geral.','Janela de exportação de 90 dias e tabela de retenção contratual por categoria de registro, sem prometer apagar documento escolar obrigatório.']
])+note('<strong>Regras novas, escopo novo.</strong> O segundo responsável com acesso próprio, o histórico preservado entre perfis e o tratamento de cancelamento antecipado são requisitos desta proposta. Uma modalidade só é liberada quando consegue honrar esses compromissos. A equipe não precisa anunciar funcionalidades em preparação.','blue'))

add(INTERNAL,'publicos','Públicos e proposta de valor','Uma experiência. Quatro conversas diferentes.','Quem usa, quem decide e quem paga precisam estar claros em cada venda.',
table(['Público','Quem decide e paga','O que busca','Entrega central'],[
['Famílias','Responsável legal; criança usa.','Atividade de criação, continuidade e meios de apoiar o filho.','Jornada, ferramentas, projetos, Mapa e cursos para pais.'],
['Escola, contraturno','Direção adere; família paga a plataforma.','Atividade opcional que a escola consiga conduzir.','Turma, encontro mediado, materiais e acompanhamento.'],
['Escola, grade','Direção/mantenedora contratam; coordenação valida.','Percurso que cabe no calendário e permite acompanhar o trabalho.','Programa letivo, formação, tarefas e registros curriculares.'],
['Instituição parceira','Coordenação adere; família ou instituição pagam, conforme o modelo.','Atividade educacional integrada ao serviço que ela já presta.','Plano combinado, fatos da prática e conversa com a família.']
])+
grid([card('O que a marca diz','<p>“Criar jogos envolve escolher, organizar, testar e explicar. Aqui, seu filho encontra atividades preparadas para praticar esses movimentos.”</p>'),card('O que precisa ser mostrado','<p>Trecho de uma aula, projeto jogável, exemplo identificado como ilustrativo e relato do treino com a atividade que o originou.</p>')])+
'<h3>Critério de adequação</h3><p>Em casa, a proposta atende dos 5 aos 17 anos, com escolha do ponto de entrada e apoio próximo de um adulto nas idades iniciais. A idade sozinha não define o percurso: leitura, coordenação para usar o aparelho, experiência e interesse também contam. Na oferta escolar inicial, atendemos do 3º ao 9º ano com percursos por segmento. Necessidades de acessibilidade são levantadas antes da contratação e atendidas conforme os recursos concretos disponíveis.</p><p>Ensino médio e grupos com necessidades que exijam adaptações específicas recebem uma proposta com conteúdo e suporte previamente conferidos. A equipe pode recomendar uma experiência acompanhada antes da adesão.</p>')

add(INTERNAL,'treino','Treino de habilidades','O treino aparece na atividade.','O registro é útil quando descreve o que aconteceu e ajuda o adulto a escolher o próximo apoio.',
table(['Habilidade','Oportunidade de treino','Registro que faz sentido'],[
[title, action, evidence] for _,title,_,action,evidence in [
('plan','Planejar','','Escolher o objetivo do jogo e antecipar uma sequência.','Plano da criança, escolha registrada ou explicação antes da construção.'),
('split','Dividir o problema','','Separar um desafio em partes e escolher uma para resolver.','Partes definidas ou justificativa de como dividiu o trabalho.'),
('steps','Pensar em passos','','Organizar instruções e prever o que acontecerá.','Sequência produzida, previsão e resultado observado.'),
('test','Testar e corrigir','','Mudar algo para resolver um problema e verificar o efeito.','Objetivo verificado, alteração feita e explicação do que mudou.'),
('persist','Persistir','','Retomar o desafio, buscar uma pista ou mudar a estratégia.','Retomada observada, apoio usado e próximo passo realizado.'),
('create','Criar e mostrar','','Fazer escolhas próprias e apresentar a criação.','Projeto, escolha autoral e apresentação ou recado de entrega.')
]])+
'<div class="split"><div><h3>Três camadas de acompanhamento</h3>'+steps([
('A atividade oferecida','A aula marca quais habilidades podem ser treinadas e inclui uma escolha ou tarefa que as exercite.'),
('O que foi realizado','O sistema reúne conclusões, verificações e entregas. A redação descreve a ação, o período e o projeto.'),
('O que a criança explica','No fechamento de cada projeto, uma pergunta breve: “Qual foi sua escolha?”, “O que mudou?” ou “Como dividiu o desafio?”. Na instituição, o mediador pode registrar uma observação educacional curta.')
])+'</div>'+report_demo()+'</div>'+
note('<strong>Regra editorial.</strong> “Treinou planejamento ao organizar as partes do jogo” descreve a prática. “Aprendeu a organizar melhor a vida” exige observar outro resultado. A apresentação pode explicar onde a habilidade também é útil, sem atribuir uma mudança já comprovada à criança.')+
'<h3>Como ler o Mapa</h3><p>Mostrar datas, atividades e exemplos. Frequência é frequência de prática; não vira nível de inteligência, persistência ou atenção. A criança não perde valor por usar apoio ou precisar de mais tentativas. Poucos registros podem refletir poucas oportunidades de treino. Evitar barras que pareçam medir domínio e comparações entre alunos.</p><p>Nos registros históricos, manter a definição usada no período. Correções pedagógicas ficam identificadas, de modo que um relatório exportado continue compreensível depois. Na família, a dica de apoio leva a uma aula real do curso para pais. A escola recebe o recorte das suas tarefas; o profissional, o recorte do plano combinado.</p>')

ACCESS_ROWS=[
['Cursos e atividades da Jornada','Percurso disponível, nas aulas e tarefas','Percurso disponível, conforme a Jornada','Percurso disponível, conforme a Jornada'],
['Biblioteca Escolar','Pelo vínculo escolar, no segmento contratado','Pelo vínculo escolar ou coleção avulsa','Pelo vínculo escolar ou coleção avulsa'],
['Biblioteca de Autonomia e Convivência','Pelo vínculo com a instituição parceira','Pelo vínculo institucional ou coleção avulsa','Pelo vínculo institucional ou coleção avulsa'],
['Ferramentas de criação','Dentro das aulas e tarefas','Livres, conforme as liberações da Jornada','Livres, conforme as liberações da Jornada'],
['Crianças cobertas','Cada aluno com uma vaga','Até 2; extras contratáveis','Até 2; extras contratáveis'],
['Área e cursos para pais','Incluídos para a família do aluno','Incluídos','Incluídos'],
['Tarefas ou plano combinado','Da instituição que contratou a vaga','Dos vínculos ativos da criança','Dos vínculos ativos da criança'],
['Mural institucional','Do vínculo ativo, conforme autorização','Do vínculo ativo, conforme autorização','Do vínculo ativo, conforme autorização'],
['Mural e Clube dos Criadores','Não incluídos','Não incluídos','Incluídos, conforme idade e escolhas dos pais'],
['Arquipélago e ranking geral','Não incluídos','Não incluídos','Incluídos, conforme Jornada e escolhas dos pais'],
['Oficinas ao vivo','Contratação separada','Contratação separada','Contratação separada']
]
add(INTERNAL,'ofertas','Acessos e preços','Três acessos, cada um com uma função.','“Plano da família” é a assinatura do responsável. “Vaga” é o acesso educacional contratado por uma instituição. “Plano combinado” é o percurso de atividades proposto pelo profissional.',
table(['Entrega','Educacional','Essencial Parceiro','Comunidade dos Criadores'],ACCESS_ROWS)+
table(['Oferta','Preço proposto','Compromisso e pagamento'],[
['Essencial Parceiro','R$ 69,90/mês ou R$ 399 por 6 meses','Até 2 crianças. Mensal no cartão, até cancelar; 6 meses em pagamento único no Pix, sem renovação automática.'],
['Comunidade dos Criadores','R$ 97/mês ou R$ 970 por 12 meses','Até 2 crianças. Mensal no cartão, até cancelar; anual em pagamento único no Pix ou cartão à vista, sem renovação automática.'],
['Perfil extra','R$ 39,90 por criança/mês','Amplia o plano familiar. No semestral: R$ 239,40; no anual: R$ 478,80, cobrados junto do período.'],
['Grade Flexível','R$ 49,90 por aluno ativo/mês','Contrato mensal; aviso de saída de 30 dias.'],
['Grade Anual com reserva','R$ 39,90 por vaga/mês; mínimo de 50','Mínimo de R$ 1.995/mês por 12 meses. Reserva contratada; saídas não reduzem o piso.'],
['Vagas da instituição parceira','R$ 49,90 por vaga/mês; mínimo de 10','Mínimo de R$ 499/mês, Pix e nota para CNPJ; aviso de saída de 30 dias.'],
['Oficinas ao vivo','Preço, agenda e vagas em oferta própria','Não entram nos valores desta proposta.'],
['Cursos avulsos já vendidos','Mantêm o preço e o prazo da oferta contratada','Não obrigam assinatura nem concedem automaticamente o plano completo.']
])+
note('<strong>Conteúdo e liberações.</strong> A licença abre o conteúdo efetivamente publicado que integra o plano. A Jornada organiza o acesso pedagógico às aulas e ferramentas. Nenhuma dessas frases promete um catálogo futuro já disponível. A apresentação final de contratação informa o percurso pronto, o prazo e o suporte incluídos.')+
'<h3>Perfis extras e irmãos</h3><p>O responsável escolhe os dois perfis cobertos pelo plano. Um terceiro filho com vaga escolar continua acessando as aulas da própria escola, ainda que não tenha perfil extra familiar. Para usar o plano da família, precisa ser incluído na cobertura. Um vínculo institucional ativo de pelo menos uma criança torna a família elegível ao Essencial Parceiro; a instituição só acompanha as crianças efetivamente inscritas nela.</p><p>A inclusão de perfil extra no meio do período cobra apenas os dias restantes, a R$ 39,90/30 por dia, limitada ao valor mensal por ciclo de 30 dias. A próxima cobrança acompanha o vencimento do plano principal. Redução de perfis extras entra na renovação; em cancelamento de período antecipado, aplica-se a devolução proporcional.</p>')

add(INTERNAL,'contratacao','Vínculos e cobertura','Uma conta familiar, vínculos independentes.','A família conhece quem acompanha cada criança e decide sobre as conexões que dependem da sua autorização.',
steps([
('Entrada direta da família','Responsável abre a conta, verifica o e-mail, escolhe o plano e os perfis. Define os aparelhos, as preferências de participação e o primeiro percurso.'),
('Entrada pelo código da instituição','A página identifica a instituição, o modelo e o que ela verá. O responsável informa a criança e autoriza o acompanhamento quando cabível. O código inicia o pedido; a instituição confirma que a família pertence ao grupo.'),
('Quem já possui um plano familiar','A inscrição usa o plano vigente, sem cobrar outro. A tela explica o preço atual e a opção de troca. Acompanhamento e cobrança não são confundidos.'),
('Entrada pela grade escolar','A escola cadastra o aluno e entrega o bilhete individual. O aluno usa o equipamento autorizado desde a primeira aula, segundo as autorizações da escola. O responsável faz o primeiro acesso para ver o filho e autorizar os aparelhos de casa.'),
('Mais de um espaço','A família vê os compromissos com origem identificada. O professor vê as suas turmas; o profissional, as crianças que acompanha. A escola não recebe o nome nem qualquer sinal da clínica.')
])+
table(['Caso','Regra de cobertura'],[
['Dois filhos, uma escola paga apenas um','A vaga é do aluno, não da família. O plano familiar, se contratado, cobre os perfis escolhidos.'],
['Escola e clínica, mesma criança','Uma Jornada e dois vínculos. Uma assinatura familiar cobre o uso doméstico. Cada adulto acompanha seu recorte.'],
['Dois códigos de instituições diferentes','A família continua pagando um plano. Não há comissão nem disputa pela origem financeira. Cada instituição confirma apenas seu vínculo.'],
['Instituição paga a vaga; família assina','Na parceira, a criança sai da quantidade de vagas faturadas no próximo fechamento. Na grade, a escola mantém a vaga da turma, pois contrata o serviço escolar.'],
['Responsável também é professor','Uma identidade adulta, visões separadas. As funções da escola não concedem acesso aos dados de outras famílias.'],
['Pessoa aceita convite institucional','Aceitar um vínculo de trabalho não altera plano, cobrança ou titularidade da família.'],
['Compra de um curso avulso','Concede apenas o que aquela oferta inclui, pelo prazo contratado. Não muda a categoria de plano da conta.']
])+
'<h3>Dois responsáveis</h3><p>A família pode ter um segundo responsável com acesso próprio, por convite, e uma pessoa definida como contato financeiro. Ambos acompanham os perfis autorizados; só o contato financeiro altera cobrança. A autorização considera a relação de responsabilidade, não apenas o e-mail enviado pela escola. Conflitos, alterações de titularidade e restrições judiciais seguem atendimento humano, com registro e verificação proporcional ao caso. Nenhum adulto recebe dados apenas por conhecer nome e nascimento da criança.</p>')

add(INTERNAL,'ciclo-financeiro','Trocas e cancelamento','O responsável sabe quanto paga e até quando usa.','Regras comerciais iguais nas apresentações, no atendimento e no contrato.',
table(['Evento','O que acontece','O que a família precisa saber'],[
['Mensal recorrente','Renova no cartão até o cancelamento. Cancelar impede a próxima renovação; o acesso segue até a data paga.','Valor, data da próxima cobrança e botão de cancelamento visíveis na conta.'],
['Compra antecipada','Pagamento único de 6 ou 12 meses. Não renova automaticamente.','Lembretes 15 e 3 dias antes do fim. Nova contratação exige confirmação.'],
['Primeiros 7 dias','Devolução integral no pedido de arrependimento da contratação on-line.','Pedido pela área dos pais ou atendimento; sem exigência de justificar.'],
['Antecipado, depois de 7 dias','Família pode encerrar imediatamente com devolução proporcional dos dias futuros ou usar até o fim.','Proporção sobre o preço efetivamente pago, sem recalcular meses passados pelo preço cheio.'],
['Upgrade mensal','Comunidade passa a valer imediatamente. Cobra a diferença entre os planos pelos dias restantes do ciclo, mantendo o vencimento.','Resumo do valor antes da confirmação. Nunca duas assinaturas familiares.'],
['Downgrade mensal','Essencial começa na próxima renovação, se houver vínculo elegível.','Benefícios da Comunidade seguem até o fim do ciclo atual.'],
['Troca de plano antecipado','Programada para o fim do período. Para mudar antes, pode cancelar o saldo futuro e fazer nova contratação.','Nenhum segundo plano é cobrado sem a escolha expressa.'],
['Último vínculo institucional termina','Essencial vale até o fim do período pago e não renova. A família pode contratar a Comunidade.','Nada sobe automaticamente de R$ 69,90 para R$ 97.'],
['Falha de pagamento mensal','Aviso ao responsável e nova tentativa em 3 e 7 dias. Acesso familiar mantém carência de 7 dias após o vencimento.','Ao fim da carência, ficam disponíveis conta, consulta e exportação por 90 dias. A vaga escolar ativa continua.'],
['Família encerra acompanhamento','Vínculo e acesso do profissional terminam; a assinatura familiar segue até a família decidir cancelá-la.','Dois controles distintos: encerrar acompanhamento e cancelar plano.']
])+
note('<strong>Conta da devolução.</strong> Valor pago × dias futuros não usados ÷ dias totais do período contratado. Inclui os perfis extras do mesmo período. O pedido é processado em até 10 dias úteis; o prazo de visualização no cartão depende da instituição financeira. Falha de entrega e demais direitos legais são tratados além desta política comercial.')+
'<h3>Exemplos de troca</h3><p>Em um ciclo mensal de 30 dias, faltando 15 dias, a troca de R$ 69,90 para R$ 97 custa R$ 13,55 adicionais: diferença de R$ 27,10 × 15/30. No próximo vencimento, cobra R$ 97. O ciclo real usa a quantidade efetiva de dias entre vencimentos.</p><p>Em um anual de R$ 970 com 365 dias, restando 120 dias futuros não usados, o saldo proporcional é R$ 318,90, arredondado para centavos. Na execução, usa-se o calendário exato do período.</p><p><a href="https://planalto.gov.br/ccivil_03/leis/l8078compilado.htm" target="_blank" rel="noopener">Referência: Código de Defesa do Consumidor, especialmente arts. 46 a 49.</a> A devolução proporcional adicional é uma escolha comercial desta proposta, sem afastar outros direitos aplicáveis.</p>')

add(INTERNAL,'identidade','Continuidade da criança','O trabalho acompanha a criança.','Nome, e-mail ou escola podem mudar. Projetos e histórico precisam continuar compreensíveis para a família.',
grid([
card('Já existe um perfil','<p>O primeiro acesso da escola permite associar a matrícula ao perfil existente, com conferência do responsável. A escola não precisa criar uma segunda trajetória permanente.</p>','family'),
card('Houve atividade em dois perfis','<p>Definir um perfil principal. Preservar os projetos e o histórico anterior para consulta e exportação; a família recebe uma relação do que foi mantido.</p>','plan'),
card('O e-mail estava errado','<p>O vínculo não é mostrado à conta incorreta. A escola corrige o contato e emite novo bilhete; o atendimento confere a associação antes de liberar dados.</p>','shield')
],'three')+
'<h3>O que pode ser consolidado</h3><p>Projetos e materiais autorais podem ser recuperados com identificação de origem e data. XP, moedas, conclusão de aulas e certificados não são somados automaticamente. A equipe avalia aproveitamentos para evitar duplicidade, mantendo os registros originais consultáveis. A família recebe uma solução que preserve a produção, mesmo quando não for possível consolidar todos os indicadores.</p><h3>Saída e retorno</h3><p>O fim do plano interrompe novas atividades que dependem daquela licença. A família mantém consulta e exportação dos projetos e comprovantes por 90 dias. Depois desse prazo, há aviso antes da exclusão prevista na política de retenção. Compras independentes ainda válidas e vagas institucionais ativas mantêm seus acessos próprios. Retorno dentro da retenção reaproveita o histórico; depois de exclusão efetiva, não se promete recuperação.</p><p>Na saída da escola, o acesso educacional tem uma transição de 30 dias. Registros escolares sob responsabilidade da escola seguem a tabela de retenção do contrato, com exportação disponível ao encerramento. O encerramento do acompanhamento da clínica bloqueia a leitura do profissional imediatamente; seus registros profissionais obrigatórios ficam sob responsabilidade dele fora da plataforma.</p>')

add(INTERNAL,'familia-operacao','Experiência da família','Começar pequeno, acompanhar com sentido.','Uma rotina sugerida, ajustada à idade e à disponibilidade da família. Não há meta compulsória de tempo de tela.',
steps([
('Escolher o começo','Conhecer o interesse da criança e fazer uma primeira experiência guiada. O responsável sabe quais aulas estão disponíveis e qual plano contratou.'),
('Preparar o ambiente','Autorizar o computador ou tablet compatível, conferir áudio e reservar um período viável. Para os menores, combinar a presença do adulto.'),
('Criar em blocos de atividade','Sugestão inicial: duas sessões de 25 a 40 minutos por semana. A família pode encurtar, pausar ou organizar de outro modo.'),
('Conversar sobre uma escolha','Ao final de um projeto, a criança mostra o que fez. O adulto pergunta sobre uma decisão ou uma tentativa e usa o Mapa como apoio.'),
('Acompanhar a continuidade','Revisão semanal opcional das atividades e do próximo passo. A família ajusta limites e participação em espaços sociais, sem punição por ausência.')
])+
grid([card('Incluído no plano','<p>Aulas gravadas e atividades publicadas da Jornada, ferramentas conforme o plano, área dos pais, Mapa de prática, cursos para pais e atendimento de acesso e uso.</p>'),card('Acompanhamento humano','<p>Professor ou profissional acompanha quando existe vínculo com instituição. Na contratação direta, a equipe esclarece dúvidas de uso e encaminha dificuldades; tutoria particular e revisão individual de toda criação não fazem parte da assinatura.</p>')])+
note('<strong>Limites de uso.</strong> O responsável define tempo e preferências por criança. O resumo apresenta o uso total da plataforma e separa criação, aulas e jogo quando essa distinção estiver disponível. Atividade escolar agendada tem regra própria acordada com a família para evitar que um limite de lazer bloqueie uma aula obrigatória. Avisar antes do encerramento e oferecer salvamento e pausa.'))

add(INTERNAL,'escolas-operacao','Programa escolar','Um programa que cabe na sala de aula.','Dois caminhos de contratação. A escola oferece o professor mediador, os equipamentos, o espaço e a organização da turma.',
grid([
card('Contraturno','<p>Adesão opcional. Um encontro sugerido de 75 minutos por semana, turma inicial de 12 a 20 alunos e mediador da escola. A família mantém um plano familiar e a escola informa separadamente qualquer valor do serviço presencial.</p><p>A plataforma é paga ao Sistema Zero; professor, sala e atividade presencial são organizados pela escola. A proposta à família mostra os dois valores antes da inscrição.</p>','school'),
card('Grade curricular','<p>Um encontro de 50 minutos por semana. A escola contrata o acesso de todos os alunos das turmas atendidas e organiza a avaliação pedagógica. A família não precisa comprar um plano para cumprir atividades escolares.</p><p>O acesso educacional inclui as tarefas em casa, após o primeiro acesso da família, e as ferramentas necessárias dentro delas.</p>','plan')
])+
'<h3>Uma aula de 50 minutos</h3>'+table(['Momento','Duração sugerida','O que acontece'],[
['Objetivo e retomada','5 min','Professor apresenta o desafio e retoma a escolha anterior.'],
['Demonstração em partes','8 min','Trecho gravado, exemplo ou explicação curta; a turma sabe o que observar.'],
['Construção e experimentação','27 min','Alunos trabalham; mediador acompanha, usa pistas e organiza ajuda.'],
['Teste','5 min','Verificar o comportamento e identificar o que mudou.'],
['Explicação e fechamento','5 min','Registrar ou contar uma escolha e combinar o próximo passo.']
])+
'<h3>Percurso anual de referência</h3>'+table(['Período','8 encontros por período','Entrega para a coordenação'],[
['Primeiro bimestre','Entrada, rotina de criação, primeiro jogo e registro de uma escolha.','Ponto de partida, participação e adequação dos apoios.'],
['Segundo bimestre','Regras, condições, pontuação e ciclos de teste.','Projeto e exemplos de treino de lógica e correção.'],
['Terceiro bimestre','Autoria progressiva, decisões de projeto e temas digitais previstos no segmento.','Escolhas da criança e cobertura curricular documentada.'],
['Quarto bimestre','Projeto de fechamento, revisão, apresentação e síntese do percurso.','Mostra de Jogos e relatório do que foi trabalhado.']
],'32 encontros: 24 de construção e experimentação, 4 de revisão/conceitos digitais, 2 de apresentação e 2 de diagnóstico e síntese. O conteúdo concreto é definido por segmento.')+
note('<strong>Limite da promessa curricular.</strong> Jogos sustentam o eixo de Pensamento Computacional e parte de Cultura Digital. A oferta de disciplina completa exige os conteúdos adicionais de Mundo Digital e Cidadania Digital prontos e revisados para o segmento. Antes disso, vender como programa de criação de jogos e pensamento computacional, com a cobertura que efetivamente entrega.')+
'<h3>Ritmos diferentes</h3><p>A coordenação escolhe um percurso por segmento e confirma os pré-requisitos. Uma tarefa escolar não elimina as etapas da Jornada. Para quem já concluiu a aula, o professor oferece uma variação com nova escolha ou uma explicação; o relatório distingue “realizado antes” de “realizado nesta tarefa”. Para quem precisa de apoio, há atividade reduzida e tempo de retomada, sem comparação pública por velocidade.</p><p>Turma de implantação: 12 a 20 alunos com um mediador e um aparelho compatível por aluno. Acima de 20, dividir grupos ou acrescentar um segundo adulto; a escola combina isso no plano de implantação. Duplas só entram com papéis alternados e registro da participação individual. A falta de equipamentos não é resolvida apenas aumentando a turma.</p><h3>Nota e relatório</h3><p>As verificações mostram comportamento do projeto e conclusão das atividades. A decisão de atribuir nota é do professor, com critérios informados antes da tarefa, oportunidades de ajuste e alternativas de acessibilidade. Cliques, tempo conectado e velocidade não geram nota. O relatório curricular mostra a habilidade prevista, a atividade, o período e os registros; não certifica sozinho domínio nem adequação integral da escola.</p>')

add(INTERNAL,'implantacao','Formação e implantação','O mediador ensaia antes de receber a turma.','A formação inicial tem quatro horas e termina com um plano de primeira aula viável.',
steps([
('Preparação, 2 horas','Aulas gravadas sobre a experiência, a Jornada, as seis habilidades, as pistas, as tarefas e a leitura do acompanhamento. O mediador realiza um pequeno projeto.'),
('Ensaio, 1 hora','Encontro orientado para praticar login, crachá, início de aula, ajuda a um aluno e encerramento. Conferir equipamentos reais e combinar a atividade alternativa.'),
('Planejamento, 1 hora','Coordenação e mediadores escolhem o grupo, o calendário, o primeiro conjunto de aulas, os apoios e os critérios de acompanhamento.'),
('Primeiras duas semanas','Ponto de contato definido, revisão de acessos e uma conversa de ajuste. Não há promessa de atendente acompanhando toda aula ao vivo.'),
('Continuidade','Trilha opcional de mediação e trilha técnica para quem quer aprofundar a criação. Uma reunião mensal de 30 minutos com o ponto focal institucional durante o piloto e nos três primeiros meses de contrato.')
])+
table(['Responsável','Antes da primeira aula','Durante o programa'],[
['Sistema Zero','Demonstração; conferir adequação; disponibilizar percurso pronto, formação e guia de aula; revisar acesso com o ponto focal.','Manter conteúdo contratado, esclarecer dúvidas de uso, tratar falhas e entregar registros previstos.'],
['Gestão/coordenação','Escolher mediadores e substituto; reunir autorizações; confirmar aparelhos, internet e horários; comunicar famílias.','Organizar turma, substituição de professor, calendário, cobrança própria e acompanhamento pedagógico.'],
['Mediador','Concluir formação, testar o primeiro projeto e conhecer os apoios.','Conduzir encontros, acompanhar tarefas, orientar escolhas, conversar com família e encaminhar dúvidas.'],
['Responsável familiar','Fazer o primeiro acesso, confirmar o filho, autorizar aparelhos domésticos e conhecer a rotina.','Apoiar o uso em casa, definir preferências e procurar o canal apropriado.']
])+
'<p>A formação inicial cobre uma equipe de até quatro mediadores por unidade. Reposição usa a parte gravada e o próximo ensaio coletivo disponível. Formação exclusiva adicional, visita presencial ou acompanhamento fora desse escopo recebe proposta específica. O contrato identifica o ponto focal do Sistema Zero, o da instituição e seus substitutos.</p>'+note('<strong>Sem internet ou com equipamento indisponível.</strong> Usar a atividade de papel prevista no guia: ordenar instruções, desenhar a regra ou testar uma sequência com colegas. Registrar o que foi trabalhado e retomar a criação digital no encontro seguinte. Não expor dados ou projetos do aluno anterior no computador compartilhado.'))

add(INTERNAL,'instituicoes-operacao','Instituições parceiras','A instituição combina o percurso. A família acompanha.','Clínicas, consultórios com CNPJ, projetos educativos, reforço e espaços maker podem usar o mesmo programa educacional, com responsabilidades adaptadas ao seu serviço.',
grid([
card('Modelo indicação educacional','<p>A família paga R$ 69,90/mês ou R$ 399/6 meses ao Sistema Zero. O profissional combina as atividades no âmbito do serviço que já presta e informa sua própria remuneração à família.</p><p>A instituição não recebe comissão pela assinatura. Quem já possui a Comunidade usa o plano vigente.</p>','family'),
card('Modelo vagas contratadas','<p>A instituição contrata o acesso Educacional: R$ 49,90 por vaga/mês, mínimo de 10 vagas. Oferece às famílias um programa próprio, com preço e serviço de acompanhamento discriminados.</p><p>A vaga inclui as aulas e ferramentas dentro das atividades. O uso livre e a comunidade social dependem do plano da família.</p>','institution')
])+
'<h3>O plano combinado</h3><p>Define um conjunto de aulas disponível, uma frequência sugerida, até três habilidades a exercitar e um objetivo educacional em linguagem cotidiana. Exemplo: “organizar as partes do jogo antes de começar”. A família conhece o que será acompanhado, por quem e por quanto tempo.</p><p>O profissional recebe fatos de realização e pode perguntar à família sobre o processo. A conversa institucional é com o responsável. Não há conversa privada entre profissional da clínica e criança pela plataforma. A coordenação vê a operação da equipe e as vagas; só um substituto designado e autorizado acessa o plano individual quando necessário.</p><h3>O que sustenta a parceria</h3>'+bullets([
'Atividade educacional preparada para integrar o serviço real da instituição.',
'Percurso combinado e fatos organizados para apoiar a conversa com a família.',
'Formação de mediadores e ambiente identificado com o nome da instituição.',
'Programa próprio com remuneração pelo acompanhamento efetivamente prestado, informado em contrato separado.',
'Participação voluntária em um diretório de instituições, com autorização de uso da marca. Nenhum volume de novos clientes é prometido.'
])+
note('<strong>Clínica.</strong> O programa é opcional e educacional. Não é condição para atendimento, não promete tratamento nem substitui avaliação profissional. Diagnósticos e notas clínicas ficam fora do objetivo e dos recados. Caso sejam enviados, o acesso é restrito e o atendimento orienta a correção ou remoção conforme a finalidade e os direitos aplicáveis.')+
'<h3>Bolsas e autoria</h3><p>Encerrar a regra de uma cortesia por 20 pagantes. Em seu lugar, o Sistema Zero aprova um orçamento semestral de bolsas e recebe indicações por necessidade de acesso, com decisão independente do volume de vendas. O beneficiário e o prazo ficam documentados; a bolsa cobre uma criança. Não existe comissão, desconto pessoal ao profissional ou posição privilegiada no diretório por encaminhamento.</p><p>Autoria remunerada de cursos pode existir em contrato separado de produção e licenciamento, com entregas, crédito autoral e remuneração próprios. Não é benefício garantido da parceria nem contrapartida pela indicação de famílias.</p><p>Essa separação é uma recomendação de desenho comercial apoiada nas <a href="https://site.cfp.org.br/wp-content/uploads/2022/06/WEB_29535_Codigo_de_etica_da_profissao_14.04-1.pdf" target="_blank" rel="noopener">regras éticas do CFP sobre remuneração e encaminhamento</a>. Cada instituição de saúde confere também as regras da sua profissão e do serviço prestado.</p>')

add(INTERNAL,'visibilidade','Papéis e informações','Cada adulto vê o que precisa para cumprir seu papel.','A família encontra uma explicação simples dos vínculos e do que é compartilhado.',
table(['Informação','Responsável','Professor','Gestão da escola','Profissional da parceira'],[
['Atividades e habilidades','Dos filhos autorizados, em todos os contextos.','Das suas tarefas e turmas.','Das tarefas da própria escola, por turma e aluno.','Do plano das crianças que acompanha.'],
['Projetos','Dos filhos, incluindo a produção pessoal.','Das atividades que propôs, para olhar e orientar.','Somente quando necessário ao acompanhamento escolar, com permissão e registro.','Das atividades do plano, para olhar e orientar.'],
['Dados de casa e tempo de uso','Dos filhos autorizados.','Não recebe uso doméstico geral.','Não recebe uso doméstico geral.','Não recebe uso doméstico geral.'],
['Recados','Conversas dos filhos com professor e conversas próprias.','Da sua turma e das famílias vinculadas.','Acesso excepcional à conversa escolar, com finalidade e registro.','Conversa com responsáveis das crianças que acompanha.'],
['Pagamento familiar','Contato financeiro da família.','Não.','Somente elegibilidade de inscrição no contraturno; nunca fatura.','Não.'],
['Outra instituição','Vínculos dos filhos autorizados.','Não.','Não.','Não.'],
['Operação da parceira','Vínculos dos próprios filhos.','Não.','Não.','Coordenação vê equipe, lista operacional e vagas; o plano individual fica com o profissional designado.']
])+
'<h3>O que pertence a quem</h3><p>Projetos, histórico pessoal e certificados acompanham a criança dentro das condições de retenção. Turmas, calendário, tarefas, observações educacionais e documentos escolares pertencem ao contexto institucional, com os direitos de acesso do aluno e dos responsáveis preservados. Certificado de curso registra conclusão do curso, não um nível de inteligência ou habilidade socioemocional.</p><p>A equipe do Sistema Zero acessa informações para atendimento ou operação necessários, com motivo, pessoa responsável e registro. O atendimento comercial não recebe listas de alunos ou dados do plano da clínica. Solicitações de acesso, correção, cópia e exclusão são recebidas pelo canal da área dos pais ou ponto focal institucional e encaminhadas ao responsável pelo tratamento.</p>')

add(INTERNAL,'convivencia','Convivência e proteção','Participar com escolhas claras e apoio adulto.','As proteções fazem parte da experiência oferecida e precisam ser explicadas em linguagem simples.',
table(['Espaço','Regra proposta'],[
['Mural institucional','Fechado aos participantes do espaço; na escola, separado por segmento. O aluno e o responsável conhecem quem pode ver.'],
['Mural de clínica','Desligado por padrão. Ativação requer decisão da coordenação e autorização familiar específica. Participar pode revelar o vínculo com a instituição; recusar não prejudica o acesso às atividades.'],
['Mural dos Criadores','Incluído na Comunidade, conforme as preferências do responsável e a idade. Publicar é uma escolha; existe alternativa de entrega reservada para concluir uma atividade.'],
['Mesmo projeto em espaços diferentes','Um destino social ativo por vez. Mudar de destino exige confirmação e não leva comentários ou o nome da clínica para outro espaço. A cópia privada do projeto permanece.'],
['Clube dos Criadores','Participação moderada e autorizada. Clube escolar próprio fica fora da oferta inicial.'],
['Rankings','Geral apenas na Comunidade e com escolha dos pais. O escolar fica fora da oferta inicial; não integra nota ou promessa de aprendizagem. Clínica não tem ranking.'],
['Recados','Professor e aluno no contexto escolar, visíveis aos responsáveis. Profissional da parceira conversa com o responsável. Sem contato privado de desconhecidos.'],
['Moderação','Equipe acompanha denúncias; instituição pode ocultar conteúdo do seu espaço. Quem denunciou recebe retorno e quem publicou pode pedir revisão.'],
['Recompensas','Reconhecem criações e trajetórias sem exigir presença diária. Ausência não apaga conquistas nem gera cobrança à criança.']
])+
'<h3>Inteligência artificial na experiência</h3><p>O programa precisa funcionar com as aulas, as pistas e o mediador quando a conversa com IA estiver desligada. No uso escolar, adotar as restrições por etapa: sem IA generativa/conversacional até o 5º ano; nos anos finais, uso mediado pelo professor; no ensino médio, política pedagógica da gestão e supervisão cabível. O responsável pode restringir mais.</p><p>A regra institucional acompanha as atividades oferecidas pela escola, inclusive em casa. Para o perfil ligado a uma escola, esta proposta mantém a política escolar mais restritiva em toda a experiência até que seja possível explicar e operar claramente os contextos separados. Isso é uma escolha de produto conservadora, não uma afirmação de que a escola controla todo uso privado do aluno. Com mais de um vínculo escolar, prevalece a regra mais restritiva aplicável. A autorização de uso pelo professor vale só para a aula e expira ao final dela; não fica ligada indefinidamente.</p><p>A IA não atribui diagnóstico, perfil psicológico ou nota de produção autoral. A cota e os recursos disponíveis são informados ao responsável antes da compra, conforme a oferta vigente. O esgotamento da cota não bloqueia as aulas e verificações previstas no percurso.</p><p class="quiet">Referência: <a href="https://www.gov.br/mec/pt-br/assuntos/noticias/2026/novembro/entenda-as-novas-regras-para-o-uso-de-ia-na-educacao-basica/" target="_blank" rel="noopener">orientações do MEC sobre as diretrizes de IA na educação, novembro de 2026</a>. A aplicação ao serviço e aos contratos deve usar o texto normativo vigente.</p>')

add(INTERNAL,'atendimento','Atendimento e capacidade','O serviço cabe na agenda da equipe.','Atendimento regular de segunda a sexta-feira, das 9h às 18h, horário de Brasília, exceto feriados nacionais. Não há plantão de aula ao vivo incluído.',
table(['Demanda','Canal e responsável','Compromisso de primeira resposta'],[
['Acesso, cobrança e aparelho doméstico','Responsável procura a área dos pais; atendimento Sistema Zero.','Até 1 dia útil.'],
['Dúvida sobre uma atividade escolar','Aluno ou família fala com o professor. Professor encaminha à central do mediador quando necessário.','Sistema Zero responde ao mediador em até 1 dia útil. A escola define seu prazo às famílias.'],
['Plano da parceira','Responsável fala com o profissional designado.','Prazo e frequência de retorno definidos no plano da instituição.'],
['Turma inteira impedida de entrar','Ponto focal institucional usa o canal prioritário informado na implantação.','Triagem em até 2 horas úteis; atualização em cada dia útil até resolução ou alternativa.'],
['Denúncia de conteúdo ou contato','Ferramenta de denúncia; moderação do Sistema Zero e ponto focal quando institucional.','Triagem em até 1 dia útil; conteúdo de risco recebe restrição preventiva ao ser identificado.'],
['Cancelamento, cópia ou correção de cadastro','Área dos pais ou atendimento, com confirmação proporcional da identidade.','Até 1 dia útil para acolhimento e orientação do prazo de execução.']
])+
note('<strong>Resposta e solução são coisas diferentes.</strong> Os prazos acima são de primeira resposta humana. Quando houver falha sem solução imediata, informar o responsável pelo caso, o próximo retorno e a atividade alternativa. Se uma falha atribuível ao Sistema Zero impedir o serviço escolar por mais de um dia útil, creditar proporcionalmente o período afetado na próxima fatura, com registro do alcance.')+
'<h3>Como dimensionar</h3><p>Registrar separadamente horas de implantação, formação, atendimento, conteúdo e venda. Antes de abrir nova turma, reservar pelo menos 30% da capacidade semanal para variação e incidentes. Exemplo de planejamento, não dado observado: 20 horas semanais disponíveis para atendimento × 70% ÷ 2 horas por instituição = capacidade de 7 instituições. A medida real do piloto substitui essa hipótese.</p><p>Responsabilidades são atribuídas por função: direção do produto, coordenação pedagógica, relacionamento institucional, atendimento/moderação e financeiro. Uma pessoa pode acumular funções, mas cada conta institucional tem um titular e um substituto identificados. O limite de capacidade reduz novas entradas; não reduz silenciosamente a entrega já contratada.</p><h3>Exceções de serviço</h3><p>Visitas presenciais, formação exclusiva adicional, integração curricular personalizada e atendimento fora do horário comercial só entram em proposta específica. A equipe informa antes da contratação se algum segmento, aparelho ou adaptação não pode ser atendido.</p>')

add(INTERNAL,'faturamento','Faturamento institucional','Reserva anual ou quantidade mensal. Sem salto escondido.','A modalidade de contratação explica a diferença de preço. O número de alunos não transforma sozinho um contrato mensal em anual.',
school_calc()+
table(['Regra','Aplicação'],[
['Grade Anual','Mínimo contratado de 50 vagas; R$ 1.995/mês durante 12 meses. Acima de 50, R$ 39,90 por vaga. Expansão passa ao fechamento seguinte e eleva a reserva até a revisão anual.'],
['Grade Flexível','R$ 49,90 por aluno ativo no dia 1º, sem piso de 50. A escola pode optar pelo anual antes do próximo ciclo; a mudança exige aceite do compromisso.'],
['Parceira com vagas','R$ 49,90 por vaga, mínimo de 10. Acima do mínimo, conta a maior quantidade entre vagas reservadas no contrato e crianças ativas sem plano familiar no fechamento.'],
['Entrada no meio do mês','Acesso imediato; primeira cobrança no fechamento seguinte. Não há cobrança retroativa por aluno.'],
['Saída no meio do mês','O fechamento daquele mês permanece. A saída reduz o mês seguinte no Flexível, respeitando o mínimo da parceira; não reduz a reserva anual.'],
['Substituição','Vaga pode ser usada por outro aluno da mesma unidade no ciclo seguinte. Não transfere o perfil nem os projetos da criança que saiu.'],
['Pagamento','Fechamento dia 1º, demonstrativo até dia 3, vencimento dia 10, Pix e nota para CNPJ. Se a nota precisar de ajuste, tratar antes do vencimento.'],
['Atraso','Avisar gestão após o vencimento e negociar regularização. Após 15 dias, suspender novas ampliações; manter atividades dos alunos durante a negociação. Sem regularização em 30 dias, encerrar com transição educacional de 30 dias e aviso aos responsáveis pela escola.'],
['Saída do contrato','Flexível e parceira: aviso de 30 dias. Anual: 12 meses de compromisso; saída antecipada por conveniência com aviso de 60 dias e compensação limitada a 1 mensalidade, sem cobrança de todas as parcelas restantes. Descumprimento do serviço tem tratamento próprio.'],
['Renovação e reajuste','Proposta 60 dias antes do fim anual; aceite expresso, sem renovação anual automática. Mensais podem ter reajuste anual informado com 30 dias e direito de encerrar. Contratos em curso preservam preço até completar 12 meses.']
])+
note('<strong>Exemplo de escolha.</strong> Com 49 alunos, o Flexível custa R$ 2.445,10/mês. A escola pode escolher 50 vagas anuais por R$ 1.995/mês, assumindo o prazo mínimo. O preço menor remunera o compromisso de reserva, não uma virada automática na contagem de alunos.')+
'<p>Unidade, segmentos, quantidade inicial, calendário, mediadores e entregas ficam no quadro de contratação. Visita presencial e serviço ministrado pela própria escola não entram na fatura da plataforma. Na grade, a existência de plano familiar não desconta a vaga escolar: a contratação também cobre organização, formação e acompanhamento da turma.</p>')

add(INTERNAL,'economia','Economia da operação','Medir a contribuição antes de expandir.','As multiplicações de preço por cliente são receita bruta. A operação precisa incluir o tempo da equipe, inclusive dos fundadores.',
'''<div class="calculator"><h3>Simulação de contribuição mensal</h3><div class="form-grid"><div class="field"><label for="margin-revenue">Receita mensal (R$)</label><input id="margin-revenue" value="1995" type="number" min="0" max="1000000" data-margin-calc></div><div class="field"><label for="margin-hours">Horas de equipe no mês</label><input id="margin-hours" value="6" type="number" min="0" max="10000" data-margin-calc></div><div class="field"><label for="margin-hourly">Custo por hora (R$)</label><input id="margin-hourly" value="60" type="number" min="0" max="10000" data-margin-calc></div><div class="field"><label for="margin-other">Outros custos no mês (R$)</label><input id="margin-other" value="500" type="number" min="0" max="1000000" data-margin-calc><p class="hint">Inclua impostos, pagamentos, uso, moderação, implantação e aquisição amortizadas.</p></div></div><div class="calc-result" id="margin-result" aria-live="polite"><strong>R$ 1.135,00</strong>Exemplo com valores ilustrativos; ative JavaScript para simular.</div></div>'''+
table(['Indicador','Como calcular','Uso na decisão'],[
['Contribuição por instituição','Receita líquida de tributos e taxas menos custos diretamente atribuíveis e horas de atendimento.','Identificar se aquela modalidade remunera a operação.'],
['Custo de implantação','Horas de preparação e formação × custo da hora + materiais e despesas.','Distribuir pelo prazo de permanência contratado, sem esconder o esforço inicial.'],
['Custo de aquisição','Horas de venda, demonstrações, deslocamento e campanhas ÷ novos contratos.','Conferir em quantos meses a contribuição recupera o investimento.'],
['Migração de plano','Quantidade que saiu de R$ 97 para R$ 69,90 × R$ 27,10, comparando períodos equivalentes.','Separar aquisição nova de receita apenas transferida para preço menor.'],
['Receita recebida antecipadamente','Valor de caixa, separado da receita de cada mês e da reserva para cancelamentos.','Não comprometer todo o Pix anual antes de prestar o serviço.'],
['Custo editorial','Horas de roteiro, gravação, revisão e publicação.','Incluir no planejamento da empresa e no cálculo de sustentabilidade do catálogo.']
])+
'<p>Não atribuir margem observada aos exemplos iniciais. Como hipótese de gestão, buscar contribuição positiva em cada contrato e, após estabilização, pelo menos 40% sobre a receita líquida antes das despesas gerais e da produção editorial não alocada. Essa meta é recomendação de planejamento, não evidência de preço validado. Se o piloto exigir suporte acima da capacidade, ajustar a entrega, o preço de novas contratações ou o limite de entradas.</p>')

add(INTERNAL,'comercial','Operação comercial','Uma demonstração real antes de uma promessa grande.','Cada porta tem um próximo passo claro e um responsável pela continuidade.',
table(['Etapa','Família','Escola','Instituição parceira'],[
['Descoberta','Mostrar uma criação e o treino envolvido.','Conversa com direção e coordenação sobre grupo, calendário e objetivo.','Conversa com coordenação sobre uso educacional e acompanhamento.'],
['Demonstração','Ver trecho de aula e exemplo do acompanhamento.','Ver uma aula, uma tarefa e o tipo de relatório; ensaiar com o mediador.','Ver um plano combinado, o recorte de dados e o relato à família.'],
['Adequação','Conferir idade, apoio, aparelho e plano.','Conferir segmento, equipamentos, professor, cobertura e orçamento.','Conferir responsáveis, autorizações, remuneração do serviço e modelo de contratação.'],
['Proposta','Preço, recorrência, conteúdo disponível, cancelamento e cobertura dos filhos.','Quadro de contratação e plano do piloto ou do período letivo.','Termo de parceria e, quando houver, anexo de vagas e acompanhamento.'],
['Ativação','Primeiro acesso, aparelho, primeiro projeto e orientação aos pais.','Formação, cadastro, bilhetes ou código, ensaio e primeira turma.','Formação, código, inscrição e primeiro plano combinado.'],
['Acompanhamento','Ajuda ao primeiro uso e relato do treino.','Revisão em duas semanas e leitura mensal do uso e suporte.','Revisão dos planos e da comunicação com responsáveis.'],
['Continuidade','Acesso à conta e decisão de renovar.','Revisão de resultados e proposta para o próximo período.','Decisão de manter, ampliar ou encerrar, preservando o histórico.']
])+
'<h3>Como apresentar as ofertas</h3><p>Os três arquivos comerciais desta entrega são independentes do manual. Usá-los na conversa, com o modo “Apresentar”, e enviar apenas o arquivo do público adequado. A apresentação descreve o programa proposto; o fechamento usa uma proposta formal com condições vigentes, disponibilidade e data. O documento não cobra nem coleta cadastros.</p><h3>Objeções e respostas</h3>'+faq([
('“Meu filho só vai seguir um vídeo?”','A demonstração precisa mostrar escolhas, testes e autoria progressiva. Confirmar o ponto de entrada e o apoio necessário. Não prometer autonomia completa na primeira aula.'),
('“Nossa professora não sabe programar.”','Convidá-la a fazer a atividade e o ensaio de mediação. A formação prepara a condução do percurso contratado; dificuldades não previstas entram no suporte ao mediador.'),
('“Já temos robótica ou programação.”','Comparar objetivo, tempo, autoria, acompanhamento e custo do programa que a escola já usa. O Sistema Zero só entra se resolver uma necessidade concreta.'),
('“O relatório prova que ele aprendeu?”','Ele documenta prática, tarefas e projetos. Explicações e observações complementam a leitura; conclusão automática não equivale a domínio geral.'),
('“A escola já paga e vocês vão cobrar de novo?”','A família pode cumprir integralmente as atividades escolares com a vaga da escola. Um plano familiar é opcional e acrescenta uso livre e, conforme a opção, a comunidade ampla.'),
('“A parceria traz pacientes?”','O diretório facilita conhecer instituições participantes. O Sistema Zero não promete volume de clientes e não remunera encaminhamentos da saúde.')
])+
note('<strong>Aquisição e privacidade.</strong> Campanhas usam públicos e contatos obtidos para fins comerciais de forma apropriada. Não usar lista escolar, dificuldade de aluno, recado clínico ou desempenho para disparar oferta. Na área dos pais, apresentar as opções de acesso de forma contextual e transparente, sem perfilamento por dificuldades ou pressão sobre a criança.'))

add(INTERNAL,'pilotos','Pilotos e expansão','Cada etapa precisa produzir uma decisão.','Calendário de referência: preparação em dez/2026 e jan/2027; parceira no primeiro trimestre; contraturno no segundo; grade no segundo semestre. A prontidão determina o início real.',
table(['Etapa','Experiência proposta','Critério recomendado de passagem'],[
['Famílias atuais','4 semanas com relatos do treino e exemplos conferidos.','Dados e textos corretos nos casos revisados; pais compreendem a diferença entre prática e domínio; nenhum prejuízo aos acessos contratados.'],
['Primeira parceira','8 semanas, 10 a 20 crianças, coordenação e profissional designados.','Plano usado semanalmente por pelo menos 80% dos mediadores designados; famílias concluem inscrição e entendem o compartilhamento; dificuldades e horas de suporte registradas.'],
['Parceira independente','Segundo contrato sem relação anterior, pago no modelo escolhido.','Aceite do preço e da entrega sem promessa adicional informal; contribuição positiva e uso durante o período.'],
['Contraturno','8 encontros, 12 a 20 alunos, professor e substituto da escola.','90% dos inscritos previstos entram na primeira aula; ao menos 75% concluem o projeto combinado, considerando adaptações; maioria das aulas conduzida pelo mediador sem intervenção da equipe.'],
['Grade de um segmento','Um bimestre, 8 encontros, contrato de piloto e critério de avaliação prévio.','Atividades adequadas ao segmento; amostra de projetos e explicações revisada; suporte estabilizado; direção disposta a contratar o período seguinte pelo preço previsto.'],
['Expansão','Novas turmas em etapas, respeitando a capacidade.','Percurso e formação prontos, contribuição positiva, suporte regular de até 2 horas por instituição/semana após implantação e reserva de capacidade de 30%.']
])+
note('<strong>Esses números são metas propostas, não resultados observados.</strong> A equipe registra numerador, denominador, janela e motivo de ausência. Turmas pequenas não demonstram eficácia geral. O propósito do piloto é decidir se o serviço funciona naquele contexto e o que precisa mudar.')+
'<h3>Condição comercial do piloto</h3><p>O padrão é um piloto pago de oito semanas, com preço da modalidade: famílias usam seus planos; escola na grade pode contratar o Flexível por dois ciclos. Se houver isenção, ela aparece por escrito, com custo interno, fim definido e proposta do período seguinte já apresentada. Uma turma gratuita demonstra uso, não disposição de pagar. Não há renovação automática de piloto nem obrigação de depoimento.</p><h3>Condição para vender o ano letivo</h3>'+bullets([
'Percurso de 32 encontros pronto, revisado e adequado ao segmento contratado.',
'Formação, mediador, substituto e equipamentos conferidos.',
'Cobertura curricular validada para aquilo que será anunciado; módulos adicionais prontos se a oferta for de disciplina completa.',
'Regras de acesso, troca, preservação e encerramento honradas pela experiência.',
'Responsáveis identificados por atendimento, financeiro e relação institucional; contratos compatíveis com a entrega.',
'Calendário de apresentação e decisão acordado com a escola. A data de implantação só é prometida depois da conferência de capacidade.'
])+
'<p>Metas de quantidade de escolas para 2028 são objetivos de planejamento e só permanecem se a operação passar por esses critérios. Ensino médio, clubes escolares, ranking escolar, visitas e currículos personalizados entram em escopos posteriores, sem serem usados para fechar a oferta inicial.</p>')

add(INTERNAL,'decisoes-casos','Casos e decisões','A equipe responde da mesma forma.','Casos para treinamento do atendimento e revisão da proposta formal.',
table(['Situação','Resposta operacional'],[
['Já paga R$ 97 e entra na clínica','Inscreve com o plano atual, sem nova assinatura. Pode pedir Essencial no próximo vencimento mensal; perde apenas os benefícios exclusivos desse plano quando a troca entrar.'],
['Escola paga e família não faz primeiro acesso','Aluno usa na escola conforme autorizações institucionais. A escola reenvia o bilhete; atendimento ajuda a família. Acesso doméstico depende da confirmação do responsável.'],
['Família tem 3 filhos, todos com vaga da escola','Cada aluno usa a própria vaga. O plano familiar opcional cobre 2; incluir o terceiro no uso livre requer perfil extra.'],
['Termina a clínica, mas continua no contraturno','Permanece elegível ao Essencial por outro vínculo ativo. Clínica deixa de ver a criança.'],
['Instituição muda de modelo de contratação','Vale para novas entradas e renovações acordadas. Não cancela um plano familiar já pago ou cria cobrança sem pedido.'],
['Família sai do programa presencial da escola','Escola encerra o vínculo e informa a família. Assinatura familiar é gerida pela família; o Essencial não renova sem outro vínculo.'],
['Escola decide encerrar','Coordenação exporta seus registros; familiares recebem orientação de continuidade. Acesso educacional tem transição de 30 dias. Contratação familiar é opcional.'],
['Mediador deixa a instituição','Retirar o acesso e designar substituto. Planos e tarefas permanecem no espaço; continuidade não depende da conta pessoal do ex-mediador.'],
['Criança precisa de mais tempo','Ajustar tarefa e apoios. Tempo e tentativas não retiram pontos. A adaptação é explicada à família e documentada no contexto da tarefa.'],
['Criança não quer publicar','Entrega reservada ou apresentação ao mediador conclui o objetivo previsto. Publicação social não é uma exigência de acesso.'],
['Aparelho fica sem conexão ao sair','Avisar, preservar trabalho pendente de forma reservada e impedir sua exposição ao aluno seguinte. A escola usa o procedimento de contingência.'],
['Responsável pede exclusão','Explicar impacto, conferir identidade e tratar cada categoria de dado segundo finalidade e obrigação aplicável. Não prometer apagar documento que a escola precisa legalmente conservar.']
])+
'<h3>Documentos para cada modalidade</h3>'+bullets([
'Família: resumo da oferta, preço e renovação, condições de acesso, cancelamento, privacidade e autorizações sociais.',
'Escola: proposta com modalidade e vagas, calendário, conteúdo por segmento, formação, responsabilidades, faturamento e acordo de dados.',
'Parceira: termo com finalidade educacional, papéis, autorizações e encerramento; anexo de vagas quando ela paga.',
'Piloto: início e fim, grupo, preço ou isenção explícita, critérios de leitura, devolutiva e escolha sobre continuidade.'
])+'<p>Os termos finais precisam refletir as decisões adotadas. Nenhum contrato de saúde é criado por esta proposta. O cuidado com dados e os limites de finalidade são definidos por operação; “o responsável autorizou” não substitui verificar o melhor interesse da criança. <a href="https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia_legitimo_interesse.pdf/@@download/file" target="_blank" rel="noopener">Referência: orientação da ANPD sobre dados de crianças e adolescentes e bases legais.</a></p>')

add(INTERNAL,'fontes','Base e adoção','O que fundamenta a proposta.','Fontes de contexto e decisões recomendadas são mantidas separadas. Nenhum exemplo ilustrativo é apresentado como resultado real de aluno ou instituição.',
'<div class="sources"><ol><li><strong>Proposta de referência.</strong> “Sistema Zero Famílias e Escolas.html”, fornecida pela usuária, pranchas 3 a 8. Complementada pelo Canvas e pelos textos em <code>docs/familias-e-escolas/especificacao/</code>.</li><li><strong>Regras e estado da frente.</strong> <code>REGRAS-DE-NEGOCIO.md</code>, <code>PLANO.md</code> e <code>CONTROLE.md</code>, consultados no repositório em 29/11/2026. Servem para identificar a referência e as diferenças; não demonstram que cada requisito desta nova proposta esteja disponível.</li><li><strong>Currículo e criação.</strong> <code>docs/jornada-do-criador.md</code> e definição das habilidades da plataforma. Materiais planejados não são tratados como cursos já publicados.</li><li><a href="https://planalto.gov.br/ccivil_03/leis/l8078compilado.htm" target="_blank" rel="noopener">Código de Defesa do Consumidor</a><p>Base para informação prévia da contratação e direito de arrependimento. A devolução proporcional adicional é recomendação comercial própria.</p></li><li><a href="https://www.ba.gov.br/educacao/noticias/2025-03/1725/cne-publica-diretrizes-para-educacao-digital-e-uso-de-celular" target="_blank" rel="noopener">Secretaria de Educação da Bahia: diretrizes de educação digital e integração curricular, 2025</a><p>Contexto curricular; não equivale à certificação de cobertura completa deste programa.</p></li><li><a href="https://www.gov.br/mec/pt-br/assuntos/noticias/2026/novembro/entenda-as-novas-regras-para-o-uso-de-ia-na-educacao-basica/" target="_blank" rel="noopener">MEC: uso de IA na educação básica, novembro de 2026</a><p>Referência para restrições por etapa. Restrições por contexto e etapa são política de produto; a interpretação normativa usa o texto vigente.</p></li><li><a href="https://site.cfp.org.br/wp-content/uploads/2022/06/WEB_29535_Codigo_de_etica_da_profissao_14.04-1.pdf" target="_blank" rel="noopener">CFP: Código de Ética Profissional do Psicólogo</a><p>Referência para separar remuneração pelo trabalho de incentivos de encaminhamento. Outros conselhos e serviços exigem sua própria conferência.</p></li><li><a href="https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia_legitimo_interesse.pdf/@@download/file" target="_blank" rel="noopener">ANPD: guia orientativo sobre hipóteses legais de tratamento</a><p>Referência para a prevalência do melhor interesse e a análise da finalidade de uso dos dados.</p></li></ol></div>'+
note('<strong>Como adotar.</strong> Direção revisa a tabela de mudanças, escolhe a modalidade inicial e confirma sua capacidade. Pedagogia confere o percurso e exemplos. Atendimento e financeiro ensaiam os casos. A equipe atualiza os instrumentos de contratação e libera apenas a apresentação comercial da modalidade que pode entregar. Esta entrega não executa publicação, alteração de preço ou venda.')+
'<div class="cta-panel"><h3>A experiência que vale construir</h3><p>A criança cria e tem seu trabalho preservado. A família entende o treino e sabe apoiar. O mediador consegue conduzir. A instituição recebe o serviço combinado. O Sistema Zero cresce com uma operação que consegue sustentar.</p></div>')

add(FAMILY,'experiencia','A experiência','Uma ideia vira um jogo que dá para jogar.','Escolher um personagem, organizar uma regra, descobrir por que algo não funcionou. Cada projeto oferece situações concretas para pensar e experimentar.',
'<div class="flow">'+card('Conhecer','<p>Uma demonstração curta apresenta o desafio e mostra por onde começar.</p>','plan')+'<span class="connector" aria-hidden="true">·</span>'+card('Construir','<p>Seu filho faz escolhas e monta o projeto, com apoios adequados ao percurso.</p>','create')+'<span class="connector" aria-hidden="true">·</span>'+card('Testar','<p>Ele observa o resultado, ajusta o que precisa e conta uma decisão.</p>','test')+'</div>'+
'<div class="split"><div><h3>O primeiro passo tem apoio.</h3><p>As aulas gravadas, as pistas e as atividades organizam o caminho. A Jornada do Criador amplia o espaço para escolhas e autoria conforme seu filho avança.</p><p>Na entrada, vocês conhecem o percurso disponível e escolhem um começo adequado à idade e à experiência. Para os menores, o adulto participa mais de perto.</p></div><figure><img src="'+NAVE+'" width="1180" height="690" alt="Exemplo de jogo com nave, asteroides, vidas e pontuação." style="border-radius:20px"><figcaption>Exemplo de projeto do Sistema Zero. Personagens e regras ganham comportamento com a programação.</figcaption></figure></div>')

add(FAMILY,'habilidades','O que seu filho treina','Planejar também faz parte da diversão.','As atividades abrem espaço para seis habilidades que aparecem no processo de criar.',skills()+
'<div class="quote">“O tiro estava ficando na tela. Mudei uma regra e testei para ver se ele sumia.”<small>Exemplo ilustrativo de uma explicação da criança. O treino fica visível na escolha, no teste e no que ela consegue contar.</small></div>'+
'<p>As habilidades ganham significado quando seu filho as usa em uma atividade. O acompanhamento mostra essa prática ao longo do percurso e oferece um ponto de partida para vocês conversarem sobre o que ele construiu.</p>')

add(FAMILY,'pais','Seu lugar como responsável','Você acompanha o processo e encontra formas de apoiar.','Uma pergunta sobre o projeto pode abrir uma conversa melhor do que apenas perguntar se a aula acabou.',
'<div class="split"><div>'+steps([
('Veja o que aconteceu','Atividades, projetos e exemplos de habilidades praticadas, com a origem da tarefa quando houver escola ou instituição.'),
('Converse sobre uma escolha','Uma dica ajuda a perguntar sobre uma tentativa, uma decisão ou o próximo passo.'),
('Aprenda a apoiar','Os cursos para pais abordam criação, autonomia, frustração e uso das telas, com sugestões para o cotidiano.'),
('Cuide da rotina','Defina aparelhos, tempo de uso e preferências de participação para cada filho.')
])+'</div>'+report_demo()+'</div>'+
note('<strong>Uma rotina possível.</strong> Começar com duas sessões de 25 a 40 minutos na semana e uma conversa sobre a criação. A família adapta o tempo à idade, à disposição e às outras atividades. Pausas fazem parte.'))

def family_prices():
    return grid([
      '<article class="card price-card"><span class="tag">Sua instituição contrata</span><h3>Acesso Educacional</h3><div class="price">R$ 0<span> para a família*</span></div><p>As atividades que a escola ou instituição contratou para seu filho.</p>'+bullets(['Aulas e tarefas, na instituição e em casa após o primeiro acesso.','Ferramentas necessárias dentro das atividades.','Área dos pais, cursos para pais e acompanhamento do treino.','Mural institucional conforme a autorização.'])+'<p class="quiet">*A instituição paga a vaga. Encontros presenciais ou acompanhamento têm as condições informadas por ela.</p></article>',
      '<article class="card price-card"><span class="tag">Com vínculo institucional</span><h3>Essencial Parceiro</h3><div class="price"><small>R$</small> 69,90<span>/mês</span></div><p>Criação livre para continuar em casa, para até duas crianças.</p>'+bullets(['Cursos publicados da Jornada.','Estúdio, Pinta, Pensa e Molda conforme as liberações do percurso.','Área e cursos para pais.','Atividades e mural das instituições com vínculo ativo.'])+'<p><strong>Ou R$ 399 por 6 meses no Pix.</strong></p><p class="quiet">Não inclui Arquipélago, ranking geral, Mural nem Clube dos Criadores. O acompanhamento segue o acordo com a instituição.</p></article>',
      '<article class="card price-card featured"><span class="tag">Para chegar direto e criar junto</span><h3>Comunidade dos Criadores</h3><div class="price"><small>R$</small> 97<span>/mês</span></div><p>Criação e participação na comunidade ampla, para até duas crianças.</p>'+bullets(['Tudo do Essencial Parceiro, sem exigir vínculo institucional.','Arquipélago conforme a Jornada.','Mural e Clube dos Criadores, com participação moderada.','Ranking geral conforme as escolhas dos pais.'])+'<p><strong>Ou R$ 970 por 12 meses.</strong></p><p class="quiet">Anual em pagamento único no Pix ou cartão à vista. Preferências dos responsáveis e liberações da Jornada se aplicam.</p></article>'
    ],'three')

add(FAMILY,'planos','Planos e valores','Escolha como sua família participa.','Um plano familiar cobre até duas crianças. Cada criança adicional custa R$ 39,90 por mês, com cobrança alinhada ao período escolhido.',
family_prices()+family_calc()+
note('<strong>Condições para escolher com clareza.</strong> Mensal no cartão, com renovação até você cancelar. Semestral e anual têm pagamento único e não renovam automaticamente. Perfis extras custam R$ 239,40 por 6 meses ou R$ 478,80 por 12 meses. Oficinas ao vivo são contratadas à parte.')+
'<p>Antes de contratar, você recebe os conteúdos disponíveis, o prazo de acesso e os recursos incluídos. A Jornada organiza a liberação das atividades e ferramentas conforme o avanço da criança.</p>')

add(FAMILY,'conexoes','Casa, escola e instituição','O projeto continua. Cada adulto acompanha sua parte.','Uma criança pode criar em casa, receber tarefas da escola e participar de um plano combinado com uma instituição.',
grid([
card('Em casa','<p>Você acompanha os filhos, conhece suas atividades e decide os aparelhos e as preferências de participação.</p>','family'),
card('Na escola','<p>O professor acompanha as atividades da turma. A escola não recebe o uso doméstico geral nem informações de outras instituições.</p>','school'),
card('Na instituição','<p>O profissional acompanha o conjunto de atividades combinado com você. O vínculo fica identificado na área dos pais.</p>','institution')
],'three')+
'<h3>Se a escola já contratou</h3><p>Seu filho pode cumprir todas as atividades escolares previstas com o acesso pago pela escola. O plano da família é uma escolha para ampliar o uso livre e, na Comunidade, participar dos espaços gerais. A instituição informa separadamente eventuais custos de encontros presenciais ou acompanhamento.</p><h3>Se você já assina</h3><p>A entrada da escola ou instituição conecta o acompanhamento ao plano vigente. Sua família não precisa assinar outro plano. Se preferir mudar para o Essencial Parceiro, pode solicitar a troca com as condições apresentadas antes da confirmação.</p>')

add(FAMILY,'cuidado','Rotina e convivência','Você participa das escolhas do ambiente.','Os projetos têm espaço para crescer com a orientação dos adultos.',
grid([
card('Aparelhos e tempo','<p>Autorize os aparelhos domésticos e defina limites por filho. Atividades escolares agendadas têm uma regra própria combinada com a família.</p>','plan'),
card('Participação social','<p>Mural e Clube seguem o plano, a idade e as escolhas do responsável. Há moderação, denúncia e revisão de decisões.</p>','shield'),
card('Conversa com adultos','<p>Recados escolares ficam no contexto da turma e podem ser acompanhados pelos responsáveis. Na clínica, o profissional conversa com a família.</p>','family'),
card('IA com orientação','<p>A ajuda de conversa segue as permissões dos responsáveis e as regras escolares aplicáveis. Aulas e pistas continuam disponíveis no percurso com a conversa desligada.</p>','test')
],'two')+
'<p>Publicar um projeto é uma escolha. Quando uma atividade pede apresentação, existe entrega reservada ao mediador. Na clínica, um mural só é usado com autorização específica, pois a participação pode revelar o vínculo com a instituição.</p>')

add(FAMILY,'continuidade','Trocas e continuidade','Você conhece o próximo pagamento e decide continuar.','Cancelamento e mudança de plano ficam com o responsável, longe da área da criança.',
table(['Situação','Como funciona'],[
['Cancelar o mensal','Você impede a próxima renovação e usa até o fim do ciclo pago.'],
['Primeiros 7 dias','Na contratação on-line, pode pedir devolução integral.'],
['Cancelar o semestral ou anual depois disso','Pode encerrar e receber devolução proporcional dos dias futuros não usados, sobre o preço pago, ou seguir até o fim.'],
['Mudar de Essencial para Comunidade no mensal','A mudança pode começar na hora, cobrando só a diferença dos dias restantes e mantendo o vencimento.'],
['Mudar de Comunidade para Essencial no mensal','A troca começa na próxima renovação, com vínculo elegível.'],
['Mudar um período antecipado','A troca fica para o fim do período. Se quiser antecipar, pode encerrar o saldo futuro e fazer a nova contratação.'],
['Sair da instituição','O Essencial segue até o fim do período pago; depois não renova. Você pode escolher a Comunidade. O preço não sobe sozinho.'],
['Encerrar o acesso','Projetos e histórico ficam disponíveis para consulta e exportação por 90 dias, conforme a política de retenção. A vaga escolar ativa continua independente do plano familiar.']
])+
'<p class="quiet">Pedidos de devolução são processados em até 10 dias úteis; a visualização do estorno no cartão depende da instituição financeira. Direitos legais aplicáveis permanecem preservados.</p>')

add(FAMILY,'duvidas','Dúvidas da família','O começo fica mais fácil quando as regras estão claras.','Algumas respostas antes da demonstração.',
faq([
('Para qual idade é o programa?','Dos 5 aos 17 anos, com ponto de entrada conforme leitura, experiência e apoio disponível. Nas idades iniciais, o adulto participa mais de perto. Conheça a experiência para avaliar a adequação ao seu filho.'),
('Precisa saber programar?','Há atividades de entrada com apoio e programação visual. A Jornada amplia os desafios conforme o percurso. Seu filho começa por uma experiência adequada ao que já consegue fazer.'),
('Que aparelho precisamos ter?','Computador ou tablet compatível com navegador e internet, preferencialmente com fones. As ferramentas têm necessidades diferentes; a equipe confere seu aparelho na demonstração. Não recomendamos contratar contando apenas com celular.'),
('O plano inclui professor particular?','Inclui conteúdo, atividades, acompanhamento de prática e atendimento de acesso e uso. Professor ou profissional acompanha quando há vínculo com instituição. Tutoria particular e revisão humana individual de todos os projetos não fazem parte da assinatura.'),
('Posso ter dois responsáveis acompanhando?','A proposta prevê um segundo responsável com acesso próprio, por convite e autorização. Uma pessoa fica como contato financeiro. Situações de responsabilidade e restrição de acesso são tratadas com a equipe.'),
('O progresso recomeça quando entra uma escola?','A proposta preserva a trajetória da criança. Se houver registros em dois perfis, a equipe define um principal e mantém o trabalho anterior consultável, sem somar automaticamente conquistas.'),
('O que acontece se o cartão falhar?','Você recebe aviso e pode regularizar. Há carência de sete dias após o vencimento do plano familiar. Depois, ficam disponíveis consulta e exportação por 90 dias. Uma vaga escolar ativa mantém seu acesso próprio.'),
('Como recebo ajuda?','O atendimento do Sistema Zero funciona de segunda a sexta, das 9h às 18h, horário de Brasília, exceto feriados nacionais, com primeira resposta em até um dia útil. Atividades da escola são acompanhadas pelo professor; o plano da instituição, pelo profissional designado.')
]))

add(FAMILY,'comecar','Próximo passo','Conheça uma aula e escolha o começo.','Na demonstração, veja um projeto, conheça o acompanhamento e confirme o plano adequado à sua família.',
brief_form('family')+'<p class="quiet" style="margin-top:24px">Esta apresentação descreve o programa proposto. A contratação acontece após a confirmação dos conteúdos, recursos, disponibilidade e condições na oferta formal.</p>')

add(INSTITUTION,'proposta','A parceria','Uma atividade educacional com um percurso combinado.','O profissional escolhe as atividades com a família. A criança cria jogos, pratica habilidades e deixa exemplos concretos do processo.',
grid([
card('Para a criança','<p>Projetos com começo, experimentação e apresentação, no atendimento e em casa, conforme o combinado.</p>','create'),
card('Para a família','<p>Clareza sobre as atividades, quem acompanha e como apoiar a continuidade.</p>','family'),
card('Para a instituição','<p>Conjuntos de aulas, formação de mediadores e fatos organizados para acompanhar o plano.</p>','institution')
],'three')+
'<h3>Onde o programa se encaixa</h3><p>Clínicas, consultórios com CNPJ, projetos educativos, reforço e espaços maker podem organizar um percurso de criação. A instituição define a finalidade educacional e como essa atividade participa do serviço que oferece.</p><p>O Sistema Zero disponibiliza o programa e os recursos de acompanhamento. A instituição mantém a responsabilidade pelo serviço profissional, pela escolha das atividades e pela relação com a família.</p>')

add(INSTITUTION,'treino','O treino','Planejar, experimentar e explicar uma escolha.','As habilidades aparecem no que a criança faz ao construir um jogo.',skills()+
'<div class="split" style="margin-top:30px"><div><h3>Um objetivo em palavras do cotidiano.</h3><p>“Organizar as partes do jogo antes de começar.” A partir desse objetivo educacional, o profissional pode combinar atividades e observar como a criança usa os apoios.</p><p>O relato reúne fatos e exemplos. O profissional faz sua própria leitura e conversa com a família no âmbito do serviço que presta.</p></div>'+report_demo('institution')+'</div>')

add(INSTITUTION,'plano','Plano combinado','Uma sequência de atividades com sentido para a família.','Plano combinado é o percurso educacional. Plano familiar é a contratação de acesso à plataforma.',
steps([
('Combinar o objetivo','Profissional e responsável escolhem uma situação concreta a trabalhar por meio da criação.'),
('Escolher as atividades','Selecionar um conjunto de aulas publicado, ritmo sugerido e até três habilidades para acompanhar.'),
('Criar e acompanhar','A criança faz as atividades; o profissional acompanha as partes do plano, projetos e explicações selecionadas.'),
('Conversar com a família','Usar o relato e os recados para discutir apoios e combinar a continuidade.'),
('Rever o plano','Ao fim do período, manter, adaptar ou encerrar as atividades conforme a experiência.')
])+
note('<strong>O que a instituição vê.</strong> Apenas as crianças vinculadas aos profissionais designados e as atividades do plano. A escola não recebe informações da instituição. A família conhece o compartilhamento e pode encerrar o acompanhamento.')+
'<p>O profissional conversa com o responsável pela plataforma. Diagnósticos, laudos e anotações clínicas pertencem aos registros profissionais próprios da instituição. Os objetivos e recados do programa usam linguagem educacional.</p>')

add(INSTITUTION,'contratar','Dois modelos','A contratação acompanha a forma de trabalhar da instituição.','Escolha quem paga o acesso à plataforma. O acompanhamento profissional é informado e contratado pela própria instituição.',
grid([
'<article class="card price-card featured"><span class="tag">Para começar com adesão das famílias</span><h3>A família contrata</h3><div class="price"><small>R$</small> 69,90<span>/família por mês</span></div><p>Essencial Parceiro para até duas crianças, com uso livre das ferramentas conforme a Jornada.</p>'+bullets(['Pagamento direto ao Sistema Zero.','Ou R$ 399 por seis meses no Pix.','Instituição recebe o ambiente, a formação e o acompanhamento das atividades vinculadas.','Família que já tem a Comunidade participa com seu plano vigente.'])+'<p class="quiet">Sem comissão pela assinatura. O serviço do profissional segue o contrato dele com a família.</p></article>',
'<article class="card price-card"><span class="tag">Para um programa da instituição</span><h3>A instituição contrata vagas</h3><div class="price"><small>R$</small> 49,90<span>/vaga por mês</span></div><p>Acesso Educacional, com mínimo de 10 vagas: R$ 499 por mês.</p>'+bullets(['Aulas e ferramentas dentro das atividades, na instituição e em casa.','Área dos pais e cursos para pais.','Instituição define e cobra seu serviço de acompanhamento de forma discriminada.','Contrato mensal, com aviso de saída de 30 dias.'])+'<p class="quiet">Pix mensal e nota para CNPJ. Uso livre e espaços gerais da Comunidade dependem do plano familiar.</p></article>'
])+
'<h3>Como funcionam os vínculos</h3><p>A família entra pelo código, conhece o que será compartilhado e autoriza o acompanhamento. A instituição confirma a inscrição. Um plano familiar cobre os vínculos ativos das crianças cobertas sem duplicar a assinatura. A instituição só acompanha quem participa do seu programa.</p><p>Na modalidade de vagas, se a família contratar um plano familiar, aquela criança deixa de contar como vaga paga no fechamento seguinte, respeitado o mínimo de 10 vagas da instituição. Se houver menos de 10 participantes, o modelo com contratação pelas famílias costuma ser o ponto de partida adequado.</p>'+note('<strong>O acompanhamento tem valor próprio.</strong> A instituição informa à família o que faz, com que frequência, por qual profissional e quanto cobra. O valor da plataforma e o do serviço prestado ficam identificados.'))

add(INSTITUTION,'implantacao','Implantação e formação','A equipe pratica antes de começar.','Um ponto focal da instituição organiza os profissionais e acompanha o primeiro ciclo.',
steps([
('Conversa de adequação','Definir público, finalidade educacional, profissionais, quantidade de crianças e modelo de contratação.'),
('Parceria e preparação','Formalizar o escopo, as responsabilidades e as autorizações. Conferir aparelhos e internet.'),
('Formação de quatro horas','Duas horas de preparação, uma hora de ensaio e uma de planejamento. Inclui equipe inicial de até quatro mediadores por unidade.'),
('Primeiro plano e primeiras famílias','Conhecer o código de inscrição, conferir o primeiro acesso e iniciar um conjunto de atividades viável.'),
('Revisão do percurso','Conversa de ajuste nas primeiras semanas e reunião mensal de 30 minutos com o ponto focal durante o piloto e nos três primeiros meses de contrato.')
])+
'<h3>O que cada parte oferece</h3>'+table(['Sistema Zero','Instituição'],[
['Aulas e atividades do percurso contratado.','Profissionais, agenda e acompanhamento combinado com a família.'],
['Ferramentas e registros previstos no modelo de acesso.','Equipamentos e internet usados no atendimento.'],
['Formação inicial e material de mediação.','Participação na formação e responsável pela continuidade.'],
['Atendimento sobre acesso, uso e funcionamento.','Decisão profissional, comunicação com a família e registros próprios do serviço.']
])+
'<p>Atendimento regular do Sistema Zero: dias úteis, das 9h às 18h, horário de Brasília, exceto feriados nacionais, com primeira resposta em até um dia útil. Visitas, formação exclusiva adicional e serviços personalizados recebem proposta específica.</p>')

add(INSTITUTION,'confianca','Confiança e escolhas','A participação respeita a relação entre profissional e família.','Cada pessoa conhece o objetivo do programa e as informações compartilhadas.',
grid([
card('Adesão voluntária','<p>Na clínica, o programa é opcional. A contratação da plataforma não é condição para atendimento e não substitui avaliação ou serviço profissional.</p>','family'),
card('Finalidade educacional','<p>O programa oferece prática de criação. Não anuncia tratamento, diagnóstico ou resultado clínico.</p>','plan'),
card('Privacidade do vínculo','<p>A ligação com a instituição fica restrita aos participantes autorizados. A família pode encerrar o acompanhamento.</p>','shield'),
card('Ganhos pelo trabalho','<p>O profissional recebe pelo serviço que presta, conforme seu contrato. A parceria não paga comissão por assinatura ou encaminhamento.</p>','institution')
])+
'<p>O mural da clínica começa desligado. Seu uso exige decisão da coordenação e autorização específica da família. Não há ranking clínico. Bolsas seguem critérios independentes de volume de vendas e disponibilidade do programa de acesso.</p><p>A instituição confere as regras da sua profissão e define os limites do seu serviço. A plataforma oferece recados educacionais, planos e relatórios de atividades; registros clínicos e diagnósticos ficam nos instrumentos próprios do profissional.</p>')

add(INSTITUTION,'piloto','Primeiro ciclo','Oito semanas para conhecer a experiência no seu contexto.','O piloto tem grupo, período, contratação e critérios de avaliação combinados antes do início.',
table(['Momento','Foco'],[
['Preparação','Formação, objetivo do grupo, autorizações, aparelhos e primeiro plano.'],
['Semanas 1 e 2','Entrada das famílias e adequação das primeiras atividades.'],
['Semanas 3 a 6','Acompanhamento dos planos, retomadas, apoio e conversa com responsáveis.'],
['Semanas 7 e 8','Revisão das criações, clareza dos relatos, esforço da equipe e decisão de continuidade.']
])+
'<p>O piloto usa o preço do modelo escolhido; qualquer condição diferente aparece no termo. Sua instituição avalia o uso e a adequação da experiência. A continuidade é uma nova decisão, sem renovação automática do piloto e sem obrigação de depoimento.</p>')

add(INSTITUTION,'duvidas','Dúvidas da instituição','Os limites e as condições ficam combinados.','Respostas para coordenação e profissionais.',
faq([
('A instituição precisa ser uma clínica?','Podem participar clínicas e consultórios com CNPJ, projetos educativos, espaços maker e reforço. O escopo é adaptado à finalidade e às responsabilidades do serviço.'),
('O programa garante um resultado terapêutico?','O programa é educacional e oferece atividades de criação e acompanhamento do treino. A instituição define a adequação do uso no seu serviço; diagnóstico e tratamento não são entregas do Sistema Zero.'),
('O profissional precisa saber programar?','Ele realiza a atividade de entrada e a formação para conhecer o percurso e os apoios. A trilha técnica pode aprofundar a criação. O ensaio inicial permite avaliar se a mediação é viável para a equipe.'),
('Quem pode ver o plano individual?','O profissional designado e os responsáveis autorizados. A coordenação acompanha a operação; substituição com acesso ao plano precisa de designação e autorização. Outras instituições não recebem esse recorte.'),
('E se a família já paga R$ 97?','A inscrição aproveita o plano vigente. A família não precisa contratar outra assinatura. Pode solicitar o Essencial conforme as regras de mudança e o vínculo ativo.'),
('Como encerra a parceria?','Na contratação mensal de vagas, há aviso de 30 dias. A família pode encerrar seu vínculo de acompanhamento a qualquer momento. O profissional deixa de ver a criança; o plano familiar segue a decisão do responsável.'),
('A família pode cancelar ou receber devolução?','O mensal pode ser cancelado para impedir a próxima renovação. A contratação on-line tem sete dias de devolução integral; períodos antecipados podem ser encerrados depois, com devolução proporcional dos dias futuros não usados.'),
('O que acontece quando o vínculo termina?','O Essencial segue até o fim do período pago e não renova sem outro vínculo elegível. A família pode escolher a Comunidade. Há consulta e exportação do trabalho por 90 dias após o fim do acesso, conforme a política de retenção. O preço não sobe automaticamente.'),
('Há visitas ou atendimento durante todas as sessões?','A proposta inclui formação, ensaio, planejamento e suporte regular. Presença no local, atendimento exclusivo e plantão de sessão são serviços de escopo próprio.')
]))

add(INSTITUTION,'conversar','Próximo passo','Veja um plano combinado em funcionamento.','Na demonstração, sua equipe conhece uma atividade, o relato à família e as condições para começar.',
brief_form('institution')+'<p class="quiet" style="margin-top:24px">Esta apresentação descreve o programa proposto. Escopo, disponibilidade, início e condições finais constam da proposta formal da parceria.</p>')

add(SCHOOL,'programa','O programa','Sua escola oferece criação de jogos com um percurso preparado.','Aulas, atividades e ferramentas se conectam à formação do professor mediador e ao acompanhamento da turma.',
grid([
card('Alunos criam','<p>Planejam partes do jogo, constroem regras, testam, ajustam e apresentam escolhas.</p>','create'),
card('Professor conduz','<p>Organiza a aula, observa dificuldades, orienta o uso das pistas e acompanha o grupo.</p>','school'),
card('Gestão acompanha','<p>Recebe registros de atividades, projetos e cobertura curricular do percurso contratado.</p>','plan')
],'three')+
'<h3>Um começo adequado ao segmento</h3><p>A oferta inicial contempla percursos do 3º ao 9º ano do ensino fundamental. O conjunto de atividades considera leitura, experiência, tempo disponível e pré-requisitos. Ensino médio recebe um percurso específico, com conteúdo e condições previamente definidos.</p><p>A Jornada do Criador organiza a progressão. Alunos em diferentes pontos recebem uma atividade adequada ao seu percurso, com desafios complementares para quem já realizou o projeto.</p>')

add(SCHOOL,'habilidades','Treino e evidências','O aluno mostra o jogo e explica uma escolha.','Os projetos criam oportunidades para treinar habilidades durante a aula.',
skills()+
'<h3 style="margin-top:35px">O que a escola acompanha</h3>'+table(['Dimensão','Exemplo de registro'],[
['Atividade realizada','Aulas e partes do percurso concluídas no período.'],
['Projeto','Comportamento verificado e versão que o aluno apresentou.'],
['Processo','Retomada do trabalho, uso de pistas e mudanças explicadas.'],
['Autoria','Uma escolha própria e o motivo apresentado pelo aluno.'],
['Currículo','Habilidade prevista, atividade relacionada, turma e período.']
])+
'<p>O acompanhamento reúne fatos da prática e a leitura do professor. Mais tentativas não significam menos aprendizagem; apoio pode fazer parte do processo. Tempo conectado e velocidade não se transformam em nota de comportamento.</p>')

add(SCHOOL,'modalidades','Contraturno e grade','Dois jeitos de começar.','O serviço escolar e o acesso familiar têm responsabilidades e valores apresentados separadamente.',
grid([
card('Criação de jogos no contraturno','<p>Turma opcional, com encontro sugerido de 75 minutos por semana. A família contrata a plataforma por R$ 69,90/mês, para até duas crianças, ou participa com seu plano familiar vigente.</p><p>A escola organiza professor, sala, aparelhos e agenda. Se cobrar pelo encontro presencial, esse valor e seu serviço são informados separadamente à família.</p><p><strong>Bom ponto de partida:</strong> uma turma de 12 a 20 alunos, com um mediador formado.</p>','school'),
card('Programa na grade','<p>A escola contrata as vagas de todos os alunos das turmas atendidas. Um encontro de 50 minutos por semana, com percurso e calendário definidos para o segmento.</p><p>As atividades exigidas pela escola estão no acesso contratado, incluindo tarefas em casa após o primeiro acesso do responsável. O plano familiar de uso livre é opcional.</p><p><strong>Bom ponto de partida:</strong> um segmento e um bimestre observado.</p>','plan')
])+
note('<strong>Acesso familiar opcional.</strong> Uma família da escola pode ampliar o uso para criar livremente em casa com o Essencial Parceiro, R$ 69,90/mês, ou com a Comunidade dos Criadores, R$ 97/mês. Nenhum desses planos é exigido para cumprir as atividades da grade.'))

add(SCHOOL,'aula','Dentro da aula','O professor acompanha uma turma que está criando.','Trechos gravados, atividades e pistas entram em uma aula conduzida pelo mediador da escola.',
table(['Momento','Em 50 minutos','Ação da turma'],[
['Objetivo e retomada','5 min','Conhecer o desafio e relembrar a escolha anterior.'],
['Demonstração curta','8 min','Observar um exemplo e compreender o próximo passo.'],
['Construção','27 min','Criar, experimentar e receber apoio do mediador.'],
['Teste','5 min','Conferir o comportamento e ajustar uma regra.'],
['Fechamento','5 min','Explicar uma decisão e organizar a continuidade.']
])+
'<div class="split"><div><h3>Ritmos diferentes têm encaminhamento.</h3><p>O professor conhece quem começou, em qual objetivo houve dificuldade e quem já está pronto para uma variação. As atividades respeitam os pré-requisitos da Jornada.</p><p>Quem já fez o projeto recebe nova escolha ou desafio de explicação. Quem precisa de apoio encontra uma tarefa ajustada e tempo para retomar.</p></div>'+report_demo('school')+'</div>'+
'<p>Na implantação, a recomendação é até 20 alunos por mediador, com um aparelho compatível por aluno. Acima disso, a escola divide o grupo ou acrescenta outro adulto. Trabalho em dupla pede papéis alternados e acompanhamento individual. O plano de aula inclui atividade alternativa para falha de conexão.</p>')

add(SCHOOL,'curriculo','Percurso e currículo','A escola conhece o que será trabalhado.','O plano do período identifica projetos, habilidades, apoios e formas de acompanhar a turma.',
'<div class="grid two">'+card('Percurso anual de referência','<p>32 encontros organizados em quatro períodos: entrada e primeiro projeto; regras e testes; autoria e temas digitais do segmento; projeto de fechamento e apresentação.</p><p>A seleção concreta de aulas é definida com a coordenação e consta da proposta de contratação.</p>','plan')+card('Mostra de Jogos','<p>A turma compartilha projetos e explica escolhas às famílias. A escola pode organizar a apresentação de forma reservada, sem obrigar publicação em espaço social.</p><p>A mostra reúne o trabalho do período e oferece uma conversa sobre o processo.</p>','create')+'</div>'+
'<h3>Como a proposta se relaciona à BNCC Computação</h3><p>A Base Nacional Comum Curricular é a referência para organizar as habilidades previstas no programa escolar. A criação de jogos trabalha especialmente Pensamento Computacional e parte de Cultura Digital. O relatório identifica o que foi proposto e realizado, com as relações curriculares validadas para aquele segmento.</p><p>Uma oferta de disciplina completa inclui também os conteúdos de Mundo Digital e Cidadania Digital definidos no percurso. Esses conteúdos precisam estar prontos e relacionados ao calendário antes da contratação. A escola recebe uma descrição da cobertura, incluindo o que deve complementar em seu currículo.</p>'+note('<strong>Avaliação pedagógica.</strong> Os registros ajudam o professor a acompanhar. Quando a escola adota nota, os critérios são informados antes e incluem adaptações e oportunidade de ajuste. A conclusão automática de um projeto não substitui toda a avaliação do aluno.'))

add(SCHOOL,'formacao','Professor e implantação','Quatro horas para preparar o primeiro ciclo.','O mediador conhece o percurso, faz uma experiência e ensaia a aula antes de receber a turma.',
steps([
('Preparação, 2 horas','Aulas gravadas e um projeto de entrada. Conhecer a experiência, os objetivos, as pistas e o acompanhamento.'),
('Ensaio, 1 hora','Praticar a entrada da turma, o uso do aparelho, a orientação de uma dificuldade e o encerramento.'),
('Planejamento, 1 hora','Definir grupo, calendário, primeira atividade, apoios e acompanhamento com a coordenação.'),
('Implantação assistida','Conferir acessos, bilhetes ou código, aparelhos e comunicação às famílias. Fazer uma conversa de ajuste nas primeiras semanas.'),
('Acompanhamento do ponto focal','Reunião mensal de 30 minutos durante o piloto e nos três primeiros meses de contrato, além do suporte regular ao mediador.')
])+
'<p>A formação inicial inclui até quatro mediadores por unidade. Há materiais de mediação e trilha técnica para aprofundamento. Visitas, formações exclusivas adicionais e acompanhamento presencial podem ser objeto de proposta específica.</p>'+table(['Sistema Zero oferece','A escola organiza'],[
['Percurso, aulas e atividades contratadas.','Professor mediador, substituto e coordenação.'],
['Ferramentas e acompanhamento previsto na modalidade.','Computadores ou tablets compatíveis, internet e fones.'],
['Formação inicial, ensaio e materiais de mediação.','Horário, turma, comunicação e autorizações necessárias.'],
['Atendimento de acesso e funcionamento.','Condução das aulas e avaliação pedagógica dos alunos.']
])+
'<p>O atendimento regular ocorre em dias úteis, das 9h às 18h, horário de Brasília, exceto feriados nacionais, com primeira resposta em até um dia útil. Uma turma inteira impedida de entrar recebe triagem em até duas horas úteis pelo canal do ponto focal. O programa não inclui plantão individual durante toda aula.</p>')

add(SCHOOL,'investimento','Investimento','A escola escolhe flexibilidade ou reserva anual.','O acesso educacional, o ambiente institucional, a formação inicial e os registros previstos entram no valor da plataforma.',
grid([
'<article class="card price-card"><span class="tag">Mês a mês</span><h3>Grade Flexível</h3><div class="price"><small>R$</small> 49,90<span>/aluno por mês</span></div><p>Quantidade de alunos ativos no fechamento mensal. Aviso de saída de 30 dias.</p>'+bullets(['Adequada para um grupo inicial ou piloto.','Sem mínimo de 50 vagas.','A escola paga os alunos da turma atendida.','Família pode fazer as tarefas sem contratar outro plano.'])+'</article>',
'<article class="card price-card featured"><span class="tag">Compromisso de 12 meses</span><h3>Grade Anual com reserva</h3><div class="price"><small>R$</small> 39,90<span>/vaga por mês</span></div><p>Mínimo de 50 vagas: R$ 1.995 por mês, R$ 23.940 no contrato de 12 meses.</p>'+bullets(['Reserva mínima de vagas durante o contrato.','Acima de 50 vagas, aplica-se R$ 39,90 por vaga.','Saídas mensais não reduzem a reserva contratada.','A escola pode escolher essa modalidade mesmo com menos de 50 alunos.'])+'</article>'
])+
school_calc()+
'<h3>Condições de faturamento</h3><p>Fechamento no dia 1º, demonstrativo até o dia 3 e vencimento no dia 10, por Pix, com nota para CNPJ. Quem entra no meio do mês acessa desde a entrada e passa ao próximo fechamento. A saída no meio do ciclo mantém o fechamento vigente; no anual, permanece a reserva contratada.</p><p>O contrato anual exige aceite expresso e não renova automaticamente. A proposta do próximo período é apresentada com 60 dias de antecedência. Saída antecipada por conveniência tem aviso de 60 dias e compensação limitada a uma mensalidade, conforme o contrato. Professor, aparelhos, espaço e eventuais serviços presenciais da escola são custos dela.</p>'+note('<strong>No contraturno.</strong> A família paga a plataforma, a partir de R$ 69,90/mês para até duas crianças com vínculo. A escola informa separadamente qualquer valor do seu encontro presencial. O termo define responsabilidades, formação e organização da turma.'))

add(SCHOOL,'familias','Famílias e confiança','A escola acompanha a turma. A família acompanha o filho.','Cada pessoa conhece seu papel e as informações que recebe.',
grid([
card('Primeiro acesso','<p>Na grade, cada aluno recebe um bilhete individual para a família. O aluno usa na escola conforme as autorizações institucionais; o responsável confirma o filho e autoriza o uso em casa.</p>','family'),
card('Acompanhamento','<p>Os pais veem atividades e projetos, recebem exemplos do treino e encontram cursos para apoiar a rotina. Professor acompanha as tarefas e conversa com a família no espaço escolar.</p>','plan'),
card('Informações separadas','<p>A escola recebe o que precisa para acompanhar suas atividades. Não recebe dados de outra instituição ou o uso doméstico geral da criança.</p>','shield'),
card('Participação orientada','<p>Mural institucional, recados e recursos de IA seguem permissões e regras adequadas ao segmento. O programa precisa funcionar também com a conversa de IA desligada.</p>','school')
])+
'<p>A trajetória da criança continua quando ela muda de turma ou de escola. Projetos e histórico pessoal têm regras de preservação e exportação informadas à família. Na saída da instituição, há 30 dias de transição do acesso educacional; registros escolares seguem o acordo de retenção e exportação do contrato.</p><p>A escola não precisa autorizar o uso de listas ou desempenho dos alunos para campanhas comerciais. Planos familiares são opcionais e apresentados aos responsáveis com clareza sobre o que acrescentam.</p>')

add(SCHOOL,'piloto','Começar com um grupo','Um bimestre para conhecer o programa na sua escola.','O piloto define um grupo, oito encontros e uma pergunta central: sua equipe consegue conduzir a experiência e acompanhar os alunos?',
steps([
('Conversa com direção e coordenação','Escolher contraturno ou grade, segmento, quantidade e objetivo do piloto.'),
('Demonstração e adequação','Ver um projeto, testar o percurso e conferir professor, aparelhos, acessibilidade e calendário.'),
('Formação e proposta','Combinar oito encontros, investimento, responsabilidades, critérios e data de revisão.'),
('Realização e acompanhamento','Observar entrada, participação, projetos, explicações dos alunos e necessidades do mediador.'),
('Decisão de continuidade','Revisar a experiência e receber uma proposta para o próximo período. O piloto não cria renovação automática.')
])+
'<p>O padrão de piloto na grade utiliza a contratação Flexível por dois ciclos mensais; no contraturno, as famílias usam seus planos. Qualquer condição especial fica escrita antes do início. A contratação do ano letivo depende de o percurso do segmento estar pronto e de a equipe combinar o calendário completo.</p>')

add(SCHOOL,'duvidas','Dúvidas da escola','As condições ficam claras antes de abrir a turma.','Respostas para direção, coordenação e professores.',
faq([
('A escola precisa contratar um professor de programação?','A proposta é conduzida por um mediador da escola, apoiado pelo percurso, pelas aulas e pela formação. A demonstração e o ensaio verificam essa adequação com a equipe real. A escola mantém a responsabilidade pela mediação e pela substituição do professor.'),
('O Sistema Zero substitui todo o currículo de Computação?','A cobertura depende do percurso contratado. Jogos trabalham especialmente Pensamento Computacional e parte de Cultura Digital. Uma disciplina completa inclui os demais conteúdos acordados, previamente prontos. A proposta formal mostra o que está coberto e o que a escola deve complementar.'),
('O programa atende ao ensino médio?','Pode receber um percurso específico após avaliação de conteúdo e condições. A oferta escolar inicial desta proposta se concentra no 3º ao 9º ano do fundamental.'),
('Podemos usar em duplas?','Sim, com papéis alternados, registro da participação individual e planejamento do mediador. A recomendação inicial é um aparelho por aluno para conferir a experiência; a organização em duplas é combinada antes da turma.'),
('O que acontece se o professor faltar?','A escola indica um substituto que conhece o percurso e participa da preparação. A turma e os registros permanecem no espaço escolar.'),
('A família precisa comprar o plano para fazer tarefa?','Na grade, as atividades contratadas estão no acesso que a escola paga. Uso livre e espaços gerais da Comunidade são opcionais. No contraturno, a contratação da plataforma e qualquer serviço presencial da escola são informados antes da inscrição.'),
('Podemos começar com menos de 50 alunos?','Sim. O Flexível custa R$ 49,90 por aluno ativo/mês. A escola também pode optar pelo anual com reserva mínima de 50 vagas, por R$ 1.995/mês durante 12 meses.'),
('Há cobrança automática no ano seguinte?','O anual não renova automaticamente. A equipe apresenta a proposta de continuidade com antecedência. No Flexível, a contratação mensal segue até o encerramento com aviso de 30 dias.'),
('Há comissão ou bolsa por inscrição?','A escola não recebe comissão. Eventuais bolsas seguem critérios e orçamento próprios do programa de acesso, sem vínculo automático com a quantidade de famílias pagantes.'),
('E se tivermos uma falha durante a aula?','O mediador usa a atividade alternativa e aciona o canal do ponto focal quando a turma estiver impedida de entrar. A equipe faz a triagem e informa os próximos passos. A responsabilidade por falhas e a política de crédito constam do contrato.')
]))

add(SCHOOL,'conversar','Próximo passo','Traga a coordenação para uma demonstração.','Vamos olhar para um grupo real: quem participa, quem conduz, quais aparelhos usa e o que a escola quer acompanhar.',
brief_form('school')+'<p class="quiet" style="margin-top:24px">Esta apresentação descreve o programa proposto. Percurso, disponibilidade, data de início e condições finais são confirmados na proposta formal de contratação.</p>')

GUIDE=integrar(INTERNAL,FAMILY,INSTITUTION,SCHOOL,add=add,section=section,grid=grid,card=card,table=table,note=note,bullets=bullets,faq=faq,steps=steps)
aplicar_revisao3(INTERNAL,FAMILY,INSTITUTION,SCHOOL,GUIDE,section=section,grid=grid,card=card,table=table,note=note,bullets=bullets,faq=faq,steps=steps,family_calc=family_calc,school_calc=school_calc)
aplicar_precos((INTERNAL,FAMILY,INSTITUTION,SCHOOL),section=section,table=table,note=note,school_calc=school_calc,card=card,grid=grid,bullets=bullets,faq=faq,family_calc=family_calc,guide=GUIDE)
aplicar_revisao4(INTERNAL,FAMILY,INSTITUTION,SCHOOL,GUIDE,section=section,table=table,note=note,grid=grid,card=card,bullets=bullets,faq=faq,steps=steps)
aplicar_atendimento4(INTERNAL,FAMILY,INSTITUTION,SCHOOL,GUIDE,section=section,table=table,note=note,grid=grid,card=card,bullets=bullets,faq=faq,steps=steps)
JS=script_precos(JS)
JS=JS.replace('Essencial Parceiro','Comunidade pela parceria').replace('O Comunidade pela parceria exige vínculo','A condição de parceria exige vínculo')

internal_hero=hero('Criar jogos.<br><em>Treinar habilidades.</em><br>Crescer com clareza.','Jornada de base, bibliotecas de atividades, ofertas e operação. Uma referência para a equipe entender o que vende, como acompanha e o que precisa produzir.','Direção e operação',
art='<div class="demo"><span class="tag">O desenho da proposta</span><h3>Uma Jornada.<br>Vários espaços.</h3>'+''.join(f'<div class="demo-row"><span>{label}</span>{icon(ic)}</div>' for label,ic in [('A família apoia','family'),('A escola conduz','school'),('A instituição combina','institution')])+'<p class="quiet" style="margin-top:20px">A criança mantém sua trajetória. Cada adulto acompanha o recorte necessário.</p></div>',
buttons='<div class="hero-buttons"><a class="btn" href="#direcao">Entender o modelo</a><a class="btn secondary" href="#mudancas">Ver o que muda</a></div>',
meta='<div class="hero-meta"><span class="pill">Uso interno</span><span class="pill">Revisão 7 · Bibliotecas</span><span class="pill">29 novembro 2026</span></div>')
family_hero=hero('Seu filho cria.<br><em>O jeito de pensar<br>entra em jogo.</em>','Planejar uma ideia, construir uma regra e testar uma solução. No Sistema Zero, seu filho treina habilidades criando jogos, e você encontra formas de acompanhar e apoiar.','Para famílias',game_art(),
buttons='<div class="hero-buttons"><a class="btn" href="#experiencia">Conhecer a experiência</a><a class="btn secondary" href="#planos">Ver planos</a></div>',
meta='<div class="hero-meta"><span class="pill">Dos 5 aos 17 anos</span><span class="pill">Projetos e escolhas</span><span class="pill">Cursos para pais</span></div>')
institution_hero=hero('Construir o jogo.<br><em>Jogar juntos.<br>Acompanhar.</em>','Jogos simples ou preparados para a criança construir, completar ou adaptar. O profissional integra criação e partidas ao acompanhamento que realiza.','Instituições parceiras',art='<div class="demo"><span class="tag">Exemplo ilustrativo de atividade</span><h3>Minha vez,<br>sua vez.</h3><p>Cenário e movimentos vêm preparados. A criança escolhe os sinais e completa a regra que passa a vez.</p><div class="demo-row"><span>Construção</span><strong>Regra de alternância</strong></div><div class="demo-row"><span>Depois</span><strong>Partida compartilhada</strong></div><div class="note"><strong>Para explorar juntos:</strong><br>“Qual sinal ajuda a saber de quem é a vez?”</div><p class="quiet">O profissional organiza a construção e as partidas conforme o acompanhamento que realiza.</p></div>',
buttons='<div class="hero-buttons"><a class="btn" href="#plano">Conhecer o plano combinado</a><a class="btn secondary" href="#contratar">Comparar modelos</a></div>',
meta='<div class="hero-meta"><span class="pill">Clínicas e consultórios</span><span class="pill">Projetos educativos</span><span class="pill">Acompanhamento educacional</span></div>')
school_hero=hero('Uma turma criando.<br><em>O conteúdo<br>entra no jogo.</em>','Jornada do Criador como base. Biblioteca Escolar e oficinas são módulos opcionais para ampliar as atividades da turma.','Para escolas',game_art(NAVE),
buttons='<div class="hero-buttons"><a class="btn" href="#modalidades">Conhecer as modalidades</a><a class="btn secondary" href="#investimento">Ver investimento</a></div>',
meta='<div class="hero-meta"><span class="pill">3º ao 9º ano</span><span class="pill">Formação incluída</span><span class="pill">Percurso por segmento</span></div>')

render('01-manual-interno.html','Famílias e Escolas: manual da proposta','internal',internal_hero,INTERNAL,True)
render('02-para-familias.html','Seu filho cria: proposta para famílias','family',family_hero,FAMILY)
render('03-para-instituicoes.html','Plano combinado: proposta para instituições','institution',institution_hero,INSTITUTION)
render('04-para-escolas.html','Uma turma criando: proposta para escolas','school',school_hero,SCHOOL)

guide_hero=hero('Do objetivo<br><em>ao jogo que<br>a criança constrói.</em>','Diretrizes de autoria e funcionamento das bibliotecas: formatos, ficha obrigatória, 12 exemplos, mediação, atribuição e critérios para produzir e revisar cada atividade.','Guia interno de produção',
art='<div class="demo"><span class="tag">Três formatos de participação</span><h3>Preparar o apoio.<br>Preservar a autoria.</h3><div class="demo-row"><span>Minijogo simples</span><strong>Construir</strong></div><div class="demo-row"><span>Uma parte do jogo</span><strong>Completar</strong></div><div class="demo-row"><span>Jogo preparado</span><strong>Adaptar</strong></div><div class="note"><strong>Depois da criação:</strong><br>testar, jogar e explorar com sentido.</div></div>',
buttons='<div class="hero-buttons"><a class="btn" href="#ficha">Ver a ficha obrigatória</a><a class="btn secondary" href="#exemplos-escola">Explorar os exemplos</a></div>',
meta='<div class="hero-meta"><span class="pill">Uso interno</span><span class="pill">Revisão 7</span><span class="pill">Protótipos propostos</span></div>')
render('05-diretrizes-bibliotecas.html','Bibliotecas de atividades: diretrizes de produção','internal guide',guide_hero,GUIDE,True,internal_label='Guia de produção')

catalogo={
    'documento':'Exemplos de concepção das bibliotecas de atividades do Sistema Zero',
    'revisao':7,'data':'2026-11-29','estado':'proposta de produção; exemplos não publicados',
    'uso':'Referência editorial estruturada. Não é esquema de banco nem contrato de API.',
    'bibliotecas':['escolar','institucional'],
    'autoria_formatos':['Construir um minijogo simples','Completar uma parte','Adaptar um jogo preparado'],
    'biblioteca_familiar_proposta':{'escopo':'catálogo familiar completo e novas publicações durante a vigência','quantidade_fixa':False,'perfis_por_licenca':2,'preco_estado':'hipótese; consultar tabela-precos-proposta.json','renovacao_automatica_antecipado':False},
    'validacoes_pendentes_por_exemplo':['adequação ao público e variante','tempo em ensaio','conteúdo revisado','códigos e texto oficial da BNCC quando aplicável','projeto e materiais produzidos','critérios e comportamento conferidos','licença e isolamento qualificados'],
    'exemplos':EXEMPLOS,
}
(OUT/'catalogo-exemplos-bibliotecas.json').write_text(json.dumps(catalogo,ensure_ascii=False,indent=2),encoding='utf-8')
(OUT/'tabela-precos-proposta.json').write_text(json.dumps(PRECOS,ensure_ascii=False,indent=2),encoding='utf-8')

overview_cards=''.join(f'<a class="overview-link {cls}" href="{path}"><span class="tag">{tag}</span><h2>{title}</h2><p>{desc}</p><span class="link-foot">Abrir {label}</span></a>' for path,cls,tag,title,desc,label in [
('01-manual-interno.html','internal','Direção e equipe','O negócio por inteiro.','Jornada, bibliotecas, pacotes, preços, operação e critérios de expansão.','manual interno'),
('05-diretrizes-bibliotecas.html','','Produção e revisão','Como cada atividade nasce.','Ficha de autoria, 12 exemplos, regras de mediação, atribuição, licenças e critérios de aceite.','guia de produção'),
('02-para-familias.html','','Apresentação comercial','Para famílias.','A experiência da criança, o treino, o lugar dos pais, os planos e a continuidade.','apresentação'),
('03-para-instituicoes.html','','Apresentação comercial','Para instituições.','Plano combinado, papéis, modelos de parceria, formação e primeiro ciclo.','apresentação'),
('04-para-escolas.html','','Apresentação comercial','Para escolas.','Contraturno e grade, aula, currículo, professor, investimento e implantação.','apresentação')])
index=f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Proposta visual Famílias e Escolas do Sistema Zero: manual, guia de produção das bibliotecas e três apresentações comerciais."><title>Famílias e Escolas | Sistema Zero</title><!--{font_license}--><style>{FONT_CSS}{CSS}</style></head><body class="overview"><a href="#documentos" class="skip">Ir aos documentos</a><header class="topbar"><a class="brand" href="#inicio"><img src="{LOGO}" width="190" height="24" alt="Sistema Zero"><span class="brand-tag">Famílias e Escolas</span></a><span style="font-size:14px;color:#dce8df">Revisão 7 · 29.11.2026</span></header><main class="main">{hero('Uma Jornada.<br><em>Novas formas de<br>aprender criando.</em>','Criar jogos para treinar habilidades. Jornada de base, Biblioteca Escolar e Biblioteca de Autonomia e Convivência. Proposta, guia de produção e apresentações para cada público.','Famílias e Escolas',meta='<div class="hero-meta"><span class="pill">Manual e guia de produção</span><span class="pill">Três apresentações independentes</span><span class="pill">Leitura e apresentação</span></div>')}<section class="chapter" id="documentos"><p class="section-label">Escolha o documento</p><h2>Um lugar para entender.<br>Três jeitos de apresentar.</h2><p class="lead">Cada arquivo funciona sozinho, sem conexão com a internet. Abra, navegue pelas seções ou use o modo de apresentação.</p><div class="grid two">{overview_cards}</div>{note('<strong>Compartilhe o arquivo certo.</strong> O manual e esta página são para a equipe. Para uma conversa comercial, envie somente o HTML da família, instituição ou escola. Os arquivos comerciais não contêm o manual interno.')}<div class="grid two" style="margin-top:30px">{card('Para ler e decidir','<p>No manual, a busca encontra regras e casos. A tabela “O que muda” reúne as diferenças em relação à proposta original.</p>','plan')}{card('Para conduzir uma conversa','<p>Use “Apresentar” no computador e avance por seções. “Imprimir / PDF” prepara o documento completo, incluindo as respostas das dúvidas.</p>','create')}</div><p class="quiet" style="margin-top:30px">Proposta recomendada para decisão. Condições comerciais e compromissos precisam ser adotados e refletidos nas ofertas formais antes do uso como contratação.</p></section></main><footer class="footer"><span>Sistema Zero · Novembro de 2026</span><span>Conteúdo local · Sem coleta de dados</span></footer></body></html>'''
index=index.replace('Revisão 7','Revisão 7').replace('Contraturno e grade','Parceria familiar e grade')
(OUT/'index.html').write_text(index,encoding='utf-8')

readme='''SISTEMA ZERO | FAMÍLIAS E ESCOLAS
Proposta recomendada de 29 de novembro de 2026.

COMEÇAR
Abra index.html com dois cliques no navegador.

DOCUMENTOS
01-manual-interno.html: referência para direção e equipe; inclui diferenças da proposta anterior.
02-para-familias.html: apresentação comercial para responsáveis.
03-para-instituicoes.html: apresentação comercial para instituições parceiras.
04-para-escolas.html: apresentação comercial para direção e coordenação.
05-diretrizes-bibliotecas.html: guia interno detalhado de produção e funcionamento das bibliotecas.
catalogo-exemplos-bibliotecas.json: 12 exemplos de concepção em formato estruturado; não são atividades já publicadas.

COMO USAR
Cada HTML é independente, com fontes e imagens incorporadas, e funciona sem internet.
Nos documentos, use o índice, o modo Apresentar e Imprimir / PDF.
No modo Apresentar, use os botões ou as setas do teclado. Esc sai do modo.
O manual tem busca por palavras. Os valores podem ser simulados nos documentos relevantes.
O resumo de interesse é criado apenas no navegador; Copiar não envia nenhum dado.
No tablet e celular, o botão Índice abre a navegação.

COMPARTILHAMENTO
Envie somente o arquivo comercial do público adequado. O manual é de uso interno.
Cada arquivo comercial funciona sozinho e não contém a proposta interna.

NATUREZA DA PROPOSTA
Revisão 7: integra a Jornada do Criador como base e as bibliotecas Escolar e de Autonomia e Convivência.
Define construir um minijogo, completar uma parte ou adaptar um jogo preparado antes de jogar.
Inclui pré-requisitos mínimos, autoria, mediação, pacotes, licenças e critérios de produção.
As regras são diretrizes propostas desta revisão, não declaração de atividades já implementadas.
Não houve mudança no catálogo, no aplicativo ou nos contratos em produção.
Exemplos de acompanhamento são ilustrativos e estão identificados como tais.
Imagens de jogos pertencem ao acervo local do Sistema Zero.
Fontes incorporadas: Atkinson Hyperlegible Next e Bricolage Grotesque, licenças OFL preservadas nos HTMLs.
'''
readme=readme.replace('Revisão 7:','Revisão 7:')+'\nDECISÕES INTEGRADAS\nComunidade completa com desconto para famílias por escolas e instituições parceiras.\nSem encontro semanal obrigatório na parceria familiar.\nOficinas presenciais/online são pacote separado; conteúdo é criado pelo Sistema Zero, instituição seleciona e conduz.\nProduto completo, com formação e homologação antes do lançamento, sem piloto comercial obrigatório.\n'
(OUT/'LEIA-ME.txt').write_text(readme,encoding='utf-8')
print(json.dumps({'status':'rendered_draft','directory':str(OUT),'nextStep':'python docs/familias-e-escolas/revisao-integrada/verificar.py','revision':7,'sections':{'manual':len(INTERNAL),'guia':len(GUIDE),'familias':len(FAMILY),'instituicoes':len(INSTITUTION),'escolas':len(SCHOOL)},'files':{p.name:p.stat().st_size for p in OUT.glob('*.html')}},ensure_ascii=False,indent=2))
