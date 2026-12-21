import { ParentChildBandsSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import {
  guardianAttention,
  parentDirectoryGroups,
} from '@/app/(app)/minha-familia/parent-directory-presentation'
import { canViewParentArea } from '@/lib/parent-view-session'
import { listChildAvatarsReadonly } from '@/server/members'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { shell } from '@/server/shell-context'

export type FamilyChildProfile = {
  id: string
  name: string
  photoUrl: string | null
  attention?: ReturnType<typeof guardianAttention>
}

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
    ...legacy.map((profile) => ({
      id: profile.id,
      name: profile.name,
      avatarUrl: null,
      attention: undefined,
    })),
    ...guarded.map((profile) => ({
      id: profile.profileId,
      name: profile.label,
      avatarUrl: profile.avatarUrl,
      attention: guardianAttention(profile),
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
    attention: child.attention,
    photoUrl: found[child.id]?.photoUrl ?? child.avatarUrl,
  }))
}

/**
 * O Família tem duas experiências (redesenho pelo perfil Realizador, 12/12/2026): com perfil de
 * criança, as telas mostram as coisas do filho; sem perfil, tudo é da pessoa e Minha família some.
 * Quando o diretório não responde, a resposta é `true`: esconder a área de quem tem filho por uma
 * falha de leitura seria pior do que mostrar o menu a mais.
 */
export async function familyHasChildren(session: SessionUser | null): Promise<boolean> {
  if (!session || !canViewParentArea(session)) return false
  const directory = await readParentLearnerDirectory().catch(() => null)
  if (directory?.kind !== 'ok') return true
  const { legacy, guarded } = parentDirectoryGroups(directory.value)
  return legacy.length + guarded.length > 0
}

import type { FrameChild } from '@/lib/frame-child'

export type { FrameChild }

/**
 * A moldura do Família (Mesa da família, 15/12/2026): se a família tem criança e quais são, com a
 * faixa de cada uma para o bloco "Crianças" do menu. Uma leitura do diretório (a mesma do
 * `familyHasChildren`) e uma da faixa, ambas em melhor esforço: o diretório fora dá
 * `temCrianca: true` sem nomes (o menu mostra Minha família, sem o bloco), e a faixa fora dá as
 * crianças sem cor (a bolinha fica no marinho).
 */
export async function readFrameChildren(
  session: SessionUser | null,
  { includeBands = true }: { includeBands?: boolean } = {},
): Promise<{ temCrianca: boolean; criancas: FrameChild[] }> {
  if (!session || !canViewParentArea(session)) return { temCrianca: false, criancas: [] }
  const directory = await readParentLearnerDirectory().catch(() => null)
  if (directory?.kind !== 'ok') return { temCrianca: true, criancas: [] }
  const { legacy, guarded } = parentDirectoryGroups(directory.value)
  const children = [
    ...legacy.map((profile) => ({ id: profile.id, name: profile.name })),
    ...guarded.map((profile) => ({ id: profile.profileId, name: profile.label })),
  ]
  if (!children.length) return { temCrianca: false, criancas: [] }
  // O contador do menu só precisa dos nomes. Evita consultar a faixa e a permissão
  // de progresso de cada criança outra vez a cada atualização do contador.
  if (!includeBands)
    return { temCrianca: true, criancas: children.map((child) => ({ ...child, band: null })) }
  const bands = await shell.members
    .getChildBandsReadonly(children.map((child) => child.id))
    .then((response) =>
      response.status === 200 ? ParentChildBandsSchema.safeParse(response.body) : null,
    )
    .catch(() => null)
  const byId = new Map(
    bands?.success ? bands.data.bands.map((fact) => [fact.profileId.toLowerCase(), fact.band]) : [],
  )
  return {
    temCrianca: true,
    criancas: children.map((child) => ({
      ...child,
      band: byId.get(child.id.toLowerCase()) ?? null,
    })),
  }
}
