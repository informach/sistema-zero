import type {
  SchoolActivityView,
  SchoolClassView,
  SchoolWallAttentionView,
} from '@sistemazero/core/institutions'
import { escolaCourseHref, escolaLessonHref } from '@/lib/escola-course'
import { plural } from '@/lib/escola-format'
import { wallAttentionRow } from '@/lib/school-wall'
import {
  classChip,
  dueText,
  type FormationFocus,
  type ProgressSummary,
  progressLine,
  teacherActivityLabel,
} from '@/lib/teaching'
import { EscolaIcon } from '../escola-icon'
import { Chip, EmptyCard, ErrorCard, IconList, PageHead, ProgressBar } from '../escola-ui'

/**
 * P1 Minhas turmas (o início do professor): as turmas dele com a atividade em andamento e quem já
 * começou e concluiu, o que pede a atenção dele, a aula da Jornada que vale fazer antes e a formação.
 */
export interface TeacherClassCard {
  klass: SchoolClassView
  activity: SchoolActivityView | null
  /** `null` quando o andamento não carregou (o cartão diz em texto). */
  summary: ProgressSummary | null
}

export interface MinhasTurmasData {
  /** "Terça, 9 de março". */
  today: string
  personName: string
  schoolName: string | null
  /** `null` quando as turmas não carregaram. */
  cards: TeacherClassCard[] | null
  /**
   * O que pede atenção: os trabalhos para olhar e os recados dos alunos, por atividade, contados no
   * serviço das escolas. `null` quando a leitura não carregou.
   */
  attention: {
    toLook: { count: number; activityId: string; label: string }[]
    unread: { count: number; activityId: string; label: string }[]
    /** Lote K: os chamados do tablet ("Chamar a professora") que ainda não foram lidos. */
    help?: { count: number; activityId: string; label: string }[]
  } | null
  /** Os trabalhos para olhar de alguma atividade não carregaram (o Members não respondeu). */
  attentionPartial: boolean
  /**
   * C4: os jogos que os alunos mandaram para o mural esperando a pessoa, no total e por turma.
   * `null` quando a leitura não carregou (a linha diz em texto).
   */
  wall?: SchoolWallAttentionView | null
  /** A aula da Jornada em andamento numa turma que a pessoa ainda não fez (A4: abre no Escola). */
  before: {
    lessonId: string
    courseSlug: string
    number: number
    courseTitle: string
    minutes: number | null
    /**
     * Revisão da A4: a aula abre para a conta agora (o curso lido diz que ela não está travada).
     * Sem isso, o botão leva ao curso, e não à aula travada (o 423 do Members).
     */
    open: boolean
  } | null
  /** A trilha da formação em andamento (ou a primeira), com a próxima aula (A4). */
  formation: FormationFocus | null
}

const FAMILY_ONLY = [
  'Projetos feitos em casa',
  'Perguntas e conversas dos pais',
  'Limites de tempo da família',
]

