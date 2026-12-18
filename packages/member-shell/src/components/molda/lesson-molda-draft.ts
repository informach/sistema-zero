/**
 * O rascunho do Molda da aula guardado na conta (29/11/2026, tool `lesson-molda`). Molde do
 * `lesson-pinta-draft.ts`, com a forma do Molda: o rascunho É o banco do bloco (um por bloco +
 * perfil, o `namespace` do `<MoldaLesson>`), e o modelo de lá abre porque a semeadura do
 * `<MoldaLesson>` é condicional (o que o banco tem vence o documento inicial).
 *
 * A "outra versão" mora num SEGUNDO banco do mesmo bloco (`<namespace>-outra`), com a mesma
 * identidade de modelo.
 *
 * ⚠️ Toda gravação no banco do bloco (abrir a versão da conta, trocar pela "outra") acontece com a
 * oficina DESMONTADA: o salvamento dela compara a revisão do banco e uma gravação de fora vira
 * conflito. Quem garante isso é o bloco (`molda-block.tsx`); aqui só ficam as regras.
 */
import { moldaContentFingerprint } from '@sistemazero/core/creations/molda-content-fingerprint'
import {
  LESSON_MOLDA_MAX_READ_VERSION,
  type LessonDraftChannel,
  LessonDraftOutdatedError,
  type LessonDraftRemote,
  type LessonDraftUpload,
  lessonMoldaDeclaredFormatVersion,
} from '../../lib/lesson-draft-cloud'
import { decideLessonDraftSeed } from '../../lib/lesson-draft-seed'
import type { MoldaLessonModule } from './molda-loader'

/** O modelo guardado num banco do bloco, no formato que trafega (`sceneToJson`). */
export interface StoredMoldaModel {
  wire: Record<string, unknown>
  name: string
  updatedAt: number
}

/** Um banco do bloco (o de agora ou o da "outra versão"), sem React nem IndexedDB à vista. */
export interface MoldaLessonStore {
  read(): Promise<StoredMoldaModel | null>
  /**
   * Grava o modelo (o JSON de `sceneToJson` ou o objeto) com a identidade do bloco e devolve o que
   * ficou guardado. Outra geração do formato lança `LessonDraftOutdatedError` (só a página nova lê).
   */
  write(wire: unknown): Promise<StoredMoldaModel>
}

/** O banco de verdade, pelo módulo do Molda já carregado. */
export function createMoldaLessonStore(
  mod: Pick<
    MoldaLessonModule,
    'readLessonSceneDraft' | 'replaceLessonSceneDraft' | 'readSceneDocument' | 'sceneToJson'
  >,
  namespace: string,
  documentId: string,
): MoldaLessonStore {
  const stored = (document: Parameters<MoldaLessonModule['sceneToJson']>[0]): StoredMoldaModel => ({
    wire: mod.sceneToJson(document) as unknown as Record<string, unknown>,
    name: document.name,
    updatedAt: document.updatedAt,
  })
  return {
    async read() {
      const document = await mod.readLessonSceneDraft(namespace, documentId)
      return document ? stored(document) : null
    },
    async write(wire) {
      const read = mod.readSceneDocument(wire)
      if (read.status === 'unsupported') throw new LessonDraftOutdatedError()
      if (read.status !== 'valid') throw new Error('O modelo guardado é inválido')
      const document = { ...read.document, id: documentId }
      await mod.replaceLessonSceneDraft(namespace, document)
      return stored(document)
    },
  }
}

export interface MoldaDraftDeps {
  channel: LessonDraftChannel
  blockId: string
  /** O banco do bloco (o que a oficina abre). */
  store: MoldaLessonStore
  /** O banco da "outra versão". */
  backup: MoldaLessonStore
}

const versao = (raw: unknown): number | null => {
  const value = (raw as { formatVersion?: unknown } | null)?.formatVersion
  return typeof value === 'number' ? value : null
}

/**
 * A cópia da conta, baixada e conferida: até o teto de leitura do Molda (3 do Construtor, 4 do
 * Inventor, 5 do Arquiteto, 6 do Visionário) volta; acima dele é página desatualizada. Vale a versão declarada à
 * conta e a do próprio JSON.
 */
async function baixarModelo(remote: LessonDraftRemote): Promise<unknown> {
  const declarada = (remote as { formatVersion?: unknown }).formatVersion
  if (typeof declarada === 'number' && declarada > LESSON_MOLDA_MAX_READ_VERSION)
    throw new LessonDraftOutdatedError()
  const raw = await remote.load()
  const lida = versao(raw)
  if (lida !== null && lida > LESSON_MOLDA_MAX_READ_VERSION) throw new LessonDraftOutdatedError()
  return raw
}

/** Guarda a cópia da conta como a "outra versão" deste navegador. */
export async function keepRemoteModelAsOther(
  deps: Pick<MoldaDraftDeps, 'backup'>,
  remote: LessonDraftRemote,
): Promise<void> {
  await deps.backup.write(await baixarModelo(remote))
}

/**
 * Decide e prepara o banco do bloco ANTES de a oficina montar. `stored` = o banco do bloco tem um
 * modelo (a oficina abre ele); sem nada guardado em lugar nenhum, segue a ordem de sempre
 * (`resolveMoldaLessonSeed`: entrega → começo do professor).
 */
