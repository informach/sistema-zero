import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { AGE_BANDS } from '../../packages/core/src/age-bands/vocabulary'
import {
  STAGING_DEPLOYMENT_TIMEOUT_MS,
  STAGING_ROLLOUT_TIMEOUT_MS,
} from './kids-journey-rollout.mjs'
import { productionCiJobs, productionMultiplayerProofs } from './production-release.mjs'

const workflow = readFileSync('.github/workflows/ci.yml', 'utf8')
const { jobs } = Bun.YAML.parse(workflow) as {
  jobs: Record<
    string,
    {
      'timeout-minutes': number
      name?: string
      needs?: string[]
      if?: string
      strategy?: { 'fail-fast'?: boolean; matrix?: { shard?: number[]; parte?: number[] } }
      steps: Array<{
        name: string
        run?: string
        'timeout-minutes'?: number
        env?: Record<string, string>
      }>
    }
  >
}
const deploy = workflow.slice(workflow.indexOf('\n  deploy-staging:'))
const resolver = resolve('scripts/ci/staging-deploy-baseline.mjs')

test('cenas completas rodam em paralelo e continuam obrigatórias nas duas promoções', () => {
  const scenes = jobs['community-kids-scenes']
  const screens = jobs['community-kids-e2e']
  if (!scenes || !screens) throw new Error('As duas baterias precisam existir.')
  expect(scenes.steps.filter((step) => step.run === 'bun run e2e:scenes')).toHaveLength(1)
  expect(screens.steps.some((step) => step.run === 'bun run e2e:scenes')).toBe(false)
  expect(scenes.needs).toBeUndefined()
  expect(
    scenes.steps.some((step) => step.run?.includes('playwright install --with-deps chromium')),
  ).toBe(true)
  expect(jobs['deploy-staging']?.needs).toContain('community-kids-e2e')
  expect(jobs['deploy-staging']?.needs).toContain('community-kids-scenes')
  expect(productionCiJobs).toContain('community-kids-scenes')
})

test('MP-60: cada prova do Multiplayer também segura o deploy da staging', () => {
  const direct = jobs['deploy-staging']?.needs ?? []
  const aggregated = jobs.ci?.needs ?? []
  const required = new Set(Object.values(productionMultiplayerProofs).flat())
  expect(required.size).toBeGreaterThan(0)
  for (const job of required) {
    // Jobs de matriz aparecem com o sistema no nome (`multiplayer-pacote-local-macos-latest`).
    const id = Object.hasOwn(jobs, job)
      ? job
      : Object.keys(jobs).find(
          (candidate) => jobs[candidate]?.strategy?.matrix && job.startsWith(`${candidate}-`),
        )
    if (!id) throw new Error(`job ausente no ci.yml: ${job}`)
    expect(direct.includes(id) || (direct.includes('ci') && aggregated.includes(id))).toBe(true)
  }
})

test('as telas do Kids cobrem as sete faixas em cinco partes obrigatórias', () => {
  const telas = jobs['community-kids-telas']
  if (!telas) throw new Error('A bateria das telas precisa existir.')
  const provas = telas.steps.flatMap((step) => step.run?.match(/\S+-browser\.mjs.*/g) ?? [])
  const faixas = provas.flatMap((prova) => /--faixa=(\S+)/.exec(prova)?.[1]?.split(',') ?? [])
  expect(faixas.toSorted()).toEqual([...AGE_BANDS].toSorted())
  const arquivos = provas.map((prova) => prova.split(' ')[0]).filter((p) => !p?.includes('jornada'))
  expect(new Set(arquivos).size).toBe(arquivos.length)
  const partes = telas.strategy?.matrix?.parte ?? []
  expect(partes).toEqual([1, 2, 3, 4, 5])
  for (const parte of partes) expect(productionCiJobs).toContain(`community-kids-telas-${parte}`)
  expect(telas.strategy?.['fail-fast']).toBe(false)
  expect(jobs['deploy-staging']?.needs).toContain('community-kids-telas')
})

test('a new push cannot cancel an active staging validation or deployment wave', () => {
  const { concurrency } = Bun.YAML.parse(workflow) as { concurrency: Record<string, unknown> }
  expect(concurrency.group).toBe(`ci-\${{ github.ref }}`)
  expect(concurrency['cancel-in-progress']).toBe(`\${{ github.ref != 'refs/heads/staging' }}`)
})

