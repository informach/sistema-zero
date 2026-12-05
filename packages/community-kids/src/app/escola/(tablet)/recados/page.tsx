import { z } from 'zod'
import { SchoolMessagesView } from '@/components/escola/school-messages-view'
import { readSchoolActivities } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'

/** Lote K (K4): os recados com a professora, uma conversa por atividade da escola. */
export default async function SchoolMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ atividade?: string }>
}) {
  const [activities, { atividade }] = await Promise.all([readSchoolActivities(), searchParams])
  const selected = z.string().uuid().safeParse(atividade)
  return (
    <SchoolMessagesView
      activities={activities}
      selectedId={selected.success ? selected.data.toLowerCase() : null}
    />
  )
}
