import { expect, test } from 'bun:test'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import { parentDirectoryEnrichmentTargets } from '../src/app/(app)/minha-familia/parent-directory-presentation'

const guarded = (
  profileId: string,
  role: 'principal' | 'companion',
  permissions: GuardedProfileSummary['guardian']['permissions'],
) => ({ profileId, guardian: { role, permissions, authorizationVersion: 1 } })

test('o segundo responsável com a mesma permissão recebe o mesmo resumo dos aparelhos', () => {
  expect(
    parentDirectoryEnrichmentTargets([], [guarded('filho', 'companion', ['organize_activities'])]),
  ).toEqual(
    parentDirectoryEnrichmentTargets([], [guarded('filho', 'principal', ['organize_activities'])]),
  )
  expect(
    parentDirectoryEnrichmentTargets([], [guarded('filho', 'companion', ['organize_activities'])])
      .grantIds,
  ).toEqual(['filho'])
})

test('papel principal não substitui a permissão para consultar aparelhos', () => {
  expect(
    parentDirectoryEnrichmentTargets([], [guarded('filho', 'principal', ['read_progress'])]),
  ).toEqual({ photoIds: ['filho'], grantIds: [] })
})

test('vitrine de fotos inclui ambos os responsáveis e preserva o legado, sem repetir alvos', () => {
  expect(
    parentDirectoryEnrichmentTargets(
      [{ id: 'legado' }],
      [
        guarded('legado', 'principal', ['organize_activities']),
        guarded('filho', 'companion', ['read_progress']),
      ],
    ),
  ).toEqual({ photoIds: ['legado', 'filho'], grantIds: ['legado'] })
  expect(parentDirectoryEnrichmentTargets([], [])).toEqual({ photoIds: [], grantIds: [] })
})
