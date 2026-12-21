'use client'

import { useState } from 'react'
import { SaveCourseButton } from '@/components/familia/learn/save-course-button'

/**
 * O marcador da "Minha lista" por cima da capa do Início (a ilha cliente das capas, que são do
 * servidor). Guarda o estado aqui: tirar da lista esvazia o marcador e o cartão fica até a
 * próxima leitura, como no Aprender.
 */
export function MarcadorDaCapa({
  courseSlug,
  courseTitle,
  salvo,
}: {
  courseSlug: string
  courseTitle: string
  salvo: boolean
}) {
  const [saved, setSaved] = useState(salvo)
  return (
    <SaveCourseButton
      variant="capa"
      courseSlug={courseSlug}
      courseTitle={courseTitle}
      saved={saved}
      onChange={setSaved}
    />
  )
}
