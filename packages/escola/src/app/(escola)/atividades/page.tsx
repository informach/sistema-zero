import { AtividadesView } from '@/components/screens/atividades-screen'
import { coveredClasses } from '@/lib/teaching'
import { requireEscolaSection } from '@/server/escola'
import { readActivities } from '@/server/school-reads'
import { isUuid } from '@/server/space-bff'
import { readTeachingClasses } from '@/server/teaching-classes'
import { readLibrary } from '@/server/teaching-reads'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Atividades' }

const one = (value: string | string[] | undefined) => (typeof value === 'string' ? value : null)

/**
 * P3 Atividades (A3): o catálogo da Biblioteca Escolar, só com a biblioteca contratada para as
 * turmas de quem lê. Sem turma coberta, nem lê o catálogo: a tela leva às Trilhas.
 */
export default async function AtividadesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const access = await requireEscolaSection('atividades')
  if (!access) return null
  const query = await searchParams
  const institutionId = access.link.institutionId
  const classes = await readTeachingClasses(access.link)
  const covered = classes.ok ? coveredClasses(classes.data).length > 0 : false
  const [library, opens, ended] = covered
    ? await Promise.all([
        readLibrary(),
        readActivities(institutionId, 'abertas'),
        readActivities(institutionId, 'encerradas'),
      ])
    : ([null, null, null] as const)
  const selected = one(query.atividade)
  const classId = one(query.turma)
  const time = one(query.tempo)
  return (
    <AtividadesView
      data={{
        library: library?.ok ? library.data : null,
        classes: classes.ok ? classes.data : null,
        activities: [
          ...(opens?.ok ? opens.data.items : []),
          ...(ended?.ok ? ended.data.items : []),
        ],
        selectedId: selected && isUuid(selected) ? selected.toLowerCase() : null,
        time: time === '30' || time === '50' ? time : null,
        classId: classId && isUuid(classId) ? classId.toLowerCase() : null,
      }}
    />
  )
}