test.each([
  'success',
  'retirement-failure',
  'dispatch-failure',
])('staging commercial barrier executes the workflow shell: %s', (scenario) => {
  const start = deploy.indexOf('          COMMERCIAL=()')
  const end = deploy.indexOf(`          for s in "\${!WANT[@]}"; do disparar`, start)
  expect(start).toBeGreaterThan(0)
  expect(end).toBeGreaterThan(start)
  const barrier = deploy.slice(start, end)
  const shell = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash'
  const child = spawnSync(
    shell,
    [
      '--noprofile',
      '--norc',
      '-c',
      `
set -euo pipefail
declare -A WANT=([admin]=1 [catalog]=1 [payments]=1 [referrals]=1)
declare -A DEP=()
disparar() {
  echo "POST-$1"
  if [ "$CASE" = dispatch-failure ] && [ "$1" = payments ]; then return 1; fi
  DEP[$1]="$1-id"
}
esperar() {
  for service in "$@"; do echo "REMOVED-$service"; done
  if [ "$CASE" = retirement-failure ]; then return 1; fi
}
${barrier}
for service in "\${!WANT[@]}"; do disparar "$service"; done
`,
    ],
    {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 10_000,
      env: { ...process.env, CASE: scenario },
    },
  )
  expect(child.error).toBeUndefined()
  const events = child.stdout.trim().split(/\r?\n/)
  expect(events).toContain('REMOVED-catalog')
  if (scenario === 'success') {
    expect(child.status, child.stderr).toBe(0)
    for (const service of ['catalog', 'payments', 'referrals']) {
      expect(events.indexOf(`REMOVED-${service}`)).toBeLessThan(events.indexOf('POST-admin'))
      expect(events.filter((event) => event === `POST-${service}`)).toHaveLength(1)
    }
  } else {
    expect(child.status).toBe(1)
    expect(events).not.toContain('POST-admin')
    if (scenario === 'dispatch-failure') expect(events).not.toContain('POST-referrals')
  }
})

test.each([
  'success',
  'dispatch-failure',
  'retirement-failure',
  'sem-institutions',
])('corte institucional retira a borda antiga antes de migrar Auth: %s', (scenario) => {
  const start = deploy.indexOf('          # Corte institucional:')
  const end = deploy.indexOf('          # O wrapper é a barreira canônica:', start)
  expect(start).toBeGreaterThan(0)
  expect(end).toBeGreaterThan(start)
  const barrier = deploy.slice(start, end)
  const shell = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash'
  const child = spawnSync(
    shell,
    [
      '--noprofile',
      '--norc',
      '-c',
      `
set -euo pipefail
declare -A WANT=([api-gateway]=1 [auth]=1 [institutions]=1)
declare -A DEP=()
if [ "$CASE" = sem-institutions ]; then unset 'WANT[institutions]'; fi
disparar() {
  echo "POST-$1"
  if [ "$CASE" = dispatch-failure ]; then return 1; fi
  DEP[$1]="$1-id"
}
esperar() {
  if [ "$CASE" = retirement-failure ]; then return 1; fi
  echo "REMOVED-$1"
}
${barrier}
echo POST-auth
if [ -n "\${WANT[api-gateway]:-}" ]; then echo GATEWAY-PENDENTE; fi
`,
    ],
    {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 10_000,
      env: { ...process.env, CASE: scenario },
    },
  )
  expect(child.error).toBeUndefined()
  const events = child.stdout.trim().split(/\r?\n/)
  if (scenario === 'success') {
    expect(child.status, child.stderr).toBe(0)
    expect(events).toEqual(['POST-api-gateway', 'REMOVED-api-gateway', 'POST-auth'])
  } else if (scenario === 'sem-institutions') {
    expect(child.status, child.stderr).toBe(0)
    expect(events).toEqual(['POST-auth', 'GATEWAY-PENDENTE'])
  } else {
    expect(child.status).toBe(1)
    expect(events).not.toContain('POST-auth')
  }
})

