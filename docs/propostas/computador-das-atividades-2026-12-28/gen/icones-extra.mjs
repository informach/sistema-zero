/** Os desenhos que faltavam no conjunto do padrão, tirados da mesma biblioteca do app (lucide-react). node gen/icones-extra.mjs */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const base = new URL('../../../../packages/ui/node_modules/lucide-react/dist/esm/icons/', import.meta.url), out = {}
for (const n of 'globe search-x replace monitor filter play list-checks eye file-text presentation table-2 scissors clipboard-paste wifi headphones speaker folder-plus folder-open minus square-stack bold chart-column trending-up newspaper landmark piggy-bank shopping-cart thermometer sprout quote bookmark eraser file-image layout-grid flask-conical cloud-off paperclip share-2 sigma arrow-down-wide-narrow funnel divide truck ticket store ruler vote sun-medium cloud-rain cloud-sun columns-2 mouse-pointer-click keyboard plug circle-dot save panel-top scan-search shield-check list-ordered banknote coins pen-line copy-check external-link user-round calendar megaphone message-circle send plus pause mic heart-handshake clock map-pin package receipt percent history calendar-days thermometer-sun snowflake moon wallet file-check-2 circle-check list-checks play copy upload filter eye chevron-right key-round badge-check triangle-alert landmark users circle-help pencil'.split(' ')) {
  const f = new URL(n + '.js', base); if (!existsSync(f)) { console.log('falta', n); continue }
  let t = readFileSync(f, 'utf8'); const re = t.match(/export \{ default \} from '\.\/(.*?)\.js'/); if (re) t = readFileSync(new URL(re[1] + '.js', base), 'utf8')
  const m = t.match(/__iconNode = (\[[\s\S]*?\]);\nconst/); if (!m) { console.log('sem desenho', n); continue }
  out[n] = Function('return ' + m[1])().map(([tag, a]) => `<${tag} ${Object.entries(a).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ')}></${tag}>`).join('')
}
writeFileSync(new URL('icones-extra.json', import.meta.url), JSON.stringify(out)); console.log(Object.keys(out).length)
