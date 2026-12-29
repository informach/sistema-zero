import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

/** A Python catalog pins its own SDK qualification, independently of a later 3D image. */
export async function resolvePythonReleaseSource(descriptor, target, get, included) {
  assert(['staging', 'production'].includes(target))
  assert.equal(descriptor.version, 1)
  assert.equal(descriptor.environment, target)
  const run = String(descriptor.qualificationRun),
    sha = descriptor.qualifiedSource
  assert(/^[0-9]+$/.test(run) && /^[a-f0-9]{40}$/.test(sha))
  const proof = await get(`/actions/runs/${run}`)
  assert(proof.status === 'completed' && proof.conclusion === 'success')
  assert.equal(proof.head_sha, sha)
  assert.equal(proof.path, '.github/workflows/studio-runtime-image.yml')
  assert(Number.isSafeInteger(proof.run_attempt) && proof.run_attempt > 0)
  const jobs = await get(`/actions/runs/${run}/attempts/${proof.run_attempt}/jobs?per_page=100`)
  assert.equal(jobs.jobs.length, jobs.total_count)
  const image = jobs.jobs.filter((job) => job.name === 'image')
  assert.equal(image.length, 1)
  assert(
    image[0].status === 'completed' && image[0].conclusion === 'success',
    'Native image qualification is required, not SDK-only curation',
  )
  assert(await included(sha), 'Pinned SDK source is not included in this candidate')
  return { run, sha }
}

/**
 * Onde ler hoje os bytes do SDK fixado. O artefato da imagem qualificada vence em três dias; a
 * primeira publicação de staging deixa os mesmos bytes imutáveis no bucket, sob o manifesto da
 * release. Só o artefato com o nome exato, ainda não vencido, no próprio run qualificado conta;
 * sem ele, o deploy restaura do bucket e confere cada byte contra o descritor revisado.
 */
export async function locatePinnedSdkBytes(source, get) {
  assert(/^[0-9]+$/.test(source.run) && /^[a-f0-9]{40}$/.test(source.sha))
  const name = `studio-runtime-image-${source.sha}`
  const listing = await get(`/actions/runs/${source.run}/artifacts?name=${name}&per_page=100`)
  assert(Array.isArray(listing.artifacts) && listing.artifacts.length === listing.total_count)
  const matches = listing.artifacts.filter((artifact) => artifact.name === name)
  assert(matches.length <= 1, 'Ambiguous pinned SDK artifact')
  return matches.length === 1 && matches[0].expired === false ? 'artifact' : 'bucket'
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  assert.equal(process.env.GITHUB_REPOSITORY, 'informach/sistema-zero')
  const target = process.env.RUNTIME_TARGET
  assert(['staging', 'production'].includes(target))
  const descriptor = JSON.parse(
    readFileSync(`scripts/release/objectives-python-${target}.json`, 'utf8'),
  )
  const get = async (path) => {
    const response = await fetch(`https://api.github.com/repos/informach/sistema-zero${path}`, {
      headers: { Authorization: `Bearer ${process.env.GH_TOKEN}` },
      signal: AbortSignal.timeout(30000),
    })
    assert(response.ok, 'SDK qualification metadata unavailable')
    return response.json()
  }
  const included = (sha) => {
    try {
      execFileSync('git', ['merge-base', '--is-ancestor', sha, 'HEAD'])
      return true
    } catch {
      return false
    }
  }
  const result = await resolvePythonReleaseSource(descriptor, target, get, included)
  const origin = await locatePinnedSdkBytes(result, get)
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `run=${result.run}\nsha=${result.sha}\norigin=${origin}\n`,
  )
}
