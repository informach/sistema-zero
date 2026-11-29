// Closed static-file operation. Never changes Railway variables, deployments, source or catalog.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { proveExamples } from './ct04-example-proof.mjs'

// Keep real HTTP at provider boundaries after the gallery proof installs a DOM.
const nativeFetch = globalThis.fetch
const root = resolve('.cache/ct04')
const requestFile = 'docs/operations/ct04-example-files-request.json'
const allowed = {
  version: 1, project: '415d5a1c-5f75-432c-8445-b395d0977ce3',
  environment: '19c212a5-85c0-493c-9630-a7a0569e8412',
  service: '9df1b493-4cea-4b36-bec8-7299f054c17d', bucket: 'comunidade-sistema-zero',
  publicOrigin: 'https://cdn.sistemazero.com.br',
  sourceOrigin: 'https://pub-02366636d03f4612aae5881ac9c585d8.r2.dev',
  artifactRun: 46320666839, artifactId: 15334062721,
  artifactSource: 'c8b46c39bd8ccd644a499f3219acabd7f382d4d7',
}
const files = [
  { id: 'jogo-e', name: 'Terra das Seis Regiões', sha256: 'df3a787f52860819effaa88ae8ee7998d4142a88c0cdbe4884981ded3a323af6', bytes: 20020616 },
  { id: 'mundo-2km', name: 'Mundo das Dezesseis Regiões', sha256: '61718a3ffdfbf35cf508cf1521e849b1abbbb618f743a964b982a901108edc9c', bytes: 13743099 },
  { id: 'medida-mundos', name: 'Medida do mundo', sha256: 'fe7d6802324ebf0ce6e929951434d0df1664f8d9cc924e1cb2cc4b18bb409a88', bytes: 13745468 },
].map(item => ({ ...item, path: item.id + '/' + item.sha256 + '.json' }))
const sha = value => createHash('sha256').update(value).digest('hex')
const git = args => execFileSync('git', args, { encoding: 'utf8', timeout: 5000 }).trim()
let activeClient
let record = { at: new Date().toISOString(), state: 'PREPARING', files: [], deploymentsChanged: false, variablesChanged: false }
async function save() { await fs.writeFile(root + '/receipt.json', JSON.stringify(record, null, 2) + '\n') }
function checkBytes(bytes, item) {
  assert.equal(bytes.length, item.bytes, 'Artifact size differs')
  assert.equal(sha(bytes), item.sha256, 'Artifact digest differs')
}
async function boundedBody(body, limit) {
  let size = 0
  const parts = []
  for await (const part of body) {
    size += part.length
    if (size > limit) { body.destroy?.(); throw Error('BODY_EXCEEDS_FIXED_SIZE') }
    parts.push(Buffer.from(part))
  }
  return Buffer.concat(parts)
}
async function publicRead(origin, item, allowMissing = false) {
  const response = await nativeFetch(origin + '/estudio-exemplos/' + item.path, { signal: AbortSignal.timeout(30000) })
  if (allowMissing && response.status === 404) { await response.body?.cancel(); return null }
  assert.equal(response.status, 200, 'Public artifact unavailable')
  const bytes = await boundedBody(response.body, item.bytes)
  checkBytes(bytes, item)
  return bytes
}
async function github(path) {
  const response = await nativeFetch('https://api.github.com/repos/informach/sistema-zero' + path, {
    headers: { authorization: 'Bearer ' + process.env.GH_TOKEN, accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(15000),
  })
  assert.equal(response.status, 200, 'GitHub evidence unavailable')
  return response.json()
}
async function main() {
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  assert.equal(process.env.GITHUB_REPOSITORY, 'informach/sistema-zero')
  assert.equal(process.env.GITHUB_REF, 'refs/heads/ops/ct04-example-files-20261129')
  await fs.mkdir(root + '/files', { recursive: true })
  const request = JSON.parse(await fs.readFile(requestFile, 'utf8'))
  assert.ok(['prepare', 'publish'].includes(request.mode))
  for (const [key, value] of Object.entries(allowed)) assert.equal(request[key], value, 'Unreviewed operation target')
  assert.deepEqual(Object.keys(request).sort(), [...Object.keys(allowed), 'mode', 'preparedRun', 'preparedSource'].sort())
  record = { ...record, source: git(['rev-parse', 'HEAD']), mode: request.mode, target: allowed, preparedRun: request.preparedRun }
  await save()
  record.phase = 'ARTIFACT_PROVENANCE'; await save()
  const qualification = await github('/actions/runs/' + allowed.artifactRun)
  assert.equal(qualification.head_sha, allowed.artifactSource)
  assert.equal(qualification.conclusion, 'success')
  assert.equal(qualification.status, 'completed')
  assert.equal(qualification.path, '.github/workflows/ct05-qualification.yml')
  const receiptPaths = (await fs.readdir('extracted', { recursive: true })).filter(path => path.endsWith('receipt.json'))
  assert.equal(receiptPaths.length, 1)
  const meter = JSON.parse(await fs.readFile(resolve('extracted', receiptPaths[0]), 'utf8'))
  assert.equal(meter.source, allowed.artifactSource)
  assert.equal(meter.status, 'CANONICAL_TEXTURE_METER_ARTIFACT_QUALIFIED')
  assert.equal(meter.newHash, files[2].sha256)
  assert.equal(meter.bytes, files[2].bytes)
  if (request.mode === 'publish') {
    assert.ok(Number.isSafeInteger(request.preparedRun))
    assert.match(request.preparedSource ?? '', /^[a-f0-9]{40}$/)
    const preparation = await github('/actions/runs/' + request.preparedRun)
    assert.equal(preparation.head_sha, request.preparedSource)
    assert.equal(preparation.conclusion, 'success')
    assert.equal(preparation.path, '.github/workflows/ct04-example-files.yml')
    const previous = JSON.parse(git(['show', request.preparedSource + ':' + requestFile]))
    assert.equal(previous.mode, 'prepare')
    assert.deepEqual({ ...request, mode: 'prepare', preparedRun: null, preparedSource: null }, previous)
    assert.equal(git(['diff', '--name-only', request.preparedSource, 'HEAD', '--', 'packages', '.railway', 'bun.lock', 'package.json', 'scripts', '.github']), '', 'Publisher changed after preparation')
  }
  record.phase = 'STORAGE_CONFIGURATION'; await save()
  const require = createRequire(new URL('../../packages/member-shell/package.json', import.meta.url))
  const { S3Client, GetObjectCommand, PutObjectCommand } = require('@aws-sdk/client-s3')
  // CLI output stays in memory; no environment values or credentials are logged/retained.
  let raw
  const cliEnv = { ...process.env, RAILWAY_API_TOKEN: process.env.RAILWAY_API_TOKEN ?? process.env.RAILWAY_TOKEN }
  delete cliEnv.RAILWAY_TOKEN
  try {
    raw = JSON.parse(execFileSync('railway', ['variable', 'list', '--project', allowed.project,
      '--environment', allowed.environment, '--service', allowed.service, '--json'], {
      encoding: 'utf8', timeout: 30000, maxBuffer: 1024 * 1024, env: cliEnv, stdio: ['ignore', 'pipe', 'pipe'],
    }))
  } catch (error) {
    const stderr = String(error?.stderr ?? '')
    record.cliFailure = { status: error?.status ?? null, kind: /unauthorized|invalid.*token/i.test(stderr) ? 'AUTHENTICATION' : /unexpected argument|unrecognized/i.test(stderr) ? 'ARGUMENTS' : 'OTHER' }
    throw Error('PUBLIC_STORAGE_CONFIGURATION_UNAVAILABLE')
  }
  if (raw.R2_BUCKET !== allowed.bucket || raw.R2_PUBLIC_URL?.replace(/\/+$/, '') !== allowed.publicOrigin ||
      !/^[a-f0-9]{32}$/.test(raw.R2_ACCOUNT_ID ?? '') || !raw.R2_ACCESS_KEY_ID || !raw.R2_SECRET_ACCESS_KEY || raw.R2_S3_ENDPOINT)
    throw Error('PUBLIC_STORAGE_TARGET_DIFFERS')
  const client = new S3Client({ region: 'auto', endpoint: 'https://' + raw.R2_ACCOUNT_ID + '.r2.cloudflarestorage.com',
    credentials: { accessKeyId: raw.R2_ACCESS_KEY_ID, secretAccessKey: raw.R2_SECRET_ACCESS_KEY }, maxAttempts: 1, requestHandler: { connectionTimeout: 5000, requestTimeout: 60000 } })
  activeClient = client
  async function stored(item) {
    try {
      const result = await client.send(new GetObjectCommand({ Bucket: allowed.bucket, Key: 'estudio-exemplos/' + item.path }))
      assert.ok(result.Body)
      const bytes = await boundedBody(result.Body, item.bytes)
      checkBytes(bytes, item)
      return true
    } catch (error) {
      if (error?.$metadata?.httpStatusCode === 404) return false
      throw error
    }
  }
  record.phase = 'SOURCE_BYTES_AND_DESTINATION'; await save()
  const prepared = []
  // Validate every input before the first possible write.
  for (const item of files) {
    const bytes = item.id === 'medida-mundos'
      ? await fs.readFile(resolve('extracted/estudio-exemplos', item.path))
      : await publicRead(allowed.sourceOrigin, item)
    checkBytes(bytes, item)
    await fs.mkdir(resolve(root, 'files', item.id), { recursive: true })
    await fs.writeFile(resolve(root, 'files', item.path), bytes)
    const exists = await stored(item)
    const publicExists = !!(await publicRead(allowed.publicOrigin, item, true))
    record.files.push({ ...item, exists, publicExists, state: exists ? 'EXISTING_VERIFIED' : 'ABSENT' })
    prepared.push({ item, bytes })
    await save()
  }
  record.phase = 'GALLERY_REOPENING_AND_RENDER'; await save()
  record.galleryProofs = await proveExamples(files.slice(0, 2), root)
  // Regression: prove CDN HTTP still works after the DOM installed for the gallery.
  for (const row of record.files.filter(row => row.publicExists)) {
    await publicRead(allowed.publicOrigin, row)
    row.publicVerifiedAfterGallery = true
  }
  await save()
  record.phase = 'PUBLICATION_OR_READINESS'; await save()
  if (request.mode === 'publish') for (const { item, bytes } of prepared) {
    const row = record.files.find(row => row.id === item.id)
    if (!row.exists) {
      row.state = 'PUT_IN_FLIGHT'
      await save()
      // Create-only; never overwrite another object. Unknown results are reconciled by reads only.
      try {
        await client.send(new PutObjectCommand({ Bucket: allowed.bucket, Key: 'estudio-exemplos/' + item.path,
          Body: bytes, ContentType: 'application/json', CacheControl: 'public, max-age=31536000, immutable',
          IfNoneMatch: '*', Metadata: { sha256: item.sha256, 'write-id': sha(request.preparedSource + item.sha256) } }))
      } catch (error) {
        row.state = 'PUT_RESULT_UNKNOWN'
        await save()
        if (!(await stored(item))) throw Error('PUT_UNCONFIRMED_NO_AUTOMATIC_RETRY')
      }
    }
    assert.equal(await stored(item), true)
    row.state = 'STORAGE_VERIFIED'
    await save()
    await publicRead(allowed.publicOrigin, item)
    row.state = 'PUBLIC_BYTES_VERIFIED'
    await save()
  }
  record.state = request.mode === 'publish' ? 'STATIC_FILES_PUBLISHED_NOT_ACTIVATED' : 'READY_FOR_PUBLICATION'
  await save()
  console.log(JSON.stringify({ state: record.state, files: record.files.map(({ id, sha256, bytes, state }) => ({ id, sha256, bytes, state })) }))
}
main().catch(async error => {
  record.state = 'FAILED'
  if (/^[A-Z0-9_]{1,100}$/.test(error?.message ?? '')) record.safeCode = error.message
  record.errorName = /^[A-Za-z0-9_]+$/.test(error?.name ?? '') ? error.name : 'OperationError'
  await fs.mkdir(root, { recursive: true })
  await save()
  console.error(JSON.stringify({ state: 'CT04_REFUSED', errorName: record.errorName, phase: record.phase, safeCode: record.safeCode, files: record.files.map(({ id, state }) => ({ id, state })) }))
  process.exitCode = 1
}).finally(() => { activeClient?.destroy() })
