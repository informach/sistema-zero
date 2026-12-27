import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

// O antigo job único `ci` (~70 min em sequência) virou partes `ci-*` paralelas e um agregador
// `ci`. Esta prova trava a divisão: nenhum passo some, se repete ou muda de ambiente, e o check
// obrigatório continua reprovando quando qualquer parte não termina com sucesso.

interface Step {
  name?: string
  uses?: string
  run?: string
  with?: Record<string, unknown>
  env?: Record<string, unknown>
}
interface Job {
  name?: string
  needs?: string | string[]
  if?: string
  'continue-on-error'?: unknown
  services?: Record<string, { ports?: string[] }>
  steps: Step[]
}

const { jobs } = Bun.YAML.parse(readFileSync('.github/workflows/ci.yml', 'utf8')) as {
  jobs: Record<string, Job>
}
/** Os passos do job único, na ordem, gerados dele antes da divisão (passo novo entra aqui). */
const original = (
  JSON.parse(readFileSync('scripts/ci/ci-paralelo-passos.json', 'utf8')) as { passos: string[] }
).passos
const parts = Object.keys(jobs).filter((name) => name.startsWith('ci-'))
const aggregator = jobs.ci!

/** O nome do passo; sem nome, a action (e a versão, no setup-python). */
function stepKey(step: Step) {
  if (step.name) return step.name
  if (step.uses?.startsWith('actions/setup-python@'))
    return `${step.uses} ${String(step.with?.['python-version'])}`
  return String(step.uses)
}
const needsOf = (job: Job) => (job.needs === undefined ? [] : [job.needs].flat())

/** As barreiras do job único, que agora moram no agregador. */
const GATES = [
  'Exigir sucesso de todos os grupos de tipos',
  'Exigir kernel certificado antes de preparar a suíte',
]
const PARTS_GATE = 'Exigir sucesso de todas as partes da suíte'
/** Preparação sem prova: cada parte repete a que os seus passos usam. */
const PREPARATION = new Set([
  'actions/checkout@v5',
  'oven-sh/setup-bun@v2',
  'actions/setup-node@v4',
  'Preparar fontes Ubuntu assinadas antes das instalações',
  'Instalar dependências (lockfile congelado)',
  'actions/setup-python@v5 3.13',
  'actions/setup-python@v5 3.14.2',
  'Preparar navegadores das provas de persistência do Studio',
  'Instalar o compilador confiável para as provas fora da imagem',
  'Preparar o Chromium exato do executor Pro fora da imagem',
  'Preparar os hosts certificados do kernel Multiplayer',
  'actions/download-artifact@v4',
])
const work = original.filter((key) => !GATES.includes(key) && !PREPARATION.has(key))
/**
 * Os passos cujas provas leem o kernel certificado (`.cache/multiplayer-sim`, pelo
 * `scripts/multiplayer/qualified-kernel.ts`, direto ou pelas fixtures de
 * `multiplayer-client/tests/support`). Passo novo que leia o kernel entra aqui.
 */
const KERNEL_CONSUMERS = [
  'Multiplayer (kernel, regras, cliente e paridade)',
  // MP-54: a medição de custo abre o kernel desta revisão nos processos do pool.
  'Multiplayer (medição de capacidade e custo)',
  'Testes do Studio com CPU disponível para os projetos grandes',
]

/** A parte de um passo de prova (cada um mora em exatamente uma). */
function partOf(key: string) {
  const found = parts.filter((part) => jobs[part]!.steps.some((step) => stepKey(step) === key))
  if (found.length !== 1) throw new Error(`${key}: em ${found.length} partes`)
  return found[0]!
}

test('a lista fixada guarda o job único inteiro, sem nomes repetidos', () => {
  // Os 74 passos de 173b6f427c: tirar um da lista e do workflow é remover prova, não reorganizar.
  expect(original.length).toBeGreaterThanOrEqual(74)
  expect(new Set(original).size).toBe(original.length)
  for (const key of [...GATES, ...PREPARATION]) expect(original).toContain(key)
})

test('cada passo de prova do job único roda exatamente uma vez, numa parte ci-*', () => {
  expect(parts.length).toBeGreaterThanOrEqual(5)
  const ran = parts
    .flatMap((part) => jobs[part]!.steps.map(stepKey))
    .filter((key) => !PREPARATION.has(key))
  expect([...ran].sort()).toEqual([...work].sort())
  // A preparação existe onde é usada e nenhuma parte inventa passo fora da lista.
  const prepared = new Set(parts.flatMap((part) => jobs[part]!.steps.map(stepKey)))
  for (const key of PREPARATION) expect(prepared.has(key), key).toBe(true)
  for (const part of parts)
    for (const step of jobs[part]!.steps)
      expect(original, `${part}: ${stepKey(step)}`).toContain(stepKey(step))
  // O agregador só tem barreiras: nenhuma prova ficou nele.
  expect(aggregator.steps.map(stepKey)).toEqual([...GATES, PARTS_GATE])
})

