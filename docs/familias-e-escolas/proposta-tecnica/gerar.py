"""Gera o leitor HTML e pacote local da especificação. Não altera aplicativos.

Dependência de renderização: markdown-it-py, instalada isoladamente em
.tmp/proposta-tecnica-python; não é dependência do monorepo.
"""
from __future__ import annotations

import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
import unicodedata
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SOURCE = Path(__file__).resolve().parent
OUT = ROOT / 'output/proposta-tecnica-familias-escolas-2026-11-29'
MAIN = ROOT  # git show usa BASE explicitamente; não depende de checkout irmão.
BASE = '7fe1073a8f918782aa55369b885a5bfe5d4441fe'
sys.path.insert(0, str(ROOT / '.tmp/proposta-tecnica-python'))
from markdown_it import MarkdownIt
sys.path.insert(0,str(SOURCE.parent / 'proposta-recomendada'))
from precificacao import capitulo_tecnico
(SOURCE / '09-precificacao.md').write_text(capitulo_tecnico(),encoding='utf-8')

CHAPTERS = [
    ('01-arquitetura.md', 'Arquitetura e escopo'),
    ('02-identidade-acessos.md', 'Identidade e acessos'),
    ('03-bibliotecas-aprendizagem.md', 'Bibliotecas e aprendizagem'),
    ('04-comercio-financeiro.md', 'Comércio e financeiro'),
    ('05-integracao-operacao.md', 'Integração e operação'),
    ('06-entrega-qualidade.md', 'Construção e qualidade'),
    ('07-rastreabilidade.md', 'Matriz de requisitos'),
    ('08-oficinas-institucionais.md', 'Oficinas institucionais'),
    ('09-precificacao.md', 'Preços, faixas e hipóteses'),
]

EVIDENCE = [
    'packages/auth/src/domain/profile/profile.aggregate.ts',
    'packages/auth/src/application/profiles/create-profile.service.ts',
    'packages/auth/src/application/profiles/profile-admission.service.ts',
    'packages/auth/src/infrastructure/persistence/drizzle/user.repository.ts',
    'packages/catalog/src/domain/product/fulfillment.ts',
    'packages/catalog/src/domain/offer/offer.aggregate.ts',
    'packages/catalog/src/application/get-offer/get-offer.service.ts',
    'packages/funnel/src/server/purchased-offer-snapshot.ts',
    'packages/funnel/src/server/members-grant.ts',
    'packages/payments/src/application/cancel-subscription/cancel-subscription.service.ts',
    'packages/payments/src/application/refund-payment/refund-payment.service.ts',
    'packages/payments/src/infrastructure/persistence/drizzle/outbox.repository.ts',
    'packages/fiscal/src/application/handle-payment-webhook/handle-payment-webhook.service.ts',
    'packages/fiscal/src/domain/dps/dps-builder.ts',
    'packages/core/src/learning/authoring.ts',
    'packages/core/src/studio/project-capabilities.ts',
    'packages/members/src/domain/learning/published-lesson-revisions.ts',
    'packages/members/src/domain/creations/creation.ts',
    'packages/members/src/application/studio/authorize-lesson-runtime.service.ts',
    'packages/members/src/application/creations/lesson-draft-access.service.ts',
    'packages/members/src/application/learning/section-progression.service.ts',
    'packages/members/src/application/get-attachment-download/get-attachment-download.service.ts',
    'packages/hub/src/application/showcase/showcase.service.ts',
    'packages/api-gateway/gateway.config.ts',
    'packages/core/src/live/contracts.ts',
    'packages/members/src/application/live/live.service.ts',
    'packages/members/src/application/live/live-workspace.service.ts',
    'packages/member-shell/src/components/live/live-classroom.tsx',
]


def slug(value: str) -> str:
    value = unicodedata.normalize('NFKD', value).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', value.lower()).strip('-')


def hash_bytes(value: bytes) -> str:
    return hashlib.sha256(value).hexdigest()


