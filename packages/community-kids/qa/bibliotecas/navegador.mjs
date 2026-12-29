// Um Chrome só, dividido por todos: `node qa/bibliotecas/navegador.mjs` deixa o endereço em .cache.
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const kids = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const { chromium } = createRequire(resolve(kids, '../studio/package.json'))('playwright-core')
const cache = resolve(kids, '../../.cache/bancada-bibliotecas')
mkdirSync(cache, { recursive: true })
const servidor = await chromium.launchServer({ channel: 'chrome', headless: true })
writeFileSync(resolve(cache, 'navegador.txt'), servidor.wsEndpoint())
console.log('Navegador pronto.')
