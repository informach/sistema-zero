/** Os desenhos que faltavam no conjunto do padrão, tirados da biblioteca de ícones do app (lucide-react). node gen/icones-mais.mjs */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const base = new URL('../../../../packages/ui/node_modules/lucide-react/dist/esm/icons/', import.meta.url), out = {}
for (const n of 'music music-2 drum wand-sparkles audio-lines shuffle repeat-2 timer minus bubbles bot arrow-up-from-line volume-2 volume-x headphones keyboard pen-line monitor-play file-music monitor coins zap star square history sliders-horizontal inbox user-round users-round layout-grid rectangle-ellipsis palette'.split(' ')) {
  const f = new URL(n + '.js', base); if (!existsSync(f)) { console.log('falta', n); continue }
  let t = readFileSync(f, 'utf8'); const re = t.match(/export \{ default \} from '\.\/(.*?)\.js'/); if (re) t = readFileSync(new URL(re[1] + '.js', base), 'utf8')
  const m = t.match(/__iconNode = (\[[\s\S]*?\]);\nconst/); if (!m) { console.log('sem desenho', n); continue }
  out[n] = Function('return ' + m[1])().map(([tag, a]) => `<${tag} ${Object.entries(a).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ')}></${tag}>`).join('')
}
writeFileSync(new URL('icones-mais.json', import.meta.url), JSON.stringify(out)); console.log(Object.keys(out).length)
