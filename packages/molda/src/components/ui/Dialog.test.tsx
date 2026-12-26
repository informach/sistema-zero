import { afterEach, expect, test } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { cleanup, fireEvent, render, within } from '@testing-library/react'
import { Button } from './Button'
import { Dialog } from './Dialog'

afterEach(cleanup)

test('Tab wraps from the final disclosure summary and Shift+Tab returns to it', () => {
  const view = render(
    <Dialog open title="Cópia" onClose={() => {}}>
      <details>
        <summary>Movimentos nesta cópia</summary>
        <p>Acenar</p>
      </details>
    </Dialog>,
  )
  const close = within(view.container).getByRole('button'),
    summary = view.container.querySelector('summary')!
  summary.focus()
  fireEvent.keyDown(summary, { key: 'Tab' })
  expect(document.activeElement === close).toBe(true)
  fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
  expect(document.activeElement === summary).toBe(true)
})

test('closed details hide descendant controls from the trap, including nested disclosures', () => {
  const view = render(
    <Dialog open title="Cópia" onClose={() => {}}>
      <details>
        <summary>Movimentos</summary>
        <button type="button">Usar movimento</button>
        <details open>
          <summary>Mais informações</summary>
          <button type="button">Ajuda</button>
        </details>
      </details>
    </Dialog>,
  )
  const close = within(view.container).getByRole('button', { name: 'Fechar' }),
    outer = view.container.querySelector('details')!,
    summary = outer.querySelector('summary')!,
    help = within(view.container).getByText('Ajuda')
  close.focus()
  fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
  expect(document.activeElement === summary).toBe(true)
  outer.open = true
  close.focus()
  fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
  expect(document.activeElement === help).toBe(true)
  fireEvent.keyDown(help, { key: 'Tab' })
  expect(document.activeElement === close).toBe(true)
})

for (const faixa of ['inventor', 'realizador'] as const) {
  test('janela, botão, atalhos e fechamento no Kids · ' + faixa, () => {
    let fechou = false
    const view = render(
      <PecasDoKids>
        <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', faixa)}>
          <Dialog
            open
            title="Mudar o nome"
            onClose={() => {
              fechou = true
            }}
          >
            <Button variant="primary">Guardar</Button>
          </Dialog>
        </CreatorPresentationProvider>
      </PecasDoKids>,
    )
    const janela = view.getByRole('dialog', { name: 'Mudar o nome' })
    expect(janela.hasAttribute('data-molda-dialog')).toBe(true)
    expect(janela.classList.contains('kz-janela')).toBe(faixa === 'inventor')
    expect(view.getByRole('button', { name: 'Guardar' }).classList.contains('kz-botao')).toBe(
      faixa === 'inventor',
    )
    fireEvent.keyDown(janela, { key: 'Escape' })
    expect(fechou).toBe(true)
    view.unmount()
  })
}
