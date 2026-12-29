import { isSchoolClassAgeBand } from '@sistemazero/core/institutions'
import { TrilhasView } from '@/components/screens/trilhas-screen'
import { classBands } from '@/lib/school-band-tracks'
import { readBandCatalog } from '@/server/band-catalog'
import { requireEscolaSection } from '@/server/escola'
import { readActivities } from '@/server/school-reads'
import { isUuid } from '@/server/space-bff'
import { readTeachingClasses } from '@/server/teaching-classes'
import { readBandTracks } from '@/server/teaching-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Trilhas' }

const one = (value: string | string[] | undefined) => (typeof value === 'string' ? value : null)

/**
 * Trilhas por faixa (U3, prancha Esc-Trilhas): as Trilhas do professor. A faixa vem do endereço
 * (`?faixa=`); sem ela, a da turma de onde a pessoa veio (`?turma=`, que segue até o P5) ou a primeira
 * das turmas de quem lê (sem turma, a Faísca). A área (`?area=`) e o item aberto (`?item=`) também.
 */
export default async function TrilhasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const access = await requireEscolaSection('trilhas')
  if (!access) return null
  const query = await searchParams
  const institutionId = access.link.institutionId
  const classes = await readTeachingClasses(access.link)
  const bands = classes.ok ? classBands(classes.data) : null
  const asked = one(query.faixa)
  const turma = one(query.turma)
  const classId = turma && isUuid(turma) ? turma.toLowerCase() : null
  // Vindo de uma turma, a faixa dela; sem pedir faixa, a primeira das turmas (sem turma, a Faísca).
  const fromClass = classes.ok ? classes.data.find((c) => c.id === classId)?.ageBand : undefined
  const band = isSchoolClassAgeBand(asked) ? asked : (fromClass ?? bands?.[0]?.band ?? 'faisca')
  const area = one(query.area)
  const item = one(query.item)
  const [tracks, opens, ended, bandCatalog] = await Promise.all([
    readBandTracks(band),
    readActivities(institutionId, 'abertas'),
    readActivities(institutionId, 'encerradas'),
    readBandCatalog(),
  ])
  return (
    <TrilhasView
      data={{
        band,
        classBands: bands,
        tracks: tracks.ok ? tracks.data : null,
        area: area && /^[a-z0-9-]{1,60}$/.test(area) ? area : null,
        item: item && isUuid(item) ? item.toLowerCase() : null,
        classId,
        all: one(query.todos) === '1',
        bandCatalog,
        activities: [...(opens.ok ? opens.data.items : []), ...(ended.ok ? ended.data.items : [])],
      }}
    />
  )
}
