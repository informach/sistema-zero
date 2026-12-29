import type {
  SchoolActivityView,
  SchoolClassView,
  SchoolLibraryView,
} from '@sistemazero/core/institutions'
import { joinNames } from '@/lib/escola-format'
import {
  coveredClasses,
  LIBRARY_TIME_FILTERS,
  libraryByTime,
  libraryMeta,
  libraryUse,
} from '@/lib/teaching'
import { Chip, EmptyCard, ErrorCard, PageHead, Tip } from '../escola-ui'

/**
 * P3 Atividades: o catálogo da Biblioteca Escolar com o guia de cada atividade, só quando a escola
 * contratou a biblioteca para as turmas de quem lê (a turma sem biblioteca atribui só as aulas da
 * Trilhas). O serviço das escolas confere de novo a turma coberta ao atribuir.
 */
export interface AtividadesData {
  /** `null` quando a biblioteca não carregou. */
  library: SchoolLibraryView | null
  /** As turmas de quem lê; `null` quando não carregaram. */
  classes: SchoolClassView[] | null
  /** As atividades da escola nas turmas de quem lê (os selos "Atribuída" e "Feita"). */
  activities: SchoolActivityView[]
  selectedId: string | null
  time: string | null
  /** A turma que pediu a atividade (vem de "Escolher na biblioteca", P2). */
  classId: string | null
}

const SUBTITLE =
  'As bibliotecas que a escola contratou, com o guia de cada atividade. O aluno monta o jogo e depois joga.'

export function AtividadesView({ data }: { data: AtividadesData }) {
  if (data.classes === null)
    return (
      <>
        <PageHead title="Atividades" subtitle={SUBTITLE} />
        <ErrorCard title="As suas turmas não carregaram agora." />
      </>
    )
  const covered = coveredClasses(data.classes)
  if (covered.length === 0)
    return (
      <>
        <PageHead title="Atividades" subtitle={SUBTITLE} />
        <div className="escola-pills">
          <span className="escola-pill" aria-current="true">
            Biblioteca Escolar · não contratada
          </span>
        </div>
        <EmptyCard
          title="A Biblioteca Escolar não foi contratada para as suas turmas"
          text="Turma sem biblioteca atribui só as aulas dos cursos das Trilhas. Para contratar, a gestão fala com a equipe do Sistema Zero."
          action={
            <a className="escola-btn" href="/trilhas">
              Ir para as Trilhas
            </a>
          }
        />
      </>
    )
  const query = (extra: Record<string, string | null>) => {
    const params = new URLSearchParams()
    const values = { tempo: data.time, turma: data.classId, ...extra }
    for (const [key, value] of Object.entries(values)) if (value) params.set(key, value)
    const text = params.toString()
    return text ? `/atividades?${text}` : '/atividades'
  }
  if (data.library === null)
    return (
      <>
        <PageHead title="Atividades" subtitle={SUBTITLE} />
        <ErrorCard title="A Biblioteca Escolar não carregou agora." />
      </>
    )
  const list = libraryByTime(data.library.activities, data.time)
  const selected =
    list.find((activity) => activity.activityId === data.selectedId) ?? list[0] ?? null
  return (
    <>
      <PageHead title="Atividades" subtitle={SUBTITLE} />
      <div className="escola-pills">
        <span className="escola-pill" aria-current="true">
          {`Biblioteca Escolar · ${joinNames(covered)}`}
        </span>
      </div>
      <nav className="escola-pills" aria-label="Tempo da atividade">
        {LIBRARY_TIME_FILTERS.map((filter) => (
          <a
            key={filter.value || 'todos'}
            className="escola-pill"
            href={query({ tempo: filter.value || null, atividade: null })}
            aria-current={(data.time ?? '') === filter.value ? 'true' : undefined}
          >
            {filter.label}
          </a>
        ))}
      </nav>
      {!data.library.library || data.library.activities.length === 0 ? (
        <EmptyCard
          title="A Biblioteca Escolar ainda não tem atividades publicadas"
          text="As atividades aparecem aqui assim que a equipe do Sistema Zero publicar. Enquanto isso, atribua as aulas dos cursos das Trilhas."
          action={
            <a className="escola-btn" href="/trilhas">
              Ir para as Trilhas
            </a>
          }
        />
      ) : (
        <div className="escola-cols">
          <div className="escola-wide">
            {list.length === 0 ? (
              <EmptyCard
                title="Nenhuma atividade com esse tempo"
                text="Troque o filtro do tempo para ver as outras atividades."
              />
            ) : (
              <div className="escola-g2">
                {list.map((activity) => {
                  const use = libraryUse(activity.activityId, data.activities)
                  return (
                    <a
                      key={activity.activityId}
                      className="escola-act"
                      href={query({ atividade: activity.activityId })}
                      aria-current={
                        selected?.activityId === activity.activityId ? 'true' : undefined
                      }
                    >
                      <span className="escola-thumb">{activity.title}</span>
                      <span className="escola-act-in">
                        <span className="escola-sm escola-sub">{libraryMeta(activity)}</span>
                        <span className="escola-sm">{activity.description}</span>
                        {use ? (
                          <span style={{ alignSelf: 'flex-start' }}>
                            <Chip tone={use.tone}>{use.text}</Chip>
                          </span>
                        ) : null}
                      </span>
                    </a>
                  )
                })}
              </div>
            )}
          </div>
          <div className="escola-narrow">
            {selected ? (
              <section className="escola-card" aria-labelledby="p3-guia">
                <p className="escola-cap" style={{ color: 'var(--sz-escola-action)' }}>
                  Guia do professor
                </p>
                <h2 id="p3-guia">{selected.title}</h2>
                <div className="escola-soft">
                  <p className="escola-b escola-sm">O aluno faz</p>
                  <p className="escola-sm">{selected.startingInstructions}</p>
                </div>
                <div className="escola-soft">
                  <p className="escola-b escola-sm">Como saber se praticou</p>
                  <p className="escola-sm">{selected.playtest.join(' ')}</p>
                </div>
                <div className="escola-soft">
                  <p className="escola-b escola-sm">Apoios</p>
                  <p className="escola-sm">
                    {selected.supports.length
                      ? selected.supports.join(' ')
                      : 'Esta atividade não tem apoio extra.'}
                  </p>
                </div>
                {selected.curricularCodes.length ? (
                  <p className="escola-xs escola-sub">
                    {`BNCC: ${selected.curricularCodes.join(', ')}`}
                  </p>
                ) : null}
                <div className="escola-wrap">
                  <a
                    className="escola-btn"
                    data-size="sm"
                    href={`/atividades/atribuir?atividade=${selected.activityId}${data.classId ? `&turma=${data.classId}` : ''}`}
                  >
                    Atribuir
                  </a>
                </div>
              </section>
            ) : null}
            <Tip>
              {`A escola contratou a Biblioteca Escolar para ${joinNames(covered.map((name) => `o ${name}`))}. Turma sem biblioteca atribui só as aulas dos cursos das Trilhas.`}
            </Tip>
          </div>
        </div>
      )}
    </>
  )
}
