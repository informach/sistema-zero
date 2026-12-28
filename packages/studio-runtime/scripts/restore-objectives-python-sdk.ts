import assert from 'node:assert/strict'
import { lstat, readFile, writeFile } from 'node:fs/promises'
import { classifyOperationalFailure } from './operational-failure.mjs'
import { restorePublishedPythonDistribution } from './python-promotion-r2'

// O artefato da imagem qualificada vence em três dias. Quando ele não existe mais, os bytes do
// SDK fixado para staging são lidos de onde a primeira publicação os deixou imutáveis, no bucket
// de staging, e conferidos contra o descritor revisado. A saída tem o mesmo formato do artefato:
// o publicador ainda remonta o plano inteiro desses bytes e para se qualquer hash divergir.
async function main() {
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  assert.equal(process.versions.bun, undefined, 'Run the qualified Node restore bundle')
  const descriptor = JSON.parse(
    await readFile('scripts/release/objectives-python-staging.json', 'utf8'),
  )
  assert.equal(descriptor.version, 1)
  assert.equal(descriptor.environment, 'staging')
  assert.equal(descriptor.qualifiedSource, process.env.QUALIFICATION_SHA)
  assert.equal(String(descriptor.qualificationRun), process.env.QUALIFICATION_RUN)
  const root = process.env.PINNED_SDK_DIRECTORY
  assert(
    root === 'qualified/public' || root === '.cache/qualified-public-sdk',
    'Destino da restauração fora dos dois caminhos do workflow',
  )
  const absent = await lstat(root).then(
    () => false,
    (error: NodeJS.ErrnoException) => error.code === 'ENOENT',
  )
  assert(absent, 'O destino da restauração já existe')
  const receipt = await restorePublishedPythonDistribution({
    environment: 'staging',
    target: {
      accountId: 'bcc0f2d44140e05b69152cba326132f8',
      bucketName: 'sistemazero-studio-artifacts-staging',
    },
    workerCatalogSha256: descriptor.afterSha256,
    runtimeManifestSha256: descriptor.runtimeManifestSha256,
    distributionSha256: descriptor.distributionSha256,
    markerSha256: descriptor.markerSha256,
    directory: `${root}/python/${descriptor.distributionSha256}`,
  })
  await writeFile(`${root}/source-sha.txt`, `${descriptor.qualifiedSource}\n`, { flag: 'wx' })
  await writeFile(`${root}/python-distribution-sha.txt`, `${receipt.distributionSha256}\n`, {
    flag: 'wx',
  })
  console.log(JSON.stringify({ origin: 'bucket', ...receipt }))
}

try {
  await main()
} catch (error) {
  // Provider errors can contain credentials; never persist or print their bodies.
  console.error(
    `SDK fixado não restaurado do bucket de staging (${classifyOperationalFailure('', error)}); nada foi publicado nem selecionado. Confira o descritor e a publicação anterior antes de repetir.`,
  )
  process.exitCode = 1
}
