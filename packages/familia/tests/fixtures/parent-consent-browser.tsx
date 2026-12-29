import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ParentConsentCard } from '../../src/app/(app)/minha-familia/_components/consent-card'
import {
  ParentPageTitle,
  SECONDARY_ACTION,
} from '../../src/app/(app)/minha-familia/_components/parent-ui'

const first = '44444444-aaaa-4444-8444-444444444444'
function Fixture() {
  const [profileId, setProfileId] = useState(first)
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
      <ParentPageTitle
        title="Autorizações da criança"
        text="Confira suas escolhas para cada atividade."
      />
      <div className="flex flex-wrap gap-3">
        <button type="button" className={SECONDARY_ACTION} onClick={() => setProfileId(first)}>
          Abrir Lua
        </button>
        <button
          type="button"
          className={SECONDARY_ACTION}
          onClick={() => setProfileId('99999999-aaaa-4999-8999-999999999999')}
        >
          Abrir Sol
        </button>
      </div>
      <ParentConsentCard
        profileId={profileId}
        purpose="live_camera"
        context={{ kind: 'workshop_session', sessionId: '11111111-aaaa-4111-8111-111111111111' }}
      />
    </main>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
