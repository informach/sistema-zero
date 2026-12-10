import {
  INSTITUTION_STAFF_ROLE_LABELS,
  type InstitutionPersonView,
  type SchoolClassView,
} from '@sistemazero/core/institutions'
import { formatShortDay, joinNames } from '@/lib/escola-format'
import { Chip, type ChipTone, ErrorCard, PageHead } from '../escola-ui'
import { EquipeInviteForm, PersonActions } from './equipe-actions'

/**
 * G6 Equipe (só a gestão): as pessoas da unidade, a função, as turmas e a situação de cada uma, o
 * convite (14 dias, até 4 professores no plano) e tirar da equipe.
 */
export interface TeamData {
  userId: string
  people: InstitutionPersonView[] | null
  classes: SchoolClassView[] | null
  teachers: { active: number; invited: number; max: number } | null
}

export function personSituation(person: InstitutionPersonView): { tone: ChipTone; text: string } {
  switch (person.status) {
    case 'active':
      return { tone: 'ok', text: 'Ativa' }
    case 'pending':
      return { tone: 'wait', text: `Convite vale até ${formatShortDay(person.expiresAt)}` }
    case 'expired':
      return { tone: 'bad', text: 'Convite vencido' }
    case 'ended':
      return {
        tone: 'mute',
        text: person.endedAt ? `Saiu em ${formatShortDay(person.endedAt)}` : 'Saiu da equipe',
      }
    default:
      return { tone: 'mute', text: 'Convite cancelado' }
  }
}

function classesOf(person: InstitutionPersonView, classes: SchoolClassView[] | null): string {
  if (person.role === 'gestao' || person.role === 'coordenacao') return 'Todas'
  if (!classes) return ''
  const names = classes
    .filter(
      (c) => c.status === 'ativa' && c.teachers.some((t) => t.userId === person.userId && t.active),
    )
    .map((c) => c.name)
  return names.length ? joinNames(names) : 'Nenhuma ainda'
}

const ORDER: Record<InstitutionPersonView['status'], number> = {
  active: 0,
  pending: 1,
  expired: 2,
  ended: 3,
  revoked: 4,
}
const ROLE_ORDER: Record<string, number> = { gestao: 0, coordenacao: 1, professor: 2 }

export function EquipeView({ data }: { data: TeamData }) {
  const people = data.people
  const current = (people ?? [])
    .filter((p) => p.status === 'active' || p.status === 'pending' || p.status === 'expired')
    .sort(
      (a, b) =>
        ORDER[a.status] - ORDER[b.status] ||
        (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9) ||
        (a.name ?? a.email).localeCompare(b.name ?? b.email, 'pt-BR'),
    )
  const gone = (people ?? []).filter((p) => p.status === 'ended' || p.status === 'revoked').length
  const t = data.teachers
  const teachersFree = t ? Math.max(0, t.max - t.active - t.invited) : null
  return (
    <>
      <PageHead
        title="Equipe"
        subtitle="Quem trabalha nesta unidade. Cada pessoa entra com a própria conta, e o que ela vê depende da função."
      />
      <div className="escola-cols">
        <div className="escola-wide">
          {people === null ? (
            <ErrorCard title="A equipe não carregou agora." />
          ) : (
            <section className="escola-card" aria-labelledby="equipe-pessoas">
              <div className="escola-spread">
                <h2 id="equipe-pessoas">Pessoas</h2>
                {t ? <Chip tone="mute">{`Professores: ${t.active} de ${t.max}`}</Chip> : null}
              </div>
              <div className="escola-scroll">
                <table className="escola-table">
                  <thead>
                    <tr>
                      <th scope="col">Pessoa</th>
                      <th scope="col">Função</th>
                      <th scope="col">Turmas</th>
                      <th scope="col">Situação</th>
                      <th scope="col">
                        <span className="escola-sr">O que fazer</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {current.map((person) => {
                      const situation = personSituation(person)
                      const me = person.userId !== null && person.userId === data.userId
                      return (
                        <tr key={person.invitationId}>
                          <td>
                            <b>
                              {person.status === 'active' && person.name
                                ? person.name
                                : person.email}
                            </b>
                            <br />
                            <span className="escola-sm escola-sub">
                              {person.status === 'active'
                                ? person.email
                                : `Convite enviado em ${formatShortDay(person.invitedAt)}`}
                            </span>
                          </td>
                          <td>{INSTITUTION_STAFF_ROLE_LABELS[person.role]}</td>
                          <td>{classesOf(person, data.classes)}</td>
                          <td>
                            <Chip tone={situation.tone}>{situation.text}</Chip>
                          </td>
                          <td>
                            {me ? (
                              <span className="escola-sm escola-sub">Você</span>
                            ) : (
                              <PersonActions
                                invitationId={person.invitationId}
                                name={person.name ?? person.email}
                                pending={person.status !== 'active'}
                              />
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {gone > 0 ? (
                <p className="escola-xs escola-sub">
                  {gone === 1
                    ? '1 pessoa saiu da equipe ou teve o convite cancelado.'
                    : `${gone} pessoas saíram da equipe ou tiveram o convite cancelado.`}
                </p>
              ) : null}
            </section>
          )}
          <section className="escola-card" aria-labelledby="equipe-funcoes">
            <h2 id="equipe-funcoes">O que cada função vê</h2>
            <div className="escola-g3">
              <div className="escola-soft">
                <p className="escola-b">Gestão</p>
                <p className="escola-sm escola-sub">
                  Tudo da unidade, inclusive contrato, vagas e cobranças. Convida e tira pessoas.
                </p>
              </div>
              <div className="escola-soft">
                <p className="escola-b">Coordenação</p>
                <p className="escola-sm escola-sub">
                  Turmas, alunos e famílias, bilhetes, crachás, tablets e relatórios. Não vê
                  cobranças.
                </p>
              </div>
              <div className="escola-soft">
                <p className="escola-b">Professor</p>
                <p className="escola-sm escola-sub">
                  Só as turmas dele: atividades, resultados, trabalhos e recados dos alunos.
                </p>
              </div>
            </div>
            <p className="escola-xs escola-sub">
              Ninguém da escola vê o que o aluno faz em casa, as perguntas dos pais ou os limites da
              família.
            </p>
          </section>
        </div>
        <div className="escola-narrow">
          <EquipeInviteForm teachersFree={teachersFree} />
          <section className="escola-card">
            <h2>Quando alguém sai</h2>
            <p className="escola-sm escola-sub">
              &quot;Tirar da equipe&quot; encerra o acesso na hora. As atividades que a pessoa
              atribuiu continuam com a turma, e a gestão escolhe em Turmas quem passa a dar aula
              nela.
            </p>
          </section>
        </div>
      </div>
    </>
  )
}
