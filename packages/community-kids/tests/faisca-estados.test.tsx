import { afterEach, describe, expect, mock, test } from 'bun:test'
import {
  EsperaDaFaixa,
  NaoAbriuDaFaixa,
} from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'

let refreshes = 0
const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({
    refresh() {
      refreshes += 1
    },
  }),
}))
const { ESPERA_DEMORANDO_MS, FaiscaEspera, FaiscaNaoAbriu, FaiscaPedacoNaoVeio, FaiscaVazio } =
  await import('../src/components/kids/faisca/faisca-estados')
const { EstadosDaFaixaKids, FaixaDaAula } = await import(
  '../src/components/kids/faixa/estados-da-faixa-kids'
)
const { EmbeddedAppLoadingBody } = await import('../src/components/kids/embedded-app-loading')

afterEach(() => {
  cleanup()
  delete document.documentElement.dataset.szFaixaPlataforma
  refreshes = 0
})

const PADRAO = <p data-padrao>Carregando o Pinta…</p>

describe('a espera da Faísca', () => {
  // O Ouvir some sem voz no happy-dom: a presença dele é conferida no navegador.
  test('a figura da ferramenta, "Abrindo o Pinta" e os três pontinhos', () => {
    const view = render(<FaiscaEspera ferramenta="pinta" />)
    const espera = view.getByRole('status')
    expect(espera.getAttribute('aria-busy')).toBe('true')
    expect(espera.getAttribute('data-faisca-estado')).toBe('esperando')
    expect(view.getByText('Abrindo o Pinta')).toBeTruthy()
    expect(espera.querySelectorAll('.fx-pontos > span').length).toBe(3)
    expect(espera.querySelector('[data-tool-art]') !== null).toBe(true)
    // Sem reticências: três palavras.
    expect(espera.textContent?.includes('…')).toBe(false)
  })

  test('na aula, o Zappy falando no lugar da figura', () => {
    const view = render(<FaiscaEspera ferramenta="pinta" zappy />)
    const espera = view.getByRole('status')
    expect(espera.querySelector('[data-tool-art]') === null).toBe(true)
    expect(espera.querySelector('img[src*="speaking"]') !== null).toBe(true)
  })

  test('depois de 8 s diz que está demorando, com "Tentar de novo" e "Chamar um adulto"', () => {
    const relogios: Array<() => void> = []
    const original = window.setTimeout
    window.setTimeout = ((fn: () => void, ms?: number) => {
      if (ms === ESPERA_DEMORANDO_MS) relogios.push(fn)
      return 0
    }) as typeof window.setTimeout
    try {
      let tentativas = 0
      const view = render(
        <FaiscaEspera
          ferramenta="estudio"
          tentarDeNovo={() => {
            tentativas += 1
          }}
        />,
      )
      expect(view.queryByRole('button', { name: 'Tentar de novo' }) === null).toBe(true)
      act(() => {
        for (const relogio of relogios) relogio()
      })
      expect(view.getByRole('status').getAttribute('data-faisca-estado')).toBe('demorando')
      expect(view.getByText('Está demorando um pouco.')).toBeTruthy()
      // A espera continua por trás.
      expect(view.getByText('Abrindo o Estúdio')).toBeTruthy()
      fireEvent.click(view.getByRole('button', { name: 'Tentar de novo' }))
      expect(tentativas).toBe(1)
      expect(view.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
    } finally {
      window.setTimeout = original
    }
  })
})

describe('não abriu, um pedaço não veio e vazio', () => {
  test('não abriu: a frase, o que continua guardado, tentar de novo e chamar um adulto', () => {
    let tentativas = 0
    const view = render(
      <FaiscaNaoAbriu
        titulo="O Pinta não abriu"
        detalhe="Seus desenhos continuam guardados."
        tentarDeNovo={() => {
          tentativas += 1
        }}
      />,
    )
    expect(view.getByRole('alert')).toBeTruthy()
    expect(view.getByRole('heading', { name: 'O Pinta não abriu' })).toBeTruthy()
    expect(view.getByText('Seus desenhos continuam guardados.')).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: 'Tentar de novo' }))
    expect(tentativas).toBe(1)
    expect(view.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
  })

  test('um pedaço não veio: um botão de verdade que relê a página', () => {
    const view = render(<FaiscaPedacoNaoVeio titulo="Uma parte não veio agora." />)
    const botao = view.getByRole('button', { name: 'Tentar de novo' })
    expect(botao.className.includes('fx-botao')).toBe(true)
    fireEvent.click(botao)
    expect(refreshes).toBe(1)
    expect(view.container.querySelector('a') === null).toBe(true)
  })

  test('vazio: o Zappy, a frase e o próximo passo', () => {
    const view = render(
      <FaiscaVazio
        frase="Ainda não tem desenho aqui."
        acao={{ href: '/pinta', rotulo: 'Desenhar', ferramenta: 'pinta' }}
      />,
    )
    expect(view.getByRole('link', { name: 'Desenhar' }).getAttribute('href')).toBe('/pinta')
    expect(view.getByText('Ainda não tem desenho aqui.')).toBeTruthy()
  })

  test('a trilha vazia chama um adulto', () => {
    const view = render(<FaiscaVazio frase="Esta trilha ainda está vazia." adulto />)
    expect(view.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
  })
})

