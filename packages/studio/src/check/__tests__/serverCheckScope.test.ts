import { expect, test } from 'bun:test'
import { prepareClassicCheckDocument } from '../serverCheck'

test('objective execution refuses a missing scope even though ordinary previews do not need one', async () => {
  const omitted = Reflect.apply(prepareClassicCheckDocument, undefined, [{}])
  await expect(omitted).rejects.toThrow('Nome de escopo de teste inválido.')
  await expect(prepareClassicCheckDocument({}, '')).rejects.toThrow(
    'Nome de escopo de teste inválido.',
  )
})
