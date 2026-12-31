import { expect, test } from 'bun:test'
import { BotaoDeAbertura, useInterativo } from '@sistemazero/member-shell/components/kids'
import { act } from '@testing-library/react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'

test('ao carregar, abre só a opção pedida uma vez e respeita o cancelamento', async () => {
  for (const cancelar of [false, true]) {
    const abertos: string[] = []
    const tela = (
      <>
        {['Conta', 'Apoios'].map((nome) => (
          <BotaoDeAbertura key={nome} onAbrir={() => abertos.push(nome)}>
            {nome}
          </BotaoDeAbertura>
        ))}
      </>
    )
    const raiz = document.createElement('div')
    raiz.innerHTML = renderToString(tela)
    const paineis = raiz.querySelectorAll<HTMLElement>('[popover]')
    const botoes = raiz.querySelectorAll('button[popovertargetaction="show"]')
    expect(paineis.length).toBe(2)
    expect(paineis[0]?.id).not.toBe(paineis[1]?.id)
    expect(botoes[1]?.getAttribute('popovertarget')).toBe(paineis[1]?.id)
    // O DOM de teste não implementa a abertura nativa. Simulamos o estado que
    // o navegador entrega ao React depois do toque e, opcionalmente, de Cancelar.
    let aberto = !cancelar
    for (const painel of paineis) {
      const matches = painel.matches.bind(painel)
      painel.matches = (seletor) =>
        seletor === ':popover-open' ? painel === paineis[1] && aberto : matches(seletor)
      painel.hidePopover = () => {
        aberto = false
      }
    }
    let root!: Root
    await act(async () => {
      root = hydrateRoot(raiz, tela)
    })
    try {
      expect(aberto).toBe(false)
      expect(abertos).toEqual(cancelar ? [] : ['Apoios'])
    } finally {
      await act(async () => root.unmount())
    }
  }
})

test('uma ação de gravação só fica disponível com a tela pronta', async () => {
  function Salvar() {
    return (
      <button type="button" disabled={!useInterativo()}>
        Salvar
      </button>
    )
  }
  const raiz = document.createElement('div')
  raiz.innerHTML = renderToStaticMarkup(<Salvar />)
  expect(raiz.querySelector('button')?.disabled).toBe(true)
  expect(raiz.querySelector('[popovertarget]')).toBeNull()
  let root!: Root
  await act(async () => {
    root = hydrateRoot(raiz, <Salvar />)
  })
  try {
    expect(raiz.querySelector('button')?.disabled).toBe(false)
  } finally {
    await act(async () => root.unmount())
  }
})