describe('os estados do member-shell escolhem pela faixa', () => {
  test('sem o provedor (o Família), a espera de sempre', () => {
    const view = render(<EsperaDaFaixa ferramenta="pinta" padrao={PADRAO} />)
    expect(view.container.querySelector('[data-padrao]') !== null).toBe(true)
  })

  test('com o provedor e a raiz sem faixa, a espera de sempre', () => {
    const view = render(
      <EstadosDaFaixaKids>
        <EsperaDaFaixa ferramenta="pinta" padrao={PADRAO} />
      </EstadosDaFaixaKids>,
    )
    expect(view.container.querySelector('[data-padrao]') !== null).toBe(true)
  })

  test('com a raiz na Faísca, a peça da Faísca; e ela acompanha a raiz', async () => {
    document.documentElement.dataset.szFaixaPlataforma = 'faisca'
    const view = render(
      <EstadosDaFaixaKids>
        <EsperaDaFaixa ferramenta="pinta" padrao={PADRAO} />
      </EstadosDaFaixaKids>,
    )
    expect(view.getByText('Abrindo o Pinta')).toBeTruthy()
    await act(async () => {
      document.documentElement.dataset.szFaixaPlataforma = 'explorador'
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(view.container.querySelector('[data-padrao]') !== null).toBe(true)
  })

  test('na aula vale a faixa da aula, não a da raiz', () => {
    document.documentElement.dataset.szFaixaPlataforma = 'explorador'
    const view = render(
      <EstadosDaFaixaKids>
        <FaixaDaAula visual="faisca">
          <NaoAbriuDaFaixa
            ferramenta="pinta"
            titulo="Seu desenho não abriu"
            detalhe="Ele continua guardado."
            tentarDeNovo={() => {}}
            padrao={PADRAO}
          />
        </FaixaDaAula>
      </EstadosDaFaixaKids>,
    )
    expect(view.getByRole('heading', { name: 'Seu desenho não abriu' })).toBeTruthy()
    expect(view.getByText('Ele continua guardado.')).toBeTruthy()
  })

  test('a falha do editor sem frase própria usa a da ferramenta', () => {
    document.documentElement.dataset.szFaixaPlataforma = 'faisca'
    const view = render(
      <EstadosDaFaixaKids>
        <NaoAbriuDaFaixa ferramenta="molda" tentarDeNovo={() => {}} padrao={PADRAO} />
      </EstadosDaFaixaKids>,
    )
    expect(view.getByRole('heading', { name: 'O Molda não abriu' })).toBeTruthy()
    expect(view.getByText('Suas criações continuam guardadas.')).toBeTruthy()
  })

  test('no servidor a espera da rota é a de sempre (a troca vem com a raiz marcada)', () => {
    const markup = renderToStaticMarkup(
      <EstadosDaFaixaKids>
        <EmbeddedAppLoadingBody label="Carregando o Pinta…" ferramenta="pinta" />
      </EstadosDaFaixaKids>,
    )
    expect(markup.includes('Carregando o Pinta…')).toBe(true)
    expect(markup.includes('Abrindo o Pinta')).toBe(false)
  })
})
