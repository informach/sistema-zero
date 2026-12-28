import { createHash } from 'node:crypto'
import type { MultiplayerErrorCode, PublicationBinding } from '@sistemazero/core/multiplayer'
import {
  PUBLICATION_AUTHOR_PATH,
  type PublicationAuthorReply,
  PublicationAuthorReplySchema,
  type PublicationAuthorRequest,
} from '@sistemazero/core/multiplayer/hosted-play'
import { HOSTING_DECISIONS_TOKEN_HEADER } from '@sistemazero/core/multiplayer/hosting-decision'
import type { PublicationRoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import {
  STUDIO_ROOM_PIN_LEASE_MS,
  STUDIO_ROOM_SOURCE_HASH_HEADER,
  STUDIO_ROOM_SOURCE_REVISION_HEADER,
} from '@sistemazero/core/studio/artifact-authorization'
import type { PublicationRoomRequest } from '@sistemazero/multiplayer-client/room-protocol'
import type { SavedProjectRules } from '@sistemazero/studio/multiplayer-saved-project'
import type { MultiplayerActor } from '../../domain/actor'
import type {
  PublicationVisibility,
  PublicationVisibilityVerdict,
} from '../../domain/ports/publication-visibility.port'
import type { RoomOriginResolution } from '../../domain/ports/room-origin-resolver.port'
import {
  compiledRefusal,
  projectExtensionIds,
  roomTitleOf,
  SAVED_PROJECT_RESOLVE_TIMEOUT_MS,
} from './saved-project.resolver'
import type { SavedProjectArtifacts } from './saved-project-artifacts'
import { SEALED_COPY_LIMITS, sealedStorageBase, sha256Hex } from './sealed-copy-reader'

/** Prazo da pergunta do autor ao Members (o mesmo da regra de hospedagem). */
const MEMBERS_TIMEOUT_MS = 3_000
/** Folga do relógio entre o Worker e o serviço no prazo do pin recebido. */
const LEASE_CLOCK_SKEW_MS = 5 * 60_000

const unresolved: RoomOriginResolution = { ok: false, reason: 'OWNERSHIP_UNRESOLVED' }
const refused = (reason: MultiplayerErrorCode): RoomOriginResolution => ({ ok: false, reason })

class PublicationSourceUnavailable extends Error {
  constructor(reason: string) {
    super(reason)
    this.name = 'PublicationSourceUnavailable'
  }
}

/**
 * O recibo de autoria da sala da publicação (`rooms.ownership_receipt_hash`): o SHA-256 em hex do
 * JSON com as chaves em ordem alfabética (`accountId`, `audience`, `profileId`, `publicationId`,
 * `revision`, `sourceHash`), ids em minúsculas. Prende o autor conferido no Members à fonte lida.
 */
export function publicationReceiptHash(input: {
  publicationId: string
  revision: string
  accountId: string
  profileId: string
  audience: 'kids' | 'adult'
  sourceHash: string
}): string {
  const canonical = JSON.stringify({
    accountId: input.accountId.toLowerCase(),
    audience: input.audience,
    profileId: input.profileId.toLowerCase(),
    publicationId: input.publicationId.toLowerCase(),
    revision: input.revision,
    sourceHash: input.sourceHash,
  })
  return createHash('sha256').update(canonical).digest('hex')
}

/** O público de quem pede, como a borda o identificou (a sessão de estudo é a da criança). */
function actorAudience(actor: MultiplayerActor): 'kids' | 'adult' {
  return actor.edge?.['x-auth-kids-context'] !== undefined ? 'kids' : 'adult'
}

/**
 * A fonte da origem "publicação" (MP-27): o jogo publicado no Mural, na revisão ATIVA que o BFF
 * prendeu à sala no studio-runtime (o pin). Falha fechada em cada passo:
 *
 * 1. As capacidades do pin (fonte e lease) têm de estar na ORIGEM exata do studio-runtime do
 *    ambiente (a mesma base de `MP_WORLD_MAP_RUNTIME_URL`), em https (http só em loopback de
 *    teste); fora disso, nenhum pedido de rede.
 * 2. O autor vem do Members (`PUBLICATION_AUTHOR_PATH`, token da regra de hospedagem): só abre o
 *    post visível, com a conta guardada, no público de quem pede. Quem pede pode ser o autor (da
 *    conta dele) ou outra pessoa (MP-45, 28/12/2026): o vínculo é sempre o do autor.
 * 3. A fonte é lida uma vez, sem redirecionamento nem cookie, com teto de bytes; a revisão e o
 *    hash dos cabeçalhos e o SHA-256 dos bytes têm de bater com o pin.
 * 4. O projeto é compilado com o MESMO compilador do projeto salvo, com os mesmos desfechos.
 *
 * As regras só ficam reservadas (`SavedProjectArtifacts`); a sala confirma quando nasce e grava o
 * lease do pin na mesma transação.
 */
export class PublicationOriginSource implements PublicationVisibility {
  readonly #runtime: URL
  readonly #request: typeof fetch
  readonly #maxSourceBytes: number

  constructor(
    private readonly deps: {
      membersUrl: URL
      membersToken: string
      /** A base do studio-runtime do ambiente (a de `MP_WORLD_MAP_RUNTIME_URL`); vale a origem. */
      runtimeBase: URL
      allowLoopbackHttp?: boolean
      request?: typeof fetch
      kernelHash: string
      compile: (raw: unknown, kernelHash: string, signal: AbortSignal) => Promise<SavedProjectRules>
      artifacts: SavedProjectArtifacts
      /** O teto da fonte lida (o mesmo do JSON do projeto salvo; menor só nos testes). */
      maxSourceBytes?: number
      /** O motivo da recusa, só o nome (as capacidades não vão ao log). */
      onUnavailable?: (name: string) => void
    },
  ) {
    this.#runtime = sealedStorageBase(deps.runtimeBase.href, deps.allowLoopbackHttp)
    this.#request = deps.request ?? fetch
    this.#maxSourceBytes = deps.maxSourceBytes ?? SEALED_COPY_LIMITS.jsonBytes
  }

  async resolve(input: {
    readonly actor: MultiplayerActor
    readonly origin: PublicationRoomRequest
    readonly now: Date
    readonly signal?: AbortSignal
  }): Promise<RoomOriginResolution> {
    const { actor, origin: request, now } = input
    if (input.signal?.aborted) return unresolved
    // A escola não abre sala de casa; o convidado nunca hospeda.
    if (actor.school || actor.session?.kind === 'guest') return unresolved
    if (request.audience !== actorAudience(actor)) return unresolved
    if (
      !this.#sameRuntime(request.pin.sourceUrl) ||
      !this.#sameRuntime(request.pin.leaseUrl) ||
      request.pin.leaseUntil <= now.getTime() ||
      request.pin.leaseUntil > now.getTime() + STUDIO_ROOM_PIN_LEASE_MS + LEASE_CLOCK_SKEW_MS
    )
      return unresolved

    const deadline = AbortSignal.timeout(SAVED_PROJECT_RESOLVE_TIMEOUT_MS)
    const signal = input.signal ? AbortSignal.any([deadline, input.signal]) : deadline

    const author = await this.#author(
      { publicationId: request.publicationId.toLowerCase(), audience: request.audience },
      signal,
    )
    if (!author) return unresolved
    if (!author.visible) return refused('PUBLICATION_HIDDEN')
    // Sem conta guardada, o autor não está comprovado: a sala não teria a quem dar o crédito.
    if (author.accountId === null) return unresolved
    // MP-45 (28/12/2026): outra pessoa também abre a sala do jogo VISÍVEL no Mural, no mesmo
    // público; o vínculo continua sendo do autor (crédito, as três salas dele e a reconferência da
    // publicação). Quem pede como o próprio autor tem de ser da conta dele.
    if (
      author.authorId.toLowerCase() === actor.subjectId.toLowerCase() &&
      author.accountId.toLowerCase() !== actor.accountId.toLowerCase()
    )
      return unresolved

    let bytes: Uint8Array
    let document: unknown
    try {
      bytes = await this.#source(request, signal)
      document = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    } catch (error) {
      this.deps.onUnavailable?.(error instanceof Error ? error.name : 'unknown')
      return unresolved
    }

    const compiled = await this.deps.compile(document, this.deps.kernelHash, signal)
    if (signal.aborted) return unresolved
    if (!compiled.ok) return compiledRefusal(compiled)
    if (compiled.manifest.kernelHash !== this.deps.kernelHash) return refused('PROTOCOL_MISMATCH')

    const binding = {
      publicationId: request.publicationId.toLowerCase(),
      revision: request.revision,
      accountId: author.accountId.toLowerCase(),
      profileId: author.authorId.toLowerCase(),
      audience: request.audience,
      ownershipVersion: 1,
      space: { kind: 'public' as const, id: null },
    }
    const origin: PublicationRoomOrigin = { kind: 'publication', binding }
    const hold = this.deps.artifacts.reserve(
      origin,
      {
        project: compiled.project,
        rules: compiled.rules,
        declarationRules: compiled.declarationRules,
        rulesHash: compiled.manifest.rulesHash,
        ...(compiled.world3dMap ? { engineData: compiled.world3dMap } : {}),
      },
      bytes.byteLength + (compiled.world3dMap ? JSON.stringify(compiled.world3dMap).length : 0),
    )
    if (!hold) return refused('CAPACITY_REACHED')
    return {
      ok: true,
      room: {
        origin,
        ownershipReceiptHash: publicationReceiptHash({
          ...binding,
          sourceHash: request.pin.sourceHash,
        }),
        manifest: compiled.manifest,
        hold,
        title: roomTitleOf(compiled.project.name),
        extensions: projectExtensionIds(compiled.project),
        artifactLease: {
          url: request.pin.leaseUrl,
          roomKey: request.pin.roomId.toLowerCase(),
          leaseUntil: new Date(request.pin.leaseUntil),
        },
      },
    }
  }

  /** Capacidade na origem exata do runtime, sem credencial nem fragmento. */
  #sameRuntime(value: string): boolean {
    let url: URL
    try {
      url = new URL(value)
    } catch {
      return false
    }
    return !url.username && !url.password && !url.hash && url.origin === this.#runtime.origin
  }

  /**
   * MP-25: a publicação da sala aberta continua no ar? A mesma pergunta da abertura (o Members
   * pergunta ao Hub): o post tem de estar visível e ser ainda do autor e da conta da sala. Falha da
   * pergunta é `unavailable`, nunca visível nem retirada.
   */
  async visibility(binding: PublicationBinding): Promise<PublicationVisibilityVerdict> {
    const author = await this.#author(
      { publicationId: binding.publicationId, audience: binding.audience },
      AbortSignal.timeout(MEMBERS_TIMEOUT_MS),
    )
    if (!author) return 'unavailable'
    if (!author.visible) return 'hidden'
    return author.authorId.toLowerCase() === binding.profileId.toLowerCase() &&
      author.accountId?.toLowerCase() === binding.accountId.toLowerCase()
      ? 'visible'
      : 'hidden'
  }

  async #author(
    body: PublicationAuthorRequest,
    signal: AbortSignal,
  ): Promise<PublicationAuthorReply | null> {
    let response: Response
    try {
      response = await this.#request(new URL(PUBLICATION_AUTHOR_PATH, this.deps.membersUrl), {
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
        credentials: 'omit',
        headers: {
          'content-type': 'application/json',
          [HOSTING_DECISIONS_TOKEN_HEADER]: this.deps.membersToken,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.any([signal, AbortSignal.timeout(MEMBERS_TIMEOUT_MS)]),
      })
    } catch (error) {
      this.deps.onUnavailable?.(`members-${error instanceof Error ? error.name : 'unknown'}`)
      return null
    }
    if (response.status !== 200) {
      this.deps.onUnavailable?.(`members-status-${response.status}`)
      await response.body?.cancel().catch(() => undefined)
      return null
    }
    let raw: unknown
    try {
      raw = await response.json()
    } catch {
      this.deps.onUnavailable?.('members-invalid-json')
      return null
    }
    const parsed = PublicationAuthorReplySchema.safeParse(raw)
    if (!parsed.success) {
      this.deps.onUnavailable?.('members-invalid-response')
      return null
    }
    return parsed.data
  }

  /** A fonte da revisão presa: uma leitura, conferida pelos cabeçalhos e pelos bytes. */
  async #source(request: PublicationRoomRequest, signal: AbortSignal): Promise<Uint8Array> {
    const response = await this.#request(request.pin.sourceUrl, {
      method: 'GET',
      cache: 'no-store',
      redirect: 'error',
      credentials: 'omit',
      signal,
    })
    const discard = () => response.body?.cancel().catch(() => undefined)
    if (response.status !== 200 || !response.body) {
      await discard()
      throw new PublicationSourceUnavailable(`runtime respondeu ${response.status}`)
    }
    if (
      response.headers.get(STUDIO_ROOM_SOURCE_REVISION_HEADER) !== request.revision ||
      response.headers.get(STUDIO_ROOM_SOURCE_HASH_HEADER) !== request.pin.sourceHash
    ) {
      await discard()
      throw new PublicationSourceUnavailable('revisão ou hash diferentes do pin')
    }
    const declared = Number(response.headers.get('content-length') ?? Number.NaN)
    if (Number.isFinite(declared) && declared > this.#maxSourceBytes) {
      await discard()
      throw new PublicationSourceUnavailable('fonte acima do teto')
    }
    const reader = response.body.getReader()
    const chunks: Uint8Array[] = []
    let size = 0
    try {
      for (;;) {
        const chunk = await reader.read()
        if (chunk.done) break
        size += chunk.value.byteLength
        if (size > this.#maxSourceBytes)
          throw new PublicationSourceUnavailable('fonte acima do teto')
        chunks.push(chunk.value)
      }
    } finally {
      await reader.cancel().catch(() => undefined)
    }
    const bytes = new Uint8Array(Buffer.concat(chunks, size))
    if (sha256Hex(bytes) !== request.pin.sourceHash)
      throw new PublicationSourceUnavailable('bytes diferentes do hash')
    return bytes
  }
}
