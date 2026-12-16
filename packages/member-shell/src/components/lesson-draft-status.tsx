'use client'

import { Cloud, CloudOff, CloudUpload, RefreshCw, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type {
  LessonDraftChannel,
  LessonDraftCloud,
  LessonDraftEditor,
  LessonDraftState,
  LessonDraftTool,
} from '../lib/lesson-draft-cloud'
import { type EstadoDoSelo, SeloDeSalvarDaFaixa } from './estados/estados-da-faixa'
import { useLessonCopy } from './lesson-copy-context'

const subscribeNothing = () => () => {}
const notSaving = () => false

/**
 * Registra o editor no coordenador da aula (salvar o que está na tela e dizer se bate com o
 * envio) e devolve `true` enquanto um avanço ou a conclusão está salvando: a edição fica parada.
 */
export function useLessonDraftEditor(
  cloud: LessonDraftCloud | null | undefined,
  lessonId: string,
  tool: LessonDraftTool,
  blockId: string,
  editor: LessonDraftEditor,
): boolean {
  const editorRef = useRef(editor)
  editorRef.current = editor
  useEffect(
    () =>
      cloud?.registerEditor(lessonId, tool, blockId, {
        save: () => editorRef.current.save(),
        matchesSubmission: (context) => editorRef.current.matchesSubmission(context),
      }),
    [cloud, lessonId, tool, blockId],
  )
  return useSyncExternalStore(
    cloud?.subscribeSaving ?? subscribeNothing,
    () => cloud?.isSaving(lessonId) ?? false,
    notSaving,
  )
}

/**
 * A pílula do rascunho guardado na conta, no cabeçalho do bloco do Estúdio e do Pinta da aula
 * (10/10/2026). Mora no host e não dentro do editor: o editor da aula não tem barra para ela, e
 * aqui ela fica ao lado do título, onde a criança olha antes de sair.
 *
 * Só aparece com a nuvem ligada; antes da primeira subida ("idle") não diz nada. O recado de erro
 * vem do app, na linguagem da criança. O estado é o DESTE bloco: o erro de outro bloco da mesma
 * ferramenta não pinta esta pílula.
 */
export function useLessonDraftState(
  channel: LessonDraftChannel | null,
  blockId: string,
): LessonDraftState | null {
  const [state, setState] = useState<LessonDraftState | null>(
    () => channel?.getState(blockId) ?? null,
  )
  useEffect(() => {
    if (!channel) {
      setState(null)
      return
    }
    const ler = () => {
      const next = channel.getState(blockId)
      // A fila avisa a cada passo de qualquer bloco: só vira render quando ESTE mudou.
      setState((prev) =>
        prev &&
        prev.status === next.status &&
        prev.message === next.message &&
        Boolean(prev.outdated) === Boolean(next.outdated) &&
        Boolean(prev.migrating) === Boolean(next.migrating)
          ? prev
          : next,
      )
    }
    ler()
    return channel.subscribe(ler)
  }, [channel, blockId])
  return state
}

/**
 * Guardar de novo o rascunho deste bloco (o "Tentar de novo" do selo da Faísca, 16/12/2026): salva
 * os editores da aula pelo coordenador e espera a conta confirmar ESTE bloco. A falha volta para o
 * estado do bloco (o selo mostra de novo); aqui ela só é engolida.
 */
export function useLessonDraftRetry(
  cloud: LessonDraftCloud | null | undefined,
  lessonId: string,
  blockId: string,
): (() => Promise<void>) | undefined {
  const retry = useCallback(async () => {
    await cloud
      ?.withSavedDrafts(lessonId, async () => undefined, { confirm: [blockId] })
      .catch(() => undefined)
  }, [cloud, lessonId, blockId])
  return cloud ? retry : undefined
}

function estadoDoSelo(state: LessonDraftState): EstadoDoSelo {
  if (state.outdated) return 'atualizar'
  if (state.migrating || state.status === 'offline') return 'aqui'
  if (state.status === 'saving') return 'guardando'
  if (state.status === 'saved') return 'guardado'
  return 'nao-guardou'
}

/**
 * `onReload`: a versão da conta é de um editor mais novo que esta página. O bloco guarda o que está
 * na tela e recarrega; a página nova junta as duas versões (abre a mais nova, a outra fica guardada).
 */
export function LessonDraftStatus({
  state,
  onReload,
  tool,
  onRetry,
}: {
  state: LessonDraftState | null
  onReload?: () => Promise<void> | void
  /** De quem é o bloco: a peça da faixa diz o que continua na tela. */
  tool?: LessonDraftTool
  /** Guardar de novo (`useLessonDraftRetry`): só a peça da faixa oferece. */
  onRetry?: () => Promise<void> | void
}) {
  if (!state || state.status === 'idle' || state.status === 'unsupported') return null
  return (
    <SeloDeSalvarDaFaixa
      estado={estadoDoSelo(state)}
      ferramenta={tool}
      tentarDeNovo={onRetry}
      atualizar={onReload}
      padrao={<PilulaDoRascunho state={state} onReload={onReload} />}
    />
  )
}

/** A pílula de sempre (as outras faixas, o Família, o Escola). */
function PilulaDoRascunho({
  state,
  onReload,
}: {
  state: LessonDraftState
  onReload?: () => Promise<void> | void
}) {
  const { rascunho } = useLessonCopy()
  const [recarregando, setRecarregando] = useState(false)
  const vista = state.outdated
    ? { Icone: TriangleAlert, texto: rascunho.paginaDesatualizada, tom: 'aviso' }
    : // Virada, lote V6: a pausa da virada; o trabalho espera neste aparelho, sem erro.
      state.migrating
      ? { Icone: Cloud, texto: rascunho.migrando, tom: 'neutro' }
      : state.status === 'saving'
        ? { Icone: CloudUpload, texto: rascunho.guardando, tom: 'neutro' }
        : state.status === 'saved'
          ? { Icone: Cloud, texto: rascunho.guardado, tom: 'ok' }
          : state.status === 'offline'
            ? { Icone: CloudOff, texto: rascunho.offline, tom: 'aviso' }
            : { Icone: TriangleAlert, texto: state.message ?? rascunho.erro, tom: 'aviso' }
  return (
    <span
      className="sz-lesson-draft-status inline-flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
      data-state={state.outdated ? 'outdated' : state.migrating ? 'migrating' : state.status}
      data-tom={vista.tom}
      // Só o que muda de verdade é anunciado: "guardando ↔ guardado" a cada autosave seria ruído.
      role={vista.tom === 'aviso' ? 'status' : undefined}
    >
      <vista.Icone className="size-4" aria-hidden="true" />
      {vista.texto}
      {state.outdated && onReload ? (
        <button
          type="button"
          className="sz-lesson-draft-reload inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 font-semibold text-foreground hover:bg-muted disabled:opacity-60"
          disabled={recarregando}
          onClick={async () => {
            setRecarregando(true)
            try {
              await onReload()
            } finally {
              setRecarregando(false)
            }
          }}
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          {rascunho.atualizarPagina}
        </button>
      ) : null}
    </span>
  )
}
