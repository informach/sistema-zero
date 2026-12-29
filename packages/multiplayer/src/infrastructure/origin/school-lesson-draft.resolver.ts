import { creationPartStorageKey, creationStorageKey } from '@sistemazero/core/creations'
import { canonicalLearnerLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { StudioSealedManifestSchema } from '@sistemazero/core/creations/studio-sealed-storage'
import { materializeStudioGallerySnapshot } from '@sistemazero/core/learning'
import type { SchoolLessonDraftRoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { SchoolLessonDraftRoomRequest } from '@sistemazero/multiplayer-client/room-protocol'
import type { SavedProjectRules } from '@sistemazero/studio/multiplayer-saved-project'
import type { MultiplayerActor } from '../../domain/actor'
import type { RoomOriginResolution } from '../../domain/ports/room-origin-resolver.port'
import { type SchoolPlay, SchoolPlayUnavailable } from '../../domain/ports/school-play.port'
import { compileSealedOrigin, SAVED_PROJECT_RESOLVE_TIMEOUT_MS } from './saved-project.resolver'
import type { SavedProjectArtifacts } from './saved-project-artifacts'
import {
  createSealedCopyReader,
  type SealedRead,
  sealedStorageBase,
  sha256Hex,
  signedLocation,
} from './sealed-copy-reader'

const unresolved: RoomOriginResolution = { ok: false, reason: 'OWNERSHIP_UNRESOLVED' }

/**
 * Multiplayer na escola (origem `school-lesson-draft`, aprovada em 23/12/2026): a CÓPIA SELADA do
 * rascunho do bloco do Estúdio da aula que o aluno guarda no tablet da escola, na revisão confirmada,
 * tirada no momento de abrir. Depois de aberta, a sala nunca relê o rascunho vivo: o projeto e as
 * regras conferidos ficam na memória do processo e na cópia durável da sala (retomada), e editar o
 * rascunho não muda a partida em andamento. O projeto de casa ("Guardado na sua conta") nunca é lido
 * por esta origem: as chaves só existem no endereço dos rascunhos da aula. O BFF do tablet
 * pede ao Members a versão confirmada do rascunho (pela sessão do crachá) e assina os endereços; o
 * serviço confere aqui que o rascunho é do próprio aluno ANTES de ler e compilar.
 *
 * - Só a sessão do crachá: a escola e o perfil são os da sessão (nunca do corpo). Fora dela, o
 *   rascunho da aula não abre sala nenhuma. A turma é a de agora do aluno (o serviço das escolas),
 *   conferida antes de ler qualquer byte; sem ela, nada é copiado.
 * - As chaves saem só daqui: o perfil da sessão, a geração do armazenamento, o bloco do Estúdio da
 *   aula e a revisão (e, em cada parte, o hash e a revisão em que subiu). O endereço assinado tem de
 *   ser exatamente o da chave derivada, na base configurada; o de outra pessoa nunca bate.
 * - Os bytes de cada parte e o SHA-256 do JSON dela batem com o pedido; o manifesto selado declara
 *   exatamente as partes pedidas, e o programa é o do bloco. O SHA-256 do manifesto vira a
 *   `sourceHash` da origem.
 * - Compila como o projeto salvo (`compileSealedOrigin`): mesmas regras, mesmo kernel, mesmo teto.
 */
export class SchoolLessonDraftResolver {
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
      /**
       * A turma de agora do aluno (o serviço das escolas). Sem ela, o rascunho da aula não abre: a
       * cópia só é tirada para a turma do aluno.
       */
      school?: SchoolPlay
      /** O motivo da recusa da cópia, só o nome do erro (endereços assinados não vão ao log). */
      onUnavailable?: (name: string) => void
    },
  ) {
    this.#base = sealedStorageBase(deps.storageBase.href, deps.allowLoopbackHttp)
    this.#request = deps.request ?? fetch
  }

  async resolve(input: {
    readonly actor: MultiplayerActor
    readonly origin: SchoolLessonDraftRoomRequest
    readonly now: Date
    readonly signal?: AbortSignal
  }): Promise<RoomOriginResolution> {
    const request = input.origin
    const school = input.actor.school
    // O rascunho da aula só abre sala pela sessão do crachá (a família nunca abre a sala da turma).
    if (!school) return { ok: false, reason: 'HOSTING_UNAVAILABLE' }
    if (input.signal?.aborted) return unresolved
    const profileId = input.actor.subjectId.toLowerCase()
    // A turma de agora do aluno, ANTES de ler qualquer byte: a cópia é da turma dele.
    if (!this.deps.school) return { ok: false, reason: 'SERVICE_UNAVAILABLE' }
    let classId: string
    let standing: Awaited<ReturnType<SchoolPlay['standing']>>
    try {
      standing = await this.deps.school.standing({
        institutionId: school.institutionId,
        profileId,
        sessionId: school.sessionId,
      })
      if (!standing.allowed)
        return {
          ok: false,
          reason: standing.reason === 'session_ended' ? 'ACCESS_ENDED' : 'SPACE_FORBIDDEN',
        }
      classId = standing.classId.toLowerCase()
    } catch (error) {
      if (error instanceof SchoolPlayUnavailable)
        return { ok: false, reason: 'SERVICE_UNAVAILABLE' }
      throw error
    }
    const blockId = request.blockId.toLowerCase()
    let mainUrl: string
    const partUrls = new Map<string, { url: string; bytes: number }>()
    try {
      // O endereço do rascunho: o perfil da sessão, a geração, o bloco e a revisão. Nada do pedido
      // escolhe a pessoa.
      const mainKey = canonicalLearnerLessonCreationObjectKey(
        profileId,
        request.generationCreatedAt,
        creationStorageKey(profileId, 'lesson-studio', blockId, request.revision, 'kids'),
      )
      mainUrl = signedLocation(this.#base, { storageKey: mainKey, url: request.source.url })
      for (const part of request.parts) {
        const key = canonicalLearnerLessonCreationObjectKey(
          profileId,
          request.generationCreatedAt,
          creationPartStorageKey(profileId, 'lesson-studio', blockId, part.hash, part.rev, 'kids'),
        )
        partUrls.set(part.hash, {
          url: signedLocation(this.#base, { storageKey: key, url: part.url }),
          bytes: part.bytes,
        })
      }
    } catch {
      return unresolved
    }

    const deadline = AbortSignal.timeout(SAVED_PROJECT_RESOLVE_TIMEOUT_MS)
    const signal = input.signal ? AbortSignal.any([deadline, input.signal]) : deadline
    let jsonBytes = 0
    let sourceHash: string
    const read = createSealedCopyReader(this.#request)
    let document: unknown
    try {
      const main: SealedRead = await read(mainUrl, signal)
      jsonBytes += main.json.byteLength
      sourceHash = sha256Hex(main.json)
      const manifest = StudioSealedManifestSchema.safeParse(
        JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(main.json)),
      )
      // O manifesto é o do bloco e declara exatamente as partes pedidas (nem uma a mais).
      if (
        !manifest.success ||
        String(manifest.data.program.id).toLowerCase() !== blockId ||
        manifest.data.assets.length !== partUrls.size ||
        manifest.data.assets.some((hash) => !partUrls.has(hash))
      )
        return unresolved
      const used = new Set<string>()
      document = await materializeStudioGallerySnapshot({
        signal,
        readMain: async () => main.json,
        readPart: async (hash, partSignal) => {
          const part = partUrls.get(hash)
          if (!part) throw new Error('parte fora do rascunho')
          used.add(hash)
          const bytes = await read(part.url, partSignal)
          if (bytes.compressed.byteLength !== part.bytes) throw new Error('parte diferente')
          jsonBytes += bytes.json.byteLength
          return bytes.json
        },
      })
      if (used.size !== partUrls.size) return unresolved
    } catch (error) {
      // Rascunho ausente, trocado, acima do teto ou armazenamento fora: nenhuma regra no lugar.
      this.deps.onUnavailable?.(error instanceof Error ? error.name : 'unknown')
      return unresolved
    }

    const origin: SchoolLessonDraftRoomOrigin = {
      kind: 'school-lesson-draft',
      institutionId: school.institutionId,
      classId,
      lessonId: request.lessonId.toLowerCase(),
      blockId,
      revision: request.revision,
      sourceHash,
      profileId,
    }
    const resolution = await compileSealedOrigin(this.deps, {
      document,
      jsonBytes,
      origin,
      projectId: blockId,
      signal,
    })
    // A regra de abrir usa a MESMA resposta do serviço das escolas (uma consulta só).
    return resolution.ok
      ? {
          ok: true,
          room: {
            ...resolution.room,
            schoolStanding: {
              institutionId: school.institutionId,
              profileId,
              sessionId: school.sessionId.toLowerCase(),
              standing,
            },
          },
        }
      : resolution
  }
}
