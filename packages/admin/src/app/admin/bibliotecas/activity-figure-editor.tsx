'use client'

import {
  type ActivityInteractionFigure,
  ActivityInteractionFigureSchema,
} from '@sistemazero/core/activity-interactions'
import { ActivityInteractionFigureView } from '@sistemazero/member-shell/components/activity-library/activity-interaction-figure'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

type Point = readonly [number, number]

function newFigure(kind: 'graph' | 'nets'): ActivityInteractionFigure {
  if (kind === 'graph')
    return {
      kind,
      title: 'Observe o gráfico',
      description:
        'Os valores do eixo horizontal são relacionados aos valores do eixo vertical. A tabela apresenta todas as coordenadas desenhadas.',
      x: { label: 'x', min: 0, max: 4, step: 1 },
      y: { label: 'y', min: 0, max: 4, step: 1 },
      series: [
        {
          label: 'A',
          points: [
            [0, 0],
            [1, 1],
            [2, 2],
            [3, 3],
            [4, 4],
          ],
        },
      ],
    }
  return {
    kind,
    title: 'Compare os arranjos',
    description:
      'Cada arranjo tem seis quadrados do mesmo tamanho, unidos por lados inteiros. As linhas internas indicam possíveis dobras.',
    nets: [
      {
        label: 'A',
        cells: [
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
          [1, 2],
          [1, 3],
        ],
      },
      {
        label: 'B',
        cells: [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
          [1, 1],
          [2, 1],
        ],
      },
    ],
  }
}

function Coordinates({
  id,
  value,
  onChange,
}: {
  id: string
  value: readonly Point[]
  onChange: (points: Point[]) => void
}) {
  const canonical = value.map(([x, y]) => `${x}; ${y}`).join('\n')
  const [draft, setDraft] = useState({ source: canonical, text: canonical })
  return (
    <Textarea
      id={id}
      rows={5}
      maxLength={8000}
      value={draft.source === canonical ? draft.text : canonical}
      onChange={(event) => {
        const text = event.target.value
        const points = text
          .split('\n')
          .filter((line) => line.trim())
          .map((line): Point => {
            const pair = line.split(';')
            if (pair.length !== 2 || !pair.every((part) => part.trim()))
              return [Number.NaN, Number.NaN]
            return [
              Number(pair[0]?.trim().replace(',', '.')),
              Number(pair[1]?.trim().replace(',', '.')),
            ]
          })
        setDraft({ source: points.map(([x, y]) => `${x}; ${y}`).join('\n'), text })
        onChange(points)
      }}
    />
  )
}

