import type { LiveCatalogView } from '@sistemazero/core/live'
import { NossaTurma } from '@/components/kids/comunidade/turma'
import { KidsBand } from '@/components/kids/kids-band'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/** Um encontro começado há menos de três horas ainda é o de agora. */
const DURACAO = 3 * 3_600_000

const quando = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))

/** A turma da oficina ao vivo, a única de quem estuda em casa. */
export default async function NossaTurmaPage() {
  const [turma, catalog] = await Promise.all([
    shell.members.getMyClassReadonly().catch(() => null),
    shell.gateway
      .gatewayFetchReadonly<LiveCatalogView>('/members/live/catalog', { timeoutMs: 1500 })
      .catch(() => null),
  ])
  const classroom = turma?.status === 200 ? (turma.body?.classroom ?? null) : null
  const proximo = classroom
    ? ((catalog?.status === 200 ? catalog.body?.sessions : undefined) ?? [])
        .filter((session) => session.cohortId === classroom.cohortId)
        .map((session) => ({ ...session, inicio: session.occurrenceStartsAt ?? session.startsAt }))
        .filter((session) => Date.parse(session.inicio) >= Date.now() - DURACAO)
        .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))[0]
    : undefined
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <NossaTurma
        turma={
          classroom && {
            nome: classroom.title,
            colegas: classroom.classmates,
            proximo: proximo
              ? { quando: quando(proximo.inicio), titulo: proximo.title ?? null }
              : null,
          }
        }
      />
    </KidsBand>
  )
}
