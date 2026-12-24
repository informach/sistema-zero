import { readdirSync } from 'node:fs'
import { TELAS, PAGINAS } from './telas.mjs'
for (const f of readdirSync(new URL('.', import.meta.url)).filter((f) => /^t\d.*\.mjs$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)))) await import('./' + f)
PAGINAS.sort((a, b) => a.ordem - b.ordem)
export { TELAS, PAGINAS }
