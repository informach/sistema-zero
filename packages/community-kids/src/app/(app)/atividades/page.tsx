import { redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { ParaFazer } from '@/components/kids/para-fazer/tela'
import { readKidsParaFazer, readMyCourseSlugs } from '@/server/para-fazer'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/** "Para fazer": tudo o que a escola pediu, a família sugeriu e a pessoa começou. */
export default async function ParaFazerPage() {
  if (!(await getSession())) redirect('/login')
  const faixa = (await getKidsPlatformContext()).presentationBand ?? 'construtor'
  const adulto = faixa === 'realizador'
  const [view, cursos] = await Promise.all([
    readKidsParaFazer({ withFamily: !adulto }),
    readMyCourseSlugs(),
  ])
  const frase = adulto
    ? 'As atividades da turma e o que você começou.'
    : 'As atividades da escola, as sugestões da família e o que você começou.'
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo="Para fazer"
        frase={frase}
        fala={['Para fazer', frase]}
        voltar={voltarPara('/trilhas')}
      />
      <ParaFazer faixa={faixa} view={view} cursos={cursos} />
    </KidsBand>
  )
}
