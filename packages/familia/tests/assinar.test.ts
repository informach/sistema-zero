import { describe, expect, test } from 'bun:test'
import { voltaDoAssinar } from '../src/lib/assinar'
import { assinarHref, FAMILIA_ROUTES } from '../src/lib/familia-routes'

const ORIGEM = 'https://familia.sistemazero.com.br'

describe('Assinar fora da moldura (Mesa da família, lote 6)', () => {
  test('o endereço e o `de` de quem leva ao Assinar', () => {
    expect(FAMILIA_ROUTES.assinar).toBe('/conta/assinar')
    expect(assinarHref()).toBe('/conta/assinar')
    expect(assinarHref('/pacote?curso=x')).toBe('/conta/assinar?de=%2Fpacote%3Fcurso%3Dx')
  })

  test('"Voltar sem assinar" usa o `de` interno', () => {
    expect(voltaDoAssinar('/pacote?curso=x', null, null)).toBe('/pacote?curso=x')
    expect(voltaDoAssinar(['/aprender', '/x'], null, null)).toBe('/aprender')
  })

  test('recusa o `de` que sai do app ou volta ao próprio Assinar', () => {
    for (const de of [
      'https://outro.example/x',
      '//outro.example/x',
      '/\\outro.example',
      'javascript:alert(1)',
      '/api/familia/conta',
      '/login?next=/x',
      '/conta/assinar?plano=anual',
      'pacote',
      `/${'a'.repeat(600)}`,
      '/a\nb',
    ])
      expect(voltaDoAssinar(de, null, null)).toBe(FAMILIA_ROUTES.compras)
  })

  test('sem `de`, o Referer da mesma origem; outra origem cai em Compras', () => {
    expect(voltaDoAssinar(undefined, `${ORIGEM}/aprender?aba=x`, ORIGEM)).toBe('/aprender?aba=x')
    expect(voltaDoAssinar(undefined, 'https://outro.example/aprender', ORIGEM)).toBe(
      '/conta/compras',
    )
    expect(voltaDoAssinar(undefined, `${ORIGEM}/conta/assinar`, ORIGEM)).toBe('/conta/compras')
    expect(voltaDoAssinar(undefined, 'não é url', ORIGEM)).toBe('/conta/compras')
    expect(voltaDoAssinar(undefined, `${ORIGEM}/aprender`, null)).toBe('/conta/compras')
    expect(voltaDoAssinar('https://x.example', `${ORIGEM}/pacote`, ORIGEM)).toBe('/pacote')
  })
})
