import { describe, expect, test } from 'bun:test'
import {
  CRIACOES_CORTE_LATER_COMMANDS,
  CriacoesCorteUsageError,
  formatBytes,
  formatCreationCutInventorySummary,
  parseCriacoesCorteArgs,
} from '../../scripts/lib/criacoes-corte-cli'
import {
  CREATION_CUT_BLOCKERS,
  CREATION_CUT_CANONICAL_TABLES,
  CREATION_CUT_NOTICES,
  CREATION_CUT_V1_TABLES,
  type CreationCutInventory,
  CreationCutInventorySchema,
} from '../../src/domain/creations/creation-cut-inventory'

const URL = 'postgres://u:segredo@127.0.0.1:5432/banco'
const env = { CRIACOES_CORTE_DATABASE_URL: URL }

function usage(work: () => unknown) {
  try {
    work()
    return null
  } catch (error) {
    return error instanceof CriacoesCorteUsageError ? error.message : `outro erro: ${error}`
  }
}

const measured = (rows = 0, extra: Partial<Record<string, number | null>> = {}) => ({
  rows,
  tombstones: null,
  inFlight: null,
  reservedAhead: null,
  storedBytes: null,
  ...extra,
})
const subjectSplit = (learnerProfile = 0, adultAccount = 0) => ({ learnerProfile, adultAccount })

/** Inventário de exemplo, conferido pelo próprio esquema. */
function inventory(): CreationCutInventory {
  return CreationCutInventorySchema.parse({
    version: 'creation-cut-inventory-v1',
    database: 'sistemazero',
    takenAt: '2026-12-07T12:00:00.000000Z',
    source: { mode: 'legacy', version: 0, operationId: null, operations: 0 },
    v1: {
      tables: CREATION_CUT_V1_TABLES.map((table) =>
        table === 'creations'
          ? {
              table,
              kids: measured(3, {
                tombstones: 0,
                inFlight: 1,
                reservedAhead: 1,
                storedBytes: 2048,
              }),
              adult: measured(2, {
                tombstones: 1,
                inFlight: 0,
                reservedAhead: 0,
                storedBytes: 100,
              }),
            }
          : { table, kids: measured(1), adult: measured(0) },
      ),
      historyKeys: { kids: 7, adult: 3 },
    },
    subjects: {
      owners: subjectSplit(6, 2),
      anchored: subjectSplit(1),
      creationsDomainOrigin: subjectSplit(),
      unanchoredWithHistory: subjectSplit(1, 1),
      unanchoredWithoutHistory: subjectSplit(4, 1),
      fenced: subjectSplit(1),
      erased: subjectSplit(1),
      withInFlightReservations: subjectSplit(1),
      conflictingNamespace: subjectSplit(1),
      conflicts: {
        multiple_origins: subjectSplit(1),
        adult_origin_mismatch: subjectSplit(),
        anchor_origin_mismatch: subjectSplit(),
        canonical_profile_mismatch: subjectSplit(),
        journey_account_mismatch: subjectSplit(),
      },
      profiles: {
        schoolOrigin: 0,
        legacyFileWriteOrigin: 6,
        withCanonicalRow: 2,
        withoutCanonicalRow: 4,
        sameUuidAsAdultOwner: 1,
      },
      archivedProfiles: { known: false, decision: 'convert' },
    },
    registry: {
      generations: { adultAccount: 0, familyProfile: 1, institutionalProfile: 1 },
      creationsDomainOrigins: { adultAccount: 0, familyProfile: 0, institutionalProfile: 0 },
      canonicalProfiles: { family: 2, institutional: 1, deleted: 1 },
      profileOrigins: { institutional: 1, legacyFileWrite: 6 },
      erasureFences: 0,
      subjectErasures: { open: 1, completed: 0 },
    },
    canonical: CREATION_CUT_CANONICAL_TABLES.map((table) => ({
      table,
      adultAccount: measured(),
      familyProfile: measured(),
      institutionalProfile: measured(table === 'learning_creations' ? 1 : 0),
    })),
    history: {
      plans: 1,
      items: { kids: 1, adult: 1 },
      decisions: {
        assigned: subjectSplit(1),
        retainedReview: {
          insufficient_provenance: 0,
          conflicting_namespace: 0,
          orphan: 1,
          missing_current_identity: 0,
          unrecognized: 0,
        },
      },
      heads: { assigned: 0, retainedReview: 1 },
      bindings: { nativeReservation: 1, reviewedHistory: 1 },
    },
    cut: {
      cuts: { capturing: 0, captured: 0, manifest_sealed: 0, aborted: 0, activated: 0 },
      open: 0,
      operations: {
        begin: 0,
        capture: 0,
        reconcile: 0,
        seal_manifest: 0,
        abort: 0,
        import_admission: 0,
        import_commit: 0,
        activate: 0,
      },
      items: {
        revisions: 0,
        current: 0,
        anchored: 0,
        needsResolution: {
          unclassified: 0,
          retained_review: 0,
          generation_unclassified: 0,
          binding_unproven: 0,
          origin_unproven: 0,
        },
      },
      importObjects: { planned: 0, measured: 0 },
    },
    blockers: Object.entries(CREATION_CUT_BLOCKERS).map(([code, label]) => ({
      code,
      label,
      count: code === 'in_flight_reservations' ? 1 : code === 'unanchored_history' ? 2 : 0,
    })),
    notices: Object.entries(CREATION_CUT_NOTICES).map(([code, label]) => ({
      code,
      label,
      count: code === 'fenced_subjects' ? 1 : 0,
    })),
    blocked: true,
  })
}

