/**
 * Conformância do MOLDA na nuvem ("Guardado na sua conta", 04/09/2026): o union da
 * ferramenta (`creation_tool`) vive espelhado em SEIS lugares fora do members, e um
 * espelho esquecido não quebra nada visível: o BFF/DTO recusa `molda` com 4xx, o item sai
 * da fila e o selo diz "não consegui" para sempre. Aqui cada espelho é lido por TEXTO (o
 * members não é dependência do kids), no molde do `palette-library-conformance`, e o
 * valor de verdade vem do domínio puro do members por caminho relativo.
 */

import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CATALOG_SEED_PRODUCTS } from '../../catalog/scripts/catalog-seed-definitions'
import {
  CREATION_ACCESS_REF,
  CREATION_TOOLS,
  emptyCountByTool,
} from '../../members/src/domain/creations/creation'

const ROOT = join(import.meta.dir, '..', '..')
const read = (relative: string) => readFileSync(join(ROOT, relative), 'utf8')
const MIGRATIONS = 'members/src/infrastructure/persistence/drizzle/migrations'
/** Os literais de um union de tipo (`export type X = 'a' | 'b'`), em uma linha ou quebrado pelo Biome. */
const unionOf = (source: string, name: string) =>
  [
    ...(
      new RegExp(`export type ${name} =([^;]*?)\\n\\n`).exec(`${source}\n\n`)?.[1] ?? ''
    ).matchAll(/'([^']+)'/g),
  ].map((match) => match[1])
/** Os literais de uma lista constante (`export const X = [...] as const`). */
const constListOf = (source: string, name: string) =>
  [
    ...(
      new RegExp(`export const ${name} = \\[([^\\]]*)\\] as const`).exec(source)?.[1] ?? ''
    ).matchAll(/'([^']+)'/g),
  ].map((match) => match[1])
/** Os literais do `z.enum([...])` da ferramenta, em uma linha ou quebrado pelo Biome. */
const toolEnumOf = (source: string) =>
  [...(/const Tool = z\.enum\(\[([^\]]*)\]\)/.exec(source)?.[1] ?? '').matchAll(/'([^']+)'/g)].map(
    (match) => match[1],
  )

