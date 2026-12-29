/** Os desenhos que faltavam no conjunto do padrão, tirados da biblioteca de ícones do app (lucide-react). node gen/icones-mais.mjs */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const base = new URL('../../../../packages/ui/node_modules/lucide-react/dist/esm/icons/', import.meta.url), out = {}
for (const n of 'keyboard hand shopping-basket delete corner-down-left arrow-big-up factory recycle cup-soda flower-2 volume-2 volume-x music target gauge store users handshake square backpack briefcase-business maximize-2 minimize-2 sun cloud-rain party-popper trending-up truck calendar-days coins info chart-column megaphone wallet hourglass rotate-ccw play eye star trophy layers droplets image type hash square-stack minus plus x check arrow-right lightbulb package file-text user-round key-round hand-helping circle-dot archive zap hand-heart receipt hammer'.split(' ')) {
  const f = new URL(n + '.js', base); if (!existsSync(f)) { console.log('falta', n); continue }
  let t = readFileSync(f, 'utf8'); const re = t.match(/export \{ default \} from '\.\/(.*?)\.js'/); if (re) t = readFileSync(new URL(re[1] + '.js', base), 'utf8')
  const m = t.match(/__iconNode = (\[[\s\S]*?\]);\nconst/); if (!m) { console.log('sem desenho', n); continue }
  out[n] = Function('return ' + m[1])().map(([tag, a]) => `<${tag} ${Object.entries(a).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ')}></${tag}>`).join('')
}
writeFileSync(new URL('icones-mais.json', import.meta.url), JSON.stringify(out)); console.log(Object.keys(out).length)
