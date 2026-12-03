// Read-only artifact migration and browser proof. No provider mutation or local heavy execution.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { servirPasta } from '../../packages/studio/e2e/helpers/servirPasta'
import { gravarDocumentosDoMotor } from '../../packages/studio/playground/cenarios-integration/documentos-do-motor'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Run browser qualification in GitHub Actions')
const require = createRequire(new URL('../../packages/studio/package.json', import.meta.url))
const { GlobalRegistrator } = require('@happy-dom/global-registrator')
const root = resolve('.cache/ct05-world')
await fs.mkdir(root + '/input', { recursive: true })
const sha = (value) => createHash('sha256').update(value).digest('hex')
const metadata = 'packages/member-shell/src/components/creator/world-measurement-file.generated.ts'
const expectedMetadata = await fs.readFile(metadata, 'utf8')
const oldSource = execFileSync(
  'git',
  ['show', 'f45209fca800525e6e819ce1102ead68dc14278d:' + metadata],
  { encoding: 'utf8' },
)
const oldHash = oldSource.match(/sha256: '([a-f0-9]{64})'/)?.[1]
const oldPath = oldSource.match(/caminho: '([^']+)'/)?.[1]
const oldBytes = Number(oldSource.match(/bytes: (\d+)/)?.[1])
assert.equal(oldHash, '8049fdcf02cf78278f664088292ce76dea409e59f5e8a747cc54e47972fab0dc')
assert.equal(oldBytes, 13741319)
const origin = 'https://pub-02366636d03f4612aae5881ac9c585d8.r2.dev'
const response = await fetch(origin + '/estudio-exemplos/' + oldPath, {
  signal: AbortSignal.timeout(60000),
})
assert.equal(response.status, 200)
const oldContent = Buffer.from(await response.arrayBuffer())
assert.equal(oldContent.length, oldBytes)
assert.equal(sha(oldContent), oldHash)
const project = JSON.parse(oldContent.toString('utf8'))
const program = project.files?.['script.js']
assert.equal(typeof program, 'string')
// Only the immutable, hash-qualified legacy derived artifact is admitted here.
// Remove its one old measurement suffix before using the existing canonical generator.
const marker = '\n;(function () {\n  function pronto() {'
const at = program.lastIndexOf(marker)
assert.ok(at > 0)
assert.equal(program.indexOf(marker), at)
const suffix = program.slice(at)
assert.ok(suffix.includes("window.parent.postMessage({ type: 'sz-medida-mundo'"))
assert.ok(suffix.trimEnd().endsWith('})()'))
const assetsHash = sha(JSON.stringify(project.assets))
const baseProgram = program.slice(0, at).trimEnd()
project.files['script.js'] = baseProgram
await fs.writeFile(root + '/input/regioes.project.json', JSON.stringify(project))
execFileSync(process.execPath, ['packages/studio/scripts/gen-medida-mundos.ts', root + '/input'], {
  stdio: 'inherit',
})
const generated = await fs.readFile(metadata, 'utf8')
if (expectedMetadata !== oldSource)
  assert.equal(generated, expectedMetadata, 'Candidate manifest differs from canonical generation')
const newHash = generated.match(/sha256: '([a-f0-9]{64})'/)?.[1]
const newPath = generated.match(/caminho: '([^']+)'/)?.[1]
assert.match(newHash ?? '', /^[a-f0-9]{64}$/)
assert.ok(newPath?.endsWith('/' + newHash + '.json'))
assert.notEqual(newHash, oldHash)
const newContent = await fs.readFile('packages/studio/.cache/galeria/estudio-exemplos/' + newPath)
assert.equal(sha(newContent), newHash)
const candidate = JSON.parse(newContent.toString('utf8'))
assert.equal(
  sha(JSON.stringify(candidate.assets)),
  assetsHash,
  'Authorial assets must remain byte-equivalent',
)
assert.ok(candidate.files['script.js'].startsWith(baseProgram))
assert.equal(candidate.files['script.js'].split(marker).length, 2, 'Exactly one measurement suffix')
assert.ok(candidate.files['script.js'].includes('coberturaDeTexturas'))
await fs.mkdir(root + '/estudio-exemplos/medida-mundos', { recursive: true })
await fs.writeFile(root + '/estudio-exemplos/' + newPath, newContent)
await fs.writeFile(
  root + '/generated.patch',
  execFileSync('git', ['diff', '--binary', '--', metadata]),
)
GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })
await gravarDocumentosDoMotor(root + '/page', 'medida', candidate)
const { chromium } = require('playwright-core')
const browser = await chromium.launch({ headless: true })
const server = await servirPasta(root + '/page')
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
await page.addInitScript(() => {
  window.addEventListener('message', (event) => {
    if (event.source === window && event.data?.type === 'sz-medida-mundo')
      window.__ct05Result = event.data
  })
})
try {
  await page.goto(server.base + '/medida.html')
  await page.waitForFunction(() => !!window.__ct05Result, undefined, { timeout: 360000 })
  const result = await page.evaluate(() => window.__ct05Result)
  assert.equal(result.erro, undefined)
  assert.ok(result.medida?.quadros > 0)
  const memory = result.medida.memoria
  assert.equal(memory.coberturaDeTexturas.completa, true, JSON.stringify(memory))
  assert.equal(memory.coberturaDeTexturas.contadas, memory.texturas)
  assert.ok(memory.bytesDeTexturas > 0)
  assert.ok(memory.bytesDeTexturas <= 96 * 1024 * 1024)
  assert.deepEqual(errors, [])
  const receipt = {
    at: new Date().toISOString(),
    status: 'CANONICAL_TEXTURE_METER_ARTIFACT_QUALIFIED',
    source: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    oldHash,
    newHash,
    newPath,
    bytes: newContent.length,
    assetsHash,
    baseProgramHash: sha(baseProgram),
    browser: browser.version(),
    result,
    errors,
    physicalVramQualified: false,
    physicalDeviceQualified: false,
    peakMeasured: false,
    localHeavyExecution: false,
    published: false,
  }
  await fs.writeFile(root + '/receipt.json', JSON.stringify(receipt, null, 2) + '\n')
  console.log(JSON.stringify({ status: receipt.status, newHash, bytes: newContent.length, memory }))
} catch (error) {
  await fs.writeFile(
    root + '/error.json',
    JSON.stringify({ at: new Date().toISOString(), message: String(error), errors }, null, 2) +
      '\n',
  )
  throw error
} finally {
  await browser.close()
  await server.fechar()
}
