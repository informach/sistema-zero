import { createRoot } from 'react-dom/client'
import { ChildLimits } from '../../src/app/(app)/minha-familia/_components/child-limits'
import { ParentPageTitle } from '../../src/app/(app)/minha-familia/_components/parent-ui'
import { ProfileEditor } from '../../src/app/(app)/minha-familia/_components/profile-editor'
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
  <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
    <ParentPageTitle
      title={limits ? 'Limites e autorizações' : 'Cadastro da criança'}
      text="Confira as informações de Lua na área dos responsáveis."
    />
    {limits ? (
      <ChildLimits profileId={profile.id} name={profile.name} />
    ) : (
      <ProfileEditor profile={profile} embedded />
    )}
  </main>,
)
