/**
 * O rascunho do Estúdio e do Pinta DENTRO da aula, guardado na conta (10/10/2026).
 *
 * Este arquivo reúne o CONTRATO entre os blocos da aula (aqui no member-shell) e quem sabe falar
 * com a nuvem (o app: hoje só o Kids implementa, em `lib/lesson-draft-cloud.ts` de lá). O bloco
 * decide O QUE guardar e QUAL versão abrir; o app cuida da fila, das marcas e do transporte. Sem
 * o contrato no contexto do player (`lessonDrafts`), o bloco segue só com o rascunho local, como
 * sempre foi (é o caso da comunidade adulta e do ensaio do admin).
 *
 * O coordenador (`createLessonDraftCoordinator`) põe ordem no avanço: salvar o que está na tela →
 * subir para a conta → avançar/concluir. Só as partes com "envio em dia" EXIGEM a confirmação da
 * conta, porque é ao sair delas que o servidor compara o envio com o rascunho guardado. Nas outras,
 * a subida é tentativa (como sempre foi): a nuvem do rascunho nunca prende a criança.
 */
import {
  MOLDA_SCENE_FORMAT_VERSION,
  moldaDeclaredFormatVersion,
  moldaWriteFormatFloor,
} from '@sistemazero/core/creations/molda-format'

/** O que a pílula do bloco mostra. */
export type LessonDraftStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error' | 'unsupported'

export interface LessonDraftState {
  status: LessonDraftStatus
  /** Recado na linguagem da criança quando algo deu errado (nunca a mensagem crua do servidor). */
  message: string | null
  /**
   * A versão da conta é de um editor mais novo que o desta página (ou o servidor não aceita mais o
   * formato daqui). Tentar de novo não resolve: a pílula oferece atualizar a página.
   */
  outdated?: boolean
  /**
   * Virada, lote V6: a fonte das criações está em pausa para a virada. O trabalho espera neste
   * aparelho e sobe sozinho depois; a pílula diz isso com calma (`rascunho.migrando`).
   */
  migrating?: boolean
}

/**
 * A geração base do documento do bloco de Molda (`sceneToJson` sem nada das faixas escreve
 * `formatVersion: 2`). É o piso do que a página declara; o que ela declara de fato é
 * `lessonMoldaDeclaredFormatVersion`.
 */
export const LESSON_MOLDA_FORMAT_VERSION = MOLDA_SCENE_FORMAT_VERSION

/**
 * O mais novo que esta página LÊ no rascunho do Molda da aula: 3 = versões nomeadas (Construtor),
 * 4 = trabalho do Inventor, 5 = trabalho do Arquiteto (17/12/2026), 6 = trabalho do Visionário
 * (18/12/2026). É CÓPIA de
 * `MOLDA_MAX_READ_VERSION` (`@sistemazero/molda/assets`), literal para a fila dos rascunhos (que
 * também serve o Estúdio e o Pinta) não carregar o Molda; `tests/lesson-molda-draft-version.test.ts`
 * reprova quando os dois divergem. Antes era 2 nos dois sentidos, e um modelo do Construtor ou do
 * Inventor feito na aula não baixava de volta.
 */
export const LESSON_MOLDA_MAX_READ_VERSION = 6

/**
 * A geração que o gravador de agora PODE escrever, pelos interruptores do rollout. Desde 18/12/2026
 * é o piso comum do Molda (`moldaWriteFormatFloor`, `@sistemazero/core/creations/molda-format`),
 * o mesmo da criação livre (`lib/molda-cloud-persistence.ts`); o nome antigo fica para a aula.
 */
export function lessonMoldaWriteFormatVersion(): number {
  return moldaWriteFormatFloor()
}

