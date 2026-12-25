import { createRequire } from 'node:module'; import { writeFileSync, readFileSync, readdirSync, existsSync, mkdirSync, rmSync } from 'node:fs'; import http from 'node:http'
import { P, doc, RAIZ, ARQ, BLOB } from './lib.mjs'
for (const f of readdirSync(new URL('.',import.meta.url)).filter(f=>/^p\d/.test(f)).sort((a,b)=>parseInt(a.slice(1))-parseInt(b.slice(1)))) await import('./'+f)
const so=process.argv.slice(2)
const mapa=Object.fromEntries(Object.entries(BLOB).map(([n,id])=>[id,n]))
const T={html:'text/html; charset=utf-8',js:'text/javascript',svg:'image/svg+xml',webp:'image/webp'}
const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);let f=u.startsWith('/_blob/')?ARQ[mapa[u.slice(7)]??u.slice(7)]:RAIZ+'project'+u;if(!existsSync(f)){r.writeHead(404).end();return}r.writeHead(200,{'content-type':T[f.split('.').pop()]||'text/plain'}).end(readFileSync(f))}).listen(0)
const base='http://127.0.0.1:'+s.address().port+'/'
const require=createRequire((new URL('../../../../',import.meta.url).pathname.replace(/^\/(\w:)/,'$1'))+'packages/funnel/package.json'); const {chromium}=require('playwright')
if(!existsSync(RAIZ+'shots'))mkdirSync(RAIZ+'shots')
const hf=RAIZ+'alturas.json', H=existsSync(hf)?JSON.parse(readFileSync(hf,'utf8')):{}
const parte=(so.find(x=>/^\d\/\d$/.test(x))||'').split('/').map(Number); if(parte[1])so.splice(so.findIndex(x=>/^\d\/\d$/.test(x)),1)
/* No máximo dois navegadores no computador inteiro: as vagas são as mesmas do montador das outras faixas. */
const VG=new URL('../../faixas-no-padrao-2026-12-24/out/',import.meta.url).pathname.replace(/^\/(\w:)/,'$1'); mkdirSync(VG,{recursive:true})
const livre=(v)=>{try{mkdirSync(v);writeFileSync(v+'/pid',String(process.pid));return true}catch{try{process.kill(Number(readFileSync(v+'/pid','utf8')),0)}catch(e){if(e.code!=='EPERM')rmSync(v,{recursive:true,force:true})}return false}}
let vaga; while(!(vaga=[0,1].map(i=>VG+'.vaga'+i).find(livre))) await new Promise(r=>setTimeout(r,400)); process.on('exit',()=>rmSync(vaga,{recursive:true,force:true}))
const b=await chromium.launch(); const fila=P.filter((p,i)=>!parte[1]||i%parte[1]===parte[0]).filter(p=>!so.length||so.some(x=>p.arq.startsWith(x)||p.pag===x))
const feitas=new Set(fila.map(p=>p.arq))
const ctx=await b.newContext()
await Promise.all([0,1,2].map(async()=>{ const pg=await ctx.newPage(); const err=[]; pg.on('console',m=>m.type()==='error'&&err.push(m.text())); pg.on('requestfailed',r=>err.push('falhou '+r.url()))
 for(;;){const p=fila.shift(); if(!p)break; err.length=0; const arq=RAIZ+'project/'+p.arq+'.dc.html'
  writeFileSync(arq,doc(p,900)); await pg.setViewportSize({width:p.w,height:700}); await pg.goto(base+p.arq+'.dc.html'); await pg.waitForSelector('.tela, .plano',{timeout:15000}); await pg.evaluate(()=>document.fonts.ready); await pg.waitForLoadState('networkidle')
  const r=await pg.evaluate(()=>{const t=document.querySelector('.tela,.plano');const W=t.getBoundingClientRect();const ruim=[];for(const e of t.querySelectorAll('*')){if(e.closest('[data-corta]')||e.closest('[data-parada]')||(e.closest('svg')&&e.tagName!=='svg'))continue;const q=e.getBoundingClientRect();if(q.right>W.right+1&&!e.closest('[data-corta]'))ruim.push('passa: '+e.tagName+' '+(e.textContent||'').slice(0,30));if(['BUTTON','A','H1','H2','H3','P','SPAN','LI'].includes(e.tagName)&&e.scrollWidth>e.clientWidth+2&&e.clientWidth>0&&getComputedStyle(e).display!=='inline')ruim.push('estoura: '+e.tagName+' '+(e.textContent||'').trim().slice(0,40));if(e.tagName==='IMG'&&!e.naturalWidth)ruim.push('img');}return{h:Math.ceil(W.height),ruim:[...new Set(ruim)].slice(0,8),baloo:document.fonts.check('800 20px "Baloo 2"')}})
  H[p.arq]=r.h; writeFileSync(arq,doc(p,r.h)); await pg.setViewportSize({width:p.w,height:Math.min(r.h,6000)}); await pg.screenshot({path:RAIZ+'shots/'+p.arq+'.png'})
  console.log(p.arq,p.w+'x'+r.h,r.baloo?'':'SEM FONTE',r.ruim.join(' | '),err.join(' ; ').slice(0,300)) } }))
{const atual=existsSync(hf)?JSON.parse(readFileSync(hf,'utf8')):{};for(const p of P)if(feitas.has(p.arq))atual[p.arq]=H[p.arq];writeFileSync(hf,JSON.stringify(atual))}; await b.close(); s.close()
