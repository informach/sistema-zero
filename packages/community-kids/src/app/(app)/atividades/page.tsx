import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { type ParaFazerLook, ParaFazerPagina } from '@/components/kids/para-fazer/para-fazer'
import { bandTheme, bandVisual } from '@/lib/band-visual'
import { readKidsParaFazer, readMyCourseSlugs } from '@/server/para-fazer'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * Marco B (B3, prancha XX-2): o "Para fazer" de casa. Da escola (todas as atividades abertas que a
 * criança recebeu, também as só de sala, com o prazo, a professora e o recado não lido), Da
 * família (as sugestões dos responsáveis; nunca no Realizador) e Continuar. Só o pendente: o que
 * ela terminou sai daqui. As bibliotecas saíram (a atividade abre pela trilha).
 */
export default async function ParaFazerPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  const platform = await getKidsPlatformContext()
  const adulto = platform.presentationBand === 'realizador'
  const [view, courseSlugs] = await Promise.all([
    readKidsParaFazer({ withFamily: !adulto }),
    readMyCourseSlugs(),
  ])
  const visual = bandVisual(platform.presentationBand)
  const look: ParaFazerLook =
    bandTheme(platform.presentationBand) === 'arquiteto'
      ? { kind: 'arquiteto' }
      : visual
        ? { kind: 'faixa', visual }
        : { kind: 'kids' }
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link
          href="/trilhas"
          prefetch={false}
          className="inline-flex min-h-11 w-fit items-center gap-2 font-extrabold text-(--sz-action)"
        >
          <ArrowLeft className="size-5" aria-hidden />
          Aprender
        </Link>
        <h1 className="sz-display text-[2.375rem] leading-tight">Para fazer</h1>
        <p className="m-0 font-bold text-(--sz-ink-muted) text-[1.0625rem]">
          {adulto
            ? 'As atividades da turma e o que você começou.'
            : 'As atividades da escola, as sugestões da família e o que você começou.'}
        </p>
      </header>
      <ParaFazerPagina view={view} look={look} adulto={adulto} courseSlugs={courseSlugs} />
    </KidsBand>
  )
}
