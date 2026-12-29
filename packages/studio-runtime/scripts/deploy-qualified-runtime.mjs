import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { waitForContainerImage } from './container-rollout.ts'
import { classifyOperationalFailure } from './operational-failure.mjs'
import { pythonReleaseConfigurationTransition } from './runtime-python-release-config.mjs'
import {
  assertQualificationLive,
  qualificationAccount,
  qualificationApplications,
  qualificationConfiguration,
  qualificationIdentity,
  verifyQualificationBindings,
  verifyQualificationReceipt,
  warmReleaseApplications,
} from './runtime-qualification.mjs'
import { runtimeBindingPlan, verifyRuntimeBindings } from './runtime-release-bindings.mjs'

// Operational entry point: only the main-only GitHub workflow supplies credentials.
const root = fileURLToPath(new URL('../', import.meta.url))
const cli = `${root}node_modules/wrangler/bin/wrangler.js`
const node = Bun.which('node')
assert(node)
const target = process.env.RUNTIME_TARGET
const sha = process.env.EXPECTED_SHA
const previous = process.env.EXPECTED_WORKER_VERSION
const previousStage = process.env.EXPECTED_STAGING_VERSION
const candidatePath = process.env.RUNTIME_QUALIFICATION_RECEIPT
const isolated = target === 'qualification'
assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Container operations run on GitHub only')
assert(['staging', 'qualification', 'production'].includes(target))
assert(/^[a-f0-9]{40}$/.test(sha))
if (!isolated) {
  assert(/^[a-f0-9-]{36}$/.test(previous))
  assert(
    process.env.SZ_OBJECTIVES_RUNTIME_TOKEN,
    'A warming credential is required before mutation',
  )
}
if (target === 'production') {
  assert(Boolean(candidatePath) !== Boolean(previousStage), 'Choose one qualification authority')
  if (!candidatePath) assert(/^[a-f0-9-]{36}$/.test(previousStage))
}
const imageDirectory = process.env.RUNTIME_IMAGE_DIRECTORY
assert(imageDirectory)
const receiptPath = `${imageDirectory}/release-${target}.json`
const receipt = { source: sha, target, stage: 'READ_ONLY', previousWorkerVersion: previous }
const save = () => writeFile(receiptPath, JSON.stringify(receipt, null, 2))
async function execute(command, json = false, timeout = 30000, options = {}) {
  const child = Bun.spawn(command, {
    cwd: options.cwd ?? root,
    env: { ...process.env, ...options.env },
    stdin: options.input === undefined ? 'ignore' : 'pipe',
    stdout: 'pipe',
    stderr: 'pipe',
  })
  if (options.input !== undefined) {
    child.stdin.write(options.input)
    child.stdin.end()
  }
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    child.kill()
  }, timeout)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    if (code !== 0)
      throw Error(
        `Operational command failed (${command.slice(0, 3).join(' ')}): ${classifyOperationalFailure(out, err, timedOut)}; no automatic retry`,
      )
    assert(out.length < 1000000)
    return json ? JSON.parse(out) : out
  } finally {
    clearTimeout(timer)
  }
}
const wrangler = (args, json = false, timeout = 30000) =>
  execute([node, cli, ...args], json, timeout)
const envArgs = (env) => (env === 'staging' ? ['--env', 'staging'] : [])
const canonical = (value) => JSON.stringify(value, Object.keys(value).sort())
async function latest(env, name) {
  const deployments = await wrangler(
    ['deployments', 'list', ...envArgs(env), ...(name ? ['--name', name] : []), '--json'],
    true,
  )
  const item = deployments.toSorted((a, b) => a.created_on.localeCompare(b.created_on)).at(-1)
  assert(
    item?.versions.length === 1 && item.versions[0].percentage === 100,
    'A single active Worker version is required',
  )
  return item.versions[0].version_id
}
async function version(env, id, name) {
  return wrangler(
    ['versions', 'view', id, ...envArgs(env), ...(name ? ['--name', name] : []), '--json'],
    true,
  )
}
const variables = (info) =>
  Object.fromEntries(
    info.resources.bindings.filter((x) => x.type === 'plain_text').map((x) => [x.name, x.text]),
  )