test('CI and deployment budgets preserve individual proofs and other job deadlines', () => {
  expect(STAGING_DEPLOYMENT_TIMEOUT_MS).toBe(60 * 60 * 1000)
  expect(STAGING_ROLLOUT_TIMEOUT_MS).toBe(140 * 60 * 1000)
  expect(deploy).toContain('timeout-minutes: 240')
  expect(deploy).toContain('node scripts/ci/staging-deploy-monitor.mjs "$GITHUB_SHA"')
  const monitor = readFileSync('scripts/ci/staging-deploy-monitor.mjs', 'utf8')
  expect(monitor).toContain('const deadline = now() + STAGING_DEPLOYMENT_TIMEOUT_MS')
  expect(monitor).toContain('railwayReadQuery(query, variables,')
  expect(deploy).toContain(`--connect-timeout 5 --max-time "\${2:-15}"`)
  expect(deploy).not.toContain('seq 1 60')
  expect(
    Object.fromEntries(
      Object.entries(jobs)
        .filter(([name]) => name !== 'deploy-staging')
        .map(([name, job]) => [name, job['timeout-minutes']]),
    ),
  ).toEqual({
    'multiplayer-kernel': 20,
    typecheck: 50,
    ci: 5,
    'ci-estudio': 60,
    'ci-pacotes': 75,
    'ci-banco': 60,
    'ci-multiplayer': 55,
    'ci-sandbox': 40,
    'ci-demais': 30,
    arquipelago: 20,
    'studio-python-extensions': 15,
    'multiplayer-pacote-local': 60,
    'multiplayer-baixar-fonte': 90,
    'multiplayer-rede-de-casa': 30,
    'multiplayer-raylib-mac': 30,
    'multiplayer-exemplos': 90,
    'multiplayer-exemplos-nativo': 60,
    'studio-storage-macos': 15,
    'desktop-windows': 20,
    'community-kids-e2e': 75,
    'community-kids-telas': 45,
    'community-kids-scenes': 65,
    'virada-browser': 15,
    'studio-e2e-chromium': 50,
    'studio-e2e-firefox': 30,
    'studio-e2e-firefox-required': 5,
    'studio-e2e-firefox-webgl': 20,
    'studio-e2e-webkit': 20,
    'studio-e2e-webkit-required': 5,
    'multiplayer-online-browser': 75,
    'multiplayer-online-modos': 75,
    'multiplayer-python-browser': 90,
    'members-image': 25,
    'molda-cenarios-e2e': 25,
    'multiplayer-dispositivos': 60,
    'multiplayer-mural-familia': 75,
  })
  expect(deploy).toContain('needs: [ci, arquipelago, studio-python-extensions,')
  // O WebKit roda em quatro partes de 20 min cada; o deploy espera o job inteiro (todas as partes).
  expect(jobs['studio-e2e-webkit']!.strategy?.matrix?.shard).toEqual([1, 2, 3, 4])
  expect(
    jobs['studio-e2e-webkit']!.steps.filter((step) =>
      step.run?.includes('bunx playwright test --project=webkit'),
    ).map((step) => step.run),
    // biome-ignore lint/suspicious/noTemplateCurlyInString: Exact GitHub Actions expression, not JavaScript interpolation.
  ).toEqual(['bunx playwright test --project=webkit --shard=${{ matrix.shard }}/4'])
  expect(deploy).toContain('studio-e2e-webkit,')
  // Firefox conserva os 77 casos e os prazos; os dois runners são necessários para o deploy.
  expect(jobs['studio-e2e-firefox']!.strategy).toEqual({
    'fail-fast': false,
    matrix: { shard: [1, 2] },
  })
  expect(
    jobs['studio-e2e-firefox']!.steps.filter((step) =>
      step.run?.includes('bunx playwright test --project=firefox'),
    ).map((step) => step.run),
  ).toEqual([
    `bunx playwright test --project=firefox --grep-invert @webgl --shard=\${{ matrix.shard }}/2`,
  ])
  expect(deploy).toContain('studio-e2e-firefox,')
  expect(
    jobs['ci-sandbox']!.steps.find(
      (step) => step.name === 'Verificar cancelamento Python por RPC no runtime real',
    )?.['timeout-minutes'],
  ).toBe(2)
  expect(
    jobs['ci-sandbox']!.steps.find(
      (step) => step.name === 'Provar objetivos Python com programas reais no sandbox sem rede',
    )?.['timeout-minutes'],
  ).toBe(8)
  expect(
    jobs['ci-sandbox']!.steps.find(
      (step) => step.name === 'Provar objetivos Jogo 3D e three.js no sandbox sem rede',
    )?.['timeout-minutes'],
  ).toBe(5)
})

