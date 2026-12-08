import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { stagingJourney } from '../release/kids-journey-bootstrap.mjs'
import {
  requireStagingNativeDisabled,
  stagingIacDefinitions,
  stagingNativeServiceIds,
} from './staging-native-autodeploy-guard.mjs'

const ids = ['1', '2', '3', '4', '5', '6'].map(
  (digit) =>
    `${digit.repeat(8)}-${digit.repeat(4)}-4${digit.repeat(3)}-8${digit.repeat(3)}-${digit.repeat(12)}`,
)
const services = {
  'api-gateway': ids[0]!,
  auth: ids[1]!,
  members: ids[2]!,
  institutions: ids[3]!,
  catalog: ids[4]!,
}
const token = 'synthetic-private-account-token'
const input = {
  projectId: stagingJourney.project,
  environmentId: stagingJourney.environment,
  services,
  token,
}
const disabled = () =>
  Response.json({ data: { serviceInstanceAutoDeployStatus: { enabled: false } } })

function fixture(reply: (serviceId: string) => Response | Error = disabled) {
  let elapsed = 0
  const calls: Array<{ query: string; variables: Record<string, string> }> = []
  const logs: unknown[] = []
  const options = {
    now: () => elapsed,
    sleep: async (ms: number) => {
      elapsed += ms
    },
    log: (event: unknown) => logs.push(event),
    fetch: async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body))
      calls.push(body)
      const response = reply(body.variables.s)
      if (response instanceof Error) throw response
      return response
    },
  }
  return {
    calls,
    logs,
    options,
    run: (context: unknown = input) => requireStagingNativeDisabled(context, options),
    advance: (ms: number) => {
      elapsed += ms
    },
    elapsed: () => elapsed,
  }
}

