import {
  type InstitutionPersonView,
  SCHOOL_WORKSHOP_FORMAT_LABELS,
  type SchoolClassView,
  type SchoolEducatorDelegationView,
  type SchoolWorkshopCourseView,
  type SchoolWorkshopLimits,
  type SchoolWorkshopOfferingView,
  type SchoolWorkshopScheduleView,
} from '@sistemazero/core/institutions'
import Link from 'next/link'
import { formatMeeting, formatShortDay, joinNames, plural } from '@/lib/escola-format'
import { helpSummary, type SchoolWorkshopHelpItem } from '@/lib/school-workshop-help'
import {
  delegationChip,
  delegationSummary,
  excludedText,
  materializationChip,
} from '@/lib/school-workshops-view'
import { Chip, EmptyCard, ErrorCard, PageHead } from '../escola-ui'
import {
  DelegationForm,
  OfferingArchive,
  OfferingForm,
  RevokeDelegation,
  ScheduleActions,
  ScheduleForm,
} from './oficinas-actions'

/**
 * Oficinas da escola (E-9): quem conduz, o que a escola escolheu e a agenda. A gestão e a
 * coordenação organizam (delegações); escolher e agendar seguem a delegação de cada pessoa (o
 * serviço das escolas decide). Estado sempre com texto.
 */
export interface OficinasData {
  organizes: boolean
  classes: SchoolClassView[] | null
  people: InstitutionPersonView[] | null
  delegations: {
    delegations: SchoolEducatorDelegationView[]
    limits: SchoolWorkshopLimits | null
    educatorsInUse: number
  } | null
  offerings: SchoolWorkshopOfferingView[] | null
  courses: SchoolWorkshopCourseView[] | null
  schedules: SchoolWorkshopScheduleView[] | null
  /** E-7: os pedidos de ajuda das crianças nas oficinas da pessoa. */
  help: SchoolWorkshopHelpItem[] | null
}

/** E-7: o resumo dos pedidos de ajuda e o caminho para a lista. */
function HelpCard({ help }: { help: SchoolWorkshopHelpItem[] | null }) {
  return (
    <section className="escola-card" aria-labelledby="oficinas-ajuda">
      <h2 id="oficinas-ajuda">Pedidos de ajuda</h2>
      <p className="escola-sub">
        {help ? helpSummary(help) : 'Os pedidos de ajuda não carregaram agora.'}
      </p>
      <Link className="escola-link" href="/oficinas/ajuda">
        Ver os pedidos de ajuda
      </Link>
    </section>
  )
}

function nameOf(userId: string, data: OficinasData): string {
  return (
    data.delegations?.delegations.find((item) => item.userId === userId)?.name ||
    data.people?.find((person) => person.userId === userId)?.name ||
    'Pessoa da equipe'
  )
}

