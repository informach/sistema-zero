import { initialPedagogicalIndicatorFilters } from '@sistemazero/core/pedagogical-indicators'
import { PedagogicalIndicatorsPanel } from '@sistemazero/ui/pedagogical-indicators'
import { notFound } from 'next/navigation'
import { ErrorCard, PageHead } from '@/components/escola-ui'
import { requireEscolaSection } from '@/server/escola'
import { isUuid } from '@/server/space-bff'
import { readTeachingClass, readTeachingClasses } from '@/server/teaching-classes'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Acompanhamento pedagógico da turma' }
export default async function ClassPedagogyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const access = await requireEscolaSection('turmas')
  if (!access) return null
  const { id: raw } = await params
  if (!isUuid(raw)) notFound()
  const id = raw.toLowerCase(),
    [klass, classes] = await Promise.all([
      readTeachingClass(access.link, id),
      readTeachingClasses(access.link),
    ])
  if (!klass.ok) {
    if (klass.status === 404) notFound()
    return (
      <>
        <PageHead title="Acompanhamento pedagógico" crumb={{ href: '/turmas', label: 'Turmas' }} />
        <ErrorCard title="A turma não carregou agora." />
      </>
    )
  }
  const initial = initialPedagogicalIndicatorFilters(await searchParams, new Date())
  const choices = [
    ...new Map([klass.data, ...(classes.ok ? classes.data : [])].map((c) => [c.id, c])).values(),
  ].map((c) => ({ id: c.id, label: c.name, href: `/turmas/${c.id}/pedagogia` }))
  return (
    <>
      <PageHead
        title={`Acompanhamento · ${klass.data.name}`}
        subtitle="Objetivos, observações humanas e condições das tarefas desta turma."
        crumb={{ href: `/turmas/${id}`, label: 'Voltar à turma' }}
      />
      <PedagogicalIndicatorsPanel
        endpoint={`/api/escola/pedagogia/${id}`}
        contentsEndpoint={`/api/escola/pedagogia/${id}/conteudos`}
        initialFilters={initial.filters}
        initialError={initial.error}
        appearance="school"
        classes={choices}
        classId={id}
      />
    </>
  )
}
