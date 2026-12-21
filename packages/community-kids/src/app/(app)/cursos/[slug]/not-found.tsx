'use client'

import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { KidsRecado } from '@/components/kids/kids-recado'
import { KidsMascot } from '@/components/kids/mascot'
import { resolveCourseBack } from '@/lib/course-return'

const TITULO = 'Esta parte não está disponível agora'
const AJUDA = 'Você pode escolher outra atividade. Se precisar de ajuda, chame um adulto.'

// O mesmo recado para 403 e 404, sem revelar se o curso existe ou para quem foi liberado.
export default function CursoIndisponivel() {
  const origem = useSearchParams().get('de')
  const voltar = resolveCourseBack(origem ?? undefined)
  return (
    <KidsRecado
      art={<KidsMascot expression="thinking" className="size-28" />}
      title={TITULO}
      actions={
        <>
          <Link href={voltar.href} className="sz-btn-gradient min-h-14 px-8 text-lg">
            {voltar.label}
          </Link>
          <ZappyOuvirButton textos={[`${TITULO}. ${AJUDA} ${voltar.label}.`]} />
        </>
      }
    >
      <p>{AJUDA}</p>
    </KidsRecado>
  )
}
