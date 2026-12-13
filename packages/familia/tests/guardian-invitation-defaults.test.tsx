import { expect, test } from 'bun:test'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import { cleanup, render, waitFor } from '@testing-library/react'
import { GuardianManagementPanel } from '../src/app/(app)/minha-familia/responsaveis/guardian-management-panel'
import { PERMISSION_LABELS } from '../src/app/(app)/minha-familia/responsaveis/guardian-ui'
import { KidsOriginProvider } from '../src/components/familia/parents/kids-origin'
import { unscopedDocument } from './helpers/unscoped-document'

/** Retrato de UI e HTTP substituído: não simula confirmação de identidade ou vínculo. */
test('o convite começa com a mesma gestão já autorizada, inclusive quando quem convida é companheiro', async () => {
  const profile: GuardedProfileSummary = {
    profileId: '44444444-aaaa-4444-8444-444444444444',
    label: 'Lia',
    avatarUrl: null,
    admission: 'ready',
    custodyKind: 'family_account',
    guardian: {
      role: 'companion',
      authorizationVersion: 1,
      permissions: ['read_progress', 'communicate', 'organize_activities', 'manage_consents'],
    },
  }
  const original = globalThis.fetch
  const restoreScope = unscopedDocument()
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const path = String(input)
      if (path.includes('/guardian-governance'))
        return Response.json({
          profileId: profile.profileId,
          canLeave: false,
          changes: [],
          page: { limit: 25, nextCursor: null },
        })
      if (path.includes('/guardians'))
        return Response.json({
          profileId: profile.profileId,
          authorizationVersion: 1,
          guardians: [],
          guardiansNextCursor: null,
          invitations: [],
          invitationsNextCursor: null,
        })
      throw new Error('Transporte não previsto nesta prova de formulário.')
    },
    { preconnect: original.preconnect },
  )
  try {
    const view = render(
      <KidsOriginProvider origin="https://familia.example.test">
        <GuardianManagementPanel profile={profile} userId="22222222-aaaa-4222-8222-222222222222" />
      </KidsOriginProvider>,
    )
    await waitFor(() =>
      expect(view.queryByLabelText('Email da pessoa convidada') !== null).toBe(true),
    )
    for (const permission of profile.guardian.permissions) {
      const control = view.getByLabelText(PERMISSION_LABELS[permission])
      if (!(control instanceof HTMLInputElement)) throw new Error('Controle de permissão ausente.')
      expect(control.checked).toBe(true)
    }
  } finally {
    cleanup()
    globalThis.fetch = original
    restoreScope()
  }
})