def render_chapter(filename: str, number: int) -> tuple[str, list[tuple[str, str]]]:
    md = MarkdownIt('commonmark', {'html': False}).enable('table')
    tokens = md.parse((SOURCE / filename).read_text(encoding='utf-8'))
    toc = []
    for i, token in enumerate(tokens):
        if token.type == 'heading_open':
            level = int(token.tag[1:])
            label = tokens[i + 1].content
            anchor = f'c{number}-{slug(label)}'
            token.attrSet('id', anchor)
            if level == 2:
                toc.append((anchor, label))
        if token.type in ('heading_open', 'heading_close'):
            token.tag = 'h' + str(min(6, int(token.tag[1:]) + 1))
    body = md.renderer.render(tokens, md.options, {})
    body = body.replace('<table>', '<div class="table-wrap" tabindex="0" role="region" aria-label="Tabela técnica com rolagem horizontal"><table>')
    body = body.replace('</table>', '</table></div>')
    subnav = ''.join(f'<a href="#{a}">{html.escape(t)}</a>' for a, t in toc)
    return f'<article id="capitulo-{number}" class="chapter" data-title="{html.escape(CHAPTERS[number-1][1])}"><div class="chapter-meta">CAPÍTULO {number:02d} / 09 <a href="fontes/{filename}" download>Fonte Markdown ↗</a></div>{body[:body.find("</h2>")+5]}<nav class="subnav" aria-label="Seções deste capítulo">{subnav}</nav>{body[body.find("</h2>")+5:]}</article>', toc


