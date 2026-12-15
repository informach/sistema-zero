import { createRoot } from 'react-dom/client'
import { ParentPageTitle } from '../../src/app/(app)/minha-familia/_components/parent-ui'
import { ProfileEditor } from '../../src/app/(app)/minha-familia/_components/profile-editor'
import { ChildClient } from '../../src/app/(app)/minha-familia/crianca/[id]/child-client'
import type { ProfileView } from '../../src/lib/types'

const profile: ProfileView = {
  id: '44444444-aaaa-4444-8444-444444444444',
  name: 'Lua',
  fullName: 'Lua Teste',
  publicNickname: 'Lua',
  identityConfirmed: true,
  avatarUrl: null,
  whatsapp: null,
  birthDate: '2016-04-10',
  publicProfileEnabled: false,
  sortOrder: 0,
}
const limits = new URLSearchParams(window.location.search).get('view') === 'limits'
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  limits ? (
    <ChildClient
      accountId="33333333-aaaa-4333-8333-333333333334"
      profile={profile}
      photoUrl={null}
      initialTab="limites"
    />
  ) : (
    <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
      <ParentPageTitle
        title="Cadastro da criança"
        text="Confira as informações de Lua na área dos responsáveis."
      />
      <ProfileEditor profile={profile} embedded />
    </main>
  ),
)