describe('a tool `molda` no members (fonte)', () => {
  test('a lista só cresce no FIM (o enum do Postgres) e o Molda exige o produto `molda`', () => {
    // `lesson-*` (10/10/2026): os rascunhos do Estúdio e do Pinta dentro da aula; `lesson-molda`
    // (01/12/2026, migration oficial 0178 sobre main) o do bloco de Molda.
    expect(CREATION_TOOLS).toEqual([
      'studio',
      'pinta',
      'molda',
      'lesson-studio',
      'lesson-pinta',
      'lesson-molda',
      'lesson-pensa',
      'sonora',
    ])
    expect(CREATION_ACCESS_REF.molda).toBe('molda')
    expect(Object.keys(emptyCountByTool())).toEqual([...CREATION_TOOLS])
  })

  test('schema, DTO e migrations oficiais preservam os valores e o journal', () => {
    // O enum mora no próprio arquivo (`creation-tool.schema.ts`), fora do `schema.ts`.
    const schema = read('members/src/infrastructure/persistence/drizzle/creation-tool.schema.ts')
    const enumText = /members\.enum\('creation_tool', \[([^\]]*)\]\)/.exec(schema)?.[1] ?? ''
    // Só os literais: o array pode ter comentário entre os valores.
    expect(
      enumText
        .replace(/\/\/[^\n]*/g, '')
        .split(',')
        .map((v) => v.trim().replace(/'/g, ''))
        .filter(Boolean),
    ).toEqual([...CREATION_TOOLS])
    const dtos = read('members/src/interfaces/http/dtos.ts')
    for (const tool of CREATION_TOOLS) expect(dtos).toContain(`t.Literal('${tool}')`)
    const dosRascunhos = read(`${MIGRATIONS}/0100_lesson_draft_creation_tools.sql`)
    expect(dosRascunhos).toContain(
      `ALTER TYPE "members"."creation_tool" ADD VALUE IF NOT EXISTS 'lesson-studio';`,
    )
    expect(dosRascunhos).toContain(
      `ALTER TYPE "members"."creation_tool" ADD VALUE IF NOT EXISTS 'lesson-pinta';`,
    )
    const doMolda = read(`${MIGRATIONS}/0179_molda_block.sql`)
    expect(doMolda).toContain(
      `ALTER TYPE "members"."creation_tool" ADD VALUE IF NOT EXISTS 'lesson-molda';`,
    )
    expect(doMolda).toContain(
      `ALTER TYPE "members"."lesson_block_kind" ADD VALUE IF NOT EXISTS 'molda';`,
    )
    const files = readdirSync(join(ROOT, MIGRATIONS)).filter((f) => f.endsWith('.sql'))
    const withMolda = files.filter((f) =>
      read(`${MIGRATIONS}/${f}`).includes(
        `ALTER TYPE "members"."creation_tool" ADD VALUE IF NOT EXISTS 'molda';`,
      ),
    )
    expect(withMolda).toEqual(['0072_molda_creation_tool.sql'])
    const journal = JSON.parse(read(`${MIGRATIONS}/meta/_journal.json`)) as {
      entries: Array<{ idx: number; tag: string; when: number }>
    }
    const entry = journal.entries.find((e) => e.tag === '0072_molda_creation_tool')
    expect(entry?.idx).toBe(72)
    // `when` crescente: uma migration abaixo da marca d'água é PULADA em silêncio (03/08).
    const previous = journal.entries.find((e) => e.idx === 71)
    expect((entry?.when ?? 0) > (previous?.when ?? 0)).toBe(true)
    const moldaEntry = journal.entries.find((e) => e.tag === '0179_molda_block')
    const moldaPrevious = journal.entries.find((e) => e.idx === 178)
    expect(moldaEntry?.idx).toBe(179)
    expect((moldaEntry?.when ?? 0) > (moldaPrevious?.when ?? 0)).toBe(true)
  })

  test('cache de posse e contagem por ferramenta são DERIVADOS da lista (nada listado à mão)', () => {
    const cache = read('members/src/application/creations/tool-ownership-cache.ts')
    expect(cache).toContain('for (const tool of CREATION_TOOLS)')
    expect(cache).not.toContain("keyOf(accountId, 'pinta')")
    for (const file of [
      'members/src/infrastructure/persistence/drizzle/creations.repository.ts',
      'members/tests/fakes/creations-in-memory.ts',
    ]) {
      const source = read(file)
      expect(source).toContain('emptyCountByTool()')
      expect(source).not.toContain('{ studio: 0, pinta: 0 }')
    }
    // O DDL do teste de banco nasce com os três E adiciona os valores no banco compartilhado.
    const dbTest = read('members/tests/db/creations.repository.test.ts')
    expect(dbTest).toContain("as enum ('studio', 'pinta', 'molda')")
    for (const tool of ['molda', 'lesson-studio', 'lesson-pinta'])
      expect(dbTest).toContain(`add value if not exists '${tool}'`)
  })
})

describe('os espelhos fora do members', () => {
  test('core (chaves do R2), member-shell (BFF) e kids (fila) conhecem a tool', () => {
    // No core a lista é UMA constante e o tipo sai dela; o members usa essa mesma lista.
    const storageKeys = read('core/src/creations/storage-keys.ts')
    expect(constListOf(storageKeys, 'CREATION_STORAGE_TOOLS')).toEqual([...CREATION_TOOLS])
    expect(storageKeys).toContain(
      'export type CreationStorageTool = (typeof CREATION_STORAGE_TOOLS)[number]',
    )
    expect(read('members/src/domain/creations/creation.ts')).toContain(
      "import { CREATION_STORAGE_TOOLS as CREATION_TOOLS } from '@sistemazero/core/creations'",
    )
    // A interface agrupa as ferramentas livres antes dos rascunhos. O banco mantém a
    // ordem de inclusão, verificada separadamente acima.
    const naInterface = [
      ...CREATION_TOOLS.filter((tool) => !tool.startsWith('lesson-')),
      ...CREATION_TOOLS.filter((tool) => tool.startsWith('lesson-')),
    ]
    // O Pensa da aula só escreve pelo protocolo canônico. A porta legada deve recusá-lo.
    expect(toolEnumOf(read('member-shell/src/routes/creations.ts'))).toEqual(
      naInterface.filter((tool) => tool !== 'lesson-pensa'),
    )
    expect(unionOf(read('member-shell/src/lib/types.ts'), 'CreationToolView')).toEqual(naInterface)
    expect(unionOf(read('member-shell/src/lib/creations-cloud.ts'), 'CreationTool')).toEqual(
      naInterface,
    )
  })

  test('o host do Molda liga a fila com a tool certa, o espelho e o selo; rota, proxy e prefixo embarcado', () => {
    const client = read('member-shell/src/components/creator/molda-client.tsx')
    expect(client).toContain("tool: 'molda'")
    expect(client).toContain('createCloudMirroredMoldaPersistence(')
    // O selo mora na barra do Molda (lote 6b): o host só manda os DADOS pelo Provider do
    // próprio pacote, e a região viva fica do lado de fora, sempre montada.
    // Só a página adulta envia a moldura. No Kids o host mantém o padrão sem ela.
    // Na Família o cabeçalho da página leva a seta, e o host esconde a dele (`hostBack={false}`).
    expect(client).toContain('frame = null')
    expect(client).toContain('hostBack = true')
    expect(client).toMatch(
      /useHostChrome\(\{\s*cloud,\s*syncing,\s*askHelp,\s*frame,\s*hostBack,?\s*\}\)/,
    )
    expect(client).toContain('<mod.MoldaHostChromeProvider value={hostChrome}>')
    expect(client).toContain('<HostChromeAnnouncer text={announcement} />')
    expect(client).not.toContain('CloudSaveBadge')
    expect(client).toContain('cloud.flush({ timeoutMs: 5000 })')
    expect(client).toContain('isAssetOpen: m.isMoldaAssetOpen')
    const wrapper = read('member-shell/src/lib/molda-cloud-persistence.ts')
    expect(wrapper).toContain('sz:creations-synced:molda:')
    expect(read('community-kids/src/proxy.ts')).toContain("'/molda'")
    expect(read('member-shell/src/lib/embedded-app-path.ts')).toContain("'/molda'")
    expect(CATALOG_SEED_PRODUCTS.find((product) => product.sku === 'molda')).toMatchObject({
      kind: 'tool',
      fulfillment: { accessType: 'community', courseRef: 'molda' },
    })
  })
})

describe('o card do Molda no admin e o read-model de uso (06/09)', () => {
  test('o port do members usa a lista única (CreationTool) e o admin mapeia o sku molda ao cartão', () => {
    const port = read('members/src/domain/ports/tool-usage-repository.port.ts')
    expect(port).toContain('tool: CreationTool')
    // A entrega do Molda também participa; nenhum union fixo pode reduzir a lista canônica.
    expect(port).not.toContain("tool: 'studio' | 'pinta'")
    // O uso por SUJEITO (02/12/2026): o contrato do core tem o cartão do Molda e o leitor do
    // members conta as três ferramentas, nunca uma lista fixa sem ele.
    const usage = read('core/src/learning-identity/tool-usage.ts')
    expect(usage).toMatch(/molda: z\.strictObject\(\{ creations: count, deliveries: count/)
    const reader = read(
      'members/src/infrastructure/persistence/drizzle/admin-subject-tool-usage.reader.ts',
    )
    expect(reader).toContain("const tools = ['pinta', 'studio', 'molda'] as const")
    expect(reader).toContain('creations: counts.molda.creations')
    expect(reader).toContain('deliveries: counts.molda.deliveries')
    const admin = read('admin/src/lib/tool-usage.ts')
    expect(admin).toContain("molda: 'molda'")
    expect(admin).toMatch(/TOOL_CARD_ORDER[\s\S]*'molda'/)
    expect(read('admin/src/components/members/usage-cards.tsx')).toContain('MoldaUsageCard')
  })
})
