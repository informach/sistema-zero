// Import do MÓDULO PURO (não do barrel #blockly): o service vive no chunk do
// núcleo e não pode arrastar Blockly (workspaceState → buildIR → blockly/core).
import { isBlocksStateEmpty } from '../blockly/blocksStateShape'
import { isPythonProject, type EditableStudioProject as Project } from '../core/editableProject'
import { withoutProjectSession } from '../core/projectSession'
import {
  hasStaleJavaScriptBridgeBlocks,
  snapshotProjectWithCurrentAuthority,
} from '../state/bridgeAuthority'
import { flushProjectOperations, registerProjectPersistence } from '../state/projectOperations'
import { installLocalRevision, readLocalRevision } from '../state/projectStorageRevision'
import type { BlocksHydrationStatus, ProjectStoreApi } from '../state/projectStore'
import type { StudioPersistenceAdapter } from './types'

const AUTOSAVE_DELAY_DEFAULT = 1000
let autosaveDelay = AUTOSAVE_DELAY_DEFAULT

/**
 * Encurta o debounce do autosave em testes — bun:test não tem fake timers,
 * então os testes usam timers reais com um delay curto. O playground também o
 * usa, só com `?autosave-ms=`, para os e2e do flush de saída (ver `App.tsx`).
 */
export function setAutosaveDelayForTests(ms: number | null): void {
  autosaveDelay = ms ?? AUTOSAVE_DELAY_DEFAULT
}

/**
 * TETO da espera do autosave (11/09/2026). O debounce é só de borda final: cada edição a menos
 * de 1 s da anterior empurra a gravação, e quem edita sem parar nunca grava. Se o navegador
 * fecha sem avisar a página (a aba descartada no iPad, um travamento), o trecho inteiro se
 * perde. Com o teto, a gravação sai no máximo 5 s depois da PRIMEIRA edição ainda não gravada.
 */
const AUTOSAVE_MAX_WAIT_DEFAULT = 5000
let autosaveMaxWait = AUTOSAVE_MAX_WAIT_DEFAULT

/** O teto do autosave em testes (e no `?autosave-ms=` do playground), como o debounce. */
export function setAutosaveMaxWaitForTests(ms: number | null): void {
  autosaveMaxWait = ms ?? AUTOSAVE_MAX_WAIT_DEFAULT
}

// Teto da restauração em 2º plano dos blocos: passado disso o status vira
// 'failed' (a UI destrava; a partição salva segue PROTEGIDA até resolver). Uma
// resolução tardia ainda restaura normalmente — o timeout só solta a espera.
const BLOCKS_HYDRATION_TIMEOUT_DEFAULT_MS = 10_000
let blocksHydrationTimeoutMs = BLOCKS_HYDRATION_TIMEOUT_DEFAULT_MS

/** Encurta o timeout da restauração dos blocos em testes (timers reais). */
export function setBlocksHydrationTimeoutForTests(ms: number | null): void {
  blocksHydrationTimeoutMs = ms ?? BLOCKS_HYDRATION_TIMEOUT_DEFAULT_MS
}

/** Contexto do `onChange`: distingue um autosave do debounce de um flush de
 * fechamento (pagehide/unmount/save). No flush o host deve usar um transporte
 * keepalive (navigator.sendBeacon / fetch keepalive) — a biblioteca não pode. */
export interface ChangeContext {
  reason: 'autosave' | 'flush'
}

/** Callbacks do host. Mutável de propósito: o <Studio> re-aponta a cada render. */
export interface PersistenceHandlers {
  onChange?: (project: Project, ctx?: ChangeContext) => void
  onSave?: (project: Project) => void | Promise<void>
  onError?: (error: { kind: 'persistence'; message: string }) => void
}

export interface PersistenceService {
  handlers: PersistenceHandlers
  /** Optional local lifecycle capability; never infers authority for remote adapters. */
  beginOpening(id: string, options?: { signal?: AbortSignal }): () => void
  /**
   * Liga autosave (subscribe no store) + flush em pagehide/beforeunload e quando a aba fica
   * escondida. Devolve o detach.
   */
  attach(): () => void
  /** Restaura partes pesadas omitidas pelo load rápido, sem bloquear a abertura. */
  hydrateAfterLoad(project: Project): void
  /** Salvar explícito (botão Salvar / handle.save()): cancela o debounce e persiste já. */
  save(): Promise<void>
  /** Saves a complete original copy before activating the Pro document. */
  promoteToPro(): Promise<void>
  /** Cancel pending autosaves while an external writer owns the project. */
  suspend(): void
  resume(): void
  /** Tem onde persistir? false = persistence 'none' (host salva via onChange/onSave). */
  readonly hasAdapter: boolean
}

