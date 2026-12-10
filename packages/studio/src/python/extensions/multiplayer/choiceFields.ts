import {
  MULTIPLAYER_OWNER_POLICY_OPTIONS,
  MULTIPLAYER_SCOPE_OPTIONS,
  MULTIPLAYER_TRIGGER_OPTIONS,
} from '../../../official-extensions/multiplayer/authoringChoices'
import type { PythonBlockCodec, PythonBlockField } from '../../blocks/contract'
import { text } from '../../blocks/nodes'

const choices = new Map<string, NonNullable<PythonBlockField['options']>>([
  ['trigger', MULTIPLAYER_TRIGGER_OPTIONS],
  ['scope', MULTIPLAYER_SCOPE_OPTIONS],
  ['ownerPolicy', MULTIPLAYER_OWNER_POLICY_OPTIONS],
])

/**
 * Only known plain literals become choices. Expressions, future values and prefixed strings
 * keep their original sockets. The underlying call codec remains the syntax owner.
 */
export function withMultiplayerChoiceFields(
  codec: PythonBlockCodec,
  parameters: readonly { name: string }[],
): PythonBlockCodec {
  const selectedChoices = new Map<string, NonNullable<PythonBlockField['options']>>()
  for (const { name } of parameters) {
    const options = choices.get(name)
    if (options) selectedChoices.set(name, options)
  }
  if (!selectedChoices.size) return codec
  return {
    ...codec,
    decode(value, context) {
      const shape = codec.decode(value, context)
      if (!shape) return
      const fields = [...shape.fields]
      const inputs = shape.inputs.filter((input) => {
        const options = selectedChoices.get(input.name)
        const literal = input.nodes.length === 1 ? input.nodes[0] : undefined
        if (
          !options ||
          literal?.kind !== 'Constant' ||
          literal.fields.kind !== null ||
          Object.keys(literal.fields).length !== 2 ||
          typeof literal.fields.value !== 'string' ||
          !options.some(([, option]) => option === literal.fields.value)
        )
          return true
        fields.push({
          name: `choice:${input.name}`,
          label: input.label,
          value: literal.fields.value,
          options,
        })
        return false
      })
      return { ...shape, fields, inputs }
    },
    encode(shape) {
      const inputs = [...shape.inputs]
      for (const [parameter, options] of selectedChoices) {
        // The previous saved format has sockets. Blockly seeds trusted default fields while
        // checking that layout; the existing socket is authoritative for this old spelling.
        if (inputs.some((input) => input.name === parameter)) continue
        const selected = shape.fields.filter((field) => field.name === `choice:${parameter}`)
        const [field] = selected
        if (!field) continue
        if (selected.length !== 1 || !options.some(([, option]) => option === field.value))
          throw new Error('Escolha uma das opções do bloco Multiplayer.')
        inputs.push({
          name: parameter,
          label: field.label,
          role: 'value',
          nodes: [text(field.value)],
        })
      }
      return codec.encode({
        ...shape,
        fields: shape.fields.filter(
          (field) => !field.name.startsWith('choice:') || !selectedChoices.has(field.name.slice(7)),
        ),
        inputs,
      })
    },
  }
}
