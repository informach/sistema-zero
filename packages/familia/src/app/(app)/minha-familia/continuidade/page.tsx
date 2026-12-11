import { redirect } from 'next/navigation'
import { OwnConsents } from '@/components/familia/consents/consent-choices'
import { ContinuityDirectory } from '@/components/familia/continuity/continuity-directory'
import { ContinuityPreferences } from '@/components/familia/continuity/continuity-preferences'
import { ContinuityRemoval } from '@/components/familia/continuity/continuity-removal'
import { ContinuityStudyAccess } from '@/components/familia/continuity/continuity-study-access'
import { loginHref } from '@/lib/login-next'
import { canViewParentArea } from '@/lib/parent-view-session'
import { readFamilyContinuityPage } from '@/server/family-continuity-page'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { ParentShell } from '../_components/parent-shell'

export const dynamic = 'force-dynamic'
const PATH = '/minha-familia/continuidade'
export default async function FamilyContinuityPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect(loginHref(PATH))
  const view = await readFamilyContinuityPage(session.id, (path) =>
    shell.gateway.gatewayFetch(path, { timeoutMs: 5000 }),
  )
  return (
    <ParentShell active="continuidade" parentName={session.firstName} semAreaDaCrianca>
      <h1 className="sz-h2">Continuidade com acesso próprio</h1>
      {view.ownershipUnavailable && (
        <p role="alert">
          Não foi possível conferir seu acesso próprio agora.{' '}
          <a href={PATH} className="underline">
            Tentar novamente
          </a>
        </p>
      )}
      {view.ownership && (
        <section className="space-y-6" aria-label="Meu perfil e minhas escolhas">
          <h2 className="sz-h2">Seu perfil e suas escolhas</h2>
          {view.preferences ? (
            <>
              <p>
                Perfil: {view.preferences.label}. O histórico e a autoria continuam neste mesmo
                perfil.
              </p>
              <ContinuityStudyAccess userId={session.id} view={view.preferences} />
              <ContinuityPreferences
                userId={session.id}
                profileId={view.ownership.profileId}
                initial={view.preferences}
              />
              <OwnConsents userId={session.id} profileId={view.ownership.profileId} />
              <ContinuityRemoval userId={session.id} profileId={view.ownership.profileId} />
            </>
          ) : (
            <p role="alert">
              Não foi possível conferir as escolhas deste perfil.{' '}
              <a href={PATH} className="underline">
                Tentar novamente
              </a>
            </p>
          )}
        </section>
      )}
      <ContinuityDirectory initial={view.directory} />
    </ParentShell>
  )
}
