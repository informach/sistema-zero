import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { parentDirectoryGroups } from '@/app/(app)/minha-familia/parent-directory-presentation'
import { canViewParentArea } from '@/lib/parent-view-session'
import { listChildAvatarsReadonly } from '@/server/members'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'

export type FamilyChildProfile = { id: string; name: string; photoUrl: string | null }

/**
 * As crianças da família (proposta Família 1.8): "A semana do filho" no Início e "Acompanhar" na
 * Jornada. Só quem pode ver a área dos pais; o diretório que falha devolve a lista vazia (a página
 * segue sem a parte das crianças). As fotos são melhor esforço e só quando pedidas.
 */
export async function readFamilyChildren(
  session: SessionUser | null,
  { photos = true }: { photos?: boolean } = {},
): Promise<FamilyChildProfile[]> {
  if (!session || !canViewParentArea(session)) return []
  const directory = await readParentLearnerDirectory().catch(() => null)
  if (directory?.kind !== 'ok') return []
  // Os dois formatos: a criança convertida para a guarda nova (07/12/2026) também é acompanhada.
  const { legacy, guarded } = parentDirectoryGroups(directory.value)
  const children = [
    ...legacy.map((profile) => ({ id: profile.id, name: profile.name, avatarUrl: null })),
    ...guarded.map((profile) => ({
      id: profile.profileId,
      name: profile.label,
      avatarUrl: profile.avatarUrl,
    })),
  ]
  if (!children.length) return []
  const avatars = photos
    ? await listChildAvatarsReadonly(children.map((child) => child.id)).catch(() => null)
    : null
  const found = avatars?.status === 200 ? (avatars.body?.avatars ?? {}) : {}
  return children.map((child) => ({
    id: child.id,
    name: child.name,
    photoUrl: found[child.id]?.photoUrl ?? child.avatarUrl,
  }))
}
