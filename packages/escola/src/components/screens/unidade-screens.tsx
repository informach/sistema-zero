import {
  INSTITUTION_PERSON_STATUS_LABELS,
  INSTITUTION_STAFF_ROLE_LABELS,
  type InstitutionPersonView,
  type SchoolActivityView,
  type SchoolChargeSpaceView,
  type SchoolClassView,
  type SchoolContractSummaryView,
  type SchoolDeviceView,
  type SchoolImplantationView,
  type SchoolSeatsView,
  type SchoolStaffRole,
} from '@sistemazero/core/institutions'
import type { SchoolUnitGameRooms } from '@sistemazero/core/multiplayer/school-rooms'
import { formatSchoolCents } from '@sistemazero/core/school-pricing'
import {
  firstName,
  formatDay,
  formatDayMonth,
  formatMeeting,
  greeting,
  initialOf,
  joinNames,
  plural,
  saoPauloDay,
  schoolWeek,
} from '@/lib/escola-format'
import { unitClassLine, unitSummary, unitToday } from '@/lib/school-game-rooms'
import { TICKET_BEFORE_TABLET } from '@/lib/ticket-copy'
import {
  activityLabel,
  attentionItems,
  implantationCalendar,
  implantationChecklist,
  nextMeeting,
} from '@/lib/unit-overview'
import {
  Chip,
  type ChipTone,
  ErrorCard,
  IconList,
  Kpi,
  Line,
  PageHead,
  ProgressBar,
  Tip,
} from '../escola-ui'

/**
 * A Visão da unidade (G2, G3 e G4 do canvas). A página do servidor lê o espaço da escola e passa
 * tudo pronto; cada parte que não carregou vira o cartão de erro dela (`null`), nunca um número
 * inventado.
 */
export interface UnitData {
  /** O instante da leitura (ISO): as datas e a saudação saem iguais no servidor e na prova. */
  now: string
  role: SchoolStaffRole
  personName: string
  schoolName: string
  yearLabel: string | null
  seats: SchoolSeatsView | null
  teachers: { active: number; invited: number; max: number } | null
  counts: { solicitada: number; ativa: number; arquivada: number } | null
  classes: SchoolClassView[] | null
  activities: SchoolActivityView[] | null
  people: InstitutionPersonView[] | null
  devices: SchoolDeviceView[] | null
  /** Só a gestão lê o contrato e as cobranças (`undefined` para a coordenação). */
  charges?: SchoolChargeSpaceView[] | null
  contract?: SchoolContractSummaryView | null
  /** `false` quando o contrato não pôde ser lido (o cartão diz). */
  contractRead?: boolean
  implantation: SchoolImplantationView | null
  /**
   * Multiplayer na escola: o cartão "Salas de jogo agora" (só turmas com o combinado ligado).
   * `null` quando a leitura não veio; ausente nas provas de antes.
   */
  gameRooms?: SchoolUnitGameRooms | null
}

const PERSON_TONE: Record<InstitutionPersonView['status'], ChipTone> = {
  active: 'ok',
  pending: 'wait',
  expired: 'bad',
  ended: 'mute',
  revoked: 'mute',
}

function studentsOpen(counts: UnitData['counts']): number | null {
  return counts ? counts.ativa + counts.solicitada : null
}

/** As turmas em que cada pessoa dá aula ("5º A e 5º B"). */
function classesOf(userId: string | null, classes: readonly SchoolClassView[] | null): string {
  if (!userId || !classes) return ''
  return joinNames(
    classes
      .filter((c) => c.teachers.some((t) => t.userId === userId && t.active))
      .map((c) => c.name),
  )
}

function teachersLine(teachers: UnitData['teachers']): string {
  if (!teachers) return ''
  const free = Math.max(0, teachers.max - teachers.active - teachers.invited)
  return `${teachers.active} de ${plural(teachers.max, 'professor', 'professores')}. ${
    free === 0
      ? 'O plano está completo.'
      : `Ainda ${free === 1 ? 'cabe mais 1' : `cabem mais ${free}`}.`
  }`
}

