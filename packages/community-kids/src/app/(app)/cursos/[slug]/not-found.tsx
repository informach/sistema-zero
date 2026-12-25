'use client'

import { useSearchParams } from 'next/navigation'
import { CursoNaoAbre } from '@/components/kids/curso/nao-abre'
import { KidsBand } from '@/components/kids/kids-band'
import { resolveCourseBack } from '@/lib/course-return'

/** O mesmo recado para 403 e 404, sem revelar se o curso existe ou para quem foi liberado. */
export default function CursoIndisponivel() {
  const voltar = resolveCourseBack(useSearchParams().get('de') ?? undefined)
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <CursoNaoAbre voltar={voltar} />
    </KidsBand>
  )
}
