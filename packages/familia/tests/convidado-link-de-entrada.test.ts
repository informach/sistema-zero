import { expect, test } from 'bun:test'
import { kidsGuestEntryUrl } from '../src/components/familia/parents/kids-origin'

// MP-46: "Copiar o link de entrada" abre a entrada do convidado no Kids já preenchida. O código vai
// depois do `#` (não chega ao servidor nem aos registros de acesso).
test('o link de entrada leva o código depois do #, na origem do Kids', () => {
  const code = 'G'.repeat(43)
  expect(kidsGuestEntryUrl('https://kids.sistemazero.com.br', code)).toBe(
    `https://kids.sistemazero.com.br/convidado#${code}`,
  )
  expect(kidsGuestEntryUrl(null, code)).toBeNull()
})
