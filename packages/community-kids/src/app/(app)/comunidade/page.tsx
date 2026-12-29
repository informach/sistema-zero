import { kidsPageCopy } from '@sistemazero/core/kids-platform'
import { Botao } from '@sistemazero/member-shell/components/kids'
import { Mail, Route } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Comunidade } from '@/components/kids/comunidade/comunidade'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { NumerosDaPagina } from '@/components/kids/moldura/numeros-da-pagina'
import { CREATORS_WALL_HREF } from '@/components/kids/nav'
import { creatorsNotInPlan } from '@/lib/kids-walls-screens'
import { getMyWallsReadonly } from '@/server/hub'
import { getTeacherThreadsUnreadReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'

export const dynamic = 'force-dynamic'

/** A Comunidade. A Faísca e o Explorador entram direto no Mural. */
export default async function ComunidadePage() {
  const { presentationBand: faixa } = await getKidsPlatformContext()
  if (faixa === 'faisca' || faixa === 'explorador') redirect(CREATORS_WALL_HREF)
  if (faixa === null) return <SemFaixa />
  const [naoLidos, walls] = await Promise.all([
    getTeacherThreadsUnreadReadonly()
      .then((res) => (res.status === 200 ? (res.body?.count ?? 0) : 0))
      // Sem o número, a porta mostra a frase de sempre.
      .catch(() => 0),
    getMyWallsReadonly(),
  ])
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <Comunidade
        faixa={faixa}
        naoLidos={naoLidos}
        comMural={!creatorsNotInPlan(walls)}
        numeros={<NumerosDaPagina />}
      />
    </KidsBand>
  )
}

/** Sem a data de nascimento não há faixa, e a comunidade é por faixa. */
function SemFaixa() {
  const { community: frase } = kidsPageCopy(null)
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina titulo="Comunidade" frase={frase} fala={['Comunidade.', frase]} />
      <div className="flex flex-wrap gap-3">
        <Botao como={Link} papel="seguir" icone={Route} href="/trilhas" prefetch={false}>
          Abrir Aprender
        </Botao>
        <Botao como={Link} papel="outro" icone={Mail} href="/recados" prefetch={false}>
          Falar com a equipe
        </Botao>
      </div>
    </KidsBand>
  )
}