export interface PersistenceCoordination {
  /** Materializa buffers síncronos dos editores antes de qualquer snapshot de saída. */
  flushPendingEditorEdits?: () => void
}

interface PendingAutosave {
  timer: ReturnType<typeof setTimeout>
  project: Project
  /** Quando veio a PRIMEIRA edição ainda não gravada (a régua do teto do autosave). */
  since: number
}

interface ServiceInternals {
  readonly scopeIdentity: string
  clearTimerFor(projectId: string): void
  /** Descarrega o projeto desta instância se for o id apagado (null no store). */
  unloadIfLoaded(projectId: string): void
}

// Registro global dos serviços vivos: `deleteProject` (ação fora do ciclo do
// serviço) cancela autosaves pendentes do projeto excluído em TODAS as
// instâncias — senão um timer em voo re-persistiria o projeto apagado.
const liveServices = new Set<ServiceInternals>()

// IDs marcados como excluídos enquanto um save pode estar EM VOO. Cancelar só os
// timers pendentes não basta: um autosave que já passou do debounce removeu sua
// entrada de `pending` e está aguardando `adapter.save` (lento/remoto) quando o
// delete chega — o projeto não está mais em `pending`, então `clearTimerFor` não
// acha nada, o `delMany` apaga e o save em voo RE-PERSISTE o apagado. Marcar o
// id aqui faz `persistAndMark` abortar antes e depois do await.
//
// É um Map id→timestamp (não um Set) só para limitar o crescimento: cada delete
// vazaria um ULID (~26 chars) PARA SEMPRE. A poda é lazy, numa janela de graça
// MAIOR que qualquer save realista — NÃO se pode limpar na resolução do delMany
// (reabriria a corrida de ressurreição que o guard pós-await fecha). A semântica
// da cerca é idêntica à do Set; só o crescimento fica limitado.
const DELETED_FENCE_GRACE_MS = 60_000
const deletedProjects = new Map<string, number>()

function scopedProjectIdentity(scopeIdentity: string, projectId: string): string {
  return `${scopeIdentity}\u0000${projectId}`
}

/** Remove marcas de exclusão mais velhas que a janela de graça. A cerca já fez
 * seu papel (o save em voo daquele id já terminou há muito); a entrada só ocupa
 * memória. Idempotente e barato — roda nas bordas (marcar/checar). */
function pruneDeletedFence(now: number): void {
  if (deletedProjects.size === 0) return
  for (const [id, deletedAt] of deletedProjects) {
    if (now - deletedAt >= DELETED_FENCE_GRACE_MS) deletedProjects.delete(id)
  }
}

/** A cerca ainda vale para este id? (excluído há menos que a janela de graça.)
 * Poda lazy de passagem para limitar o crescimento do Map. */
function isFenced(scopeIdentity: string, projectId: string): boolean {
  const identity = scopedProjectIdentity(scopeIdentity, projectId)
  const deletedAt = deletedProjects.get(identity)
  if (deletedAt === undefined) return false
  const now = Date.now()
  if (now - deletedAt >= DELETED_FENCE_GRACE_MS) {
    deletedProjects.delete(identity)
    return false
  }
  return true
}

export function cancelPendingAutosavesFor(projectId: string, scopeIdentity = 'external'): void {
  const now = Date.now()
  pruneDeletedFence(now)
  deletedProjects.set(scopedProjectIdentity(scopeIdentity, projectId), now)
  for (const service of liveServices) {
    if (service.scopeIdentity !== scopeIdentity) continue
    service.clearTimerFor(projectId)
    // Fecha a janela de ressurreição ALÉM da janela de graça: um editor aberto
    // noutra instância com este projeto carregado continuaria sujo e, ao expirar
    // a cerca, re-persistiria o id apagado. Descarregá-lo de TODAS as instâncias
    // (project:null) garante que nenhum store volte a agendar um save desse id.
    service.unloadIfLoaded(projectId)
  }
}

function formatPersistenceError(err: unknown): string {
  const detail = err instanceof Error ? err.message : String(err)
  return detail ? `Falha ao salvar projeto: ${detail}` : 'Falha ao salvar projeto.'
}

/**
 * Agendador de persistência de UMA instância do <Studio>. Observa o
 * projectStore e, a cada mutação, agenda um autosave debounced (1 s, com teto
 * de 5 s desde a primeira edição não gravada) que:
 *   1. emite `onChange` com o snapshot completo (SEMPRE — inclusive com
 *      persistence 'none', é assim que o host persiste no backend);
 *   2. persiste no adapter (se houver) e marca salvo/erro no store.
 * Qualquer adapter ganha o autosave de graça; o flush roda em
 * pagehide/beforeunload/detach, quando a aba fica escondida e no salvar explícito.
 */
