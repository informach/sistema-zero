import { type AgeBandsCatalog, bandNamesFrom } from '@sistemazero/core/band-authoring'
import type {
  SchoolActivityView,
  SchoolBandTrackItemView,
  SchoolBandTracksView,
  SchoolClassAgeBand,
} from '@sistemazero/core/institutions'
import { escolaCourseHref, escolaLessonHref } from '@/lib/escola-course'
import { joinNames, plural } from '@/lib/escola-format'
import {
  assignHref,
  bandName,
  bnccGroups,
  itemLine,
  itemTime,
  itemUse,
  otherBands,
  socioLabels,
  suggestedItem,
  trilhasHref,
} from '@/lib/school-band-tracks'
import { EmptyCard, ErrorCard, Line, PageHead } from '../escola-ui'

/**
 * Trilhas por faixa (U3, prancha Esc-Trilhas): as Trilhas do professor, no lugar da Jornada. A faixa
 * das turmas de quem lê (as outras faixas também abrem), as áreas, a trilha da área com cada item
 * (o que a conta já fez, o que as turmas fazem, "Fazer" com a própria conta e "Atribuir"), os
 * desafios desta faixa e, ao lado, o item aberto (o tempo, a BNCC, as competências e as aulas, cada
 * uma atribuída pelo P5) e o guia da faixa.
 */
export interface TrilhasData {
  band: SchoolClassAgeBand
  /** As faixas das turmas de quem lê, com as turmas de cada uma; `null` quando não carregou. */
  classBands: { band: SchoolClassAgeBand; classNames: string[] }[] | null
  /** `null` quando as trilhas não carregaram. */
  tracks: SchoolBandTracksView | null
  /** A área escolhida (`?area=`) e o item aberto ao lado (`?item=`). */
  area: string | null
  item: string | null
  /** Vindo de uma turma (`?turma=`): a turma segue até o P5. */
  classId: string | null
  /** Todos os itens da trilha (`?todos=1`), não só os primeiros. */
  all: boolean
  /** As atividades abertas e encerradas das turmas (o que as turmas fazem com cada item). */
  activities: SchoolActivityView[]
  /** As faixas como a autoria editou (`null`: os padrões do core). */
  bandCatalog?: AgeBandsCatalog | null
}

const SUBTITLE =
  'As trilhas da faixa das suas turmas. Faça cada item com a sua conta e atribua às turmas.'
/** A aba das trilhas sem área visível (sem área ou com a área arquivada). */
const OTHER_AREA = 'outras'
/** Quantos itens a trilha mostra antes do "E mais" (a prancha mostra cinco). */
const SHOWN = 5

function Pills({ data }: { data: TrilhasData }) {
  const mine = (data.classBands ?? []).map((entry) => entry.band)
  const others = otherBands(mine)
  const inOthers = others.includes(data.band)
  return (
    <nav aria-label="Faixas" className="escola-pills">
      {(data.classBands ?? []).map(({ band, classNames }) => (
        <a
          key={band}
          className="escola-pill"
          href={trilhasHref({ faixa: band, turma: data.classId })}
          aria-current={band === data.band ? 'page' : undefined}
        >
          {`${bandName(band, bandNamesFrom(data.bandCatalog))} · ${joinNames(classNames)}`}
        </a>
      ))}
      <details className="escola-pill-more" open={inOthers}>
        <summary className="escola-pill">
          {inOthers
            ? `Outras faixas · ${bandName(data.band, bandNamesFrom(data.bandCatalog))}`
            : 'Outras faixas'}
        </summary>
        <div className="escola-pills">
          {others.map((band) => (
            <a
              key={band}
              className="escola-pill"
              href={trilhasHref({ faixa: band, turma: data.classId })}
              aria-current={band === data.band ? 'page' : undefined}
            >
              {bandName(band, bandNamesFrom(data.bandCatalog))}
            </a>
          ))}
        </div>
      </details>
    </nav>
  )
}

function ItemActions({
  data,
  item,
  label,
  someStudents = false,
}: {
  data: TrilhasData
  item: SchoolBandTrackItemView
  label: string
  /** O desafio: o P5 abre em "alguns alunos". */
  someStudents?: boolean
}) {
  const open = trilhasHref({
    faixa: data.band,
    area: data.area,
    item: item.id,
    turma: data.classId,
  })
  return (
    <div className="escola-row" style={{ flexShrink: 0 }}>
      {item.kind === 'course' && item.slug && !item.done ? (
        <a
          className="escola-btn2"
          data-size="sm"
          href={escolaCourseHref('trilhas', item.slug)}
          aria-label={`Fazer: ${item.title}`}
        >
          Fazer
        </a>
      ) : null}
      {item.kind === 'course' ? (
        // O curso se atribui aula por aula: o cartão ao lado abre com as aulas.
        <a className="escola-btn" data-size="sm" href={open} aria-label={`${label}: ${item.title}`}>
          {label}
        </a>
      ) : item.schoolLibrary ? (
        <a
          className="escola-btn"
          data-size="sm"
          href={assignHref({ activityId: item.id }, data.classId, { someStudents })}
          aria-label={`${label}: ${item.title}`}
        >
          {label}
        </a>
      ) : null}
    </div>
  )
}

