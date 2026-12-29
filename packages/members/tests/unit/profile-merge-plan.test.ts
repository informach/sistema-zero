import { describe, expect, test } from 'bun:test'
import { ProfileMergeItemKeySchema } from '@sistemazero/core/profile-merge'
import { getTableConfig, type PgTable } from 'drizzle-orm/pg-core'
import {
  creationItemKey,
  isMergePaletteRow,
  lessonItemKey,
  MEMBERS_MERGE_ACTIVITY_ATTEMPTS,
  MEMBERS_MERGE_ATTEMPT_DEPENDENTS,
  MEMBERS_MERGE_COPIED_TABLES,
  MEMBERS_MERGE_FACT_TABLES,
  MEMBERS_MERGE_FOLLOWING_TABLES,
  MEMBERS_MERGE_ITEM_DEBITS,
  MEMBERS_MERGE_KEPT_TABLES,
  MEMBERS_MERGE_LEDGER_TABLES,
  MEMBERS_MERGE_REWARD_TOTALS_TABLE,
  MERGE_COPIED_TOOLS,
  type MergeRewardTotals,
  mergeCopiedRowId,
  mergeCreationIdentity,
  mergeCreationObjectKeys,
  mergeNaturalKey,
  mergePintaUnitCopy,
  mergeRewardApply,
  mergeRewardFromRecord,
  mergeRewardRecord,
  mergeRewardRevert,
  mergeTargetObjectKey,
  mergeTargetObjectKeyAtRevision,
  mergeWriterMarkers,
  ownerColumns,
} from '../../src/domain/profile-merge/members-merge-plan'
import { MEMBERS_LEARNER_COVERAGE } from '../../src/infrastructure/persistence/drizzle/learner-removal-coverage'
import * as schema from '../../src/infrastructure/persistence/drizzle/schema'

// Lote M do Sistema Zero Escola: o que o motor da junção move no Members, sem banco.

const S = '22222222-2222-4222-8222-222222222222'
const F = '33333333-3333-4333-8333-333333333333'
const from = { profileId: S, generation: '2026-11-01T10:00:00.000000Z' }
const to = { profileId: F, generation: '2025-02-03T04:05:06.123456Z' }

function tables(): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>()
  for (const value of Object.values(schema)) {
    try {
      const config = getTableConfig(value as PgTable)
      if (config.schema === 'members' && config.name)
        out.set(config.name, new Set(config.columns.map((column) => column.name)))
    } catch {
      // não é tabela
    }
  }
  return out
}