test('workflow resolves before installation, public/provider access, SSH and apply', () => {
  const resolverPosition = deploy.indexOf('run: node scripts/ci/staging-deploy-baseline.mjs')
  expect(resolverPosition).toBeGreaterThan(0)
  expect(deploy.slice(0, resolverPosition)).toContain('fetch-depth: 0')
  expect(deploy.slice(0, resolverPosition)).toContain('actions: read')
  expect(deploy.slice(0, resolverPosition)).toContain('contents: read')
  for (const boundary of [
    'oven-sh/setup-bun',
    'bun install',
    'r2:cors:public:check',
    'setup-railway',
    'kids-journey-rollout.mjs preflight',
    'railway-config.mjs plan',
    'railway-config.mjs apply',
  ]) {
    expect(deploy.indexOf(boundary)).toBeGreaterThan(resolverPosition)
  }
  expect(deploy).toContain(`BEFORE: \${{ steps.staging-baseline.outputs.before }}`)
  expect(deploy).toContain(
    `if: \${{ success() && steps.staging-baseline.outcome == 'success' && steps.staging-baseline.outputs.selector != '' }}`,
  )
  expect(deploy).not.toContain('fromJSON(')
  expect(deploy).not.toContain('github.event.before')
  expect(deploy).toContain(`FORCED: \${{ github.event.inputs.services }}`)
})