/** Autoria visual de figuras públicas, independente do gabarito da questão. */
export function ActivityFigureEditor({
  id,
  value,
  disabled,
  onChange,
}: {
  id: string
  value?: ActivityInteractionFigure
  disabled: boolean
  onChange: (figure: ActivityInteractionFigure | undefined) => void
}) {
  const parsed = value ? ActivityInteractionFigureSchema.safeParse(value) : null
  return (
    <div className="space-y-4 rounded-xl border border-border p-4">
      <Field
        label="Figura de apoio"
        htmlFor={`${id}-kind`}
        hint="O gráfico e os arranjos incluem uma descrição em texto para leitura e acessibilidade."
      >
        <Select
          id={`${id}-kind`}
          value={value?.kind ?? 'none'}
          disabled={disabled}
          onChange={(event) => {
            const kind = event.target.value
            if (kind === 'illustration' && value?.kind === 'illustration') return
            if (kind === 'explorador' && value?.kind === 'explorador') return
            onChange(kind === 'graph' || kind === 'nets' ? newFigure(kind) : undefined)
          }}
        >
          <option value="none">Sem figura</option>
          <option value="graph">Gráfico de coordenadas</option>
          <option value="nets">Arranjos de quadrados</option>
          {value?.kind === 'illustration' ? (
            <option value="illustration">Ilustração matemática importada</option>
          ) : null}
          {value?.kind === 'explorador' ? (
            <option value="explorador">Desenho da prova do Explorador</option>
          ) : null}
        </Select>
      </Field>
      {value ? (
        <>
          <Field label="Título da figura" htmlFor={`${id}-title`}>
            <Input
              id={`${id}-title`}
              maxLength={160}
              value={value.title}
              onChange={(event) => onChange({ ...value, title: event.target.value })}
            />
          </Field>
          <Field label="Descrição da figura" htmlFor={`${id}-description`}>
            <Textarea
              id={`${id}-description`}
              rows={3}
              maxLength={4000}
              value={value.description}
              onChange={(event) => onChange({ ...value, description: event.target.value })}
            />
          </Field>
          {value.kind === 'explorador' ? (
            <p className="text-sm leading-relaxed text-muted-foreground">
              Desenho “{value.desenho}” das provas do Explorador, feito pelo player. Edite o título
              e a descrição aqui; o desenho e os valores são preservados ao salvar e exportar.
            </p>
          ) : value.kind === 'illustration' ? (
            <p className="text-sm leading-relaxed text-muted-foreground">
              O desenho matemático usa formas e rótulos, com descrição acessível. Edite o título e a
              descrição aqui; a geometria é preservada ao salvar e exportar.
            </p>
          ) : value.kind === 'graph' ? (
            <>
              {(['x', 'y'] as const).map((axis) => (
                <div key={axis} className="grid gap-3 sm:grid-cols-4">
                  <Field label={`Eixo ${axis}`} htmlFor={`${id}-${axis}-label`}>
                    <Input
                      id={`${id}-${axis}-label`}
                      maxLength={160}
                      value={value[axis].label}
                      onChange={(event) =>
                        onChange({
                          ...value,
                          [axis]: { ...value[axis], label: event.target.value },
                        })
                      }
                    />
                  </Field>
                  {(['min', 'max', 'step'] as const).map((property) => (
                    <Field
                      key={property}
                      label={
                        { min: 'Menor valor', max: 'Maior valor', step: 'Intervalo' }[property]
                      }
                      htmlFor={`${id}-${axis}-${property}`}
                    >
                      <Input
                        id={`${id}-${axis}-${property}`}
                        type="number"
                        step="any"
                        value={Number.isNaN(value[axis][property]) ? '' : value[axis][property]}
                        onChange={(event) =>
                          onChange({
                            ...value,
                            [axis]: { ...value[axis], [property]: event.target.valueAsNumber },
                          })
                        }
                      />
                    </Field>
                  ))}
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                Até 30 intervalos por eixo. Cada série tem de 2 a 81 pontos, dentro dos limites
                escolhidos.
              </p>
              {value.series.map((series, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: campos controlados; a posição identifica a série cujo rótulo é editável.
                <div key={`${id}-series-${index}`} className="space-y-3 rounded-lg bg-muted/30 p-3">
                  <div className="flex items-end gap-3">
                    <Field
                      label={`Nome da série ${index + 1}`}
                      htmlFor={`${id}-series-${index}-label`}
                      className="flex-1"
                    >
                      <Input
                        id={`${id}-series-${index}-label`}
                        maxLength={160}
                        value={series.label}
                        onChange={(event) =>
                          onChange({
                            ...value,
                            series: value.series.map((item, position) =>
                              position === index ? { ...item, label: event.target.value } : item,
                            ),
                          })
                        }
                      />
                    </Field>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Tirar série ${index + 1}`}
                      disabled={disabled || value.series.length <= 1}
                      onClick={() =>
                        onChange({
                          ...value,
                          series: value.series.filter((_, position) => position !== index),
                        })
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  <Field
                    label="Coordenadas, uma por linha"
                    htmlFor={`${id}-series-${index}-points`}
                    hint="Separe x e y com ponto e vírgula. Exemplo: 1,5; 3."
                  >
                    <Coordinates
                      id={`${id}-series-${index}-points`}
                      value={series.points}
                      onChange={(points) =>
                        onChange({
                          ...value,
                          series: value.series.map((item, position) =>
                            position === index ? { ...item, points } : item,
                          ),
                        })
                      }
                    />
                  </Field>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                disabled={disabled || value.series.length >= 3}
                onClick={() => {
                  let index = 1
                  while (value.series.some((series) => series.label === `Série ${index}`)) index++
                  onChange({
                    ...value,
                    series: [
                      ...value.series,
                      {
                        label: `Série ${index}`,
                        points: [
                          [value.x.min, value.y.min],
                          [value.x.max, value.y.max],
                        ],
                      },
                    ],
                  })
                }}
              >
                <Plus /> Acrescentar série
              </Button>
            </>
          ) : (
            <>
              {value.nets.map((net, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: campos controlados; a posição identifica o arranjo de nome editável.
                <div key={`${id}-net-${index}`} className="space-y-3 rounded-lg bg-muted/30 p-3">
                  <div className="flex items-end gap-3">
                    <Field
                      label={`Nome do arranjo ${index + 1}`}
                      htmlFor={`${id}-net-${index}-label`}
                      className="flex-1"
                    >
                      <Input
                        id={`${id}-net-${index}-label`}
                        value={net.label}
                        maxLength={160}
                        onChange={(event) =>
                          onChange({
                            ...value,
                            nets: value.nets.map((item, position) =>
                              position === index ? { ...item, label: event.target.value } : item,
                            ),
                          })
                        }
                      />
                    </Field>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Tirar arranjo ${index + 1}`}
                      disabled={disabled || value.nets.length <= 2}
                      onClick={() =>
                        onChange({
                          ...value,
                          nets: value.nets.filter((_, position) => position !== index),
                        })
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  <Field
                    label="Casas dos seis quadrados"
                    htmlFor={`${id}-net-${index}-cells`}
                    hint="Uma casa por linha: coluna; linha. Use números inteiros de 0 a 5, sem repetir uma casa."
                  >
                    <Coordinates
                      id={`${id}-net-${index}-cells`}
                      value={net.cells}
                      onChange={(cells) =>
                        onChange({
                          ...value,
                          nets: value.nets.map((item, position) =>
                            position === index ? { ...item, cells } : item,
                          ),
                        })
                      }
                    />
                  </Field>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                disabled={disabled || value.nets.length >= 3}
                onClick={() =>
                  onChange({
                    ...value,
                    nets: [
                      ...value.nets,
                      {
                        label: 'C',
                        cells: [
                          [0, 0],
                          [1, 0],
                          [2, 0],
                          [3, 0],
                          [4, 0],
                          [5, 0],
                        ],
                      },
                    ],
                  })
                }
              >
                <Plus /> Acrescentar arranjo
              </Button>
            </>
          )}
          {parsed?.success ? (
            <ActivityInteractionFigureView figure={parsed.data} />
          ) : (
            <p role="alert" className="text-sm text-destructive">
              Revise a figura: preencha os textos, respeite os limites dos eixos e confira as
              coordenadas.
            </p>
          )}
        </>
      ) : null}
    </div>
  )
}