describe('criacoes-corte.ts: argumentos', () => {
  test('inventory com a URL explícita e os dois arquivos', () => {
    expect(
      parseCriacoesCorteArgs(['inventory', '--json', 'a.json', '--lista', 'b.json'], env),
    ).toEqual({ command: 'inventory', databaseUrl: URL, json: 'a.json', list: 'b.json' })
    expect(parseCriacoesCorteArgs(['inventory'], env)).toEqual({
      command: 'inventory',
      databaseUrl: URL,
      json: null,
      list: null,
    })
    expect(parseCriacoesCorteArgs(['--help'], {})).toEqual({ command: 'help' })
  })

  test('recusa sem a URL, com URL que não é PostgreSQL ou vazia', () => {
    expect(usage(() => parseCriacoesCorteArgs(['inventory'], {}))).toContain(
      'Defina CRIACOES_CORTE_DATABASE_URL',
    )
    expect(
      usage(() => parseCriacoesCorteArgs(['inventory'], { CRIACOES_CORTE_DATABASE_URL: '  ' })),
    ).toContain('Defina CRIACOES_CORTE_DATABASE_URL')
    expect(
      usage(() =>
        parseCriacoesCorteArgs(['inventory'], { CRIACOES_CORTE_DATABASE_URL: 'mysql://x/y' }),
      ),
    ).toBe('A URL deve ser PostgreSQL.')
    expect(
      usage(() => parseCriacoesCorteArgs(['inventory'], { CRIACOES_CORTE_DATABASE_URL: 'banco' })),
    ).toBe('CRIACOES_CORTE_DATABASE_URL não é uma URL.')
    // Uma URL de outra variável não serve.
    expect(usage(() => parseCriacoesCorteArgs(['inventory'], { DATABASE_URL: URL }))).toContain(
      'Defina CRIACOES_CORTE_DATABASE_URL',
    )
  })

  test('recusa argumento estranho, repetido, sem valor e o mesmo arquivo nos dois', () => {
    expect(usage(() => parseCriacoesCorteArgs([], env))).toContain('Uso (de packages/members)')
    expect(usage(() => parseCriacoesCorteArgs(['inventario'], env))).toContain(
      'Subcomando desconhecido: inventario',
    )
    expect(usage(() => parseCriacoesCorteArgs(['inventory', '--csv', 'x'], env))).toBe(
      'Argumento inválido: --csv',
    )
    expect(usage(() => parseCriacoesCorteArgs(['inventory', '--json'], env))).toBe(
      'Falta o arquivo de --json.',
    )
    expect(usage(() => parseCriacoesCorteArgs(['inventory', '--json', '--lista', 'x'], env))).toBe(
      'Falta o arquivo de --json.',
    )
    expect(
      usage(() => parseCriacoesCorteArgs(['inventory', '--json', 'a', '--json', 'b'], env)),
    ).toBe('--json repetido.')
    expect(
      usage(() => parseCriacoesCorteArgs(['inventory', '--json', 'a', '--lista', './a'], env)),
    ).toBe('--json e --lista precisam de arquivos diferentes.')
  })

  test('os subcomandos da V3, V4 e V7 ainda não existem e apontam o serviço administrativo', () => {
    for (const command of CRIACOES_CORTE_LATER_COMMANDS)
      expect(usage(() => parseCriacoesCorteArgs([command], env))).toContain(
        'serviço administrativo do Members',
      )
    expect(CRIACOES_CORTE_LATER_COMMANDS).toEqual([
      'qualify',
      'precopy',
      'freeze',
      'capture',
      'classify',
      'import',
      'seal',
      'activate',
    ])
  })
})

