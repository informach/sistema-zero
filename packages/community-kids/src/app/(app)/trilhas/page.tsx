import type { NativeCourseCollectionView } from '@sistemazero/member-shell/lib/types'
import { redirect } from 'next/navigation'
import { Aprender } from '@/components/kids/aprender/tela'
import { KidsBand } from '@/components/kids/kids-band'
import { NumerosDaPagina } from '@/components/kids/moldura/numeros-da-pagina'
import { ageBandsReadonly, bandTracksReadonly } from '@/server/members'
import { readKidsParaFazer } from '@/server/para-fazer'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/** Aprender: lê as trilhas, os pedidos e os cursos da pessoa, e entrega à tela. */
export default async function TrilhasPage() {
  if (!(await getSession())) redirect('/login')
  // Sem faixa conhecida, a tela é a do meio.
  const faixa = (await getKidsPlatformContext()).presentationBand ?? 'construtor'
  const [trilhas, catalogo, colecao, paraFazer] = await Promise.all([
    bandTracksReadonly(),
    ageBandsReadonly(),
    shell.gateway
      .gatewayFetchReadonly<NativeCourseCollectionView>('/members/courses', {
        timeoutMs: 1500,
        query: { audience: 'kids' },
      })
      .catch(() => null),
    readKidsParaFazer({ withFamily: faixa !== 'realizador' }).catch(() => null),
  ])
  if (!trilhas) throw new Error('Não foi possível abrir as trilhas agora. Tente de novo.')
  // A coleção só serve para a aula que a escola pediu abrir em casa: curso mora dentro da trilha.
  const cursos =
    colecao?.status === 200 && colecao.body?.viewMode === 'study' ? colecao.body.courses : []
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <Aprender
        faixa={faixa}
        trilhas={trilhas}
        catalogo={catalogo}
        paraFazer={paraFazer}
        cursos={new Map(cursos.map((curso) => [curso.courseId, curso.courseSlug]))}
        numeros={faixa === 'construtor' || faixa === 'inventor' ? <NumerosDaPagina /> : null}
      />
    </KidsBand>
  )
}
