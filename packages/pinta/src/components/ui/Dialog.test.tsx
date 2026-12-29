import { describe, expect, it } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { Button } from './Button'
import { Dialog, handleDialogDocumentFocusIn, handleDialogDocumentKeyDown } from './Dialog'

describe('Dialog', () => {
  it('Escape fecha só o modal do topo e devolve o foco em duas etapas', () => {
    function NestedDialogs() {
      const [parentOpen, setParentOpen] = useState(false)
      const [childOpen, setChildOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setParentOpen(true)}>
            abrir pai
          </button>
          <Dialog open={parentOpen} onClose={() => setParentOpen(false)} title="modal pai">
            <button type="button" onClick={() => setChildOpen(true)}>
              abrir filho
            </button>
            <Dialog open={childOpen} onClose={() => setChildOpen(false)} title="modal filho">
              conteúdo filho
            </Dialog>
          </Dialog>
        </>
      )
    }

    render(<NestedDialogs />)
    const outerTrigger = screen.getByRole('button', { name: 'abrir pai' })
    outerTrigger.focus()
    fireEvent.click(outerTrigger)
    const childTrigger = screen.getByRole('button', { name: 'abrir filho' })
    childTrigger.focus()
    fireEvent.click(childTrigger)
    expect(screen.getByRole('dialog', { name: 'modal filho' })).toBeTruthy()

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('dialog', { name: 'modal filho' })).toBeNull()
    expect(screen.getByRole('dialog', { name: 'modal pai' })).toBeTruthy()
    expect(document.activeElement).toBe(childTrigger)

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'modal pai' })).toBeNull()
    expect(document.activeElement).toBe(outerTrigger)
  })

  it('tecla JÁ CONSUMIDA (defaultPrevented) não fecha o modal nem mexe no foco', () => {
    // O caso real: um Esc em captura cancela a captura de cor e reabre o Degradê;
    // o Dialog monta no microtask entre um listener e o outro e recebia o MESMO
    // keydown, fechando a janela que acabou de abrir.
    const card = document.createElement('div')
    const first = document.createElement('button')
    card.tabIndex = -1
    card.append(first)
    document.body.append(card)
    let closeCount = 0
    try {
      card.focus()
      const consumedEscape = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      })
      consumedEscape.preventDefault()
      handleDialogDocumentKeyDown(consumedEscape, card, () => {
        closeCount += 1
      })
      expect(closeCount).toBe(0)

      // Shift+Tab a partir do card cairia no ramo que foca o ÚLTIMO focável
      // (anti-vácuo: um Tab simples a partir do card já não move o foco).
      const tab = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      })
      tab.preventDefault()
      handleDialogDocumentKeyDown(tab, card, () => {
        closeCount += 1
      })
      expect(document.activeElement).toBe(card)

      // Anti-vácuo: o mesmo Esc, sem estar consumido, fecha.
      const fresh = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      handleDialogDocumentKeyDown(fresh, card, () => {
        closeCount += 1
      })
      expect(closeCount).toBe(1)
    } finally {
      card.remove()
    }
  })

  it('listeners do documento recuperam foco e mantêm Tab/Shift+Tab dentro do modal', () => {
    const background = document.createElement('button')
    const card = document.createElement('div')
    const first = document.createElement('button')
    const last = document.createElement('button')
    card.tabIndex = -1
    card.append(first, last)
    document.body.append(background, card)
    let closeCount = 0

    const onKeyDown = (event: KeyboardEvent): void => {
      handleDialogDocumentKeyDown(event, card, () => {
        closeCount += 1
      })
    }
    const onFocusIn = (event: FocusEvent): void => handleDialogDocumentFocusIn(event, card)
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('focusin', onFocusIn)

    try {
      background.focus()
      expect(document.activeElement).toBe(first)

      last.focus()
      const forward = new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      })
      last.dispatchEvent(forward)
      expect(forward.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(first)

      const backward = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      })
      first.dispatchEvent(backward)
      expect(backward.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(last)

      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      )
      expect(closeCount).toBe(1)
    } finally {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('focusin', onFocusIn)
      background.remove()
      card.remove()
    }
  })
})

for (const faixa of ['inventor', 'realizador'] as const) {
  it('janela, botão, atalhos e fechamento no Kids · ' + faixa, () => {
    let fechou = false
    const view = render(
      <PecasDoKids>
        <CreatorPresentationProvider value={creatorPedagogicalPresentation('pinta', faixa)}>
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
    expect(janela.hasAttribute('data-pinta-dialog')).toBe(true)
    expect(janela.classList.contains('kz-janela')).toBe(faixa === 'inventor')
    expect(view.getByRole('button', { name: 'Guardar' }).classList.contains('kz-botao')).toBe(
      faixa === 'inventor',
    )
    fireEvent.keyDown(janela, { key: 'Escape' })
    expect(fechou).toBe(true)
    view.unmount()
  })
}
