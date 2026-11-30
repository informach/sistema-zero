/**
 * O rascunho do Estúdio da aula guardado na conta (10/10/2026): o que roda ANTES de o editor
 * montar (qual versão abrir, e guardar a outra) e o que sobe a cada salvamento.
 *
 * O Estúdio é carregado dinamicamente (Monaco e Blockly não rodam no SSR), então as funções do
 * pacote chegam por parâmetro, nunca por import estático.
 *
 * Toda operação captura o armazenamento da abertura. A fila de subida conserva esse banco
 * mesmo se a criança abrir outro perfil ou o Estúdio completo durante uma espera de rede.
 */
import { studioContentFingerprint } from '@sistemazero/core/creations'
import type { EditableStudioProject as Project } from '@sistemazero/studio'
import {
  type LessonDraftChannel,
  LessonDraftOutdatedError,
  type LessonDraftRemote,
} from '../../lib/lesson-draft-cloud'
import { decideLessonDraftSeed } from '../../lib/lesson-draft-seed'
import { assertStudioLessonSeedCompatibility } from '../../lib/studio-lesson-seed'

type StudioModule = typeof import('@sistemazero/studio')

const AULA = { namespace: '' } as const

export interface StudioDraftDeps {
  studio: Pick<
    StudioModule,
    | 'loadProjectSnapshotForCloud'
    | 'validateCloudProjectSnapshot'
    | 'replaceLocalProject'
    | 'replaceLocalProjects'
    | 'readLocalProjectForReplacement'
    | 'loadProjectSummaryForCloud'
  >
  /** Captured by the opening; never resolved from the current global Studio namespace. */
  storage?: { namespace: string }
  /** Cancel UI preparation after the owning lesson opening ends. Upload producers ignore it. */
  signal?: AbortSignal
  channel: LessonDraftChannel
  blockId: string
  /** O id do rascunho local (`lessonStudioProjectId`). */
  projectId: string
  /** O id da "outra versão" (`lessonStudioBackupProjectId`). */
  backupId: string
  /** Authoritative lesson seed; remote work cannot silently change its environment. */
  initialProject: Project
}

/** A impressão do projeto como está no DISCO (a mesma régua do envio). */
export async function diskFingerprint(
  studio: StudioDraftDeps['studio'],
  projectId: string,
  storage: { namespace: string } = AULA,
): Promise<string | null> {
  const project = await studio.loadProjectSnapshotForCloud(projectId, storage).catch(() => null)
  return project ? studioContentFingerprint(project) : null
}

/** Validate before any active/backup write or revision acknowledgement. */
async function conferir(
  studio: StudioDraftDeps['studio'],
  raw: unknown,
  id: string,
  initialProject?: Project,
) {
  const conferido = await studio.validateCloudProjectSnapshot(
    { ...(raw as Record<string, unknown>), id },
    { expectedId: id },
  )
  if (initialProject)
    assertStudioLessonSeedCompatibility(conferido.project, initialProject, 'cloud')
  return conferido.project as Project
}

/** Grava `raw` como o projeto `id` (conferido antes, substituindo blocos e capa antigos). */
async function gravar(
  studio: StudioDraftDeps['studio'],
  raw: unknown,
  id: string,
  initialProject: Project | undefined,
  storage: { namespace: string },
  expected: import('@sistemazero/studio').LocalProjectReplacementBaseline,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted()
  const project = await conferir(studio, raw, id, initialProject)
  signal?.throwIfAborted()
  const baseline = await studio.replaceLocalProject(project, { ...storage, expected, signal })
  return { project, baseline }
}

/** A recusa diz que o documento é mais NOVO que esta página (só a página atualizada o lê). */
function paginaAntiga(cause: unknown): boolean {
  const erro = cause as { name?: string; code?: string; path?: string } | null
  if (erro?.name !== 'ProjectDocumentError') return false
  return (
    erro.code === 'future-format' ||
    (erro.code === 'invalid-document' && erro.path === '$.blocksState')
  )
}

/**
 * Guarda a cópia da conta como a "outra versão" deste navegador.
 *
 * O servidor só aceita uma revisão do Estúdio depois de conferi-la com o Estúdio do deploy de agora
 * (`validateStudioCreationSnapshot` no commit). Se ESTA página recusa o documento por ser NOVO
 * demais para ela (`ProjectDocumentError` de formato futuro, ou blocos que ela não conhece), é a
 * página que está com o Estúdio antigo: `LessonDraftOutdatedError`, e a fila para de tentar até a
 * página ser atualizada. ⚠️ Outra recusa (ids repetidos, limite de blocos) não melhora com a página
 * nova e segue como falha comum (full review de 11/10/2026).
 */
