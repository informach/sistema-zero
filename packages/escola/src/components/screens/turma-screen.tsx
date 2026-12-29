import { type AgeBandsCatalog, bandNamesFrom } from '@sistemazero/core/band-authoring'
import type {
  SchoolActivityResultsView,
  SchoolActivityView,
  SchoolClassRankingStaffView,
  SchoolClassStudentView,
  SchoolClassView,
  SchoolWallReviewView,
} from '@sistemazero/core/institutions'
import type { SchoolClassGameRooms } from '@sistemazero/core/multiplayer/school-rooms'
import { formatShortDay, plural } from '@/lib/escola-format'
import { gameRoomsTabLabel } from '@/lib/school-game-rooms'
import { wallTabLabel } from '@/lib/school-wall'
import {
  classSubtitle,
  dueText,
  progressSummary,
  progressTone,
  rowDetail,
  teacherActivityLabel,
  teacherActivityTitle,
} from '@/lib/teaching'
import { Chip, EmptyCard, ErrorCard, IconList, PageHead, ProgressBar } from '../escola-ui'
import { WallTab } from './mural-turma'
import { CombinadosTab } from './turma-combinados'
import { GameRoomsTab } from './turma-salas-de-jogo'

/**
 * P2 A turma: a atividade atribuída com o que cada aluno fez (os primeiros da lista), os rascunhos,
 * as atividades anteriores, o andamento, a aba Alunos e a aba "Mural da turma" (C4, os jogos que os
 * alunos mandaram para o mural da escola). "Começar a aula" leva à aula em sala (P6).
 */
export interface TurmaData {
  klass: SchoolClassView
  schoolName: string | null
  tab: 'atividades' | 'alunos' | 'mural' | 'combinados' | 'salas'
  /** A atividade aberta mais nova e o resultado (`results: null` quando não carregou). */
  open: { activity: SchoolActivityView; results: SchoolActivityResultsView | null } | null
  /** `null` quando a lista das atividades não carregou. */
  drafts: SchoolActivityView[] | null
  ended: SchoolActivityView[] | null
  /** Só na aba Alunos; `null` quando não carregou. */
  students: SchoolClassStudentView[] | null
  /**
   * C4: o mural da turma (o número da aba e a aba); `null` quando não carregou. A página sempre
   * manda; sem ele, a aba fica sem número e a lista diz que não carregou.
   */
  wall?: SchoolWallReviewView | null
  /** Trilhas por faixa (U3): o ranking do mês, só na aba Combinados; `null` quando não carregou. */
  ranking?: SchoolClassRankingStaffView | null
  /** As faixas como a autoria editou (`null`: os padrões do core). */
  bandCatalog?: AgeBandsCatalog | null
  /**
   * Multiplayer na escola: as salas de jogo da turma. `undefined`: quem lê não cuida das salas (a
   * gestão), sem a aba nem o combinado; `null`: a leitura não veio agora.
   */
  gameRooms?: SchoolClassGameRooms | null
}

const FAMILY_ONLY = [
  'Projetos feitos em casa',
  'Perguntas e conversas dos pais',
  'Limites de tempo da família',
]
const SHOWN_ROWS = 6