test.each([
  { label: 'empty', before: '' },
  { label: 'SHA', before: 'a'.repeat(40) },
  { label: 'multiline', before: 'existing-dispatch-value\nselector=must-remain-inside-json' },
])('real Node CLI preserves dispatch $label without Git, bootstrap or GitHub credentials', ({
  before,
}) => {
  const directory = mkdtempSync(join(tmpdir(), 'staging-dispatch-cli-'))
  try {
    const event = join(directory, 'event.json')
    const output = join(directory, 'output.txt')
    writeFileSync(event, JSON.stringify({ inputs: { services: 'auto', before_sha: before } }))
    const child = spawnSync('node', [resolver], {
      cwd: directory,
      encoding: 'utf8',
      timeout: 10_000,
      windowsHide: true,
      env: {
        ...process.env,
        GITHUB_EVENT_PATH: event,
        GITHUB_EVENT_NAME: 'workflow_dispatch',
        GITHUB_OUTPUT: output,
        GH_TOKEN: '',
        GITHUB_TOKEN: '',
      },
    })
    expect(child.status).toBe(0)
    const content = readFileSync(output, 'utf8')
    const firstNewline = content.indexOf('\n')
    expect(JSON.parse(content.slice('selector='.length, firstNewline))).toEqual({
      before,
      source: 'dispatch',
    })
    const remaining = content.slice(firstNewline + 1)
    const header = /^before<<([a-z0-9_-]+)\n/.exec(remaining)
    expect(header).not.toBeNull()
    if (!header) throw new Error('multiline output header required')
    expect(remaining).toBe(`before<<${header[1]}\n${before}\n${header[1]}\n`)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test('real Node CLI refuses an unprepared push without producing a selector', () => {
  const directory = mkdtempSync(join(tmpdir(), 'staging-refusal-cli-'))
  try {
    const event = join(directory, 'event.json')
    const output = join(directory, 'output.txt')
    writeFileSync(event, '{}')
    const child = spawnSync('node', [resolver], {
      cwd: directory,
      encoding: 'utf8',
      timeout: 10_000,
      windowsHide: true,
      env: {
        ...process.env,
        GITHUB_EVENT_PATH: event,
        GITHUB_EVENT_NAME: 'push',
        GITHUB_SHA: 'a'.repeat(40),
        GITHUB_RUN_ID: '123',
        GITHUB_OUTPUT: output,
        GH_TOKEN: 'synthetic-test-token',
        GITHUB_TOKEN: '',
      },
    })
    expect(child.status).toBe(1)
    expect(child.stderr).toContain('refused before provider access')
    expect(child.stderr).toContain('[validation]')
    expect(child.stdout + child.stderr).not.toContain('synthetic-test-token')
    expect(existsSync(output)).toBe(false)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test('staging confere o autodeploy nativo real antes de configurar e antes de publicar', () => {
  const deployment = Bun.YAML.parse(workflow).jobs['deploy-staging']
  const steps = deployment.steps as Array<{ name?: string; run?: string }>
  const guards = steps.flatMap((step, index) =>
    step.run?.includes('staging-native-autodeploy-guard.mjs') ? [index] : [],
  )
  expect(guards).toHaveLength(2)
  const applyIndex = steps.findIndex((step) => step.run?.includes('railway-config.mjs apply'))
  const deployIndex = steps.findIndex(
    (step) => step.name === 'Calcular serviços afetados e deployar',
  )
  expect(guards[0]).toBeLessThan(applyIndex)
  expect(guards[1]).toBe(deployIndex)
  const deployShell = steps[deployIndex]!.run!
  const secondGuard = deployShell.indexOf('node scripts/ci/staging-native-autodeploy-guard.mjs')
  for (const mutator of [
    'gql() {',
    'disparar api-gateway',
    'kids-journey-rollout.mjs deploy',
    'COMMERCIAL=()',
  ])
    expect(secondGuard).toBeLessThan(deployShell.indexOf(mutator))
  expect(deployment.env.STAGING_ENV_ID).toBe('f634cff6-aafb-4804-8b69-172fad4e946e')
})

test.each([
  'success',
  'first-enabled',
  'first-unknown',
  'first-read-error',
  'launch-failure',
  'build-paths-failure',
  'backend-plan-failure',
  'apply-failure',
  'second-enabled',
  'second-unknown',
  'second-read-error',
])('as duas guardas usam o shell do workflow e bloqueiam as mutações seguintes: %s', (scenario) => {
  const deployment = Bun.YAML.parse(workflow).jobs['deploy-staging']
  const firstGuard = deployment.steps.find(
    (step: { run?: string }) =>
      step.run?.trim() === 'node scripts/ci/staging-native-autodeploy-guard.mjs',
  )?.run
  const apply = deployment.steps.find((step: { run?: string }) =>
    step.run?.includes('railway-config.mjs apply'),
  )?.run
  const publish = deployment.steps.find(
    (step: { name?: string }) => step.name === 'Calcular serviços afetados e deployar',
  )?.run
  const secondGuard = publish
    ?.split('\n')
    .find((line: string) => line.includes('node scripts/ci/staging-native-autodeploy-guard.mjs'))
    ?.trim()
  if (!firstGuard || !apply || !secondGuard)
    throw new Error('Guardas/aplicação ausentes do workflow')
  const start = deploy.indexOf('          # Corte institucional:')
  const end = deploy.indexOf('          # O wrapper é a barreira canônica:', start)
  const barrier = deploy.slice(start, end)
  const shell = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash'
  const child = spawnSync(
    shell,
    [
      '--noprofile',
      '--norc',
      '-c',
      `
set -euo pipefail
checks=0
node() {
  if [ "$1" = scripts/ci/staging-native-autodeploy-guard.mjs ]; then
    checks=$((checks+1))
    echo "CHECK-$checks"
    if [ "$checks" -eq 1 ] && [[ "$CASE" == first-* ]]; then return 1; fi
    if [ "$checks" -eq 2 ] && [[ "$CASE" == second-* ]]; then return 1; fi
  elif [ "$1" = scripts/ci/staging-launch-commands.mjs ]; then
    echo POST-LAUNCH
    if [ "$CASE" = launch-failure ]; then return 1; fi
  elif [ "$1" = scripts/ci/staging-build-paths.mjs ]; then
    echo POST-WATCH
    if [ "$CASE" = build-paths-failure ]; then return 1; fi
  elif [ "$1" = scripts/ci/kids-journey-rollout.mjs ] && [ "$2" = check-plan ]; then
    echo CHECK-BACKEND-PLAN
    if [ "$CASE" = backend-plan-failure ]; then return 1; fi
  elif [ "$1" = scripts/ci/railway-config.mjs ] && [ "$2" = apply ]; then
    echo POST-APPLY
    if [ "$CASE" = apply-failure ]; then return 1; fi
  elif [ "$1" = scripts/ci/railway-config.mjs ] || [ "$1" = scripts/ci/kids-journey-rollout.mjs ]; then echo READ-PLAN;
  else return 1; fi
}
declare -A WANT=([api-gateway]=1 [auth]=1 [institutions]=1)
declare -A DEP=()
disparar() { echo "POST-$1"; DEP[$1]="$1-id"; }
esperar() { echo "REMOVED-$1"; }
${firstGuard}
${apply}
${secondGuard}
${barrier}
echo POST-auth
echo POST-institutions
`,
    ],
    {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 10_000,
      env: { ...process.env, CASE: scenario, RUNNER_TEMP: '/tmp', GITHUB_SHA: 'a'.repeat(40) },
    },
  )
  expect(child.error).toBeUndefined()
  const events = child.stdout.trim().split(/\r?\n/)
  expect(events[0]).toBe('CHECK-1')
  if (scenario.startsWith('first-')) {
    expect(child.status).toBe(1)
    expect(events.some((event) => event.startsWith('POST-'))).toBe(false)
  } else if (scenario.endsWith('-failure')) {
    expect(child.status).toBe(1)
    const phases = ['POST-LAUNCH', 'POST-WATCH', 'CHECK-BACKEND-PLAN', 'POST-APPLY']
    const failedPhase = ['launch', 'build-paths', 'backend-plan', 'apply'].indexOf(
      scenario.slice(0, -'-failure'.length),
    )
    expect(failedPhase).toBeGreaterThanOrEqual(0)
    expect(events.filter((event) => phases.includes(event))).toEqual(
      phases.slice(0, failedPhase + 1),
    )
    expect(events).not.toContain('CHECK-2')
    for (const service of ['api-gateway', 'auth', 'institutions'])
      expect(events).not.toContain(`POST-${service}`)
  } else if (scenario.startsWith('second-')) {
    expect(child.status).toBe(1)
    expect(events).toContain('POST-APPLY')
    expect(events).toContain('CHECK-2')
    for (const service of ['api-gateway', 'auth', 'institutions'])
      expect(events).not.toContain(`POST-${service}`)
  } else {
    expect(child.status, child.stderr).toBe(0)
    expect(events.slice(0, 8)).toEqual([
      'CHECK-1',
      'READ-PLAN',
      'POST-LAUNCH',
      'READ-PLAN',
      'POST-WATCH',
      'READ-PLAN',
      'CHECK-BACKEND-PLAN',
      'POST-APPLY',
    ])
    expect(events.indexOf('POST-APPLY')).toBeLessThan(events.indexOf('CHECK-2'))
    expect(events.indexOf('CHECK-2')).toBeLessThan(events.indexOf('POST-api-gateway'))
    expect(events.indexOf('REMOVED-api-gateway')).toBeLessThan(events.indexOf('POST-auth'))
    expect(events).toContain('POST-institutions')
  }
})

test('Firefox preserva todos os casos em duas partes', () => {
  const matrix = jobs['studio-e2e-firefox']!
  expect(matrix.strategy?.matrix?.shard).toEqual([1, 2])
  expect(matrix['timeout-minutes']).toBe(30)
  expect(
    matrix.steps
      .filter((step) => step.run?.includes('bunx playwright test --project=firefox'))
      .map((step) => step.run),
  ).toEqual([
    // biome-ignore lint/suspicious/noTemplateCurlyInString: Exact GitHub Actions expression.
    'bunx playwright test --project=firefox --grep-invert @webgl --shard=${{ matrix.shard }}/2',
  ])
})

for (const browser of ['firefox', 'webkit']) {
  test(`O resultado conjunto do ${browser} exige o sucesso da matriz inteira`, () => {
    const id = `studio-e2e-${browser}`
    const key = `${browser.toUpperCase()}_RESULT`
    const gate = jobs[`${id}-required`]!
    expect(gate.name).toBe(id)
    expect(gate.needs).toEqual([id])
    // biome-ignore lint/suspicious/noTemplateCurlyInString: Exact GitHub Actions expression.
    expect(gate.if).toBe('${{ always() }}')
    const step = gate.steps.find((step) => step.env?.[key])
    expect(step?.env?.[key]).toBe(`\${{ needs.${id}.result }}`)
    expect(jobs['deploy-staging']?.needs).toContain(id)
    expect(jobs['deploy-staging']?.needs).toContain(`${id}-required`)
    if (!step?.run) throw new Error(`Agregador ${browser} sem comando`)
    const shell = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash'
    for (const result of ['success', 'failure', 'cancelled', 'skipped', '']) {
      const child = spawnSync(shell, ['-c', step.run], {
        encoding: 'utf8',
        windowsHide: true,
        timeout: 5000,
        env: { ...process.env, [key]: result },
      })
      expect(child.error).toBeUndefined()
      expect(child.status).toBe(result === 'success' ? 0 : 1)
    }
  })
}
