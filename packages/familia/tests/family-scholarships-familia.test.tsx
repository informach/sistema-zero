import { afterEach, describe, expect, mock, test } from 'bun:test'
import { render, screen, waitFor } from '@testing-library/react'
import {
  FamilyScholarships,
  scholarshipCovers,
} from '../src/components/familia/account/family-scholarships'

/**
 * "Bolsas da família" na Conta › Compras do Família (P1-09, vindas do Kids com o #32): percorre as
 * famílias gerenciáveis, mostra programa, cobertura, período e o nome da criança, some sem bolsa e
 * nunca mostra o motivo da decisão.
 */
const FAMILY = 'a0000000-0000-4000-8000-000000000001'
const CHILD = 'b0000000-0000-4000-8000-000000000001'
const item = {
  awardId: 'c0000000-0000-4000-8000-000000000001',
  programName: 'Bolsa Jornada Sistema Zero',
  covers: { journey: true, freeTools: true, game: false, library: false, profileCapacity: 1 },
  profileIds: [CHILD],
  state: 'active',
  period: { index: 1, startsAt: '2027-01-10T15:00:00.000Z', endsAt: '2027-07-10T15:00:00.000Z' },
  renewable: true,
}
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

function install(scholarships: unknown[]) {
  const calls: string[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL) => {
      const path = String(input)
      calls.push(path)
      if (path.startsWith('/api/familia/familias/criacao'))
        return Response.json({
          families: [
            { familyId: FAMILY, version: 1, label: 'Família', createdAt: item.period.startsAt },
          ],
          page: { limit: 50, nextCursor: null },
        })
      if (path === `/api/familia/familias/${FAMILY}/bolsas`)
        return Response.json({ items: scholarships })
      if (path.startsWith('/api/familia/learners'))
        return Response.json({
          profiles: [
            {
              kind: 'legacy_profile',
              profile: {
                id: CHILD,
                admissionState: 'ready',
                name: 'Lia',
                publicNickname: null,
                identityConfirmed: true,
                avatarUrl: null,
                whatsapp: null,
                birthDate: null,
                publicProfileEnabled: false,
                voiceInputEnabled: false,
                sortOrder: 0,
              },
            },
          ],
          nextCursor: null,
        })
      return Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    }),
    { preconnect: originalFetch.preconnect },
  )
  return calls
}

describe('bolsas da família no Família', () => {
  test('a bolsa com o que cobre, o nome da criança e o prazo', async () => {
    install([item])
    render(<FamilyScholarships />)
    expect(await screen.findByText('Bolsa Jornada Sistema Zero')).toBeTruthy()
    expect(screen.getByText(/Cobre as trilhas e as ferramentas de criação para Lia\./)).toBeTruthy()
    expect(screen.getByText('A equipe pode renovar antes do fim.')).toBeTruthy()
    expect(
      scholarshipCovers({ ...item, covers: { ...item.covers, freeTools: false } } as never),
    ).toBe('as trilhas')
  })

  test('sem bolsa, nada aparece', async () => {
    const calls = install([])
    const view = render(<FamilyScholarships />)
    await waitFor(() =>
      expect(calls.some((path) => path.endsWith(`/familias/${FAMILY}/bolsas`))).toBe(true),
    )
    expect(view.container.textContent).toBe('')
  })
})
