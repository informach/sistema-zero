import { describe, expect, test } from 'bun:test'
import { ProfileMergeItemKeySchema } from '@sistemazero/core/profile-merge'
import { getTableConfig, type PgTable } from 'drizzle-orm/pg-core'
import {
  creationItemKey,
  lessonItemKey,
  MEMBERS_MERGE_FACT_TABLES,
  MEMBERS_MERGE_KEPT_TABLES,
  mergeCopiedRowId,
  mergeCreationObjectKeys,
  mergeTargetObjectKey,
  mergeTargetObjectKeyAtRevision,
  ownerColumns,
} from '../../src/domain/profile-merge/members-merge-plan'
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
  for (const spec of [...MEMBERS_MERGE_FACT_TABLES, ...MEMBERS_MERGE_KEPT_TABLES]) {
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
    const names = [...MEMBERS_MERGE_FACT_TABLES, ...MEMBERS_MERGE_KEPT_TABLES].map(
      (spec) => spec.table,
    )
    expect(new Set(names).size).toBe(names.length)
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