function nextCharge(charges: readonly SchoolChargeSpaceView[] | null | undefined) {
  return (
    [...(charges ?? [])]
      .filter((charge) => charge.status === 'aberta')
      .sort((a, b) => a.dueOn.localeCompare(b.dueOn))[0] ?? null
  )
}

function TeamCard({ data }: { data: UnitData }) {
  const teachers = (data.people ?? []).filter(
    (p) => p.role === 'professor' && (p.status === 'active' || p.status === 'pending'),
  )
  return (
    <section className="escola-card" aria-labelledby="unidade-equipe">
      <h2 id="unidade-equipe">Equipe</h2>
      {data.people === null ? (
        <p className="escola-sm escola-sub">A lista da equipe não carregou agora.</p>
      ) : teachers.length === 0 ? (
        <p className="escola-sm escola-sub">Nenhum professor na equipe ainda.</p>
      ) : (
        <div>
          {teachers.map((person) => (
            <div className="escola-row" key={person.invitationId}>
              <span className="escola-avatar" aria-hidden="true">
                {initialOf(person.name ?? person.email)}
              </span>
              <div className="escola-grow">
                <p className="escola-b">{person.name ? firstName(person.name) : person.email}</p>
                <p className="escola-sm escola-sub">
                  {classesOf(person.userId, data.classes) || 'Sem turma ainda'}
                </p>
              </div>
              <Chip tone={PERSON_TONE[person.status]}>
                {INSTITUTION_PERSON_STATUS_LABELS[person.status]}
              </Chip>
            </div>
          ))}
        </div>
      )}
      {data.teachers ? <p className="escola-xs escola-sub">{teachersLine(data.teachers)}</p> : null}
    </section>
  )
}

function FamilyCard() {
  return (
    <section className="escola-card">
      <h3>Fica com a família</h3>
      <IconList
        icon="x"
        tone="no"
        items={[
          'Projetos feitos em casa',
          'Perguntas e conversas dos pais',
          'Limites de tempo da família',
        ]}
      />
    </section>
  )
}

function ContractCard({ data }: { data: UnitData }) {
  if (data.role !== 'gestao') return null
  const charge = nextCharge(data.charges)
  return (
    <section className="escola-card" aria-labelledby="unidade-contrato">
      <h2 id="unidade-contrato">Contrato</h2>
      {data.charges === null ? (
        <p className="escola-sm escola-sub">As cobranças não carregaram agora.</p>
      ) : (
        <Line label="Próxima cobrança">
          {charge ? formatDayMonth(charge.dueOn) : 'Nenhuma em aberto'}
        </Line>
      )}
      <Line label="Forma">Pix com nota fiscal</Line>
      <a className="escola-link" href="/contrato">
        Ver contrato e vagas
      </a>
    </section>
  )
}

