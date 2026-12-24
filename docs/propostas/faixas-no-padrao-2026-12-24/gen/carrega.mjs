/** Carrega todos os t*.mjs. Um arquivo com erro não derruba os outros: o erro sai em FALHAS. */
import { readdirSync } from 'node:fs'
import { TELAS, PAGINAS, MODELOS } from './telas.mjs'
export const FALHAS = []
for (const f of readdirSync(new URL('.', import.meta.url)).filter((f) => /^t\d.*\.mjs$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)))) await import('./' + f).catch((e) => FALHAS.push(`${f}: ${e.stack?.split('\n').slice(0, 3).join(' ')}`))
PAGINAS.sort((a, b) => a.ordem - b.ordem)
export { TELAS, PAGINAS, MODELOS }
