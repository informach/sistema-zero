import 'server-only'
import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import {
  type AdultPublicIdentity,
  attachAdultPublicIdentities,
  collectAuthorIds,
  redactAuthors,
} from '@sistemazero/member-shell/lib/hub-redact'
import type { HubPage, HubThreadView } from '@/lib/types'
import { readHomeChannels } from '@/server/home-channels'
import { shell } from '@/server/shell-context'

/**
 * Os jogos mais novos do Mural adulto (o canal `parede` do Mural, na ordem Novidades), com o
 * mesmo cuidado do BFF do fórum: o nome do autor só aparece quando o perfil é público AGORA (a
 * identidade é relida no members e falha fechada), e o id cru de terceiros nunca chega à página.
 *
 * `null` quando a leitura falhou (o hub fora): quem chama diz "Não deu para ler agora", nunca zero.
 * `fechado` quando o Hub negou acesso ao espaço.
 * Sem o canal, a página lida é vazia. Só os posts de projeto já aprovados.
 */
export async function readShowcasePage(
  viewerId: string | null,
): Promise<{ items: HubThreadView[]; hasMore: boolean } | 'fechado' | null> {
  try {
    const channels = await readHomeChannels(CREATOR_SHOWCASE_SLUGS.adult)
    if (channels.state === 'fechado') return 'fechado'
    if (channels.state !== 'ok') return null
    const channel = channels.value.find((item) => item.slug === 'parede')
    if (!channel) return { items: [], hasMore: false }
    const page = await shell.hub.listThreads(channel.id, { limit: 12, sort: 'recent' })
    if (page.status !== 200 || !page.body || !Array.isArray(page.body.items)) return null
    const ids = [...collectAuthorIds(page.body)].slice(0, 100)
    const identities = new Map<string, AdultPublicIdentity>()
    if (ids.length > 0) {
      const response = await shell.members.getAdultPublicIdentities(ids).catch(() => null)
      if (response?.status === 200)
        for (const { userId, ...identity } of response.body?.identities ?? [])
          identities.set(userId, identity)
    }
    const safe = redactAuthors(
      attachAdultPublicIdentities(page.body, identities) as HubPage<HubThreadView>,
      viewerId,
    )
    return {
      items: safe.items.filter((thread) => thread.isShowcase && !thread.pending),
      hasMore: Boolean(page.body.hasMore),
    }
  } catch {
    return null
  }
}

/** Os `shown` jogos mais novos do Mural adulto; best-effort: sem canal, sem jogo ou com o hub fora, `[]`. */
export async function loadShowcase(viewerId: string | null, shown = 3): Promise<HubThreadView[]> {
  const page = await readShowcasePage(viewerId)
  return page && page !== 'fechado' ? page.items.slice(0, shown) : []
}
