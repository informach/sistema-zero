// Helper PURO (sem `server-only`) — privacidade do aluno na comunidade. Vive em
// `lib/` p/ ser testável (o `routes/hub.ts` é `server-only` e não importa em teste).

/**
 * Esconde o `authorId` CRU de TERCEIROS antes de a thread/comentário chegar ao browser
 * (o UUID opaco nunca sai do servidor para outras pessoas). O id do PRÓPRIO viewer é
 * mantido (ele já o conhece — está no seu JWT) → a UI rotula "Você".
 *
 * **Perfil público (06/2026):** quando o autor é PÚBLICO (`authorPublic` — opt-in dos
 * pais, snapshot no hub), expõe um `authorProfileId` (o id do perfil) como ALVO do link
 * p/ `/crianca/[id]`, mantendo o `authorDisplayName`.
 *
 * **`revealNames` (Clube kids, 07/2026):** com a flag LIGADA (só a vitrine KIDS passa),
 * o `authorDisplayName` (1º nome) é preservado para TODOS — decisão de produto: o avatar
 * é um boneco 3D que a criança monta (não a foto real) e o 1º nome sozinho não é
 * sensível, então o fórum mostra rosto+nome de todos. O LINK ao perfil público
 * (`authorProfileId`) segue GATED no opt-in dos pais. DESLIGADA (fórum adulto) mantém o
 * comportamento original: nome só quando público, senão a UI cai em "Colega".
 * O perfil público em si é o portão VIVO (404 se os pais desligarem depois) — defesa em
 * profundidade contra snapshot velho.
 *
 * Estrutural e tolerante: trata página (`{ items: [...] }`), item único (com
 * `authorId`) e deixa intacto qualquer outra coisa (envelopes de erro, `null` etc.).
 */
const COMENTARIO_DENTRO = 'primeiroComentario'

/**
 * O comentário que vem DENTRO do post (o primeiro comentário do cartão do Mural do Construtor,
 * 11/12/2026) passa pela mesma régua de qualquer comentário: nome, link e foto do autor dele.
 */
function comComentarioDentro<T>(item: T, aplicar: (comentario: unknown) => unknown): T {
  if (!item || typeof item !== 'object' || !(COMENTARIO_DENTRO in item)) return item
  const comentario = (item as Record<string, unknown>)[COMENTARIO_DENTRO]
  if (!comentario || typeof comentario !== 'object') return item
  return { ...item, [COMENTARIO_DENTRO]: aplicar(comentario) } as T
}

export function redactAuthors<T>(
  body: T,
  viewerId: string | null,
  revealNames = false,
  publicLinkKind: 'adult_account' | 'learner_profile' = 'learner_profile',
): T {
  if (!body || typeof body !== 'object') return body

  // Página por cursor: redige cada item.
  if ('items' in body && Array.isArray((body as { items: unknown[] }).items)) {
    const page = body as unknown as { items: unknown[] }
    return {
      ...page,
      items: page.items.map((i) => redactAuthors(i, viewerId, revealNames, publicLinkKind)),
    } as unknown as T
  }

  // Thread/comentário: mantém só se for do próprio viewer.
  if ('authorId' in body) {
    // O comentário de dentro é redigido ANTES de o post do próprio viewer voltar inteiro.
    body = comComentarioDentro(body, (comentario) =>
      redactAuthors(comentario, viewerId, revealNames, publicLinkKind),
    )
    const item = body as unknown as {
      authorId: string | null
      authorKind?: 'adult_account' | 'learner_profile' | 'unknown'
      isOwn?: boolean
      authorPublic?: boolean
      authorDisplayName?: string | null
    }
    if (item.isOwn === true && viewerId !== null && item.authorId === viewerId) return body
    // Terceiro: zera o id cru; expõe o alvo do link SÓ quando o perfil é público.
    const isPublic = item.authorPublic === true
    const authorProfileId =
      isPublic && item.authorKind === publicLinkKind && item.authorId ? item.authorId : null
    return {
      ...item,
      authorId: null,
      authorProfileId,
      // KIDS (`revealNames`): 1º nome de TODOS; ADULTO: só quando público.
      authorDisplayName: revealNames || isPublic ? (item.authorDisplayName ?? null) : null,
    } as unknown as T
  }

  return body
}

export interface AdultPublicIdentity {
  /** Apelido qualificado pelo Auth, ausente/nulo com fonte antiga ou indisponível. */
  nickname?: string | null
  /** A foto do avatar 3D (ausente sem foto). */
  photoUrl?: string
}

