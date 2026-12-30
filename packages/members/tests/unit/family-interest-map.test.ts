import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { isLearningAnswers } from '@sistemazero/core/learning'
import { drizzle } from 'drizzle-orm/pg-proxy'
import {
  confirmedFamilyInterests,
  confirmedFamilyPlan,
  familyMapCourse,
  familyMapLesson,
  needsFamilyInterests,
  scopedFamilyContext,
} from '../../src/domain/learning/family-interest-map'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { readFamilyInterests } from '../../src/infrastructure/persistence/drizzle/learning-activity-store'

describe('Mapa de interesses do meu filho', () => {
  const mapa = { passo: 2, tema: 39, segundo: 3, terceiro: 0, usos: 65 }
  const esperado = { topics: [39, 3, 0], uses: 65 }
  test('leva só os índices confirmados, mesmo durante uma revisão', () => {
    const rascunho = { ed: 7, passo: 1, tema: 7, usos: 4, mapa }
    expect(isLearningAnswers(rascunho)).toBe(true)
    expect(confirmedFamilyInterests(rascunho)).toEqual(esperado)
    expect(confirmedFamilyInterests({ ed: 7, ...mapa, privado: 'Não compartilhar' })).toEqual(
      esperado,
    )
    expect(confirmedFamilyInterests({ ...rascunho, passo: 2 })).toEqual({ topics: [7], uses: 4 })
    expect(confirmedFamilyInterests({ ed: 7, passo: 2, tema: 8, usos: 256 })).toEqual({
      topics: [8],
      uses: 256,
    })
  })
  test('ignora rascunhos sem confirmação e índices inconsistentes', () => {
    for (const err of [
      { ed: 6 },
      { passo: 1 },
      { usos: 0 },
      { usos: 257 },
      { usos: 2.5 },
      { tema: 86 },
      { tema: -1 },
      { tema: 8 },
      { tema: 0 },
      { segundo: 8 },
      { terceiro: '0' },
    ]) {
      expect(confirmedFamilyInterests({ ed: 7, ...mapa, ...err })).toBeUndefined()
    }
    expect(
      confirmedFamilyInterests({ ed: 7, passo: 2, tema: 0, terceiro: 1, usos: 1 }),
    ).toBeUndefined()
  })
  const planner = {
    title: 'Plano Telas Aliadas',
    activity: { type: 'html', html: '<main data-plano-telas="1" data-etapa="1"></main>' },
  }
  const plan = {
    telas: 1,
    ativo: 0,
    seq: 12,
    f0: { idade: 2, a: 6, foco: 16, apoio: 1 },
    h0: ['20201:0:1:4:1:6'],
  }
  test('limita os dados transportados e separa a ficha dos outros exercícios', () => {
    const extra = {
      ...plan,
      nome: 'privado',
      f0: { ...plan.f0, nome: 9, jogo: 99 },
      h0: [...plan.h0, 'texto livre'],
    }
    expect(isLearningAnswers(extra)).toBe(true)
    expect(confirmedFamilyPlan(extra)).toEqual(plan)
    expect(confirmedFamilyPlan({ ...plan, ativo: 8 })).toBeUndefined()
    expect(confirmedFamilyPlan({ ...plan, seq: -1 })).toBeUndefined()
    expect(confirmedFamilyPlan({ ...plan, telas: 2 })).toBeUndefined()
    const data = { ...esperado, plan }
    expect(scopedFamilyContext(planner, data)).toEqual(data)
    expect(scopedFamilyContext({ ...planner, title: 'Outra atividade' }, data)).toBeUndefined()
    const bank = { activity: { type: 'html', html: '<main data-mapa-interesses="7"></main>' } }
    expect(scopedFamilyContext(bank, data)).toEqual(esperado)
    expect(scopedFamilyContext(bank, { topics: [], uses: 0, plan })).toBeUndefined()
    const owner = { userId: 'a', accountId: 'a', subjectKind: 'adult_account' as const }
    const lesson = {
      slug: familyMapLesson,
      blocks: [{ kind: 'interactive', content: planner }],
    } as Parameters<typeof needsFamilyInterests>[1]
    expect(needsFamilyInterests(owner, lesson)).toBe(true)
    expect(needsFamilyInterests({ ...owner, accountId: 'b' }, lesson)).toBe(false)
    expect(needsFamilyInterests(owner, { ...lesson, slug: `${familyMapCourse}-aula-11` })).toBe(
      false,
    )
  })
  test('a leitura de outra aula usa a ficha mais recente e mantém o mapa separado', async () => {
    const db = drizzle(async () => ({
      rows: [
        [plan, 'Plano Telas Aliadas'],
        [{ ...plan, seq: 11 }, 'Plano Telas Aliadas'],
        [{ ed: 7, ...mapa }, 'Mapa de interesses do meu filho'],
      ],
    })) as unknown as Database
    const id = randomUUID()
    expect(
      await readFamilyInterests(
        db,
        { userId: id, accountId: id, subjectKind: 'adult_account' },
        randomUUID(),
      ),
    ).toEqual({ ...esperado, plan })
  })
  test('a consulta exige curso, titular adulto, publicação e revisão vigente do bloco', async () => {
    const userId = randomUUID(),
      courseId = randomUUID()
    const owner = { userId, accountId: userId, subjectKind: 'adult_account' as const }
    const calls: { sql: string; params: unknown[] }[] = []
    const db = drizzle(async (sql, params) => {
      calls.push({ sql, params })
      return {
        rows:
          params.includes(userId) && params.includes(courseId)
            ? [[{ ed: 7, ...mapa }, 'Mapa de interesses do meu filho']]
            : [],
      }
    }) as unknown as Database
    expect(
      await readFamilyInterests(db, { ...owner, subjectKind: 'learner_profile' }, courseId),
    ).toBeUndefined()
    expect(
      await readFamilyInterests(db, { ...owner, accountId: randomUUID() }, courseId),
    ).toBeUndefined()
    expect(calls).toHaveLength(0)
    expect(await readFamilyInterests(db, owner, courseId)).toEqual(esperado)
    if (!calls[0]) throw new Error('Faltou consultar o mapa da conta adulta')
    const { sql, params } = calls[0]
    for (const value of [
      'adult_account',
      userId,
      courseId,
      familyMapCourse,
      familyMapLesson,
      'interactive',
      true,
    ])
      expect(params).toContain(value)
    for (const term of [
      'subject_kind',
      'user_id',
      'account_id',
      'course_id',
      'content_revision',
      'revision',
      'archived_at',
      'is_published',
      'Mapa de interesses do meu filho',
    ])
      expect(sql).toContain(term)
    const other = randomUUID()
    expect(
      await readFamilyInterests(db, { ...owner, userId: other, accountId: other }, courseId),
    ).toBeUndefined()
    expect(await readFamilyInterests(db, owner, randomUUID())).toBeUndefined()
  })
})