/**
 * A versão que a subida do rascunho do Molda declara à conta: a do JSON (`formatVersion` que o
 * `sceneToJson` escreveu), nunca abaixo do passo publicado (`moldaDeclaredFormatVersion`).
 *
 * ⚠️ Por que o piso do passo: a conta nunca rebaixa a versão de um item e recusa quem declara menos
 * do que ele já tem (`CREATION_CLIENT_OUTDATED`). O `sceneToJson` escreve conforme o CONTEÚDO (sem
 * versões nomeadas volta a 2), então declarar só a do JSON faria a criança que apagou a última
 * versão ser recusada para sempre pela própria página (a regra de `core/creations/pinta-format.ts`).
 * Documento fora do que esta página lê (acima do teto ou torto) declara o passo: o leitor da
 * página o recusa antes de chegar aqui.
 */
export function lessonMoldaDeclaredFormatVersion(wire: unknown): number {
  return moldaDeclaredFormatVersion(
    (wire as { formatVersion?: unknown } | null)?.formatVersion,
    LESSON_MOLDA_MAX_READ_VERSION,
  )
}

/** O código da falha que só uma página nova resolve (o mesmo do servidor para o cliente antigo). */
export const LESSON_DRAFT_OUTDATED = 'CREATION_CLIENT_OUTDATED'

/**
 * O bloco não conseguiu ler a versão da conta num conflito. O servidor só promove uma revisão
 * depois de conferi-la com o editor do deploy de agora, então, se esta página a recusa, é ela que
 * está com o editor antigo.
 */
export class LessonDraftOutdatedError extends Error {
  readonly code = LESSON_DRAFT_OUTDATED

  constructor(cause?: unknown) {
    super('A versão guardada na conta foi feita por um editor mais novo que esta página.', {
      cause,
    })
    this.name = 'LessonDraftOutdatedError'
  }
}

/** A cópia que está na conta, sem baixar o conteúdo (a decisão de abrir vem antes). */
export interface LessonDraftRemote {
  pintaLessonStorage?: unknown
  revision: number
  /** Cloud capability reported by the server, before downloading the document. */
  formatVersion?: number
  /** Relógio do SERVIDOR (ms) da última subida confirmada. */
  syncedAt: number
  /** Impressão digital do conteúdo guardado. */
  fingerprint: string | null
  /**
   * D3: o nome que o índice guardou (o do desenho ou do projeto), quando a nuvem diz. A galeria da
   * aula da escola mostra com ele os trabalhos desta aula.
   */
  name?: string
  /** Relógio do servidor (ms) na hora da resposta: corrige o relógio deste aparelho. */
  serverNow: number
  /**
   * Baixa e monta o documento (o `Project` do Estúdio ou o desenho do Pinta no formato de
   * transporte). `localAssets` são os assets que este aparelho já tem do mesmo projeto: as partes
   * iguais não descem de novo.
   */
  load(localAssets?: readonly unknown[]): Promise<unknown>
}

/** O que sobe: o documento inteiro e o que o índice da conta guarda dele. */
export type LessonDraftUpload = {
  name: string
  kind: string
  /** `updatedAt` do documento no relógio deste aparelho (ms). */
  updatedAt: number
  fingerprint: string | null
  formatVersion?: number
} & ({ document: unknown; documentJson?: never } | { documentJson: string; document?: never })

/**
 * O que o bloco fez com um conflito na subida. `adopted`: o disco já tem o conteúdo da conta (o
 * mesmo de antes ou a versão da conta trazida para cima); marque com este `updatedAt` e não suba de
 * novo. Sem `adopted`, a versão daqui sobe por cima e a da conta ficou como a "outra".
 */
export interface LessonDraftConflictOutcome {
  adopted?: { updatedAt: number }
}

/** O que este aparelho confirmou com a nuvem para um bloco (`null` = nunca). */
export interface LessonDraftMark {
  revision: number
  updatedAt: number
}