export async function keepRemoteAsOther(
  deps: StudioDraftDeps,
  remote: LessonDraftRemote,
): Promise<void> {
  const storage = Object.freeze({ namespace: deps.storage?.namespace ?? AULA.namespace })
  deps.signal?.throwIfAborted()
  const [local, other] = await Promise.all([
    deps.studio.readLocalProjectForReplacement(deps.projectId, { ...storage, signal: deps.signal }),
    deps.studio.readLocalProjectForReplacement(deps.backupId, { ...storage, signal: deps.signal }),
  ])
  const raw = await remote.load((local.project?.assets as unknown[] | undefined) ?? [])
  try {
    await gravar(
      deps.studio,
      raw,
      deps.backupId,
      deps.initialProject,
      storage,
      other.baseline,
      deps.signal,
    )
  } catch (cause) {
    if (paginaAntiga(cause)) throw new LessonDraftOutdatedError(cause)
    throw cause
  }
}

/**
 * Decide e prepara o disco antes de o editor abrir. Depois disto, a ordem de sempre
 * (`resolveStudioLessonSeed`: o rascunho local primeiro) já abre a versão certa.
 *
 * Nunca impede a aula de abrir: qualquer falha aqui só deixa o rascunho local como está.
 */
export async function prepareStudioLessonDraft(
  deps: StudioDraftDeps & {
    submission: { at: number; fingerprint: string | null } | null
    readSubmission: () => Promise<Project | null>
    /** The context lookup already failed: open verified local work without another network wait. */
    offline?: boolean
    /** First admission cannot guess that an unavailable account has no previous work. */
    requireRemoteCheck?: boolean
  },
): Promise<{ upload: boolean; other: boolean }> {
  const { studio, channel, blockId, projectId, backupId } = deps
  const storage = Object.freeze({ namespace: deps.storage?.namespace ?? AULA.namespace })
  deps.signal?.throwIfAborted()
  const [observed, otherObserved] = await Promise.all([
    studio.readLocalProjectForReplacement(projectId, { ...storage, signal: deps.signal }),
    studio.readLocalProjectForReplacement(backupId, { ...storage, signal: deps.signal }),
  ])
  const local = observed.project
  if (local) assertStudioLessonSeedCompatibility(local, deps.initialProject, 'local')
  if (deps.offline) {
    if (!local)
      throw new Error('O projeto não está mais neste aparelho. Conecte-se para recuperá-lo.')
    // Do not acknowledge a cloud revision. The existing queue handles reconnect/conflicts.
    const other = await studio.loadProjectSummaryForCloud(backupId, storage).catch(() => null)
    return { upload: true, other: Boolean(other) }
  }
  let remote: LessonDraftRemote | null = null
  let conheceConta = true
  try {
    remote = await channel.peek(blockId, {
      signal: deps.signal
        ? AbortSignal.any([deps.signal, AbortSignal.timeout(15_000)])
        : AbortSignal.timeout(15_000),
    })
  } catch (error) {
    if (deps.signal?.aborted || deps.requireRemoteCheck) throw error
    // Sem resposta da conta (sem internet): segue com o que há aqui; a fila resolve depois.
    conheceConta = false
  }
  deps.signal?.throwIfAborted()
  const skewMs = remote ? remote.serverNow - Date.now() : 0
  const decisao = decideLessonDraftSeed({
    local: local
      ? { at: local.updatedAt, fingerprint: await studioContentFingerprint(local) }
      : null,
    mark: channel.mark(blockId),
    cloud: remote
      ? { at: remote.syncedAt, fingerprint: remote.fingerprint, revision: remote.revision }
      : null,
    submission: deps.submission,
    skewMs,
  })
  const assets = (local?.assets as unknown[] | undefined) ?? []
  let remoteProject: Promise<Project> | undefined
  const readRemote = () => {
    remoteProject ??= (async () => {
      if (!remote) throw new Error('A versão da conta não está disponível.')
      const raw = await remote.load(assets)
      const checked = await studio.validateCloudProjectSnapshot(
        { ...(raw as Record<string, unknown>), id: projectId },
        { expectedId: projectId },
      )
      assertStudioLessonSeedCompatibility(checked.project, deps.initialProject, 'cloud')
      deps.signal?.throwIfAborted()
      return checked.project
    })()
    return remoteProject
  }
  // Adopting a revision authorizes a subsequent overwrite just as replacing the local copy
  // does. Check the remote environment before any mark, backup or upload decision.
  if (
    remote &&
    (decisao.open === 'submission' ||
      (decisao.open === 'local' &&
        (decisao.upload || decisao.adoptRevision !== null || decisao.backupCloud)))
  )
    await readRemote()
  let upload = false
  switch (decisao.open) {
    case 'local': {
      // A marca autoriza sobrescrever a conta: a outra versão precisa existir antes dela.
      if (remote && decisao.backupCloud)
        await gravar(
          studio,
          await readRemote(),
          backupId,
          undefined,
          storage,
          otherObserved.baseline,
          deps.signal,
        )
      if (remote && decisao.adoptRevision !== null) {
        // A conta tem uma revisão que este aparelho ainda não conhecia: passa a ser a base da
        // próxima subida (senão ela seria recusada por base vencida).
        deps.signal?.throwIfAborted()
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
      const incoming = await readRemote()
      if (decisao.backupLocal && local)
        await gravar(
          studio,
          local,
          backupId,
          undefined,
          storage,
          otherObserved.baseline,
          deps.signal,
        )
      const { project: aberto } = await gravar(
        studio,
        incoming,
        projectId,
        deps.initialProject,
        storage,
        observed.baseline,
        deps.signal,
      )
      deps.signal?.throwIfAborted()
      channel.setMark(blockId, { revision: remote.revision, updatedAt: aberto.updatedAt })
      break
    }
    case 'submission': {
      const enviado = await deps.readSubmission()
      if (!enviado) break
      const incoming = await conferir(studio, enviado, projectId, deps.initialProject)
      if (decisao.backupLocal && local)
        await gravar(
          studio,
          local,
          backupId,
          undefined,
          storage,
          otherObserved.baseline,
          deps.signal,
        )
      await gravar(
        studio,
        incoming,
        projectId,
        deps.initialProject,
        storage,
        observed.baseline,
        deps.signal,
      )
      upload = conheceConta
      break
    }
    case 'fallback':
      break
  }
  const other = Boolean(
    await studio.loadProjectSummaryForCloud(backupId, storage).catch(() => null),
  )
  return { upload, other }
}

/** O produtor da subida: relê o disco na hora (sempre o estado mais recente). */
export function studioDraftProducer(
  deps: Pick<StudioDraftDeps, 'studio' | 'storage' | 'blockId' | 'projectId' | 'initialProject'>,
  onFingerprint?: (fingerprint: string | null) => void,
) {
  const storage = Object.freeze({ namespace: deps.storage?.namespace ?? AULA.namespace })
  return async () => {
    const project = await deps.studio.loadProjectSnapshotForCloud(deps.projectId, storage)
    if (!project) throw new Error('Não foi possível ler o projeto salvo')
    assertStudioLessonSeedCompatibility(project, deps.initialProject, 'local')
    const fingerprint = await studioContentFingerprint(project)
    onFingerprint?.(fingerprint)
    return {
      // O índice da conta é por BLOCO: o id do documento é o do bloco (o BFF confere).
      document: { ...project, id: deps.blockId },
      name: project.name,
      kind: project.kind ?? 'classic',
      updatedAt: project.updatedAt,
      fingerprint,
      ...(project.formatVersion !== undefined ? { formatVersion: project.formatVersion } : {}),
    }
  }
}

/** Troca o rascunho de agora e a "outra versão" de lugar; devolve o que passa a abrir. */
export async function swapOtherVersion(deps: StudioDraftDeps): Promise<Project | null> {
  const { studio, projectId, backupId } = deps
  const storage = Object.freeze({ namespace: deps.storage?.namespace ?? AULA.namespace })
  const [atual, outra] = await Promise.all([
    studio.readLocalProjectForReplacement(projectId, { ...storage, signal: deps.signal }),
    studio.readLocalProjectForReplacement(backupId, { ...storage, signal: deps.signal }),
  ])
  if (!outra.project) return null
  const aberta = await conferir(studio, outra.project, projectId, deps.initialProject)
  const replacements = [{ project: aberta, expected: atual.baseline }]
  if (atual.project)
    replacements.push({
      project: await conferir(studio, atual.project, backupId),
      expected: outra.baseline,
    })
  deps.signal?.throwIfAborted()
  await studio.replaceLocalProjects(replacements, { ...storage, signal: deps.signal })
  return aberta
}

/**
 * Conflito na subida (outro aparelho subiu antes). Conteúdo igual: só a revisão é nova. Senão a
 * versão da conta fica guardada como a "outra"; e, no PRIMEIRO contato deste aparelho com a conta
 * (ele abriu sem conseguir perguntar, então o que está aqui pode ser só o modelo inicial), a da
 * conta passa para cima e a daqui vira a "outra". Nada se perde nos dois caminhos.
 *
 * `opened` = o projeto que o editor deve reabrir (só no primeiro contato).
 */
export async function resolveStudioConflict(
  deps: StudioDraftDeps,
  remote: LessonDraftRemote,
  firstContact: boolean,
): Promise<{ kept: boolean; opened: Project | null; adoptedAt: number | null }> {
  const storage = Object.freeze({ namespace: deps.storage?.namespace ?? AULA.namespace })
  const local = await deps.studio.loadProjectSnapshotForCloud(deps.projectId, storage)
  if (local) assertStudioLessonSeedCompatibility(local, deps.initialProject, 'local')
  if (
    local &&
    remote.fingerprint &&
    remote.fingerprint === (await studioContentFingerprint(local))
  ) {
    // A content fingerprint is not an environment grant (e.g. Pro template metadata is outside
    // its scope). Validate the downloaded document even when source bytes appear identical.
    await conferir(
      deps.studio,
      await remote.load(local.assets ?? []),
      deps.projectId,
      deps.initialProject,
    )
    return { kept: false, opened: null, adoptedAt: local.updatedAt }
  }
  await keepRemoteAsOther({ ...deps, storage }, remote)
  if (!firstContact) return { kept: true, opened: null, adoptedAt: null }
  const opened = await swapOtherVersion({ ...deps, storage })
  return { kept: true, opened, adoptedAt: opened?.updatedAt ?? null }
}