test.each([
  'studio-e2e-chromium',
  'multiplayer-online-browser',
  'multiplayer-python-browser',
])('%s recebe o Pyodide da mesma revisão antes de montar a distribuição', (name) => {
  const sandbox = jobs['ci-sandbox']!
  const browser = jobs[name]!
  expect(needsOf(browser)).toContain('ci-sandbox')
  const artifact = {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: Expressão do GitHub Actions.
    name: 'studio-python-vendor-${{ github.sha }}',
    path: '.cache/studio-python-runtime/vendor',
  }
  const upload = sandbox.steps.find((step) => step.with?.name === artifact.name)
  expect(upload?.uses).toBe('actions/upload-artifact@v4')
  expect(upload?.with).toMatchObject({ ...artifact, 'if-no-files-found': 'error' })
  const download = browser.steps.findIndex((step) => step.with?.name === artifact.name)
  const script =
    name === 'studio-e2e-chromium'
      ? 'playwright.lg04.config.ts'
      : 'multiplayer-python-authoring/release.ts'
  const build = browser.steps.findIndex((step) => step.run?.includes(script))
  expect(download).toBeGreaterThanOrEqual(0)
  expect(build).toBeGreaterThan(download)
  expect(browser.steps[download]!.uses).toBe('actions/download-artifact@v4')
  expect(browser.steps[download]!.with).toMatchObject(artifact)
})

test('as partes não esperam o typecheck; só as que leem o kernel esperam o produtor dele', () => {
  for (const part of parts) {
    const job = jobs[part]!
    expect(job.name).toBe(part)
    expect(needsOf(job)).not.toContain('typecheck')
    expect(job['continue-on-error']).toBeUndefined()
    expect(job.if).toBeUndefined()
  }
  const consumers = new Set(KERNEL_CONSUMERS.map(partOf))
  for (const part of parts) {
    const kernel = jobs[part]!.steps.filter((step) =>
      String(step.with?.name).startsWith('multiplayer-kernel-'),
    )
    if (!consumers.has(part)) {
      expect(needsOf(jobs[part]!), part).toEqual([])
      expect(kernel.length, part).toBe(0)
      continue
    }
    // O artefato desta revisão, no caminho que o `qualified-kernel.ts` lê, antes de quem o lê.
    expect(needsOf(jobs[part]!), part).toEqual(['multiplayer-kernel'])
    expect(kernel.length, part).toBe(1)
    expect(kernel[0]!.uses).toBe('actions/download-artifact@v4')
    expect(kernel[0]!.with).toEqual({
      // biome-ignore lint/suspicious/noTemplateCurlyInString: Exact artifact name for this revision.
      name: 'multiplayer-kernel-${{ github.sha }}',
      path: '.cache/multiplayer-sim',
    })
  }
})

test('o ci obrigatório precisa de todas as partes, do typecheck e do kernel e só passa com todos em success', () => {
  expect(aggregator.name).toBe('ci')
  // biome-ignore lint/suspicious/noTemplateCurlyInString: Exact GitHub Actions expression.
  expect(aggregator.if).toBe('${{ always() }}')
  const needs = needsOf(aggregator)
  expect([...needs].sort()).toEqual(['multiplayer-kernel', 'typecheck', ...parts].sort())
  // Cada necessidade chega a uma barreira pelo próprio resultado.
  const bindings = aggregator.steps.flatMap((step) =>
    Object.entries(step.env ?? {}).map(([variable, value]) => {
      const need = /^\$\{\{ needs\.([a-z0-9-]+)\.result \}\}$/.exec(String(value))?.[1]
      if (!need) throw new Error(`${stepKey(step)}: ${variable} não é o resultado de um need`)
      return { variable, need }
    }),
  )
  expect([...new Set(bindings.map((binding) => binding.need))].sort()).toEqual([...needs].sort())
  // O mesmo shell do GitHub (`bash -e`), passo a passo, parando no primeiro que falhar.
  const shell = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash'
  const passes = (results: Record<string, string>) =>
    aggregator.steps.every((step) => {
      const env: Record<string, string> = { ...process.env } as Record<string, string>
      for (const { variable, need } of bindings) env[variable] = results[need] ?? 'success'
      const child = spawnSync(
        shell,
        ['--noprofile', '--norc', '-eo', 'pipefail', '-c', step.run!],
        {
          env,
          encoding: 'utf8',
          timeout: 5000,
        },
      )
      if (child.error) throw child.error
      return child.status === 0
    })
  expect(passes({})).toBe(true)
  for (const need of needs)
    for (const result of ['failure', 'cancelled', 'skipped', ''])
      expect(passes({ [need]: result }), `${need}=${result}`).toBe(false)
}, 60_000)

