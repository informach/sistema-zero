import { expect, test } from 'bun:test'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { fireEvent, render } from '@testing-library/react'
import { ConfirmDialog } from './ConfirmDialog'

test('ao apagar um plano, a janela do Kids espera a gravação antes de deixar fechar', () => {
  let fechou = false
  const componente = (busy: boolean) => (
    <PecasDoKids>
      <ConfirmDialog
        open
        busy={busy}
        title="Apagar o plano?"
        body="Essa ação não tem volta."
        confirmLabel="Apagar"
        busyLabel="Apagando"
        onConfirm={() => {}}
        onClose={() => {
          fechou = true
        }}
      />
    </PecasDoKids>
  )
  const view = render(componente(true))
  const janela = view.getByRole('dialog', { name: 'Apagar o plano?' })
  expect(janela.classList.contains('kz-janela')).toBe(true)
  expect(view.getByRole('button', { name: 'Apagando' }).hasAttribute('disabled')).toBe(true)
  fireEvent.keyDown(janela, { key: 'Escape' })
  expect(fechou).toBe(false)
  view.rerender(componente(false))
  fireEvent.click(view.getByRole('button', { name: 'Cancelar' }))
  expect(fechou).toBe(true)
  view.unmount()
})
