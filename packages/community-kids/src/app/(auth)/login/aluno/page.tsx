import { safeStudyDestination } from '@sistemazero/member-shell/lib/study-access'
import { z } from 'zod'
import { StudentEntry } from '@/components/kids/student-entry'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'
export default async function StudentLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; perfil?: string }>
}) {
  const query = await searchParams
  const device = await shell.study.recognize()
  // `?perfil=` vem da entrega do aparelho no Sistema Zero Família: só um UUID, nunca credencial.
  const perfil = z.string().uuid().safeParse(query.perfil)
  return (
    <StudentEntry
      profiles={device.body.profiles}
      unavailable={device.status !== 200}
      destination={safeStudyDestination(query.next ?? null)}
      preferredProfileId={perfil.success ? perfil.data : undefined}
    />
  )
}
