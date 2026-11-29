import {
  AREA_TEXTS,
  areaKindNoun,
  assignmentProgressSentence,
  assignmentWeekStart,
  attendedPlanLine,
  childRowLabel,
  type InstitutionAttendedChildView,
  type InstitutionChildFileView,
  institutionPhrase,
  planFocusSkills,
  planWeekFacts,
} from '@sistemazero/core/institutions'
import { CREATOR_POST_LABELS } from '@sistemazero/member-shell/lib/creator-journey-presentation'
import { Download, EyeOff } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { areaHref } from '@/lib/institution-area'
import { dayText, firstName, rhythmLabel, shortName } from './area-format'
import { AreaNotice, AreaSection } from './area-ui'

/** O cartão de uma criança na lista da E4: o nome curto e a idade, e as duas linhas do plano. */
function AttendedCard({
  institutionId,
  child,
  selected,
  now,
}: {
  institutionId: string
  child: InstitutionAttendedChildView
  selected: boolean
  now: Date
}) {
  const line = attendedPlanLine(child, now)
  return (
    <Link
      href={areaHref(institutionId, `/criancas/${child.profileId}`)}
      prefetch={false}
      aria-current={selected ? 'page' : undefined}
      className={cn(
        'sz-card-sm flex flex-col gap-1 p-4 no-underline',
        selected && 'shadow-[inset_4px_0_0_var(--cta)]',
      )}
    >
      <span className="sz-h4">{childRowLabel(child)}</span>
      <span>{line.title}</span>
      {line.detail ? <span className="text-muted-foreground">{line.detail}</span> : null}
    </Link>
  )
}

/**
 * Crianças que você atende (E4; lote 19, seção 3.5.2): a lista do profissional, o quadro "O que você
 * não vê" e, ao lado, a ficha da criança escolhida (ou a frase da leitura que falhou).
 */
export function AttendedChildren({
  institutionId,
  attended,
  selectedId,
  file,
  notice,
  now,
}: {
  institutionId: string
  attended: readonly InstitutionAttendedChildView[]
  selectedId: string | null
  /** A ficha, ou o recado de quando ela não veio. */
  file: ReactNode
  notice?: string | null
  now: Date
}) {
  return (
    <div className="flex flex-col gap-6">
      {notice ? <AreaNotice>{notice}</AreaNotice> : null}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          {attended.length === 0 ? (
            <p className="m-0">{AREA_TEXTS.attendedEmpty}</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {attended.map((child) => (
                <li key={child.profileId}>
                  <AttendedCard
                    institutionId={institutionId}
                    child={child}
                    selected={child.profileId === selectedId}
                    now={now}
                  />
                </li>
              ))}
            </ul>
          )}
          <aside
            aria-labelledby="nao-ve"
            className="sz-palco flex flex-col gap-2 rounded-[1.2rem] p-5"
          >
            <h2 id="nao-ve" className="sz-h4 inline-flex items-center gap-2">
              <EyeOff className="size-5" aria-hidden />
              {AREA_TEXTS.notSeenTitle}
            </h2>
            <p className="m-0 text-(--texto-claro-2)">{AREA_TEXTS.notSeenText}</p>
          </aside>
        </div>
        <div className="min-w-0">{file}</div>
      </div>
    </div>
  )
}

/**
 * A ficha da criança (lote 19, seção 3.5.2): o cabeçalho (idade, posto, autorização), o plano
 * combinado e, só com o plano em andamento, os fatos da semana, as habilidades do mês e o resumo
 * para exportar. Nada aqui grava anotação.
 */
