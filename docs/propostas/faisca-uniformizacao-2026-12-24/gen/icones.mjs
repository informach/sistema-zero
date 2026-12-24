import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const base=(new URL('../../../../',import.meta.url).pathname.replace(/^\/(\w:)/,'$1'))+'packages/ui/node_modules/lucide-react/dist/esm/icons/'
const nomes='house route x star undo-2 redo-2 accessibility smile meh frown thumbs-up search log-out key-round send calendar-days  sparkles messages-square circle-user-round circle-help mail volume-2 play check arrow-left arrow-right ellipsis plus lock star flame coins zap trophy target medal search heart users user bed-double shirt settings sliders-horizontal pencil palette box blocks lightbulb copy trash-2 undo-2 rotate-ccw eye flag map map-pin compass footprints gift award bell calendar clock wifi-off refresh-cw x mic camera image layers film rotate-cw move maximize-2 puzzle link book-open graduation-cap calculator monitor wallet school hand hand-heart pointer send download upload chevron-right chevron-left chevron-down list cloud cloud-check megaphone smile frown message-circle life-buoy sun moon type accessibility music grid-3x3 square circle crown shield log-out folder history badge-check cpu gamepad-2 archive swords door-open rocket tablet smartphone'.split(' ')
const out={}
for(const n of nomes){ const f=base+n+'.js'; if(!existsSync(f)){console.log('falta',n);continue}
 let t=readFileSync(f,'utf8'); let re=t.match(/export \{ default \} from '\.\/(.*?)\.js'/); if(re) t=readFileSync(base+re[1]+'.js','utf8')
 const m=t.match(/__iconNode = (\[[\s\S]*?\]);\nconst/); if(!m){console.log('sem no',n);continue}
 out[n]=eval(m[1]).map(([tag,a])=>`<${tag} ${Object.entries(a).filter(([k])=>k!=='key').map(([k,v])=>`${k}="${v}"`).join(' ')}/>`).join('') }
writeFileSync(new URL('./icones.json',import.meta.url),JSON.stringify(out)); console.log(Object.keys(out).length)
