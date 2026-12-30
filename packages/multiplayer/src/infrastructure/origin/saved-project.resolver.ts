import {
  StudioSealedManifestSchema,
  studioSealedBlobKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import { materializeStudioGallerySnapshot } from '@sistemazero/core/learning'
import type { MultiplayerErrorCode } from '@sistemazero/core/multiplayer'
import type { RoomOrigin, SavedProjectRoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import { studioGameName } from '@sistemazero/core/parent-controls/guardian-studio-games'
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

/**
 * O prazo da leitura, da conferência e da compilação da cópia inteira. Cabe no prazo da borda para
 * criar a sala (10 s, `multiplayer-routes.ts`) com folga para o corpo e a transação: passado o
 * prazo da borda, ninguém espera a resposta. Medida de 08/12/2026: o maior projeto que o Estúdio
 * admite (33 milhões de caracteres de materiais, 22,6 MiB comprimidos) leva de 1,0 a 1,2 s de
 * servidor; a leitura no R2 a 10 MB/s leva mais 2,3 s. Sete segundos dão o dobro dessa soma.
 */
export const SAVED_PROJECT_RESOLVE_TIMEOUT_MS = 7_000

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
    readonly signal?: AbortSignal
  }): Promise<RoomOriginResolution> {
    const request = input.origin
    if (input.signal?.aborted) return unresolved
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

    // O prazo próprio e o de quem pediu: a borda que desistiu cancela a leitura e a compilação.
    const deadline = AbortSignal.timeout(SAVED_PROJECT_RESOLVE_TIMEOUT_MS)
    const signal = input.signal ? AbortSignal.any([deadline, input.signal]) : deadline
    // Os bytes do JSON conferido (manifesto e partes): o tamanho do que a sala vai guardar.
    let jsonBytes = 0
    const read = createSealedCopyReader(this.#request)
    let document: unknown
    try {
      const main: SealedRead = await read(mainUrl, signal)
      jsonBytes += main.json.byteLength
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
          jsonBytes += bytes.json.byteLength
          return bytes.json
        },
      })
      if (used.size !== partUrls.size) return unresolved
    } catch (error) {
      // Cópia ausente, trocada, acima do teto ou armazenamento fora: nenhuma regra no lugar.
      this.deps.onUnavailable?.(error instanceof Error ? error.name : 'unknown')
      return unresolved
    }

    const origin: SavedProjectRoomOrigin = {
      kind: 'saved-project',
      projectId: request.projectId,
      revision: request.revision,
      sourceHash: request.receipt.jsonSha256,
      accountId: input.actor.accountId.toLowerCase(),
      profileId: owner,
      audience: request.audience,
    }
    return compileSealedOrigin(this.deps, {
      document,
      jsonBytes,
      origin,
      projectId: request.projectId,
      signal,
    })
  }
}

/**
 * A parte comum das origens lidas de uma cópia selada (o projeto salvo e o rascunho da aula da
 * escola): compila o documento conferido, prende o projeto ao id esperado e ao kernel desta
 * versão, e reserva o espaço das regras na memória do processo (a sala confirma quando nascer).
 */