/** G3: a unidade em uso, com alunos. */
export function UnidadeView({ data }: { data: UnitData }) {
  const now = new Date(data.now)
  const seats = data.seats
  const attention = attentionItems({
    role: data.role,
    devices: data.devices,
    waiting: data.counts?.solicitada ?? null,
    charges: data.charges ?? null,
    now,
  })
  const ready = data.devices?.filter((d) => d.status === 'pronto').length ?? 0
  const openActivities = data.activities ?? null
  const classesWithActivity = new Set(openActivities?.map((a) => a.classId) ?? []).size
  return (
    <>
      <PageHead
        title={`${greeting(now)}${data.personName ? `, ${data.personName}` : ''}`}
        subtitle={`${data.schoolName} · ${schoolWeek(now)}`}
        actions={
          <a className="escola-btn2" href="/relatorios">
            Abrir relatórios
          </a>
        }
      />
      <div className="escola-g4">
        <Kpi
          cap="Vagas em uso"
          value={seats ? `${seats.used} de ${seats.contracted}` : 'Sem contrato'}
          note={
            !seats
              ? 'A equipe do Sistema Zero prepara o contrato com você.'
              : seats.free > 0
                ? `Ainda ${seats.free === 1 ? 'cabe 1 aluno' : `cabem ${seats.free} alunos`}.`
                : 'Para mais alunos, peça vagas no contrato.'
          }
        />
        <Kpi
          cap="Esperando o acesso"
          value={data.counts ? data.counts.solicitada : 'Sem leitura'}
          note={
            data.counts
              ? 'alunos já na turma, sem o acesso aberto ainda.'
              : 'A contagem dos alunos não carregou agora.'
          }
        />
        <Kpi
          cap="Atividades da escola"
          value={openActivities ? openActivities.length : 'Sem leitura'}
          note={
            openActivities
              ? `em andamento em ${plural(classesWithActivity, 'turma', 'turmas')}.`
              : 'As atividades não carregaram agora.'
          }
        />
        <Kpi
          cap="Tablets prontos"
          value={data.devices ? `${ready} de ${data.devices.length}` : 'Sem leitura'}
          note={
            data.devices
              ? 'tablets aceitam o crachá dos alunos.'
              : 'A lista dos tablets não carregou agora.'
          }
        />
      </div>
      <div className="escola-cols">
        <div className="escola-wide">
          <ClassesTable data={data} />
          <GameRoomsCard data={data} />
          <section className="escola-card" aria-labelledby="unidade-atencao">
            <h2 id="unidade-atencao">Pede sua atenção</h2>
            {attention.length === 0 ? (
              <p className="escola-sub">Nada pedindo a sua atenção agora.</p>
            ) : (
              <div>
                {attention.map((item) => (
                  <div className="escola-row" key={item.key}>
                    <Chip tone={item.tone}>{item.tag}</Chip>
                    <div className="escola-grow">
                      <p className="escola-b">{item.title}</p>
                      <p className="escola-sm escola-sub">{item.detail}</p>
                    </div>
                    <a className="escola-btn2" data-size="sm" href={item.href}>
                      {item.action}
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
        <div className="escola-narrow">
          <TeamCard data={data} />
          <ContractCard data={data} />
          <FamilyCard />
        </div>
      </div>
    </>
  )
}

/**
 * Multiplayer na escola (prancha Escola-Unidade): as salas de jogo abertas agora, por turma, para a
 * coordenação e a gestão. Só turmas com o combinado ligado e sala aberta; "Ver na turma" leva à aba
 * "Salas de jogo", onde a coordenação encerra e tira (a gestão só vê). Sem nada aberto nem nada
 * encerrado hoje, o cartão não aparece.
 */
export function GameRoomsCard({ data }: { data: UnitData }) {
  const rooms = data.gameRooms
  if (rooms === undefined) return null
  if (rooms === null) return <ErrorCard title="As salas de jogo não carregaram agora." />
  if (rooms.classes.length === 0 && rooms.today.closed === 0 && rooms.today.removed === 0)
    return null
  const teachersOf = (classId: string) =>
    (data.classes?.find((klass) => klass.id === classId)?.teachers ?? [])
      .filter((teacher) => teacher.active && teacher.name)
      .map((teacher) => firstName(teacher.name))
  return (
    <section className="escola-card" aria-labelledby="unidade-salas-de-jogo">
      <h2 id="unidade-salas-de-jogo">Salas de jogo agora</h2>
      <p className="escola-sm escola-sub">
        {rooms.classes.length ? unitSummary(rooms) : 'Nenhuma sala de jogo aberta agora.'}
      </p>
      {rooms.classes.map((item) => (
        <div className="escola-row" key={item.classId}>
          <div className="escola-grow">
            <p className="escola-b">{item.className}</p>
            <p className="escola-sm escola-sub">{unitClassLine(item, teachersOf(item.classId))}</p>
          </div>
          <a className="escola-btn2" data-size="sm" href={`/turmas/${item.classId}?parte=salas`}>
            Ver na turma
          </a>
        </div>
      ))}
      <p className="escola-sm escola-sub">{unitToday(rooms)}</p>
    </section>
  )
}

function ClassesTable({ data }: { data: UnitData }) {
  if (data.classes === null) return <ErrorCard title="Turmas" />
  const active = data.classes.filter((c) => c.status === 'ativa')
  return (
    <section className="escola-card" aria-labelledby="unidade-turmas">
      <div className="escola-spread">
        <h2 id="unidade-turmas">Turmas</h2>
        <a className="escola-link" href="/turmas">
          Ver todas
        </a>
      </div>
      {active.length === 0 ? (
        <p className="escola-sub">Nenhuma turma no ano letivo ainda.</p>
      ) : (
        <div className="escola-scroll">
          <table className="escola-table">
            <thead>
              <tr>
                <th scope="col">Turma</th>
                <th scope="col">Professor</th>
                <th scope="col">Alunos</th>
                <th scope="col">Atividade em andamento</th>
              </tr>
            </thead>
            <tbody>
              {active.map((klass) => {
                const current = data.activities?.find((a) => a.classId === klass.id)
                const teacher = klass.teachers.filter((t) => t.active && t.name)
                return (
                  <tr key={klass.id}>
                    <td className="escola-b">{klass.name}</td>
                    <td>
                      {teacher.length
                        ? joinNames(teacher.map((t) => firstName(t.name)))
                        : 'Sem professor'}
                    </td>
                    <td>{klass.students}</td>
                    <td>
                      {current
                        ? activityLabel(current)
                        : data.activities === null
                          ? 'Sem leitura agora'
                          : 'Nenhuma agora'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="escola-xs escola-sub">
        Conta só o que foi feito nas atividades da escola. O que o aluno faz em casa fica com a
        família.
      </p>
    </section>
  )
}

/** G4: a unidade usando o Sistema Zero só com os professores (as vagas dos alunos esperam). */
export function SoProfessoresView({ data }: { data: UnitData }) {
  const now = new Date(data.now)
  const meeting = data.implantation ? nextMeeting(data.implantation.steps, now) : null
  const contracted = data.seats?.contracted ?? null
  const people = (data.people ?? []).filter((p) => p.status === 'active' || p.status === 'pending')
  return (
    <>
      <PageHead
        title={`${greeting(now)}${data.personName ? `, ${data.personName}` : ''}`}
        subtitle={`${data.schoolName} · por enquanto, a escola usa o Sistema Zero na formação dos professores`}
        actions={
          data.role === 'gestao' ? (
            <a className="escola-btn2" href="/equipe">
              Convidar professor
            </a>
          ) : null
        }
      />
      <div className="escola-g4">
        <Kpi
          cap="Professores"
          value={data.teachers ? `${data.teachers.active} de ${data.teachers.max}` : 'Sem leitura'}
          note="aceitaram o convite."
        />
        <Kpi
          cap="Convites enviados"
          value={data.teachers ? data.teachers.invited : 'Sem leitura'}
          note="esperam a pessoa aceitar."
        />
        <Kpi
          cap="Vagas de alunos"
          value={contracted !== null ? `0 de ${contracted}` : 'Sem contrato'}
          note={
            contracted !== null
              ? 'em uso. Estão no plano, esperando a escola.'
              : 'A equipe do Sistema Zero prepara o contrato com você.'
          }
        />
      </div>
      <div className="escola-cols">
        <div className="escola-wide">
          <section className="escola-card" aria-labelledby="unidade-formacao">
            <h2 id="unidade-formacao">A equipe</h2>
            {data.people === null ? (
              <p className="escola-sub">A lista da equipe não carregou agora.</p>
            ) : people.length === 0 ? (
              <p className="escola-sub">Ninguém na equipe ainda além de você.</p>
            ) : (
              <div className="escola-scroll">
                <table className="escola-table">
                  <thead>
                    <tr>
                      <th scope="col">Pessoa</th>
                      <th scope="col">Função</th>
                      <th scope="col">Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {people.map((person) => (
                      <tr key={person.invitationId}>
                        <td className="escola-b">{person.name ?? person.email}</td>
                        <td>{INSTITUTION_STAFF_ROLE_LABELS[person.role]}</td>
                        <td>
                          <Chip tone={PERSON_TONE[person.status]}>
                            {person.status === 'active' && person.acceptedAt
                              ? `Ativa desde ${formatDay(person.acceptedAt)}`
                              : INSTITUTION_PERSON_STATUS_LABELS[person.status]}
                          </Chip>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="escola-xs escola-sub">
              A formação de cada professor aparece em Formação. As criações de cada um ficam com
              ele.
            </p>
          </section>
          <section className="escola-card" aria-labelledby="unidade-encontro">
            <h2 id="unidade-encontro">Próximo encontro</h2>
            {meeting ? (
              <div className="escola-row">
                <div className="escola-grow">
                  <p className="escola-b">{meeting.title}</p>
                  <p className="escola-sm escola-sub">
                    {formatMeeting(meeting.scheduledAt as string)}
                    {meeting.detail ? ` · ${meeting.detail}` : ''}
                  </p>
                </div>
                <Chip tone="mute">Marcado</Chip>
              </div>
            ) : (
              <p className="escola-sub">
                Nenhum encontro marcado. A equipe do Sistema Zero marca as datas com você.
              </p>
            )}
          </section>
        </div>
        <div className="escola-narrow">
          <section className="escola-card" data-tone="brand" aria-labelledby="unidade-reservado">
            <p className="escola-cap">Espaço reservado no seu plano</p>
            <h2 id="unidade-reservado">Alunos</h2>
            <p className="escola-sm">
              {contracted !== null
                ? `O plano da ${data.schoolName} já tem ${plural(contracted, 'vaga', 'vagas')} de alunos. Quando a equipe estiver pronta para levar às turmas, é só criar as turmas e importar a planilha: o preço não muda até passar de ${plural(contracted, 'aluno', 'alunos')}.`
                : 'O plano da escola já inclui os alunos. Quando a equipe estiver pronta, é só criar as turmas e importar a planilha.'}
            </p>
            <p className="escola-sm escola-sub">
              Com os alunos, aparecem as atividades das turmas, os bilhetes das famílias, os crachás
              e os relatórios.
            </p>
            <a className="escola-btn" data-tone="brand" href="/turmas">
              Criar a primeira turma
            </a>
          </section>
          {data.role === 'gestao' ? <PlanCard data={data} /> : null}
        </div>
      </div>
    </>
  )
}

function PlanCard({ data }: { data: UnitData }) {
  const contract = data.contract
  return (
    <section className="escola-card" aria-labelledby="unidade-plano">
      <h2 id="unidade-plano">Plano</h2>
      {data.contractRead === false ? (
        <p className="escola-sm escola-sub">O contrato não carregou agora.</p>
      ) : !contract ? (
        <p className="escola-sm escola-sub">Ainda não há contrato em vigor.</p>
      ) : (
        <>
          <Line label="Vagas de alunos">{`${contract.seats} (${contract.seatsUsed} em uso)`}</Line>
          <Line label="Professores">{`${contract.teachersActive} de ${contract.maxTeachers}`}</Line>
          <Line label="Por mês">{formatSchoolCents(contract.monthly.totalCents)}</Line>
          <Line label="Pagamento">Pix com nota fiscal</Line>
        </>
      )}
    </section>
  )
}

/** G2: os primeiros passos da unidade (também a visão da unidade enquanto ela está em implantação). */
export function PassosView({ data, standalone }: { data: UnitData; standalone?: boolean }) {
  const now = new Date(data.now)
  const today = saoPauloDay(now)
  const active = data.classes?.filter((c) => c.status === 'ativa') ?? null
  const checklist = implantationChecklist({
    role: data.role,
    seats: data.seats,
    yearLabel: data.yearLabel,
    teachers: data.teachers,
    classes:
      active?.map((c) => ({ name: c.name, teachers: c.teachers.filter((t) => t.active).length })) ??
      null,
    studentsOpen: studentsOpen(data.counts),
    devices: data.devices
      ? {
          total: data.devices.length,
          ready: data.devices.filter((d) => d.status === 'pronto').length,
        }
      : null,
    teamSteps: data.implantation?.steps ?? [],
  })
  const missing = checklist.total - checklist.done
  const calendar = data.implantation ? implantationCalendar(data.implantation.steps) : []
  return (
    <>
      <PageHead
        title="Primeiros passos da unidade"
        crumb={standalone ? { href: '/unidade', label: 'Visão da unidade' } : undefined}
        subtitle={`${
          missing === 0
            ? 'Todos os passos estão feitos.'
            : `${missing === 1 ? 'Falta 1 passo' : `Faltam ${missing} passos`} para começar.`
        } A equipe do Sistema Zero acompanha a implantação com você.`}
      />
      <div className="escola-cols">
        <div className="escola-wide">
          <section className="escola-card" aria-labelledby="passos-implantacao">
            <div className="escola-spread">
              <h2 id="passos-implantacao">Implantação</h2>
              <Chip tone={missing === 0 ? 'ok' : 'run'}>
                {checklist.done} de {checklist.total} feitos
              </Chip>
            </div>
            <ProgressBar
              value={checklist.done}
              max={checklist.total}
              label={`${checklist.done} de ${checklist.total} passos feitos`}
            />
            {data.implantation === null ? (
              <p className="escola-sm escola-sub">
                Os passos que a equipe do Sistema Zero marcou não carregaram agora.
              </p>
            ) : null}
            <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {checklist.items.map((item, index) => (
                <li className="escola-step" key={item.key}>
                  <span className="escola-dot" data-state={item.state} aria-hidden="true">
                    {index + 1}
                  </span>
                  <div className="escola-grow">
                    <p className="escola-b">{item.title}</p>
                    {item.detail ? <p className="escola-sm escola-sub">{item.detail}</p> : null}
                  </div>
                  {item.state === 'now' && item.href ? (
                    <a className="escola-btn" data-size="sm" href={item.href}>
                      Continuar
                    </a>
                  ) : (
                    <Chip
                      tone={item.state === 'done' ? 'ok' : item.state === 'now' ? 'run' : 'mute'}
                    >
                      {item.status}
                    </Chip>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>
        <div className="escola-narrow">
          <section className="escola-card" aria-labelledby="passos-calendario">
            <h2 id="passos-calendario">Calendário</h2>
            {calendar.length === 0 ? (
              <p className="escola-sm escola-sub">
                A equipe do Sistema Zero marca as datas da formação e das revisões com você.
              </p>
            ) : (
              calendar.map((entry) => (
                <Line key={`${entry.title}-${entry.when}`} label={entry.title}>
                  {entry.when}
                </Line>
              ))
            )}
          </section>
          <Tip tone="brand" icon="check">
            Na primeira aula ninguém precisa de e-mail nem senha: o crachá basta.{' '}
            {TICKET_BEFORE_TABLET}
          </Tip>
          {standalone ? null : (
            <p className="escola-xs escola-sub">
              Hoje é {formatDay(today)}. Quando a unidade entrar em uso, aqui aparece a visão da
              unidade.
            </p>
          )}
        </div>
      </div>
    </>
  )
}