export interface LessonDraftChannel {
  /** A nuvem funciona neste navegador? Sem ela, tudo é no-op e o bloco fica só no local. */
  readonly supported: boolean
  mark(blockId: string): LessonDraftMark | null
  setMark(blockId: string, mark: LessonDraftMark): void
  /** A cópia da conta, sem baixar o conteúdo. `null` = não há. Lança se não conseguiu perguntar. */
  peek(blockId: string, options?: { signal?: AbortSignal }): Promise<LessonDraftRemote | null>
  /**
   * Enfileira a subida (o produtor roda na hora de subir, sempre com o estado mais recente).
   * `onConflict` roda quando a conta tem uma versão de OUTRO aparelho mais nova que a base deste:
   * o bloco guarda essa versão como a "outra" e esta sobe por cima. `firstContact` = este aparelho
   * nunca conversou com a conta sobre o bloco (abriu sem conseguir perguntar): o que está aqui pode
   * ser só o modelo inicial, então a versão da conta passa a ser a de cima.
   */
  enqueue(
    blockId: string,
    produce: () => Promise<LessonDraftUpload | null>,
    onConflict?: (
      remote: LessonDraftRemote,
      context: { firstContact: boolean },
    ) => Promise<LessonDraftConflictOutcome | undefined>,
  ): void
  flush(timeoutMs?: number): Promise<void>
  /** Espera a confirmação do bloco; timeout/falha nunca são tratados como sucesso. */
  confirm(blockId: string, timeoutMs?: number): Promise<void>
  /** O estado do rascunho DESTE bloco (a pílula é do bloco, não da fila da ferramenta). */
  getState(blockId: string): LessonDraftState
  /** Avisa quando o estado de algum bloco pode ter mudado; releia com `getState`. */
  subscribe(listener: () => void): () => void
}

export interface LessonDraftEditor {
  /** Grava o que está na tela no disco do editor e põe na fila da conta. Editor fora do ar: nada. */
  save(): Promise<void>
  /**
   * `true` quando o "envio em dia" não depende da fila: nada enviado ainda (o servidor pede o
   * envio), envio sem impressão (o critério deixa passar) ou o trabalho deste computador é igual
   * ao último envio. É a saída quando a conta não confirma: enviar de novo sempre destrava.
   * `saved: false` = o `save` acabou de falhar (o disco pode estar atrás da tela).
   */
  matchesSubmission(context: { saved: boolean }): Promise<boolean>
}

/** As ferramentas com rascunho de aula na conta (uma fila por ferramenta). */
export type LessonDraftTool = 'studio' | 'pinta' | 'molda' | 'pensa'

export interface LessonDraftCoordinator {
  registerEditor(
    lessonId: string,
    tool: LessonDraftTool,
    blockId: string,
    editor: LessonDraftEditor,
  ): () => void
  /**
   * Salva os editores da aula, sobe o rascunho e só então roda `action` (o pedido de avançar ou
   * concluir). `confirm` = os blocos das partes com "envio em dia" que esta ação fecha: eles
   * precisam chegar à conta (ou bater com o envio); os demais sobem em tentativa, com teto.
   * Duas ações na mesma fase entram em fila, nunca se atropelam.
   *
   * `background` (24/12/2026) = trocar de parte sem nada a confirmar: a ação sai na hora, os
   * editores seguem editáveis e o rascunho sobe em tentativa ao lado dela. Não vale com `confirm`.
   */
  withSavedDrafts<T>(
    lessonId: string,
    action: () => Promise<T>,
    options?: { confirm?: readonly string[]; timeoutMs?: number; background?: boolean },
  ): Promise<T>
  isSaving(lessonId: string): boolean
  subscribeSaving(listener: () => void): () => void
}

