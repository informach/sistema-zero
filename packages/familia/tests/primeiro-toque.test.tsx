import { expect, test } from 'bun:test'
import { act } from '@testing-library/react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { LoginForm } from '../src/app/(auth)/login/login-form'
import { LogoutButton } from '../src/components/community/logout-button'
import { BotaoDeAbertura } from '../src/components/familia/botao-de-abertura'
import { Janela } from '../src/components/familia/criar/janela'
import { Expansor } from '../src/components/familia/expansor'

function html(node: React.ReactNode) {
  const raiz = document.createElement('div')
  raiz.innerHTML = renderToStaticMarkup(node)
  return raiz
}

test('o HTML inicial permite abrir os painéis e fechar o exemplo sem esperar pelo aplicativo', () => {
  const tela = html(
    <>
      <Expansor painel="itens" classe="sz-btn">
        Filtros
      </Expansor>
      <div id="itens">Meus cursos</div>
      <Janela imediata botao="Ver exemplo" classe="sz-btn" titulo="Pinta">
        Exemplo de desenho
      </Janela>
    </>,
  )
  expect(tela.querySelector('details > summary')?.getAttribute('aria-controls')).toBe('itens')
  const janela = tela.querySelector('dialog[popover]')
  expect(janela?.textContent).toContain('Exemplo de desenho')
  for (const acao of ['show', 'hide']) {
    const botao = tela.querySelector(`button[popovertargetaction="${acao}"]`)
    expect(botao?.getAttribute('popovertarget')).toBe(janela?.id)
  }
})

test('sem o JavaScript, a troca de modo preserva a volta e não envia os campos de acesso', () => {
  const tela = html(
    <LoginForm
      curso
      senha
      pedido="referencia"
      next="/bilhete"
      emailInicial="exemplo@teste.invalid"
    />,
  )
  const link = tela.querySelector('a[href*="modo=codigo"]')
  const query = new URL(link?.getAttribute('href') ?? '', 'https://teste.invalid').searchParams
  expect([...query.entries()]).toEqual([
    ['modo', 'codigo'],
    ['next', '/bilhete'],
    ['pedido', 'referencia'],
  ])
  expect(tela.querySelector('form fieldset[disabled] button[type="submit"]')).toBeTruthy()
  expect(html(<LogoutButton />).querySelector('button')?.disabled).toBe(true)
})

test('ao hidratar, só abre o painel da criança escolhida e respeita o cancelamento', async () => {
  for (const cancelar of [false, true]) {
    const abertos: string[] = []
    const tela = (
      <>
        {['Lia', 'Téo'].map((nome) => (
          <BotaoDeAbertura
            key={nome}
            aviso={`Preparando para ${nome}…`}
            onAbrir={() => abertos.push(nome)}
          >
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
      expect(abertos).toEqual(cancelar ? [] : ['Téo'])
    } finally {
      await act(async () => root.unmount())
    }
  }
})
