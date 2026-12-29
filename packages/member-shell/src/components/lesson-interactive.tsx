'use client'

import { type ComponentProps, lazy, Suspense, useEffect, useState } from 'react'

// O player também serve aulas sem práticas. Os jogos, cenas e projetos ficam em outro
// pacote, compartilhado pelas aulas com e sem seções.
const Activity = lazy(() =>
  import('./learning-activity').then(({ InteractiveLessonBlock }) => ({
    default: InteractiveLessonBlock,
  })),
)

export function InteractiveLessonBlock({
  waitForVideo = false,
  ...props
}: ComponentProps<typeof Activity> & { waitForVideo?: boolean }) {
  // O aviso continua sendo controlado por LessonVideoGate. Uma pausa no vídeo nunca
  // desmonta o jogo já iniciado. O estado pertence ao bloco da parte atual.
  const [started, setStarted] = useState(!waitForVideo)
  useEffect(() => {
    if (!waitForVideo) setStarted(true)
  }, [waitForVideo])
  if (waitForVideo && !started) return null
  return (
    <Suspense
      fallback={
        <p role="status" className="p-4">
          Abrindo a atividade…
        </p>
      }
    >
      <Activity {...props} />
    </Suspense>
  )
}