describe('as tabelas da junção existem no esquema, com o dono e a chave', () => {
  const known = tables()
  for (const spec of [
    ...MEMBERS_MERGE_FACT_TABLES,
    MEMBERS_MERGE_ACTIVITY_ATTEMPTS,
    ...MEMBERS_MERGE_ATTEMPT_DEPENDENTS,
    ...MEMBERS_MERGE_KEPT_TABLES,
  ]) {
    test(spec.table, () => {
      const columns = known.get(spec.table)
      expect(columns === undefined).toBe(false)
      const owner = ownerColumns(spec.owner)
      for (const column of [
        owner.id,
        ...Object.keys(owner.fixed),
        ...('key' in spec ? spec.key : []),
      ])
        expect(`${spec.table}.${column}:${columns?.has(column) ?? false}`).toBe(
          `${spec.table}.${column}:true`,
        )
      if ('lesson' in spec && spec.lesson) expect(columns?.has('lesson_id')).toBe(true)
      if ('reward' in spec && spec.reward) expect(columns?.has('amount')).toBe(true)
    })
  }

  test('as tabelas das criações canônicas e da fila da aula ganham a junção', () => {
    for (const name of [
      'learning_creations',
      'learning_creation_inventory_floors',
      'learning_studio_sealed_heads',
      'learning_studio_sealed_objects',
      'learning_pinta_causal_units',
      'learning_pinta_causal_objects',
      'learning_lesson_creation_objects',
    ])
      expect(`${name}:${known.get(name)?.has('profile_merge_run_id')}`).toBe(`${name}:true`)
    expect(known.get('profile_merge_rows')?.has('original')).toBe(true)
    expect(known.get('profile_merge_runs')?.has('reward_deltas')).toBe(true)
  })

  test('nenhuma tabela aparece duas vezes', () => {
    const names = planned()
    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([])
  })

  test('toda tabela movida acha a linha na volta: pelo id ou pela chave natural', () => {
    const lost = [
      ...MEMBERS_MERGE_FACT_TABLES,
      MEMBERS_MERGE_ACTIVITY_ATTEMPTS,
      ...MEMBERS_MERGE_ATTEMPT_DEPENDENTS,
    ]
      .filter((spec) => !known.get(spec.table)?.has('id') && !mergeNaturalKey(spec.table))
      .map((spec) => spec.table)
    expect(lost).toEqual([])
  })

  test('as tabelas da aula sem chave natural têm id (a troca "Escola" não quica)', () => {
    const withoutId = MEMBERS_MERGE_FACT_TABLES.filter(
      (spec) => spec.lesson && !spec.key.length && !known.get(spec.table)?.has('id'),
    ).map((spec) => spec.table)
    expect(withoutId).toEqual([])
  })

  test('os dependentes da tentativa seguem a tentativa (e a dupla) pelas colunas certas', () => {
    for (const dependent of MEMBERS_MERGE_ATTEMPT_DEPENDENTS) {
      const columns = known.get(dependent.table)
      expect(`${dependent.table}:${columns?.has('attempt_id')}`).toBe(`${dependent.table}:true`)
      if (dependent.follows === 'attempt_or_session')
        expect(columns?.has('shared_session_id')).toBe(true)
    }
    expect(known.get(MEMBERS_MERGE_ACTIVITY_ATTEMPTS.table)?.has('shared_session_id')).toBe(true)
  })

  test('as que seguem a mãe, as copiadas, a dos totais e o livro existem', () => {
    const names = [
      ...MEMBERS_MERGE_FOLLOWING_TABLES.flatMap((entry) => [entry.table, entry.parent]),
      ...MEMBERS_MERGE_COPIED_TABLES,
      MEMBERS_MERGE_REWARD_TOTALS_TABLE,
      ...MEMBERS_MERGE_LEDGER_TABLES,
    ]
    expect(names.filter((name) => !known.has(name))).toEqual([])
    const kept = new Set(MEMBERS_MERGE_KEPT_TABLES.map((entry) => entry.table))
    expect(
      MEMBERS_MERGE_FOLLOWING_TABLES.filter((entry) => !kept.has(entry.parent)).map(
        (entry) => entry.table,
      ),
    ).toEqual([])
  })

  test('o gasto preso a um item aponta para o inventário com a coluna do item', () => {
    for (const debit of MEMBERS_MERGE_ITEM_DEBITS) {
      expect(known.get(debit.inventory)?.has(debit.item)).toBe(true)
      expect(known.get(debit.inventory)?.has('user_id')).toBe(true)
      expect(known.get(debit.inventory)?.has('audience')).toBe(true)
    }
  })

  test('as contagens do recibo cabem no contrato (no máximo 100 chaves cada)', () => {
    const name = /^[a-z][a-z0-9_]{0,62}$/
    const keptKeys = new Set([
      // Os fatos que colidem ficam em S, contados pela tabela.
      ...MEMBERS_MERGE_FACT_TABLES.map((spec) => spec.table),
      MEMBERS_MERGE_ACTIVITY_ATTEMPTS.table,
      ...MEMBERS_MERGE_ATTEMPT_DEPENDENTS.map((dependent) => dependent.table),
      ...MEMBERS_MERGE_KEPT_TABLES.map((entry) => entry.count ?? entry.table),
      'learning_creations_other',
      'learning_creations_palette',
      'learning_creations_collision',
    ])
    expect([...keptKeys].filter((key) => !name.test(key))).toEqual([])
    expect(keptKeys.size <= 100).toBe(true)
  })
})

