'use client'

import {
  AREA_TEXTS,
  ASSIGNMENT_FOCUS_SKILLS_MAX,
  ASSIGNMENT_OBJECTIVE_MAX,
  ASSIGNMENT_WEEKLY_LESSONS_MAX,
  type AssignmentView,
  childAgeText,
  type InstitutionAreaKind,
  type InstitutionChildFileView,
  institutionPhrase,
  relativeDayText,
} from '@sistemazero/core/institutions'
import { type LessonSetOption, lessonSetSummary } from '@sistemazero/core/lesson-sets'
import { SKILL_IDS, SKILLS, type SkillId } from '@sistemazero/core/skills'
import { ConfirmDialog } from '@sistemazero/ui/confirm-dialog'
import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { areaHref } from '@/lib/institution-area'
import { areaAction, areaApi } from './area-actions'
import { firstName, type PlanNoticeCode, rhythmLabel, shortName } from './area-format'
import { AreaNotice } from './area-ui'

/** O rótulo do posto, vindo da página (a lista dos postos mora no servidor). */
export type PlanEditorChild = InstitutionChildFileView['child'] & { levelLabel: string | null }

type Mode = 'combinar' | 'rascunho' | 'rever'

/**
 * Combinar e rever o plano (E3; lote 19, seção 3.5.3), sobre o motor do lote 18. Sem plano aberto:
 * "Combinar o plano" (passa na hora) e "Salvar para depois" (rascunho), com o `requestId` gerado na
 * abertura da página (o duplo clique devolve o mesmo plano). No rascunho: os campos do plano,
 * "Combinar o plano" (`PATCH` e depois `pass`), "Salvar para depois" e "Descartar o rascunho".
 * Ao rever o plano em andamento: objetivo, ritmo, "rever em" e habilidades; o conjunto fica fixo, e
 * "Encerrar o plano". Os erros do serviço passam com a frase dele. Depois, volta à ficha com o
 * recado (12.2).
 */
