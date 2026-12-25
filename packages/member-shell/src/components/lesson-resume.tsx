'use client'

import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { apiGet } from '../lib/api'
import type { LessonDetailView } from '../lib/types'
import { RetomarAula } from './estados/estados-da-faixa'

interface Props {
  lesson: LessonDetailView
  viewerId: string | null
  /** O endereço do curso: "Sair da aula" e "Voltar para o curso" enquanto a aula não abre. */
  voltar?: string
  /** A capa do curso, para o cartão das faixas mais velhas. */
  capa?: string | null
  children: (current: LessonDetailView, reread: RereadLesson) => ReactNode
}

/**
 * Relê SÓ a aula, sem mexer na página (24/12/2026). `false` = não deu (ou não há conta): quem chamou
 * cai no `router.refresh()`. A leitura que falha deixa a aula de agora na tela.
 */
export type RereadLesson = () => Promise<boolean>

/** O que a parte tem de principal: o que a criança faz vem antes do que ela vê e lê. */
const PRINCIPAL = ['studio', 'pinta', 'molda', 'pensa', 'conheca', 'quiz', 'video']

function conteudoDasPartes({ blocks, sections }: LessonDetailView): string[] | undefined {
  if (!sections?.length) return undefined
  const tipos = new Map(blocks.map(({ id, kind }) => [id, kind as string]))
  return sections.map(({ blockIds, workspaceBlockId }) => {
    const daParte = [...blockIds, workspaceBlockId ?? ''].map((id) => tipos.get(id) ?? '')
    return PRINCIPAL.find((tipo) => daParte.includes(tipo)) ?? daParte.find(Boolean) ?? ''
  })
}

const semReleitura: RereadLesson = async () => false

function lerAula(
  lesson: { id: string; courseSlug: string },
  viewerId: string,
  signal: AbortSignal,
) {
  return apiGet<LessonDetailView>(
    `/api/members/courses/${encodeURIComponent(lesson.courseSlug)}/lessons/${encodeURIComponent(lesson.id)}`,
    { 'x-sz-viewer': viewerId },
    { signal },
  ).then((current) => {
    if (
      current?.id !== lesson.id ||
      current.courseSlug !== lesson.courseSlug ||
      !Array.isArray(current.blocks)
    )
      throw new Error('A resposta não corresponde à aula.')
    return current
  })
}

/** O Router Cache é um retrato da visita anterior, não a autoridade do progresso.
 * Não monte os players (nem seus autosaves) antes da leitura atual da conta. */
export function LessonResume(props: Props) {
  const [attempt, setAttempt] = useState(0)
  if (!props.viewerId) return props.children(props.lesson, semReleitura)
  return (
    <ResumeAccountLesson
      key={`${props.viewerId}:${props.lesson.id}:${attempt}`}
      {...props}
      viewerId={props.viewerId}
      onRetry={() => setAttempt((value) => value + 1)}
    />
  )
}

function ResumeAccountLesson({
  lesson,
  viewerId,
  voltar,
  capa,
  children,
  onRetry,
}: Props & { viewerId: string; onRetry: () => void }) {
  const source = useRef(lesson)
  source.current = lesson
  const [result, setResult] = useState<
    | { status: 'loading' | 'error' }
    | { status: 'ready'; source: LessonDetailView; current: LessonDetailView }
  >({ status: 'loading' })
  const { id, courseSlug } = lesson
  useEffect(() => {
    const controller = new AbortController()
    setResult({ status: 'loading' })
    void lerAula({ id, courseSlug }, viewerId, controller.signal)
      .then((current) => {
        if (controller.signal.aborted) return
        // Props recebidas durante a leitura podem ser o mesmo retrato antigo, recriado
        // pelo roteador. A resposta atual vence todas elas; só um refresh posterior
        // à conclusão desta leitura pode substituir a aula de entrada.
        setResult({ status: 'ready', source: source.current, current })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ status: 'error' })
      })
    return () => controller.abort()
  }, [id, courseSlug, viewerId])
  const rereading = useRef<AbortController | null>(null)
  useEffect(() => () => rereading.current?.abort(), [])
  const reread = useCallback<RereadLesson>(async () => {
    rereading.current?.abort()
    const controller = new AbortController()
    rereading.current = controller
    // Uma página nova que chegue durante a leitura é mais recente que ela, e vence.
    const entrada = source.current
    try {
      const current = await lerAula({ id, courseSlug }, viewerId, controller.signal)
      if (!controller.signal.aborted) setResult({ status: 'ready', source: entrada, current })
      return true
    } catch {
      // Trocada por uma releitura mais nova (ou a aula fechou): não há o que recuperar.
      return controller.signal.aborted
    }
  }, [id, courseSlug, viewerId])

  if (result.status !== 'ready')
    return (
      <RetomarAula
        // A falha é outra tela: o relógio da demora recomeça e o leitor de tela anuncia.
        key={result.status}
        estado={result.status === 'error' ? 'falhou' : 'lendo'}
        aula={lesson.title}
        conteudos={conteudoDasPartes(lesson)}
        voltar={voltar}
        capa={capa}
        tentarDeNovo={onRetry}
      />
    )
  // Refreshes posteriores (quiz, envio, vídeo) já vêm do servidor e continuam atualizando a
  // aula sem remontar seus editores. A leitura de entrada não congela esse retrato.
  return children(result.source === lesson ? result.current : lesson, reread)
}