/**
 * Adult opt-in is live: a historical Hub snapshot cannot re-enable a private profile.
 *
 * Nome e foto de quem mostra o perfil. Quem NÃO mostra fica sem nada disso, inclusive uma foto que
 * um registro antigo do Hub trouxesse: a escolha da pessoa é lida agora, nunca do retrato. O adulto
 * não tem mais etapa (lote FA, 07/12/2026).
 */
export function attachAdultPublicIdentities(
  body: unknown,
  identities: ReadonlyMap<string, AdultPublicIdentity>,
): unknown {
  if (!body || typeof body !== 'object') return body
  if ('items' in body && Array.isArray(body.items))
    return {
      ...body,
      items: body.items.map((item) => attachAdultPublicIdentities(item, identities)),
    }
  if ('authorId' in body && typeof body.authorId === 'string') {
    // Uma variável nova (e não `body`): reatribuir perderia o estreitamento do `in` acima.
    const item: Record<string, unknown> & { authorId: string } = comComentarioDentro(
      { ...(body as Record<string, unknown>), authorId: body.authorId },
      (comentario) => attachAdultPublicIdentities(comentario, identities),
    )
    if (item.authorKind === 'learner_profile') return item
    const identity = item.authorKind === 'adult_account' ? identities.get(item.authorId) : undefined
    if (!identity)
      return {
        ...item,
        authorPublic: false,
        authorDisplayName: null,
        authorAvatarUrl: null,
      }
    return {
      ...item,
      authorPublic: true,
      authorDisplayName: identity.nickname?.trim() || 'Criador(a)',
      authorAvatarUrl: identity.photoUrl ?? null,
    }
  }
  return body
}

/** O avatar de um autor (do members em lote) para o `attachAuthorAvatars`. */
export interface AuthorAvatarInfo {
  photoUrl: string | null
}

/**
 * Coleta os `authorId` CRUS (ANTES da redação, que os zera) de uma página/item — o BFF
 * usa a lista p/ buscar avatar+nível em LOTE no members. Tolerante (página/item/outro).
 */
export function collectAuthorIds(
  body: unknown,
  into: Set<string> = new Set(),
  kind?: 'adult_account' | 'learner_profile',
): Set<string> {
  if (!body || typeof body !== 'object') return into
  if ('items' in body && Array.isArray((body as { items: unknown[] }).items)) {
    for (const i of (body as { items: unknown[] }).items) collectAuthorIds(i, into, kind)
    return into
  }
  if ('authorId' in body) {
    const comentario = (body as Record<string, unknown>)[COMENTARIO_DENTRO]
    if (comentario && typeof comentario === 'object') collectAuthorIds(comentario, into, kind)
    const id = (body as { authorId: unknown }).authorId
    if (
      typeof id === 'string' &&
      id &&
      (!kind || ('authorKind' in body && body.authorKind === kind))
    )
      into.add(id)
  }
  return into
}

/**
 * Anexa `authorAvatarUrl` a cada tópico/comentário pelo `authorId` CRU (o posto da Jornada saiu no
 * lote FK).
 * Roda ANTES do `redactAuthors` (que zera o id). Estrutural → os campos sobrevivem à
 * redação (que faz `...item`). Autor sem avatar no mapa → item intacto (boneco padrão).
 */
export function attachAuthorAvatars<T>(body: T, avatars: Record<string, AuthorAvatarInfo>): T {
  if (!body || typeof body !== 'object') return body
  if ('items' in body && Array.isArray((body as { items: unknown[] }).items)) {
    const page = body as unknown as { items: unknown[] }
    return {
      ...page,
      items: page.items.map((i) => attachAuthorAvatars(i, avatars)),
    } as unknown as T
  }
  if ('authorId' in body) {
    // Uma variável nova (e não `body`): reatribuir perderia o estreitamento do `in` acima.
    const comDentro = comComentarioDentro(body, (comentario) =>
      attachAuthorAvatars(comentario, avatars),
    )
    const item = comDentro as unknown as { authorId: string | null; authorKind?: unknown }
    const info =
      item.authorKind === 'learner_profile' && item.authorId ? avatars[item.authorId] : undefined
    if (!info) return comDentro
    return { ...item, authorAvatarUrl: info.photoUrl } as unknown as T
  }
  return body
}
