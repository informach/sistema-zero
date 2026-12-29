import { createRoot } from 'react-dom/client'
import {
  AccessRightsClient,
  ProfileRights,
} from '../../src/app/admin/membros/direitos/access-rights-client'
import { PlatformProvider } from '../../src/components/admin/platform-provider'
import { setPlatform } from '../../src/components/admin/platform-store'

setPlatform('kids')
const perfil = new URLSearchParams(window.location.search).get('perfil')
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <PlatformProvider initialPlatform="kids">
    <main className="mx-auto max-w-7xl p-4 md:p-10">
      <AccessRightsClient canWrite />
      {/* A ficha da família concede e revoga com o mesmo componente (melhoria do admin). */}
      {perfil ? (
        <section aria-label="Ficha da família">
          <ProfileRights profileId={perfil} canWrite />
        </section>
      ) : null}
    </main>
  </PlatformProvider>,
)
