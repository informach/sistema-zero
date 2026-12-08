import { describe, expect, test } from 'bun:test'
import { ScholarshipProgramInputSchema } from '@sistemazero/core/scholarships'
import {
  canDecide,
  canWithdraw,
  errorMessage,
  operationKeeper,
  presetOf,
  programInput,
  SCOPE_PRESETS,
  scopeLabel,
  usage,
} from '../src/app/admin/bolsas/scholarship-model'

const base = {
  name: 'Bolsa Jornada',
  criteria: 'Criança com interesse em criação e família sem condição de pagar.',
  eligibility: 'Famílias diretas',
  periodMonths: 6,
  maxRenewals: 0,
}
const award = (patch: Record<string, unknown>) =>
  ({ state: 'pending', requestedBy: 'equipe-1', ...patch }) as never

describe('P1-09: modelo da tela de bolsas', () => {
  test('cada cobertura do formulário vira um programa válido pelo contrato do Core', () => {
    for (const preset of SCOPE_PRESETS) {
      const input = programInput({
        ...base,
        preset: preset.id,
        maxRenewals: 2,
      })
      expect(ScholarshipProgramInputSchema.safeParse(input).success).toBe(true)
      expect(presetOf(input.scope)).toBe(preset.id)
      expect(input.scope.libraryId === null).toBe(preset.benefits.library === null)
    }
    expect(programInput({ ...base, preset: 'plan' }).renewal).toEqual({ kind: 'none' })
    expect(scopeLabel(programInput({ ...base, preset: 'plan' }).scope)).toBe(
      'Trilhas, ferramentas · até 2 perfis · 6 meses',
    )
  })

  test('quem indicou não decide; equipe sem administração só retira a própria indicação', () => {
    expect(canDecide(award({}), 'admin-2', true)).toBe(true)
    expect(canDecide(award({}), 'equipe-1', true)).toBe(false)
    expect(canDecide(award({}), 'equipe-2', false)).toBe(false)
    expect(canDecide(award({ state: 'active' }), 'admin-2', true)).toBe(false)
    expect(canWithdraw(award({}), 'equipe-1', false)).toBe(true)
    expect(canWithdraw(award({}), 'equipe-2', false)).toBe(false)
    expect(canWithdraw(award({}), 'admin-2', true)).toBe(true)
  })

  test('editar somente o nome preserva uma cobertura fora dos presets', () => {
    const scope = ScholarshipProgramInputSchema.parse({
      ...programInput({ ...base, preset: 'plan' }),
      scope: {
        ...programInput({ ...base, preset: 'plan' }).scope,
        benefits: {
          ...SCOPE_PRESETS[0].benefits,
          familyProfileCapacity: 1,
        },
      },
    }).scope
    expect(presetOf(scope)).toBe(null)
    const edited = programInput({
      ...base,
      name: 'Nome atualizado',
      preset: 'preserve',
      existingScope: scope,
    })
    expect(edited.scope).toEqual(scope)
    expect(edited.name).toBe('Nome atualizado')
  })

  test('bibliotecas novas usam slug e id da seleção publicada, sem lista fixa de temas', () => {
    const library = {
      id: '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f',
      slug: 'matematica-criativa',
      title: 'Matemática criativa',
    }
    const input = programInput({ ...base, preset: 'library', library })
    expect(ScholarshipProgramInputSchema.safeParse(input).success).toBe(true)
    expect(input.scope.libraryId).toBe(library.id)
    expect(input.scope.benefits.library).toBe(library.slug)
    expect(input.scope.benefits.includesNewLibraryPublications).toBe(true)
    expect(input.scope.benefits.libraryProfileCapacity).toBe(2)
    expect(() => programInput({ ...base, preset: 'library' })).toThrow()
  })

  test('nova tentativa reaproveita a operação; conflito e indisponibilidade têm texto próprio', () => {
    const keep = operationKeeper()
    expect(keep('a')).toBe(keep('a'))
    expect(keep('a')).not.toBe(keep('b'))
    expect(errorMessage({ code: 'SCHOLARSHIP_VERSION_CONFLICT', message: 'x' }, 'f')).toContain(
      'Atualize a lista',
    )
    expect(errorMessage({ code: 'SCHOLARSHIP_DEPENDENCY_UNAVAILABLE' }, 'f')).toContain(
      'Nada foi alterado',
    )
    expect(errorMessage({ code: 'OUTRO', message: 'Sem orçamento.' }, 'f')).toBe('Sem orçamento.')
    expect(usage(1, null)).toBe('sem limite')
    expect(usage(1, 3)).toBe('1 de 3')
  })
})
