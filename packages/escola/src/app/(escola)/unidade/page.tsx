import { ErrorCard, PageHead } from '@/components/escola-ui'
import { PassosView, SoProfessoresView, UnidadeView } from '@/components/screens/unidade-screens'
import { unitScreenOf } from '@/lib/unit-overview'
import { requireEscolaSection } from '@/server/escola'
import { loadUnitData } from '@/server/unit-data'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Visão da unidade' }

/**
 * A Visão da unidade (gestão e coordenação). Em implantação, os primeiros passos (G2); em uso sem
 * alunos nas turmas, a unidade só com professores (G4); com alunos, a visão da unidade (G3).
 */
export default async function UnidadePage() {
  const access = await requireEscolaSection('unidade')
  if (!access) return null
  const loaded = await loadUnitData(access.link, access.user.firstName)
  if (!loaded)
    return (
      <>
        <PageHead title="Visão da unidade" />
        <ErrorCard
          title="A unidade não carregou agora."
          text="O serviço das escolas não respondeu. Recarregue a página em alguns instantes."
        />
      </>
    )
  const { data } = loaded
  const open = data.counts ? data.counts.ativa + data.counts.solicitada : null
  const screen = unitScreenOf(loaded.status, open)
  if (screen === 'passos') return <PassosView data={data} />
  if (screen === 'so-professores') return <SoProfessoresView data={data} />
  return <UnidadeView data={data} />
}