export function TurmaView({ data }: { data: TurmaData }) {
  const { klass } = data
  const base = `/turmas/${klass.id}`
  return (
    <>
      <PageHead
        crumb={{ href: '/turmas', label: 'Turmas' }}
        title={`${klass.name} · ${plural(klass.students, 'aluno', 'alunos')}`}
        subtitle={classSubtitle(klass, data.schoolName, bandNamesFrom(data.bandCatalog))}
        actions={
          <a className="escola-btn" href={`${base}/aula`}>
            Começar a aula
          </a>
        }
      />
      <nav className="escola-tabs" aria-label="Partes da turma">
        <a
          className="escola-tab"
          href={base}
          aria-current={data.tab === 'atividades' ? 'page' : undefined}
        >
          Atividades
        </a>
        <a
          className="escola-tab"
          href={`${base}?parte=alunos`}
          aria-current={data.tab === 'alunos' ? 'page' : undefined}
        >
          Alunos
        </a>
        <a
          className="escola-tab"
          href={`${base}?parte=mural`}
          aria-current={data.tab === 'mural' ? 'page' : undefined}
        >
          {wallTabLabel(data.wall ?? null)}
        </a>
        <a className="escola-tab" href={`${base}/pedagogia`}>
          Acompanhamento pedagógico
        </a>
        <a
          className="escola-tab"
          href={`${base}?parte=combinados`}
          aria-current={data.tab === 'combinados' ? 'page' : undefined}
        >
          Combinados
        </a>
        {data.gameRooms?.enabled || data.tab === 'salas' ? (
          <a
            className="escola-tab"
            href={`${base}?parte=salas`}
            aria-current={data.tab === 'salas' ? 'page' : undefined}
          >
            {gameRoomsTabLabel(data.gameRooms ?? null)}
          </a>
        ) : null}
      </nav>
      {data.tab === 'alunos' ? (
        <StudentsTab data={data} />
      ) : data.tab === 'mural' ? (
        <WallTab wall={data.wall ?? null} />
      ) : data.tab === 'combinados' ? (
        <CombinadosTab
          klass={klass}
          ranking={data.ranking ?? null}
          {...(data.gameRooms === undefined ? {} : { gameRooms: data.gameRooms })}
        />
      ) : data.tab === 'salas' ? (
        <GameRoomsTab classId={klass.id} rooms={data.gameRooms ?? null} />
      ) : (
        <ActivitiesTab data={data} />
      )}
    </>
  )
}

/** Escolher o que atribuir sem perder a turma: as Trilhas e a biblioteca levam `turma` até o P5. */
function assignHref(klass: SchoolClassView, where: 'trilhas' | 'atividades') {
  return `/${where}?turma=${klass.id}`
}

