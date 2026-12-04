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
  const { legacy } = parentDirectoryGroups(directory.value)
  if (!legacy.length) return []
  const avatars = photos
    ? await listChildAvatarsReadonly(legacy.map((profile) => profile.id)).catch(() => null)
    : null
  const found = avatars?.status === 200 ? (avatars.body?.avatars ?? {}) : {}
  return legacy.map((profile) => ({
    id: profile.id,
    name: profile.name,
    photoUrl: found[profile.id]?.photoUrl ?? null,
  }))
}
