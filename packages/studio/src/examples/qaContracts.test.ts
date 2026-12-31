import { beforeAll, describe, expect, it } from 'bun:test'
import * as Blockly from 'blockly/core'
import { generateProjectFilesWithMap } from '#generators'
import { behaviorStatements, SZIRInputSchema } from '#ir'
import { OFFICIAL_CATALOG } from '#official-extensions'
import 'blockly/blocks'
import { registerExtensionBlocks } from '../blockly/blocks'
import { buildIRFromWorkspace } from '../blockly/buildIR'
import { ensureBlocklyInitialized } from '../blockly/setup'
import { buildKitGroups, buildProjectFromKitEntry, type KitEntry } from '../projects/KitGallery'
import { sanitizeProjectForHost } from '../state/projectValidation'
import {
  EXAMPLE_QA_CONTRACTS,
  EXAMPLE_QA_TIMEOUTS,
  type ExampleQAContract,
  exampleQaTestTimeoutMs,
} from './qaContracts'

function collectTypes(value: unknown, out: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) collectTypes(item, out)
  } else if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (typeof record.type === 'string') out.add(record.type)
    for (const item of Object.values(record)) collectTypes(item, out)
  }
  return out
}

function collectRpgMaps(
  value: unknown,
  created: Set<string> = new Set(),
  referenced: Set<string> = new Set(),
): { created: Set<string>; referenced: Set<string> } {
  if (Array.isArray(value)) {
    for (const item of value) collectRpgMaps(item, created, referenced)
  } else if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (record.type === 'gk:rpgCreateMap' && typeof record.map === 'string') {
      created.add(record.map)
      expect(Array.isArray(record.body) && record.body.length > 0).toBe(true)
    } else if (
      ['gk:rpgOnEnterMap', 'gk:rpgSetStartMap', 'gk:rpgGoMap', 'gk:rpgCreateDoor'].includes(
        String(record.type),
      ) &&
      typeof record.map === 'string'
    ) {
      referenced.add(record.map)
    }
    for (const item of Object.values(record)) collectRpgMaps(item, created, referenced)
  }
  return { created, referenced }
}

type LoadedKitEntry = KitEntry & { ir: NonNullable<KitEntry['ir']> }

const unresolvedCatalogEntries = (await buildKitGroups()).flatMap((group) => group.entries)
const loadedCatalogEntries: LoadedKitEntry[] = await Promise.all(
  unresolvedCatalogEntries.map(async (entry) => {
    if (entry.ir) return entry as LoadedKitEntry
    if (!entry.load) throw new Error(`entrada lazy sem carregador: ${entry.key}`)
    return { ...entry, ...(await entry.load()) } as LoadedKitEntry
  }),
)

function catalogEntries(): LoadedKitEntry[] {
  return loadedCatalogEntries
}

beforeAll(() => {
  ensureBlocklyInitialized()
  for (const extension of OFFICIAL_CATALOG) {
    registerExtensionBlocks(extension.blockly.blocks)
  }
})

