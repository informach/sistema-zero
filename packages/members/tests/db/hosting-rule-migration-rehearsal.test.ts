import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  type RehearsalReport,
  rehearsalFailures,
  rehearsalMarkdown,
  rehearseHostingRuleMigration,
} from '../../scripts/hosting-rule-rehearsal'
import { createRehearsalDatabase } from '../../scripts/rehearse-migration'
import { accessRightsDatabaseUrl } from './access-rights-database'

// MP-61: o ensaio integral da virada da regra de hospedagem dos jogos INDIVIDUAIS do Mural, no
// Postgres real e descartável do CI (banco novo `mp61_ensaio_*` com o histórico real do Members e
// do Hub, cópia representativa gerada). No passo "Testes DB members" a variável é obrigatória
// (`ACCESS_RIGHTS_TEST_REQUIRED=1`): o ensaio não pula calado.
describe.skipIf(!accessRightsDatabaseUrl)('ensaio da virada da regra de hospedagem (MP-61)', () => {
  let database: Awaited<ReturnType<typeof createRehearsalDatabase>>
  let ledgerDirectory: string
  let report: RehearsalReport

  beforeAll(async () => {
    database = await createRehearsalDatabase(accessRightsDatabaseUrl!)
    ledgerDirectory = await mkdtemp(join(tmpdir(), 'mp61-livro-'))
    report = await rehearseHostingRuleMigration({
      url: database.url,
      ledgerDirectory,
      now: new Date('2027-03-01T12:00:00.000Z'),
      volume: 200,
      batchSize: 10,
    })
    // O recibo do ensaio vai ao log do CI (ids sintéticos, sem credencial).
    console.log(`MP61_ENSAIO_RELATORIO ${JSON.stringify(report)}`)
    console.log(rehearsalMarkdown(report))
  }, 600_000)

  afterAll(async () => {
    if (ledgerDirectory) await rm(ledgerDirectory, { recursive: true, force: true })
    await database?.drop()
  }, 60_000)

  test('a cópia tem a forma da staging e os casos que ela ainda não tem', () => {
    expect(report.fixture).toMatchObject({ core: 27, volume: 200, games: 227 })
    expect(report.plan.totals).toEqual({
      'no-ar': 212,
      'no-ar-na-cauda': 2,
      adormeceria: 2,
      ambiguo: 9,
      'fora-do-mural': 2,
    })
    expect(report.plan.classes).toEqual({
      'fonte-conhecida': 216,
      orfao: 3,
      ambiguo: 6,
      'fora-do-mural': 2,
    })
    expect(report.plan.sameHashOnReplan).toBe(true)
  })

  test('interromper, recomeçar e passar de novo: só leitura, sem trava forte, sem esperar o Mural', () => {
    expect(report.firstRun.batches).toHaveLength(2)
    expect(report.restart).toMatchObject({ alreadyApplied: 2, applied: report.plan.batches - 2 })
    expect(report.secondPass).toMatchObject({
      alreadyApplied: report.plan.batches,
      sameReceipts: true,
    })
    expect(report.locks.maxStrongLocks).toBe(0)
    expect(report.locks.maxSessionsWaiting).toBe(0)
    expect(report.concurrentWrites.count).toBeGreaterThan(0)
    expect(report.outbox.rowsAfter).toBe(report.outbox.rowsBefore)
  })

  test('a virada adormece só o que o plano disse; voltar atrás devolve o mesmo estado', () => {
    expect(report.activation).toMatchObject({
      readyBefore: true,
      dormantInPlan: 2,
      dormantWithRuleOn: 2,
      sameAsPlan: true,
      playableWithRuleOff: report.activation.visibleGames,
    })
    expect(report.rollback).toEqual({
      receiptDiscarded: true,
      readyAfterDiscard: false,
      sameReceiptAfterRecheck: true,
      ruleOffEqualsBefore: true,
    })
  })

  test('dono mudado depois do plano: PLAN_STALE, virada bloqueada, plano novo com outro hash', () => {
    expect(report.stale).toEqual({
      code: 'PLAN_STALE',
      changedGames: 1,
      readyAfterStale: false,
      newPlanDiffers: true,
      newPlanOrphans: 4,
      appliesAfterRevert: true,
    })
  })

  test('fontes, capas, endereços e compras iguais antes e depois, em todas as tabelas', () => {
    expect(report.equality.mismatched).toEqual([])
    expect(report.equality.equal).toBe(true)
    expect(report.equality.tables).toBeGreaterThan(100)
    expect(report.equality.publications.after).toBe(report.equality.publications.before)
    expect(report.equality.purchases.after).toBe(report.equality.purchases.before)
    expect(rehearsalFailures(report)).toEqual([])
  })
})
