'use client'

import {
  type ActivityMediationGuide,
  ActivityMediationGuideSchema,
} from '@sistemazero/core/activity-guidance'
import {
  ACTIVITY_DEVICE_LABELS,
  ACTIVITY_FORMAT_LABELS,
  ACTIVITY_TOOL_LABELS,
} from '@sistemazero/core/activity-library'
import { useEffect, useState } from 'react'
import { libraryFetch } from './library-fetch'

function List({ title, items }: { title: string; items: readonly string[] }) {
  if (!items.length) return null
  return (
    <div className="flex flex-col gap-1">
      <h5 className="font-bold">{title}</h5>
      <ul className="list-disc pl-5">
        {items.map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: textos do guia podem repetir
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

function RecordSummary({ record }: { record: NonNullable<ActivityMediationGuide['record']> }) {
  return (
    <dl aria-label="Ficha da atividade" className="sz-soft grid gap-2 rounded-2xl p-4">
      <div>
        <dt className="font-bold">{record.levels.label}</dt>
        <dd className="text-muted-foreground">Referência BNCC: {record.levels.bnccReference}</dd>
      </div>
      {record.suggestedAges ? (
        <div>
          <dt className="font-bold">Idade sugerida: {record.suggestedAges.label}</dt>
          <dd className="text-muted-foreground">
            Idade é sugestão: o nível não trava nada, a criança pode avançar ou voltar.
          </dd>
        </div>
      ) : null}
      <div>
        <dt className="font-bold">Áreas</dt>
        <dd>
          {record.areas
            .map(
              (area) => `${area.label} (${area.subjectLabel}${area.primary ? ', principal' : ''})`,
            )
            .join(' · ')}
        </dd>
      </div>
    </dl>
  )
}

const PRACTICE_TITLES = {
  playing: 'Praticado ao jogar',
  building: 'Exercitado ao construir',
} as const

function References({ items }: { items: ActivityMediationGuide['curricularReferences'] }) {
  if (!items.length) return null
  const code = (ref: (typeof items)[number]) => `${ref.framework} ${ref.code}`
  const groups = [
    ...(['playing', 'building'] as const).map((practice) => ({
      title: PRACTICE_TITLES[practice],
      refs: items.filter((ref) => ref.practice === practice),
    })),
    { title: 'Referências', refs: items.filter((ref) => ref.practice === null) },
  ].filter((group) => group.refs.length)
  return (
    <div className="flex flex-col gap-1 text-muted-foreground">
      {groups.map((group) => (
        <p key={group.title}>
          {group.title}: {group.refs.map(code).join(', ')}
        </p>
      ))}
    </div>
  )
}

/**
 * O conteúdo do guia, já lido (separado para o teste). `semResumo`: a ficha da atividade (prancha
 * Bibliotecas) já mostra nível, BNCC e idade logo acima, então o resumo da ficha não se repete.
 */
export function GuideContent({
  guide,
  semResumo = false,
}: {
  guide: ActivityMediationGuide
  semResumo?: boolean
}) {
  return (
    <div className="flex flex-col gap-4 text-sm">
      {guide.record && !semResumo ? <RecordSummary record={guide.record} /> : null}
      {guide.description ? <p>{guide.description}</p> : null}
      <List title="Objetivo" items={guide.objectives} />
      <List title="Como mediar este desafio" items={guide.homeGuidance ?? []} />
      {guide.startingInstructions ? (
        <div className="flex flex-col gap-1">
          <h5 className="font-bold">Para começar</h5>
          <p>{guide.startingInstructions}</p>
        </div>
      ) : null}
      {guide.variants.map((variant) => (
        <section
          key={variant.variantId}
          aria-label={variant.title}
          className="sz-soft flex flex-col gap-3 rounded-2xl p-4"
        >
          <h4 className="sz-h4">{variant.title}</h4>
          <p className="text-muted-foreground">
            {ACTIVITY_FORMAT_LABELS[variant.format]} ·{' '}
            {variant.tool ? ACTIVITY_TOOL_LABELS[variant.tool] : 'Desafio interativo'} · cerca de{' '}
            {variant.estimatedMinutes} min ·{' '}
            {variant.devices.map((device) => ACTIVITY_DEVICE_LABELS[device]).join(', ')}
          </p>
          {variant.authorialContribution ? (
            <div className="flex flex-col gap-1">
              <h5 className="font-bold">
                {variant.modality === 'interactive'
                  ? 'O que a criança pratica'
                  : 'O que a criança constrói'}
              </h5>
              <p>{variant.authorialContribution}</p>
            </div>
          ) : null}
          <List title="Decisões da criança" items={variant.requiredChanges} />
          <List title="Requisitos" items={variant.prerequisites} />
          <List title="Apoios" items={variant.supports} />
          <List title="Alternativas" items={variant.alternatives} />
          <List title="Passos" items={variant.steps.map((step) => step.title)} />
        </section>
      ))}
      <List title="Como acompanhar" items={guide.playtestProcedure} />
      <List
        title="O que mostra que a atividade foi feita"
        items={guide.criteria.map((criterion) => criterion.statement)}
      />
      <References items={guide.curricularReferences} />
      <p className="text-muted-foreground">
        O guia ajuda a acompanhar; não é tarefa obrigatória. A atividade é feita pela criança, na
        conta dela.
      </p>
    </div>
  )
}

/**
 * O guia de mediação de uma atividade (proposta Família: "explica objetivo, requisitos, apoios,
 * construção esperada e como acompanhar"), lido do servidor só quando aberto: só as versões para
 * casa, nunca a solução, o projeto base nem a regra que confere.
 */
export function GuidePanel({
  viewerId,
  childId,
  libraryId,
  activityId,
  semResumo = false,
}: {
  viewerId: string
  childId: string
  libraryId: string
  activityId: string
  semResumo?: boolean
}) {
  const [state, setState] = useState<
    | { kind: 'loading' }
    | { kind: 'ready'; guide: ActivityMediationGuide }
    | { kind: 'error'; text: string }
  >({ kind: 'loading' })
  useEffect(() => {
    const controller = new AbortController()
    setState({ kind: 'loading' })
    libraryFetch(
      `/api/familia/children/${childId}/bibliotecas/${libraryId}/atividades/${activityId}/guia`,
      ActivityMediationGuideSchema,
      { signal: controller.signal, viewerId },
    ).then(
      (guide) => {
        if (!controller.signal.aborted) setState({ kind: 'ready', guide })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        setState({ kind: 'error', text: error instanceof Error ? error.message : String(error) })
      },
    )
    return () => controller.abort()
  }, [viewerId, childId, libraryId, activityId])
  if (state.kind === 'loading') return <p role="status">Abrindo o guia...</p>
  if (state.kind === 'error') return <p role="alert">{state.text}</p>
  return <GuideContent guide={state.guide} semResumo={semResumo} />
}
