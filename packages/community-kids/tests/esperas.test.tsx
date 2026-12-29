import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import {
  EsperaDaFaixa,
  type MomentoDaEspera,
  RetomarAula,
} from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { fingirNavegacao } from './support/rota'

let caminho = '/'
await fingirNavegacao({
  usePathname: () => caminho,
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
})
const { EstadoDoMapa } = await import('../src/components/kids/bibliotecas/estado-do-mapa')
const { EsperaKids } = await import('../src/components/kids/moldura/esperas')
const { EstadosDaFaixaKids } = await import('../src/components/kids/moldura/estados-da-faixa-kids')
const { FaixaDaAula } = await import('../src/components/kids/moldura/faixa')
const { PaginaChegando } = await import('../src/components/kids/moldura/pagina-chegando')
const { PlatformSupports } = await import('../src/components/kids/platform-supports')
const { EmbeddedAppLoadingBody } = await import('../src/components/kids/embedded-app-loading')

const naFaixa = (band: AgeBand | null, tela: ReactNode) => (
  <EstadosDaFaixaKids>
    <FaixaDaAula band={band}>{tela}</FaixaDaAula>
  </EstadosDaFaixaKids>
)
const estado = () => screen.getByRole('status').getAttribute('data-espera')
const temBotao = (name: string) => screen.queryByRole('button', { name }) !== null

/** Guarda os relógios de 8 segundos, para o teste decidir quando eles tocam. */
const relogios: Array<{ tocar: () => void; ms: number }> = []
const relogioDeVerdade = window.setTimeout
beforeEach(() => {
  caminho = '/'
  relogios.length = 0
  window.setTimeout = ((fn: () => void, ms = 0) => {
    if (ms < 1000) return relogioDeVerdade(fn, ms)
    relogios.push({ tocar: fn, ms })
    return 0
  }) as typeof window.setTimeout
})
afterEach(() => {
  cleanup()
  window.setTimeout = relogioDeVerdade
})
const demorar = () =>
  act(() => {
    for (const { tocar } of relogios.splice(0)) tocar()
  })

