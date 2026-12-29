import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { BRAND_SYSTEMS } from '../../../packages/ui/src/lib/system-brand'
import { PALETTE_RECIPES } from '../../../packages/ui/src/tokens/palettes'
import { art, kit, read, root, work } from './kit'

const dest = join(homedir(), 'Videos', 'Sistema Zero - Estudio SVG')
mkdirSync(dest, { recursive: true })
const font = (family: string) =>
  "@font-face{font-family:'" +
  family +
  "';font-weight:100 1000;src:url(data:font/woff2;base64," +
  readFileSync(
    join(
      root,
      'packages/community-kids/public/computacao-faisca',
      family.replace(' ', '') + '.woff2',
    ),
  ).toString('base64') +
  ')}'
for (const license of ['baloo2', 'nunito'])
  copyFileSync(
    join(root, 'packages/studio/src/official-extensions/fonts/OFL-' + license + '.txt'),
    join(dest, 'OFL-' + license + '.txt'),
  )
const asset = (s: string) => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64')
const signs: Record<string, string> = {},
  cast: Record<string, string> = {}
const profiles = []
const labels = {
  faisca: 'Faísca',
  explorador: 'Explorador',
  construtor: 'Construtor',
  inventor: 'Inventor',
  arquiteto: 'Arquiteto',
  visionario: 'Visionário',
  realizador: 'Realizador',
}
for (const area of BRAND_SYSTEMS)
  for (const [band, title] of Object.entries(labels))
    for (const { id } of PALETTE_RECIPES)
      for (const role of band === 'realizador' ? ['aluno', 'pais', 'educador'] : ['aluno']) {
        const { profile, logo } = kit(band, role, area, id)
        const colors = profile.colors as Record<string, string>
        for (const k of ['raio', 'contorno', 'relevo', 'toque', 'action', 'ink', 'ground'])
          if (!colors[k]) throw Error(band + ': ' + k)
        const stage = ['faisca', 'explorador', 'construtor'].includes(band) ? 'crianca' : band
        const people =
          stage === 'realizador'
            ? role === 'aluno'
              ? ['andre', 'debora']
              : ['helena', 'julio']
            : ['dede-' + stage, 'debinha-' + stage]
        for (const who of people) cast[who] ??= asset(read(join(art, 'prototipos', who + '.svg')))
        signs[area] ??= asset(logo)
        profiles.push({ ...profile, title, people })
      }
if (new Set(Object.values(signs)).size !== BRAND_SYSTEMS.length)
  throw Error('Assinaturas duplicadas')
const data = JSON.stringify({ profiles, signs, cast }).replaceAll('<', '\\u003c')
const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Perfis visuais · Sistema Zero</title>
<style>${font('Nunito')}${font('Baloo 2')}*{box-sizing:border-box}body{margin:0;background:#f1f5fb;color:#16284b;font:16px/1.45 Nunito,sans-serif}main{max-width:1440px;margin:auto;padding:30px 4vw}h1,h2,p{margin:0}h1{font-size:32px}aside{margin:20px 0;display:flex;align-items:center;flex-wrap:wrap;gap:16px}select{font:inherit;color:inherit;background:white;border:1px solid #b7c8e0;border-radius:10px;padding:8px 13px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:20px}article{background:white;border-radius:16px;overflow:hidden;border:1px solid #d9e3f0}header{height:215px;background:var(--bg);position:relative;display:flex;align-items:center;justify-content:center;gap:2px}img{height:182px}img:first-child{position:absolute;top:14px;left:16px;width:96px;height:auto}div{margin:15px 20px 19px}h2{font:800 23px var(--font);color:var(--ink)}small{color:#526684}span{background:var(--accent);border-radius:var(--radius);height:var(--height);width:42%;margin:8px auto;display:grid;place-items:center;color:white;font-weight:900;box-shadow:0 var(--depth) var(--shadow);border:var(--stroke) solid var(--shadow);font-family:var(--font)}code{color:#3b5370;font-size:12px}footer{padding:24px 0}</style>
<main><h1>Perfis visuais de aula</h1><p>Confira a assinatura, a idade do elenco e as formas da interface em cada faixa. As cartelas usam as cores e medidas do Sistema Zero.</p>
<aside><label>Área <select id="area"><option value="kids">Kids</option><option value="familia">Família</option><option value="escola">Escola</option></select></label><label>Paleta <select id="color"><option value="blue">Azul</option><option value="teal">Turquesa</option><option value="green">Verde</option><option value="orange">Laranja</option><option value="pink">Rosa</option><option value="purple">Roxo</option></select></label><small>7 faixas · 9 combinações de faixa e papel por paleta</small></aside>
<section></section><footer>Uma ficha de identidade apresenta o elenco de referência. Cada roteiro define quem entra em cena. Os códigos de revisão permitem comparar a ficha com o projeto.</footer></main>
<script>const {profiles,signs,cast}=${data}
const area=document.querySelector('#area'),color=document.querySelector('#color'),panel=document.querySelector('section')
function show(){
 panel.replaceChildren()
 for(const p of profiles.filter(p=>p.area===area.value&&p.palette===color.value)){
 const c=p.colors, row=document.createElement('article')
 const role=({aluno:'Aluno',educador:'Educadores',pais:'Pais'})[p.role]
 for(const [k,v] of Object.entries({bg:c.ground,accent:c.action,shadow:c['action-step'],radius:c.raio,depth:c.relevo,stroke:c.contorno,font:p.fonts[0],height:c.toque,ink:c.ink}))row.style.setProperty('--'+k,v)
 const head=document.createElement('header')
 for(const who of ['marca',...p.people]){const img=document.createElement('img');img.src=who==='marca'?signs[p.area]:cast[who];img.alt=who==='marca'?p.area:who;head.append(img)}
 row.append(head)
 const body=document.createElement('div')
 for(const [tag,text] of [['h2',p.title+' · '+role],['small',p.people.join('  +  ')],['span','Próxima parte'],['code',p.fonts.join(' / ')+' · '+c.action+' · '+p.revision.slice(0,10)]]){const el=document.createElement(tag);el.textContent=text;body.append(el)}
 row.append(body);panel.append(row)
 }}
area.onchange=color.onchange=show;show()</script></html>`
writeFileSync(join(dest, 'Perfis visuais.html'), html)
writeFileSync(join(work, 'perfis.json'), JSON.stringify(profiles, null, 2))
console.log(profiles.length, 'perfis em', dest)
