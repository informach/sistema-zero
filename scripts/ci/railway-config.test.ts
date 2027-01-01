import { afterEach, describe, expect, mock, test } from 'bun:test'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  PRODUCTION_APPLICATION_NAMES,
  PRODUCTION_GITHUB_SOURCES,
  productionSource,
} from '../../.railway/production-sources'
import {
  qualifiedStagingSource,
  STAGING_QUALIFIED_GITHUB_SOURCES,
} from '../../.railway/staging-sources'
import {
  railwayCliVersion,
  railwayEnvironments,
  runConfig,
  validatePinnedPlan,
} from './railway-config.mjs'

import { buildPathsPatch } from './staging-build-paths.mjs'
import { launchCommandsPatch } from './staging-launch-commands.mjs'

const tree = 'a'.repeat(40)

describe('dependências embarcadas no deploy', () => {
  test.each([
    ['community', 'molda'],
    ['community', 'pensa'],
    ['members', 'studio'],
    ['admin', 'edisvg'],
    ['community', 'edisvg'],
    ['community-kids', 'edisvg'],
    ['helpdesk', 'ai-contracts'],
    ['marketing', 'ai-contracts'],
    ['community', 'ai-contracts'],
    ['community-kids', 'ai-contracts'],
    ['admin', 'ai-contracts'],
  ])('%s acompanha mudanças do pacote %s', (service, dependency) => {
    const config = JSON.parse(
      readFileSync(new URL(`../../.railway/services/${service}.json`, import.meta.url), 'utf8'),
    ) as { build: { watchPatterns: string[] } }
    expect(config.build.watchPatterns).toContain(`/packages/${dependency}/**`)
    const workflow = readFileSync(
      new URL('../../.github/workflows/ci.yml', import.meta.url),
      'utf8',
    )
    const selection = workflow
      .split('\n')
      .find((line) => line.trimStart().startsWith(`packages/${dependency}/*)`))
    expect(selection).toMatch(new RegExp(`\\badd ${service}(?:;|\\s)`))
  })
})

describe('configuração operacional dos serviços', () => {
  test('preserva as listas do Arquipélago apenas no serviço de staging', () => {
    const source = readFileSync(new URL('../../.railway/variables.ts', import.meta.url), 'utf8')
    const staging = source.slice(source.indexOf('  staging: {'), source.indexOf('  production: {'))
    expect(staging).toMatch(/'arquipelago-api': \[[^\]]*'ARQUIPELAGO_LISTA'/)
    expect(source.match(/'ARQUIPELAGO_LISTA'/g)).toHaveLength(1)
    expect(staging).toMatch(/'arquipelago-api': \[[^\]]*'ARQUIPELAGO_PATIO_PERFIS'/)
    expect(source.match(/'ARQUIPELAGO_PATIO_PERFIS'/g)).toHaveLength(1)
  })

  test('preserva o destinatário de WhatsApp apenas no serviço de mensagens de staging', () => {
    const source = readFileSync(new URL('../../.railway/variables.ts', import.meta.url), 'utf8')
    const staging = source.slice(source.indexOf('  staging: {'), source.indexOf('  production: {'))
    expect(staging).toMatch(/messaging: \[\s*'WA_TEST_RECIPIENT'/)
    expect(source.match(/'WA_TEST_RECIPIENT'/g)).toHaveLength(1)
  })

  test.each([
    ['members', 'STUDIO_AI_VAULT_KEYS'],
    ['members', 'STUDIO_AI_VAULT_ACTIVE_ID'],
    ['members', 'STUDIO_AI_CALLBACK_ORIGINS'],
    ['members', 'STUDIO_AUTHORING_POLICY_SHA256'],
    ['community-kids', 'STUDIO_AI_RECONCILE_CRON_SECRET'],
    ['community-kids', 'FUNNEL_URL'],
    ['admin', 'R2_UGC_BUCKET'],
  ])('preserva %s.%s nos dois ambientes', (service, key) => {
    const source = readFileSync(new URL('../../.railway/variables.ts', import.meta.url), 'utf8')
    const common = source.slice(0, source.indexOf('const extra:'))
    const declaration = common.match(new RegExp(`  '?${service}'?: \\[([\\s\\S]*?)\\n  \\]`))
    expect(declaration).not.toBeNull()
    expect(declaration?.[1]).toContain(`'${key}'`)
  })
})

function plan(changes: unknown[] = []) {
  return {
    kind: 'railway.config.plan',
    version: 1,
    cliVersion: railwayCliVersion,
    sourceTree: tree,
    environmentId: railwayEnvironments.production,
    configEtag: 'etag',
    changeSetHash: 'sha256:hash',
    destructive: false,
    changeSet: { changes },
  }
}
const build = {
  kind: 'resource.update',
  severity: 'safe',
  address: 'service.members',
  field: 'build',
  after: { builder: 'DOCKERFILE', dockerfilePath: 'packages/members/Dockerfile' },
}

const temporary: string[] = []
afterEach(() => {
  for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true, force: true })
})

function execution(savedPlan: ReturnType<typeof plan> & { claim?: boolean }, drift = false) {
  const directory = mkdtempSync(join(tmpdir(), 'sz-railway-config-'))
  temporary.push(directory)
  const path = join(directory, 'plan.json')
  writeFileSync(path, JSON.stringify(savedPlan))
  const calls: string[][] = []
  const railwayEnvs: NodeJS.ProcessEnv[] = []
  // Somente a fronteira de processos é substituída. O script lê e valida o plano real.
  const exec = (command: string, args: string[], options?: { env?: NodeJS.ProcessEnv }) => {
    calls.push([command, ...args])
    if (command === 'railway') railwayEnvs.push({ ...options?.env })
    if (command === 'git' && args[0] === 'status') return ''
    if (command === 'git' && args[0] === 'rev-parse') return tree
    if (command === 'railway' && args[0] === 'link') return ''
    if (command === 'railway' && args[0] === 'config') {
      if (args[1] === 'apply') return ''
      if (args[1] === 'plan' && args[2] === '--detailed-exit-code') {
        if (drift) throw Object.assign(new Error('Update Postgres networking'), { status: 2 })
        return ''
      }
    }
    throw new Error(`Comando inesperado: ${command} ${args.join(' ')}`)
  }
  return { path, calls, exec, railwayEnvs }
}