function ActivitiesTab({ data }: { data: TurmaData }) {
  const { klass, open } = data
  const summary = open?.results ? progressSummary(open.results) : null
  return (
    <div className="escola-cols">
      <div className="escola-wide">
        {open ? (
          <section className="escola-card" aria-labelledby="p2-atual">
            <div className="escola-spread" style={{ alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                <p className="escola-cap" style={{ color: 'var(--sz-escola-action)' }}>
                  {`Atividade atribuída · ${dueText(open.activity)}`}
                </p>
                <h2 id="p2-atual">{teacherActivityTitle(open.activity.content)}</h2>
              </div>
              <a className="escola-btn" data-size="sm" href={assignHref(klass, 'trilhas')}>
                Atribuir nova
              </a>
            </div>
            {open.results === null ? (
              <p className="escola-sub">O andamento dos alunos não carregou agora.</p>
            ) : open.results.rows.length === 0 ? (
              <p className="escola-sub">Nenhum aluno recebeu esta atividade ainda.</p>
            ) : (
              <div>
                {open.results.rows.slice(0, SHOWN_ROWS).map((row) => (
                  <div className="escola-row" key={row.enrollmentId}>
                    <div className="escola-grow">
                      <p className="escola-b">{row.name}</p>
                      {rowDetail(row) ? (
                        <p className="escola-sm escola-sub">{rowDetail(row)}</p>
                      ) : null}
                    </div>
                    <Chip tone={progressTone(row.progress)}>{row.label}</Chip>
                  </div>
                ))}
              </div>
            )}
            <div className="escola-spread">
              <p className="escola-sm escola-sub">
                {open.results
                  ? `Mostrando ${Math.min(SHOWN_ROWS, open.results.rows.length)} de ${open.results.total}.`
                  : ''}
              </p>
              <a className="escola-link" href={`/atividades/${open.activity.id}`}>
                Ver o resultado completo
              </a>
            </div>
          </section>
        ) : (
          <EmptyCard
            title="Nenhuma atividade aberta nesta turma"
            text={
              klass.libraryCovered
                ? 'Escolha uma aula das Trilhas ou uma atividade da Biblioteca Escolar para a turma.'
                : 'Escolha uma aula das Trilhas para a turma. Esta turma não tem a Biblioteca Escolar.'
            }
            action={
              <div className="escola-wrap">
                <a className="escola-btn" data-size="sm" href={assignHref(klass, 'trilhas')}>
                  Escolher nas Trilhas
                </a>
                {klass.libraryCovered ? (
                  <a className="escola-btn2" data-size="sm" href={assignHref(klass, 'atividades')}>
                    Escolher na biblioteca
                  </a>
                ) : null}
              </div>
            }
          />
        )}
        {data.drafts && data.drafts.length > 0 ? (
          <section className="escola-card" aria-labelledby="p2-rascunhos">
            <h2 id="p2-rascunhos">Rascunhos</h2>
            {data.drafts.map((activity) => (
              <div className="escola-row" key={activity.id}>
                <div className="escola-grow">
                  <p className="escola-b">{teacherActivityLabel(activity.content)}</p>
                  <p className="escola-sm escola-sub">
                    {`Guardado em ${formatShortDay(activity.createdAt)} · ainda não foi para os alunos`}
                  </p>
                </div>
                <a className="escola-btn2" data-size="sm" href={`/atividades/${activity.id}`}>
                  Abrir
                </a>
              </div>
            ))}
          </section>
        ) : null}
        <section className="escola-card" aria-labelledby="p2-anteriores">
          <h2 id="p2-anteriores">Atividades anteriores</h2>
          {data.ended === null ? (
            <p className="escola-sub">As atividades anteriores não carregaram agora.</p>
          ) : data.ended.length === 0 ? (
            <p className="escola-sub">Nenhuma atividade encerrada ainda.</p>
          ) : (
            data.ended.map((activity) => (
              <div className="escola-row" key={activity.id}>
                <div className="escola-grow">
                  <p className="escola-b">{teacherActivityLabel(activity.content)}</p>
                  <p className="escola-sm escola-sub">
                    {`Encerrada em ${formatShortDay(activity.endedAt)} · ${plural(activity.students, 'aluno recebeu', 'alunos receberam')}`}
                  </p>
                </div>
                <a className="escola-btn2" data-size="sm" href={`/atividades/${activity.id}`}>
                  Resultado
                </a>
              </div>
            ))
          )}
        </section>
      </div>
      <div className="escola-narrow">
        {summary ? (
          <section className="escola-card" aria-labelledby="p2-andamento">
            <h3 id="p2-andamento">Andamento da turma</h3>
            <span className="escola-kpi">{`${summary.started} de ${summary.total}`}</span>
            <ProgressBar
              value={summary.started}
              max={summary.total}
              label={`${summary.started} de ${summary.total} começaram`}
            />
            <p className="escola-sm escola-sub">
              {`começaram a atividade · ${plural(summary.done, 'concluiu', 'concluíram')} · ${
                summary.toLook === 1
                  ? '1 está para você olhar'
                  : `${summary.toLook} estão para você olhar`
              }`}
            </p>
          </section>
        ) : null}
        <section className="escola-card" aria-labelledby="p2-familia">
          <h3 id="p2-familia">Fica com a família</h3>
          <IconList items={FAMILY_ONLY} icon="x" tone="no" />
          <p className="escola-xs escola-sub">
            Quando a família deixa, quem já fez esta aula em casa aparece como "Feita antes" e não
            precisa repetir. O projeto de casa continua só da família.
          </p>
        </section>
      </div>
    </div>
  )
}

function StudentsTab({ data }: { data: TurmaData }) {
  const students = data.students
  return (
    <div className="escola-cols">
      <div className="escola-wide">
        {students === null ? (
          <ErrorCard title="Os alunos da turma não carregaram agora." />
        ) : students.length === 0 ? (
          <EmptyCard
            title="Nenhum aluno nesta turma ainda"
            text="A gestão e a coordenação põem os alunos na turma em Alunos e famílias, pela planilha."
          />
        ) : (
          <section className="escola-card" aria-labelledby="p2-alunos">
            <h2 id="p2-alunos">{plural(students.length, 'aluno', 'alunos')}</h2>
            {students.map((student) => (
              <div className="escola-row" key={student.enrollmentId}>
                <div className="escola-grow">
                  <p className="escola-b">{student.name}</p>
                </div>
                {student.status === 'ativa' ? (
                  <Chip tone="ok">Estuda na turma</Chip>
                ) : (
                  <Chip tone="wait">Esperando o acesso</Chip>
                )}
              </div>
            ))}
          </section>
        )}
      </div>
      <div className="escola-narrow">
        <section className="escola-card" aria-labelledby="p2-alunos-dica">
          <h3 id="p2-alunos-dica">Quem cuida do cadastro</h3>
          <p className="escola-sm escola-sub">
            O nome vem do cadastro da escola. Os bilhetes, os crachás e a mudança de turma ficam com
            a gestão e a coordenação, em Alunos e famílias.
          </p>
        </section>
      </div>
    </div>
  )
}
