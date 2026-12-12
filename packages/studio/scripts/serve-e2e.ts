import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build, preview } from 'vite'

const packageRoot = resolve(import.meta.dirname, '..')
const configFile = resolve(packageRoot, 'playground/vite.config.ts')
const port = Number(process.env.E2E_PORT ?? 5195)
const outDir = resolve(packageRoot, process.env.E2E_OUT_DIR ?? `.cache/e2e-dist-${port}`)
const mode = process.argv[2]
if (mode !== undefined && mode !== '--build-only' && mode !== '--preview-only')
  throw new Error('Use --build-only, --preview-only ou nenhum argumento.')

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error(`E2E_PORT inválida: ${process.env.E2E_PORT ?? ''}`)
}

// Explicit CI phases share only the build made by this commit in this workflow attempt.
const receiptPath = resolve(outDir, '.e2e-build.json')
const identity = mode
  ? {
      version: 1,
      source: execFileSync('git', ['rev-parse', 'HEAD'], {
        cwd: packageRoot,
        encoding: 'utf8',
      }).trim(),
      run: process.env.GITHUB_RUN_ID,
      attempt: process.env.GITHUB_RUN_ATTEMPT,
      port,
    }
  : null
if (
  identity &&
  (process.env.CI !== 'true' ||
    identity.source !== process.env.GITHUB_SHA ||
    !identity.run ||
    !identity.attempt)
)
  throw new Error('As fases separadas exigem o checkout e a execução atuais do GitHub Actions.')

if (mode === '--preview-only') {
  const receipt: unknown = JSON.parse(readFileSync(receiptPath, 'utf8'))
  if (
    JSON.stringify(receipt) !== JSON.stringify(identity) ||
    !existsSync(resolve(outDir, 'index.html'))
  )
    throw new Error('O build do playground não pertence a este commit e execução.')
} else {
  const inicio = performance.now()
  console.log(`[E2E] Iniciando build do playground em ${outDir}`)
  await build({ configFile, build: { outDir, emptyOutDir: true } })
  console.log(`[E2E] Build concluído em ${Math.round(performance.now() - inicio)} ms`)
  if (identity) writeFileSync(receiptPath, `${JSON.stringify(identity)}\n`)
}
if (mode !== '--build-only') {
  const server = await preview({
    configFile,
    build: { outDir },
    preview: { host: '127.0.0.1', port, strictPort: true },
  })
  server.printUrls()
}
