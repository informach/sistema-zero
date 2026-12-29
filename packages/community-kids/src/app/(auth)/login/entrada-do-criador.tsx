import { safeStudyDestination } from '@sistemazero/member-shell/lib/study-access'
import { z } from 'zod'
import { StudentEntry } from '@/components/kids/student-entry'
import { familiaHref } from '@/server/familia-url'
import { shell } from '@/server/shell-context'

export type ConsultaDeEntrada = { next?: string | string[]; perfil?: string | string[] }

/** A entrega do aparelho e a entrada direta usam os mesmos perfis e a mesma validação. */
export async function EntradaDoCriador({ query }: { query: ConsultaDeEntrada }) {
  const device = await shell.study.recognize()
  // `?perfil=` vem da entrega do aparelho no Sistema Zero Família: só um UUID, nunca credencial.
  const perfil = z.string().uuid().safeParse(query.perfil)
  return (
    <StudentEntry
      familia={familiaHref('/login') ?? '/login/responsavel'}
      profiles={device.body.profiles}
      unavailable={device.status !== 200}
      destination={safeStudyDestination(query.next ?? null)}
      preferredProfileId={perfil.success ? perfil.data : undefined}
    />
  )
}