describe('contrato transversal dos 205 exemplos da KitGallery', () => {
  it('Duelo starts with the same block identities used after its first hydration', () => {
    const entry = catalogEntries().find((entry) => entry.key === 'game-2d:Duelo de Heróis')!
    const original = structuredClone(entry.ir)
    const project = buildProjectFromKitEntry(entry)
    const workspace = new Blockly.Workspace()
    try {
      Blockly.serialization.workspaces.load(
        project.blocksState as Record<string, unknown>,
        workspace,
      )
      const rebuilt = buildIRFromWorkspace(workspace)
      const generated = generateProjectFilesWithMap({ ir: rebuilt, projectName: project.name })
      expect(generated.files).toEqual(project.files)
      expect(entry.ir).toEqual(original)
    } finally {
      workspace.dispose()
    }
  })
  it('catálogo e contratos têm exatamente as mesmas chaves', () => {
    const catalogKeys = catalogEntries()
      .map((entry) => entry.key)
      .sort()
    const contractKeys = EXAMPLE_QA_CONTRACTS.map((contract) => contract.key).sort()

    expect(catalogKeys).toEqual(contractKeys)
    // 196 desde 07/12/2026; +4 exemplos de estados, contagem e sinais da Cena Viva em 08/12.
    // Mais cinco jogos de treino, com todos os 200 exemplos anteriores preservados.
    expect(catalogKeys).toHaveLength(205)
    expect(new Set(catalogKeys).size).toBe(205)
  })

  it('mantém a classificação acordada: 164 jogos, 29 demos e 12 explorações', () => {
    // 131 até 13/09/2026: "Chuva de números" e "Quiz de números" entraram como JOGOS.
    // 136 até 24/10/2026: "Pega-Estrelas" e "Meu herói do Molda" (Jogo 3D, review 3D lote 7).
    // 138 até 24/10/2026: "Caça às Estrelas" (Mundo 3D, review 3D lote 10).
    // 139 até 24/10/2026: "Arena dos Cristais" e "Herói do Molda" (Jogo 3D Avançado, lote 12).
    // 141 até 24/10/2026: "Noite das Fogueiras" (Jogo 3D Avançado, cobertura total dos blocos).
    // 144 até 22/11/2026: "Mundo das Portas" (o jogo D, exemplo grande do Jogo 2D, lote 9).

    const counts = { game: 0, demo: 0, exploration: 0 }
    for (const contract of EXAMPLE_QA_CONTRACTS) counts[contract.experience] += 1
    // Review 2D: nove receitas básicas e dez avançadas são demonstrações.
    // 155 desde 07/12/2026; +4 criações de estados, contagem e sinais da Cena Viva em 08/12.
    expect(counts).toEqual({ game: 164, demo: 29, exploration: 12 })
  })

  const contractsByKey = new Map<string, ExampleQAContract>(
    EXAMPLE_QA_CONTRACTS.map((contract) => [contract.key, contract]),
  )

  for (const entry of catalogEntries()) {
    // O Ultra serializa 562 KB de blocos; o round-trip real medido leva ~7 s no Windows.
    // A exceção é local para manter a catraca de 5 s nos outros 152 exemplos.
    // ⚠️ 12/08: 10 s não bastavam quando a suíte inteira roda em paralelo (medido de 12 s
    // a 23 s em CI Linux, com a suíte verde) — é espera de agendamento, não regressão.
    // O Reino Zero clássico entrou na exceção pelo mesmo motivo: 32 grades de 15×72.
    // O "Mundo das Portas" (o jogo D) leva 1,75 milhão de caracteres de materiais do Pinta.
    const slowExamples = new Set([
      'core:Reino Zero Ultra (na mão)',
      'game-2d:Reino Zero',
      'game-2d:Mundo das Portas',
    ])
    const timeout = slowExamples.has(entry.key) ? 30_000 : 5_000
    it(
      `${entry.key}: schema, blocos, projeto real, assets e round-trip sem warning`,
      () => {
        const contract = contractsByKey.get(entry.key)
        expect(contract).toBeDefined()
        if (!contract) throw new Error(`exemplo sem contrato: ${entry.key}`)
        expect(entry.name).toBe(contract.name)
        expect(entry.experience).toBe(contract.experience)
        expect(entry.description.trim().length).toBeGreaterThan(0)
        expect(contract.promise.trim().length).toBeGreaterThan(0)
        expect(contract.scenario.trim().length).toBeGreaterThan(0)
        expect(contract.interactions.length).toBeGreaterThan(0)

        expect(SZIRInputSchema.safeParse(entry.ir).success).toBe(true)
        const types = collectTypes(entry.ir)
        expect(types.has('rawJS')).toBe(false)
        expect(types.has('rawHTML')).toBe(false)
        expect(types.has('rawCSS')).toBe(false)

        const statements = behaviorStatements(entry.ir)
        const firstRpgMap = statements.findIndex(
          (statement) => statement.type === 'gk:rpgCreateMap',
        )
        if (firstRpgMap >= 0) {
          const explicitStart = statements.findIndex(
            (statement) => statement.type === 'gk:rpgSetStartMap',
          )
          expect(explicitStart).toBeGreaterThanOrEqual(0)
          expect(explicitStart).toBeLessThan(firstRpgMap)

          const maps = collectRpgMaps(statements)
          for (const referenced of maps.referenced) expect(maps.created.has(referenced)).toBe(true)
        }

        for (const extensionRef of entry.ir.extensions) {
          expect(
            OFFICIAL_CATALOG.some(
              (extension) => extension.manifest.id === extensionRef.extensionId,
            ),
          ).toBe(true)
        }

        const project = buildProjectFromKitEntry(entry)
        // O host precisa aceitar o documento inteiro sem descartar ou reescrever conteúdo.
        expect(sanitizeProjectForHost(project)?.id).toBe(project.id)
        expect(project.name).toBe(entry.name)
        // Each project owns its IDs; all template content remains intact.
        const withoutIds = (value: unknown) =>
          JSON.parse(JSON.stringify(value, (key, item) => (key === '__id' ? undefined : item)))
        expect(project.ir).not.toBe(entry.ir)
        expect(withoutIds(project.ir)).toEqual(withoutIds(entry.ir))
        expect(project.blocksState).toBeDefined()
        expect(project.files['index.html'].length).toBeGreaterThan(0)
        expect(typeof project.files['style.css']).toBe('string')
        expect(project.files['script.js'].length).toBeGreaterThan(0)
        expect(project.installedExtensions.map((extension) => extension.id)).toEqual(
          entry.ir.extensions.map((extension) => extension.extensionId),
        )
        expect(project.assets ?? []).toEqual(entry.assets ? [...entry.assets] : [])

        const warnings: string[] = []
        const originalWarn = console.warn
        console.warn = (...args: unknown[]) => warnings.push(args.map(String).join(' '))
        const workspace = new Blockly.Workspace()
        try {
          Blockly.serialization.workspaces.load(
            project.blocksState as Record<string, unknown>,
            workspace,
          )
          const saved = Blockly.serialization.workspaces.save(workspace)
          const roundTripped = buildIRFromWorkspace(workspace)
          expect(saved).toBeDefined()
          expect(SZIRInputSchema.safeParse(roundTripped).success).toBe(true)
          expect(roundTripped.html).toHaveLength(entry.ir.html.length)
          expect(behaviorStatements(roundTripped)).toHaveLength(behaviorStatements(entry.ir).length)
          const roundTripTypes = collectTypes(roundTripped)
          expect(roundTripTypes.has('rawJS')).toBe(false)
          expect(roundTripTypes.has('rawHTML')).toBe(false)
          expect(roundTripTypes.has('rawCSS')).toBe(false)
        } finally {
          workspace.dispose()
          console.warn = originalWarn
        }
        expect(warnings).toEqual([])

        const assetNames = (project.assets ?? []).map((asset) => asset.name)
        expect(new Set(assetNames).size).toBe(assetNames.length)
        for (const asset of project.assets ?? []) {
          expect(asset.dataUrl.startsWith('data:')).toBe(true)
        }
      },
      timeout,
    )
  }
})

