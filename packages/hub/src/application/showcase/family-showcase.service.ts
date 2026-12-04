import {
  FAMILY_SHOWCASE_LIMIT,
  type FamilyShowcaseItem,
  type FamilyShowcaseView,
  FamilyShowcaseViewSchema,
} from '@sistemazero/core/family-membership'
import { AccessUnavailableError } from '../../domain/hub-errors'
import { NEUTRAL_AUTHOR_LABEL } from '../../domain/identity/adult-author-name'
import type { FamilyShowcaseRosterSource } from '../../domain/ports/family-showcase-roster-source.port'
import type { MembersGateway } from '../../domain/ports/members-gateway.port'
import type { ThreadRepository } from '../../domain/ports/thread-repository.port'
import { type AdultAuthorNames, adultDisplayName } from '../adult-author-names'

const DISPLAY_NAME_MAX = 80

/** Só capa absoluta http(s) vai à tela; o resto vira o fundo padrão. */
function safeCover(url: string | null): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null
  } catch {
    return null
  }
}

function displayName(name: string | undefined): string {
  const trimmed = name?.trim()
  return trimmed ? trimmed.slice(0, DISPLAY_NAME_MAX) : NEUTRAL_AUTHOR_LABEL
}

/**
 * Mural "Da minha família" (proposta Família): lê POR REFERÊNCIA os jogos já publicados por quem
 * é da família AGORA (o roster vem do Auth a cada leitura). Não copia nada e não amplia
 * visibilidade: os jogos já estão no Mural e no `/jogar` público. Quem sai da família ou perde a
 * guarda some na próxima leitura.
 */
export class FamilyShowcaseService {
  constructor(
    private readonly deps: {
      roster?: FamilyShowcaseRosterSource
      threads: Pick<ThreadRepository, 'listFamilyShowcase'>
      adultNames: AdultAuthorNames
      members: Pick<MembersGateway, 'getPublicProfileIdentities'>
    },
  ) {}

  get configured(): boolean {
    return this.deps.roster !== undefined
  }

  async execute(
    actor: Readonly<{ userId: string; sessionId: string }>,
  ): Promise<FamilyShowcaseView> {
    if (!this.deps.roster) throw new AccessUnavailableError()
    let roster: Awaited<ReturnType<FamilyShowcaseRosterSource['read']>>
    try {
      roster = await this.deps.roster.read(actor)
    } catch {
      throw new AccessUnavailableError()
    }
    // Lê o dobro: o mesmo jogo pode ter mais de um post (republicado como novo), e só o mais
    // novo de cada jogo fica.
    const rows = await this.deps.threads.listFamilyShowcase({
      adults: roster.adults,
      children: roster.children,
      limit: FAMILY_SHOWCASE_LIMIT * 2,
    })
    const seen = new Set<string>()
    const unique = rows
      .filter((row) => {
        if (seen.has(row.playId)) return false
        seen.add(row.playId)
        return true
      })
      .slice(0, FAMILY_SHOWCASE_LIMIT)

    const adultIds = [
      ...new Set(unique.filter((r) => r.authorKind === 'adult').map((r) => r.authorId)),
    ]
    const childIds = [
      ...new Set(unique.filter((r) => r.authorKind === 'child').map((r) => r.authorId)),
    ]
    const [adultIdentities, childIdentities] = await Promise.all([
      this.deps.adultNames.current(adultIds),
      this.childNames(childIds),
    ])

    const items: FamilyShowcaseItem[] = unique.map((row) => ({
      threadId: row.threadId,
      playId: row.playId,
      title: row.title.slice(0, 300),
      coverImageUrl: safeCover(row.coverImageUrl),
      createdAt: row.createdAt.toISOString(),
      authorKind: row.authorKind,
      authorId: row.authorId,
      displayName:
        row.authorKind === 'adult'
          ? displayName(adultDisplayName(adultIdentities?.get(row.authorId), null))
          : displayName(childIdentities.get(row.authorId)),
      isViewer: row.authorKind === 'adult' && row.authorId.toLowerCase() === roster.viewerId,
    }))
    return FamilyShowcaseViewSchema.parse({ items })
  }

  /**
   * O apelido público da criança (o mesmo do Mural). Quem pede é o responsável dela, então o
   * apelido vale mesmo com o perfil público desligado. Falha ou ausência = "Criador(a)".
   */
  private async childNames(ids: string[]): Promise<ReadonlyMap<string, string>> {
    const read = this.deps.members.getPublicProfileIdentities
    if (ids.length === 0 || !read) return new Map()
    try {
      const identities = await read.call(this.deps.members, ids)
      return new Map([...identities].map(([id, identity]) => [id, identity.publicNickname]))
    } catch {
      return new Map()
    }
  }
}