CSS = r'''
:root{--paper:#f5f4ed;--surface:#fffef8;--ink:#18342d;--muted:#5d6b63;--line:#d8dfd3;--green:#154b3c;--lime:#d7f267;--soft:#e8eee0;--mono:ui-monospace,Consolas,monospace;--rail:246px}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:86px}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.65 Atkinson,sans-serif}button,input{font:inherit}a{color:var(--green);text-underline-offset:3px}a:hover{text-decoration-thickness:2px}button,a,input{touch-action:manipulation}button{cursor:pointer}button:focus-visible,a:focus-visible,input:focus-visible,[tabindex]:focus-visible{outline:3px solid #557a06;outline-offset:4px}.skip{position:fixed;left:16px;top:-70px;z-index:100;background:var(--lime);padding:10px}.skip:focus{top:12px}.toolbar{height:66px;position:fixed;inset:0 0 auto 0;background:rgba(245,244,237,.97);border-bottom:1px solid var(--line);z-index:20;display:flex;align-items:center;gap:16px;padding:0 28px}.brand{font:800 20px Bricolage,sans-serif;text-decoration:none;white-space:nowrap}.brand span{display:inline-grid;place-items:center;background:var(--ink);color:var(--lime);width:30px;height:30px;border-radius:50%;margin-right:8px}.toolbar-label{font-size:13px;color:var(--muted);border-left:1px solid var(--line);padding-left:16px}.toolbar-actions{margin-left:auto;display:flex;gap:8px}.button{border:1px solid var(--line);border-radius:8px;padding:7px 12px;background:var(--surface);font-size:14px;color:var(--ink);text-decoration:none;white-space:nowrap}.button.primary{background:var(--ink);color:var(--lime);border-color:var(--ink)}#menu{display:none}.progress{position:fixed;top:65px;left:0;height:3px;width:0;background:#86aa29;z-index:21}.rail{position:fixed;top:66px;bottom:0;left:0;width:var(--rail);padding:28px 20px;overflow:auto;border-right:1px solid var(--line);background:var(--paper);z-index:15}.overline{font-size:11px;letter-spacing:.13em;font-weight:700;text-transform:uppercase;color:var(--muted)}.rail label{display:block;font-size:13px;font-weight:700;margin-bottom:7px}.search{width:100%;border:1px solid #b5c2b4;background:var(--surface);border-radius:7px;padding:9px 10px;font-size:14px}.search-hint{font-size:12px;color:var(--muted);margin:7px 0 22px}.rail nav{display:grid;gap:4px}.rail nav a{font-size:14px;line-height:1.35;padding:10px 8px;text-decoration:none;border-left:3px solid transparent;border-radius:3px}.rail nav a.active{background:var(--soft);border-left-color:var(--green);font-weight:700}.nav-num{font-family:var(--mono);color:var(--muted);font-size:11px;margin-right:7px}.rail-footer{border-top:1px solid var(--line);margin-top:26px;padding-top:17px;font-size:12px;color:var(--muted)}main{margin-left:var(--rail);padding:102px clamp(24px,4vw,76px) 60px;max-width:1600px}.hero{padding:32px 0 48px;display:grid;grid-template-columns:minmax(0,1.5fr) minmax(240px,1fr);gap:36px;align-items:end}.hero h1{font:650 clamp(42px,4.7vw,76px)/1.04 Bricolage,sans-serif;letter-spacing:-.045em;margin:20px 0}.hero h1 em{font-style:normal;display:block;color:#547426}.hero-lead{max-width:690px;font-size:19px;line-height:1.55;color:#455d50}.pills{display:flex;flex-wrap:wrap;gap:7px;margin:22px 0 0}.pill{border:1px solid #b9c7b0;border-radius:100px;padding:4px 10px;font-size:12px}.baseline{background:var(--ink);color:#f2f5e7;padding:26px;border-radius:14px;position:relative;overflow:hidden}.baseline:before{content:'↗';position:absolute;right:15px;top:-24px;font:160px Bricolage,sans-serif;color:#d7f26712}.baseline .overline{color:#d7f267}.baseline h2{font:500 29px/1.15 Bricolage,sans-serif;margin:16px 0}.baseline code{color:var(--lime);background:transparent;font-size:15px}.baseline p{font-size:14px;color:#cbd6c8;margin:16px 0 0}.metrics{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:0 0 44px}.metric{padding:18px 18px 18px 0;text-decoration:none}.metric strong{font:600 34px Bricolage,sans-serif;display:block}.metric span{font-size:13px;color:var(--muted)}.intro-callout{background:#e7eddb;border-left:4px solid #709d36;padding:17px 22px;font-size:15px;margin:0 0 40px}.intro-callout p{margin:0}.blueprint{border:1px solid var(--line);background:var(--surface);border-radius:12px;padding:25px;margin-bottom:58px}.blueprint h2{font:600 26px Bricolage,sans-serif;margin:7px 0 4px}.blueprint>p{font-size:14px;color:var(--muted);margin:8px 0 20px}.edge{border:1px dashed #8caa7c;border-radius:7px;padding:10px 15px;text-align:center;font-size:14px;margin-bottom:12px}.service-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}.service{padding:16px 11px;background:var(--soft);border:1px solid transparent;border-radius:8px;text-align:left;min-width:0}.service.selected{border-color:var(--green);background:#dfeabd}.service strong{font:600 20px Bricolage,sans-serif;display:block}.service small{font-size:12px;color:var(--muted)}.service-detail{padding:16px 0 0;font-size:14px;min-height:73px}.service-detail b{display:block}.transport{font:12px var(--mono);text-align:center;color:var(--muted);margin:16px 0 0}.chapter{border-top:1px solid #b8c9b4;padding-top:36px;margin-top:54px;scroll-margin-top:90px;min-width:0}.chapter-meta{font:11px var(--mono);color:var(--muted);letter-spacing:.08em;display:flex;justify-content:space-between;gap:20px}.chapter-meta a{letter-spacing:0}.chapter h2{font:600 clamp(29px,3vw,43px)/1.15 Bricolage,sans-serif;letter-spacing:-.025em;margin:16px 0 24px}.chapter h3{font:600 25px/1.25 Bricolage,sans-serif;margin:42px 0 15px;scroll-margin-top:86px}.chapter p,.chapter li{max-width:100ch}.chapter p{margin:15px 0}.chapter ul,.chapter ol{padding-left:23px}.chapter li{margin:7px 0}.subnav{display:flex;gap:7px;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:24px;margin-bottom:26px}.subnav a{font-size:12px;text-decoration:none;border:1px solid var(--line);padding:5px 9px;border-radius:5px;background:var(--surface)}code{font:12px/1.6 var(--mono);overflow-wrap:anywhere;color:#224d39;background:#e8eddf;padding:2px 4px;border-radius:3px}pre{background:#15352d;color:#eaf2e1;padding:22px;border-radius:9px;overflow:auto;font:12px/1.7 var(--mono);max-width:100%;tab-size:2}pre code{background:none;color:inherit;padding:0;overflow-wrap:normal}.table-wrap{overflow-x:auto;max-width:100%;margin:24px 0;border:1px solid var(--line);border-radius:8px;background:var(--surface)}table{border-collapse:collapse;width:100%;font-size:14px;line-height:1.5}th{background:#e6eddd;text-align:left;font-size:12px;color:#35523b;text-transform:uppercase;letter-spacing:.03em}td,th{padding:13px 14px;vertical-align:top;border-bottom:1px solid var(--line);min-width:110px}td:first-child{font-weight:600}tr:last-child td{border-bottom:0}tr:nth-child(even) td{background:#f5f7ee}table code{font-size:11px}details{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:15px 20px}summary{cursor:pointer;font-weight:700}.empty{display:none;padding:24px;background:var(--surface);border:1px solid var(--line);margin-bottom:24px}.document-footer{border-top:1px solid var(--line);margin-top:60px;padding-top:26px;color:var(--muted);font-size:13px}.requirement-controls{margin:20px 0;max-width:500px}.requirement-controls label{font-size:13px;font-weight:700;display:block}.requirement-controls input{margin-top:7px}.requirement-count{font-size:12px;color:var(--muted)}[hidden]{display:none!important}.back-top{display:inline-block;margin-top:20px;font-size:13px}body.searching .hero,body.searching .metrics,body.searching .blueprint,body.searching .intro-callout{display:none}
@media(min-width:1600px){main{margin-right:auto}}@media(max-width:1100px){:root{--rail:220px}.toolbar-label{display:none}.hero{grid-template-columns:1fr}.baseline{max-width:600px}.service-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.metrics{gap:5px}.metric strong{font-size:30px}}@media(max-width:760px){.toolbar{padding:0 14px;gap:9px}.brand{font-size:16px}.brand span{width:26px;height:26px;margin-right:5px}.toolbar-actions{gap:6px}.button{font-size:12px;padding:7px 9px}.toolbar .source-download{display:none}#menu{display:block}.rail{transform:translateX(-100%);transition:transform .18s;box-shadow:14px 0 40px #18342d18;width:270px}.rail.open{transform:translateX(0)}main{margin-left:0;padding:95px 18px 40px}.hero{padding-top:12px;gap:20px}.hero h1{font-size:46px}.hero-lead{font-size:18px}.metrics{grid-template-columns:repeat(2,1fr)}.metric{padding:15px 8px}.chapter h3{font-size:23px}.chapter-meta{font-size:10px}.chapter-meta a{font-size:11px}.blueprint{padding:20px}.service{padding:14px 10px}.service strong{font-size:18px}td,th{padding:10px;min-width:120px}table{font-size:13px}.subnav a{font-size:11px}.chapter{margin-top:40px}.chapter p,.chapter li{font-size:16px}pre{padding:16px;font-size:10px}.baseline h2{font-size:26px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}.rail{transition:none}}
@media print{@page{size:A4;margin:17mm 14mm}html{scroll-behavior:auto}body{font-size:10pt;background:white;color:#142c23}.toolbar,.rail,.progress,.skip,.subnav,.chapter-meta a,.requirement-controls,.back-top,.blueprint,.empty{display:none!important}main{padding:0;margin:0;max-width:none}.hero{padding:0 0 15px;display:block}.hero h1{font-size:36pt;max-width:600px}.hero-lead{font-size:12pt}.baseline{background:#e7eddb;color:#142c23;max-width:none;margin-top:20px;padding:15px}.baseline h2{font-size:18pt}.baseline p,.baseline .overline,.baseline code{color:#142c23}.metrics{margin-bottom:20px}.metric strong{font-size:22pt}.intro-callout{margin-bottom:20px}.chapter{break-before:page;border:0;padding:0;margin:0;display:block!important}.chapter h2{font-size:24pt}.chapter h3{font-size:15pt;margin-top:24px;break-after:avoid}.chapter p,.chapter li{font-size:10pt;line-height:1.5}.table-wrap{overflow:visible;border:0;border-radius:0;max-width:none}table{width:100%;font-size:8pt;table-layout:fixed}td,th{min-width:0;overflow-wrap:anywhere;padding:7px 6px}thead{display:table-header-group}tr{break-inside:avoid}th{font-size:7pt}code{font-size:7.5pt}pre{white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;font-size:7pt;background:#eff3e9;color:#142c23;padding:12px}pre code{font-size:inherit;color:inherit}details{border:0;padding:0}details>summary{margin-bottom:12px}a{color:inherit;text-decoration:none}.document-footer{font-size:9pt}.chapter[hidden],tr[hidden]{display:table-row!important}.chapter[hidden]{display:block!important}.chapter-meta{font-size:8pt}.pills{margin-top:15px}.pill{font-size:8pt}.service-detail{display:none}}
'''