describe('execução do plano Railway', () => {
  test('IaC usa o vínculo explícito e não os overrides do processo de deploy', () => {
    const keys = ['RAILWAY_PROJECT_ID', 'RAILWAY_ENVIRONMENT_ID', 'RAILWAY_SERVICE_ID'] as const
    const previous = keys.map((key) => [key, process.env[key]] as const)
    try {
      for (const key of keys) process.env[key] = 'inherited-runtime-context-qa'
      const f = execution(plan())
      runConfig('check', 'production', f.path, f.exec)
      expect(f.calls[2]).toEqual([
        'railway',
        'link',
        '--project',
        '415d5a1c-5f75-432c-8445-b395d0977ce3',
        '--environment',
        railwayEnvironments.production,
      ])
      expect(f.railwayEnvs).toHaveLength(2)
      for (const env of f.railwayEnvs) {
        for (const key of keys) expect(env[key]).toBeUndefined()
      }
      expect(process.env.RAILWAY_ENVIRONMENT_ID).toBe('inherited-runtime-context-qa')
    } finally {
      for (const [key, value] of previous) {
        if (value === undefined) delete process.env[key]
        else process.env[key] = value
      }
    }
  })
  test.each([false, true])('plano vazio com claim=%s só confere o estado remoto', (claim) => {
    const f = execution({ ...plan(), claim })
    runConfig('apply', 'production', f.path, f.exec)
    expect(f.calls.filter((call) => call[0] === 'railway' && call[1] === 'config')).toEqual([
      ['railway', 'config', 'plan', '--detailed-exit-code'],
    ])
  })

  test('aplica mudanças permitidas pelo plano fixado antes de conferir o estado remoto', () => {
    const f = execution({ ...plan([build]), environmentId: railwayEnvironments.staging })
    runConfig('apply', 'staging', f.path, f.exec)
    expect(f.calls.filter((call) => call[0] === 'railway' && call[1] === 'config')).toEqual([
      ['railway', 'config', 'apply', '--plan', f.path, '--yes'],
      ['railway', 'config', 'plan', '--detailed-exit-code'],
    ])
  })

  test.each([false, true])('divergência remota bloqueia o deploy com mudanças=%s', (changed) => {
    const f = execution(
      { ...plan(changed ? [build] : []), environmentId: railwayEnvironments.staging },
      true,
    )
    expect(() => runConfig('apply', 'staging', f.path, f.exec)).toThrow(
      'Update Postgres networking',
    )
  })

  test('produção recusa config apply real antes de qualquer mutação; check vazio é readonly', () => {
    const changed = execution(plan([build]))
    expect(() => runConfig('apply', 'production', changed.path, changed.exec)).toThrow(
      'onda operacional',
    )
    expect(changed.calls.some((call) => call[0] === 'railway' && call[1] === 'config')).toBe(false)
    const empty = execution(plan())
    runConfig('check', 'production', empty.path, empty.exec)
    expect(empty.calls.filter((call) => call[0] === 'railway' && call[1] === 'config')).toEqual([
      ['railway', 'config', 'plan', '--detailed-exit-code'],
    ])
  })

  test('mudança no banco é recusada antes de executar qualquer apply', () => {
    const f = execution(plan([{ ...build, address: 'database.Postgres', field: 'networking' }]))
    expect(() => runConfig('apply', 'production', f.path, f.exec)).toThrow('escopo')
    expect(f.calls.some((call) => call[0] === 'railway' && call[1] === 'config')).toBe(false)
  })
})

describe('gate do plano Railway', () => {
  test('aceita plano vazio e atualização de serviço existente', () => {
    expect(validatePinnedPlan(plan(), 'production', tree)).toBe(0)
    expect(validatePinnedPlan(plan([build]), 'production', tree)).toBe(1)
  })
  test('recusa plano de outro ambiente, árvore e CLI', () => {
    expect(() => validatePinnedPlan(plan(), 'staging', tree)).toThrow('outro ambiente')
    expect(() => validatePinnedPlan(plan(), 'production', 'b'.repeat(40))).toThrow('divergente')
    expect(() =>
      validatePinnedPlan({ ...plan(), cliVersion: '4.66.0' }, 'production', tree),
    ).toThrow('versão')
  })
  test.each([
    'resource.delete',
    'resource.create',
    'variable.delete',
    'variable.set',
    'domain.create',
  ])('recusa %s mesmo quando rotulado como seguro', (kind) => {
    expect(() => validatePinnedPlan(plan([{ ...build, kind }]), 'production', tree)).toThrow(
      'escopo',
    )
  })
  test.each([
    'database.Postgres',
    'volume.postgres-volume',
    'service.evolution-api',
  ])('não altera %s durante deploy de aplicação', (address) => {
    expect(() => validatePinnedPlan(plan([{ ...build, address }]), 'production', tree)).toThrow(
      'escopo',
    )
  })
  test('aceita a posse padrão do projeto, mas recusa partials e plano destrutivo', () => {
    expect(validatePinnedPlan({ ...plan(), claim: true }, 'production', tree)).toBe(0)
    for (const override of [
      { destructive: true },
      { changeSet: { changes: [], partial: 'outro' } },
    ]) {
      expect(() => validatePinnedPlan({ ...plan(), ...override }, 'production', tree)).toThrow(
        'não permitida',
      )
    }
  })
  test.each([
    'production',
    'staging',
  ])('qualquer atualização de origem exige operação explícita em %s', (environment) => {
    for (const address of ['service.members', 'service.admin', 'service.fiscal']) {
      for (const after of [
        { type: 'github', repo: 'informach/sistema-zero', branch: 'main' },
        { type: 'github', repo: 'informach/sistema-zero' },
        { type: 'github', repo: 'informach/sistema-zero', branch: 'main', checkSuites: true },
        { type: 'github', repo: 'informach/sistema-zero', branch: 'main', checkSuites: false },
        null,
      ]) {
        const source = { ...build, address, field: 'source', after }
        const saved = { ...plan([source]), environmentId: railwayEnvironments[environment] }
        expect(() => validatePinnedPlan(saved, environment, tree)).toThrow('escopo')
        const executionFixture = execution(saved)
        expect(() =>
          runConfig('apply', environment, executionFixture.path, executionFixture.exec),
        ).toThrow('escopo')
        expect(
          executionFixture.calls.some((call) => call[0] === 'railway' && call[1] === 'config'),
        ).toBe(false)
      }
    }
  })
})

