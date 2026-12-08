'use client'

import type { ActivityMaterialRecord } from '@sistemazero/core/activity-library'
import type { SectionJavaScriptProjectCheck } from '@sistemazero/core/learning'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { ActivityStudioObjectivesEditor } from '@/components/editor/game-objectives-editor'
import { newInteraction } from '@/lib/activity-interactive'
import {
  DEVICE_LABELS,
  type DeepMutable,
  type EditableStep,
  type EditableVariant,
  FORMAT_LABELS,
  moveItem,
  newStep,
  removeStep,
  SLOT_AUDIENCE,
  TOOL_LABELS,
  VARIANT_AUDIENCE_LABELS,
} from '@/lib/activity-library'
import {
  CheckboxList,
  LinesField,
  MaterialRefSelect,
  type ProjectRef,
  ProjectRefField,
} from './activity-fields'
import { ActivityInteractionEditor } from './activity-interaction-editor'
import { VariantStudioFields } from './variant-studio-fields'

type Option = { value: string; label: string }
type WorkspaceKind = 'none' | 'project' | 'playtest' | 'reflection' | 'interactive'

function stepLabel(step: EditableStep, index: number): string {
  return `Etapa ${index + 1}${step.title ? `: ${step.title}` : ''}`
}

export function VariantEditor({
  index,
  count,
  variant,
  criterionOptions,
  materials,
  disabled,
  onChange,
  onMove,
  onRemove,
}: {
  index: number
  count: number
  variant: EditableVariant
  criterionOptions: readonly Option[]
  materials: readonly ActivityMaterialRecord[]
  disabled: boolean
  onChange: (change: (variant: EditableVariant) => void) => void
  onMove: (delta: -1 | 1) => void
  onRemove: () => void
}) {
  const id = `variant-${variant.id}`
  const interactive = variant.modality === 'interactive'
  const learnerAssets: Option[] = materials
    .filter((material) => material.state === 'confirmed' && material.audience === 'learner')
    .map((material) => ({ value: material.id, label: material.title }))

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>
          Variante {index + 1}
          {variant.title ? `: ${variant.title}` : ''}
        </CardTitle>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Subir a variante ${index + 1}`}
            disabled={disabled || index === 0}
            onClick={() => onMove(-1)}
          >
            <ArrowUp className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Descer a variante ${index + 1}`}
            disabled={disabled || index === count - 1}
            onClick={() => onMove(1)}
          >
            <ArrowDown className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Tirar a variante ${index + 1}`}
            disabled={disabled}
            onClick={onRemove}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4">
        <p className="text-sm font-medium">
          {interactive ? 'Atividade interativa' : 'Atividade de criação'}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome da variante" htmlFor={`${id}-title`}>
            <Input
              id={`${id}-title`}
              value={variant.title}
              maxLength={160}
              disabled={disabled}
              onChange={(event) =>
                onChange((next) => {
                  next.title = event.target.value
                })
              }
            />
          </Field>
          <Field label="Público" htmlFor={`${id}-audience`}>
            <Select
              id={`${id}-audience`}
              value={variant.audience}
              disabled={disabled}
              onChange={(event) =>
                onChange((next) => {
                  next.audience = event.target.value as typeof next.audience
                })
              }
            >
              {Object.entries(VARIANT_AUDIENCE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Formato" htmlFor={`${id}-format`}>
            <Select
              id={`${id}-format`}
              value={variant.format ?? ''}
              disabled={disabled}
              onChange={(event) =>
                onChange((next) => {
                  next.format = (event.target.value || null) as typeof next.format
                })
              }
            >
              <option value="">Escolha</option>
              {Object.entries(FORMAT_LABELS).map(([value, label]) => (
                <option
                  key={value}
                  value={value}
                  disabled={interactive ? value !== 'solve' : value === 'solve'}
                >
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Minutos estimados" htmlFor={`${id}-minutes`}>
            <Input
              id={`${id}-minutes`}
              type="number"
              min={1}
              max={240}
              value={variant.estimatedMinutes ?? ''}
              disabled={disabled}
              onChange={(event) => {
                const minutes = Number.parseInt(event.target.value, 10)
                onChange((next) => {
                  next.estimatedMinutes = Number.isFinite(minutes) ? minutes : null
                })
              }}
            />
          </Field>
        </div>
        {interactive ? (
          <Field
            label="Como concluir esta atividade"
            htmlFor={`${id}-interaction-policy`}
            hint="A conclusão e o acerto são registros diferentes. Explicações abertas são guardadas para revisão."
          >
            <Select
              id={`${id}-interaction-policy`}
              value={variant.interactionPolicy?.mode ?? 'mastery'}
              disabled={disabled}
              onChange={(event) => {
                const mode = event.target.value
                if (mode !== 'mastery' && mode !== 'practice' && mode !== 'assessment') return
                onChange((next) => {
                  next.interactionPolicy = { mode }
                })
              }}
            >
              <option value="mastery">Resolver os desafios objetivos</option>
              <option value="practice">Praticar e registrar todas as respostas</option>
              <option value="assessment">Avaliar e mostrar resultados ao concluir</option>
            </Select>
            <p className="mt-2 text-sm text-muted-foreground">
              {variant.interactionPolicy?.mode === 'assessment'
                ? 'As pistas e as devolutivas ficam ocultas até a conclusão. Use este modo para diagnósticos e simulados.'
                : variant.interactionPolicy?.mode === 'practice'
                  ? 'A criança pode concluir depois de enviar as respostas, incluindo tentativas que ainda precisam de revisão.'
                  : 'A criança pode tentar novamente até resolver os desafios objetivos. As explicações abertas são registradas, sem correção automática.'}
            </p>
          </Field>
        ) : null}
        <CheckboxList
          legend="Aparelhos"
          options={Object.entries(DEVICE_LABELS).map(([value, label]) => ({ value, label }))}
          selected={variant.devices}
          disabled={disabled}
          onChange={(devices) =>
            onChange((next) => {
              next.devices = devices as typeof next.devices
            })
          }
        />
        <Field
          label={interactive ? 'O que a criança decide e experimenta' : 'Contribuição autoral'}
          htmlFor={`${id}-authorial`}
        >
          <Textarea
            id={`${id}-authorial`}
            rows={2}
            value={variant.authorialContribution}
            maxLength={4000}
            disabled={disabled}
            onChange={(event) =>
              onChange((next) => {
                next.authorialContribution = event.target.value
              })
            }
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          {!interactive ? (
            <Field label="Mudanças pedidas" htmlFor={`${id}-changes`} hint="Uma por linha.">
              <LinesField
                id={`${id}-changes`}
                value={variant.requiredChanges}
                disabled={disabled}
                onChange={(lines) =>
                  onChange((next) => {
                    next.requiredChanges = lines
                  })
                }
              />
            </Field>
          ) : null}
          <Field label="Alternativas" htmlFor={`${id}-alternatives`} hint="Uma por linha.">
            <LinesField
              id={`${id}-alternatives`}
              value={variant.alternatives}
              disabled={disabled}
              onChange={(lines) =>
                onChange((next) => {
                  next.alternatives = lines
                })
              }
            />
          </Field>
          <Field label="Pré-requisitos" htmlFor={`${id}-prerequisites`} hint="Um por linha.">
            <LinesField
              id={`${id}-prerequisites`}
              value={variant.prerequisites}
              disabled={disabled}
              onChange={(lines) =>
                onChange((next) => {
                  next.prerequisites = lines
                })
              }
            />
          </Field>
          <Field label="Apoios" htmlFor={`${id}-supports`} hint="Um por linha.">
            <LinesField
              id={`${id}-supports`}
              value={variant.supports}
              disabled={disabled}
              onChange={(lines) =>
                onChange((next) => {
                  next.supports = lines
                })
              }
            />
          </Field>
        </div>
        {!interactive ? (
          <>
            <ProjectRefField
              label="Projeto base (o que a criança recebe)"
              audience={SLOT_AUDIENCE.baseline}
              value={variant.baseline}
              materials={materials}
              disabled={disabled}
              onChange={(ref) =>
                onChange((next) => {
                  next.baseline = ref
                })
              }
            />
            <ProjectRefField
              label="Solução (só a revisão vê)"
              audience={SLOT_AUDIENCE.solution}
              value={variant.solution}
              materials={materials}
              disabled={disabled}
              onChange={(ref) =>
                onChange((next) => {
                  next.solution = ref
                })
              }
            />

            <div className="space-y-2">
              <p className="text-sm font-medium">Objetivos do Estúdio (conferência automática)</p>
              <p className="text-sm text-muted-foreground">
                O critério com conferência automática aponta para a identificação de um objetivo
                daqui (studio-objective:identificação). A criança nunca vê estas regras.
              </p>
              <fieldset disabled={disabled} className="min-w-0">
                <ActivityStudioObjectivesEditor
                  value={(variant.studioObjectives ?? []) as SectionJavaScriptProjectCheck[]}
                  onChange={(list) =>
                    onChange((next) => {
                      next.studioObjectives = list.length
                        ? (list as NonNullable<EditableVariant['studioObjectives']>)
                        : undefined
                    })
                  }
                />
              </fieldset>
            </div>

            {!variant.baseline || variant.baseline.tool === 'studio' ? (
              <VariantStudioFields
                variantId={variant.id}
                value={variant.studio}
                disabled={disabled}
                onChange={(studio) =>
                  onChange((next) => {
                    next.studio = studio
                  })
                }
              />
            ) : null}
          </>
        ) : null}

        <div className="space-y-3">
          <p className="text-sm font-medium">Etapas</p>
          {variant.steps.map((step, stepIndex) => (
            <StepEditor
              key={step.id}
              variantId={variant.id}
              interactive={interactive}
              step={step}
              index={stepIndex}
              steps={variant.steps}
              criterionOptions={criterionOptions}
              learnerAssets={learnerAssets}
              materials={materials}
              disabled={disabled}
              onChange={(change) =>
                onChange((next) => {
                  const item = next.steps[stepIndex]
                  if (item) change(item)
                })
              }
              onMove={(delta) => onChange((next) => moveItem(next.steps, stepIndex, delta))}
              onRemove={() => onChange((next) => removeStep(next, step.id))}
            />
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || variant.steps.length >= 64}
            onClick={() => onChange((next) => void next.steps.push(newStep()))}
          >
            <Plus className="size-4" /> Adicionar etapa
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function StepEditor({
  variantId,
  interactive,
  step,
  index,
  steps,
  criterionOptions,
  learnerAssets,
  materials,
  disabled,
  onChange,
  onMove,
  onRemove,
}: {
  variantId: string
  interactive: boolean
  step: EditableStep
  index: number
  steps: readonly EditableStep[]
  criterionOptions: readonly Option[]
  learnerAssets: readonly Option[]
  materials: readonly ActivityMaterialRecord[]
  disabled: boolean
  onChange: (change: (step: EditableStep) => void) => void
  onMove: (delta: -1 | 1) => void
  onRemove: () => void
}) {
  const id = `step-${variantId}-${step.id}`
  const workspace = step.workspace
  const kind: WorkspaceKind = workspace?.kind ?? 'none'
  const earlierProjects: Option[] = steps
    .slice(0, index)
    .flatMap((other, otherIndex) =>
      other.workspace?.kind === 'project'
        ? [{ value: other.id, label: stepLabel(other, otherIndex) }]
        : [],
    )
  const projectSteps: Option[] = steps.flatMap((other, otherIndex) =>
    other.id !== step.id && other.workspace?.kind === 'project'
      ? [{ value: other.id, label: stepLabel(other, otherIndex) }]
      : [],
  )

  /** A primeira etapa com projeto começa de um arquivo: sem arquivo da criança enviado, não há como. */
  const firstLearnerFile = materials.find(
    (material) =>
      material.state === 'confirmed' && material.audience === SLOT_AUDIENCE.startProject,
  )
  const startFromFile = (): { kind: 'material'; project: ProjectRef } | null =>
    firstLearnerFile
      ? {
          kind: 'material',
          project: {
            kind: 'project',
            materialId: firstLearnerFile.id,
            sha256: firstLearnerFile.sha256,
            tool: 'studio',
            formatVersion: '1',
          },
        }
      : null

  function setKind(next: WorkspaceKind) {
    onChange((draft) => {
      if (next === 'none') draft.workspace = null
      else if (next === 'interactive')
        draft.workspace = { kind: 'interactive', interaction: newInteraction() }
      else if (next === 'reflection') draft.workspace = { kind: 'reflection' }
      else if (next === 'playtest')
        draft.workspace = projectSteps[0]
          ? { kind: 'playtest', projectStepId: projectSteps[0].value }
          : null
      else {
        const start = earlierProjects[0]
          ? { kind: 'previous_step' as const, stepId: earlierProjects[0].value }
          : startFromFile()
        draft.workspace = start
          ? { kind: 'project', tool: 'studio', start, importFromSteps: [] }
          : null
      }
    })
  }

  return (
    <fieldset className="min-w-0 grid gap-3 rounded-xl border border-border p-3">
      <legend className="px-1 text-sm font-medium">{stepLabel(step, index)}</legend>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Título da etapa" htmlFor={`${id}-title`} className="min-w-48 flex-1">
          <Input
            id={`${id}-title`}
            value={step.title}
            maxLength={160}
            disabled={disabled}
            onChange={(event) =>
              onChange((next) => {
                next.title = event.target.value
              })
            }
          />
        </Field>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Subir a etapa ${index + 1}`}
          disabled={disabled || index === 0}
          onClick={() => onMove(-1)}
        >
          <ArrowUp className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Descer a etapa ${index + 1}`}
          disabled={disabled || index === steps.length - 1}
          onClick={() => onMove(1)}
        >
          <ArrowDown className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Tirar a etapa ${index + 1}`}
          disabled={disabled}
          onClick={onRemove}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label={interactive ? 'Documento complementar (opcional)' : 'Documento da criança'}
          htmlFor={`${id}-document`}
        >
          <MaterialRefSelect
            id={`${id}-document`}
            kind="learner_document"
            audience={SLOT_AUDIENCE.learnerDocument}
            value={step.learnerDocument}
            materials={materials}
            disabled={disabled}
            onChange={(ref) =>
              onChange((next) => {
                next.learnerDocument = ref
              })
            }
          />
        </Field>
        <Field label="O que a criança faz" htmlFor={`${id}-workspace`}>
          <Select
            id={`${id}-workspace`}
            value={kind}
            disabled={disabled}
            onChange={(event) => setKind(event.target.value as WorkspaceKind)}
          >
            <option value="none">Escolha</option>
            {interactive ? (
              <option value="interactive">Resolve um desafio interativo</option>
            ) : (
              <>
                <option
                  value="project"
                  disabled={earlierProjects.length === 0 && firstLearnerFile === undefined}
                >
                  Trabalha num projeto
                </option>
                <option value="playtest" disabled={projectSteps.length === 0}>
                  Experimenta um projeto
                </option>
              </>
            )}
            <option value="reflection">Reflete</option>
          </Select>
        </Field>
      </div>

      {workspace?.kind === 'interactive' ? (
        <ActivityInteractionEditor
          id={id}
          value={workspace.interaction}
          disabled={disabled}
          onChange={(interaction) =>
            onChange((next) => {
              if (next.workspace?.kind === 'interactive')
                next.workspace.interaction = structuredClone(interaction) as DeepMutable<
                  typeof interaction
                >
            })
          }
        />
      ) : null}

      {workspace?.kind === 'project' ? (
        <div className="grid gap-3 rounded-xl bg-muted/40 p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Ferramenta" htmlFor={`${id}-tool`}>
              <Select
                id={`${id}-tool`}
                value={workspace.tool}
                disabled={disabled}
                onChange={(event) =>
                  onChange((next) => {
                    if (next.workspace?.kind === 'project')
                      next.workspace.tool = event.target.value as typeof workspace.tool
                  })
                }
              >
                {Object.entries(TOOL_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Começa de" htmlFor={`${id}-start`}>
              <Select
                id={`${id}-start`}
                value={workspace.start.kind}
                disabled={disabled}
                onChange={(event) =>
                  onChange((next) => {
                    if (next.workspace?.kind !== 'project') return
                    const start =
                      event.target.value === 'previous_step'
                        ? earlierProjects[0]
                          ? { kind: 'previous_step' as const, stepId: earlierProjects[0].value }
                          : null
                        : startFromFile()
                    if (start) next.workspace.start = start
                  })
                }
              >
                <option value="material" disabled={firstLearnerFile === undefined}>
                  Um arquivo enviado
                </option>
                <option value="previous_step" disabled={earlierProjects.length === 0}>
                  O projeto de uma etapa anterior
                </option>
              </Select>
            </Field>
          </div>
          {workspace.start.kind === 'material' ? (
            <ProjectRefField
              label="Projeto de partida"
              audience={SLOT_AUDIENCE.startProject}
              value={workspace.start.project}
              materials={materials}
              disabled={disabled}
              onChange={(ref: ProjectRef | null) =>
                onChange((next) => {
                  if (next.workspace?.kind !== 'project') return
                  if (ref) next.workspace.start = { kind: 'material', project: ref }
                })
              }
            />
          ) : (
            <Field label="Etapa anterior" htmlFor={`${id}-previous`}>
              <Select
                id={`${id}-previous`}
                value={workspace.start.stepId}
                disabled={disabled}
                onChange={(event) =>
                  onChange((next) => {
                    if (next.workspace?.kind === 'project')
                      next.workspace.start = { kind: 'previous_step', stepId: event.target.value }
                  })
                }
              >
                {earlierProjects.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <CheckboxList
            legend="Traz também o que foi feito em"
            options={earlierProjects}
            selected={workspace.importFromSteps}
            disabled={disabled}
            empty="Nenhuma etapa anterior com projeto."
            onChange={(ids) =>
              onChange((next) => {
                if (next.workspace?.kind === 'project') next.workspace.importFromSteps = ids
              })
            }
          />
        </div>
      ) : null}

      {workspace?.kind === 'playtest' ? (
        <Field label="Projeto que se experimenta" htmlFor={`${id}-playtest`}>
          <Select
            id={`${id}-playtest`}
            value={workspace.projectStepId}
            disabled={disabled}
            onChange={(event) =>
              onChange((next) => {
                if (next.workspace?.kind === 'playtest')
                  next.workspace.projectStepId = event.target.value
              })
            }
          >
            {projectSteps.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      {workspace?.kind === 'reflection' ? (
        <Field
          label="Frases para a criança escolher (opcional, uma por linha, até 6)"
          htmlFor={`${id}-statements`}
          hint="Aparecem como cartões no Contar, ao lado das palavras da própria criança."
        >
          <LinesField
            id={`${id}-statements`}
            value={workspace.statements ?? []}
            disabled={disabled}
            onChange={(lines) =>
              onChange((next) => {
                if (next.workspace?.kind !== 'reflection') return
                if (lines.length) next.workspace.statements = lines
                else delete next.workspace.statements
              })
            }
          />
        </Field>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <CheckboxList
          legend="Critérios desta etapa"
          options={criterionOptions}
          selected={step.criterionIds}
          disabled={disabled}
          empty="Nenhum critério ainda."
          onChange={(ids) =>
            onChange((next) => {
              next.criterionIds = ids
            })
          }
        />
        <CheckboxList
          legend="Materiais da etapa"
          options={learnerAssets}
          selected={step.assets.map((asset) => asset.materialId)}
          disabled={disabled}
          empty="Nenhum material para a criança enviado ainda."
          onChange={(ids) =>
            onChange((next) => {
              next.assets = ids.flatMap((materialId) => {
                const material = materials.find((item) => item.id === materialId)
                return material
                  ? [{ kind: 'asset' as const, materialId: material.id, sha256: material.sha256 }]
                  : []
              })
            })
          }
        />
      </div>
    </fieldset>
  )
}
