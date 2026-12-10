import { afterEach, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { cleanup, render } from '@testing-library/react'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { MobileTabbar } from '../src/components/kids/mobile-nav'

afterEach(cleanup)
test('atalho móvel do Arquipélago é preservado em todas as apresentações quando liberado', () => {
  for (const band of AGE_BANDS) {
    const view = render(
      <PathnameContext.Provider value="/">
        <MobileTabbar presentationBand={band} arquipelagoLiberado />
      </PathnameContext.Provider>,
    )
    expect(view.getByRole('link', { name: 'Arquipélago' }).getAttribute('href')).toBe(
      '/arquipelago',
    )
    cleanup()
  }
})
test('sem a liberação efetiva o menu móvel não oferece o jogo', () => {
  const view = render(
    <PathnameContext.Provider value="/">
      <MobileTabbar presentationBand="realizador" arquipelagoLiberado={false} />
    </PathnameContext.Provider>,
  )
  expect(view.queryByRole('link', { name: 'Arquipélago' })).toBeNull()
})
