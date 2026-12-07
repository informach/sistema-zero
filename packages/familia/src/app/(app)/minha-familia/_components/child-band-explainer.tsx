import {
  ageBandForBirthDate,
  compareAgeBands,
  type LearnerAgeBandView,
} from '@sistemazero/core/age-bands'
import { type BandNames, DEFAULT_BAND_NAMES } from '@sistemazero/core/band-authoring'
import { useBandNames } from '@/components/familia/band-names-provider'
import { childBandLine, childBandMissingLine } from '@/lib/child-band'

const dateBr = (day: string) => {
  const [year, month, date] = day.split('-')
  return `${date}/${month}/${year}`
}

/**
 * Por que a faixa é esta (prancha Fam-Perfil): a da idade, a da turma da escola (com o que muda
 * quando a turma termina) ou o piso depois da turma. Só com o que o responsável já sabe (a data de
 * nascimento do perfil e a faixa que o members diz).
 */
export function childBandReason(
  name: string,
  view: LearnerAgeBandView,
  birthDate: string | null,
  today: string,
  names: BandNames = DEFAULT_BAND_NAMES,
): string {
  // Na aba Perfil, quem vê edita a data logo acima (o editor do perfil).
  if (view.band === null)
    return view.stale
      ? childBandMissingLine(name, view, { canEditDetails: true })
      : `Sem a data de nascimento, ${name} vê só as trilhas livres. Informe a data acima para as trilhas da faixa aparecerem.`
  if (view.source === 'class-floor')
    return `A turma terminou, e a faixa não volta para trás: ${name} fica na faixa ${names.label(view.band)} até a idade alcançar uma faixa à frente ou começar uma turma nova.`
  if (view.source !== 'class') return childBandLine(view, birthDate, today, names) ?? ''
  const byAge = birthDate ? ageBandForBirthDate(birthDate, today) : null
  const school = `Enquanto ${name} está nesta turma, vale a faixa que a escola escolheu, em casa também.`
  if (!byAge || byAge === view.band) return `A faixa da turma é a mesma da idade. ${school}`
  if (compareAgeBands(byAge, view.band) > 0)
    return `Pela idade, ${name} já estaria na faixa ${names.label(byAge)}. ${school} Quando a turma terminar, ${name} passa para a faixa ${names.label(byAge)}.`
  return `Pela idade, ${name} estaria na faixa ${names.label(byAge)}. ${school} Quando a turma terminar, a faixa não volta para trás.`
}

/** "Faixa de X" (prancha Fam-Perfil): o selo, de onde vem e o porquê. */
export function ChildBandCard({
  name,
  view,
  birthDate,
  today,
}: {
  name: string
  view: LearnerAgeBandView
  birthDate: string | null
  today: string
}) {
  const names = useBandNames()
  return (
    <section
      aria-labelledby="faixa-do-filho"
      className="flex flex-col gap-3 rounded-2xl bg-background p-5"
    >
      <h3 id="faixa-do-filho" className="font-extrabold">
        Faixa de {name}
      </h3>
      {view.band ? (
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="rounded-full px-4 py-1.5 font-extrabold text-white"
            style={{ backgroundColor: names.color(view.band) }}
          >
            {names.label(view.band)}
          </span>
          <span className="text-sm">
            {view.source === 'class'
              ? `vem da turma da escola${view.classEndsOn ? `, até ${dateBr(view.classEndsOn)}` : ''}`
              : view.source === 'class-floor'
                ? 'ficou da última turma'
                : names.ageLabel(view.band)}
          </span>
        </div>
      ) : null}
      <p className="text-muted-foreground text-sm">
        {childBandReason(name, view, birthDate, today, names)}
      </p>
    </section>
  )
}

/** "Como a faixa funciona" (prancha Fam-Perfil): os três casos e o que nunca se perde. */
export function BandHowItWorks() {
  const steps = [
    ['Em casa', 'Segue a idade. Muda no aniversário.'],
    ['Numa turma da escola', 'Vale a faixa da turma, em todo lugar, até a turma terminar.'],
    [
      'Quando a turma termina',
      'A faixa não volta para trás. Fica até a idade alcançar ou começar uma turma nova.',
    ],
  ] as const
  return (
    <aside aria-labelledby="como-a-faixa-funciona" className="sz-card flex flex-col gap-4 p-6">
      <h3 id="como-a-faixa-funciona" className="sz-display text-lg">
        Como a faixa funciona
      </h3>
      <ol className="m-0 flex list-none flex-col p-0">
        {steps.map(([title, text], index) => (
          <li key={title} className="flex gap-3 border-(--border) border-t py-3 first:border-t-0">
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-full bg-primary font-extrabold text-primary-foreground text-sm"
            >
              {index + 1}
            </span>
            <span className="flex flex-col">
              <strong className="text-sm">{title}</strong>
              <span className="text-muted-foreground text-sm">{text}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="text-muted-foreground text-sm">
        A faixa organiza o que aparece primeiro. As trilhas de faixas anteriores continuam abertas,
        e tudo o que a criança já fez fica com ela.
      </p>
    </aside>
  )
}