export function PlanEditor({
  institution,
  child,
  assignment,
  lessonSets,
  requestId,
  nowIso,
}: {
  institution: { id: string; name: string; kind: InstitutionAreaKind }
  child: PlanEditorChild
  /** O plano aberto (rascunho ou em andamento); `null` sem plano. */
  assignment: AssignmentView | null
  lessonSets: readonly LessonSetOption[]
  requestId: string
  nowIso: string
}) {
  const router = useRouter()
  const ids = { objective: useId(), weekly: useId(), review: useId(), focus: useId() }
  const mode: Mode =
    assignment === null ? 'combinar' : assignment.status === 'rascunho' ? 'rascunho' : 'rever'
  const short = shortName(child.name)
  const first = firstName(child.name)
  const fileHref = areaHref(institution.id, `/criancas/${child.profileId}`)

  const [objective, setObjective] = useState(assignment?.objective ?? '')
  const [lessonSetId, setLessonSetId] = useState(assignment?.lessonSet.id ?? '')
  const [weekly, setWeekly] = useState(assignment ? (assignment.weeklyLessons ?? 0) : 2)
  const [reviewOn, setReviewOn] = useState(assignment?.reviewOn ?? '')
  const [focus, setFocus] = useState<SkillId[]>(assignment?.focusSkills ?? [])
  const [focusWarning, setFocusWarning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<'encerrar' | 'descartar' | null>(null)

  const chosenSet =
    lessonSets.find((set) => set.id === lessonSetId) ??
    (assignment && assignment.lessonSet.id === lessonSetId ? assignment.lessonSet : null)
  const fields = {
    objective: objective.trim() === '' ? null : objective.trim(),
    weeklyLessons: weekly > 0 ? weekly : null,
    reviewOn: reviewOn === '' ? null : reviewOn,
    focusSkills: focus,
  }

  function done(code: PlanNoticeCode) {
    router.push(`${fileHref}?recado=${code}`)
    router.refresh()
  }

  async function run(steps: () => Promise<PlanNoticeCode | string>) {
    setBusy(true)
    setError(null)
    const outcome = await steps()
    setBusy(false)
    if (
      outcome === 'combinado' ||
      outcome === 'rascunho' ||
      outcome === 'mudancas' ||
      outcome === 'encerrado' ||
      outcome === 'descartado'
    )
      done(outcome)
    else setError(outcome)
  }

  const plans = areaApi(institution.id, 'planos')
  const planPath = (...parts: string[]) =>
    assignment ? areaApi(institution.id, 'planos', assignment.id, ...parts) : plans

  function create(pass: boolean) {
    return run(async () => {
      const result = await areaAction(plans, 'POST', {
        requestId,
        pass,
        lessonSetId,
        profileIds: [child.profileId],
        ...fields,
      })
      return result.ok ? (pass ? 'combinado' : 'rascunho') : result.message
    })
  }

  function saveDraft(pass: boolean) {
    return run(async () => {
      const patched = await areaAction(planPath(), 'PATCH', { lessonSetId, ...fields })
      if (!patched.ok) return patched.message
      if (!pass) return 'rascunho'
      const passed = await areaAction(planPath('combinar'), 'POST')
      return passed.ok ? 'combinado' : passed.message
    })
  }

  function saveChanges() {
    return run(async () => {
      const result = await areaAction(planPath(), 'PATCH', fields)
      return result.ok ? 'mudancas' : result.message
    })
  }

  function end(kind: 'encerrar' | 'descartar') {
    return run(async () => {
      const result = await areaAction(planPath('encerrar'), 'POST')
      setConfirm(null)
      return result.ok ? (kind === 'encerrar' ? 'encerrado' : 'descartado') : result.message
    })
  }

  function toggleSkill(skill: SkillId) {
    if (focus.includes(skill)) {
      setFocus(focus.filter((s) => s !== skill))
      setFocusWarning(false)
      return
    }
    if (focus.length >= ASSIGNMENT_FOCUS_SKILLS_MAX) {
      setFocusWarning(true)
      return
    }
    setFocus([...focus, skill])
  }

  const age = childAgeText(child.age)
  const entered = relativeDayText(child.confirmedAt, new Date(nowIso))
  const line = `${[
    age,
    child.levelLabel ? `posto ${child.levelLabel}` : null,
    `entrou ${entered}, pelo código ${institutionPhrase(institution.name, 'de')}`,
  ]
    .filter(Boolean)
    .join(' · ')}. A família autorizou o acompanhamento no cadastro.`

  return (
    <div className="flex flex-col gap-6">
      <section className="sz-band">
        <div className="sz-page flex flex-col gap-3 pt-8 pb-8">
          <nav aria-label="Trilha" className="flex items-center gap-2 font-bold text-[0.95rem]">
            <Link href={areaHref(institution.id, '/criancas')} prefetch={false} className="sz-link">
              {AREA_TEXTS.trail}
            </Link>
            <ChevronRight className="size-4" aria-hidden />
            <Link href={fileHref} prefetch={false} className="sz-link">
              {short}
            </Link>
          </nav>
          <h1 className="sz-h1-sm">
            {mode === 'rever' ? `Rever o plano de ${short}` : `Combinar o plano de ${short}`}
          </h1>
          <p className="sz-lead">{line}</p>
        </div>
      </section>

      <div className="sz-page grid items-start gap-8 pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <form
          onSubmit={(event) => event.preventDefault()}
          className="flex flex-col gap-6"
          aria-label={
            mode === 'rever' ? `Rever o plano de ${short}` : `Combinar o plano de ${short}`
          }
        >
          {error ? <AreaNotice tone="error">{error}</AreaNotice> : null}

          <fieldset className="sz-card flex flex-col gap-3 p-6">
            <legend className="sz-h3 float-left mb-1">{AREA_TEXTS.step1Title}</legend>
            <label htmlFor={ids.objective} className="sz-label clear-left">
              {AREA_TEXTS.objectiveLabel}
            </label>
            <textarea
              id={ids.objective}
              value={objective}
              maxLength={ASSIGNMENT_OBJECTIVE_MAX}
              rows={2}
              onChange={(event) => setObjective(event.target.value)}
              aria-describedby={`${ids.objective}-dica ${ids.objective}-conta`}
              className="rounded-[0.6rem] border-2 border-(--input) bg-card px-3 py-2"
            />
            <p id={`${ids.objective}-dica`} className="m-0 text-muted-foreground">
              {`Escreva como a família fala, em poucas palavras. A família e ${first} leem este texto. Este campo não é para diagnóstico nem para anotação clínica.`}
            </p>
            <p id={`${ids.objective}-conta`} className="m-0 text-muted-foreground text-[0.9rem]">
              {`${objective.length} de ${ASSIGNMENT_OBJECTIVE_MAX}`}
            </p>
          </fieldset>

          <fieldset className="sz-card flex flex-col gap-3 p-6">
            <legend className="sz-h3 float-left mb-1">{`2. O que ${first} vai fazer`}</legend>
            <p className="m-0 clear-left text-muted-foreground">{AREA_TEXTS.step2Text}</p>
            {mode === 'rever' && assignment ? (
              <>
                <p className="m-0 font-bold">{assignment.lessonSet.title}</p>
                <p className="m-0 text-muted-foreground">{AREA_TEXTS.lessonSetFixed}</p>
              </>
            ) : lessonSets.length === 0 ? (
              <p className="m-0">{AREA_TEXTS.lessonSetsEmpty}</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {lessonSets.map((set) => (
                  <li key={set.id}>
                    <label className="flex cursor-pointer items-start gap-3 rounded-[0.8rem] border-2 border-(--border) p-4 has-[:checked]:border-(--cta)">
                      <input
                        type="radio"
                        name="conjunto"
                        value={set.id}
                        checked={lessonSetId === set.id}
                        onChange={() => setLessonSetId(set.id)}
                        className="mt-1 size-5"
                      />
                      <span className="flex flex-col gap-1">
                        <span className="font-bold">{set.title}</span>
                        <span className="text-muted-foreground">
                          {lessonSetSummary(
                            {
                              lessons: set.lessons.length,
                              meetings: set.meetings,
                              skills: set.skills,
                            },
                            'familia',
                          )}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>

          <fieldset className="sz-card flex flex-col gap-3 p-6">
            <legend className="sz-h3 float-left mb-1">{AREA_TEXTS.step3Title}</legend>
            <div className="clear-left grid gap-4 md:grid-cols-2">
              <label htmlFor={ids.weekly} className="flex flex-col gap-1">
                <span className="sz-label">{AREA_TEXTS.rhythmLabel}</span>
                <select
                  id={ids.weekly}
                  value={weekly}
                  onChange={(event) => setWeekly(Number(event.target.value))}
                  className="min-h-[2.8rem] rounded-[0.6rem] border-2 border-(--input) bg-card px-3"
                >
                  {Array.from({ length: ASSIGNMENT_WEEKLY_LESSONS_MAX }, (_, i) => i + 1).map(
                    (n) => (
                      <option key={n} value={n}>
                        {rhythmLabel(n)}
                      </option>
                    ),
                  )}
                  <option value={0}>{AREA_TEXTS.noRhythm}</option>
                </select>
              </label>
              <label htmlFor={ids.review} className="flex flex-col gap-1">
                <span className="sz-label">{AREA_TEXTS.reviewOnLabel}</span>
                <input
                  id={ids.review}
                  type="date"
                  value={reviewOn}
                  onChange={(event) => setReviewOn(event.target.value)}
                  className="min-h-[2.8rem] rounded-[0.6rem] border-2 border-(--input) bg-card px-3"
                />
              </label>
            </div>
            <p className="m-0 text-muted-foreground">{AREA_TEXTS.planNote}</p>
          </fieldset>

          <fieldset
            className="sz-card flex flex-col gap-3 p-6"
            aria-describedby={`${ids.focus}-dica`}
          >
            <legend className="sz-h3 float-left mb-1">{AREA_TEXTS.step4Title}</legend>
            <p id={`${ids.focus}-dica`} className="m-0 clear-left text-muted-foreground">
              {AREA_TEXTS.step4Text}
            </p>
            <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
              {SKILL_IDS.map((skill) => (
                <li key={skill}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-[0.8rem] border-2 border-(--border) p-3 has-[:checked]:border-(--cta)">
                    <input
                      type="checkbox"
                      checked={focus.includes(skill)}
                      onChange={() => toggleSkill(skill)}
                      className="size-5"
                    />
                    {SKILLS[skill].title}
                  </label>
                </li>
              ))}
            </ul>
            {focusWarning ? (
              <p role="alert" className="m-0 font-bold text-(--aviso-texto)">
                {AREA_TEXTS.focusMax}
              </p>
            ) : null}
          </fieldset>

          <div className="flex flex-wrap gap-3">
            {mode === 'combinar' ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void create(true)}
                  className="sz-btn"
                >
                  {AREA_TEXTS.combinePlan}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void create(false)}
                  className="sz-btn-outline"
                >
                  {AREA_TEXTS.saveForLater}
                </button>
              </>
            ) : mode === 'rascunho' ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void saveDraft(true)}
                  className="sz-btn"
                >
                  {AREA_TEXTS.combinePlan}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void saveDraft(false)}
                  className="sz-btn-outline"
                >
                  {AREA_TEXTS.saveForLater}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirm('descartar')}
                  className="sz-btn-quiet"
                >
                  {AREA_TEXTS.discardDraft}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void saveChanges()}
                  className="sz-btn"
                >
                  {AREA_TEXTS.saveChanges}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirm('encerrar')}
                  className="sz-btn-quiet"
                >
                  {AREA_TEXTS.endPlan}
                </button>
              </>
            )}
          </div>
        </form>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
          <section
            aria-labelledby="resumo-plano"
            className="sz-palco flex flex-col gap-3 rounded-[1.2rem] p-5"
          >
            <h2 id="resumo-plano" className="sz-h4">
              {AREA_TEXTS.summaryBox}
            </h2>
            <dl className="m-0 flex flex-col gap-2">
              <dt className="sz-kicker">{AREA_TEXTS.summaryObjective}</dt>
              <dd className="m-0">{fields.objective ?? AREA_TEXTS.notChosen}</dd>
              <dt className="sz-kicker">{AREA_TEXTS.summaryWhat}</dt>
              <dd className="m-0">{chosenSet?.title ?? AREA_TEXTS.notChosen}</dd>
              <dt className="sz-kicker">{AREA_TEXTS.summaryRhythm}</dt>
              <dd className="m-0">{rhythmLabel(fields.weeklyLessons)}</dd>
              <dt className="sz-kicker">{AREA_TEXTS.summaryFocus}</dt>
              <dd className="m-0">
                {focus.length === 0
                  ? AREA_TEXTS.notChosen
                  : focus.map((skill) => SKILLS[skill].title).join(', ')}
              </dd>
            </dl>
          </section>
          <section aria-labelledby="quem-sabe" className="sz-card-sm flex flex-col gap-2 p-5">
            <h2 id="quem-sabe" className="sz-h4">
              {AREA_TEXTS.whoKnowsTitle}
            </h2>
            <p className="m-0">
              {`A família vê o plano na área dos pais. ${first} vê o plano no Início, com o ritmo da semana.`}
            </p>
          </section>
          <section aria-labelledby="nao-e" className="sz-card-sm flex flex-col gap-2 p-5">
            <h2 id="nao-e" className="sz-h4">
              {AREA_TEXTS.notPlanTitle}
            </h2>
            <p className="m-0">
              {`Não é avaliação nem tratamento. Ele não aparece para a escola de ${first}, e a plataforma não guarda anotação clínica.`}
            </p>
          </section>
        </aside>
      </div>

      {confirm === 'encerrar' ? (
        <ConfirmDialog
          open
          onClose={() => setConfirm(null)}
          title={`Encerrar o plano combinado de ${short}?`}
          message={`O que ${first} fez continua guardado. Depois, você pode combinar outro plano.`}
          confirmText={AREA_TEXTS.endPlan}
          cancelText={AREA_TEXTS.back}
          confirmVariant="destructive"
          onConfirm={() => end('encerrar')}
        />
      ) : null}
      {confirm === 'descartar' ? (
        <ConfirmDialog
          open
          onClose={() => setConfirm(null)}
          title={AREA_TEXTS.discardTitle}
          message={AREA_TEXTS.discardText}
          confirmText={AREA_TEXTS.discard}
          cancelText={AREA_TEXTS.back}
          confirmVariant="destructive"
          onConfirm={() => end('descartar')}
        />
      ) : null}
    </div>
  )
}