describe('origens de produção qualificadas após native off', () => {
  test('toda aplicação tem um literal fechado e nomes novos recusam antes de criar recursos', () => {
    const services = readdirSync(new URL('../../.railway/services/', import.meta.url))
      .filter((name) => name.endsWith('.json'))
      .map((name) => name.slice(0, -5))
      .sort()
    expect([...PRODUCTION_APPLICATION_NAMES].sort()).toEqual(services)
    for (const name of services) {
      const source = productionSource(name)
      expect(source).toMatchObject({ type: 'github', repo: 'informach/sistema-zero' })
      expect(Object.hasOwn(source, 'checkSuites')).toBe(false)
    }
    expect(() => productionSource('novo-servico')).toThrow('sem origem')
    expect(() => productionSource('toString')).toThrow('sem origem')
  })
  test('branch ausente permanece ausente, sem o default main do helper GitHub', () => {
    const absent = [
      'fiscal',
      'helpdesk',
      'helpdesk-app',
      'hub',
      'marketing',
      'marketing-app',
      'referrals',
    ]
    expect(
      Object.entries(PRODUCTION_GITHUB_SOURCES)
        .filter(([, source]) => !Object.hasOwn(source, 'branch'))
        .map(([name]) => name)
        .sort(),
    ).toEqual(absent)
    for (const name of PRODUCTION_APPLICATION_NAMES) {
      const source = productionSource(name)
      if (Object.hasOwn(source, 'branch')) expect(source.branch).toBe('main')
    }
    expect(productionSource('members').rootDirectory).toBe('/')
    expect(Object.hasOwn(productionSource('helpdesk'), 'rootDirectory')).toBe(false)
    expect(Object.hasOwn(productionSource('helpdesk'), 'branch')).toBe(false)
  })
})

describe('origem de Institutions staging qualificada após native off', () => {
  test('preserva repo sem reinjetar branch, checkSuites ou rootDirectory; demais fontes seguem a definição anterior', () => {
    expect(STAGING_QUALIFIED_GITHUB_SOURCES).toEqual({
      institutions: { type: 'github', repo: 'informach/sistema-zero' },
      escola: { type: 'github', repo: 'informach/sistema-zero' },
      ai: { type: 'github', repo: 'informach/sistema-zero' },
      multiplayer: { type: 'github', repo: 'informach/sistema-zero' },
    })
    for (const name of ['institutions', 'escola', 'ai', 'multiplayer'])
      expect(qualifiedStagingSource(name)).toEqual({
        type: 'github',
        repo: 'informach/sistema-zero',
      })
    for (const name of [...PRODUCTION_APPLICATION_NAMES, 'palco-gravacao', 'toString'])
      expect(qualifiedStagingSource(name)).toBeUndefined()
    const definition = readFileSync(new URL('../../.railway/railway.ts', import.meta.url), 'utf8')
    expect(definition).toContain('qualifiedStagingSource(name) ??')
    expect(definition).toContain('? productionSource(name)')
    expect(definition).toContain("branch: 'staging'")
  })
})