describe('a espera das sete faixas', () => {
  // O Ouvir some sem voz no happy-dom: a presença dele é conferida no navegador.
  test('a mesma cena em todas: o Zappy, o desenho do que abre e a frase sem reticências', () => {
    const momentos: MomentoDaEspera[] = ['estudio', 'pinta', 'molda', 'pensa', 'atividade', 'livro']
    for (const band of AGE_BANDS)
      for (const momento of momentos) {
        render(naFaixa(band, <EsperaDaFaixa ferramenta={momento} />))
        const espera = screen.getByRole('status')
        expect(espera.getAttribute('aria-busy')).toBe('true')
        expect(estado()).toBe('esperando')
        expect(espera.querySelector('.kz-figura') !== null).toBe(true)
        expect(espera.querySelector('.kz-espera__figura svg') !== null).toBe(true)
        expect(espera.textContent?.includes('…')).toBe(false)
        cleanup()
      }
  })

  test('sem desenho próprio, o ladrilho do lugar; com a capa do jogo, a capa', () => {
    render(naFaixa('explorador', <EsperaDaFaixa ferramenta="mapa" />))
    expect(screen.getByRole('status').querySelector('.kz-ladrilho') !== null).toBe(true)
    cleanup()
    render(naFaixa('explorador', <EsperaDaFaixa ferramenta="jogo" capa="/capa.webp" />))
    expect(screen.getByRole('status').querySelector('img[src="/capa.webp"]') !== null).toBe(true)
  })

  test('do Arquiteto em diante, uma frase explica o que está acontecendo', () => {
    render(naFaixa('inventor', <EsperaDaFaixa ferramenta="jogo" />))
    expect(screen.queryByText('A primeira vez pode levar alguns segundos.') === null).toBe(true)
    cleanup()
    render(naFaixa('arquiteto', <EsperaDaFaixa ferramenta="jogo" />))
    expect(screen.queryByText('A primeira vez pode levar alguns segundos.') !== null).toBe(true)
  })

  test('depois de 8 s, até o Explorador dá para tentar de novo e chamar um adulto', () => {
    const tentar = mock(() => {})
    render(naFaixa('explorador', <EsperaKids ferramenta="estudio" tentarDeNovo={tentar} />))
    expect(temBotao('Tentar de novo')).toBe(false)
    demorar()
    expect(estado()).toBe('demorando')
    expect(screen.getByText('Está demorando um pouco')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(tentar).toHaveBeenCalledTimes(1)
    expect(temBotao('Chamar um adulto')).toBe(true)
  })

  test('a espera do jogo reinicia o relógio e deixa voltar ao mapa local', () => {
    const voltar = mock(() => {})
    const cena = (vez: number) =>
      naFaixa(
        'construtor',
        <EsperaKids
          key={vez}
          ferramenta="jogo"
          novaTentativa={vez > 0}
          cor="verde"
          capa="/ilustra/fin-feira.webp"
          aoVoltar={voltar}
        />,
      )
    const { rerender } = render(cena(0))
    demorar()
    expect(estado()).toBe('demorando')
    rerender(cena(1))
    expect(estado()).toBe('esperando')
    expect(relogios.some(({ ms }) => ms === 8000)).toBe(true)
    demorar()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(voltar).toHaveBeenCalledTimes(1)
  })

  test('depois de 8 s, do Construtor em diante a saída é Voltar', () => {
    for (const band of ['construtor', 'inventor', 'visionario'] as const) {
      render(naFaixa(band, <EsperaDaFaixa />))
      demorar()
      expect(temBotao('Voltar')).toBe(true)
      expect(temBotao('Chamar um adulto')).toBe(false)
      cleanup()
    }
  })

  test('uma espera logo depois da outra é uma só: não pisca e o relógio não recomeça', () => {
    const rota = render(naFaixa('construtor', <EsperaDaFaixa ferramenta="pinta" />))
    expect(screen.getByRole('status').hasAttribute('data-ja-vista')).toBe(false)
    render(naFaixa('construtor', <EsperaDaFaixa ferramenta="molda" />))
    rota.unmount()
    expect(screen.getByRole('status').hasAttribute('data-ja-vista')).toBe(true)
    expect(relogios.every(({ ms }) => ms <= 8000)).toBe(true)
  })

  test('dentro de um bloco, a cena baixa; ao lado do que já está na tela, só a linha', () => {
    render(naFaixa('faisca', <EsperaDaFaixa ferramenta="quarto" lugar="parte" />))
    expect(screen.getByRole('status').classList.contains('kz-espera--dentro')).toBe(true)
    cleanup()
    render(naFaixa('faisca', <EsperaDaFaixa ferramenta="confere" lugar="linha" />))
    expect(estado()).toBe('curta')
    expect(screen.getByText('Estou conferindo o seu jogo')).toBeTruthy()
  })

  test('sem o provedor (o Família), a espera que ele já tinha', () => {
    render(<EsperaDaFaixa ferramenta="pinta" padrao={<p>Carregando o Pinta…</p>} />)
    expect(screen.getByText('Carregando o Pinta…')).toBeTruthy()
  })

  test('na abertura do Pinta, mantém a galeria e a volta durante a demora', () => {
    for (const band of AGE_BANDS) {
      render(
        <PlatformSupports viewerId="ana" band={band} readOnly>
          {naFaixa(band, <EmbeddedAppLoadingBody label="Carregando o Pinta…" ferramenta="pinta" />)}
        </PlatformSupports>,
      )
      const alto = screen.getByRole('heading', { level: 1 })
      expect(alto.textContent).toBe(band === 'faisca' ? 'Criar' : 'Meus desenhos')
      expect(screen.getByRole('status').querySelector('.kz-ladrilho') !== null).toBe(
        band !== 'faisca',
      )
      expect(screen.getByRole('link').getAttribute('href')).toBe('/criar')
      demorar()
      expect(estado()).toBe('demorando')
      expect(screen.getByRole('heading', { level: 1 })).toBe(alto)
      expect(temBotao('Tentar de novo')).toBe(true)
      cleanup()
    }
  })

  test('no servidor a espera da rota já é a cena', () => {
    const markup = renderToStaticMarkup(
      naFaixa(null, <EmbeddedAppLoadingBody label="Carregando o Pinta…" ferramenta="pinta" />),
    )
    expect(markup.includes('Abrindo o Pinta')).toBe(true)
    expect(markup.includes('Carregando o Pinta…')).toBe(false)
  })
})

describe('a aula achando onde a pessoa parou', () => {
  const retomada = (band: AgeBand, estado: 'lendo' | 'falhou') =>
    naFaixa(
      band,
      <RetomarAula
        estado={estado}
        aula="A estrela brilhante"
        conteudos={['video', 'studio', 'quiz']}
        voltar="/cursos/c1"
        tentarDeNovo={() => {}}
      />,
    )

  test('uma figura por parte da aula, e a saída da aula já funciona', () => {
    render(retomada('explorador', 'lendo'))
    expect(screen.getByText('Achando onde você parou')).toBeTruthy()
    expect(document.querySelectorAll('.kz-espera__partes > span').length).toBe(3)
    expect(screen.getByRole('link', { name: 'Sair da aula' }).getAttribute('href')).toBe(
      '/cursos/c1',
    )
  })

  test('a falha diz que está guardado e volta para o curso do Construtor em diante', () => {
    render(retomada('explorador', 'falhou'))
    expect(screen.getByRole('alert').textContent).toContain('Não achei onde você parou')
    expect(temBotao('Chamar um adulto')).toBe(true)
    cleanup()
    render(retomada('realizador', 'falhou'))
    const volta = screen.getByRole('link', { name: 'Voltar para o curso' })
    expect(volta.getAttribute('href')).toBe('/cursos/c1')
  })
})

describe('a página chegando', () => {
  const chegar = (endereco: string, band: AgeBand) => {
    caminho = endereco
    return render(
      <PlatformSupports viewerId="ana" band={band} readOnly>
        {naFaixa(band, <PaginaChegando />)}
      </PlatformSupports>,
    )
  }

  test('o Mural já reserva a segunda linha do cabeçalho', () => {
    chegar('/mural-dos-criadores', 'inventor')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Mural')
    expect(screen.getByText('Jogue, comente e mostre o que você criou.')).toBeTruthy()
  })

  test('o título é o do menu da faixa, e o Voltar já funciona', () => {
    chegar('/criar', 'explorador')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Criar')
    expect(screen.getByText('Abrindo o Criar')).toBeTruthy()
    cleanup()
    chegar('/quarto', 'explorador')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Meu quarto')
    expect(screen.getByRole('link', { name: 'Voltar para Meu espaço' })).toBeTruthy()
  })

  test('onde só a página sabe o título, a espera vem sem ele', () => {
    chegar('/cursos/sapo', 'inventor')
    expect(screen.queryByRole('heading', { level: 1 }) === null).toBe(true)
    expect(screen.getByText('Abrindo o curso')).toBeTruthy()
  })

  test('a aula chega com a mesma cena que acha onde a pessoa parou', () => {
    chegar('/cursos/sapo/aulas/1', 'faisca')
    expect(screen.getByText('Achando onde você parou')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Sair da aula' }).getAttribute('href')).toBe(
      '/cursos/sapo',
    )
  })
})

describe('moldura enquanto o mapa abre', () => {
  const voltar = { href: '/trilhas/jogos', label: 'Voltar para a trilha' }
  for (const faixa of AGE_BANDS) {
    const dados = { faixa, voltar, nivel: 'basico', titulo: 'Mapa de atividades' } as const
    test(`${faixa} mantém a saída, o mar da matéria e o aviso de demora`, () => {
      const { container } = render(naFaixa(faixa, <EstadoDoMapa {...dados} materia="matematica" />))
      expect(container.querySelector('.kz-mar')?.getAttribute('data-materia')).toBe('matematica')
      expect(screen.getByRole('status').textContent).toContain('Abrindo o mapa')
      expect(container.querySelector('a')?.getAttribute('href')).toBe(voltar.href)
      demorar()
      expect(container.textContent).toContain('Suas estrelas estão guardadas.')
      expect(temBotao('Tentar de novo')).toBe(true)
      expect(container.querySelectorAll('a[href="/trilhas/jogos"]')).toHaveLength(2)
    })
    test(`${faixa} pode repetir a leitura do mapa depois de uma falha`, () => {
      const tentar = mock(() => {})
      const { container } = render(
        naFaixa(faixa, <EstadoDoMapa {...dados} materia="computacao" falha={tentar} />),
      )
      expect(container.querySelector('.kz-mar')?.getAttribute('data-materia')).toBe('computacao')
      expect(container.textContent).toContain('O mapa não abriu agora')
      fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
      expect(tentar).toHaveBeenCalledTimes(1)
    })
  }
})

test('a espera do editor identifica o projeto, permite voltar e não lê o nome em voz alta', () => {
  const voltar = mock(() => {})
  render(
    naFaixa(
      'construtor',
      <EsperaDaFaixa ferramenta="estudio" projeto={{ nome: 'Chuva de pedras', voltar }} />,
    ),
  )
  expect(screen.getByRole('heading', { name: 'Chuva de pedras' })).toBeTruthy()
  const status = screen.getByRole('status')
  expect(status.textContent).toContain('Abrindo o Estúdio')
  expect(status.textContent).not.toContain('Chuva de pedras')
  fireEvent.click(screen.getByRole('button', { name: 'Voltar para Meus jogos' }))
  expect(voltar).toHaveBeenCalledTimes(1)
})
