// bun scripts/importar-cenarios/index.ts <diretório com os GLBs verificados>
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import fontes from '../../src/aventura/cenarios/fontes.json'

const pasta = process.argv[2]
if (!pasta) throw Error('Informe a pasta de arquivos GLB do Artes 3D')
const hash = (dados: Uint8Array | string) => createHash('sha256').update(dados).digest('hex')
const binarios = new Map<string, Uint8Array>()
const modelos = Object.entries(fontes.modelos)
for (const [, { fonte, sha256 }] of modelos) {
  const glb = new Uint8Array(await Bun.file(resolve(pasta, fonte + '.glb')).arrayBuffer())
  if (hash(glb) !== sha256) throw Error('Arquivo de origem divergente: ' + fonte)
  binarios.set(fonte, glb)
}
const bundle = await Bun.build({
  entrypoints: [resolve(import.meta.dir, 'malha.ts')],
  target: 'browser',
})
if (!bundle.success) throw new AggregateError(bundle.logs)
const javascript = await bundle.outputs[0]!.text()
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
const geometria: Record<string, string> = {}
try {
  const page = await browser.newPage()
  await page.route('http://localhost/**', async (route) => {
    const caminho = new URL(route.request().url()).pathname
    if (caminho === '/malha.js')
      return route.fulfill({ body: javascript, contentType: 'text/javascript' })
    const glb = binarios.get(caminho.slice(5, -4))
    if (glb) return route.fulfill({ body: Buffer.from(glb), contentType: 'model/gltf-binary' })
    return route.fulfill({
      body: '<!doctype html><script type="module" src="/malha.js"></script>',
      contentType: 'text/html',
    })
  })
  await page.goto('http://localhost/')
  type Conversor = { preparar(fonte: string, portaoAberto: boolean): Promise<unknown> }
  await page.waitForFunction(() => 'preparar' in window)
  for (const [id, { fonte }] of modelos) {
    const dados = await page.evaluate(
      ([fonte, recorte]) => (window as unknown as Conversor).preparar(fonte, recorte),
      [fonte, id === 'portaoAberto'] as const,
    )
    geometria['cenario_' + id] = gzipSync(JSON.stringify(dados)).toString('base64')
  }
} finally {
  await browser.close()
}
const destino = resolve(import.meta.dir, '../../src/aventura/cenarios')
await Bun.write(resolve(destino, 'arte.json'), JSON.stringify(geometria, null, 2) + '\n')
await Bun.write(
  resolve(destino, 'integridade.json'),
  JSON.stringify(
    Object.fromEntries(Object.entries(geometria).map(([id, dados]) => [id, hash(dados)])),
    null,
    2,
  ) + '\n',
)
console.log(`${modelos.length} modelos preparados`)