describe('app Escola só no staging (A1 do Sistema Zero Escola)', () => {
  const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
  const stagingPlan = (changes: unknown[]) => ({
    ...plan(changes),
    environmentId: railwayEnvironments.staging,
  })
  const escolaBuild = {
    ...build,
    address: 'service.escola',
    after: { builder: 'DOCKERFILE', dockerfilePath: 'packages/escola/Dockerfile' },
  }

  test('o gate atualiza build e deploy do serviço existente, mas nunca o cria', () => {
    expect(validatePinnedPlan(stagingPlan([escolaBuild]), 'staging', tree)).toBe(1)
    expect(
      validatePinnedPlan(
        stagingPlan([
          { ...escolaBuild, field: 'deploy', after: { healthcheckPath: '/api/healthz' } },
        ]),
        'staging',
        tree,
      ),
    ).toBe(1)
    // Criar nunca: a IaC só declara o Escola depois de o serviço existir (portão da variável).
    expect(() =>
      validatePinnedPlan(
        stagingPlan([{ ...escolaBuild, kind: 'resource.create' }]),
        'staging',
        tree,
      ),
    ).toThrow('escopo')
    expect(() =>
      validatePinnedPlan(
        stagingPlan([{ ...escolaBuild, field: 'source', after: { type: 'github' } }]),
        'staging',
        tree,
      ),
    ).toThrow('escopo')
  })

  // A régua do portão (`.railway/staging-gates.mjs`): o `railway.ts` só declara o Escola com o id
  // do serviço em `ESCOLA_SERVICE_ID`. Antes disso o serviço não existe no Railway, e declarar
  // faria o plano pedir a criação, que o gate recusa (o deploy inteiro do staging parava).
  const escolaId = '7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d'
  type Resource = {
    type?: string
    name: string
    source?: unknown
    build?: unknown
    deploy?: unknown
    env?: Record<string, unknown>
  }
  async function withEscolaId<T>(value: string | undefined, run: () => T | Promise<T>) {
    const previous = process.env.ESCOLA_SERVICE_ID
    if (value === undefined) delete process.env.ESCOLA_SERVICE_ID
    else process.env.ESCOLA_SERVICE_ID = value
    try {
      return await run()
    } finally {
      if (previous === undefined) delete process.env.ESCOLA_SERVICE_ID
      else process.env.ESCOLA_SERVICE_ID = previous
    }
  }
  async function servicesOf(environment: 'staging' | 'production', id: string | undefined) {
    // Só a fronteira do SDK é trocada: a definição real lê as pastas e as listas reais.
    mock.module('railway/iac', () => ({
      defineRailway: (factory: unknown) => factory,
      service: (name: string, config: object) => ({ type: 'service', name, ...config }),
      github: (repo: string, options: object) => ({ type: 'github', repo, ...options }),
      image: (reference: string) => ({ type: 'image', reference }),
      postgres: (name: string, config: object) => ({ type: 'postgres', name, ...config }),
      redis: (name: string, config: object) => ({ type: 'redis', name, ...config }),
      project: (name: string, config: object) => ({ name, ...config }),
      volume: (name: string, config: object) => ({ type: 'volume', name, ...config }),
      preserve: () => ({ preserve: true }),
    }))
    const { default: define } = (await import('../../.railway/railway.ts')) as unknown as {
      default: (context: object) => { resources: Resource[] }
    }
    return withEscolaId(id, () =>
      define({
        projectId: '415d5a1c-5f75-432c-8445-b395d0977ce3',
        environment,
        environmentId: railwayEnvironments[environment],
      }).resources.filter((resource) => resource.type === 'service'),
    )
  }

  test('sem o id na variável, a IaC do staging não declara o Escola e o plano não pede criação', async () => {
    for (const id of [undefined, '']) {
      const names = (await servicesOf('staging', id)).map((resource) => resource.name)
      expect(names).not.toContain('escola')
      // Os outros serviços do staging seguem declarados.
      expect(names).toContain('institutions')
      expect(names).toContain('palco-gravacao')
      expect(names).toContain('community')
    }
  })

  test('com o id, a IaC declara o Escola com o build, o deploy e a origem qualificada', async () => {
    const escola = (await servicesOf('staging', escolaId)).find((item) => item.name === 'escola')
    const definition = JSON.parse(read('.railway/staging-services/escola.json')) as {
      build: unknown
      deploy: unknown
    }
    expect(escola?.build).toEqual(definition.build)
    expect(escola?.deploy).toEqual(definition.deploy)
    expect(escola?.source).toEqual({ type: 'github', repo: 'informach/sistema-zero' })
    // A produção nunca lê `staging-services/`, com ou sem o id.
    const production = (await servicesOf('production', escolaId)).map((item) => item.name)
    expect(production).not.toContain('escola')
    expect(production).not.toContain('institutions')
  })

  test('id malformado na variável recusa a definição, em vez de tirar o Escola da IaC', async () => {
    await expect(servicesOf('staging', 'nao-e-uuid')).rejects.toThrow('RAILWAY_ESCOLA_SERVICE_ID')
  })

  // Revisão da A2: a `ESCOLA_URL` do institutions (o domínio do serviço `escola`) entra na IaC junto
  // com o escola. Na CLI 5.62.1, nome existente no painel e ausente da declaração vira
  // `variable.delete` (destrutivo, o gate recusa); por isso a variável e o portão andam juntos.
  const institutionsHoje = [
    'APP_ENV',
    'COMMUNITY_URL',
    'DATABASE_URL',
    'GATEWAY_URL',
    'IDENTITY_SYNC_INTERVAL_MS',
    'INSTITUTIONS_HMAC_SECRET',
    'INTERNAL_API_TOKEN',
    'KIDS_COMMUNITY_URL',
    'METRICS_TOKEN',
    // Multiplayer na escola (23/12/2026): o par privado com o serviço de salas.
    'MULTIPLAYER_SCHOOL_TOKEN',
    'MULTIPLAYER_SCHOOL_URL',
    'NODE_ENV',
    'PORT',
  ]
  const envOf = async (id: string | undefined, name: string) =>
    Object.keys((await servicesOf('staging', id)).find((item) => item.name === name)?.env ?? {})

  test('a chave de comércio do Funnel é preservada só no staging', async () => {
    expect(await envOf(undefined, 'funnel')).toContain('FAMILY_COMMERCE_ENABLED')
    expect(await envOf(undefined, 'catalog')).toContain('FAMILY_COMMERCE_ENABLED')
    const production = (await servicesOf('production', undefined)).find(
      (item) => item.name === 'funnel',
    )
    expect(production).toBeDefined()
    expect(Object.keys(production?.env ?? {})).not.toContain('FAMILY_COMMERCE_ENABLED')
  })

  test('A2: variável vazia, o institutions declara o que o painel tem hoje, sem a ESCOLA_URL', async () => {
    for (const id of [undefined, '']) {
      expect((await envOf(id, 'institutions')).sort()).toEqual(institutionsHoje)
    }
  })

  test('A2: com o id, o institutions declara a ESCOLA_URL junto com o escola', async () => {
    expect((await envOf(escolaId, 'institutions')).sort()).toEqual(
      [...institutionsHoje, 'ESCOLA_URL'].sort(),
    )
    // A produção nunca declara a ESCOLA_URL (o institutions nem existe lá).
    const production = (await servicesOf('production', escolaId)).map((item) => item.name)
    expect(production).not.toContain('institutions')
  })

  // Lote F: o `/bilhete` do Família existe, e o bilhete impresso pelo Escola volta a ter o QR e o
  // endereço (`<FAMILIA_URL>/bilhete#codigo=…`). A variável mora na lista do `escola`, que só entra
  // na IaC com o portão aberto: sem o id, nada muda no plano do staging.
  test('F: com o id, o escola declara a FAMILIA_URL; sem o id, o escola nem entra', async () => {
    expect(await envOf(escolaId, 'escola')).toContain('FAMILIA_URL')
    for (const id of [undefined, '']) expect(await envOf(id, 'escola')).toEqual([])
    // Nenhum outro serviço do staging ganha a FAMILIA_URL.
    for (const name of ['community', 'institutions', 'community-kids'])
      expect(await envOf(escolaId, name)).not.toContain('FAMILIA_URL')
  })

  test('A2: a régua das variáveis com portão', async () => {
    const { gatedStagingVariables } = await import('../../.railway/staging-gates.mjs')
    expect(gatedStagingVariables('institutions', {})).toEqual([])
    expect(gatedStagingVariables('institutions', { ESCOLA_SERVICE_ID: '' })).toEqual([])
    expect(gatedStagingVariables('institutions', { ESCOLA_SERVICE_ID: escolaId })).toEqual([
      'ESCOLA_URL',
    ])
    expect(gatedStagingVariables('community', { ESCOLA_SERVICE_ID: escolaId })).toEqual([])
    expect(() =>
      gatedStagingVariables('institutions', { ESCOLA_SERVICE_ID: 'nao-e-uuid' }),
    ).toThrow('RAILWAY_ESCOLA_SERVICE_ID')
  })

  test('A2: variável vazia e a ESCOLA_URL criada no painel: o plano para e diz o passo que falta', async () => {
    await withEscolaId('', () => {
      const f = execution({
        ...stagingPlan([
          {
            kind: 'variable.delete',
            address: 'service.institutions',
            variable: 'ESCOLA_URL',
            severity: 'destructive',
            summary: 'Delete variable institutions.ESCOLA_URL',
          },
        ]),
        destructive: true,
      })
      expect(() => runConfig('apply', 'staging', f.path, f.exec)).toThrow(
        'A variável ESCOLA_URL existe no institutions do staging, mas RAILWAY_ESCOLA_SERVICE_ID está vazia',
      )
      expect(railwayConfigCalls(f.calls)).toEqual([])
    })
  })

  const escolaChange = (kind: string, field = 'build') => ({
    ...escolaBuild,
    kind,
    field,
    severity: kind === 'resource.delete' ? 'destructive' : 'safe',
  })
  const railwayConfigCalls = (calls: string[][]) =>
    calls.filter((call) => call[0] === 'railway' && call[1] === 'config')

  test('variável vazia: a CLI não recebe o id e o plano sem o Escola passa', async () => {
    for (const id of [undefined, '']) {
      await withEscolaId(id, () => {
        const f = execution(stagingPlan([build]))
        runConfig('apply', 'staging', f.path, f.exec)
        expect(railwayConfigCalls(f.calls)).toEqual([
          ['railway', 'config', 'apply', '--plan', f.path, '--yes'],
          ['railway', 'config', 'plan', '--detailed-exit-code'],
        ])
        expect(f.railwayEnvs.length).toBeGreaterThan(0)
        for (const env of f.railwayEnvs) expect(Object.hasOwn(env, 'ESCOLA_SERVICE_ID')).toBe(false)
      })
    }
  })

  test('variável vazia com o serviço já criado: o plano que o exclui para e diz o passo que falta', async () => {
    await withEscolaId('', () => {
      const f = execution({ ...stagingPlan([escolaChange('resource.delete')]), destructive: true })
      expect(() => runConfig('apply', 'staging', f.path, f.exec)).toThrow(
        'RAILWAY_ESCOLA_SERVICE_ID está vazia',
      )
      expect(railwayConfigCalls(f.calls)).toEqual([])
    })
  })

  test('com o id e o serviço existente: só build e deploy do Escola, e a CLI recebe o id', async () => {
    await withEscolaId(escolaId, () => {
      const changes = [escolaChange('resource.update'), escolaChange('resource.update', 'deploy')]
      const f = execution(stagingPlan(changes))
      runConfig('apply', 'staging', f.path, f.exec)
      expect(railwayConfigCalls(f.calls)).toEqual([
        ['railway', 'config', 'apply', '--plan', f.path, '--yes'],
        ['railway', 'config', 'plan', '--detailed-exit-code'],
      ])
      for (const env of f.railwayEnvs) expect(env.ESCOLA_SERVICE_ID).toBe(escolaId)
    })
  })

  test('com o id e sem o serviço: o plano de criação para e diz o passo que falta', async () => {
    await withEscolaId(escolaId, () => {
      const f = execution(stagingPlan([escolaChange('resource.create')]))
      expect(() => runConfig('apply', 'staging', f.path, f.exec)).toThrow(
        'o serviço escola não existe no staging',
      )
      expect(railwayConfigCalls(f.calls)).toEqual([])
    })
  })

  test('id malformado recusa antes da CLI; a produção nunca repassa o id', async () => {
    await withEscolaId('nao-e-uuid', () => {
      const f = execution(stagingPlan([]))
      expect(() => runConfig('apply', 'staging', f.path, f.exec)).toThrow(
        'RAILWAY_ESCOLA_SERVICE_ID',
      )
      expect(f.calls.some((call) => call[0] === 'railway')).toBe(false)
    })
    await withEscolaId(escolaId, () => {
      const f = execution(plan())
      runConfig('check', 'production', f.path, f.exec)
      for (const env of f.railwayEnvs) expect(Object.hasOwn(env, 'ESCOLA_SERVICE_ID')).toBe(false)
    })
  })

  test('o passo de configuração do deploy recebe a variável de repositório do job', () => {
    const workflow = Bun.YAML.parse(read('.github/workflows/ci.yml')) as {
      jobs: {
        'deploy-staging': {
          env: Record<string, string>
          steps: Array<{ name?: string; run?: string; env?: Record<string, string> }>
        }
      }
    }
    const job = workflow.jobs['deploy-staging']
    expect(job.env.ESCOLA_SERVICE_ID).toBe(`\${{ vars.RAILWAY_ESCOLA_SERVICE_ID }}`)
    const apply = job.steps.find((step) => step.run?.includes('railway-config.mjs apply staging'))
    expect(apply?.run).toContain('railway-config.mjs plan staging')
    expect(Object.hasOwn(apply?.env ?? {}, 'ESCOLA_SERVICE_ID')).toBe(false)
    // A guarda do autodeploy roda antes da configuração, com o mesmo ambiente do job.
    const guard = job.steps.findIndex((step) =>
      step.run?.includes('staging-native-autodeploy-guard.mjs'),
    )
    expect(guard).toBeGreaterThanOrEqual(0)
    expect(guard).toBeLessThan(job.steps.indexOf(apply as (typeof job.steps)[number]))
  })

  test('a definição mora em staging-services, com o Dockerfile e o healthcheck do app', () => {
    expect(readdirSync(new URL('../../.railway/services/', import.meta.url))).not.toContain(
      'escola.json',
    )
    expect(PRODUCTION_APPLICATION_NAMES).not.toContain('escola')
    const escola = JSON.parse(read('.railway/staging-services/escola.json')) as {
      build: { builder: string; dockerfilePath: string; watchPatterns: string[] }
      deploy: { healthcheckPath: string; restartPolicyMaxRetries: number }
    }
    expect(escola.build.builder).toBe('DOCKERFILE')
    expect(escola.build.dockerfilePath).toBe('packages/escola/Dockerfile')
    expect(escola.deploy).toEqual({ healthcheckPath: '/api/healthz', restartPolicyMaxRetries: 3 })
    // O Escola compila o mesmo grafo do member-shell que o Família: os mesmos caminhos vigiados.
    const familia = JSON.parse(read('.railway/services/community.json')) as {
      build: { watchPatterns: string[] }
    }
    expect(escola.build.watchPatterns).toEqual(
      familia.build.watchPatterns.map((pattern) =>
        pattern === '/packages/familia/**' ? '/packages/escola/**' : pattern,
      ),
    )
    expect(read('packages/escola/Dockerfile')).toContain('cd packages/escola && npm run build')
    expect(read('packages/escola/src/app/api/healthz/route.ts')).toContain('shell.routes.healthz')
  })

  test('as variáveis do Escola ficam só no staging', () => {
    const source = read('.railway/variables.ts')
    const common = source.slice(0, source.indexOf('const extra:'))
    const declaration = common.match(/ {2}escola: \[([\s\S]*?)\n {2}\]/)
    expect(declaration).not.toBeNull()
    for (const key of [
      'GATEWAY_URL',
      'JWT_AUDIENCE',
      'JWT_ISSUER',
      'JWT_JWKS_URL',
      'MEMBER_SHELL_HMAC_SECRET',
      'NODE_ENV',
      'PORT',
    ])
      expect(declaration?.[1]).toContain(`'${key}'`)
    // Lote F: com o `/bilhete` do Família, a `FAMILIA_URL` (o QR do bilhete) entra na lista.
    expect(declaration?.[1]).toContain(`'FAMILIA_URL'`)
    const production = source.slice(source.indexOf('  production: {'))
    expect(production).not.toMatch(/\bescola:/)
    // A4: a aula da professora usa as rotas de aula do member-shell (R2 e runtimes do Estúdio) e,
    // só no staging, a casca da prévia do Clássico, como o `community`. Revisão da A4: a
    // `APP_PUBLIC_URL` (a base do QR do certificado, a do Família que serve `/validar`); a voz do
    // Zappy e os exemplos grandes saíram com as rotas do Estúdio livre.
    for (const key of [
      'R2_PRIVATE_BUCKET',
      'R2_UGC_BUCKET',
      'STUDIO_PRO_RUNTIME_URL',
      'STUDIO_PYTHON_RUNTIME_URL',
      'APP_PUBLIC_URL',
    ])
      expect(declaration?.[1]).toContain(`'${key}'`)
    for (const key of ['ELEVENLABS_API_KEY', 'ELEVENLABS_VOICE_ID', 'STUDIO_EXAMPLES_ORIGIN'])
      expect(declaration?.[1]).not.toContain(`'${key}'`)
    const staging = source.slice(source.indexOf('  staging: {'), source.indexOf('  production: {'))
    expect(staging).toContain("    escola: ['STUDIO_CLASSIC_SHELL_ENABLED'],")
  })
})