export async function prepareMoldaLessonDraft(
  deps: MoldaDraftDeps & {
    submission: { at: number; fingerprint: string | null } | null
    readSubmission: () => Promise<unknown | null>
  },
): Promise<{
  stored: boolean
  upload: boolean
  other: boolean
  fingerprint: string | null
}> {
  const { channel, blockId, store, backup } = deps
  const local = await store.read().catch(() => null)
  const localFingerprint = local ? await moldaContentFingerprint(local.wire) : null
  let remote: LessonDraftRemote | null = null
  let conheceConta = true
  try {
    remote = await channel.peek(blockId)
  } catch {
    conheceConta = false
  }
  const decisao = decideLessonDraftSeed({
    local: local ? { at: local.updatedAt, fingerprint: localFingerprint } : null,
    mark: channel.mark(blockId),
    cloud: remote
      ? { at: remote.syncedAt, fingerprint: remote.fingerprint, revision: remote.revision }
      : null,
    submission: deps.submission,
    skewMs: remote ? remote.serverNow - Date.now() : 0,
  })
  let aberto: StoredMoldaModel | null = local
  let fingerprint = localFingerprint
  let upload = false
  switch (decisao.open) {
    case 'local': {
      // Só reconheça a base remota depois de preservar a cópia que será substituída.
      if (remote && decisao.backupCloud) await keepRemoteModelAsOther(deps, remote)
      if (remote && decisao.adoptRevision !== null) {
        const anterior = channel.mark(blockId)
        channel.setMark(blockId, {
          revision: decisao.adoptRevision,
          updatedAt: decisao.upload ? (anterior?.updatedAt ?? 0) : (local?.updatedAt ?? 0),
        })
      }
      upload = decisao.upload && conheceConta
      break
    }
    case 'cloud': {
      if (!remote) break
      if (decisao.backupLocal && local) await backup.write(local.wire)
      aberto = await store.write(await baixarModelo(remote))
      fingerprint = await moldaContentFingerprint(aberto.wire)
      channel.setMark(blockId, { revision: remote.revision, updatedAt: aberto.updatedAt })
      break
    }
    case 'submission': {
      const enviado = await deps.readSubmission()
      if (!enviado) break
      if (decisao.backupLocal && local) await backup.write(local.wire)
      aberto = await store.write(enviado)
      fingerprint = await moldaContentFingerprint(aberto.wire)
      upload = conheceConta
      break
    }
    case 'fallback':
      break
  }
  const other = (await backup.read().catch(() => null)) !== null
  return { stored: aberto !== null, upload, other, fingerprint }
}

/** O produtor da subida: relê o banco do bloco na hora de subir. */
export function moldaDraftProducer(
  deps: Pick<MoldaDraftDeps, 'store'>,
  onFingerprint?: (fingerprint: string | null) => void,
): () => Promise<LessonDraftUpload | null> {
  return async () => {
    const model = await deps.store.read()
    if (!model) throw new Error('Não foi possível ler o modelo salvo')
    const fingerprint = await moldaContentFingerprint(model.wire)
    onFingerprint?.(fingerprint)
    return {
      document: model.wire,
      name: model.name,
      kind: 'model',
      updatedAt: model.updatedAt,
      fingerprint,
      // A geração do JSON, com o piso do passo publicado (`lessonMoldaDeclaredFormatVersion`).
      formatVersion: lessonMoldaDeclaredFormatVersion(model.wire),
    }
  }
}

/** Troca o modelo de agora e a "outra versão" de lugar. `false` = não havia outra. */
export async function swapOtherModel(
  deps: Pick<MoldaDraftDeps, 'store' | 'backup'>,
): Promise<boolean> {
  const [atual, outra] = await Promise.all([deps.store.read(), deps.backup.read()])
  if (!outra) return false
  await deps.store.write(outra.wire)
  if (atual) {
    try {
      await deps.backup.write(atual.wire)
    } catch (error) {
      // Sem isto as duas posições ficariam com o mesmo modelo e o de agora sumiria.
      await deps.store.write(atual.wire).catch(() => {})
      throw error
    }
  }
  return true
}

/**
 * Conflito na subida, a regra do Pinta e do Estúdio: conteúdo igual só adota a revisão; senão a
 * da conta fica como a "outra" e, no PRIMEIRO contato deste aparelho com a conta, ela passa para
 * cima (`opened`: o bloco remonta a oficina; ele precisa estar desmontado nessa hora).
 */
export async function resolveMoldaConflict(
  deps: Pick<MoldaDraftDeps, 'store' | 'backup'>,
  remote: LessonDraftRemote,
  firstContact: boolean,
): Promise<{ kept: boolean; opened: boolean; adoptedAt: number | null }> {
  const local = await deps.store.read()
  if (
    local &&
    remote.fingerprint &&
    remote.fingerprint === (await moldaContentFingerprint(local.wire))
  )
    return { kept: false, opened: false, adoptedAt: local.updatedAt }
  await keepRemoteModelAsOther(deps, remote)
  if (!firstContact) return { kept: true, opened: false, adoptedAt: null }
  const opened = await swapOtherModel(deps)
  const aberto = opened ? await deps.store.read() : null
  return { kept: true, opened, adoptedAt: aberto?.updatedAt ?? null }
}
