/** Aplica nas pranchas já montadas a troca de cor por nome (comNome), sem fotografar de novo. node gen/cores-prontas.mjs */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { comNome, FX, RAIZ } from './telas.mjs'
let mudou = 0
for (const f of FX) for (const a of readdirSync(`${RAIZ}out/${f}/project`).filter((x) => x.endsWith('.dc.html'))) {
  const p = `${RAIZ}out/${f}/project/${a}`, t = readFileSync(p, 'utf8'), i = t.indexOf('</helmet>'), n = t.slice(0, i) + comNome(t.slice(i))
  if (n !== t) { writeFileSync(p, n); mudou++ }
}
console.log(mudou, 'pranchas com a cor pelo nome')
