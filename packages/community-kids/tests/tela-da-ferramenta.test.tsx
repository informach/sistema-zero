import { afterEach, describe, expect, mock, test } from 'bun:test'
import {
  Ajuste,
  Ajustes,
  CampoDeLista,
  CoresDaFerramenta,
  DuasVersoes,
  Instrumento,
  Instrumentos,
  LadoDaFerramenta,
  LugarDaFerramenta,
  Pedaco,
  TelaDaFerramenta,
} from '@sistemazero/ui/kids'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Pencil } from 'lucide-react'

afterEach(cleanup)

describe('a tela de uma ferramenta', () => {
  test('a barra, o trabalho, a coluna e o rodapé, com a janela fora do que para', () => {
    render(
      <TelaDaFerramenta
        nome="Desenho"
        barra={<header>Barra</header>}
        rodape={<footer>Rodapé</footer>}
        janelas={<div>Janela</div>}
        parada
      >
        <Instrumentos rotulo="Instrumentos">
          <Instrumento nome="Lápis" cor="azul" desenho={<Pencil />} escolhido tecla="B" />
          <Instrumento nome="Balde" cor="verde" desenho={<Pencil />} escolhido={false} />
        </Instrumentos>
        <LadoDaFerramenta rotulo="Cores">
          <p>Coluna</p>
        </LadoDaFerramenta>
      </TelaDaFerramenta>,
    )
    const tela = document.querySelector('.kz-ferramenta') as HTMLElement
    expect(tela.getAttribute('aria-label')).toBe('Desenho')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Desenho')
    expect(tela.textContent).toContain('Rodapé')
    // A mesa parada não recebe toque; a barra e a janela aberta recebem.
    expect(screen.getByText('Coluna').closest('[inert]') !== null).toBe(true)
    expect(screen.getByText('Barra').closest('[inert]') === null).toBe(true)
    expect(screen.getByText('Janela').closest('[inert]') === null).toBe(true)
  })

  test('o instrumento diz a tecla e se é o escolhido; o ajuste sem palavra tem nome', () => {
    const girar = mock(() => {})
    render(
      <LugarDaFerramenta>
        <Instrumentos rotulo="Instrumentos" colunas={2}>
          <Instrumento nome="Lápis" cor="azul" desenho={<Pencil />} escolhido tecla="B" />
        </Instrumentos>
        <Ajustes nome="Como ela fica" escrito colunas={2}>
          <Ajuste nome="Girar" desenho={<Pencil />} onClick={girar} />
          <Ajuste nome="Médio" jeito="so-desenho" desenho={<Pencil />} escolhido />
        </Ajustes>
      </LugarDaFerramenta>,
    )
    const lapis = screen.getByRole('button', { name: 'Lápis' })
    expect(lapis.getAttribute('aria-pressed')).toBe('true')
    expect(lapis.querySelector('kbd')?.textContent).toBe('B')
    const grupo = within(screen.getByRole('group', { name: 'Como ela fica' }))
    expect(grupo.queryByText('Como ela fica') !== null).toBe(true)
    const medio = grupo.getByRole('button', { name: 'Médio' })
    expect(medio.textContent).toBe('')
    expect(medio.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(grupo.getByRole('button', { name: 'Girar' }))
    expect(girar).toHaveBeenCalledTimes(1)
  })

  test('as cores: uma escolhida, cada uma com o nome', () => {
    const cor = mock((_: string) => {})
    render(
      <CoresDaFerramenta
        nome="Cores"
        cores={[
          { id: 'azul', nome: 'Azul', hex: '#1b5cf3' },
          { id: 'verde', nome: 'Verde', hex: '#2fbf71' },
        ]}
        escolhida="verde"
        onCor={cor}
      />,
    )
    const cores = within(screen.getByRole('group', { name: 'Cores' }))
    expect(cores.getByRole('button', { name: 'Verde' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(cores.getByRole('button', { name: 'Azul' }))
    expect(cor.mock.calls).toEqual([['azul']])
  })

  test('o pedaço que abre: começa fechado e abre sozinho quando a ferramenta dele é chamada', () => {
    const tela = (chamado: string | null) => (
      <Pedaco nome="Medir" abre chamado={chamado} selo={<i>nova</i>}>
        <p>Régua</p>
      </Pedaco>
    )
    const { rerender } = render(tela(null))
    const dobra = screen.getByRole('region', { name: 'Medir' }).querySelector('details')
    expect(dobra?.open).toBe(false)
    rerender(tela('regua'))
    expect(dobra?.open).toBe(true)
  })

  test('o pedaço sempre à vista diz o nome, também quando ele não está escrito', () => {
    render(
      <>
        <Pedaco nome="Cores">
          <p>Um</p>
        </Pedaco>
        <Pedaco nome="Vista" escrito={false}>
          <p>Dois</p>
        </Pedaco>
      </>,
    )
    expect(screen.getByRole('region', { name: 'Cores' }).textContent).toBe('CoresUm')
    expect(screen.getByRole('region', { name: 'Vista' }).textContent).toBe('Dois')
  })

  test('os ajustes juntos são uma escolha só; a lista comprida tem nome e ajuda', () => {
    const trocar = mock((_: string) => {})
    render(
      <>
        <Ajustes nome="Tarefa" juntos>
          <Ajuste nome="Montar" escolhido />
          <Ajuste nome="Pintar" escolhido={false} />
        </Ajustes>
        <CampoDeLista
          rotulo="Peça"
          ajuda="A que vai mudar"
          onChange={(e) => trocar(e.target.value)}
        >
          <option value="a">Telhado</option>
          <option value="b">Porta</option>
        </CampoDeLista>
      </>,
    )
    const tarefa = screen.getByRole('group', { name: 'Tarefa' })
    expect(tarefa.hasAttribute('data-juntos')).toBe(true)
    expect(tarefa.hasAttribute('data-colunas')).toBe(false)
    const lista = screen.getByLabelText('Peça')
    fireEvent.change(lista, { target: { value: 'b' } })
    expect(trocar.mock.calls).toEqual([['b']])
    const nota = document.getElementById(lista.getAttribute('aria-describedby') ?? '')
    expect(nota?.textContent).toBe('A que vai mudar')
  })
})

test('as duas versões de uma criação: cada uma com o nome, qual é e o botão dela', () => {
  render(
    <DuasVersoes
      versoes={[
        { nome: 'Sapo 2', apoio: 'este, aberto aqui', foto: <i /> },
        { nome: 'Sapo', apoio: 'o outro', foto: <i />, acao: <button type="button">Ficar</button> },
      ]}
    />,
  )
  const [daqui, outro] = screen.getAllByRole('region')
  expect(daqui?.getAttribute('aria-label')).toBe('Sapo 2, este, aberto aqui')
  expect(within(outro as HTMLElement).getByRole('button', { name: 'Ficar' })).toBeTruthy()
})