/** Todas as tabelas que o plano nomeia, uma vez cada. */
function planned(): string[] {
  return [
    ...MEMBERS_MERGE_FACT_TABLES.map((spec) => spec.table),
    MEMBERS_MERGE_ACTIVITY_ATTEMPTS.table,
    ...MEMBERS_MERGE_ATTEMPT_DEPENDENTS.map((dependent) => dependent.table),
    ...MEMBERS_MERGE_KEPT_TABLES.map((entry) => entry.table),
    ...MEMBERS_MERGE_FOLLOWING_TABLES.map((entry) => entry.table),
    ...MEMBERS_MERGE_COPIED_TABLES,
    MEMBERS_MERGE_REWARD_TOTALS_TABLE,
    ...MEMBERS_MERGE_LEDGER_TABLES,
  ]
}

describe('o plano cobre tudo o que é da criança no Members (a cobertura da exclusão)', () => {
  test('cada tabela que a exclusão apaga ou retém está no plano: vai, fica, segue ou é copiada', () => {
    const inPlan = new Set(planned())
    const missing = Object.entries(MEMBERS_LEARNER_COVERAGE)
      .filter(([, rule]) => rule.action === 'deleted' || rule.action === 'retained')
      .map(([table]) => table)
      .filter((table) => !inPlan.has(table))
    expect(missing).toEqual([])
  })

  test('o plano não move nem conta o que a cobertura diz que não é da criança', () => {
    const foreign = planned().filter((table) => {
      const rule = MEMBERS_LEARNER_COVERAGE[table]
      return !rule || rule.action === 'not_child' || rule.action === 'held'
    })
    expect(foreign).toEqual([])
  })
})

describe('os totais de XP e moedas: nunca se cria nem se destrói moeda', () => {
  const totals = (xp: number, coins: number, lifetime: number): MergeRewardTotals => ({
    xp,
    coins,
    lifetime,
  })
  const sumCoins = (a: MergeRewardTotals, b: MergeRewardTotals) => a.coins + b.coins

  test('F soma o que foi e S perde o mesmo; as moedas só passam de um lado para o outro', () => {
    const applied = mergeRewardApply(totals(50, 30, 40), totals(20, 10, 15), totals(70, 30, 40))
    expect(applied).toEqual({
      target: totals(50, 30, 40),
      source: totals(-50, -30, -40),
    })
    expect(applied.target.coins + applied.source.coins).toBe(0)
  })

  test('S com menos moedas do que os eventos dizem: passa só o que S tem (sem cunhar)', () => {
    // S ganhou 100, mas gastou 30 numa peça que F já tinha (o gasto ficou em S): saldo 70.
    const applied = mergeRewardApply(totals(0, 100, 100), totals(0, 5, 5), totals(0, 70, 100))
    expect(applied.target.coins).toBe(70)
    expect(applied.source.coins).toBe(-70)
  })

  test('gastos de S maiores que os ganhos: F paga só até o saldo dele', () => {
    const applied = mergeRewardApply(totals(0, -40, 0), totals(0, 25, 0), totals(0, 0, 0))
    expect(applied.target.coins).toBe(-25)
    expect(applied.source.coins).toBe(25)
  })

  test('a volta devolve o que mudou; com F tendo gastado depois, S recebe só o que saiu de F', () => {
    const before = { target: totals(20, 10, 15), source: totals(70, 30, 40) }
    const applied = mergeRewardApply(totals(50, 30, 40), before.target, before.source)
    const after = {
      target: totals(70, 40, 55),
      source: totals(20, 0, 0),
    }
    // Sem nada no meio, volta exatamente ao de antes.
    const back = mergeRewardRevert(applied, after.target, after.source)
    expect(after.target.xp + back.target.xp).toBe(before.target.xp)
    expect(after.target.coins + back.target.coins).toBe(before.target.coins)
    expect(after.source.coins + back.source.coins).toBe(before.source.coins)
    expect(after.source.xp + back.source.xp).toBe(before.source.xp)
    // F gastou 35 das 40 depois da junção: só 5 voltam, e o total de moedas não aumenta.
    const spent = totals(70, 5, 55)
    const partial = mergeRewardRevert(applied, spent, after.source)
    expect(partial.target.coins).toBe(-5)
    expect(partial.source.coins).toBe(5)
    expect(
      sumCoins(
        totals(0, spent.coins + partial.target.coins, 0),
        totals(0, after.source.coins + partial.source.coins, 0),
      ),
    ).toBe(sumCoins(spent, after.source))
  })

  test('o livro guarda o que mudou de cada lado e lê de volta igual', () => {
    const applied = mergeRewardApply(totals(5, -3, 0), totals(1, 10, 2), totals(9, 0, 0))
    expect(mergeRewardFromRecord(mergeRewardRecord(applied))).toEqual(applied)
    expect(mergeRewardFromRecord(null)).toEqual({
      target: totals(0, 0, 0),
      source: totals(0, 0, 0),
    })
  })
})