export function MinhasTurmasView({ data }: { data: MinhasTurmasData }) {
  const subtitle = `${data.today} · suas turmas${data.schoolName ? ` na ${data.schoolName}` : ''}`
  const wall = wallAttentionRow(data.wall ?? null)
  const attention = [
    ...(data.attention?.help ?? []).map((item) => ({
      key: `ajuda-${item.activityId}`,
      tone: 'recado' as const,
      title: `${plural(item.count, 'aluno chamou', 'alunos chamaram')} você pelo tablet`,
      text: item.label,
      href: `/atividades/${item.activityId}`,
      action: 'Ver quem chamou',
    })),
    ...(data.attention?.toLook ?? []).map((item) => ({
      key: `olhar-${item.activityId}`,
      tone: 'check' as const,
      title: `${plural(item.count, 'trabalho pronto', 'trabalhos prontos')} para você olhar`,
      text: item.label,
      href: `/atividades/${item.activityId}?filtro=olhar`,
      action: 'Ver trabalhos',
    })),
    ...(wall ? [{ key: 'mural', tone: 'check' as const, ...wall }] : []),
    ...(data.attention?.unread ?? []).map((item) => ({
      key: `recados-${item.activityId}`,
      tone: 'recado' as const,
      title: `${plural(item.count, 'recado de aluno', 'recados de alunos')} para ler`,
      text: item.label,
      href: `/atividades/${item.activityId}`,
      action: 'Ler recados',
    })),
  ]
  return (
    <>
      <PageHead title={`Olá, ${data.personName}`} subtitle={subtitle} />
      <div className="escola-cols">
        <div className="escola-wide">
          {data.cards === null ? (
            <ErrorCard title="As suas turmas não carregaram agora." />
          ) : data.cards.length === 0 ? (
            <EmptyCard
              title="Você ainda não tem turma"
              text="A gestão ou a coordenação da escola escolhe quem dá aula em cada turma. Enquanto isso, conheça a Jornada e a sua formação."
              action={
                <div className="escola-wrap">
                  <a className="escola-btn2" href="/jornada">
                    Ver a Jornada
                  </a>
                  <a className="escola-btn2" href="/formacao">
                    Ver a formação
                  </a>
                </div>
              }
            />
          ) : (
            <div className="escola-g2">
              {data.cards.map((card) => (
                <ClassCard key={card.klass.id} card={card} />
              ))}
            </div>
          )}
          {data.cards && data.cards.length > 0 ? (
            <section className="escola-card" aria-labelledby="p1-atencao">
              <h2 id="p1-atencao">Pede sua atenção</h2>
              {data.attention === null ? (
                <p className="escola-sub">O que pede a sua atenção não carregou agora.</p>
              ) : null}
              {attention.length === 0 ? (
                data.attention !== null && !data.attentionPartial && data.wall !== null ? (
                  <p className="escola-sub">Nada pede a sua atenção agora.</p>
                ) : null
              ) : (
                attention.map((item) => (
                  <div className="escola-row" key={item.key}>
                    <span className="escola-avatar-lg" aria-hidden="true">
                      <EscolaIcon name={item.tone} className="escola-icon escola-icon-sm" />
                    </span>
                    <div className="escola-grow">
                      <p className="escola-b">{item.title}</p>
                      <p className="escola-sm escola-sub">{item.text}</p>
                    </div>
                    <a className="escola-btn2" data-size="sm" href={item.href}>
                      {item.action}
                    </a>
                  </div>
                ))
              )}
              {data.attention !== null && data.attentionPartial ? (
                <p className="escola-sm escola-sub">
                  Os trabalhos para olhar da biblioteca não carregaram agora.
                </p>
              ) : null}
              {data.wall === null ? (
                <p className="escola-sm escola-sub">
                  Os jogos esperando o mural não carregaram agora.
                </p>
              ) : null}
            </section>
          ) : null}
        </div>
        <div className="escola-narrow">
          {data.before ? (
            <section className="escola-card" aria-labelledby="p1-antes">
              <h2 id="p1-antes">Antes da aula</h2>
              <p className="escola-sm escola-sub">
                Você ainda não fez a aula {data.before.number} de {data.before.courseTitle} na sua
                Jornada do professor. Fazer antes ajuda a prever onde a turma vai travar.
              </p>
              {data.before.open ? (
                <a
                  className="escola-btn2"
                  href={escolaLessonHref('jornada', data.before.courseSlug, data.before.lessonId)}
                >
                  {`Fazer a aula ${data.before.number}${data.before.minutes ? ` (${data.before.minutes} min)` : ''}`}
                </a>
              ) : (
                <a
                  className="escola-btn2"
                  href={escolaCourseHref('jornada', data.before.courseSlug)}
                >
                  Ver o curso
                </a>
              )}
            </section>
          ) : null}
          {data.formation ? (
            <section className="escola-card" aria-labelledby="p1-formacao">
              <h2 id="p1-formacao">Sua formação</h2>
              <p className="escola-b">{data.formation.title}</p>
              <ProgressBar
                value={data.formation.done}
                max={data.formation.total}
                label={`${data.formation.done} de ${data.formation.total} aulas da formação`}
              />
              <p className="escola-sm escola-sub">
                {`${data.formation.done} de ${data.formation.total} aulas`}
                {data.formation.next ? ` · próxima: "${data.formation.next}"` : ' · concluída'}
              </p>
              {data.formation.nextLessonId ? (
                <a
                  className="escola-btn2"
                  href={escolaLessonHref(
                    'formacao',
                    data.formation.slug,
                    data.formation.nextLessonId,
                  )}
                >
                  {data.formation.done > 0 ? 'Continuar' : 'Começar'}
                </a>
              ) : null}
              <a className="escola-link" href="/formacao">
                Ver a formação
              </a>
            </section>
          ) : null}
          <section className="escola-card" aria-labelledby="p1-familia">
            <h3 id="p1-familia">Fica com a família</h3>
            <IconList items={FAMILY_ONLY} icon="x" tone="no" />
          </section>
        </div>
      </div>
    </>
  )
}

function ClassCard({ card }: { card: TeacherClassCard }) {
  const { klass, activity, summary } = card
  return (
    <section className="escola-card" aria-labelledby={`p1-turma-${klass.id}`}>
      <div className="escola-spread">
        <h2 id={`p1-turma-${klass.id}`}>{klass.name}</h2>
        <Chip tone="mute">{classChip(klass)}</Chip>
      </div>
      {activity ? (
        <>
          <p className="escola-cap" style={{ color: 'var(--sz-escola-action)' }}>
            Atividade em andamento
          </p>
          <p className="escola-b">{teacherActivityLabel(activity.content)}</p>
          {summary ? (
            <>
              <ProgressBar
                value={summary.started}
                max={summary.total}
                label={`${summary.started} de ${summary.total} começaram`}
              />
              <p className="escola-sm escola-sub">{`${progressLine(summary)} · ${dueText(activity)}`}</p>
            </>
          ) : (
            <p className="escola-sm escola-sub">O andamento não carregou agora.</p>
          )}
        </>
      ) : (
        <>
          <p className="escola-cap">Sem atividade aberta</p>
          <p className="escola-sm escola-sub">
            Atribua uma aula da Jornada
            {klass.libraryCovered ? ' ou uma atividade da Biblioteca Escolar' : ''}.
          </p>
        </>
      )}
      <div className="escola-wrap">
        <a className="escola-btn2" data-size="sm" href={`/turmas/${klass.id}`}>
          Abrir a turma
        </a>
        <a className="escola-btn" data-size="sm" href={`/turmas/${klass.id}/aula`}>
          Começar a aula
        </a>
      </div>
    </section>
  )
}
