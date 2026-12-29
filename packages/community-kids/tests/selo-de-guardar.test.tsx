import { afterEach, describe, expect, test } from 'bun:test'
import { SeloDeSalvarDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { act, cleanup, fireEvent, render } from '@testing-library/react'

/** Se o trabalho da aula está guardado: a mesma peça nas sete faixas. */
const { SeloDeGuardar, GUARDANDO_DEPOIS_MS } = await import(
  '../src/components/kids/moldura/selo-de-guardar'
)
const { EstadosDaFaixaKids } = await import('../src/components/kids/moldura/estados-da-faixa-kids')

afterEach(cleanup)

const PADRAO = <span data-padrao>Salvando na sua conta…</span>

describe('o selo de guardar da aula', () => {
  test('pelo provedor do Kids, toda faixa vê a peça do design system', () => {
    const view = render(
      <EstadosDaFaixaKids>
        <SeloDeSalvarDaFaixa estado="guardado" padrao={PADRAO} />
      </EstadosDaFaixaKids>,
    )
    expect(view.container.querySelector('[data-padrao]') === null).toBe(true)
    expect(view.container.textContent).toBe('Guardado')
  })

  test('"Guardando" só aparece se a gravação demorar', () => {
    const relogios: Array<() => void> = []
    const original = window.setTimeout
    window.setTimeout = ((fn: () => void, ms?: number) => {
      if (ms === GUARDANDO_DEPOIS_MS) relogios.push(fn)
      return 0
    }) as typeof window.setTimeout
    try {
      const view = render(<SeloDeGuardar estado="guardando" padrao={PADRAO} />)
      expect(view.container.textContent).toBe('')
      act(() => {
        for (const fn of relogios) fn()
      })
      expect(view.container.textContent).toBe('Guardando')
    } finally {
      window.setTimeout = original
    }
  })

  test('não guardou: diz o que fica na tela e o botão tenta de novo', async () => {
    let tentativas = 0
    const view = render(
      <SeloDeGuardar
        estado="nao-guardou"
        ferramenta="pinta"
        tentarDeNovo={() => {
          tentativas += 1
        }}
        padrao={PADRAO}
      />,
    )
    expect(view.getByRole('alert').textContent).toContain(
      'Não guardou agora. O desenho está aqui na tela.',
    )
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: 'Tentar de novo' }))
    })
    expect(tentativas).toBe(1)
  })

  test('não guardou sem como tentar: chama um adulto', () => {
    const view = render(<SeloDeGuardar estado="nao-guardou" padrao={PADRAO} />)
    expect(view.queryByRole('button', { name: 'Tentar de novo' }) === null).toBe(true)
    expect(view.getByText(/Chamar um adulto/) !== null).toBe(true)
  })

  test('a tela que precisa atualizar: "Nada se perde." e o botão Atualizar', async () => {
    let atualizou = false
    const view = render(
      <SeloDeGuardar
        estado="atualizar"
        atualizar={() => {
          atualizou = true
        }}
        padrao={PADRAO}
      />,
    )
    expect(view.getByRole('alert').textContent).toContain('Nada se perde.')
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: 'Atualizar' }))
    })
    expect(atualizou).toBe(true)
  })
})
