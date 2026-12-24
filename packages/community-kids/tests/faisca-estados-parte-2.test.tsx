import { afterEach, describe, expect, mock, test } from 'bun:test'
import { SeloDeSalvarDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { act, cleanup, fireEvent, render } from '@testing-library/react'

/**
 * Estados da Faísca, parte 2 (canvas de 16/12/2026): o selo de salvar da aula e os esqueletos das
 * páginas. As outras peças da parte 2 têm testes nos arquivos de cada tela (Recados em
 * `support-routing`, baú em `track-chest`, bibliotecas, ajuda e telas indisponíveis).
 */
let caminho = '/'
const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  usePathname: () => caminho,
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
}))
const { FaiscaSelo, SELO_GUARDANDO_DEPOIS_MS, fraseNaTela } = await import(
  '../src/components/kids/faisca/faisca-selo'
)
const { EsqueletoDaFaixa } = await import('../src/components/kids/faisca/faisca-esqueleto')
const { paginaDoEndereco } = await import('../src/lib/pagina-do-esqueleto')
const { EstadosDaFaixaKids } = await import('../src/components/kids/faixa/estados-da-faixa-kids')

afterEach(() => {
  cleanup()
  delete document.documentElement.dataset.szFaixaPlataforma
  caminho = '/'
})

const PILULA = <span data-padrao>Salvando na sua conta…</span>

describe('o selo de salvar da aula na Faísca', () => {
  test('"Guardado" em pílula grande, sem anunciar', () => {
    const view = render(<FaiscaSelo estado="guardado" padrao={PILULA} />)
    const selo = view.container.querySelector('[data-faisca-selo="guardado"]')
    expect(selo?.textContent).toBe('Guardado')
    expect(view.queryByRole('alert') === null).toBe(true)
    expect(view.queryByRole('status') === null).toBe(true)
  })

  test('"Guardando" só aparece se a gravação demorar', () => {
    const relogios: Array<() => void> = []
    const original = window.setTimeout
    window.setTimeout = ((fn: () => void, ms?: number) => {
      if (ms === SELO_GUARDANDO_DEPOIS_MS) relogios.push(fn)
      return 0
    }) as typeof window.setTimeout
    try {
      const view = render(<FaiscaSelo estado="guardando" padrao={PILULA} />)
      expect(view.container.textContent).toBe('')
      act(() => {
        for (const fn of relogios) fn()
      })
      expect(view.container.querySelector('[data-faisca-selo="guardando"]')?.textContent).toBe(
        'Guardando',
      )
    } finally {
      window.setTimeout = original
    }
  })

  test('não guardou: o cartão diz o que fica na tela e o botão tenta de novo', async () => {
    let tentativas = 0
    const view = render(
      <FaiscaSelo
        estado="nao-guardou"
        ferramenta="pinta"
        tentarDeNovo={() => {
          tentativas += 1
        }}
        padrao={PILULA}
      />,
    )
    const cartao = view.getByRole('alert')
    expect(cartao.getAttribute('data-faisca-selo')).toBe('nao-guardou')
    expect(view.getByText('Não guardou agora')).toBeTruthy()
    expect(view.getByText('O desenho está aqui na tela.')).toBeTruthy()
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: 'Tentar de novo' }))
    })
    expect(tentativas).toBe(1)
  })

  test('não guardou sem como tentar: chama um adulto', () => {
    const view = render(<FaiscaSelo estado="nao-guardou" ferramenta="studio" padrao={PILULA} />)
    expect(view.getByText('O jogo está aqui na tela.')).toBeTruthy()
    expect(view.queryByRole('button', { name: 'Tentar de novo' }) === null).toBe(true)
    expect(view.getByText(/Chamar um adulto/)).toBeTruthy()
  })

  test('a tela que precisa atualizar: "Nada se perde." e o botão Atualizar', async () => {
    let atualizou = false
    const view = render(
      <FaiscaSelo
        estado="atualizar"
        atualizar={() => {
          atualizou = true
        }}
        padrao={PILULA}
      />,
    )
    expect(view.getByText('Esta tela precisa atualizar')).toBeTruthy()
    expect(view.getByText('Nada se perde.')).toBeTruthy()
    await act(async () => {
      fireEvent.click(view.getByRole('button', { name: 'Atualizar' }))
    })
    expect(atualizou).toBe(true)
  })

  test('a frase do que fica na tela, por ferramenta', () => {
    expect(fraseNaTela('molda')).toBe('O modelo está aqui na tela.')
    expect(fraseNaTela('pensa')).toBe('O plano está aqui na tela.')
    expect(fraseNaTela(undefined)).toBe('O trabalho está aqui na tela.')
  })

  test('pelo provedor do Kids: a pílula de sempre fora da Faísca, o selo grande nela', () => {
    const fora = render(
      <EstadosDaFaixaKids>
        <SeloDeSalvarDaFaixa estado="guardado" padrao={PILULA} />
      </EstadosDaFaixaKids>,
    )
    expect(fora.container.querySelector('[data-padrao]') !== null).toBe(true)
    cleanup()
    document.documentElement.dataset.szFaixaPlataforma = 'faisca'
    const dentro = render(
      <EstadosDaFaixaKids>
        <SeloDeSalvarDaFaixa estado="guardado" padrao={PILULA} />
      </EstadosDaFaixaKids>,
    )
    expect(dentro.container.querySelector('[data-padrao]') === null).toBe(true)
    expect(dentro.container.querySelector('[data-faisca-selo="guardado"]') !== null).toBe(true)
  })
})

