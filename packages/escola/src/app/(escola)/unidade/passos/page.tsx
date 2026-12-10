import { ErrorCard, PageHead } from '@/components/escola-ui'
import { PassosView } from '@/components/screens/unidade-screens'
import { requireEscolaSection } from '@/server/escola'
import { loadUnitData } from '@/server/unit-data'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Primeiros passos da unidade' }

/** Os primeiros passos da unidade (G2), também depois que a unidade entra em uso. */
export default async function PassosPage() {
  const access = await requireEscolaSection('unidade')
  if (!access) return null
  const loaded = await loadUnitData(access.link, access.user.firstName)
  if (!loaded)
    return (
      <>
        <PageHead title="Primeiros passos da unidade" />
        <ErrorCard title="A implantação não carregou agora." />
      </>
    )
  return <PassosView data={loaded.data} standalone />
}
