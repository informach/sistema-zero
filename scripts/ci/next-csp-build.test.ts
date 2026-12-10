import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

const NEXT_APPS = ['admin', 'familia', 'community-kids', 'escola']

/** The build stage of the app's Dockerfile, up to the `npm run build` step. */
function beforeNextBuild(app: string): string {
  const dockerfile = readFileSync(
    new URL(`../../packages/${app}/Dockerfile`, import.meta.url),
    'utf8',
  )
  const buildStage = dockerfile.split(/^FROM .+ AS build\s*$/im)[1]?.split(/^FROM /m)[0]
  expect(buildStage).toBeDefined()
  const head = buildStage?.split(/^RUN .*npm run build\s*$/m)[0]
  expect(head?.length).toBeLessThan(buildStage?.length ?? 0)
  return head ?? ''
}

test.each(
  NEXT_APPS,
)('Docker %s forwards the public runtime origins before Next generates its headers', (app) => {
  const head = beforeNextBuild(app)
  // Railway forwards service variables to Docker only when the build stage declares ARG.
  // Runtime env alone cannot change the CSP already serialized in routes-manifest.json.
  for (const name of ['STUDIO_PYTHON_FRAME_ORIGINS', 'STUDIO_PRO_RUNTIME_URL']) {
    expect(head).toMatch(new RegExp(`^ARG ${name}\\s*$`, 'm'))
  }
})

test.each(
  NEXT_APPS,
)('Docker %s declares every variable next.config.ts reads at build time', (app) => {
  const head = beforeNextBuild(app)
  const config = readFileSync(
    new URL(`../../packages/${app}/next.config.ts`, import.meta.url),
    'utf8',
  )
  const reads = [...new Set([...config.matchAll(/process\.env\.([A-Z0-9_]+)/g)].map((m) => m[1]))]
  expect(reads.length).toBeGreaterThan(0)
  // `next build` serializes headers and the deployment id; a name the build stage does not declare
  // (ARG, or ENV for fixed values such as NODE_ENV) reaches the config as undefined.
  const missing = reads.filter(
    (name) => !new RegExp(`^(?:ARG|ENV) ${name}(?:[=\\s]|$)`, 'm').test(head),
  )
  expect(missing).toEqual([])
})