describe('serviço Multiplayer só no staging, atrás do portão (lote 6.1)', () => {
  const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
  const multiplayerBuild = {
    ...build,
    address: 'service.multiplayer',
    after: { builder: 'DOCKERFILE', dockerfilePath: 'packages/multiplayer/Dockerfile' },
  }
  const stagingPlan = (changes: unknown[]) => ({
    ...plan(changes),
    environmentId: railwayEnvironments.staging,
  })
  const multiplayerId = '5c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f'
  type Resource = {
    type?: string
    name: string
    build?: unknown
    deploy?: unknown
    replicas?: unknown
    env?: Record<string, unknown>
    region?: string
  }
  async function servicesOf(environment: 'staging' | 'production', id: string | undefined) {
    return (await resourcesOf(environment, id)).filter((resource) => resource.type === 'service')
  }
  test('produção só inclui os quatro serviços provisionados com o portão próprio, sem o palco', async () => {
    const previous = process.env.PRODUCTION_PLATFORM_ID
    try {
      process.env.PRODUCTION_PLATFORM_ID = 'invalido'
      await expect(resourcesOf('production', undefined)).rejects.toThrow('Plataforma')
      process.env.PRODUCTION_PLATFORM_ID = 'b17a9c56-af5d-47d6-b931-b68270c9fd16'
      const resources = await resourcesOf('production', undefined)
      for (const name of ['escola', 'institutions', 'ai', 'multiplayer']) {
        expect(resources.find((r) => r.name === name)?.source).toEqual({
          type: 'github',
          repo: 'informach/sistema-zero',
        })
      }
      expect(resources.find((r) => r.name === 'palco-gravacao')).toBeUndefined()
      expect(resources.find((r) => r.name === 'redis-multiplayer')?.type).toBe('redis')
      const keysFor = (name: string) =>
        Object.keys(resources.find((r) => r.name === name)?.env ?? {})
      expect(keysFor('api-gateway')).toContain('MULTIPLAYER_SOCKET_TICKET_KEYS')
      expect(keysFor('members')).toContain('MEMBERS_COMMERCE_DELIVERY_TOKEN')
      expect(keysFor('funnel')).toContain('FAMILY_COMMERCE_ENABLED')
      expect(keysFor('messaging')).not.toContain('WA_TEST_RECIPIENT')
      expect(keysFor('admin')).not.toContain('COURSE_PUBLICATION_SOURCE_TOKEN')
      expect(resources.find((r) => r.name === 'multiplayer')?.replicas).toEqual({ 'us-west2': 2 })
      expect(Object.keys(resources.find((r) => r.name === 'institutions')?.env ?? {})).toContain(
        'ESCOLA_URL',
      )
    } finally {
      if (previous === undefined) delete process.env.PRODUCTION_PLATFORM_ID
      else process.env.PRODUCTION_PLATFORM_ID = previous
    }
  })
  async function resourcesOf(environment: 'staging' | 'production', id: string | undefined) {
    // Só a fronteira do SDK é trocada: a definição real lê as pastas e as listas reais.
    mock.module('railway/iac', () => ({
      defineRailway: (factory: unknown) => factory,
      service: (name: string, config: object) => ({ type: 'service', name, ...config }),
      github: (repo: string, options: object) => ({ type: 'github', repo, ...options }),
      image: (reference: string) => ({ type: 'image', reference }),
      postgres: (name: string, config: object) => ({ type: 'postgres', name, ...config }),
      redis: (name: string, config: object) => ({ type: 'redis', name, ...config }),
      project: (name: string, config: object) => ({ name, ...config }),
      volume: (name: string, config: object) => ({ type: 'volume', name, ...config }),
      preserve: () => ({ preserve: true }),
    }))
    const { default: define } = (await import('../../.railway/railway.ts')) as unknown as {
      default: (context: object) => { resources: Resource[] }
    }
    const previous = process.env.MULTIPLAYER_SERVICE_ID
    if (id === undefined) delete process.env.MULTIPLAYER_SERVICE_ID
    else process.env.MULTIPLAYER_SERVICE_ID = id
    try {
      return define({
        projectId: '415d5a1c-5f75-432c-8445-b395d0977ce3',
        environment,
        environmentId: railwayEnvironments[environment],
      }).resources
    } finally {
      if (previous === undefined) delete process.env.MULTIPLAYER_SERVICE_ID
      else process.env.MULTIPLAYER_SERVICE_ID = previous
    }
  }

  test('sobreposição e drenagem de Kids e Família ficam restritas ao staging', async () => {
    const staging = await servicesOf('staging', undefined)
    const production = await servicesOf('production', undefined)
    for (const name of [
      'api-gateway',
      'auth',
      'members',
      'funnel',
      'community',
      'community-kids',
    ]) {
      const original = JSON.parse(read(`.railway/services/${name}.json`)).deploy
      expect(production.find((s) => s.name === name)?.deploy).toEqual(original)
      expect(staging.find((s) => s.name === name)?.deploy).toEqual({
        ...original,
        overlapSeconds: 30,
        drainingSeconds: 60,
      })
    }
  })

  test('o gate atualiza build e deploy do serviço existente, mas nunca o cria', () => {
    expect(validatePinnedPlan(stagingPlan([multiplayerBuild]), 'staging', tree)).toBe(1)
    expect(() =>
      validatePinnedPlan(
        stagingPlan([{ ...multiplayerBuild, kind: 'resource.create' }]),
        'staging',
        tree,
      ),
    ).toThrow('escopo')
  })

  test('sem o id a IaC não declara o Multiplayer; com o id declara o build e o deploy da definição', async () => {
    for (const id of [undefined, ''])
      expect((await servicesOf('staging', id)).map((item) => item.name)).not.toContain(
        'multiplayer',
      )
    const declared = (await servicesOf('staging', multiplayerId)).find(
      (item) => item.name === 'multiplayer',
    )
    const definition = JSON.parse(read('.railway/staging-services/multiplayer.json')) as {
      build: unknown
      deploy: unknown
    }
    expect(declared?.build).toEqual(definition.build)
    expect(declared?.deploy).toEqual(definition.deploy)
    expect((await servicesOf('production', multiplayerId)).map((item) => item.name)).not.toContain(
      'multiplayer',
    )
    await expect(servicesOf('staging', 'nao-e-uuid')).rejects.toThrow(
      'RAILWAY_MULTIPLAYER_SERVICE_ID',
    )
  })

  test('a definição migra antes de subir, confere o banco na saúde e as variáveis ficam só no staging', () => {
    const definition = JSON.parse(read('.railway/staging-services/multiplayer.json')) as {
      deploy: { preDeployCommand: string[]; healthcheckPath: string }
    }
    expect(definition.deploy.preDeployCommand).toEqual([
      'bun run --filter @sistemazero/multiplayer db:migrate',
    ])
    expect(definition.deploy.healthcheckPath).toBe('/readyz')
    const source = read('.railway/variables.ts')
    const common = source.slice(0, source.indexOf('const extra:'))
    const declaration = common.match(/ {2}multiplayer: \[([\s\S]*?)\n {2}\]/)
    for (const key of ['MP_DATABASE_URL', 'INTERNAL_API_TOKEN', 'APP_ENV', 'NODE_ENV', 'PORT'])
      expect(declaration?.[1]).toContain(`'${key}'`)
    expect(declaration?.[1]).not.toContain(`'DATABASE_URL'`)
    expect(source.slice(source.indexOf('  production: {'))).not.toMatch(/\bmultiplayer:/)
  })

  // Lote 6.3 (MP-20): a borda do Multiplayer no api-gateway só existe com o serviço. As três
  // variáveis entram na IaC do api-gateway junto com o portão; sem o id, nada muda no plano.
  const gatewayMultiplayer = [
    'MULTIPLAYER_INTERNAL_TOKEN',
    'MULTIPLAYER_SOCKET_ORIGINS',
    // MP-59: o anel com `kid` do bilhete do socket.
    'MULTIPLAYER_SOCKET_TICKET_KEYS',
    'MULTIPLAYER_URL',
  ]
  test('6.3: as variáveis da borda do Multiplayer só entram no api-gateway com o portão aberto', async () => {
    const envOf = async (environment: 'staging' | 'production', id: string | undefined) =>
      Object.keys(
        (await servicesOf(environment, id)).find((item) => item.name === 'api-gateway')?.env ?? {},
      )
    for (const id of [undefined, '']) {
      const env = await envOf('staging', id)
      for (const name of gatewayMultiplayer) expect(env).not.toContain(name)
    }
    const opened = await envOf('staging', multiplayerId)
    for (const name of gatewayMultiplayer) expect(opened).toContain(name)
    const production = await envOf('production', multiplayerId)
    for (const name of gatewayMultiplayer) expect(production).not.toContain(name)
    const { gatedStagingVariables } = await import('../../.railway/staging-gates.mjs')
    expect(
      gatedStagingVariables('api-gateway', { MULTIPLAYER_SERVICE_ID: multiplayerId }).sort(),
    ).toEqual(gatewayMultiplayer)
    expect(gatedStagingVariables('api-gateway', { MULTIPLAYER_SERVICE_ID: '' })).toEqual([])
  })

  // Etapa 6.4: o endereço público do socket nos apps que hospedam o Estúdio (Kids e Família, o
  // serviço `community`) e a base das cópias seladas no serviço. Só com o portão aberto.
  test('6.4: o socket nos apps do Estúdio só com o portão; a base das cópias no serviço', async () => {
    const envOf = async (
      environment: 'staging' | 'production',
      id: string | undefined,
      name: string,
    ) =>
      Object.keys((await servicesOf(environment, id)).find((item) => item.name === name)?.env ?? {})
    for (const app of ['community-kids', 'community']) {
      for (const id of [undefined, ''])
        expect(await envOf('staging', id, app)).not.toContain('MULTIPLAYER_SOCKET_URL')
      expect(await envOf('staging', multiplayerId, app)).toContain('MULTIPLAYER_SOCKET_URL')
      expect(await envOf('production', multiplayerId, app)).not.toContain('MULTIPLAYER_SOCKET_URL')
    }
    expect(await envOf('staging', multiplayerId, 'multiplayer')).toContain(
      'MP_SAVED_PROJECT_STORAGE_BASE_URL',
    )
    const { gatedStagingVariables } = await import('../../.railway/staging-gates.mjs')
    for (const app of ['community-kids', 'community'])
      expect(gatedStagingVariables(app, { MULTIPLAYER_SERVICE_ID: multiplayerId })).toEqual([
        'MULTIPLAYER_SOCKET_URL',
      ])
  })

  // Etapa 6.5: o bucket privado dos checkpoints, a credencial e o anel de chaves do diário, só no
  // serviço do staging (atrás do portão) e nunca em produção.
  test('6.5: as variáveis da retomada só no serviço Multiplayer do staging', async () => {
    const retomada = [
      'MP_CHECKPOINT_R2_BUCKET',
      'MP_JOURNAL_KEYS',
      'R2_ACCESS_KEY_ID',
      'R2_ACCOUNT_ID',
      'R2_SECRET_ACCESS_KEY',
    ]
    const multiplayer = (await servicesOf('staging', multiplayerId)).find(
      (item) => item.name === 'multiplayer',
    )
    for (const name of retomada) expect(Object.keys(multiplayer?.env ?? {})).toContain(name)
    for (const id of [undefined, ''])
      expect((await servicesOf('staging', id)).some((item) => item.name === 'multiplayer')).toBe(
        false,
      )
    expect(
      (await servicesOf('production', multiplayerId)).some((item) => item.name === 'multiplayer'),
    ).toBe(false)
  })

  // Mundo 3D na sala online (23/12/2026): o studio-runtime e o segredo próprio da foto do mundo,
  // só no serviço do staging (atrás do portão) e nunca em produção.
  test('Mundo 3D: o studio-runtime e o segredo da foto só no serviço Multiplayer do staging', async () => {
    const multiplayer = (await servicesOf('staging', multiplayerId)).find(
      (item) => item.name === 'multiplayer',
    )
    for (const name of ['MP_WORLD_MAP_RUNTIME_URL', 'MP_WORLD_MAP_SECRET'])
      expect(Object.keys(multiplayer?.env ?? {})).toContain(name)
    expect(
      (await servicesOf('production', multiplayerId)).some((item) => item.name === 'multiplayer'),
    ).toBe(false)
  })

  // Multiplayer na escola (23/12/2026): o par privado entre o serviço de salas e o serviço das
  // escolas (o endereço de cada lado e o mesmo token), só no staging.
  test('Multiplayer na escola: o par serviço de salas e serviço das escolas só no staging', async () => {
    const staging = await servicesOf('staging', multiplayerId)
    const multiplayer = staging.find((item) => item.name === 'multiplayer')
    for (const name of ['MP_INSTITUTIONS_URL', 'MP_SCHOOL_TOKEN'])
      expect(Object.keys(multiplayer?.env ?? {})).toContain(name)
    const institutions = staging.find((item) => item.name === 'institutions')
    for (const name of ['MULTIPLAYER_SCHOOL_URL', 'MULTIPLAYER_SCHOOL_TOKEN'])
      expect(Object.keys(institutions?.env ?? {})).toContain(name)
    const production = await servicesOf('production', multiplayerId)
    expect(production.some((item) => item.name === 'multiplayer')).toBe(false)
    expect(production.some((item) => item.name === 'institutions')).toBe(false)
  })

  // Etapa 6.6 (MP-24): duas réplicas com drenagem, o Redis da presença e as variáveis dos nós, tudo
  // só no staging e só com o portão aberto.
  test('6.6: réplicas, drenagem, Redis e variáveis dos nós só com o portão, nunca em produção', async () => {
    const opened = await resourcesOf('staging', multiplayerId)
    const multiplayer = opened.find((item) => item.name === 'multiplayer')
    expect(multiplayer?.replicas).toEqual({ 'us-west2': 2 })
    const deploy = multiplayer?.deploy as {
      healthcheckPath: string
      drainingSeconds: number
      overlapSeconds: number
    }
    expect(deploy.healthcheckPath).toBe('/readyz')
    // A drenagem (MP_DRAIN_GRACE_MS, 20 s por padrão) cabe antes do SIGKILL do Railway.
    expect(deploy.drainingSeconds).toBeGreaterThanOrEqual(45)
    expect(deploy.overlapSeconds).toBeGreaterThan(0)
    for (const name of ['MP_NODE_ADDRESS', 'MP_NODE_REGISTRY_KEY', 'MP_REDIS_URL'])
      expect(Object.keys(multiplayer?.env ?? {})).toContain(name)
    expect(opened.filter((item) => item.type === 'redis')).toEqual([
      { type: 'redis', name: 'redis-multiplayer', region: 'us-west2' },
    ])
    // Os outros serviços continuam com uma réplica.
    expect(opened.find((item) => item.name === 'api-gateway')?.replicas).toEqual({
      'us-west2': 1,
    })
    for (const id of [undefined, ''])
      expect((await resourcesOf('staging', id)).some((item) => item.type === 'redis')).toBe(false)
    expect(
      (await resourcesOf('production', multiplayerId)).some((item) => item.type === 'redis'),
    ).toBe(false)
  })
})