async function reviewedPythonTransition(before, desired, selected) {
  const current = variables(before)
  const selector = 'STUDIO_PYTHON_DISTRIBUTIONS_SHA256'
  if (current[selector] === desired[selector]) return {}
  // A changed selector requires pinned source metadata AND the remotely stored
  // complete marker. No configuration-only shortcut may expose missing SDK bytes.
  const descriptor = JSON.parse(
    await readFile(`${root}../../scripts/release/objectives-python-${target}.json`, 'utf8'),
  )
  const releases = JSON.parse(
    await readFile(`${root}../../scripts/release/objectives-python-releases.json`, 'utf8'),
  )
  const bucket = selected.r2_buckets.find((item) => item.binding === 'PYTHON_INPUTS')?.bucket_name
  assert.equal(
    bucket,
    target === 'staging' ? 'sistemazero-studio-artifacts-staging' : 'sistemazero-studio-artifacts',
  )
  async function object(key, filename) {
    const file = `${imageDirectory}/${filename}`
    await wrangler(['r2', 'object', 'get', `${bucket}/${key}`, '--file', file, '--remote'])
    const bytes = await readFile(file)
    assert(bytes.length <= 2_000_000)
    return bytes
  }
  const beforeBytes = await object(
    `runtime-configs/${descriptor.beforeSha256}.json`,
    'python-before.json',
  )
  const afterBytes = await object(
    `runtime-configs/${descriptor.afterSha256}.json`,
    'python-after.json',
  )
  const markerBytes = await object(
    `runtimes/${descriptor.runtimeManifestSha256}/complete.json`,
    'python-complete.json',
  )
  return pythonReleaseConfigurationTransition(
    before.resources.bindings,
    desired,
    descriptor,
    beforeBytes,
    afterBytes,
    markerBytes,
    target,
    releases[target],
  )
}
const applicationNames = (env, name) =>
  env === 'qualification'
    ? qualificationApplications(name)
    : env === 'staging'
      ? [
          'sistemazero-studio-runtime-staging-probuildsandbox-staging',
          'sistemazero-studio-runtime-staging-threedchecksandbox-staging',
        ]
      : [
          'sistemazero-studio-runtime-probuildsandbox',
          'sistemazero-studio-runtime-threedchecksandbox',
        ]
