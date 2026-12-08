import {
  StudioSealedManifestSchema,
  studioSealedBlobKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import { materializeStudioGallerySnapshot } from '@sistemazero/core/learning'
import type { MultiplayerErrorCode } from '@sistemazero/core/multiplayer'
import type { SavedProjectRoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { SavedProjectRoomRequest } from '@sistemazero/multiplayer-client/room-protocol'
import type { SavedProjectRules } from '@sistemazero/studio/multiplayer-saved-project'
import type { MultiplayerActor } from '../../domain/actor'
import type { RoomOriginResolution } from '../../domain/ports/room-origin-resolver.port'
import type { SavedProjectArtifacts } from './saved-project-artifacts'
import {
  createSealedCopyReader,
  type SealedRead,
  sealedStorageBase,
  sha256Hex,
  signedLocation,
} from './sealed-copy-reader'

/** O prazo da leitura e da compilação da cópia inteira. */
const RESOLVE_TIMEOUT_MS = 30_000

const unresolved: RoomOriginResolution = { ok: false, reason: 'OWNERSHIP_UNRESOLVED' }
const refused = (reason: MultiplayerErrorCode): RoomOriginResolution => ({ ok: false, reason })

/**
 * A fonte da origem "projeto salvo" (Etapa 6.4, decisão de 08/12/2026): a cópia selada do
 * "Guardado na sua conta", lida pelo servidor nos endereços que o BFF assinou, conferida pelos
 * hashes do recibo e compilada aqui. O cliente nunca manda fonte, regras nem hash.
 *
 * - Só a cópia de quem pede: as chaves têm de ser as do perfil da borda (`x-auth-user-id`), no
 *   endereço físico ou no canônico do sujeito; a de outra pessoa é recusada antes da rede.
 * - O endereço tem de estar na base configurada e no caminho exato da chave.
 * - Bytes comprimidos, o manifesto e cada parte batem com o recibo; parte faltando ou a mais recusa.
 * - As regras e o projeto conferidos ficam na memória do processo para a sala e os jogadores.
 */
export class SavedProjectResolver {
  readonly #base: URL
  readonly #request: typeof fetch

  constructor(
    private readonly deps: {
      storageBase: URL
      allowLoopbackHttp?: boolean
      request?: typeof fetch
      kernelHash: string
      compile: (raw: unknown, kernelHash: string, signal: AbortSignal) => Promise<SavedProjectRules>
      artifacts: SavedProjectArtifacts
      /** O motivo da recusa da cópia, só o nome do erro (endereços assinados não vão ao log). */
      onUnavailable?: (name: string) => void
    },
  ) {
    this.#base = sealedStorageBase(deps.storageBase.href, deps.allowLoopbackHttp)
    this.#request = deps.request ?? fetch
  }

  async resolve(input: {
    readonly actor: MultiplayerActor
    readonly origin: SavedProjectRoomRequest
    readonly now: Date
  }): Promise<RoomOriginResolution> {
    const request = input.origin
    const owner = input.actor.subjectId.toLowerCase()
    const locator = { userId: owner, audience: request.audience, itemId: request.projectId }
    // O endereço canônico do sujeito (Virada) é o físico com o prefixo do tipo de sujeito.
    const canonical = `subject-creations/v1/${request.audience === 'adult' ? 'adult_account' : 'learner_profile'}/`
    const ownKey = (actual: string, physical: string) =>
      actual === physical || actual === canonical + physical
    if (
      !ownKey(
        request.source.storageKey,
        studioSealedBlobKey(locator, request.receipt.nonce, 'sealed'),
      )
    )
      return unresolved
    if (
      request.parts.some(
        (part) =>
          !ownKey(
            part.storageKey,
            studioSealedBlobKey(locator, part.ref.nonce, 'sealed', part.ref.hash),
          ),
      )
    )
      return unresolved
    let mainUrl: string
    const partUrls = new Map<string, { url: string; bytes: number; gzipSha256: string }>()
    try {
      mainUrl = signedLocation(this.#base, request.source)
      for (const part of request.parts)
        partUrls.set(part.ref.hash, {
          url: signedLocation(this.#base, part),
          bytes: part.ref.bytes,
          gzipSha256: part.ref.gzipSha256,
        })
    } catch {
      return unresolved
    }

    const signal = AbortSignal.timeout(RESOLVE_TIMEOUT_MS)
    const read = createSealedCopyReader(this.#request)
    let document: unknown
    try {
      const main: SealedRead = await read(mainUrl, signal)
      if (
        main.compressed.byteLength !== request.receipt.manifestBytes ||
        sha256Hex(main.compressed) !== request.receipt.gzipSha256 ||
        sha256Hex(main.json) !== request.receipt.jsonSha256
      )
        return unresolved
      const manifest = StudioSealedManifestSchema.safeParse(
        JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(main.json)),
      )
      if (
        !manifest.success ||
        JSON.stringify(manifest.data.requirements) !== JSON.stringify(request.receipt.requirements)
      )
        return unresolved
      const used = new Set<string>()
      document = await materializeStudioGallerySnapshot({
        signal,
        readMain: async () => main.json,
        readPart: async (hash, partSignal) => {
          const part = partUrls.get(hash)
          if (!part) throw new Error('parte fora do recibo')
          used.add(hash)
          const bytes = await read(part.url, partSignal)
          if (
            bytes.compressed.byteLength !== part.bytes ||
            sha256Hex(bytes.compressed) !== part.gzipSha256
          )
            throw new Error('parte diferente do recibo')
          return bytes.json
        },
      })
      if (used.size !== partUrls.size) return unresolved
    } catch (error) {
      // Cópia ausente, trocada, acima do teto ou armazenamento fora: nenhuma regra no lugar.
      this.deps.onUnavailable?.(error instanceof Error ? error.name : 'unknown')
      return unresolved
    }

    const compiled = await this.deps.compile(document, this.deps.kernelHash, signal)
    if (!compiled.ok)
      return compiled.reason === 'rules'
        ? refused('RULES_INVALID')
        : compiled.reason === 'document'
          ? unresolved
          : refused('ADAPTER_UNSUPPORTED')
    if (compiled.project.id !== request.projectId) return unresolved
    if (compiled.manifest.kernelHash !== this.deps.kernelHash) return refused('PROTOCOL_MISMATCH')
    const origin: SavedProjectRoomOrigin = {
      kind: 'saved-project',
      projectId: request.projectId,
      revision: request.revision,
      sourceHash: request.receipt.jsonSha256,
      accountId: input.actor.accountId.toLowerCase(),
      profileId: owner,
      audience: request.audience,
    }
    this.deps.artifacts.put(
      origin,
      {
        project: compiled.project,
        rules: compiled.rules,
        declarationRules: compiled.declarationRules,
        rulesHash: compiled.manifest.rulesHash,
      },
      input.now,
    )
    return { ok: true, room: { origin, ownershipReceiptHash: null, manifest: compiled.manifest } }
  }
}