function ItemCard({
  data,
  item,
  challenge,
}: {
  data: TrilhasData
  item: SchoolBandTrackItemView
  /** O item aberto é um desafio da faixa: atribuir abre em "alguns alunos". */
  challenge: boolean
}) {
  const time = itemTime(item)
  const groups = bnccGroups(item.bnccCodes)
  const socio = socioLabels(item)
  return (
    <section className="escola-card" aria-labelledby="trilhas-item">
      <h2 id="trilhas-item">{item.title}</h2>
      {time ? <Line label="Tempo">{time}</Line> : null}
      {groups.map((group) => (
        <Line key={group.label} label={group.label}>
          {group.codes.join(' · ')}
        </Line>
      ))}
      {socio.length ? <Line label="Socioemocional">{socio.join(' · ')}</Line> : null}
      {item.description ? <p className="escola-sm escola-sub">{item.description}</p> : null}
      {item.kind === 'activity' && item.schoolLibrary ? (
        <>
          <p className="escola-sm escola-sub">
            Atividade da Biblioteca Escolar. A escola atribui às turmas que o contrato cobre.
          </p>
          <a
            className="escola-btn"
            data-size="sm"
            href={assignHref({ activityId: item.id }, data.classId, { someStudents: challenge })}
          >
            Atribuir
          </a>
        </>
      ) : null}
      {item.kind === 'activity' && !item.schoolLibrary ? (
        <p className="escola-sm escola-sub">
          Esta atividade é das bibliotecas da família: os alunos fazem em casa. A escola atribui as
          atividades da Biblioteca Escolar.
        </p>
      ) : null}
      {item.lessons?.length ? (
        <ol className="escola-list escola-sm" aria-label={`Aulas de ${item.title}`}>
          {item.lessons.map((lesson) => (
            <li key={lesson.lessonId} className="escola-spread" style={{ flexWrap: 'nowrap' }}>
              <span style={{ minWidth: 0 }}>
                <b>{`${lesson.number}. ${lesson.title}`}</b>
                <span className="escola-sub">
                  {lesson.completedAt ? ' · você fez' : ''}
                  {lesson.minutes ? ` · ${lesson.minutes} min` : ''}
                </span>
              </span>
              <span className="escola-row" style={{ flexShrink: 0 }}>
                {item.slug ? (
                  <a
                    className="escola-link"
                    href={escolaLessonHref('trilhas', item.slug, lesson.lessonId)}
                    aria-label={`Fazer a aula ${lesson.number}: ${lesson.title}`}
                  >
                    Fazer
                  </a>
                ) : null}
                <a
                  className="escola-btn"
                  data-size="sm"
                  href={assignHref({ lessonId: lesson.lessonId }, data.classId, {
                    someStudents: challenge,
                  })}
                  aria-label={`Atribuir a aula ${lesson.number}: ${lesson.title}`}
                >
                  Atribuir
                </a>
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  )
}

export function TrilhasView({ data }: { data: TrilhasData }) {
  const view = data.tracks
  const head = <PageHead title="Trilhas" subtitle={SUBTITLE} />
  if (!view)
    return (
      <>
        {head}
        <Pills data={data} />
        <ErrorCard title="As trilhas não carregaram agora." />
      </>
    )
  // A trilha sem área (ou com a área arquivada) fica na aba "Outras", nunca fora de alcance.
  const known = new Set(view.areas.map((a) => a.slug))
  const orphan = view.tracks.some((track) => !track.areaSlug || !known.has(track.areaSlug))
  const tabs = orphan ? [...view.areas, { slug: OTHER_AREA, name: 'Outras' }] : view.areas
  const area = tabs.find((a) => a.slug === data.area)?.slug ?? tabs[0]?.slug ?? null
  const tracks = view.tracks.filter((track) =>
    area === OTHER_AREA
      ? !track.areaSlug || !known.has(track.areaSlug)
      : track.areaSlug === area || area === null,
  )
  const ownItems = view.tracks.flatMap((t) => t.items)
  const opened =
    ownItems.find((item) => item.id === data.item) ??
    view.challenges?.items.find((item) => item.id === data.item) ??
    suggestedItem(tracks.flatMap((track) => track.items))
  const openedIsChallenge =
    opened !== null &&
    !ownItems.some((item) => item.id === opened.id) &&
    Boolean(view.challenges?.items.some((item) => item.id === opened.id))
  return (
    <>
      {head}
      <Pills data={data} />
      {tabs.length > 1 ? (
        <nav className="escola-tabs" aria-label="Áreas">
          {tabs.map((item) => (
            <a
              key={item.slug}
              className="escola-tab"
              href={trilhasHref({ faixa: data.band, area: item.slug, turma: data.classId })}
              aria-current={item.slug === area ? 'page' : undefined}
            >
              {item.name}
            </a>
          ))}
        </nav>
      ) : null}
      {view.tracks.length === 0 ? (
        <EmptyCard
          title={`A faixa ${bandName(data.band, bandNamesFrom(data.bandCatalog))} ainda não tem trilha publicada`}
          text="As trilhas aparecem aqui assim que a equipe do Sistema Zero publicar. Enquanto isso, a Biblioteca Escolar tem atividades para atribuir."
          action={
            <a className="escola-btn2" href="/atividades">
              Ver as atividades
            </a>
          }
        />
      ) : (
        <div className="escola-cols">
          <div className="escola-wide">
            {tracks.map((track) => {
              const done = track.items.filter((item) => item.done).length
              // A atividade não tem conclusão da conta: a contagem do feito é dos cursos.
              const courses = track.items.filter((item) => item.kind === 'course').length
              const doneLabel =
                courses === track.items.length
                  ? `você fez ${done}`
                  : `você fez ${done} de ${plural(courses, 'curso', 'cursos')}`
              const current = track.items.findIndex((item) => !item.done)
              const shown = data.all
                ? track.items
                : track.items.slice(0, Math.max(SHOWN, current + 1))
              const rest = track.items.slice(shown.length)
              return (
                <section
                  key={track.id}
                  className="escola-card"
                  aria-labelledby={`trilha-${track.id}`}
                >
                  <div className="escola-spread">
                    <h2 id={`trilha-${track.id}`}>{track.name}</h2>
                    <span className="escola-chip">
                      {`${plural(track.items.length, 'item', 'itens')} · ${doneLabel}`}
                    </span>
                  </div>
                  <ol className="escola-track">
                    {shown.map((item, index) => (
                      <li key={`${item.kind}:${item.id}`}>
                        <span
                          className="escola-track-step"
                          data-state={item.done ? 'done' : index === current ? 'current' : 'next'}
                          aria-hidden="true"
                        >
                          {index + 1}
                        </span>
                        <span className="escola-grow">
                          <b>{item.title}</b>
                          <span className="escola-sm escola-sub">
                            {item.done ? (
                              <span className="sr-only">Feito. </span>
                            ) : index === current ? (
                              <span className="sr-only">Próximo. </span>
                            ) : null}
                            {itemLine(item, itemUse(item, data.activities))}
                          </span>
                        </span>
                        <ItemActions data={data} item={item} label="Atribuir" />
                      </li>
                    ))}
                  </ol>
                  {rest.length ? (
                    <p className="escola-sm escola-sub">
                      {`E mais ${plural(rest.length, 'item', 'itens')}, até ${rest.at(-1)?.title}. `}
                      <a
                        className="escola-link"
                        href={trilhasHref({
                          faixa: data.band,
                          area,
                          item: data.item,
                          turma: data.classId,
                          todos: true,
                        })}
                      >
                        Ver todos
                      </a>
                    </p>
                  ) : null}
                </section>
              )
            })}
            {view.challenges ? (
              <section className="escola-card escola-challenge" aria-labelledby="trilhas-desafios">
                <div className="escola-spread">
                  <h2 id="trilhas-desafios">Desafios desta faixa</h2>
                  <span className="escola-chip" data-tone="wait">
                    {`Da trilha ${bandName(view.challenges.band, bandNamesFrom(data.bandCatalog))}`}
                  </span>
                </div>
                <p className="escola-sm escola-sub">
                  Seus alunos veem estes itens como desafio opcional. Você também pode atribuir a
                  quem quiser ir além.
                </p>
                <ul className="escola-track">
                  {view.challenges.items.map((item) => (
                    <li key={`${item.trackId}:${item.id}`}>
                      <span className="escola-grow">
                        <b>{item.title}</b>
                        <span className="escola-sm escola-sub">
                          {itemLine(item, itemUse(item, data.activities))}
                        </span>
                      </span>
                      <ItemActions
                        data={data}
                        item={item}
                        label="Atribuir a alguns alunos"
                        someStudents
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
          <aside className="escola-narrow" aria-label="O item aberto e o guia da faixa">
            {opened ? <ItemCard data={data} item={opened} challenge={openedIsChallenge} /> : null}
            <section className="escola-card" aria-labelledby="trilhas-guia">
              <h2 id="trilhas-guia">{`Guia da faixa ${bandName(data.band, bandNamesFrom(data.bandCatalog))}`}</h2>
              <p className="escola-sm escola-sub">
                O que observar na chegada, o que não exigir e como apoiar, para planejar com a
                turma.
              </p>
              {view.guide ? (
                <a className="escola-link" href={escolaCourseHref('trilhas', view.guide.slug)}>
                  Abrir o guia
                </a>
              ) : (
                <p className="escola-sm escola-sub">O guia desta faixa ainda vai ser publicado.</p>
              )}
            </section>
          </aside>
        </div>
      )}
    </>
  )
}
