import { redirect } from 'next/navigation'
import { ParaFazerDoExplorador } from '@/components/kids/explorador/explorador-pedidos'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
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
  const frase = adulto
    ? 'As atividades da turma e o que você começou.'
    : 'As atividades da escola, as sugestões da família e o que você começou.'
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
      <AltoDaPagina
        titulo="Para fazer"
        frase={frase}
        fala={['Para fazer', frase]}
        voltar={voltarPara('/trilhas')}
      />
      {visual === 'explorador' ? (
        <ParaFazerDoExplorador view={view} courseSlugs={courseSlugs} />
      ) : (
        <ParaFazerPagina view={view} look={look} adulto={adulto} courseSlugs={courseSlugs} />
      )}
    </KidsBand>
  )
}
