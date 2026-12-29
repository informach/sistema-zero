/**
 * O que o painel de teste oferece para cada jogo, lido das regras compiladas (sem reescrever
 * nenhuma regra): qual ação de entrada move o personagem, quais ações sem argumento viram
 * botões e como mostrar um valor privado de escolha ("Carta 3").
 *
 * As regras chegam como `unknown` (já validadas pela sala); aqui só se lê o formato público.
 */

interface ValueType {
  kind?: string
  minimum?: number
  maximum?: number
  options?: readonly { id: number; label: string }[]
}
interface ActionArgument {
  id?: string
  valueType?: ValueType
}
interface ActionDefinition {
  id?: string
  trigger?: string
  arguments?: readonly ActionArgument[]
}
interface EntityDefinition {
  id?: string
  fields?: readonly { id?: string; scope?: string; valueType?: ValueType }[]
}
interface RulesShape {
  dimension?: string
  actions?: readonly ActionDefinition[]
  entities?: readonly EntityDefinition[]
}

export interface SimulatorControls {
  dimension: '2d' | '3d'
  /** A ação de entrada que move (dois ou três números de -1 a 1, mais um "pular" opcional). */
  movement: { action: string; arity: number; axes: 2 | 3 } | null
  /** Ações de entrada sem argumento: viram botões de ação confirmável. */
  buttons: readonly string[]
  /** Rótulo de uma escolha privada: `definitionId.fieldId` → id → rótulo. */
  choiceLabel(definitionId: string, fieldId: string, id: number): string | null
}

const isAxis = (argument: ActionArgument) =>
  argument.valueType?.kind === 'number' &&
  argument.valueType.minimum === -1 &&
  argument.valueType.maximum === 1

export function simulatorControls(rules: unknown): SimulatorControls {
  const shape = (rules ?? {}) as RulesShape
  const inputs = (shape.actions ?? []).filter(
    (action) => action.trigger === 'input' && typeof action.id === 'string',
  )
  let movement: SimulatorControls['movement'] = null
  for (const action of inputs) {
    const args = action.arguments ?? []
    const axes = args.filter(isAxis).length
    const rest = args.filter((argument) => !isAxis(argument))
    if (
      (axes === 2 || axes === 3) &&
      rest.every((argument) => argument.valueType?.kind === 'boolean') &&
      args.slice(0, axes).every(isAxis)
    ) {
      movement = { action: action.id!, arity: args.length, axes: axes as 2 | 3 }
      break
    }
  }
  const buttons = inputs
    .filter((action) => (action.arguments ?? []).length === 0)
    .map((action) => action.id!)
  const labels = new Map<string, Map<number, string>>()
  for (const entity of shape.entities ?? [])
    for (const field of entity.fields ?? [])
      if (field.valueType?.kind === 'choice' && field.valueType.options)
        labels.set(
          `${entity.id}.${field.id}`,
          new Map(field.valueType.options.map((option) => [option.id, option.label])),
        )
  return {
    dimension: shape.dimension === '3d' ? '3d' : '2d',
    movement,
    buttons,
    choiceLabel: (definitionId, fieldId, id) =>
      labels.get(`${definitionId}.${fieldId}`)?.get(id) ?? null,
  }
}

/**
 * Os valores do controle de movimento para uma direção da tela (x para a direita, y para cima).
 * Em 2D os eixos são x e y; em 3D o chão é x e z, e "para cima" na tela é ir para a frente
 * (z negativo). Os argumentos que sobram (como "pular") vão zerados.
 */
export function movementValues(
  controls: Pick<SimulatorControls, 'dimension'> & {
    movement: NonNullable<SimulatorControls['movement']>
  },
  direction: { x: number; y: number },
): number[] {
  const values =
    controls.dimension === '2d'
      ? [direction.x, direction.y]
      : controls.movement.axes === 3
        ? [direction.x, 0, -direction.y]
        : [direction.x, -direction.y]
  while (values.length < controls.movement.arity) values.push(0)
  return values.slice(0, controls.movement.arity)
}
