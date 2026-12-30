import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { NaoAbriuDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { fingirNavegacao } from './support/rota'

let caminho = '/'
const refresh = mock(() => {})
await fingirNavegacao({
  usePathname: () => caminho,
  useRouter: () => ({ refresh, push() {}, replace() {}, prefetch() {} }),
})
const {
  AjudaNaoVeio,
  AtividadeNaoAbriu,
  FerramentaNaoAbriu,
  MapaNaoAbriu,
  MeuComputadorNaoAbriu,
  NaoAbriu,
} = await import('../src/components/kids/moldura/nao-abriu')
const { EstadosDaFaixaKids } = await import('../src/components/kids/moldura/estados-da-faixa-kids')
const { PlatformSupports } = await import('../src/components/kids/platform-supports')
const { FaixaDaAula } = await import('../src/components/kids/moldura/faixa')

beforeEach(() => {
  refresh.mockClear()
  caminho = '/'
})
afterEach(cleanup)

const naFaixa = (band: AgeBand, tela: ReactNode) =>
  render(
    <PlatformSupports viewerId="ana" band={band} readOnly>
      {tela}
    </PlatformSupports>,
  )
const link = (name: string) => screen.queryByRole('link', { name })?.getAttribute('href') ?? null
const adulto = () => screen.queryByRole('button', { name: 'Chamar um adulto' }) !== null

describe('não abriu: o que houve, o que continua guardado e o que fazer', () => {
  test('anuncia na hora e tenta de novo com a releitura de quem chamou', () => {
    const tentar = mock(() => {})
    naFaixa(
      'construtor',
      <NaoAbriu titulo="As bibliotecas não vieram agora" tentarDeNovo={tentar} />,
    )
    expect(screen.getByRole('alert').textContent).toContain('O que você fez continua guardado.')
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(tentar).toHaveBeenCalledTimes(1)
    expect(refresh).not.toHaveBeenCalled()
  })

  test('sem releitura própria, relê a página no servidor', () => {
    naFaixa('construtor', <NaoAbriu titulo="Uma parte não veio agora" />)
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  test('a ferramenta: o alto da página fica, e a outra saída é a da faixa', () => {
    caminho = '/pinta'
    for (const band of AGE_BANDS) {
      naFaixa(band, <FerramentaNaoAbriu ferramenta="pinta" />)
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Pinta')
      expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('O Pinta não abriu agora')
      expect(screen.getByRole('alert').textContent).toContain('Seus desenhos continuam guardados.')
      expect(screen.getByLabelText('Voltar para Criar').getAttribute('href')).toBe('/criar')
      const crianca = band === 'faisca' || band === 'explorador'
      expect(adulto()).toBe(crianca)
      expect(screen.queryByText('Voltar para Criar') !== null).toBe(!crianca)
      cleanup()
    }
  })

  test('Meu Computador sem faixa oferece nova leitura e a saída de cada idade', () => {
    caminho = '/meu-computador'
    for (const band of AGE_BANDS) {
      naFaixa(band, <MeuComputadorNaoAbriu />)
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Meu Computador')
      expect(screen.getByRole('alert').textContent).toContain(
        'Não conseguimos conferir a sua faixa.',
      )
      fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
      expect(refresh).toHaveBeenCalledTimes(1)
      refresh.mockClear()
      const pequena = band === 'faisca' || band === 'explorador'
      expect(adulto()).toBe(pequena)
      expect(screen.queryByText('Voltar para Criar') !== null).toBe(!pequena)
      cleanup()
    }
  })

  test('o Sonora fala das músicas, no feminino', () => {
    caminho = '/sonora'
    naFaixa('construtor', <FerramentaNaoAbriu ferramenta="sonora" />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('O Sonora não abriu agora')
    expect(screen.getByRole('alert').textContent).toContain('Suas músicas continuam guardadas.')
  })

  test('a página de dentro da ferramenta também diz de qual ela é', () => {
    caminho = '/estudio/pro/abc'
    naFaixa('arquiteto', <FerramentaNaoAbriu ferramenta="estudio" />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Estúdio')
    expect(screen.getByLabelText('Voltar para Criar').getAttribute('href')).toBe('/criar')
  })

  test('a ajuda: a Faísca chama um adulto, o Explorador fala com a equipe', () => {
    caminho = '/como-fazer'
    naFaixa('faisca', <AjudaNaoVeio />)
    expect(adulto()).toBe(true)
    cleanup()
    naFaixa('explorador', <AjudaNaoVeio />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Me ajuda')
    expect(link('Falar com a equipe')).toBe('/recados')
    expect(adulto()).toBe(false)
    cleanup()
    naFaixa('inventor', <AjudaNaoVeio />)
    expect(link('Falar com a equipe')).toBe(null)
    expect(adulto()).toBe(false)
  })

  test('o mapa volta para a trilha de onde a pessoa veio', () => {
    naFaixa('construtor', <MapaNaoAbriu voltar="/trilhas/t1" tentarDeNovo={() => {}} />)
    expect(link('Voltar para a trilha')).toBe('/trilhas/t1')
    cleanup()
    naFaixa('construtor', <MapaNaoAbriu voltar="/bibliotecas" tentarDeNovo={() => {}} />)
    expect(link('Voltar para Aprender')).toBe('/trilhas')
  })

  test('a atividade volta ao mapa em todas as faixas e diz o motivo do serviço', () => {
    const volta = { href: '/trilhas/t1/biblioteca/b1', label: 'Voltar ao mapa' }
    for (const band of AGE_BANDS) {
      naFaixa(band, <AtividadeNaoAbriu motivo={null} volta={volta} tentarDeNovo={() => {}} />)
      expect(link('Voltar ao mapa')).toBe(volta.href)
      expect(adulto()).toBe(false)
      cleanup()
    }
    naFaixa(
      'explorador',
      <AtividadeNaoAbriu motivo="Sem conexão." volta={null} tentarDeNovo={() => {}} />,
    )
    expect(screen.getByRole('alert').textContent).toContain('Sem conexão. O que você já fez')
    expect(adulto()).toBe(true)
  })
})

describe('o editor ou o bloco da aula que não abriu', () => {
  test('na aula vale a faixa da aula e a frase do bloco, sem sair para Criar', () => {
    caminho = '/cursos/c1/aulas/a1'
    document.documentElement.dataset.szFaixaPlataforma = 'explorador'
    render(
      <EstadosDaFaixaKids>
        <FaixaDaAula band="inventor">
          <NaoAbriuDaFaixa
            ferramenta="pinta"
            titulo="Seu desenho não abriu"
            detalhe="Ele continua guardado."
            tentarDeNovo={() => {}}
            padrao={<p data-padrao />}
          />
        </FaixaDaAula>
      </EstadosDaFaixaKids>,
    )
    delete document.documentElement.dataset.szFaixaPlataforma
    expect(screen.getByRole('heading', { name: 'Seu desenho não abriu' })).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toContain('Ele continua guardado.')
    expect(link('Voltar para Criar')).toBe(null)
    expect(adulto()).toBe(false)
  })

  test('sem frase própria, usa a da ferramenta e volta para Criar', () => {
    caminho = '/molda'
    render(
      <EstadosDaFaixaKids>
        <FaixaDaAula band="construtor">
          <NaoAbriuDaFaixa ferramenta="molda" tentarDeNovo={() => {}} padrao={null} />
        </FaixaDaAula>
      </EstadosDaFaixaKids>,
    )
    expect(screen.getByRole('heading', { name: 'O Molda não abriu agora' })).toBeTruthy()
    expect(link('Voltar para Criar')).toBe('/criar')
  })
})

test('a Faísca pode chamar um adulto e voltar ao aviso do personagem', async () => {
  const sair = mock(() => {})
  const tentar = mock(() => {})
  naFaixa(
    'faisca',
    <EstadosDaFaixaKids>
      <NaoAbriuDaFaixa
        titulo="O personagem não abriu"
        detalhe="Ele está guardado."
        aoFecharJanela={sair}
        tentarDeNovo={tentar}
        padrao={null}
      />
    </EstadosDaFaixaKids>,
  )
  const aviso = screen.getByRole('dialog', { name: 'O personagem não abriu' })
  fireEvent.click(screen.getByRole('button', { name: 'Chamar um adulto' }))
  expect(screen.getByRole('dialog', { name: 'Chame um adulto' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
  await screen.findByRole('button', { name: 'Tentar de novo' })
  expect(sair).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(tentar).toHaveBeenCalledTimes(1)
  expect(sair).not.toHaveBeenCalled()
  fireEvent.click(within(aviso).getByRole('button', { name: 'Fechar' }))
  expect(sair).toHaveBeenCalledTimes(1)
})