async function applications(env, image, wait, name) {
  const all = await wrangler(['containers', 'list', '--json'], true)
  const ids = applicationNames(env, name).map((name) => {
    const app = all.find((x) => x.name === name)
    assert(app?.id, `Missing ${name}`)
    return app.id
  })
  for (const id of ids) {
    const signal = AbortSignal.timeout(wait ? 480000 : 30000)
    await waitForContainerImage({
      expectedImage: image,
      signal,
      read: () => wrangler(['containers', 'info', id, '--json'], true),
      pause: () => new Promise((resolve) => setTimeout(resolve, wait ? 10000 : 1000)),
      onStatus: (state) => console.log(JSON.stringify({ target: env, application: id, ...state })),
    })
  }
}
try {
  await mkdir(imageDirectory, { recursive: true })
  const profile = JSON.parse(await readFile(`${root}runtime/validation-profile.json`, 'utf8'))
  assert.deepEqual(
    JSON.parse(await readFile(`${imageDirectory}/validation-profile.json`, 'utf8')),
    profile,
  )
  const image = (await readFile(`${imageDirectory}/image-id.txt`, 'utf8')).trim()
  assert(/^sha256:[a-f0-9]{64}$/.test(image))
  const embedded = await execute(
    [
      'docker',
      'run',
      '--rm',
      '--network',
      'none',
      '--entrypoint',
      'cat',
      image,
      '/opt/sz-runtime/validation-profile.json',
    ],
    true,
  )
  assert.deepEqual(embedded, profile)
  const sourceConfig = JSON.parse(await readFile(`${root}wrangler.jsonc`, 'utf8'))
  const identity = isolated
    ? qualificationIdentity(process.env.GITHUB_RUN_ID, process.env.GITHUB_RUN_ATTEMPT, sha)
    : undefined
  const config = isolated
    ? qualificationConfiguration(
        sourceConfig,
        process.env.GITHUB_RUN_ID,
        process.env.GITHUB_RUN_ATTEMPT,
        sha,
      )
    : sourceConfig
  const selected = target === 'staging' ? config.env.staging : config
  const expectedVars = selected.vars
  let bindingPlan
  if (!isolated) {
    assert.equal(await latest(target), previous, 'Worker changed before deployment')
    const before = await version(target, previous)
    const plainTextChanges = await reviewedPythonTransition(before, expectedVars, selected)
    bindingPlan = runtimeBindingPlan(
      before.resources.bindings,
      selected,
      config.migrations,
      plainTextChanges,
    )
    receipt.plannedBindingAdditions = bindingPlan.additions
    receipt.reviewedSettingChanges = plainTextChanges
    assert(
      canonical({
        ...variables(before),
        ...Object.fromEntries(
          Object.entries(plainTextChanges).map(([name, value]) => [name, value.after]),
        ),
      }) === canonical(expectedVars),
      'Active runtime configuration differs from reviewed source',
    )
  } else {
    Object.assign(receipt, {
      workerName: identity.name,
      workerURL: identity.url,
      owner: identity.owner,
      githubRun: process.env.GITHUB_RUN_ID,
      githubAttempt: process.env.GITHUB_RUN_ATTEMPT,
    })
  }
  async function assertFreshWorker() {
    assert(identity)
    assert(process.env.CLOUDFLARE_API_TOKEN)
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${qualificationAccount}/workers/scripts/${identity.name}/settings`,
      {
        headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
        signal: AbortSignal.timeout(15000),
      },
    )
    await response.body?.cancel()
    assert.equal(response.status, 404, 'Never overwrite an existing qualification Worker')
  }
  let candidate
  if (candidatePath) {
    const bytes = await readFile(candidatePath)
    assert(bytes.length < 64000)
    candidate = JSON.parse(bytes.toString('utf8'))
    assert.equal(candidate.githubRun, process.env.RUNTIME_QUALIFICATION_RUN)
    verifyQualificationReceipt(candidate, { source: sha, imageId: image, profile })
    receipt.qualification = {
      run: candidate.githubRun,
      workerName: candidate.workerName,
      workerVersion: candidate.workerVersion,
      imageRef: candidate.imageRef,
      verifiedAt: candidate.verifiedAt,
    }
  }
  async function assertQualification(imageRef) {
    if (target !== 'production') return
    if (candidate) {
      await assertQualificationLive(
        candidate,
        { source: sha, imageId: image, profile },
        {
          imageRef,
          version: (name) => latest('qualification', name),
          applications: (name, ref) => applications('qualification', ref, false, name),
        },
      )
    } else {
      assert.equal(await latest('staging'), previousStage, 'Staging changed after qualification')
      if (imageRef) await applications('staging', imageRef, false)
    }
  }
  if (isolated) await assertFreshWorker()
  await assertQualification()
  receipt.profile = profile
  receipt.imageId = image
  receipt.stage = 'BEFORE_IMAGE_PUSH'
  await save()
  const tag = `sistemazero-runtime-qualified:${sha}`
  await execute(['docker', 'image', 'tag', image, tag])
  await wrangler(['containers', 'push', tag], false, 600000)
  const registryTag = `registry.cloudflare.com/bcc0f2d44140e05b69152cba326132f8/${tag}`
  const inspection = await execute(['docker', 'image', 'inspect', registryTag], true)
  assert.equal(inspection[0].Id, image)
  const prefix =
    'registry.cloudflare.com/bcc0f2d44140e05b69152cba326132f8/sistemazero-runtime-qualified@sha256:'
  const imageRef = inspection[0].RepoDigests.find(
    (x) => x.startsWith(prefix) && /^[a-f0-9]{64}$/.test(x.slice(prefix.length)),
  )
  assert(imageRef, 'Immutable pushed digest missing')
  receipt.imageRef = imageRef
  receipt.stage = 'IMAGE_PUSHED'
  await save()
  await assertQualification(imageRef)
  if (isolated) await assertFreshWorker()
  else assert.equal(await latest(target), previous, 'Worker changed during the image push')
  for (const container of selected.containers) container.image = imageRef
  config.keep_vars = true
  const temporary = `${root}.runtime-release.wrangler.jsonc`
  await writeFile(temporary, JSON.stringify(config, null, 2))
  receipt.stage = 'WORKER_DEPLOY_STARTED'
  await save()
  await wrangler(
    ['deploy', '--config', temporary, ...envArgs(target), '--keep-vars'],
    false,
    600000,
  )
  receipt.workerVersion = await latest(target, identity?.name)
  receipt.stage = 'WORKER_PUBLISHED'
  await save()
  let qualificationToken
  if (isolated) {
    qualificationToken = randomBytes(32).toString('hex')
    await execute(
      [
        node,
        cli,
        'secret',
        'put',
        'INTERNAL_TOKEN',
        '--config',
        temporary,
        '--name',
        identity.name,
      ],
      false,
      60000,
      { input: qualificationToken },
    )
    receipt.workerVersion = await latest(target, identity.name)
    await save()
  }
  // The control plane may report the new version while edge requests still reach
  // the deployment without INTERNAL_TOKEN. Do not warm a sandbox or replay a POST.
  if (isolated) {
    await new Promise((resolve) => setTimeout(resolve, 95_000))
    assert.equal(
      await latest(target, identity.name),
      receipt.workerVersion,
      'Qualification changed',
    )
  }
  const after = await version(target, receipt.workerVersion, identity?.name)
  assert(canonical(variables(after)) === canonical(expectedVars), 'Runtime variables changed')
  if (isolated) receipt.namespaces = verifyQualificationBindings(after.resources.bindings, config)
  else receipt.bindingAdditions = verifyRuntimeBindings(bindingPlan, after.resources.bindings)
  const url = isolated
    ? identity.url
    : target === 'staging'
      ? 'https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev'
      : 'https://sistemazero-studio-runtime.helena-bcc.workers.dev'
  assert((await fetch(`${url}/healthz`, { signal: AbortSignal.timeout(15000) })).ok)
  receipt.stage = 'WORKER_BINDINGS_VERIFIED'
  await save()
  if (isolated) {
    await execute(
      [process.execPath, '--no-env-file', `${root}scripts/qualify-objectives-hosted.ts`],
      false,
      600000,
      {
        cwd: `${root}../../`,
        env: {
          RUNTIME_TARGET: 'staging',
          RUNTIME_QUALIFICATION_ORIGIN: identity.url,
          SZ_OBJECTIVES_RUNTIME_TOKEN: qualificationToken,
        },
      },
    )
    receipt.hosted = JSON.parse(
      await readFile(`${root}../../output/hosted-objectives/staging.json`, 'utf8'),
    )
  }
  receipt.warming = await warmReleaseApplications(
    url,
    isolated ? qualificationToken : process.env.SZ_OBJECTIVES_RUNTIME_TOKEN,
    `qa-release-${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT}-${sha.slice(0, 12)}`,
  )
  await applications(target, imageRef, true, identity?.name)
  assert.equal(
    await latest(target, identity?.name),
    receipt.workerVersion,
    'Worker changed during rollout',
  )
  receipt.stage = 'ROLLOUT_VERIFIED'
  await save()
  if (isolated) {
    receipt.verifiedAt = new Date().toISOString()
    receipt.stage = 'HOSTED_VERIFIED'
    verifyQualificationReceipt(receipt, { source: sha, imageId: image, profile })
    await save()
  }
  console.log(JSON.stringify(receipt))
} catch (error) {
  receipt.failed = true
  receipt.error = error instanceof Error ? error.message : 'Release failed'
  await save()
  throw error
}