JS = r'''
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const menu=$('#menu'),rail=$('.rail');
menu.addEventListener('click',()=>{const open=rail.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));if(open)$('#search').focus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){rail.classList.remove('open');menu.setAttribute('aria-expanded','false')}if(e.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();if(innerWidth<=760){rail.classList.add('open');menu.setAttribute('aria-expanded','true')}$('#search').focus()}});
all('.rail nav a').forEach(a=>a.addEventListener('click',()=>{rail.classList.remove('open');menu.setAttribute('aria-expanded','false')}));
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const chapters=all('.chapter'),texts=chapters.map(x=>norm(x.textContent));
$('#search').addEventListener('input',e=>{const q=norm(e.target.value.trim());let visible=0;document.body.classList.toggle('searching',Boolean(q));chapters.forEach((c,i)=>{const match=!q||texts[i].includes(q);c.hidden=!match;if(match)visible++});$('#search-status').textContent=q?`${visible} capítulos contêm o termo.`:'Busca em todos os capítulos.';$('#empty').style.display=visible?'none':'block'});
const reqArticle=$('#capitulo-7'),reqTable=reqArticle.querySelector('table');
const requirementTotal=reqTable.querySelectorAll('tbody tr').length;const controls=document.createElement('div');controls.className='requirement-controls';controls.innerHTML='<label for="req-filter">Filtrar a matriz por requisito, domínio, entrega ou teste</label><input id="req-filter" class="search" type="search" placeholder="Ex.: R40, T15, E10 ou financeiro"><div class="requirement-count" role="status" id="req-count">Requisitos carregados.</div>';reqTable.closest('.table-wrap').before(controls);
$('#req-count').textContent=`${requirementTotal} requisitos.`;
$('#req-filter').addEventListener('input',e=>{const q=norm(e.target.value);let n=0;all('#capitulo-7 tbody tr').forEach(row=>{row.hidden=!norm(row.textContent).includes(q);if(!row.hidden)n++});$('#req-count').textContent=`${n} de ${requirementTotal} requisitos.`});
const descriptions={auth:['Auth · identidade e autoridade','Mantém perfil, custódia, responsáveis e sessões. Não decide preço nem seleção pedagógica.'],institutions:['Institutions · organização do serviço','Mantém matrícula, turma, atribuição, plano, contrato e fatura. Referencia a tentativa; não duplica projeto ou progresso.'],members:['Members · aprendizagem e direitos','Publica atividades e coleções, resolve licenças e conserva tentativas, projetos e evidências por contexto.'],commerce:['Comércio · contrato e dinheiro','Catalog define oferta; Funnel congela pedido; Payments confirma dinheiro; Fiscal emite e concilia documentos.']};
all('.service').forEach(b=>b.addEventListener('click',()=>{all('.service').forEach(x=>{x.classList.remove('selected');x.setAttribute('aria-pressed','false')});b.classList.add('selected');b.setAttribute('aria-pressed','true');const d=descriptions[b.dataset.service];$('#service-detail').replaceChildren(Object.assign(document.createElement('b'),{textContent:d[0]}),document.createTextNode(d[1]))}));
const obs=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){all('.rail nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+entry.target.id))}},{rootMargin:'-10% 0px -75% 0px'});chapters.forEach(c=>obs.observe(c));
addEventListener('scroll',()=>{$('#progress').style.width=(scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)*100)+'%'},{passive:true});
$('#print').addEventListener('click',()=>print());let printStates=[];addEventListener('beforeprint',()=>{printStates=all('details').map(d=>[d,d.open]);all('details').forEach(d=>d.open=true)});addEventListener('afterprint',()=>{printStates.forEach(([d,state])=>d.open=state)});
'''


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / 'fontes').mkdir(exist_ok=True)
    # Uma nova renderização invalida a prova e o PDF anteriores.
    (OUT / 'especificacao-tecnica.pdf').unlink(missing_ok=True)
    (OUT / 'verificacao-dos-artefatos.json').write_text(json.dumps({'status':'not_verified','nextStep':'python docs/familias-e-escolas/revisao-integrada/verificar.py'}),encoding='utf-8')
    previous = (ROOT / 'output/proposta-familias-escolas-2026-11-29/01-manual-interno.html').read_text(encoding='utf-8')
    fonts = '\n'.join(re.findall(r'@font-face[^}]*}', previous))
    licenses = previous[previous.index('<!--'):previous.index('-->')+3]
    chapters = [render_chapter(filename, i+1)[0] for i, (filename, _) in enumerate(CHAPTERS)]
    nav = ''.join(f'<a href="#capitulo-{i+1}"><span class="nav-num">{i+1:02d}</span>{label}</a>' for i, (_, label) in enumerate(CHAPTERS))
    contract = html.escape((SOURCE / 'contratos.ts').read_text(encoding='utf-8'))
    chapters.append(f'<article class="chapter" id="contratos"><div class="chapter-meta">ANEXO / CONTRATOS PÚBLICOS <a href="fontes/contratos.ts" download>Baixar TypeScript ↗</a></div><h2>Contratos que tornam as regras verificáveis.</h2><p>Tipos propostos para o Core. A implementação deverá acrescentar schemas de runtime e integrar as portas à arquitetura existente. Este anexo não é código implantado.</p><details><summary>Abrir contratos TypeScript completos</summary><pre><code>{contract}</code></pre></details></article>')
    nav += '<a href="#contratos"><span class="nav-num">↗</span>Contratos TypeScript</a>'
    services = ''.join(f'<button type="button" class="service {"selected" if key=="members" else ""}" data-service="{key}" aria-pressed="{"true" if key=="members" else "false"}"><strong>{name}</strong><small>{sub}</small></button>' for key,name,sub in [('auth','Auth','Identidade e responsáveis'),('institutions','Institutions','Organização e contratos'),('members','Members','Aprendizagem e licenças'),('commerce','Comércio','Oferta, dinheiro e fiscal')])
    requirement_count=len(re.findall(r'^\| R\d+ \|',(SOURCE/'07-rastreabilidade.md').read_text(encoding='utf-8'),re.M))
    delivery_count=len(re.findall(r'^\| E\d+ \|',(SOURCE/'06-entrega-qualidade.md').read_text(encoding='utf-8'),re.M))
    test_count=len(re.findall(r'^\| T\d+ \|',(SOURCE/'06-entrega-qualidade.md').read_text(encoding='utf-8'),re.M))
    page = f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="description" content="Especificação técnica completa do Sistema Zero para famílias, escolas e instituições, baseada na main e na nova proposta."><title>Especificação técnica · Famílias, Escolas e Instituições | Sistema Zero</title>{licenses}<style>{fonts}{CSS}</style></head><body><a class="skip" href="#conteudo">Ir ao conteúdo</a><header class="toolbar"><a class="brand" href="#inicio"><span>0</span>Sistema Zero</a><span class="toolbar-label">Especificação técnica / Uso interno</span><div class="toolbar-actions"><button type="button" class="button" id="menu" aria-controls="indice" aria-expanded="false">Índice</button><a class="button source-download" href="especificacao-completa.md" download>Baixar especificação</a><button type="button" class="button primary" id="print">Imprimir / PDF</button></div></header><div class="progress" id="progress" aria-hidden="true"></div><aside class="rail" id="indice"><label for="search">Buscar na especificação</label><input class="search" id="search" type="search" placeholder="Ex.: licença, turma, estorno"><p class="search-hint" id="search-status" role="status">Busca em todos os capítulos.</p><p class="overline">Leitura por domínio</p><nav aria-label="Capítulos">{nav}</nav><div class="rail-footer">29 NOV 2026 · V1.5<br>Base: main <code>7fe1073a8</code><br>Proposta para construção completa.<br><a href="baseline-e-fontes.json">Registro das fontes ↗</a></div></aside><main id="conteudo"><section class="hero" id="inicio"><div><span class="overline">Famílias · Escolas · Instituições</span><h1>A plataforma inteira.<em>Especificada para construir.</em></h1><p class="hero-lead">Arquitetura, dados, acessos, bibliotecas, dinheiro e operação conectados ao mesmo compromisso: a criança cria, seu trabalho permanece e cada contexto recebe o acesso certo.</p><div class="pills"><span class="pill">Produto completo</span><span class="pill">Base exclusiva: main</span><span class="pill">Nova proposta · Revisão 7</span></div></div><aside class="baseline"><div class="overline">Referência técnica congelada</div><h2>Uma base clara.<br>Um contrato de construção.</h2><code>main@7fe1073a8</code><p>Código consultado em 29/11/2026. A análise de reaproveitamento da staging pertence à implementação. Presença na main não comprova deploy.</p></aside></section><div class="metrics"><a class="metric" href="#capitulo-7"><strong>{requirement_count}</strong><span>requisitos rastreáveis</span></a><a class="metric" href="#capitulo-6"><strong>{delivery_count}</strong><span>entregas de construção</span></a><a class="metric" href="#capitulo-6"><strong>{test_count}</strong><span>grupos de testes de aceite</span></a><a class="metric" href="#capitulo-3"><strong>12</strong><span>atividades a produzir</span></a></div><div class="intro-callout"><p><b>Escopo completo, do cadastro ao encerramento.</b> A implantação é integral por público: famílias, instituições, escolas e consolidação. Cada liberação exige identidade, conteúdo, execução, cobrança, fiscal e operação correspondentes prontos. Este documento especifica o trabalho; não declara funcionalidades implementadas.</p></div><section class="blueprint" aria-labelledby="architecture-title"><span class="overline">Arquitetura em uma vista</span><h2 id="architecture-title">Cada domínio tem uma responsabilidade.</h2><p>Selecione um domínio para entender sua autoridade.</p><div class="edge">Família / Criança / Mediador / Equipe → BFF + Gateway → Serviços</div><div class="service-grid">{services}</div><div class="transport">CONTRATOS VERSIONADOS · OUTBOX / INBOX · EFEITOS IDEMPOTENTES</div><div class="service-detail" id="service-detail" role="status"><b>Members · aprendizagem e direitos</b>Publica atividades e coleções, resolve licenças e conserva tentativas, projetos e evidências por contexto.</div></section><div class="empty" id="empty">Nenhum capítulo encontrado. Tente outro termo.</div>{''.join(chapters)}<footer class="document-footer"><b>Sistema Zero · Especificação proposta V1.5</b><p>Fonte de produto: nova proposta comercial/conceitual e guia de bibliotecas, revisão 7. Escopo final: produto completo. Os critérios de aceite são para a implementação; os testes do aplicativo não foram executados nesta entrega documental.</p><a href="fontes/README.md">Orientação e fontes editáveis</a> · <a href="baseline-e-fontes.json">Baseline e hashes</a><br><a class="back-top" href="#inicio">Voltar ao início ↑</a></footer></main><script>{JS}</script></body></html>'''
    (OUT / 'index.html').write_text(page, encoding='utf-8')
    combined = (SOURCE / 'README.md').read_text(encoding='utf-8') + '\n\n' + '\n\n---\n\n'.join((SOURCE / f).read_text(encoding='utf-8') for f, _ in CHAPTERS)
    combined += '\n\n# Anexo · Contratos públicos\n\n```typescript\n' + (SOURCE / 'contratos.ts').read_text(encoding='utf-8') + '\n```\n'
    for filename in ['README.md'] + [f for f, _ in CHAPTERS] + ['contratos.ts']:
        combined = combined.replace(']('+filename+')', '](fontes/'+filename+')')
    (OUT / 'especificacao-completa.md').write_text(combined, encoding='utf-8')
    source_files = ['README.md'] + [f for f, _ in CHAPTERS] + ['contratos.ts', 'gerar.py']
    for filename in source_files:
        shutil.copyfile(SOURCE / filename, OUT / 'fontes' / filename)
    evidence = []
    for path in EVIDENCE:
        result = subprocess.run(['git', 'show', f'{BASE}:{path}'], cwd=MAIN, capture_output=True, check=True)
        evidence.append({'path': path, 'gitRef': BASE, 'sha256': hash_bytes(result.stdout)})
    product_names = ['01-manual-interno.html','02-para-familias.html','03-para-instituicoes.html','04-para-escolas.html','05-diretrizes-bibliotecas.html','catalogo-exemplos-bibliotecas.json','tabela-precos-proposta.json']
    product = [{'path': 'output/proposta-familias-escolas-2026-11-29/'+f, 'sha256': hash_bytes((ROOT / 'output/proposta-familias-escolas-2026-11-29' / f).read_bytes())} for f in product_names]
    manifest = {'version': '1.5', 'date': '2026-11-29', 'status': 'proposed_specification', 'scope': 'complete_product', 'codeBaseline': {'ref':'origin/main','commit':BASE,'deploymentVerified':False}, 'stagingReuseAnalysis':'deferred_to_implementation_by_user_direction', 'codeEvidence':evidence, 'productEvidence':product, 'sources':[{'file':f,'sha256':hash_bytes((SOURCE/f).read_bytes())} for f in source_files], 'verificationScope':'artifact_and_contracts_only; no_application_test_claim'}
    (OUT / 'baseline-e-fontes.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    (OUT / 'LEIA-ME.txt').write_text('SISTEMA ZERO · ESPECIFICAÇÃO TÉCNICA COMPLETA\n\nAbra index.html no navegador. Funciona sem internet.\nUse o índice, a busca, a matriz filtrável e Imprimir / PDF.\nAs fontes editáveis estão em fontes/.\n\nBaseline exclusiva: origin/main@'+BASE+'\nEscopo: produto completo, sem entrega comercial reduzida a piloto.\nA conciliação da staging fica para a implementação.\n\nDocumentação proposta, não código implantado. Nenhum aplicativo, banco, catálogo ou deploy foi alterado.\n', encoding='utf-8')
    print(json.dumps({'status':'rendered_draft','html':str(OUT / 'index.html'),'nextStep':'python docs/familias-e-escolas/revisao-integrada/verificar.py','chapters':len(CHAPTERS),'requirements':requirement_count,'sourceWords':len(combined.split()),'bytes':len(page.encode())}, ensure_ascii=False))


if __name__ == '__main__':
    main()