describe('criacoes-corte.ts: resumo', () => {
  test('contagens por tabela e por sujeito, bloqueios e avisos, sem ids nem URL', () => {
    const text = formatCreationCutInventorySummary(inventory(), {
      json: 'inventario.json',
      list: null,
    })
    const lines = text.split('\n')
    expect(lines[0]).toBe('Inventário da virada das criações (só leitura, uma fotografia)')
    expect(lines).toContain('Banco: sistemazero · fotografia 2026-12-07T12:00:00.000000Z')
    expect(lines).toContain('Fonte: legacy, versão 0, sem operação · operações de fonte: 0')
    expect(text).toContain(
      'creations                  3 | 2 linhas · lápides 0 | 1 · em voo 1 | 0 · reservado à frente 1 | 0 · bytes 2,0 KB | 100 B',
    )
    expect(text).toContain('creation_inventory_floors  1 | 0 linhas\n')
    expect(text).toContain('Chaves do histórico V1 (unidades da conversão): 7 | 3')
    expect(text).toContain('Sujeitos V1 (perfis | adultos): 6 | 2 · com âncora 1 | 0')
    expect(text).toContain('sem âncora com histórico 1 | 1 · sem âncora e sem histórico 4 | 1')
    expect(text).toContain(
      'perfis arquivados: o Members não sabe (fica no Auth); a decisão é converter',
    )
    expect(text).toContain('Canônico (adulto | família | escola):\n  learning_creations  0 | 0 | 1')
    expect(text).toContain('Bloqueios:\n  - 1 · Reservas V1 em voo (esperar terminar ou vencer)')
    expect(text).toContain('  - 2 · Sujeitos sem âncora e com histórico')
    expect(text).not.toContain('Corte aberto')
    expect(text).toContain('Avisos:\n  - 1 · Sujeitos cercados')
    expect(text).toContain('Objeto inteiro em inventario.json')
    expect(text).not.toContain('Lista por sujeito')
    expect(lines.at(-1)).toBe('Situação: com bloqueios')
    expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/)
    expect(text).not.toContain('segredo')
  })

  test('sem bloqueios, sem canônico e com a lista', () => {
    const base = inventory()
    const clean = CreationCutInventorySchema.parse({
      ...base,
      canonical: base.canonical.map((entry) => ({
        ...entry,
        institutionalProfile: { ...entry.institutionalProfile, rows: 0 },
      })),
      blockers: base.blockers.map((blocker) => ({ ...blocker, count: 0 })),
      notices: base.notices.map((notice) => ({ ...notice, count: 0 })),
      blocked: false,
    })
    const text = formatCreationCutInventorySummary(clean, { json: null, list: 'lista.json' })
    expect(text).toContain('Canônico: nenhuma linha')
    expect(text).toContain('Bloqueios: nenhum')
    expect(text).not.toContain('Avisos:')
    expect(text).toContain('Lista por sujeito em lista.json')
    expect(text.split('\n').at(-1)).toBe('Situação: sem bloqueios')
  })

  test('bytes legíveis com vírgula', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(1023)).toBe('1023 B')
    expect(formatBytes(1536)).toBe('1,5 KB')
    expect(formatBytes(5 * 1024 * 1024)).toBe('5,0 MB')
    expect(formatBytes(3 * 1024 ** 3)).toBe('3,0 GB')
  })
})