export function createPersistenceService(
  store: ProjectStoreApi,
  adapter: StudioPersistenceAdapter | null,
  coordination: PersistenceCoordination = {},
): PersistenceService {
  const serviceScopeIdentity = adapter?.scopeIdentity ?? 'external'
  const pending = new Map<string, PendingAutosave>()
  // Capturados no attach: duas instâncias já ligadas não mudam de debounce (nem
  // de teto) se outra instância (ou outro arquivo de teste concorrente) ajustar o
  // default. Em produção os valores continuam 1 s e 5 s; nos testes elimina
  // interferência global entre serviços que exercitam corridas temporais em paralelo.
  let attachedAutosaveDelay = autosaveDelay
  let attachedAutosaveMaxWait = autosaveMaxWait

  // Dedupe de flush no unload: `flushPending` está registrado em pagehide E
  // beforeunload (ambos podem disparar num único fechamento) — sem isto cada
  // unload emitia onChange('flush') DUAS vezes e re-persistia o mesmo snapshot
  // (o `isDirty` segue true porque o persist é async, então o 2º evento via o
  // projeto ainda sujo e re-enfileirava). Marca-se ao flushar e re-arma só quando
  // uma edição genuína volta a agendar (schedule), para um flush legítimo depois
  // de novas edições continuar funcionando.
  let flushed = false

  // Mutex por id de projeto: encadeia os `adapter.save` do MESMO projeto para
  // não correrem entre si. Sem isso, quando um debounce dispara e uma edição
  // seguinte agenda outro save antes do primeiro resolver, um adapter remoto/BFF
  // pode confirmar o POST antigo POR ÚLTIMO e perder a edição mais nova. A entrada
  // é removida quando a própria cauda termina, para o Map não crescer.
  //
  // ⭐ O adapter que já aplica os saves na ordem das chamadas (o local: o IndexedDB
  // executa as transações do mesmo store na ordem em que nascem) NÃO é encadeado
  // (11/09/2026). Encadeado, o flush de saída esperava o autosave em voo terminar
  // para só então pedir a própria gravação, e na troca de página esse fim nunca
  // chega: a edição feita durante o autosave se perdia.
  const saveChains = new Map<string, Promise<void>>()

  function runSerialized(projectId: string, task: () => Promise<void>): Promise<void> {
    if (adapter?.appliesSavesInCallOrder === true) return task()
    const prev = saveChains.get(projectId)
    // SEM save anterior em voo: roda JÁ (síncrono até o 1º await), preservando o
    // comportamento histórico — adapter.save é iniciado de imediato, não adiado
    // p/ uma microtask. COM um save em voo do MESMO id, encadeia para os dois não
    // intercalarem (o POST antigo não pode confirmar depois do novo). `prev` nunca
    // rejeita (task captura tudo), mas blindamos com o 2º handler.
    const next = prev ? prev.then(task, task) : task()
    saveChains.set(projectId, next)
    const cleanup = () => {
      // Só limpa se ESTA execução ainda for a cauda — uma nova edição já pode
      // ter encadeado outra task no mesmo id.
      if (saveChains.get(projectId) === next) saveChains.delete(projectId)
    }
    void next.then(cleanup, cleanup)
    return next
  }

  // Status da restauração em 2º plano dos blocos, POR id (autoritativo desta
  // instância; o campo espelhado no store é só para a UI reagir). Enquanto
  // 'pending'/'failed', os saves desta instância NÃO gravam a partição de blocos
  // — ver `snapshotForSave`.
  const blocksHydrationById = new Map<string, BlocksHydrationStatus>()
  let blocksHydrationGeneration = 0

  function setHydrationStatus(projectId: string, status: BlocksHydrationStatus): void {
    blocksHydrationById.set(projectId, status)
    const state = store.getState()
    if (state.project?.id === projectId) state.setBlocksHydration(status)
  }

  function shouldStripBlocks(projectId: string): boolean {
    const status = blocksHydrationById.get(projectId)
    return status === 'pending' || status === 'failed'
  }

  /**
   * TRANCA ANTI-PERDA: enquanto a partição de blocos ainda está sendo restaurada
   * ('pending') — ou falhou em ser lida ('failed') — o snapshot enviado ao
   * adapter/host vai SEM `blocksState`. O guard existente do `persistProject`
   * (não grava a partição quando `blocksState == null`) faz o resto: um estado
   * quase-vazio (workspace recém-limpo) ou DERIVADO (reconstrução da Ponte ao
   * reabrir) nunca sobrescreve os blocos reais salvos no disco. Depois de
   * resolver ('restored'/'empty'/'discarded'), os saves voltam ao normal — um
   * clear deliberado do aluno continua sendo persistido.
   */
  function snapshotForSave(project: Project): Project {
    // A fresh local document may need a detached source-authoritative snapshot.
    // Give the live document its lineage first, so that snapshot and subsequent
    // edits keep one writer/CAS base. External adapters never gain a local stamp.
    if (adapter?.localScope && !readLocalRevision(project))
      installLocalRevision(project, adapter.localScope.identity)
    const currentAuthority = snapshotProjectWithCurrentAuthority(project)
    if (currentAuthority.blocksState == null) return currentAuthority
    if (!shouldStripBlocks(project.id)) return currentAuthority
    return { ...currentAuthority, blocksState: null }
  }

  const internals: ServiceInternals = {
    scopeIdentity: serviceScopeIdentity,
    clearTimerFor(projectId) {
      const entry = pending.get(projectId)
      if (!entry) return
      clearTimeout(entry.timer)
      pending.delete(projectId)
    },
    unloadIfLoaded(projectId) {
      // Só desta instância: descarrega o projeto se for o id apagado. Sem isso, um
      // editor aberto noutra instância seguiria sujo e re-persistiria o id quando
      // a cerca expirasse. `unloadProject` zera project/isDirty/saveError, então o
      // subscribe do attach (`!state.project → return`) nunca reagenda esse id.
      if (store.getState().project?.id === projectId) {
        store.getState().unloadProject()
      }
      blocksHydrationById.delete(projectId)
    },
  }

  function clearAllTimers(): void {
    for (const entry of pending.values()) clearTimeout(entry.timer)
    pending.clear()
  }

  let suspended = false
  const service: PersistenceService = {
    handlers: {},
    beginOpening: (id, options) => adapter?.beginOpening?.(id, options) ?? (() => {}),
    attach,
    hydrateAfterLoad,
    save,
    promoteToPro: async () => {
      const currentId = store.getState().project?.id
      if (!currentId || store.getState().project?.kind === 'pro') return
      if (isFenced(serviceScopeIdentity, currentId))
        throw new Error('Este projeto foi removido e não pode ser convertido.')
      if (currentId && shouldStripBlocks(currentId))
        throw new Error('Aguarde os blocos originais terminarem de carregar antes de converter.')
      if (!adapter && !service.handlers.onSave)
        throw new Error('É preciso guardar uma cópia original antes de converter este projeto.')
      await save()
      if (store.getState().project?.id !== currentId || isFenced(serviceScopeIdentity, currentId))
        throw new Error('O projeto mudou durante o salvamento. A conversão foi cancelada.')
      if (shouldStripBlocks(currentId))
        throw new Error('Aguarde os blocos originais terminarem de carregar antes de converter.')
      await store.getState().convertToPro(async (copy) => {
        // A cópia em blocos vai ao host sem dados de uma sala (convite, tíquete, tokens).
        const original = withoutProjectSession(copy)
        await runSerialized(original.id, async () => {
          if (adapter) await adapter.save(original)
          await service.handlers.onSave?.(original)
        })
      })
      await save()
    },
    suspend: () => {
      suspended = true
      clearAllTimers()
    },
    resume: () => {
      suspended = false
    },
    get hasAdapter() {
      return adapter !== null
    },
  }

  function emitChange(project: Project, reason: ChangeContext['reason']): void {
    if (suspended) return
    try {
      service.handlers.onChange?.(withoutProjectSession(project), { reason })
    } catch (err) {
      // Callback do host não pode derrubar o autosave.
      console.warn('[sz] onChange do host lançou:', err)
    }
  }

  function emitError(message: string): void {
    try {
      service.handlers.onError?.({ kind: 'persistence', message })
    } catch (err) {
      console.warn('[sz] onError do host lançou:', err)
    }
  }

  function hydrateAfterLoad(project: Project): void {
    // A retry/new opening retires callbacks from the previous read, including
    // its timeout and rejection. Adapters need not support physical cancellation.
    const generation = ++blocksHydrationGeneration
    // Mantém no Map só o projeto vivo desta instância: status de projetos já
    // fechados não interessam mais (um save enfileirado deles carrega blocksState
    // null em memória, que o guard do persistProject já pula sozinho).
    for (const id of [...blocksHydrationById.keys()]) {
      if (id !== project.id) blocksHydrationById.delete(id)
    }
    // Elegibilidade (status fica 'idle' — nada é trancado): sem partição a
    // restaurar (adapter sem loadBlocksState), projeto pro (blocos não se
    // aplicam) ou o host já entregou o projeto COMPLETO.
    if (!adapter?.loadBlocksState || project.kind === 'pro' || project.blocksState != null) {
      setHydrationStatus(project.id, 'idle')
      return
    }
    // A partição existente pertence aos blocos antigos: o texto da Ponte foi
    // editado depois. Não a restaura por cima do código novo; o reverse-parse
    // produzirá uma partição coerente e então retirará esta marca.
    if (hasStaleJavaScriptBridgeBlocks(project)) {
      setHydrationStatus(project.id, 'discarded')
      return
    }
    setHydrationStatus(project.id, 'pending')
    // O timeout NÃO abandona a leitura: só troca 'pending'→'failed' para a UI
    // destravar (a tranca continua protegendo a partição). Se a leitura resolver
    // depois, o `.then` abaixo ainda restaura normalmente.
    const timeout = setTimeout(() => {
      if (generation !== blocksHydrationGeneration) return
      if (blocksHydrationById.get(project.id) !== 'pending') return
      console.warn(
        '[sz] a restauração dos blocos salvos está demorando — a partição fica protegida até resolver.',
      )
      setHydrationStatus(project.id, 'failed')
    }, blocksHydrationTimeoutMs)
    void adapter
      .loadBlocksState(project)
      .then((blocksState) => {
        clearTimeout(timeout)
        if (generation !== blocksHydrationGeneration) return
        const current = store.getState()
        if (current.project?.id !== project.id) {
          blocksHydrationById.delete(project.id)
          return
        }
        if (hasStaleJavaScriptBridgeBlocks(current.project)) {
          setHydrationStatus(project.id, 'discarded')
          return
        }
        if (blocksState == null) {
          // Definitivo: não há nada salvo. Os modos podem derivar do código.
          setHydrationStatus(project.id, 'empty')
          return
        }
        // Restaura SÓ para dentro de um canvas VAZIO. Blocos vivos não-vazios
        // (o aluno montou algo, ou a Ponte derivou do código) vencem o layout
        // salvo mais antigo — sobrescrever trabalho em memória com o disco no
        // meio da sessão nunca é certo. ⚠️ O sinal NÃO é `isDirty`: um autosave
        // que corra nesta janela chama `markSaved` e limpa o isDirty, e a
        // restauração tardia clobraria os blocos vivos "salvos". Um canvas vivo
        // vazio, por outro lado, não codifica trabalho nenhum (edições de
        // arquivo são preservadas — o patch só troca o blocksState).
        if (
          isPythonProject(current.project)
            ? current.project.blocksState != null
            : !isBlocksStateEmpty(current.project.blocksState)
        ) {
          setHydrationStatus(project.id, 'discarded')
          return
        }
        current.hydrateProjectState({ blocksState })
        setHydrationStatus(project.id, 'restored')
      })
      .catch((err) => {
        clearTimeout(timeout)
        if (generation !== blocksHydrationGeneration) return
        console.warn(
          '[sz] não foi possível restaurar o layout salvo dos blocos:',
          err instanceof Error ? err.message : err,
        )
        if (store.getState().project?.id === project.id) {
          setHydrationStatus(project.id, 'failed')
        } else {
          blocksHydrationById.delete(project.id)
        }
      })
  }

  /**
   * A ordem das edições: cada referência de projeto ganha um número na primeira vez que o serviço a
   * vê (o agendamento acompanha cada edição, então a mais nova tem o número maior).
   */
  const editSequence = new WeakMap<Project, number>()
  let lastEditSequence = 0
  function sequenceOf(project: Project): number {
    let sequence = editSequence.get(project)
    if (sequence === undefined) {
      lastEditSequence += 1
      sequence = lastEditSequence
      editSequence.set(project, sequence)
    }
    return sequence
  }
  /** A edição mais nova que já foi para uma cópia de saída pedida por ESTE serviço, por projeto. */
  const stagedExitCopies = new Map<string, number>()

  /**
   * Pede a cópia de saída de `project` e anota a edição dela. ⚠️ A cópia interrompe as gravações em
   * voo do escopo inteiro (`stageProjectExit`), e elas voltam com `AbortError`: é a anotação que
   * diz se a edição de cada uma já está numa cópia (full review final, 22/11/2026).
   */
  function stageExitCopy(
    project: Project,
    options: { incompleteBlocks: boolean; pageAlive?: true },
  ): Promise<void> {
    const flushOnExit = adapter?.flushOnExit
    if (!flushOnExit) return Promise.resolve()
    const sequence = sequenceOf(project)
    if ((stagedExitCopies.get(project.id) ?? 0) < sequence)
      stagedExitCopies.set(project.id, sequence)
    return flushOnExit(snapshotForSave(project), options).catch((error: unknown) => {
      if (stagedExitCopies.get(project.id) === sequence) stagedExitCopies.delete(project.id)
      throw error
    })
  }

  /** Esta edição (ou uma mais nova do mesmo projeto) já está numa cópia de saída deste serviço? */
  function exitCopyCovers(project: Project): boolean {
    return (stagedExitCopies.get(project.id) ?? 0) >= sequenceOf(project)
  }

  function persistAndMark(project: Project): Promise<void> {
    if (suspended) return Promise.resolve()
    // Já excluído antes de começar: não persiste de volta o que foi apagado.
    // (checa fora da cadeia para nem enfileirar a task do projeto apagado.)
    if (isFenced(serviceScopeIdentity, project.id)) return Promise.resolve()
    // Encadeia no mutex por id: dois autosaves do mesmo projeto confirmam EM
    // ORDEM (o 2º só envia ao adapter depois do 1º resolver).
    return runSerialized(project.id, async () => {
      if (suspended) return
      // Re-checa DENTRO da cadeia: o delete pode ter chegado enquanto este save
      // esperava o anterior na fila.
      if (isFenced(serviceScopeIdentity, project.id)) return
      try {
        // Tranca anti-perda avaliada NA HORA do write (o status pode ter mudado
        // enquanto este save aguardava a cadeia). `markSaved` compara a
        // referência ORIGINAL — o snapshot é só o que vai ao adapter.
        if (adapter) await adapter.save(snapshotForSave(project))
        // Excluído ENQUANTO o save estava em voo (adapter lento/remoto): aborta
        // sem marcar salvo — o `delMany` do delete já correu, re-persistir
        // ressuscitaria o projeto apagado.
        if (isFenced(serviceScopeIdentity, project.id)) return
        if (store.getState().project === project) {
          store.getState().markSaved()
        }
      } catch (err) {
        const message = formatPersistenceError(err)
        if (store.getState().project === project) {
          store.getState().markSaveFailed(message)
        } else {
          console.warn(message)
          // O projeto já saiu do editor (navegação dentro do app, troca de projeto) e ninguém mais
          // vai tentar gravá-lo: a recusa (outra aba gravou antes, cota) apagaria a edição calada.
          // A página segue viva, então a cópia de saída nativa basta; na próxima leitura ela vira
          // "(edição recuperada)" quando não puder entrar no projeto.
          // ⚠️ Pelo id, não pela referência (revisão de 22/11/2026): a referência também muda a cada
          // edição nova do MESMO projeto, que o salvamento seguinte grava. E nunca quando esta
          // edição (ou uma mais nova) já está numa cópia de saída deste serviço: a antiga, gravada
          // depois na mesma chave, a cobriria. ⚠️ O `AbortError` sozinho não diz isso (full review
          // final): a cópia de saída de uma edição MAIS ANTIGA também interrompe esta gravação.
          const leftEditor = store.getState().project?.id !== project.id
          if (
            leftEditor &&
            !exitCopyCovers(project) &&
            adapter?.flushOnExit &&
            !isFenced(serviceScopeIdentity, project.id)
          )
            void stageExitCopy(project, {
              incompleteBlocks: shouldStripBlocks(project.id),
              pageAlive: true,
            }).catch((error) => emitError(formatPersistenceError(error)))
        }
        emitError(message)
      }
    })
  }

  function stageLocally(project: Project): void {
    if (adapter?.stage && !isFenced(serviceScopeIdentity, project.id)) {
      void adapter.stage(snapshotForSave(project)).catch((err) => {
        const message = formatPersistenceError(err)
        if (store.getState().project === project) store.getState().markSaveFailed(message)
        emitError(message)
      })
    }
  }

  function schedule(project: Project): void {
    if (suspended) return
    sequenceOf(project)
    stageLocally(project)
    // NÃO se limpa a cerca aqui: create/import/duplicate sempre usam um ULID
    // NOVO, então o agendamento de uma edição NUNCA precisa reabrir a cerca de um
    // id legitimamente. Limpar incondicionalmente aqui (no caminho do autosave de
    // uma edição qualquer) ressuscitava o projeto apagado — um editor aberto que
    // continua sendo digitado após o delete de outra instância re-persistia o id.
    // A cerca é tirada SÓ nos caminhos legítimos de re-criação/persistência (ver
    // `save` e os clears de create/persist), e auto-expira pela janela de graça.
    // O teto conta da PRIMEIRA edição ainda não gravada: lida antes de o timer
    // anterior sair, porque é ele que a guarda.
    const now = Date.now()
    const since = pending.get(project.id)?.since ?? now
    internals.clearTimerFor(project.id)
    // Edição genuína: re-arma o flush (um flush anterior já drenou, mas há algo
    // novo a salvar no próximo fechamento).
    flushed = false
    const wait = Math.max(0, Math.min(attachedAutosaveDelay, since + attachedAutosaveMaxWait - now))
    const timer = setTimeout(() => {
      const entry = pending.get(project.id)
      if (entry?.timer === timer) pending.delete(project.id)
      // O host recebe o MESMO snapshot protegido que o adapter: enquanto a
      // partição de blocos hidrata, um host que persiste via onChange também não
      // pode gravar um blocksState quase-vazio/derivado por cima do real.
      emitChange(snapshotForSave(project), 'autosave')
      void persistAndMark(project)
    }, wait)
    pending.set(project.id, { timer, project, since })
  }

  function flushPending(exiting = false, pageAlive = false): void {
    if (suspended) return
    // O editor pode ainda estar dentro do debounce próprio (ex.: Blockly, 120ms),
    // sem nenhuma mutação visível na store. Materializá-lo DEVE vir antes até do
    // dedupe: a escrita síncrona re-arma `flushed` por meio de `schedule`.
    coordination.flushPendingEditorEdits?.()
    // Já drenado neste ciclo de fechamento (pagehide já correu, beforeunload
    // chegou em seguida): no-op até uma nova edição re-armar.
    if (flushed) return
    flushed = true
    const snapshots = Array.from(pending.values(), (entry) => entry.project)
    const current = store.getState()
    if (
      current.project &&
      current.isDirty &&
      !snapshots.some((project) => project.id === current.project?.id)
    ) {
      snapshots.push(current.project)
    }
    clearAllTimers()
    for (const project of snapshots) {
      stageLocally(project)
      // reason 'flush': fechamento (pagehide/beforeunload/unmount/save). O fetch
      // do adapter remoto será abortado pela navegação, então o host precisa
      // trocar para navigator.sendBeacon / fetch keepalive ao ver este reason.
      emitChange(snapshotForSave(project), 'flush')
      if (exiting && adapter?.flushOnExit && !isFenced(serviceScopeIdentity, project.id)) {
        void stageExitCopy(project, {
          incompleteBlocks: shouldStripBlocks(project.id),
          ...(pageAlive ? { pageAlive: true as const } : {}),
        }).catch((error) => {
          const message = formatPersistenceError(error)
          if (store.getState().project === project) store.getState().markSaveFailed(message)
          emitError(message)
        })
      } else void persistAndMark(project)
    }
  }

  function attach(): () => void {
    const unregisterPersistence = registerProjectPersistence(store, adapter)
    attachedAutosaveDelay = autosaveDelay
    attachedAutosaveMaxWait = autosaveMaxWait
    const unsub = store.subscribe((state, prev) => {
      if (!state.project) return
      if (state.project === prev.project) return
      // Carregar/hidratar instala um novo Project com isDirty:false — sem esse
      // guard a troca de referência agendava um write redundante dos MESMOS
      // bytes (round-trip desperdiçado em adapters remotos). Só edições reais
      // (setProject/setFile/... marcam isDirty:true) devem agendar.
      if (!state.isDirty) return
      schedule(state.project)
    })
    const flushOnPageExit = () => flushPending(true)
    const flushBeforeUnload = (event: BeforeUnloadEvent) => {
      flushPending(true)
      const current = store.getState()
      if (!adapter?.localScope || !current.project || !current.isDirty) return
      const status = adapter.exitRecoveryStatus?.(current.project)
      if (status?.recoverable) return
      const message = status?.error ?? 'Salve ou exporte as alterações antes de fechar esta aba.'
      current.markSaveFailed(message)
      // Native confirmation protects edits when quota/permissions prevent the
      // synchronous journal. Browsers require a real prior user activation.
      event.preventDefault()
      event.returnValue = ''
    }
    // Aba ESCONDIDA (trocar de app ou bloquear a tela no iPad, trocar de aba): o
    // navegador pode descartar uma página em segundo plano sem `pagehide` nenhum (o
    // Safari do iPad faz isso), e o `visibilitychange` para `hidden` é o último evento
    // com que dá para contar. Grava o que estiver pendente, como na saída. Voltar para
    // a aba não faz nada: o dedupe do `flushed` só re-arma com uma edição nova.
    // A página segue viva (só escondida): a cópia nativa confirmada basta, mesmo quando a cópia
    // síncrona não cabe (projeto grande; achado na conferência do staging de 21/11/2026).
    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') {
        flushPending(true, true)
        // As escritas que ainda não entraram no projeto (o terminal do Pro: a sincronia do sistema
        // de arquivos lê a escrita depois do evento do observador e de uma espera curta) não
        // estavam nesta cópia. A página segue viva, então dá para esperar essas operações; se o
        // projeto mudou com elas, a cópia de saída é gravada de novo (lacuna "o terminal do Pro na
        // saída", 22/11/2026). Na saída de verdade (`pagehide`) não dá para esperar a leitura.
        const before = store.getState().project
        if (before)
          void flushProjectOperations(store, before.id)
            .then(() => {
              const current = store.getState()
              if (current.project === before || current.project?.id !== before.id) return
              if (document.visibilityState !== 'hidden') return
              flushed = false
              flushPending(true, true)
            })
            .catch((error) => emitError(formatPersistenceError(error)))
      } else {
        const current = store.getState()
        if (adapter?.flushOnExit && flushed && current.project && current.isDirty) {
          flushed = false
          void persistAndMark(current.project)
        }
      }
    }
    // `pagehide`/`beforeunload`/`visibilitychange` só existem no browser. O Studio é
    // browser-only (`ssr:false`), mas instanciar o serviço fora do DOM (SSR, testes sem
    // DOM) não pode lançar — cai no padrão "degrada sem a API ausente" do pacote.
    const hasWindow = typeof window !== 'undefined'
    const hasDocument = typeof document !== 'undefined'
    if (hasWindow) {
      window.addEventListener('pagehide', flushOnPageExit)
      window.addEventListener('beforeunload', flushBeforeUnload)
    }
    if (hasDocument) document.addEventListener('visibilitychange', flushWhenHidden)
    liveServices.add(internals)

    return () => {
      // Unmount também drena o que está pendente — fechar um modal com o
      // Studio não pode perder a última edição.
      flushPending()
      unregisterPersistence()
      unsub()
      if (hasWindow) {
        window.removeEventListener('pagehide', flushOnPageExit)
        window.removeEventListener('beforeunload', flushBeforeUnload)
      }
      if (hasDocument) document.removeEventListener('visibilitychange', flushWhenHidden)
      liveServices.delete(internals)
      clearAllTimers()
    }
  }

  async function save(): Promise<void> {
    if (suspended) throw new Error('Este projeto está em observação.')
    // Salvar é um limite de snapshot tanto quanto pagehide/unmount. A store só é
    // lida depois que os editores materializam os buffers que ainda seguram.
    coordination.flushPendingEditorEdits?.()
    if (store.getState().project?.kind === 'pro') {
      try {
        await flushProjectOperations(store)
      } catch (error) {
        const message = formatPersistenceError(error)
        store.getState().markSaveFailed(message)
        emitError(message)
        throw error
      }
    }
    const project = store.getState().project
    if (!project) return
    stageLocally(project)
    // Nem um save explícito limpa a cerca: ele pode ter sido disparado por uma
    // referência obsoleta enquanto o delete ainda disputa com um save em voo.
    // IDs novos são ULIDs; um reaproveitamento excepcional só volta a ser
    // aceito depois da janela de graça, quando `isFenced` poda a marca.
    internals.clearTimerFor(project.id)
    // reason 'flush': o salvar explícito é um ponto de drenagem como o
    // fechamento — se o host usa keepalive no flush, o save manual também o usa.
    emitChange(snapshotForSave(project), 'flush')
    // O `adapter.save` corre no MESMO mutex por id dos autosaves: um Salvar
    // manual nunca intercala com um autosave em voo do mesmo projeto (o POST
    // antigo não pode confirmar depois do novo). `onSave`, marcação no store e a
    // propagação do erro ficam DENTRO da cadeia para preservar a ordem e o
    // contrato (Promise rejeitada marca o badge).
    // `failure` é um objeto const: o callback async preenche-o sem esbarrar no
    // estreitamento do TS, que não reabre uma reatribuição de `let` feita dentro
    // de uma closure async (leria `failure` como o `null` inicial).
    const failure: { err?: unknown; thrown: boolean } = { thrown: false }
    await runSerialized(project.id, async () => {
      // O delete pode ter chegado enquanto este save aguardava um autosave na
      // fila — não persiste de volta o apagado.
      if (isFenced(serviceScopeIdentity, project.id)) return
      try {
        // Mesmo snapshot protegido para adapter E host (recalculado na hora do
        // write — o status pode ter resolvido enquanto o save aguardava a fila).
        const snapshot = snapshotForSave(project)
        if (adapter) await adapter.save(snapshot)
        await service.handlers.onSave?.(snapshot)
        if (store.getState().project === project) {
          store.getState().markSaved()
        }
      } catch (err) {
        const message = formatPersistenceError(err)
        if (store.getState().project === project) {
          store.getState().markSaveFailed(message)
        }
        emitError(message)
        failure.err = err
        failure.thrown = true
      }
    })
    // Contrato do salvar explícito: a Promise propaga a falha (marca o badge no
    // host). Capturado dentro da cadeia e re-lançado fora para não derrubar o
    // mutex (a task encadeada não pode rejeitar).
    if (failure.thrown) throw failure.err
  }

  return service
}
