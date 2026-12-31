import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { LoginForm } from '../src/app/(auth)/login/login-form'
import { LogoutButton } from '../src/components/community/logout-button'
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