describe('os esqueletos da Faísca', () => {
  test('a página pelo endereço', () => {
    expect(paginaDoEndereco('/')).toBe('inicio')
    expect(paginaDoEndereco('/criar')).toBe('criar')
    expect(paginaDoEndereco('/trilhas/abc')).toBe('aprender')
    expect(paginaDoEndereco('/cursos/sapo')).toBe('curso')
    expect(paginaDoEndereco('/cursos/sapo/aulas/1')).toBe('aula')
    expect(paginaDoEndereco('/perfil')).toBe('meu-espaco')
    expect(paginaDoEndereco('/mural-dos-criadores')).toBe('mural')
    expect(paginaDoEndereco('/recados')).toBe('outra')
  })

  const PADRAO = <p data-padrao>esqueleto de sempre</p>

  test('sem faixa (servidor e primeira pintura) e nas outras faixas, o de sempre', () => {
    const sem = render(<EsqueletoDaFaixa padrao={PADRAO} />)
    expect(sem.container.querySelector('[data-padrao]') !== null).toBe(true)
    cleanup()
    document.documentElement.dataset.szFaixaPlataforma = 'construtor'
    const outra = render(<EsqueletoDaFaixa padrao={PADRAO} />)
    expect(outra.container.querySelector('[data-padrao]') !== null).toBe(true)
    cleanup()
    // O Explorador tem o dele (24/12/2026).
    document.documentElement.dataset.szFaixaPlataforma = 'explorador'
    const explorador = render(<EsqueletoDaFaixa padrao={PADRAO} />)
    expect(explorador.container.querySelector('[data-padrao]') === null).toBe(true)
    expect(explorador.container.querySelector('[data-explorador-esqueleto]') !== null).toBe(true)
  })

  test('na Faísca, o desenho da página com o título de verdade', () => {
    document.documentElement.dataset.szFaixaPlataforma = 'faisca'
    caminho = '/criar'
    const view = render(<EsqueletoDaFaixa padrao={PADRAO} />)
    expect(view.container.querySelector('[data-padrao]') === null).toBe(true)
    const esqueleto = view.container.querySelector('[data-faisca-esqueleto]')
    expect(esqueleto?.getAttribute('data-faisca-esqueleto')).toBe('criar')
    expect(esqueleto?.getAttribute('aria-busy')).toBe('true')
    expect(view.getByText('Criar')).toBeTruthy()
  })

  test('a página dada vence o endereço', () => {
    document.documentElement.dataset.szFaixaPlataforma = 'faisca'
    caminho = '/'
    const view = render(<EsqueletoDaFaixa pagina="mural" padrao={PADRAO} />)
    expect(
      view.container
        .querySelector('[data-faisca-esqueleto]')
        ?.getAttribute('data-faisca-esqueleto'),
    ).toBe('mural')
  })
})