export async function compileSealedOrigin(
  deps: {
    kernelHash: string
    compile: (raw: unknown, kernelHash: string, signal: AbortSignal) => Promise<SavedProjectRules>
    artifacts: SavedProjectArtifacts
  },
  input: {
    document: unknown
    jsonBytes: number
    origin: RoomOrigin
    projectId: string
    signal: AbortSignal
  },
): Promise<RoomOriginResolution> {
  const { signal, origin } = input
  const compiled = await deps.compile(input.document, deps.kernelHash, signal)
  if (signal.aborted) return unresolved
  if (!compiled.ok) return compiledRefusal(compiled)
  if (compiled.project.id !== input.projectId) return unresolved
  if (compiled.manifest.kernelHash !== deps.kernelHash) return refused('PROTOCOL_MISMATCH')
  // Só a reserva do espaço: as regras ficam quando a sala nascer (quem cria confirma depois da
  // transação). Sem espaço sem tirar a sala aberta de ninguém, a origem nova espera.
  const hold = deps.artifacts.reserve(
    origin,
    {
      project: compiled.project,
      rules: compiled.rules,
      declarationRules: compiled.declarationRules,
      rulesHash: compiled.manifest.rulesHash,
      ...(compiled.world3dMap ? { engineData: compiled.world3dMap } : {}),
    },
    // O mapa publicado do Mundo 3D também fica na memória da sala.
    input.jsonBytes + (compiled.world3dMap ? JSON.stringify(compiled.world3dMap).length : 0),
  )
  if (!hold) return refused('CAPACITY_REACHED')
  return {
    ok: true,
    room: {
      origin,
      ownershipReceiptHash: null,
      manifest: compiled.manifest,
      hold,
      title: roomTitleOf(compiled.project.name),
      extensions: projectExtensionIds(compiled.project),
    },
  }
}

/**
 * O desfecho do compilador que não abre sala, o mesmo para o projeto salvo e a publicação (MP-27).
 * O mapa do Mundo 3D (studio-runtime): em preparo, a criação é repetida depois; fora do ar, falha
 * fechada; o mundo recusado é das regras, com a dica para a tela. O jogo que manda demais às telas
 * (MP-58, a projeção de saída com deltas) volta `ROOM_OUTPUT_EXCEEDED`.
 */
export function compiledRefusal(
  compiled: Extract<SavedProjectRules, { ok: false }>,
): RoomOriginResolution {
  if (compiled.reason === 'world-map')
    return compiled.state === 'world'
      ? { ok: false, reason: 'RULES_INVALID', ...(compiled.hint ? { hint: compiled.hint } : {}) }
      : {
          ok: false,
          reason: 'OWNERSHIP_UNRESOLVED',
          ...(compiled.state === 'preparing' && compiled.retryAfterMs !== undefined
            ? { retryAfterMs: compiled.retryAfterMs }
            : {}),
        }
  // MP-58: o jogo que projeta passar do teto de saída da sala (com deltas) não abre sala.
  if (compiled.reason === 'output') return refused('ROOM_OUTPUT_EXCEEDED')
  return compiled.reason === 'rules'
    ? compiled.hint
      ? // MP-38: o mundo grande demais tem a frase com a sugestão de simplificar.
        { ok: false, reason: 'RULES_INVALID', hint: compiled.hint }
      : refused('RULES_INVALID')
    : compiled.reason === 'document'
      ? unresolved
      : refused('ADAPTER_UNSUPPORTED')
}

/**
 * O nome do jogo para a sala (MP-48), como o Estúdio guarda: sem caracteres de controle, espaços
 * juntados e no teto do nome do jogo do responsável. Fora disso, `null` (a tela usa um rótulo).
 */
export function roomTitleOf(raw: unknown): string | null {
  return typeof raw === 'string' ? studioGameName(raw) : null
}

/**
 * As extensões instaladas no documento conferido (`installedExtensions[].id`), para a regra de abrir
 * a sala (prova da staging de 25/12/2026: quem ainda vai ganhar a extensão não abre sala com ela).
 * Vêm da cópia que o servidor leu e compilou, nunca do pedido. Entrada fora da forma não vale como
 * extensão (o compilador já recusou o documento inválido); o teto acompanha o contrato com o Members.
 */
export function projectExtensionIds(project: Record<string, unknown>): string[] {
  const installed = project.installedExtensions
  if (!Array.isArray(installed)) return []
  const ids = new Set<string>()
  for (const entry of installed) {
    const id = (entry as { id?: unknown } | null)?.id
    if (typeof id === 'string' && id.length > 0 && id.length <= 64) ids.add(id)
  }
  return [...ids].slice(0, 16)
}