// O que um passo usa vem antes dele, na mesma parte: [preparação..., consumidor].
const DATABASE = original.slice(
  original.indexOf('Testes DB fiscal (Postgres real)'),
  original.indexOf('Evidências do Pensa integrado') + 1,
)
const CHAINS: string[][] = [
  // A imagem auditada e construída é a dos objetivos dos kits, do cenário regional e do sandbox Python/3D.
  [
    'Auditar dependências da imagem do Studio Pro',
    'Construir imagem do Studio Pro',
    'Verificar imagem e objetivos dos kits no sandbox sem rede',
    'Compilar o cenário regional Pro sem rede e preservar seu PNG',
  ],
  [
    'Construir imagem do Studio Pro',
    'Restaurar dependências do manifesto do Pyodide',
    'Preparar e verificar biblioteca padrão Python hermética',
    'Compartilhar os arquivos verificados do Pyodide',
    'Provar objetivos Python com programas reais no sandbox sem rede',
    'Provar objetivos Jogo 3D e three.js no sandbox sem rede',
    'Preservar evidências dos objetivos Python e 3D',
  ],
  // O gravador e, depois dele, as suítes dos pacotes com o compilador e os navegadores.
  ['Preparar testes de mídia das oficinas', 'Verificar transporte do runtime do gravador'],
  [
    'Preparar testes de mídia das oficinas',
    'Preparar navegadores das provas de persistência do Studio',
    'Instalar o compilador confiável para as provas fora da imagem',
    'Preparar o Chromium exato do executor Pro fora da imagem',
    'Testes dos pacotes web e serviços',
  ],
  // Os exports dos kits usam o compilador e o Chromium exato do executor Pro.
  [
    'Instalar o compilador confiável para as provas fora da imagem',
    'Preparar o Chromium exato do executor Pro fora da imagem',
    'Verificar fontes, regras e exports dos kits de jogos',
  ],
  // O Estúdio: o Chromium da prova de persistência, o vite do compilador confiável e o kernel
  // certificado (simulador, adaptadores e fixtures de autoria), na ordem do job único.
  [
    'Preparar navegadores das provas de persistência do Studio',
    'Instalar o compilador confiável para as provas fora da imagem',
    'actions/setup-python@v5 3.13',
    'Preparar os hosts certificados do kernel Multiplayer',
    'actions/download-artifact@v4',
    'actions/setup-python@v5 3.14.2',
    'Testes do Studio com CPU disponível para os projetos grandes',
  ],
  // O Pensa integrado abre a mesma revisão do Chromium.
  [
    'Preparar navegadores das provas de persistência do Studio',
    'Pensa integrado com API e PostgreSQL reais',
  ],
  // O Multiplayer: Python 3.13 com os hosts, o artefato desta revisão e as suítes.
  [
    'actions/setup-python@v5 3.13',
    'Preparar os hosts certificados do kernel Multiplayer',
    'actions/download-artifact@v4',
    'Multiplayer (kernel, regras, cliente e paridade)',
  ],
  // MP-54: a medição usa o kernel desta revisão e guarda o JSON bruto logo depois.
  [
    'actions/download-artifact@v4',
    'Multiplayer (medição de capacidade e custo)',
    'Guardar a medição de capacidade e custo do Multiplayer',
  ],
  // Os bancos: compartilhados entre passos e criados logo antes do uso, todos na ordem original.
  DATABASE,
]

test('passos que dependem uns dos outros ficam na mesma parte, na ordem original', () => {
  expect(DATABASE.length).toBeGreaterThan(20)
  for (const chain of CHAINS) {
    const part = partOf(chain.at(-1)!)
    const keys = jobs[part]!.steps.map(stepKey)
    let previous = -1
    for (const key of chain) {
      const index = keys.indexOf(key, previous + 1)
      expect(index, `${part}: ${key}`).toBeGreaterThan(previous)
      previous = index
    }
  }
})

test('cada passo de prova roda com o mesmo Python ativo do job único', () => {
  const active = (keys: string[], until: number) =>
    keys
      .slice(0, until)
      .filter((key) => key.startsWith('actions/setup-python@'))
      .at(-1) ?? 'Python do runner'
  for (const key of work) {
    const keys = jobs[partOf(key)]!.steps.map(stepKey)
    expect(active(keys, keys.indexOf(key)), key).toBe(active(original, original.indexOf(key)))
  }
})

test('os passos com PostgreSQL rodam ao lado do serviço da mesma porta', () => {
  for (const part of parts) {
    const ports = Object.values(jobs[part]!.services ?? {}).flatMap(
      (service) => service.ports ?? [],
    )
    for (const step of jobs[part]!.steps)
      for (const [, port] of JSON.stringify(step).matchAll(/(?::|-p )(15439|15465|55432)\b/g))
        expect(ports, `${part}: ${stepKey(step)}`).toContain(`${port}:5432`)
  }
})
