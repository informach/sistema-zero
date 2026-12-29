import {
  ACTIVITY_LAB_CATALOG,
  type ActivityLabState,
  createActivityLabState,
} from '@sistemazero/core/activity-labs'
import { createActivityLabInteraction } from '@sistemazero/core/activity-labs/editorial'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ActivityLabFields } from '../../src/components/activity-library/labs/activity-lab-fields'

// Somente a fixture carrega a autoria privada. O player de produção recebe projeção sem solução.
const modes = ACTIVITY_LAB_CATALOG.flatMap((family) =>
  family.modes.map((mode) => ({
    key: `${family.family}.${mode.id}`,
    family: family.family,
    mode: mode.id,
    label: `${family.label} · ${mode.title}`,
    grade: mode.grades[Math.floor(mode.grades.length / 2)] ?? 2,
  })),
)

function Experiment({ selected, hidden }: { selected: string; hidden: boolean }) {
  const choice = modes.find((entry) => entry.key === selected)
  if (!choice) throw new Error('Modo da prova desconhecido.')
  const [definition] = useState(() =>
    createActivityLabInteraction({
      family: choice.family,
      mode: choice.mode,
      grade: choice.grade,
      variant: 0,
    }),
  )
  const [state, setState] = useState<ActivityLabState>(() => ({
    ...createActivityLabState(definition.config),
    stage: 'investigate',
  }))
  return (
    <section data-testid="investigation" data-mode={selected} className="min-w-0 space-y-5">
      <h1 className="sz-display text-3xl font-bold">{definition.config.activity.title}</h1>
      <p className="text-base leading-relaxed">{definition.prompt}</p>
      <ActivityLabFields
        id="lab-browser"
        config={definition.config}
        state={state}
        disabled={false}
        hideResults={hidden}
        onChange={setState}
      />
    </section>
  )
}

function Fixture() {
  const [selected, setSelected] = useState(modes[0]?.key ?? '')
  const [hidden, setHidden] = useState(false)
  return (
    <main className="mx-auto min-w-0 max-w-5xl space-y-6 p-4 sm:p-8">
      <aside className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2">
        <div className="min-w-0 text-sm font-semibold">
          <label htmlFor="lab-proof-mode">Modelo da prova</label>
          <select
            id="lab-proof-mode"
            className="mt-2 min-h-11 w-full min-w-0 rounded-xl border border-border bg-card p-2"
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
          >
            {modes.map((entry) => (
              <option key={entry.key} value={entry.key}>
                {entry.label}
              </option>
            ))}
          </select>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={hidden}
            onChange={(event) => setHidden(event.target.checked)}
          />
          Ocultar resultados durante a avaliação
        </label>
      </aside>
      <Experiment key={selected} selected={selected} hidden={hidden} />
    </main>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
