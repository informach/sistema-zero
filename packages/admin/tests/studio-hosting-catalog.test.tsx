import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { StudioHostingBenefits } from '@sistemazero/core/multiplayer'
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { mergeOfferContent } from '../src/app/admin/catalogo/ofertas/offers-client'
import { sanitizeFulfillment } from '../src/app/admin/catalogo/produtos/product-form-client'
import { StudioHostingField } from '../src/components/catalog/studio-hosting-field'
import type { AccessType } from '../src/lib/types'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
let root: Root | undefined, container: HTMLDivElement | undefined
afterEach(async () => {
  await act(async () => {
    root?.unmount()
  })
  root = undefined
  container?.remove()
})
const disabled: StudioHostingBenefits = { version: 1, singlePlayer: false, multiplayer: false }

test('editar entrega preserva a negativa explícita em todos os tipos de acesso', () => {
  for (const accessType of [
    'course',
    'community',
    'all_courses',
    'all_kids_courses',
  ] satisfies AccessType[]) {
    const result = sanitizeFulfillment({ accessType, courseRef: 'studio', studioHosting: disabled })
    expect(result?.studioHosting).toEqual(disabled)
  }
  expect(
    sanitizeFulfillment({ accessType: 'course', studioHosting: disabled })?.studioHosting,
  ).toEqual(disabled)
})

test('editar oferta preserva, substitui ou remove só a escolha de hospedagem', () => {
  const base = { badge: 'Teste', studioHosting: disabled }
  expect(mergeOfferContent(base, null, null)?.studioHosting).toEqual(disabled)
  expect(
    mergeOfferContent(base, null, null, null, false, {
      version: 1,
      singlePlayer: true,
      multiplayer: true,
    }),
  ).toEqual({
    badge: 'Teste',
    studioHosting: { version: 1, singlePlayer: true, multiplayer: true },
  })
  expect(mergeOfferContent(base, null, null, null, false, null)).toEqual({ badge: 'Teste' })
})

test('formulário diferencia não incluir de herdar e salva seleção sem ativação automática', async () => {
  let saved: StudioHostingBenefits | undefined = disabled
  function Form() {
    const [value, setValue] = useState<StudioHostingBenefits | undefined>(disabled)
    return (
      <StudioHostingField
        id="test-hosting"
        offer
        value={value}
        onChange={(next) => {
          saved = next
          setValue(next)
        }}
      />
    )
  }
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  await act(async () => root!.render(<Form />))
  const select = container.querySelector('select')!
  expect(select.value).toBe('none')
  expect(container.querySelector('label')?.htmlFor).toBe('test-hosting')
  expect(select.getAttribute('aria-describedby')).toBe('test-hosting-help')
  expect(container.textContent).toContain('As compras anteriores mantêm os benefícios adquiridos.')
  await act(async () => {
    select.value = 'inherit'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(saved).toBeUndefined()
  await act(async () => {
    select.value = 'both'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(saved).toEqual({ version: 1, singlePlayer: true, multiplayer: true })
  await act(async () => {
    select.value = 'none'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(saved).toEqual(disabled)
})