test('consulta todos os serviços configurados, inclusive os fora da seleção da onda, somente por query', async () => {
  const qa = fixture()
  expect(await qa.run()).toEqual({ checked: 5 })
  expect(qa.calls.map((call) => call.variables.s)).toEqual(Object.values(services))
  for (const call of qa.calls) {
    expect(call.query.startsWith('query(')).toBe(true)
    expect(call.query).toContain('serviceInstanceAutoDeployStatus')
    expect(call.query).not.toMatch(/mutation|serviceInstanceDeploy|checkSuites|source\s*\{/)
    expect(call.variables).toMatchObject({
      p: stagingJourney.project,
      e: stagingJourney.environment,
    })
  }
})

test.each([
  true,
  null,
  undefined,
  'false',
  0,
])('enabled=%s não permite seguir, mesmo com checkSuites=false', async (enabled) => {
  const qa = fixture((id) =>
    id === services.institutions
      ? Response.json({
          data: { serviceInstanceAutoDeployStatus: { enabled }, source: { checkSuites: false } },
        })
      : disabled(),
  )
  await expect(qa.run()).rejects.toThrow('toggle-ativo-ou-desconhecido')
  expect(qa.calls.at(-1)?.variables.s).toBe(services.institutions)
  expect(qa.calls).toHaveLength(4)
})

test.each([
  null,
  {},
  { unexpected: false },
])('status ausente ou malformado bloqueia a onda', async (status) => {
  const qa = fixture(() => Response.json({ data: { serviceInstanceAutoDeployStatus: status } }))
  await expect(qa.run()).rejects.toThrow('toggle-ativo-ou-desconhecido')
  expect(qa.calls).toHaveLength(1)
})

test('GraphQL com erro e dado parcial, autorização e rede nunca são aprovação nem vazam corpo/token', async () => {
  for (const reply of [
    () =>
      Response.json({
        data: { serviceInstanceAutoDeployStatus: { enabled: false } },
        errors: [{ message: token }],
      }),
    () => new Response(token, { status: 401 }),
    () => new Error(token),
  ]) {
    const qa = fixture(reply)
    let failure: unknown
    try {
      await qa.run()
    } catch (error) {
      failure = error
    }
    expect(failure instanceof Error && failure.message.includes('consulta-falhou')).toBe(true)
    expect(String(failure) + JSON.stringify(qa.logs)).not.toContain(token)
    expect(qa.calls.every((call) => call.query.startsWith('query('))).toBe(true)
  }
})

test('o limite de60s é compartilhado por todos os serviços, sem reiniciar por consulta', async () => {
  const qa = fixture(() => {
    qa.advance(20_000)
    return disabled()
  })
  await expect(qa.run()).rejects.toThrow('consulta-falhou')
  expect(qa.elapsed()).toBe(60_000)
  expect(qa.calls).toHaveLength(3)
})

test('Retry-After maior que o prazo aborta em60s sem repetir cedo ou consultar outro serviço', async () => {
  const qa = fixture(() => new Response('', { status: 429, headers: { 'retry-after': '90' } }))
  await expect(qa.run()).rejects.toThrow('consulta-falhou')
  expect(qa.elapsed()).toBe(60_000)
  expect(qa.calls).toHaveLength(1)
})

test('produção, inventário vazio, ausência de Institutions e IDs repetidos recusam antes da rede', async () => {
  const { institutions: _id, ...withoutInstitutions } = services
  for (const context of [
    { ...input, environmentId: '19c212a5-85c0-493c-9630-a7a0569e8412' },
    { ...input, projectId: ids[5]! },
    { ...input, services: {} },
    { ...input, services: withoutInstitutions },
    { ...input, services: { ...services, institutions: services.auth } },
    { ...input, token: '' },
  ]) {
    const qa = fixture()
    await expect(qa.run(context)).rejects.toThrow('contexto-ou-inventario-invalido')
    expect(qa.calls).toHaveLength(0)
  }
})

test('reutiliza o mapa canônico e as variáveis existentes, incluindo Institutions e opcionais', () => {
  const workflow = readFileSync('.github/workflows/ci.yml', 'utf8')
  const inventory = stagingNativeServiceIds(workflow, {
    INSTITUTIONS_SERVICE_ID: ids[3],
    HELPDESK_SERVICE_ID: ids[5],
  })
  expect(inventory.institutions).toBe(ids[3])
  expect(inventory.helpdesk).toBe(ids[5])
  expect(inventory.auth).toBe(stagingJourney.auth)
  expect(inventory.members).toBe(stagingJourney.members)
  expect(Object.keys(inventory)).toContain('api-gateway')
  expect(() => stagingNativeServiceIds(workflow, {})).toThrow('institutions-ausente')
  expect(() => stagingNativeServiceIds('sem mapa', {})).toThrow('inventario-invalido')
})

test('o app Escola entra no inventário só com a variável, e com um id válido', () => {
  const workflow = readFileSync('.github/workflows/ci.yml', 'utf8')
  const semEscola = stagingNativeServiceIds(workflow, { INSTITUTIONS_SERVICE_ID: ids[3] })
  expect(Object.hasOwn(semEscola, 'escola')).toBe(false)
  const comEscola = stagingNativeServiceIds(workflow, {
    INSTITUTIONS_SERVICE_ID: ids[3],
    ESCOLA_SERVICE_ID: ids[4],
  })
  expect(comEscola.escola).toBe(ids[4])
  expect(() =>
    stagingNativeServiceIds(workflow, {
      INSTITUTIONS_SERVICE_ID: ids[3],
      ESCOLA_SERVICE_ID: 'nao-e-uuid',
    }),
  ).toThrow('escola-invalido')
  // O deploy espelha: o id da variável entra no mapa e o caminho do pacote chama o add_escola.
  expect(workflow).toContain(`ESCOLA_SERVICE_ID: \${{ vars.RAILWAY_ESCOLA_SERVICE_ID }}`)
  expect(workflow).toContain(
    `[ -n "\${ESCOLA_SERVICE_ID:-}" ] && SVC_ID[escola]="$ESCOLA_SERVICE_ID"`,
  )
  expect(workflow).toContain('packages/escola/*) add_escola ;;')
})

test('o Escola segue a IaC: na IaC exige o id (escola-ausente); atrás do portão e sem a variável, fica fora', () => {
  const workflow = readFileSync('.github/workflows/ci.yml', 'utf8')
  const base = { INSTITUTIONS_SERVICE_ID: ids[3] }
  // A árvore real: `escola.json` mora em staging-services, atrás do portão da variável.
  expect(stagingIacDefinitions()).toContain('escola')
  expect(Object.hasOwn(stagingNativeServiceIds(workflow, base), 'escola')).toBe(false)
  expect(
    Object.hasOwn(stagingNativeServiceIds(workflow, { ...base, ESCOLA_SERVICE_ID: '' }), 'escola'),
  ).toBe(false)
  // Definição na IaC sem portão: o `config apply` pode publicá-la, então o toggle precisa ser lido.
  const semPortao = { definitions: ['escola', 'institutions'], gates: {} }
  expect(() => stagingNativeServiceIds(workflow, base, semPortao)).toThrow('escola-ausente')
  expect(
    stagingNativeServiceIds(workflow, { ...base, ESCOLA_SERVICE_ID: ids[4] }, semPortao).escola,
  ).toBe(ids[4])
  // Sem a definição, a variável sozinha ainda põe o serviço na conferência (o mapa da onda o usa).
  const semDefinicao = { definitions: ['institutions'], gates: {} }
  expect(Object.hasOwn(stagingNativeServiceIds(workflow, base, semDefinicao), 'escola')).toBe(false)
  expect(
    stagingNativeServiceIds(workflow, { ...base, ESCOLA_SERVICE_ID: ids[4] }, semDefinicao).escola,
  ).toBe(ids[4])
})

test('CLI em ref de produção falha antes de consultar e sem imprimir segredo', () => {
  const child = spawnSync('node', [resolve('scripts/ci/staging-native-autodeploy-guard.mjs')], {
    encoding: 'utf8',
    timeout: 10_000,
    windowsHide: true,
    env: { ...process.env, GITHUB_REF: 'refs/heads/main', RAILWAY_TOKEN: token },
  })
  expect(child.status).toBe(1)
  expect(child.stderr).toContain('ref-nao-staging')
  expect(child.stdout + child.stderr).not.toContain(token)
})

test('o Multiplayer segue o mesmo portão do Escola: fora sem a variável, conferido com o id', () => {
  const workflow = readFileSync('.github/workflows/ci.yml', 'utf8')
  const base = { INSTITUTIONS_SERVICE_ID: ids[3] }
  expect(stagingIacDefinitions()).toContain('multiplayer')
  expect(Object.hasOwn(stagingNativeServiceIds(workflow, base), 'multiplayer')).toBe(false)
  expect(
    stagingNativeServiceIds(workflow, { ...base, MULTIPLAYER_SERVICE_ID: ids[5] }).multiplayer,
  ).toBe(ids[5])
  expect(() =>
    stagingNativeServiceIds(workflow, { ...base, MULTIPLAYER_SERVICE_ID: 'nao-e-uuid' }),
  ).toThrow('multiplayer-invalido')
  const semPortao = { definitions: ['multiplayer', 'institutions'], gates: {} }
  expect(() => stagingNativeServiceIds(workflow, base, semPortao)).toThrow('multiplayer-ausente')
  // O deploy espelha: o id entra no mapa e o caminho do pacote chama o add_multiplayer.
  expect(workflow).toContain(`MULTIPLAYER_SERVICE_ID: \${{ vars.RAILWAY_MULTIPLAYER_SERVICE_ID }}`)
  expect(workflow).toContain(
    `[ -n "\${MULTIPLAYER_SERVICE_ID:-}" ] && SVC_ID[multiplayer]="$MULTIPLAYER_SERVICE_ID"`,
  )
  expect(workflow).toContain('packages/multiplayer/*) add_multiplayer ;;')
})
