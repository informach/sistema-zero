import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  CRIACOES_CORTE_LATER_COMMANDS,
  CRIACOES_CORTE_STEP_COMMANDS,
  CRIACOES_CORTE_STEP_CONFIRMATIONS,
  CriacoesCorteUsageError,
  formatBytes,
  formatCreationAnchoringPreviewSummary,
  formatCreationAnchoringResultSummary,
  formatCreationCutInventorySummary,
  parseCriacoesCorteArgs,
} from '../../scripts/lib/criacoes-corte-cli'
import {
  CREATION_CUT_STEP_FILE_VERSION,
  type CreationCutStepFile,
  formatCreationCutStepSummary,
} from '../../scripts/lib/criacoes-corte-steps'
import {
  CREATION_CUT_BLOCKERS,
  CREATION_CUT_CANONICAL_TABLES,
  CREATION_CUT_NOTICES,
  CREATION_CUT_V1_TABLES,
  type CreationCutInventory,
  CreationCutInventorySchema,
} from '../../src/domain/creations/creation-cut-inventory'
import {
  CREATION_ANCHORING_VERSION,
  type CreationAnchoringPreview,
  CreationAnchoringPreviewSchema,
  type CreationAnchoringResult,
  CreationAnchoringResultSchema,
  creationAnchoringOperationId,
} from '../../src/domain/creations/creation-subject-anchoring'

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

  test('lote V7a: seal, activate e deactivate são passos do corte, não mais subcomandos futuros', () => {
    expect(CRIACOES_CORTE_LATER_COMMANDS).toEqual([])
    for (const command of ['seal', 'activate', 'deactivate']) {
      const message = usage(() => parseCriacoesCorteArgs([command], env))
      expect(message).not.toContain('subcomando futuro')
      expect(message).toBe('Use --previa <arquivo> ou --aplicar <arquivo da prévia>.')
    }
    expect(CRIACOES_CORTE_STEP_COMMANDS).toEqual([
      'precopy',
      'freeze',
      'capture',
      'classify',
      'import',
      'abort',
      'unfreeze',
      'seal',
      'activate',
      'deactivate',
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

const operation = randomUUID(),
  operator = randomUUID(),
  session = randomUUID()
const qualifyEnv = {
  DATABASE_URL: 'postgres://u:segredo@127.0.0.1:15491/descartavel',
  AUTH_BASE_URL: 'http://127.0.0.1:4100',
  AUTH_INTERNAL_TOKEN: 'segredo-interno',
  CRIACOES_CORTE_SESSAO: session,
}
const previewArgs = [
  'qualify',
  '--previa',
  'previa.json',
  '--operacao',
  operation,
  '--actor',
  operator,
  '--expect-environment',
  'local',
]
const applyArgs = [
  'qualify',
  '--aplicar',
  'previa.json',
  '--resultado',
  'resultado.json',
  '--operacao',
  operation,
  '--actor',
  operator,
  '--expect-environment',
  'local',
  '--confirmar',
  'ANCORAR',
]

describe('criacoes-corte.ts qualify: argumentos', () => {
  test('prévia e aplicação com as fontes explícitas e os padrões da pausa e da espera', () => {
    expect(parseCriacoesCorteArgs(previewArgs, qualifyEnv)).toEqual({
      command: 'qualify',
      step: 'preview',
      previewFile: 'previa.json',
      operation,
      actor: { userId: operator, sessionId: session },
      environment: 'local',
      databaseUrl: qualifyEnv.DATABASE_URL,
      authBaseUrl: qualifyEnv.AUTH_BASE_URL,
      authInternalToken: qualifyEnv.AUTH_INTERNAL_TOKEN,
    })
    expect(parseCriacoesCorteArgs(applyArgs, qualifyEnv)).toMatchObject({
      step: 'apply',
      previewFile: 'previa.json',
      resultFile: 'resultado.json',
      pauseMs: 200,
      lockTimeoutMs: 300,
    })
    expect(
      parseCriacoesCorteArgs(
        [...applyArgs, '--pausa-ms', '0', '--espera-trava-ms', '150'],
        qualifyEnv,
      ),
    ).toMatchObject({ pauseMs: 0, lockTimeoutMs: 150 })
  })

  test('recusas: passo, fontes, sessão, operação, operador, confirmação e números', () => {
    expect(usage(() => parseCriacoesCorteArgs(['qualify'], qualifyEnv))).toBe(
      'Use --previa <arquivo> ou --aplicar <arquivo da prévia>.',
    )
    expect(
      usage(() => parseCriacoesCorteArgs([...previewArgs, '--aplicar', 'x.json'], qualifyEnv)),
    ).toBe('Use --previa <arquivo> ou --aplicar <arquivo da prévia>.')
    expect(
      usage(() => parseCriacoesCorteArgs([...previewArgs, '--confirmar', 'ANCORAR'], qualifyEnv)),
    ).toBe('--confirmar só vale com --aplicar.')
    expect(
      usage(() => parseCriacoesCorteArgs(previewArgs, { ...qualifyEnv, AUTH_BASE_URL: '' })),
    ).toBe(
      'Defina DATABASE_URL, AUTH_BASE_URL e AUTH_INTERNAL_TOKEN explicitamente. Nada foi feito.',
    )
    expect(
      usage(() =>
        parseCriacoesCorteArgs(previewArgs, { ...qualifyEnv, CRIACOES_CORTE_SESSAO: undefined }),
      ),
    ).toBe('Defina CRIACOES_CORTE_SESSAO com a sessão atual do operador. Nada foi feito.')
    const swap = (flag: string, value: string) =>
      previewArgs.map((arg, index) => (previewArgs[index - 1] === flag ? value : arg))
    expect(usage(() => parseCriacoesCorteArgs(swap('--operacao', 'rodada-1'), qualifyEnv))).toBe(
      '--operacao precisa de um UUID (o número da rodada).',
    )
    expect(usage(() => parseCriacoesCorteArgs(swap('--actor', 'helena'), qualifyEnv))).toBe(
      '--actor precisa do UUID da conta do operador.',
    )
    expect(
      usage(() => parseCriacoesCorteArgs(swap('--expect-environment', 'production'), qualifyEnv)),
    ).toBe('--expect-environment deve ser staging ou local.')
    expect(
      usage(() =>
        parseCriacoesCorteArgs(
          applyArgs.map((arg) => (arg === 'ANCORAR' ? 'sim' : arg)),
          qualifyEnv,
        ),
      ),
    ).toBe('Para gravar, confirme com --confirmar ANCORAR. Nada foi feito.')
    expect(
      usage(() =>
        parseCriacoesCorteArgs(
          applyArgs.filter(
            (arg, index) => arg !== '--resultado' && applyArgs[index - 1] !== '--resultado',
          ),
          qualifyEnv,
        ),
      ),
    ).toBe('--aplicar precisa de --resultado <arquivo novo>.')
    expect(
      usage(() => parseCriacoesCorteArgs([...applyArgs, '--pausa-ms', '-1'], qualifyEnv)),
    ).toBe('--pausa-ms deve ser um número inteiro de 0 a 5000.')
    expect(
      usage(() => parseCriacoesCorteArgs([...applyArgs, '--espera-trava-ms', '950'], qualifyEnv)),
    ).toBe('--espera-trava-ms deve ser um número inteiro de 50 a 900.')
    expect(
      parseCriacoesCorteArgs([...applyArgs, '--espera-trava-ms', '900'], qualifyEnv),
    ).toMatchObject({ lockTimeoutMs: 900 })
  })

  test('o ambiente declarado é conferido com o de verdade', () => {
    expect(
      usage(() =>
        parseCriacoesCorteArgs(previewArgs, {
          ...qualifyEnv,
          DATABASE_URL: 'postgres://u:p@postgres.railway.internal:5432/railway',
        }),
      ),
    ).toContain('O ambiente declarado é local')
    expect(
      usage(() =>
        parseCriacoesCorteArgs(previewArgs, { ...qualifyEnv, RAILWAY_ENVIRONMENT_NAME: 'staging' }),
      ),
    ).toContain('O ambiente declarado é local')
    const staging = previewArgs.map((arg) => (arg === 'local' ? 'staging' : arg))
    expect(usage(() => parseCriacoesCorteArgs(staging, qualifyEnv))).toBe(
      'O ambiente declarado é staging, mas RAILWAY_ENVIRONMENT_NAME não é staging. Nada foi feito.',
    )
    expect(
      parseCriacoesCorteArgs(staging, {
        ...qualifyEnv,
        DATABASE_URL: 'postgres://u:p@postgres.railway.internal:5432/railway',
        AUTH_BASE_URL: 'http://auth.railway.internal:8080',
        RAILWAY_ENVIRONMENT_NAME: 'staging',
      }),
    ).toMatchObject({ environment: 'staging' })
  })

  test('a régua do ambiente é a mesma da página: local fora de produção, staging exato', () => {
    // A variável do Railway vazia conta como ausente: o banco local continua local.
    expect(
      parseCriacoesCorteArgs(previewArgs, { ...qualifyEnv, RAILWAY_ENVIRONMENT_NAME: '  ' }),
    ).toMatchObject({ environment: 'local' })
    // Revisão de segurança (08/12/2026): NODE_ENV=production nunca é o banco local.
    expect(
      usage(() => parseCriacoesCorteArgs(previewArgs, { ...qualifyEnv, NODE_ENV: 'production' })),
    ).toContain('fora de NODE_ENV=production')
    const staging = previewArgs.map((arg) => (arg === 'local' ? 'staging' : arg))
    expect(
      usage(() =>
        parseCriacoesCorteArgs(staging, { ...qualifyEnv, RAILWAY_ENVIRONMENT_NAME: 'Staging' }),
      ),
    ).toContain('O ambiente declarado é staging')
    // Os passos do corte passam pela mesma régua.
    expect(
      usage(() =>
        parseCriacoesCorteArgs(
          [
            'freeze',
            '--previa',
            'p.json',
            '--operacao',
            operation,
            '--actor',
            operator,
            '--expect-environment',
            'local',
          ],
          { ...qualifyEnv, NODE_ENV: 'production' },
        ),
      ),
    ).toContain('O ambiente declarado é local')
  })
})

describe('criacoes-corte.ts qualify: resumos sem ids', () => {
  const kid = { kind: 'learner_profile' as const, profileId: randomUUID() }
  const adult = { kind: 'adult_account' as const, accountId: randomUUID() }
  const stats = {
    subjects: 3,
    inspections: 2,
    inspectionSplits: 1,
    lifecycleReads: 3,
    elapsedMs: 1200,
    subjectsPerMinute: 150,
  }
  const planned = (
    subject: typeof kid | typeof adult,
    domains: ('creations' | 'gamification' | 'curriculum' | 'persona')[],
  ) => ({
    subject,
    operationId: creationAnchoringOperationId(operation, subject),
    domains,
    expectedSnapshots: domains.map((domain) => ({ domain, snapshotHash: 'a'.repeat(64) })),
  })
  const preview: CreationAnchoringPreview = CreationAnchoringPreviewSchema.parse({
    version: CREATION_ANCHORING_VERSION,
    kind: 'previa',
    operation,
    environment: 'local',
    database: 'descartavel',
    databaseFingerprint: 'c'.repeat(64),
    takenAt: '2026-12-07T12:00:00.000000Z',
    sourceMode: 'legacy',
    policy: { archivedProfiles: 'convert' },
    owners: { learnerProfile: 4, adultAccount: 2 },
    historyOnly: { learnerProfile: 3, adultAccount: 1 },
    alreadyAnchored: { learnerProfile: 1, adultAccount: 0 },
    skipped: [{ subject: { kind: 'learner_profile', profileId: randomUUID() }, reason: 'fenced' }],
    needsReview: [
      { subject: { kind: 'learner_profile', profileId: randomUUID() }, reason: 'auth_conflicting' },
    ],
    batches: [
      [
        planned(kid, ['creations', 'gamification', 'curriculum', 'persona']),
        planned(adult, ['creations']),
      ],
    ],
    stats,
  })

  test('a prévia conta seleção, domínios, pulados e motivos', () => {
    const text = formatCreationAnchoringPreviewSummary(preview, 'previa.json')
    expect(text.split('\n')[0]).toBe('Prévia da ancoragem das criações (lote V3, nada foi gravado)')
    expect(text).toContain('Sujeitos V1 (perfis | adultos): 4 | 2 · já com origem creations 1 | 0')
    expect(text).toContain('Com histórico e sem âncora, sem V1 (perfis | adultos): 3 | 1')
    expect(text).toContain('Para ancorar: 1 | 1 em 1 lote(s) de até 200')
    expect(text).toContain(
      'domínios a revisar: creations 2 · gamification 1 · curriculum 1 · persona 1',
    )
    expect(text).toContain('Pulados:\n  - 1 · perfil ou conta cercados')
    expect(text).toContain('Não ancorados (só relatório):\n  - 1 · fatos do Auth em conflito')
    expect(text).toContain(
      'Auth: 2 inspeção(ões), 1 divisão(ões), 3 leitura(s) do ciclo de vida · 150 sujeitos por minuto',
    )
    expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/)
    expect(text).not.toContain('segredo')
  })

  test('o resultado conta os estados, os motivos e as medianas por número de domínios', () => {
    const [first, second] = preview.batches[0] ?? []
    if (!first || !second) throw new Error('Prévia incompleta')
    const result: CreationAnchoringResult = CreationAnchoringResultSchema.parse({
      version: CREATION_ANCHORING_VERSION,
      kind: 'resultado',
      operation,
      database: 'descartavel',
      previewSha256: 'b'.repeat(64),
      startedAt: '2026-12-07T12:00:00.000Z',
      finishedAt: '2026-12-07T12:00:02.000Z',
      stoppedBy: null,
      pauseMs: 200,
      lockTimeoutMs: 300,
      outcomes: [
        {
          ...first,
          expectedSnapshots: undefined,
          state: 'applied',
          reason: null,
          transactionMs: 210,
          shareHeldMs: 120,
        },
        {
          ...second,
          expectedSnapshots: undefined,
          state: 'needs_review',
          reason: 'foreign_rows',
          transactionMs: null,
          shareHeldMs: null,
        },
      ].map(({ expectedSnapshots: _drop, ...outcome }) => outcome),
      stats,
    })
    const text = formatCreationAnchoringResultSummary(result, 'resultado.json')
    expect(text).toContain('Sujeitos:\n  - 1 · aplicados\n  - 1 · precisam de revisão')
    expect(text).toContain('Motivos da revisão:\n    - 1 · linhas de outro dono')
    expect(text).toContain(
      'creations e domínios da Jornada: 1 sujeito(s): transação 210 ms, tabelas em SHARE 120 ms (medianas)',
    )
    expect(text).not.toContain('Só creations:')
    expect(text).toContain('Resultado em resultado.json')
    expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/)
  })
})

describe('criacoes-corte.ts lote V4: os passos do corte', () => {
  const stepArgs = (command: string, extra: string[] = []) => [
    command,
    ...extra,
    '--operacao',
    operation,
    '--actor',
    operator,
    '--expect-environment',
    'local',
  ]
  test('prévia e aplicação de cada passo, com a palavra própria', () => {
    for (const command of CRIACOES_CORTE_STEP_COMMANDS) {
      expect(parseCriacoesCorteArgs(stepArgs(command, ['--previa', 'p.json']), qualifyEnv)).toEqual(
        {
          command,
          force: false,
          acceptSkips: false,
          step: 'preview',
          previewFile: 'p.json',
          operation,
          actor: { userId: operator, sessionId: session },
          environment: 'local',
          databaseUrl: qualifyEnv.DATABASE_URL,
          authBaseUrl: qualifyEnv.AUTH_BASE_URL,
          authInternalToken: qualifyEnv.AUTH_INTERNAL_TOKEN,
        },
      )
      const word = CRIACOES_CORTE_STEP_CONFIRMATIONS[command]
      expect(
        parseCriacoesCorteArgs(
          stepArgs(command, ['--aplicar', 'p.json', '--resultado', 'r.json', '--confirmar', word]),
          qualifyEnv,
        ),
      ).toMatchObject({ command, step: 'apply', previewFile: 'p.json', resultFile: 'r.json' })
      expect(
        usage(() =>
          parseCriacoesCorteArgs(
            stepArgs(command, [
              '--aplicar',
              'p.json',
              '--resultado',
              'r.json',
              '--confirmar',
              'SIM',
            ]),
            qualifyEnv,
          ),
        ),
      ).toBe(`Para gravar, confirme com --confirmar ${word}. Nada foi feito.`)
    }
    expect(CRIACOES_CORTE_STEP_CONFIRMATIONS).toEqual({
      precopy: 'PRECOPIAR',
      freeze: 'CONGELAR',
      capture: 'CAPTURAR',
      classify: 'CLASSIFICAR',
      import: 'IMPORTAR',
      abort: 'ABORTAR',
      unfreeze: 'VOLTAR',
      seal: 'SELAR',
      activate: 'ATIVAR',
      deactivate: 'DESATIVAR',
    })
  })

  test('a volta forçada: só no unfreeze --aplicar, com a palavra FORCAR-VOLTA', () => {
    const apply = (command: 'unfreeze' | 'import', extra: string[]) =>
      stepArgs(command, [
        '--aplicar',
        'p.json',
        '--resultado',
        'r.json',
        '--confirmar',
        CRIACOES_CORTE_STEP_CONFIRMATIONS[command],
        ...extra,
      ])
    expect(
      parseCriacoesCorteArgs(apply('unfreeze', ['--forcar', 'FORCAR-VOLTA']), qualifyEnv),
    ).toMatchObject({ command: 'unfreeze', step: 'apply', force: true })
    expect(parseCriacoesCorteArgs(apply('unfreeze', []), qualifyEnv)).toMatchObject({
      force: false,
    })
    expect(
      usage(() => parseCriacoesCorteArgs(apply('unfreeze', ['--forcar', 'SIM']), qualifyEnv)),
    ).toBe('Para forçar a volta, confirme com --forcar FORCAR-VOLTA. Nada foi feito.')
    expect(
      usage(() =>
        parseCriacoesCorteArgs(apply('import', ['--forcar', 'FORCAR-VOLTA']), qualifyEnv),
      ),
    ).toBe('--forcar só vale com unfreeze. Nada foi feito.')
    expect(
      usage(() =>
        parseCriacoesCorteArgs(
          stepArgs('unfreeze', ['--previa', 'p.json', '--forcar', 'FORCAR-VOLTA']),
          qualifyEnv,
        ),
      ),
    ).toBe('--forcar só vale com --aplicar.')
  })

  test('lote V7a: aceitar os pulados só no activate --aplicar, com a palavra ACEITAR-PULADOS', () => {
    const apply = (command: 'activate' | 'seal', extra: string[]) =>
      stepArgs(command, [
        '--aplicar',
        'p.json',
        '--resultado',
        'r.json',
        '--confirmar',
        CRIACOES_CORTE_STEP_CONFIRMATIONS[command],
        ...extra,
      ])
    expect(
      parseCriacoesCorteArgs(
        apply('activate', ['--aceitar-pulados', 'ACEITAR-PULADOS']),
        qualifyEnv,
      ),
    ).toMatchObject({ command: 'activate', step: 'apply', acceptSkips: true })
    expect(parseCriacoesCorteArgs(apply('activate', []), qualifyEnv)).toMatchObject({
      acceptSkips: false,
    })
    expect(
      usage(() =>
        parseCriacoesCorteArgs(apply('activate', ['--aceitar-pulados', 'SIM']), qualifyEnv),
      ),
    ).toBe(
      'Para aceitar os sujeitos pulados, confirme com --aceitar-pulados ACEITAR-PULADOS. Nada foi feito.',
    )
    expect(
      usage(() =>
        parseCriacoesCorteArgs(apply('seal', ['--aceitar-pulados', 'ACEITAR-PULADOS']), qualifyEnv),
      ),
    ).toBe('--aceitar-pulados só vale com activate. Nada foi feito.')
    expect(
      usage(() =>
        parseCriacoesCorteArgs(
          stepArgs('activate', ['--previa', 'p.json', '--aceitar-pulados', 'ACEITAR-PULADOS']),
          qualifyEnv,
        ),
      ),
    ).toBe('--aceitar-pulados só vale com --aplicar.')
  })

  test('recusas: sem passo, com resultado na prévia, sem sessão, fora do ambiente', () => {
    expect(usage(() => parseCriacoesCorteArgs(stepArgs('import'), qualifyEnv))).toBe(
      'Use --previa <arquivo> ou --aplicar <arquivo da prévia>.',
    )
    expect(
      usage(() =>
        parseCriacoesCorteArgs(
          stepArgs('import', ['--previa', 'p.json', '--resultado', 'r.json']),
          qualifyEnv,
        ),
      ),
    ).toBe('--resultado só vale com --aplicar.')
    expect(
      usage(() =>
        parseCriacoesCorteArgs(stepArgs('freeze', ['--previa', 'p.json']), {
          ...qualifyEnv,
          CRIACOES_CORTE_SESSAO: '',
        }),
      ),
    ).toBe('Defina CRIACOES_CORTE_SESSAO com a sessão atual do operador. Nada foi feito.')
    expect(
      usage(() =>
        parseCriacoesCorteArgs(stepArgs('freeze', ['--previa', 'p.json']), {
          ...qualifyEnv,
          RAILWAY_ENVIRONMENT_NAME: 'production',
        }),
      ),
    ).toContain('O ambiente declarado é local')
    expect(
      usage(() =>
        parseCriacoesCorteArgs(
          stepArgs('import', [
            '--aplicar',
            'p.json',
            '--resultado',
            'p.json',
            '--confirmar',
            'IMPORTAR',
          ]),
          qualifyEnv,
        ),
      ),
    ).toBe('A prévia e o resultado precisam de arquivos diferentes.')
  })

  test('o resumo do passo só tem contagens, nunca ids', () => {
    const id = randomUUID()
    const file: CreationCutStepFile = {
      version: CREATION_CUT_STEP_FILE_VERSION,
      command: 'import',
      phase: 'apply',
      operation,
      environment: 'local',
      database: 'descartavel',
      databaseFingerprint: 'a'.repeat(64),
      takenAt: '2026-12-07T12:00:00.000000Z',
      sourceMode: 'frozen',
      cutId: id,
      binding: {
        freezeOperationId: randomUUID(),
        openCut: { id, revision: 4 },
        activation: null,
      },
      summary: { items: 4, committed: 3, skipped: { fenced: 1 }, blocked: {} },
      report: { outcomes: [{ keyHash: 'b'.repeat(64), userId: id, state: 'skipped' }] },
    }
    const text = formatCreationCutStepSummary(file, 'resultado.json')
    expect(text.split('\n')).toEqual([
      'Importação no escuro (admissão e commit por chave) · lote V4 · aplicado',
      'Banco: descartavel · fonte frozen · corte aberto',
      '  items: 4',
      '  committed: 3',
      '  skipped: fenced 1',
      '  blocked: nenhum',
      'Resultado em resultado.json',
    ])
    expect(text).not.toContain(id)
    expect(text).not.toContain('b'.repeat(64))
  })
})
