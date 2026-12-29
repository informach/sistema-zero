import 'server-only'
import { createHash } from 'node:crypto'
import {
  creationPartStorageKey,
  creationStorageKey,
  studioContentFingerprint,
} from '@sistemazero/core/creations'
import { canonicalLearnerLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { StudioSealedManifestSchema } from '@sistemazero/core/creations/studio-sealed-storage'
import { readVerifiedCreationGzip, UnverifiedGzipContent } from '@sistemazero/core/http/gzip-file'
import { hasRegionalPintaReference } from '@sistemazero/core/studio/pinta-regional-reference'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import {
  STUDIO_RECORDED_VOICE_REFUSAL,
  studioProjectHasRecordedVoice,
} from '@sistemazero/core/studio/recorded-voice'
import {
  STUDIO_UNRELEASED_EXTENSION_REFUSAL,
  studioProjectUsesUnreleasedExtension,
} from '@sistemazero/core/studio/unreleased-extensions'
import type { EditableStudioProject } from '@sistemazero/studio'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { admitRegionalProjectAssets } from '@sistemazero/studio/pinta-regional-admission'
import { z } from 'zod'
import type { r2GetObjectUgc } from './r2'

/**
 * C4 (Sistema Zero Escola, S03): abrir o jogo do mural da escola. O serviço das escolas decidiu
 * quem vê e o Members devolveu a versão confirmada do rascunho da aula (a revisão, as partes e a
 * geração do autor). Aqui o BFF deriva sozinho os endereços, lê os bytes no servidor (nenhum
 * endereço assinado vai ao navegador: revogar vale também nos arquivos), monta o projeto e confere a
 * impressão do conteúdo contra a da versão aprovada.
 *
 * D2: o mural abre os jogos de blocos e JavaScript (o Clássico), de Python (o documento da versão 3,
 * Clássico ou árvore do Pro) e do Estúdio Pro, com a mesma régua. O projeto montado aqui é o que o
 * player recebe; o Python roda no ambiente da aula (`school-wall-runtime.ts` pede a decisão) e o Pro
 * pelo compilador remoto do Pro, nunca fora do quadro isolado que a aula usa.
 */

const LIMITS = { compressedBytes: 24 * 1024 * 1024, jsonBytes: 24 * 1024 * 1024 }
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const digest = (value: string) => createHash('sha256').update(value).digest('hex')

export type SchoolWallStorage = { open: typeof r2GetObjectUgc }

/** O programa sem o Multiplayer na lista das extensões (só para a regra das extensões em construção). */
function withoutMultiplayer(program: Record<string, unknown>): Record<string, unknown> {
  const installed = program.installedExtensions
  return Array.isArray(installed)
    ? {
        ...program,
        installedExtensions: installed.filter(
          (extension) =>
            !extension ||
            typeof extension !== 'object' ||
            (extension as { id?: unknown }).id !== 'multiplayer',
        ),
      }
    : program
}

/** O jogo guardado não confere com a versão aprovada (ou o arquivo não é o esperado). */
export class SchoolWallFileInvalidError extends Error {
  readonly code = 'SCHOOL_WALL_FILE_INVALID'
  constructor() {
    super('Não deu para abrir este jogo: ele não confere com a versão aprovada.')
  }
}

/**
 * D2: o jogo usa uma extensão ainda em construção (hoje, o Multiplayer escondido, que só a equipe
 * instala). Não vai ao mural nem abre nele enquanto ela estiver escondida.
 */
export class SchoolWallUnreleasedExtensionError extends Error {
  readonly code = 'SCHOOL_WALL_UNRELEASED_EXTENSION'
  constructor() {
    super(STUDIO_UNRELEASED_EXTENSION_REFUSAL)
  }
}

/**
 * Proteção do menor (07/12/2026): o jogo tem a voz gravada da criança (as falas da Cena Viva). Não
 * vai ao mural da escola nem abre nele: o mural é visto pela turma. A mensagem é a frase de quem
 * manda (a do core); quem só joga (o colega, a professora) recebe a frase neutra, escolhida por quem
 * responde (`STUDIO_RECORDED_VOICE_VIEWER_REFUSAL`).
 */
export class SchoolWallRecordedVoiceError extends Error {
  readonly code = 'SCHOOL_WALL_RECORDED_VOICE'
  constructor() {
    super(STUDIO_RECORDED_VOICE_REFUSAL)
  }
}

/** O armazenamento não respondeu agora. */
export class SchoolWallFileUnavailableError extends Error {
  readonly code = 'SCHOOL_WALL_FILE_UNAVAILABLE'
  constructor() {
    super('Não deu para abrir este jogo agora. Tente de novo.')
  }
}

/** O que o Members devolve para abrir o jogo (o serviço das escolas repassa como veio). */
export const SchoolWallDownloadSchema = z.object({
  profileId: z.uuid(),
  lessonId: z.uuid(),
  blockId: z.uuid(),
  item: z.object({
    revision: z.number().int().positive(),
    contentFingerprint: z.string().regex(/^v[12]:[a-f0-9]{64}$/),
  }),
  storageRef: z.string().min(1).max(512),
  parts: z
    .array(
      z.strictObject({
        hash,
        bytes: z.number().int().positive(),
        rev: z.number().int().positive(),
      }),
    )
    .max(128),
  generationCreatedAt: z.string(),
})
export type SchoolWallDownload = z.infer<typeof SchoolWallDownloadSchema>

async function readBlob(
  storage: SchoolWallStorage,
  key: string,
  remaining: number,
  signal: AbortSignal,
  expectedBytes?: number,
) {
  signal.throwIfAborted()
  const blob = await storage.open(key, signal)
  if (!blob || blob.contentLength === null || blob.contentLength > LIMITS.compressedBytes)
    throw new SchoolWallFileInvalidError()
  if (expectedBytes !== undefined && blob.contentLength !== expectedBytes)
    throw new SchoolWallFileInvalidError()
  return readVerifiedCreationGzip(
    blob,
    { bytes: blob.contentLength },
    { compressedBytes: LIMITS.compressedBytes, jsonBytes: remaining },
    signal,
  )
}

/**
 * Os endereços do rascunho do bloco do Estúdio da aula, derivados só do perfil, da geração, do bloco
 * e da revisão (e, em cada parte, do hash e da revisão em que subiu). O endereço que o Members
 * indicou tem de ser o derivado; outro rascunho nunca entra no lugar.
 */
export function schoolLessonDraftKeys(download: SchoolWallDownload): {
  main: string
  parts: Array<{ hash: string; bytes: number; rev: number; key: string }>
} {
  const profileId = download.profileId.toLowerCase(),
    blockId = download.blockId.toLowerCase()
  const main = canonicalLearnerLessonCreationObjectKey(
    profileId,
    download.generationCreatedAt,
    creationStorageKey(profileId, 'lesson-studio', blockId, download.item.revision, 'kids'),
  )
  if (download.storageRef !== main) throw new SchoolWallFileInvalidError()
  return {
    main,
    parts: download.parts.map((part) => ({
      hash: part.hash,
      bytes: part.bytes,
      rev: part.rev,
      key: canonicalLearnerLessonCreationObjectKey(
        profileId,
        download.generationCreatedAt,
        creationPartStorageKey(profileId, 'lesson-studio', blockId, part.hash, part.rev, 'kids'),
      ),
    })),
  }
}

/** O jogo conferido: o projeto, a versão do envio e de onde ele veio (o autor, a aula e o bloco). */
export interface SchoolWallProject {
  project: EditableStudioProject
  revision: number
  contentFingerprint: string
  source: { profileId: string; lessonId: string; blockId: string }
}

/**
 * Lê e confere o jogo. `expected` (opcional) prende ainda o bloco, a aula, a revisão e a impressão
 * que a tela recebeu do serviço. Devolve o projeto pronto para o player do Estúdio (qualquer linguagem).
 */
export async function readSchoolWallProject(input: {
  raw: unknown
  storage: SchoolWallStorage
  signal: AbortSignal
  expected?: {
    profileId?: string
    lessonId?: string
    blockId?: string
    revision?: number
    contentFingerprint?: string
  }
  /**
   * Multiplayer na escola: a sala da turma abre o jogo COM o Multiplayer (a extensão que só a sala
   * usa); as outras extensões em construção continuam recusadas. Ausente = a regra do mural.
   */
  multiplayerRoom?: true
}): Promise<SchoolWallProject> {
  let download: SchoolWallDownload
  let main: string
  let parts: Array<{ hash: string; bytes: number; key: string }>
  try {
    download = SchoolWallDownloadSchema.parse(input.raw)
    const profileId = download.profileId.toLowerCase(),
      blockId = download.blockId.toLowerCase(),
      expected = input.expected ?? {}
    if (
      (expected.profileId !== undefined && expected.profileId.toLowerCase() !== profileId) ||
      (expected.lessonId !== undefined &&
        expected.lessonId.toLowerCase() !== download.lessonId.toLowerCase()) ||
      (expected.blockId !== undefined && expected.blockId.toLowerCase() !== blockId) ||
      (expected.revision !== undefined && expected.revision !== download.item.revision) ||
      (expected.contentFingerprint !== undefined &&
        expected.contentFingerprint !== download.item.contentFingerprint)
    )
      throw new SchoolWallFileInvalidError()
    // O endereço só sai daqui: o perfil, a geração, o bloco e a revisão.
    const keys = schoolLessonDraftKeys(download)
    main = keys.main
    parts = keys.parts
  } catch {
    throw new SchoolWallFileInvalidError()
  }
  const signal = AbortSignal.any([input.signal, AbortSignal.timeout(30_000)])
  try {
    let remaining = LIMITS.jsonBytes
    const manifest = await readBlob(input.storage, main, remaining, signal)
    remaining -= manifest.jsonBytes
    const document = StudioSealedManifestSchema.parse(JSON.parse(manifest.text))
    // D2: as extensões instaladas estão no programa do manifesto; a extensão escondida não vai.
    if (
      studioProjectUsesUnreleasedExtension(
        input.multiplayerRoom ? withoutMultiplayer(document.program) : document.program,
      )
    )
      throw new SchoolWallUnreleasedExtensionError()
    const byHash = new Map(parts.map((part) => [part.hash, part]))
    if (
      document.program.id !== download.blockId.toLowerCase() ||
      document.assets.length !== parts.length ||
      document.assets.some((partHash) => !byHash.has(partHash))
    )
      throw new SchoolWallFileInvalidError()
    const assets: unknown[] = []
    for (const partHash of document.assets) {
      const part = byHash.get(partHash)
      if (!part) throw new SchoolWallFileInvalidError()
      const bytes = await readBlob(input.storage, part.key, remaining, signal, part.bytes)
      remaining -= bytes.jsonBytes
      if (digest(bytes.text) !== part.hash) throw new SchoolWallFileInvalidError()
      assets.push(JSON.parse(bytes.text))
    }
    const regionalMaterials = await admitRegionalProjectAssets(assets, signal)
    if (
      (assets.some(hasRegionalPintaReference) ? 'pinta-region-5' : 'legacy') !==
      document.requirements.materials
    )
      throw new SchoolWallFileInvalidError()
    const raw = copyStudioProjectJson({ ...document.program, assets })
    // O documento que o editor não abre inteiro (forma torta, versão nova) é um jogo que não abre.
    const project = await prepareEditableStudioProject(raw, { regionalMaterials }).catch(() => {
      throw new SchoolWallFileInvalidError()
    })
    if (!project || project.id !== download.blockId.toLowerCase())
      throw new SchoolWallFileInvalidError()
    // A linguagem do projeto é a que o manifesto selado declarou (Python sempre explícito).
    if (
      (project.programmingLanguage ?? 'javascript') !==
      (document.requirements.programmingLanguage ?? 'javascript')
    )
      throw new SchoolWallFileInvalidError()
    // A impressão do conteúdo é a da versão aprovada: outro jogo nunca abre no lugar dele.
    if ((await studioContentFingerprint(raw)) !== download.item.contentFingerprint)
      throw new SchoolWallFileInvalidError()
    // A voz gravada da criança não vai à turma (mandar e jogar, no Kids e no Escola).
    if (studioProjectHasRecordedVoice(project)) throw new SchoolWallRecordedVoiceError()
    return {
      project,
      revision: download.item.revision,
      contentFingerprint: download.item.contentFingerprint,
      source: {
        profileId: download.profileId.toLowerCase(),
        lessonId: download.lessonId.toLowerCase(),
        blockId: download.blockId.toLowerCase(),
      },
    }
  } catch (error) {
    input.signal.throwIfAborted()
    if (
      error instanceof SchoolWallUnreleasedExtensionError ||
      error instanceof SchoolWallRecordedVoiceError
    )
      throw error
    if (
      error instanceof SchoolWallFileInvalidError ||
      error instanceof UnverifiedGzipContent ||
      error instanceof SyntaxError ||
      error instanceof z.ZodError
    )
      throw new SchoolWallFileInvalidError()
    throw new SchoolWallFileUnavailableError()
  }
}