describe('funções de QA fora da IaC', () => {
  const qa = ['qa-retencao-6ce6dc', 'kids-qa-perfis-temporarios'].map((name) => ({
    address: `service.${name}`,
    kind: 'resource.delete',
    severity: 'destructive',
  }))
  const fixture = (changes: unknown[]) => ({
    ...plan(changes),
    environmentId: railwayEnvironments.staging,
    destructive: true,
  })
  test('somente leitura e nova consulta, inclusive com claim. O validador de apply continua recusando', () => {
    const original = { ...fixture(qa), claim: true }
    expect(() => validatePinnedPlan(original, 'staging', tree)).toThrow()
    expect(buildPathsPatch(original, {}, tree)).toEqual({ services: {} })
    expect(launchCommandsPatch(original, {}, tree)).toEqual({ services: {} })
    const f = execution(original)
    const exec = (cmd: string, args: string[]) => {
      if (cmd === 'railway' && args[1] === 'plan' && args[2] === '--out') {
        writeFileSync(args[3]!, JSON.stringify(original))
        return ''
      }
      return f.exec(cmd, args)
    }
    runConfig('apply', 'staging', f.path, exec)
    expect(f.calls.some((c) => c.includes('apply'))).toBe(false)
  })
  test('recusa divergência na segunda consulta', () => {
    const f = execution(fixture(qa))
    expect(() =>
      runConfig('apply', 'staging', f.path, (cmd: string, args: string[]) => {
        if (cmd === 'railway' && args[1] === 'plan' && args[2] === '--out') {
          writeFileSync(args[3]!, JSON.stringify(fixture([build])))
          return ''
        }
        return f.exec(cmd, args)
      }),
    ).toThrow('Divergência')
  })
  test('plano misto, outra exclusão, repetição, partial e produção são recusados', () => {
    for (const candidate of [
      fixture([...qa, build]),
      fixture([qa[0], build]),
      fixture([{ ...qa[0], address: 'service.auth' }]),
      fixture([qa[0], qa[0]]),
      { ...fixture(qa), changeSet: { changes: qa, partial: true } },
    ]) {
      const f = execution(candidate)
      expect(() => runConfig('apply', 'staging', f.path, f.exec)).toThrow()
      expect(f.calls.some((c) => c.includes('apply'))).toBe(false)
    }
    const f = execution({ ...plan(qa), destructive: true })
    expect(() => runConfig('apply', 'production', f.path, f.exec)).toThrow()
  })
})
