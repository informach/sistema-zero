'use client'

import { StudioProjectPlayer } from '@sistemazero/studio/player'
import { sanitizeProjectForHost } from '@sistemazero/studio/project-validation'
import { useEffect, useMemo } from 'react'

/**
 * C4 (Sistema Zero Escola, S03): o jogo do mural da escola para a equipe no app Escola. O BFF já
 * leu os bytes da versão do envio no servidor e conferiu a impressão; aqui o projeto passa de novo
 * pela régua do host do Estúdio antes de rodar no iframe. Só o Clássico de blocos ou JavaScript; o
 * que não passa vira `onError`. Carregue com `next/dynamic` e `ssr: false`.
 */
export function SchoolWallPlayer(props: {
  project: unknown
  title: string
  className?: string
  onError(): void
}) {
  const { project: raw, onError } = props
  const project = useMemo(() => {
    // O documento que a régua recusa (forma torta, versão que precisa de conversão) lança: não roda.
    try {
      const sanitized = sanitizeProjectForHost(raw)
      return sanitized && (sanitized.kind ?? 'classic') === 'classic' ? sanitized : null
    } catch {
      return null
    }
  }, [raw])
  useEffect(() => {
    if (!project) onError()
  }, [project, onError])
  if (!project) return null
  return (
    <StudioProjectPlayer
      project={project}
      title={props.title}
      className={props.className}
      onError={onError}
    />
  )
}