export interface LessonDraftCloud extends LessonDraftCoordinator {
  studio: LessonDraftChannel
  pinta: LessonDraftChannel
  /**
   * O rascunho do bloco de Molda (`lesson-molda`, 29/11/2026). Opcional: quem implementa o contrato
   * sem ele deixa o bloco de Molda só com o rascunho deste aparelho.
   */
  molda?: LessonDraftChannel
  /** Quadro manual da aula; disponível apenas no armazenamento canônico. */
  pensa?: LessonDraftChannel
  /** Melhor esforço para saída da página; não confirma que é seguro avançar/concluir. */
  flushAll(timeoutMs?: number): Promise<void>
}

/**
 * O perfil desta aba mudou: a nuvem de sempre ouve `VIEWER_MISMATCH`; a de casa do perfil assumido
 * da escola (revisão do C3b), `VIEWER_CHANGED`, o código das rotas irmãs da entrega.
 */
function isViewerChange(code: string | undefined) {
  return code === 'VIEWER_MISMATCH' || code === 'VIEWER_CHANGED'
}

export class LessonDraftSaveError extends Error {
  /**
   * `VIEWER_CHANGED` = o perfil desta aba mudou (a subida ouviu `VIEWER_MISMATCH`, ou
   * `VIEWER_CHANGED` do BFF de casa do perfil assumido da escola).
   * `PAGE_OUTDATED` = a versão da conta é de um editor mais novo: só a página atualizada guarda.
   */
  readonly code: 'LESSON_DRAFT_NOT_SAVED' | 'VIEWER_CHANGED' | 'PAGE_OUTDATED'
  /** Repetir não adianta: só abrindo a aula de novo. */
  readonly viewerChanged: boolean
  /** Repetir não adianta: só atualizando a página (ou enviando de novo). */
  readonly outdated: boolean

  constructor(cause?: unknown) {
    const code = (cause as { code?: string } | null)?.code
    const viewerChanged = isViewerChange(code)
    const outdated = code === LESSON_DRAFT_OUTDATED
    super(
      viewerChanged
        ? 'O perfil mudou. Abra a aula de novo.'
        : outdated
          ? 'Esta página ficou desatualizada. Clique em Atualizar, no aviso do Estúdio ou do Pinta, ou clique em Enviar de novo para a equipe receber a versão nova. Nada se perde.'
          : 'Não consegui guardar suas últimas mudanças na conta. Tente de novo, ou clique em Enviar de novo para a equipe receber a versão nova.',
      { cause },
    )
    this.name = 'LessonDraftSaveError'
    this.code = viewerChanged
      ? 'VIEWER_CHANGED'
      : outdated
        ? 'PAGE_OUTDATED'
        : 'LESSON_DRAFT_NOT_SAVED'
    this.viewerChanged = viewerChanged
    this.outdated = outdated
  }
}

/**
 * Os blocos que precisam estar na conta para o servidor fechar as partes com "envio em dia" entre
 * `from` (a parte de agora) e `to` (exclusive). Avançar fecha as partes antes do destino; voltar
 * não fecha nada; concluir fecha da parte de agora até o fim. As partes antes da de agora já foram
 * fechadas quando a criança passou por elas.
 */
export function upToDateWorkspaceIds(
  sections: readonly {
    workspaceBlockId?: string | null
    completion?: { submissionUpToDate?: boolean } | null
  }[],
  from: number,
  to: number,
): string[] {
  return sections
    .slice(Math.max(0, from), Math.max(0, to))
    .flatMap((section) =>
      section.completion?.submissionUpToDate === true && section.workspaceBlockId
        ? [section.workspaceBlockId]
        : [],
    )
}

/** Prazo padrão de salvar e de confirmar (cada um); a subida segue na fila depois dele. */
const PRAZO_MS = 15_000
/** Teto da tentativa de subir os blocos sem "envio em dia" (o mesmo de antes do coordenador). */
const PRAZO_TENTATIVA_MS = 4_000

function comPrazo<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  return Promise.race([
    promise,
    new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Tempo esgotado')), ms)
    }),
  ]).finally(() => clearTimeout(timer))
}

