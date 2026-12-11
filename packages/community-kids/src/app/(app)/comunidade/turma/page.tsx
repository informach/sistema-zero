import type { LiveCatalogView } from '@sistemazero/core/live'
import { ArrowLeft, CalendarDays } from 'lucide-react'
import Link from 'next/link'
import { KidsBand } from '@/components/kids/kids-band'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

const CORES = ['#0e7c86', '#6d3bf5', '#c8246f', '#0b7a54', '#b55a00', '#5a6a8a']

function quando(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

/**
 * Nossa turma (proposta visual do Arquiteto, 11/12/2026, prancha C5): a turma da oficina ao vivo
 * (a única turma da criança de casa), o próximo encontro e os colegas pelo primeiro nome. Sem
 * turma, o convite para as oficinas.
 */
export default async function NossaTurmaPage() {
  const [turma, catalog] = await Promise.all([
    shell.members.getMyClassReadonly().catch(() => null),
    shell.gateway
      .gatewayFetchReadonly<LiveCatalogView>('/members/live/catalog', { timeoutMs: 1500 })
      .catch(() => null),
  ])
  const classroom = turma?.status === 200 ? (turma.body?.classroom ?? null) : null
  const agora = Date.now()
  const proximo = classroom
    ? ((catalog?.status === 200 ? catalog.body?.sessions : undefined) ?? [])
        .filter((session) => session.cohortId === classroom.cohortId)
        .map((session) => ({ ...session, inicio: session.occurrenceStartsAt ?? session.startsAt }))
        .filter((session) => Date.parse(session.inicio) >= agora - 3 * 3_600_000)
        .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))[0]
    : undefined
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
      <Link
        href="/comunidade"
        prefetch={false}
        className="inline-flex min-h-11 w-fit items-center gap-2 font-extrabold text-(--sz-action)"
      >
        <ArrowLeft className="size-5" aria-hidden />
        Comunidade
      </Link>
      <header>
        <h1 className="sz-display text-[2.375rem] leading-tight">Nossa turma</h1>
        <p className="mt-1 font-bold text-(--sz-ink-muted) text-[1.0625rem]">
          {classroom
            ? `${classroom.title}.`
            : 'Sua turma é a da oficina ao vivo. Entre numa oficina para criar junto com colegas.'}
        </p>
      </header>
      {classroom ? (
        <>
          <section className="aq-carta flex flex-wrap items-center gap-4 p-5">
            <span
              aria-hidden
              className="grid size-12 shrink-0 place-items-center rounded-[0.875rem] bg-[#0e7c86] text-white"
            >
              <CalendarDays className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-black">
                {proximo
                  ? `Próximo encontro: ${quando(proximo.inicio)}`
                  : 'Sem encontro marcado agora'}
              </p>
              {proximo?.title ? (
                <p className="font-bold text-(--sz-ink-muted) text-sm">{proximo.title}</p>
              ) : null}
            </div>
            <Link href="/oficinas" prefetch={false} className="aq-botao aq-botao--branco">
              Ver a oficina
            </Link>
          </section>
          {classroom.classmates.length ? (
            <ul
              aria-label="Colegas da turma"
              className="m-0 grid list-none grid-cols-2 gap-4 p-0 sm:grid-cols-3 xl:grid-cols-6"
            >
              {classroom.classmates.map((colega, index) => {
                const nome = colega.firstName ?? 'Colega'
                return (
                  <li
                    key={colega.profileId}
                    className="aq-carta flex flex-col items-center gap-2 px-3 py-5 text-center"
                  >
                    <span
                      aria-hidden
                      className="grid size-16 place-items-center rounded-full font-black text-2xl text-white"
                      style={{ background: CORES[index % CORES.length] }}
                    >
                      {nome.slice(0, 1).toUpperCase()}
                    </span>
                    <b className="font-extrabold">{nome}</b>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="aq-carta p-5 font-bold">
              Por enquanto você é a única pessoa da turma por aqui.
            </p>
          )}
        </>
      ) : (
        <Link href="/oficinas" prefetch={false} className="aq-botao w-fit">
          Ver as oficinas
        </Link>
      )}
    </KidsBand>
  )
}
