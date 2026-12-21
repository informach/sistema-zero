import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { classifyOperationalFailure } from './operational-failure.mjs'
import { uploadPythonPromotion } from './python-promotion-r2'

async function main() {
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  assert.equal(process.versions.bun, undefined, 'Run the qualified Node publisher bundle')
  const environment = process.env.RUNTIME_TARGET
  assert(environment === 'production' || environment === 'staging')
  const descriptor = JSON.parse(
    await readFile(`scripts/release/objectives-python-${environment}.json`, 'utf8'),
  )
  assert.equal(descriptor.environment, environment)
  assert.equal(descriptor.qualifiedSource, process.env.QUALIFICATION_SHA)
  assert.equal(String(descriptor.qualificationRun), process.env.QUALIFICATION_RUN)
  // Reassemble from fixed public baselines and the exact qualified SDK, before
  // importing any remote connector. Paths match the preparation workflow.
  await import('../../../scripts/release/prepare-objectives-python-runtime')
  const prepared = JSON.parse(
    await readFile(`output/python-runtime-promotion/${environment}-descriptor.json`, 'utf8'),
  )
  assert.deepEqual(prepared, descriptor)
  const policy = await readFile(
    `packages/members/src/infrastructure/config/studio-authoring-catalogs/${descriptor.afterPolicySha256}.json`,
  )
  assert.equal(createHash('sha256').update(policy).digest('hex'), descriptor.afterPolicySha256)
  const plan = JSON.parse(
    await readFile(`output/python-runtime-promotion/${environment}-plan.json`, 'utf8'),
  )
  const receipt = await uploadPythonPromotion(plan, descriptor.planSha256)
  await writeFile(
    `output/python-runtime-promotion/upload-${environment}.json`,
    JSON.stringify(receipt, null, 2),
  )
  console.log(JSON.stringify(receipt))
}

try {
  await main()
} catch (error) {
  // Provider errors can contain credentials; never persist or print their bodies.
  console.error(
    `Distribuição não publicada integralmente (${classifyOperationalFailure('', error)}); seletores não foram ativados. Confira o recibo e a origem antes de repetir.`,
  )
  process.exitCode = 1
}
