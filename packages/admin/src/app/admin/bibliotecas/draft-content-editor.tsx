'use client'

import {
  type ActivityMaterialRecord,
  INTERACTIVE_CRITERION_RULE_REF,
} from '@sistemazero/core/activity-library'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import { Plus, Trash2 } from 'lucide-react'
import { TrailBadgeField } from '@/components/media/trail-badge-field'
import { addInteractiveVariant } from '@/lib/activity-interactive'
import {
  addCriterion,
  addObjective,
  type EditableDraft,
  editDraft,
  newVariant,
  PRACTICE_LABELS,
  removeCriterion,
  SCOPE_LABELS,
  SLOT_AUDIENCE,
  VERIFICATION_LABELS,
} from '@/lib/activity-library'
import { CheckboxList, checkboxClass, LinesField, MaterialRefSelect } from './activity-fields'
import { ActivityRecordEditor } from './activity-record-editor'
import { VariantEditor } from './variant-editor'

/** O conteúdo do rascunho em seções. Controlado: quem guarda e salva é o `DraftWorkspace`. */
export function DraftContentEditor({
  content,
  onChange,
  materials,
  curriculumFramework,
  disabled,
}: {
  content: EditableDraft
  onChange: (next: EditableDraft) => void
  materials: readonly ActivityMaterialRecord[]
  curriculumFramework: string | null
  disabled: boolean
}) {
  const edit = (change: (next: EditableDraft) => void) => onChange(editDraft(content, change))
  const interactive =
    content.variants.length > 0 &&
    content.variants.every((variant) => variant.modality === 'interactive')
  const hasProject = content.variants.some((variant) => variant.modality !== 'interactive')
  const criterionOptions = content.criteria.map((criterion, index) => ({
    value: criterion.id,
    label: `Critério ${index + 1}${criterion.statement ? `: ${criterion.statement}` : ''}`,
  }))

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Geral</CardTitle>
          <CardDescription>O que a atividade é e como a criança começa.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <TrailBadgeField
            kind="activity"
            title={content.title}
            value={content.trailBadge}
            disabled={disabled}
            onChange={(badge) =>
              edit((next) => {
                if (badge) next.trailBadge = badge
                else delete next.trailBadge
              })
            }
          />
          <Field label="Título" htmlFor="draft-title">
            <Input
              id="draft-title"
              value={content.title}
              maxLength={160}
              disabled={disabled}
              onChange={(event) =>
                edit((next) => {
                  next.title = event.target.value
                })
              }
            />
          </Field>
          <Field label="Descrição" htmlFor="draft-description">
            <Textarea
              id="draft-description"
              rows={3}
              value={content.description}
              maxLength={4000}
              disabled={disabled}
              onChange={(event) =>
                edit((next) => {
                  next.description = event.target.value
                })
              }
            />
          </Field>
          <Field label="Instruções de início" htmlFor="draft-starting">
            <Textarea
              id="draft-starting"
              rows={3}
              value={content.startingInstructions}
              maxLength={4000}
              disabled={disabled}
              onChange={(event) =>
                edit((next) => {
                  next.startingInstructions = event.target.value
                })
              }
            />
          </Field>
          <Field
            label="Como experimentar"
            htmlFor="draft-playtest"
            hint={
              interactive
                ? 'Opcional: como explorar outras estratégias depois de resolver.'
                : 'Um passo por linha: o que a criança faz para testar o que criou.'
            }
          >
            <LinesField
              id="draft-playtest"
              value={content.playtestProcedure}
              disabled={disabled}
              onChange={(lines) =>
                edit((next) => {
                  next.playtestProcedure = lines
                })
              }
            />
          </Field>
          <Field
            label="Habilidades praticadas"
            htmlFor="draft-skills"
            hint="Um código por linha, sem espaços (por exemplo, logica-condicional)."
          >
            <LinesField
              id="draft-skills"
              value={content.skillsPracticed}
              disabled={disabled}
              onChange={(lines) =>
                edit((next) => {
                  next.skillsPracticed = lines
                })
              }
            />
          </Field>
          <div className="space-y-2">
            <p className="text-sm font-medium">Referências curriculares</p>
            <p className="text-sm text-muted-foreground">
              {curriculumFramework
                ? `Esta biblioteca pede referências do ${curriculumFramework}.`
                : 'Esta biblioteca não pede referência curricular.'}{' '}
              Diga se cada código é praticado ao jogar ou exercitado ao construir o jogo.
            </p>
            {content.curricularReferences.map((reference, index) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: as referências não têm id próprio.
                key={index}
                className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-[1fr_1fr_2fr_1.5fr_auto]"
              >
                <Input
                  aria-label={`Referência ${index + 1}: currículo`}
                  placeholder="Currículo"
                  value={reference.framework}
                  disabled={disabled}
                  onChange={(event) =>
                    edit((next) => {
                      const item = next.curricularReferences[index]
                      if (item) item.framework = event.target.value
                    })
                  }
                />
                <Input
                  aria-label={`Referência ${index + 1}: código`}
                  placeholder="Código"
                  value={reference.code}
                  disabled={disabled}
                  onChange={(event) =>
                    edit((next) => {
                      const item = next.curricularReferences[index]
                      if (item) item.code = event.target.value
                    })
                  }
                />
                <Input
                  aria-label={`Referência ${index + 1}: documento de origem`}
                  placeholder="Documento de origem"
                  value={reference.sourceDocument}
                  disabled={disabled}
                  onChange={(event) =>
                    edit((next) => {
                      const item = next.curricularReferences[index]
                      if (item) item.sourceDocument = event.target.value
                    })
                  }
                />
                <Select
                  aria-label={`Referência ${index + 1}: onde se pratica`}
                  value={reference.practice ?? ''}
                  disabled={disabled}
                  onChange={(event) =>
                    edit((next) => {
                      const item = next.curricularReferences[index]
                      if (!item) return
                      const practice = event.target.value as keyof typeof PRACTICE_LABELS | ''
                      if (practice) item.practice = practice
                      else delete item.practice
                    })
                  }
                >
                  <option value="">Onde se pratica</option>
                  {Object.entries(PRACTICE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Tirar a referência ${index + 1}`}
                  disabled={disabled}
                  onClick={() => edit((next) => void next.curricularReferences.splice(index, 1))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || content.curricularReferences.length >= 40}
              onClick={() =>
                edit((next) =>
                  next.curricularReferences.push({
                    framework: curriculumFramework ?? '',
                    code: '',
                    sourceDocument: '',
                  }),
                )
              }
            >
              <Plus className="size-4" /> Adicionar referência
            </Button>
          </div>
        </CardContent>
      </Card>

      <ActivityRecordEditor
        record={content.record}
        disabled={disabled}
        onChange={(record) =>
          edit((next) => {
            if (record) next.record = record
            else delete next.record
          })
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Critérios e objetivos</CardTitle>
          <CardDescription>
            {interactive
              ? 'Cada etapa interativa aponta para um critério de resposta. A regra configurada na etapa decide a conferência; reflexões podem ter critérios de observação.'
              : 'O que se confere no projeto da criança. Pelo menos um critério no projeto precisa pedir mudança autoral: é ele que mostra a lacuna que a criança preenche.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {content.criteria.map((criterion, index) => (
            <fieldset key={criterion.id} className="grid gap-3 rounded-xl border border-border p-3">
              <legend className="px-1 text-sm font-medium">Critério {index + 1}</legend>
              <Field label="Enunciado" htmlFor={`criterion-${criterion.id}`}>
                <Textarea
                  id={`criterion-${criterion.id}`}
                  rows={2}
                  value={criterion.statement}
                  maxLength={4000}
                  disabled={disabled}
                  onChange={(event) =>
                    edit((next) => {
                      const item = next.criteria[index]
                      if (item) item.statement = event.target.value
                    })
                  }
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Onde se vê" htmlFor={`criterion-scope-${criterion.id}`}>
                  <Select
                    id={`criterion-scope-${criterion.id}`}
                    value={criterion.scope ?? ''}
                    disabled={disabled}
                    onChange={(event) =>
                      edit((next) => {
                        const item = next.criteria[index]
                        if (!item) return
                        const scope = (event.target.value || null) as typeof item.scope
                        item.scope = scope
                        if (scope === 'creator_action') item.requiresAuthorialChange = false
                      })
                    }
                  >
                    <option value="">Escolha</option>
                    {Object.entries(SCOPE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Como se confere" htmlFor={`criterion-verification-${criterion.id}`}>
                  <Select
                    id={`criterion-verification-${criterion.id}`}
                    value={criterion.verification ?? ''}
                    disabled={disabled}
                    onChange={(event) =>
                      edit((next) => {
                        const item = next.criteria[index]
                        if (!item) return
                        item.verification = (event.target.value || null) as typeof item.verification
                        if (item.verification === 'interactive_check') {
                          item.ruleRef = INTERACTIVE_CRITERION_RULE_REF
                          item.scope = 'creator_action'
                          item.requiresAuthorialChange = false
                        } else if (item.verification !== 'native_check') item.ruleRef = null
                      })
                    }
                  >
                    <option value="">Escolha</option>
                    {Object.entries(VERIFICATION_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              {criterion.verification === 'native_check' ? (
                <Field
                  label="Regra da conferência"
                  htmlFor={`criterion-rule-${criterion.id}`}
                  hint="studio-objective: seguido da identificação de um objetivo do Estúdio da variante."
                >
                  <Input
                    id={`criterion-rule-${criterion.id}`}
                    value={criterion.ruleRef ?? ''}
                    placeholder="studio-objective:objetivo-1"
                    disabled={disabled}
                    onChange={(event) =>
                      edit((next) => {
                        const item = next.criteria[index]
                        if (item) item.ruleRef = event.target.value || null
                      })
                    }
                  />
                </Field>
              ) : null}
              {!interactive ? (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className={checkboxClass}
                    checked={criterion.requiresAuthorialChange}
                    disabled={disabled || criterion.scope === 'creator_action'}
                    onChange={(event) =>
                      edit((next) => {
                        const item = next.criteria[index]
                        if (item) item.requiresAuthorialChange = event.target.checked
                      })
                    }
                  />
                  Pede mudança autoral (o projeto base não cumpre)
                </label>
              ) : null}
              <div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  onClick={() => onChange(removeCriterion(content, criterion.id))}
                >
                  <Trash2 className="size-4" /> Tirar o critério
                </Button>
              </div>
            </fieldset>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || content.criteria.length >= 40}
            onClick={() => onChange(addCriterion(content))}
          >
            <Plus className="size-4" /> Adicionar critério
          </Button>

          {content.objectives.map((objective, index) => (
            <fieldset key={objective.id} className="grid gap-3 rounded-xl border border-border p-3">
              <legend className="px-1 text-sm font-medium">Objetivo {index + 1}</legend>
              <Field label="Resultado observável" htmlFor={`objective-${objective.id}`}>
                <Textarea
                  id={`objective-${objective.id}`}
                  rows={2}
                  value={objective.observableResult}
                  maxLength={4000}
                  disabled={disabled}
                  onChange={(event) =>
                    edit((next) => {
                      const item = next.objectives[index]
                      if (item) item.observableResult = event.target.value
                    })
                  }
                />
              </Field>
              <CheckboxList
                legend="Critérios que mostram este objetivo"
                options={criterionOptions}
                selected={objective.criterionIds}
                disabled={disabled}
                empty="Adicione um critério primeiro."
                onChange={(ids) =>
                  edit((next) => {
                    const item = next.objectives[index]
                    if (item) item.criterionIds = ids
                  })
                }
              />
              <div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  onClick={() => edit((next) => void next.objectives.splice(index, 1))}
                >
                  <Trash2 className="size-4" /> Tirar o objetivo
                </Button>
              </div>
            </fieldset>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || content.objectives.length >= 20}
            onClick={() => onChange(addObjective(content))}
          >
            <Plus className="size-4" /> Adicionar objetivo
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Guias</CardTitle>
          <CardDescription>
            O guia da família acompanha as variantes em casa; o guia profissional, as variantes com
            profissional. O guia profissional nunca chega à criança.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Guia da família" htmlFor="draft-home-guide">
            <MaterialRefSelect
              id="draft-home-guide"
              kind="home_guide"
              audience={SLOT_AUDIENCE.homeGuide}
              value={content.homeGuide}
              materials={materials}
              disabled={disabled}
              onChange={(ref) =>
                edit((next) => {
                  next.homeGuide = ref
                })
              }
            />
          </Field>
          <Field label="Guia profissional" htmlFor="draft-professional-guide">
            <MaterialRefSelect
              id="draft-professional-guide"
              kind="professional_guide"
              audience={SLOT_AUDIENCE.professionalGuide}
              value={content.professionalGuide}
              materials={materials}
              disabled={disabled}
              onChange={(ref) =>
                edit((next) => {
                  next.professionalGuide = ref
                })
              }
            />
          </Field>
          {interactive ? (
            <>
              <Field
                label="Orientações para a família"
                htmlFor="draft-home-guidance"
                hint="Uma por linha. Nas atividades interativas, podem substituir o arquivo do guia."
              >
                <LinesField
                  id="draft-home-guidance"
                  value={content.homeGuidance ?? []}
                  disabled={disabled}
                  onChange={(lines) =>
                    edit((next) => {
                      next.homeGuidance = lines
                    })
                  }
                />
              </Field>
              <Field
                label="Orientações para o profissional"
                htmlFor="draft-professional-guidance"
                hint="Uma por linha. Necessárias para variantes com profissional quando não houver arquivo."
              >
                <LinesField
                  id="draft-professional-guidance"
                  value={content.professionalGuidance ?? []}
                  disabled={disabled}
                  onChange={(lines) =>
                    edit((next) => {
                      next.professionalGuidance = lines
                    })
                  }
                />
              </Field>
            </>
          ) : null}
        </CardContent>
      </Card>

      <section className="space-y-4" aria-labelledby="draft-variants-title">
        <div>
          <h2 id="draft-variants-title" className="font-display text-lg font-semibold">
            Variantes e etapas
          </h2>
          <p className="text-sm text-muted-foreground">
            {interactive
              ? 'Cada variante oferece desafios interativos e pode terminar com uma reflexão. Os enunciados ficam na própria tela.'
              : 'Cada variante é um jeito de fazer a atividade (aparelho, público, formato). A primeira etapa com projeto começa do projeto base e precisa vir seguida de uma etapa de experimentar.'}
          </p>
        </div>
        {content.variants.map((variant, index) => (
          <VariantEditor
            key={variant.id}
            index={index}
            count={content.variants.length}
            variant={variant}
            criterionOptions={criterionOptions}
            materials={materials}
            disabled={disabled}
            onChange={(change) =>
              edit((next) => {
                const item = next.variants[index]
                if (item) change(item)
              })
            }
            onMove={(delta) =>
              edit((next) => {
                const target = index + delta
                const [item] = next.variants.splice(index, 1)
                if (item) next.variants.splice(target, 0, item)
              })
            }
            onRemove={() => edit((next) => void next.variants.splice(index, 1))}
          />
        ))}
        <Button
          type="button"
          variant="outline"
          disabled={disabled || content.variants.length >= 24}
          onClick={() =>
            interactive
              ? onChange(addInteractiveVariant(content))
              : edit((next) => void next.variants.push(newVariant()))
          }
        >
          <Plus className="size-4" /> Adicionar variante
        </Button>
        {!interactive && !hasProject ? (
          <Button
            type="button"
            variant="outline"
            disabled={disabled || content.variants.length >= 24}
            onClick={() => onChange(addInteractiveVariant(content))}
          >
            <Plus className="size-4" /> Adicionar variante interativa
          </Button>
        ) : null}
      </section>
    </div>
  )
}