/** A fila só conhece o disco. Antes de avançar, ela precisa receber também a edição na tela. */
export function createLessonDraftCoordinator(
  channels: Pick<LessonDraftCloud, 'studio' | 'pinta' | 'molda' | 'pensa'>,
): LessonDraftCoordinator {
  const editors = new Set<{
    lessonId: string
    tool: LessonDraftTool
    blockId: string
    editor: LessonDraftEditor
  }>()
  const saving = new Map<string, number>()
  const tails = new Map<string, Promise<unknown>>()
  const listeners = new Set<() => void>()
  const notify = () => {
    for (const listener of listeners) listener()
  }
  const busy = (lessonId: string, delta: number) => {
    const next = (saving.get(lessonId) ?? 0) + delta
    if (next > 0) saving.set(lessonId, next)
    else saving.delete(lessonId)
    notify()
  }

  async function prepare(lessonId: string, confirm: ReadonlySet<string>, timeoutMs: number) {
    const current = [...editors].filter((entry) => entry.lessonId === lessonId)
    const strict = current.filter((entry) => confirm.has(entry.blockId))
    const loose = current.filter((entry) => !confirm.has(entry.blockId))
    await Promise.all([
      // Sem "envio em dia": salva e tenta subir, sem nunca segurar a criança por isso.
      (async () => {
        await Promise.allSettled(loose.map((entry) => comPrazo(entry.editor.save(), timeoutMs)))
        const tools = new Set(loose.map((entry) => entry.tool))
        await Promise.allSettled(
          [...tools].map((tool) => channels[tool]?.flush(PRAZO_TENTATIVA_MS)),
        )
      })(),
      ...strict.map(async (entry) => {
        let saved = false
        try {
          await comPrazo(entry.editor.save(), timeoutMs)
          saved = true
          const channel = channels[entry.tool]
          // Sem a fila desta ferramenta não há o que confirmar: decide a conferência com o envio.
          if (!channel) throw new Error('Sem rascunho na conta para esta ferramenta')
          await channel.confirm(entry.blockId, timeoutMs)
        } catch (cause) {
          if (isViewerChange((cause as { code?: string } | null)?.code))
            throw new LessonDraftSaveError(cause)
          // A conta não confirmou. Se o que está aqui é o que foi enviado, a conferência do
          // servidor não muda com a fila: segue. Senão, a criança tenta de novo ou reenvia.
          const ok = await comPrazo(entry.editor.matchesSubmission({ saved }), timeoutMs).catch(
            () => false,
          )
          if (!ok) throw new LessonDraftSaveError(cause)
        }
      }),
    ])
  }

  return {
    registerEditor(lessonId, tool, blockId, editor) {
      const entry = { lessonId, tool, blockId, editor }
      editors.add(entry)
      return () => {
        editors.delete(entry)
      }
    },
    isSaving: (lessonId) => saving.has(lessonId),
    subscribeSaving(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    withSavedDrafts(lessonId, action, options) {
      const confirm = new Set(options?.confirm ?? [])
      const timeoutMs = options?.timeoutMs ?? PRAZO_MS
      if (options?.background && confirm.size === 0) {
        void prepare(lessonId, confirm, timeoutMs).catch(() => {})
        return action()
      }
      // A edição para já no clique, inclusive quando esta ação espera a anterior.
      busy(lessonId, 1)
      const run = async () => {
        try {
          await prepare(lessonId, confirm, timeoutMs)
          return await action()
        } finally {
          busy(lessonId, -1)
        }
      }
      // Concluir e voltar ao mesmo tempo: a segunda ação espera a primeira terminar.
      const result = (tails.get(lessonId) ?? Promise.resolve()).then(run)
      const tail = result.catch(() => {})
      tails.set(lessonId, tail)
      void tail.then(() => {
        if (tails.get(lessonId) === tail) tails.delete(lessonId)
      })
      return result
    },
  }
}