function DelegationsCard({ data }: { data: OficinasData }) {
  const read = data.delegations
  if (!read) return <ErrorCard title="As delegações não carregaram agora." />
  if (!read.limits)
    return (
      <EmptyCard
        title="As Oficinas não estão no contrato"
        text="Para conduzir oficinas na escola, fale com a equipe do Sistema Zero sobre o contrato."
      />
    )
  const current = read.delegations.filter(
    (item) => item.status === 'ativa' || item.status === 'agendada',
  )
  return (
    <section className="escola-card" aria-labelledby="oficinas-quem-conduz">
      <div className="escola-spread">
        <h2 id="oficinas-quem-conduz">Quem conduz</h2>
        <Chip tone="mute">{`Educadores: ${read.educatorsInUse} de ${read.limits.educatorsPerUnit}`}</Chip>
      </div>
      {current.length === 0 ? (
        <p className="escola-sub">Ninguém tem delegação ainda.</p>
      ) : (
        <div className="escola-scroll">
          <table className="escola-table">
            <thead>
              <tr>
                <th scope="col">Pessoa</th>
                <th scope="col">O que faz</th>
                <th scope="col">Período</th>
                <th scope="col">Situação</th>
                <th scope="col">
                  <span className="escola-sr">O que fazer</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {current.map((delegation) => {
                const chip = delegationChip(delegation.status)
                return (
                  <tr key={delegation.id}>
                    <td>
                      <b>{delegation.name || 'Pessoa da equipe'}</b>
                    </td>
                    <td>{delegationSummary(delegation)}</td>
                    <td>
                      {delegation.endsOn
                        ? `${formatShortDay(delegation.startsOn)} a ${formatShortDay(delegation.endsOn)}`
                        : `Desde ${formatShortDay(delegation.startsOn)}`}
                    </td>
                    <td>
                      <Chip tone={chip.tone}>{chip.text}</Chip>
                    </td>
                    <td>
                      <RevokeDelegation id={delegation.id} name={delegation.name} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {data.people && data.classes ? (
        <DelegationForm
          people={data.people.map((person) => ({
            userId: person.userId as string,
            name: person.name ?? person.email,
          }))}
          classes={data.classes.map((item) => ({ id: item.id, name: item.name }))}
          formats={read.limits.formats}
        />
      ) : null}
    </section>
  )
}

function OfferingsCard({ data }: { data: OficinasData }) {
  if (!data.offerings) return <ErrorCard title="As oficinas escolhidas não carregaram agora." />
  const active = data.offerings.filter((item) => item.status === 'ativa')
  return (
    <section className="escola-card" aria-labelledby="oficinas-escolhidas">
      <h2 id="oficinas-escolhidas">Oficinas escolhidas</h2>
      {active.length === 0 ? (
        <p className="escola-sub">Nenhuma oficina escolhida ainda.</p>
      ) : (
        <ul className="escola-list">
          {active.map((offering) => (
            <li key={offering.id} className="escola-line">
              <div>
                <b>{offering.title}</b>
                <br />
                <span className="escola-sm escola-sub">
                  {`${offering.courseTitle} · ${SCHOOL_WORKSHOP_FORMAT_LABELS[offering.format]} · ${plural(offering.lessons.length, 'encontro', 'encontros')}`}
                </span>
              </div>
              <OfferingArchive id={offering.id} version={offering.version} />
            </li>
          ))}
        </ul>
      )}
      {data.courses ? (
        <OfferingForm courses={data.courses} />
      ) : (
        <p className="escola-sub">Os cursos disponíveis não carregaram agora.</p>
      )}
    </section>
  )
}

function SchedulesCard({ data }: { data: OficinasData }) {
  if (!data.schedules) return <ErrorCard title="A agenda não carregou agora." />
  const shown = data.schedules.filter((item) => item.status !== 'reagendada')
  const className = (id: string) => data.classes?.find((item) => item.id === id)?.name ?? 'Turma'
  const conductors =
    data.delegations?.delegations
      .filter(
        (item) =>
          (item.status === 'ativa' || item.status === 'agendada') &&
          item.actions.includes('conduct'),
      )
      .map((item) => ({ userId: item.userId, name: item.name || 'Pessoa da equipe' })) ?? []
  const offerings = (data.offerings ?? []).filter((item) => item.status === 'ativa')
  return (
    <section className="escola-card" aria-labelledby="oficinas-agenda">
      <h2 id="oficinas-agenda">Agenda</h2>
      {shown.length === 0 ? (
        <p className="escola-sub">Nenhuma oficina agendada ainda.</p>
      ) : (
        <ul className="escola-list">
          {shown.map((schedule) => {
            const chip = materializationChip(schedule.materialization, schedule.status)
            const excluded = excludedText(schedule.materialization)
            return (
              <li key={schedule.id} className="escola-line">
                <div>
                  <b>{schedule.offeringTitle}</b> <Chip tone={chip.tone}>{chip.text}</Chip>
                  <br />
                  <span className="escola-sm escola-sub">
                    {`${className(schedule.classId)} · ${SCHOOL_WORKSHOP_FORMAT_LABELS[schedule.format]} · conduz ${joinNames(
                      schedule.conductorUserIds.map((id) => nameOf(id, data)),
                    )}`}
                  </span>
                  <ul className="escola-sm">
                    {schedule.encounters.map((encounter) => {
                      const room = schedule.materialization?.sessions?.find(
                        (item) => item.lessonId === encounter.lessonId,
                      )
                      return (
                        <li key={encounter.lessonId}>
                          {formatMeeting(encounter.startsAt)}
                          {room && schedule.status === 'agendada' ? (
                            <>
                              {' · '}
                              <Link href={`/oficinas/sala/${room.sessionId}`}>Abrir a sala</Link>
                            </>
                          ) : null}
                        </li>
                      )
                    })}
                  </ul>
                  {schedule.materialization?.state === 'refused' &&
                  schedule.materialization.reason ? (
                    <p className="escola-sm" role="status">
                      {schedule.materialization.reason}
                    </p>
                  ) : null}
                  {excluded ? (
                    <p className="escola-sm" role="status">
                      {excluded}
                    </p>
                  ) : null}
                  {schedule.recordingRetentionDays ? (
                    <p className="escola-sm escola-sub">
                      {`Gravação pedida: ${schedule.recordingRetentionDays} dias para a turma rever. Cada família autoriza no Sistema Zero Família.`}
                    </p>
                  ) : null}
                </div>
                {schedule.status === 'agendada' ? (
                  <ScheduleActions
                    id={schedule.id}
                    version={schedule.version}
                    retry={schedule.materialization?.state !== 'done'}
                  />
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
      {data.classes && offerings.length > 0 ? (
        <ScheduleForm
          offerings={offerings.map((item) => ({
            id: item.id,
            version: item.version,
            title: item.title,
            online: item.format !== 'onsite',
            lessons: item.lessons,
          }))}
          classes={data.classes.map((item) => ({ id: item.id, name: item.name }))}
          conductors={conductors}
        />
      ) : null}
    </section>
  )
}

export function OficinasView({ data }: { data: OficinasData }) {
  return (
    <>
      <PageHead
        title="Oficinas"
        subtitle="Oficinas ao vivo com os cursos do Sistema Zero, conduzidas pela equipe da escola. Cada aluno participa com a própria vaga."
      />
      <div className="escola-cols">
        <div className="escola-wide">
          <HelpCard help={data.help} />
          {data.organizes ? <DelegationsCard data={data} /> : null}
          <OfferingsCard data={data} />
          <SchedulesCard data={data} />
        </div>
      </div>
    </>
  )
}