describe('teto de teste dos cartões da KitGallery', () => {
  // ⚠️ A lista é `as const`, então o elemento é um tipo LITERAL e `slowMountMs`
  // só existe em um deles. Ler pela INTERFACE é o que torna a busca válida para
  // o compilador — e mantém o teste sobre os contratos REAIS, não sobre um
  // objeto sintético.
  const contratos: readonly ExampleQAContract[] = EXAMPLE_QA_CONTRACTS
  const comum = contratos.find((contract) => contract.slowMountMs === undefined)
  const lento = contratos.find((contract) => contract.slowMountMs !== undefined)

  it('⭐ o teto CABE as esperas que o harness faz em sequência, com folga para as interações', () => {
    // Este é o caso que o default de 30 s do Playwright NÃO atendia: só a
    // navegação somada ao poll do primeiro quadro já o consumia inteiro, e a
    // montagem ficava sem orçamento. Anti-vácuo: se alguém devolver o teto para
    // perto da soma das esperas, este caso reprova.
    if (!comum) throw new Error('nenhum contrato sem slowMountMs')
    const somaDasEsperas =
      EXAMPLE_QA_TIMEOUTS.navigationMs +
      EXAMPLE_QA_TIMEOUTS.mountMs * 2 +
      EXAMPLE_QA_TIMEOUTS.firstFrameMs

    expect(exampleQaTestTimeoutMs(comum)).toBeGreaterThan(somaDasEsperas)
    expect(exampleQaTestTimeoutMs(comum)).toBeGreaterThan(30_000)
  })

  it('⭐ a folga declarada em slowMountMs passa a ser HONRÁVEL', () => {
    // O "Reino Zero Ultra" declara 45 s de montagem. Com o teto de 30 s do
    // Playwright essa espera era impossível de alcançar — a declaração existia e
    // não valia nada. O teto derivado tem que ser MAIOR que ela.
    if (!lento?.slowMountMs) throw new Error('nenhum contrato declara slowMountMs')
    if (!comum) throw new Error('nenhum contrato sem slowMountMs')

    expect(exampleQaTestTimeoutMs(lento)).toBeGreaterThan(lento.slowMountMs)
    expect(exampleQaTestTimeoutMs(lento)).toBeGreaterThan(exampleQaTestTimeoutMs(comum))
  })
})
