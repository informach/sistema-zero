import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { redirect } from 'next/navigation'
import { FazerJunto } from '@/components/familia/minha-familia/fazer-junto'
import { canViewParentArea } from '@/lib/parent-view-session'
import { isOwnCheckoutSession } from '@/server/own-checkout'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Fazer junto' }

/**
 * Fazer junto (Mesa da família, lote 3, 16/12/2026): as oficinas ao vivo, as duplas e as sugestões
 * de biblioteca. `/minha-familia/oficinas` e `/minha-familia/duplas` respondem 308 para cá.
 */
export default async function FazerJuntoPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  const directory = await readParentLearnerDirectory().catch(() => null)
  const kids =
    directory?.kind === 'ok'
      ? directory.value
          .filter((entry) =>
            entry.kind === 'legacy_profile'
              ? entry.profile.admissionState !== 'pending'
              : entry.profile.admission !== 'pending' &&
                entry.profile.guardian.permissions.includes('organize_activities'),
          )
          .map((entry) => ({
            id: parentDirectoryProfileId(entry),
            name: entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
          }))
      : null
  return (
    <FazerJunto kids={kids} viewerId={session.id} compraPelaConta={isOwnCheckoutSession(session)} />
  )
}