export function ChildFile({ view, now }: { view: InstitutionChildFileView; now: Date }) {
  const { child, institution, plan } = view
  const short = shortName(child.name)
  const first = firstName(child.name)
  const planHref = areaHref(institution.id, `/criancas/${child.profileId}/plano`)
  const level = child.level === null ? null : (CREATOR_POST_LABELS[child.level] ?? null)
  const authorized = dayText(child.authorizedAt)
  const authorizedText = `A família autorizou o acompanhamento${authorized ? ` em ${authorized}` : ''}, pelo código ${institutionPhrase(institution.name, 'de')}.`
  const active = plan !== null && plan.assignment.status === 'ativa' ? plan : null

  return (
    <article aria-labelledby="ficha-titulo" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h2 id="ficha-titulo" className="sz-h2">
          {childRowLabel(child)}
        </h2>
        <p className="m-0">{level ? `Posto ${level}. ${authorizedText}` : authorizedText}</p>
      </header>

      <AreaSection
        title={AREA_TEXTS.planTitle}
        id="plano"
        action={
          plan === null ? (
            <Link href={planHref} prefetch={false} className="sz-btn sz-btn-sm">
              {AREA_TEXTS.combinePlan}
            </Link>
          ) : plan.assignment.status === 'rascunho' ? (
            <Link href={planHref} prefetch={false} className="sz-btn sz-btn-sm">
              {AREA_TEXTS.continuePlan}
            </Link>
          ) : (
            <Link href={planHref} prefetch={false} className="sz-btn-outline sz-btn-sm">
              {AREA_TEXTS.reviewPlan}
            </Link>
          )
        }
      >
        {plan === null ? (
          <p className="m-0">{`${short} ainda não tem plano combinado.`}</p>
        ) : plan.assignment.status === 'rascunho' ? (
          <p className="m-0">
            {`Plano em rascunho, salvo em ${dayText(plan.assignment.createdAt)}.`}
          </p>
        ) : (
          <dl className="m-0 grid gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
            <dt className="font-bold">{AREA_TEXTS.labelObjective}</dt>
            <dd className="m-0">{plan.assignment.objective ?? ''}</dd>
            <dt className="font-bold">{AREA_TEXTS.labelRhythm}</dt>
            <dd className="m-0">{rhythmLabel(plan.assignment.weeklyLessons)}</dd>
            <dt className="font-bold">{AREA_TEXTS.labelLessons}</dt>
            <dd className="m-0">{plan.assignment.lessonSet.title}</dd>
            {plan.assignment.reviewOn ? (
              <>
                <dt className="font-bold">{AREA_TEXTS.labelReviewOn}</dt>
                <dd className="m-0">{dayText(plan.assignment.reviewOn)}</dd>
              </>
            ) : null}
            <dt className="sr-only">Andamento</dt>
            <dd className="m-0 font-bold sm:col-span-2">
              {plan.facts === null
                ? AREA_TEXTS.progressUnavailable
                : assignmentProgressSentence(plan.facts, {
                    kind: 'plano',
                    weeklyLessons: plan.assignment.weeklyLessons,
                  })}
            </dd>
          </dl>
        )}
      </AreaSection>

      {active ? (
        <>
          <WeekFacts view={view} active={active} first={first} now={now} />
          {view.skills !== null ? (
            <AreaSection title={AREA_TEXTS.skillsTitle} id="habilidades">
              <p className="m-0 text-muted-foreground">
                {`Vezes em que ${first} concluiu uma parte de aula ou cumpriu um objetivo ligado a cada habilidade, nas aulas do plano.`}
              </p>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {planFocusSkills(active.assignment.focusSkills, view.skills.counts).map((skill) => (
                  <li key={skill.skill}>
                    <strong>{skill.label}</strong>: {skill.text}
                  </li>
                ))}
              </ul>
            </AreaSection>
          ) : null}
          <AreaSection title={AREA_TEXTS.summaryTitle} id="resumo">
            <p className="m-0">
              {`Baixe os fatos da semana para levar ao atendimento ou guardar no prontuário ${areaKindNoun(institution.kind, 'da')}.`}
            </p>
            {/* Download do BFF: a mesma autorização da tela, montado na hora, nada gravado. */}
            <a
              href={`/api/instituicao/${encodeURIComponent(institution.id)}/criancas/${encodeURIComponent(child.profileId)}/resumo`}
              download
              className="sz-btn self-start"
            >
              <Download aria-hidden />
              {AREA_TEXTS.summaryExport}
            </a>
            <p className="m-0 text-muted-foreground">
              {`As suas anotações ficam no prontuário ${areaKindNoun(institution.kind, 'da')}. A plataforma não guarda anotação clínica.`}
            </p>
          </AreaSection>
        </>
      ) : null}
    </article>
  )
}

function WeekFacts({
  view,
  active,
  first,
  now,
}: {
  view: InstitutionChildFileView
  active: NonNullable<InstitutionChildFileView['plan']>
  first: string
  now: Date
}) {
  if (view.week === null)
    return (
      <AreaSection title={AREA_TEXTS.weekFactsTitle} id="fatos">
        <p className="m-0">{AREA_TEXTS.weekFactsUnavailable}</p>
      </AreaSection>
    )
  const weekStart = assignmentWeekStart(now).getTime()
  const completedBefore = new Set<string>()
  for (const lesson of active.lessons) {
    const at = lesson.completedAt === null ? Number.NaN : Date.parse(lesson.completedAt)
    if (Number.isFinite(at) && at < weekStart) completedBefore.add(lesson.lesson.id)
  }
  const facts = planWeekFacts({
    events: view.week.events,
    lessons: active.assignment.lessons,
    completedBefore,
    now,
  })
  return (
    <AreaSection title={AREA_TEXTS.weekFactsTitle} id="fatos">
      {facts.length === 0 ? (
        <p className="m-0">{AREA_TEXTS.weekFactsEmpty}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {facts.map((fact) => (
            <li key={`${fact.dayLabel}:${fact.text}`}>
              <strong>{fact.dayLabel}</strong>: {fact.text}
            </li>
          ))}
        </ul>
      )}
      {view.week.truncated ? (
        <p className="m-0 text-muted-foreground">{AREA_TEXTS.weekFactsTruncated}</p>
      ) : null}
      <p className="m-0 text-muted-foreground">
        {`São registros do que ${first} fez na plataforma. A leitura é sua.`}
      </p>
    </AreaSection>
  )
}