describe('as chaves das criações', () => {
  test('a chave livre de S vira a de F, com o mesmo endereço físico', () => {
    expect(
      mergeTargetObjectKey(
        `subject-creations/v1/learner_profile/creations/${S}/molda/item-1/3.json.gz`,
        from,
        to,
      ),
    ).toBe(`subject-creations/v1/learner_profile/creations/${F}/molda/item-1/3.json.gz`)
  })

  test('a chave do rascunho da aula troca também o nascimento', () => {
    expect(
      mergeTargetObjectKey(
        `subject-lesson-creations/v1/learner_profile/${from.generation}/creations/${S}/lesson-pinta/b1/2.json.gz`,
        from,
        to,
      ),
    ).toBe(
      `subject-lesson-creations/v1/learner_profile/${to.generation}/creations/${F}/lesson-pinta/b1/2.json.gz`,
    )
  })

  test('chave de outro perfil recusa', () => {
    expect(() =>
      mergeTargetObjectKey(
        `subject-creations/v1/learner_profile/creations/${F}/molda/x/1.json.gz`,
        from,
        to,
      ),
    ).toThrow()
  })

  test('a revisão nova do principal', () => {
    expect(mergeTargetObjectKeyAtRevision('a/b/lesson-studio/blk/3.json.gz', 7)).toBe(
      'a/b/lesson-studio/blk/7.json.gz',
    )
    expect(() => mergeTargetObjectKeyAtRevision('a/b/parts/x.3.gz', 7)).toThrow()
  })

  test('os objetos vivos: o principal e as partes da revisão', () => {
    const prefix = `subject-lesson-creations/v1/learner_profile/${from.generation}/`
    const keys = mergeCreationObjectKeys(
      {
        tool: 'lesson-studio',
        item_id: 'blk',
        storage_ref: `${prefix}creations/${S}/lesson-studio/blk/4.json.gz`,
        parts: [{ hash: 'a'.repeat(64), bytes: 10, rev: 2 }],
      },
      S,
    )
    expect(keys).toEqual([
      `${prefix}creations/${S}/lesson-studio/blk/4.json.gz`,
      `${prefix}creations/${S}/lesson-studio/blk/parts/${'a'.repeat(64)}.2.gz`,
    ])
  })

  test('o id da cópia é derivado da junção e da linha (repetir dá o mesmo)', () => {
    const id = mergeCopiedRowId('11111111-1111-4111-8111-111111111111', 'linha')
    expect(id).toBe(mergeCopiedRowId('11111111-1111-4111-8111-111111111111', 'linha'))
    expect(id).not.toBe(mergeCopiedRowId('11111111-1111-4111-8111-111111111112', 'linha'))
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  test('as chaves dos itens seguem o contrato do core', () => {
    expect(ProfileMergeItemKeySchema.safeParse(lessonItemKey(S)).success).toBe(true)
    expect(ProfileMergeItemKeySchema.safeParse(creationItemKey('lesson-pinta', S)).success).toBe(
      true,
    )
  })
})

describe('o Pinta livre e o Estúdio selado (a régua da V4)', () => {
  test('todas as ferramentas são copiadas', () => {
    expect([...MERGE_COPIED_TOOLS].sort()).toEqual(
      [
        'lesson-molda',
        'lesson-pensa',
        'lesson-pinta',
        'lesson-studio',
        'molda',
        'sonora',
        'pinta',
        'studio',
      ].sort(),
    )
  })

  test('a chave selada do Estúdio e a da unidade do Pinta vão para F com o mesmo endereço', () => {
    const nonce = '6f1c2d3e-4b5a-4c6d-8e7f-001122334455'
    const op = '7a1b2c3d-4e5f-4a6b-8c7d-112233445566'
    expect(
      mergeTargetObjectKey(
        `subject-creations/v1/learner_profile/creations/${S}/studio/item-9/seals/${nonce}/sealed/project.gz`,
        from,
        to,
      ),
    ).toBe(
      `subject-creations/v1/learner_profile/creations/${F}/studio/item-9/seals/${nonce}/sealed/project.gz`,
    )
    expect(
      mergeTargetObjectKey(
        `subject-creations/v1/learner_profile/creations/${S}/pinta/desenho/units/${op}/3.sealed.gz`,
        from,
        to,
      ),
    ).toBe(
      `subject-creations/v1/learner_profile/creations/${F}/pinta/desenho/units/${op}/3.sealed.gz`,
    )
  })

  test('os objetos vivos do selado: o manifesto e as partes seladas', () => {
    const nonce = '6f1c2d3e-4b5a-4c6d-8e7f-001122334455'
    const prefix = 'subject-creations/v1/learner_profile/'
    const keys = mergeCreationObjectKeys(
      {
        tool: 'studio',
        item_id: 'item-9',
        storage_ref: `${prefix}creations/${S}/studio/item-9/seals/${nonce}/sealed/project.gz`,
        parts: [
          {
            protocol: 'studio-sealed-v1',
            hash: 'b'.repeat(64),
            bytes: 20,
            nonce,
            gzipSha256: 'c'.repeat(64),
          },
        ],
      },
      S,
    )
    expect(keys[1]).toBe(
      `${prefix}creations/${S}/studio/item-9/seals/${nonce}/sealed/parts/${'b'.repeat(64)}.gz`,
    )
  })

  test('os marcadores do gravador verificado, por tabela e ferramenta', () => {
    expect(
      mergeWriterMarkers({ table: 'learning_creations', tool: 'studio', itemId: 'x' }),
    ).toEqual({
      studio: true,
      palette: false,
      graph: false,
    })
    expect(mergeWriterMarkers({ table: 'learning_creations', tool: 'pinta', itemId: 'x' })).toEqual(
      {
        studio: false,
        palette: false,
        graph: true,
      },
    )
    expect(
      mergeWriterMarkers({
        table: 'learning_creations',
        tool: 'pinta',
        itemId: 'sz-pinta-palettes',
      }),
    ).toEqual({ studio: false, palette: true, graph: false })
    expect(mergeWriterMarkers({ table: 'learning_studio_sealed_heads' }).studio).toBe(true)
    expect(
      mergeWriterMarkers({ table: 'learning_creation_inventory_floors', paletteGeneration: S })
        .palette,
    ).toBe(true)
    expect(
      mergeWriterMarkers({ table: 'learning_creation_inventory_floors', paletteGeneration: null }),
    ).toEqual({ studio: false, palette: false, graph: false })
  })

  test('a paleta é reconhecida pelo item ou pelo tipo', () => {
    expect(isMergePaletteRow({ tool: 'pinta', item_id: 'sz-pinta-palettes' })).toBe(true)
    expect(isMergePaletteRow({ tool: 'pinta', item_id: 'outro', kind: 'palette-library' })).toBe(
      true,
    )
    expect(isMergePaletteRow({ tool: 'studio', item_id: 'sz-pinta-palettes' })).toBe(false)
  })

  test('a identidade da criação sai da linha crua do banco, e a linha sem ela recusa', () => {
    const row: Record<string, unknown> = {
      id: S,
      tool: 'pinta',
      item_id: 'sz-pinta-palettes',
      kind: 'palette-library',
      name: 'Minhas paletas',
    }
    expect(mergeCreationIdentity(row)).toEqual({
      tool: 'pinta',
      item_id: 'sz-pinta-palettes',
      kind: 'palette-library',
    })
    expect(isMergePaletteRow(mergeCreationIdentity(row))).toBe(true)
    expect(
      isMergePaletteRow(
        mergeCreationIdentity({ tool: 'pinta', item_id: 'x', kind: 'pixel-sprite' }),
      ),
    ).toBe(false)
    // Uma consulta que esquece uma coluna nunca vira criação comum calada.
    expect(() => mergeCreationIdentity({ tool: 'pinta', item_id: 'sz-pinta-palettes' })).toThrow(
      TypeError,
    )
    expect(() =>
      mergeCreationIdentity({ tool: 'pinta', item_id: 7, kind: 'palette-library' }),
    ).toThrow(TypeError)
  })

  test('a unidade em voo entra vencida, sem intenção nem páginas; a concluída fica igual', () => {
    expect(
      mergePintaUnitCopy({ op_id: 'a', state: 'reserved', intent: { x: 1 }, pages: [1] }),
    ).toEqual({
      op_id: 'a',
      state: 'expired',
      intent: null,
      pages: null,
    })
    const done = { op_id: 'b', state: 'committed', intent: { x: 1 }, pages: [1] }
    expect(mergePintaUnitCopy(done)).toEqual(done)
  })
})

describe('a nota do responsável no item c (18/12/2026)', () => {
  test('vai com a tentativa, pelo perfil, e a volta acha a linha pela tentativa e o passo', () => {
    const grades = MEMBERS_MERGE_ATTEMPT_DEPENDENTS.find(
      (dependent) => dependent.table === 'activity_assessment_grades',
    )
    expect(grades).toEqual({
      table: 'activity_assessment_grades',
      owner: 'profile',
      key: ['attempt_id', 'step_id'],
      follows: 'attempt',
    })
    expect(mergeNaturalKey('activity_assessment_grades')).toEqual([
      'profile_id',
      'attempt_id',
      'step_id',
    ])
    expect(MEMBERS_LEARNER_COVERAGE.activity_assessment_grades).toEqual({ action: 'deleted' })
  })
})

describe('o plano da prova do Arquiteto (18/12/2026)', () => {
  test('vai com a tentativa, pelo perfil, e a volta acha a linha pela tentativa', () => {
    const plans = MEMBERS_MERGE_ATTEMPT_DEPENDENTS.find(
      (dependent) => dependent.table === 'activity_assessment_plans',
    )
    expect(plans).toEqual({
      table: 'activity_assessment_plans',
      owner: 'profile',
      key: ['attempt_id'],
      follows: 'attempt',
    })
    expect(mergeNaturalKey('activity_assessment_plans')).toEqual(['profile_id', 'attempt_id'])
    expect(MEMBERS_LEARNER_COVERAGE.activity_assessment_plans).toEqual({ action: 'deleted' })
  })
})
