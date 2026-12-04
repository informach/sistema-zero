import { describe, expect, test } from 'bun:test'
import type { EditorialItemView } from '@sistemazero/core/editorial'
import { myTeachingItems } from '../src/lib/teaching'
import { isAdminRole, isProfessorRole, isTeamRole, roleLabel } from '../src/lib/types'

const ME = '11111111-1111-4111-8111-111111111111'
const OTHER = '22222222-2222-4222-8222-222222222222'
const item = (over: Partial<EditorialItemView>) =>
  ({
    id: crypto.randomUUID(),
    title: 'Item',
    stage: 'producao',
    author: null,
    reviewer: null,
    dueOn: null,
    ...over,
  }) as EditorialItemView

describe('papel Professor no admin (Lote 16)', () => {
  test('entra no painel, mas não é da equipe', () => {
    expect(isAdminRole('professor')).toBe(true)
    expect(isTeamRole('professor')).toBe(false)
    expect(isTeamRole('staff')).toBe(true)
    expect(isProfessorRole('professor')).toBe(true)
    expect(roleLabel('professor')).toBe('Professor')
  })

  test('o que espera por ela: o que ela faz e o que ela revisa, pelo prazo', () => {
    const faz = item({ title: 'Faz', author: { userId: ME, name: 'Bia' }, dueOn: '2026-12-10' })
    const revisa = item({
      title: 'Revisa',
      stage: 'qualificacao',
      author: { userId: OTHER, name: 'Júlio' },
      reviewer: { userId: ME, name: 'Bia' },
      dueOn: '2026-12-05',
    })
    const publicado = item({
      title: 'Pronto',
      stage: 'publicado',
      author: { userId: ME, name: 'Bia' },
    })
    const deOutro = item({ title: 'Outro', author: { userId: OTHER, name: 'Júlio' } })
    expect(myTeachingItems([faz, revisa, publicado, deOutro], ME)).toEqual([
      { item: revisa, why: 'Você revisa.' },
      { item: faz, why: 'Você faz.' },
    ])
  })
})
