/** Carrega todos os arquivos de telas (tN-*.mjs), em ordem. */
import { readdirSync } from 'node:fs'
export const carrega = async () => { for (const a of readdirSync(new URL('.', import.meta.url)).filter((x) => /^t\d.*\.mjs$/.test(x)).sort()) await import(new URL(a, import.meta.url)) }
