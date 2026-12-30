import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { fingirNavegacao } from './support/rota'

let caminho = '/mural-dos-criadores'
await fingirNavegacao({ usePathname: () => caminho })
const { ehPaginaAntiga, PaginaNaoAbriu, PaginaNaoExiste, SemInternet, VersaoNova } = await import(
  '../src/components/kids/moldura/estados-do-app'
)
const { FaixaDaAula } = await import('../src/components/kids/moldura/faixa')
const { lugarDoCaminho } = await import('../src/components/kids/moldura/lugares')
const { UsageGuard } = await import('../src/components/kids/usage-guard')

/** Os avisos nas sete faixas (canvas de cada faixa, página "Menu, festas e avisos", 24/12/2026). */

const originalFetch = globalThis.fetch
beforeEach(() => {
  sessionStorage.clear()
  caminho = '/mural-dos-criadores'
})
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
const responder = (handler: () => Response) => {
  globalThis.fetch = Object.assign(
    mock(async () => handler()),
    { preconnect: originalFetch.preconnect },
  )
}
const na = (faixa: AgeBand, tela: React.ReactNode) => <FaixaDaAula band={faixa}>{tela}</FaixaDaAula>

const TEMPO = {
  todaySeconds: 3600,
  limitMinutes: 60,
  remainingSeconds: 0,
  warn: false,
  blocked: true,
  counted: true,
}
const PERFIL = '11111111-1111-4111-8111-111111111111'

describe('o tempo de uso', () => {
  test.each([
    ['explorador', 'Tchau, até amanhã!'],
    ['construtor', 'Tchau, até amanhã!'],
    ['realizador', 'Até amanhã'],
  ] as const)('acabou em %s: de onde continua, e a saída não encerra a sessão', (faixa, botao) => {
    const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
    responder(() => Response.json(TEMPO))
    try {
      render(
        <UsageGuard
          initial={TEMPO}
          profileId={PERFIL}
          faixa={faixa}
          continua={{ titulo: 'O robô', detalhe: 'Aula 2 de 3', capa: null }}
        />,
      )
      const tela = within(screen.getByRole('alertdialog', { name: 'O tempo de hoje acabou' }))
      expect(tela.getByText('Aula 2 de 3')).toBeTruthy()
      fireEvent.click(tela.getByRole('button', { name: botao }))
      expect(assign).toHaveBeenCalledWith('/perfis')
    } finally {
      assign.mockRestore()
    }
  })

  test('na Faísca o fim troca de criança ou chama um adulto', () => {
    responder(() => Response.json(TEMPO))
    render(<UsageGuard initial={TEMPO} profileId={PERFIL} faixa="faisca" />)
    const tela = within(screen.getByRole('alertdialog', { name: 'Por hoje é só. Até amanhã!' }))
    expect(tela.getByRole('button', { name: 'Trocar de criança' })).toBeTruthy()
    expect(tela.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
  })

  test.each([
    ['faisca', 'dialog', 'Terminar o que estou fazendo'],
    ['explorador', 'alert', 'Certo'],
    ['realizador', 'alert', 'Certo'],
  ] as const)('o aviso em %s espera a resposta', async (faixa, papel, botao) => {
    const quase = { ...TEMPO, remainingSeconds: 290, blocked: false, warn: true }
    responder(() => Response.json(quase))
    render(<UsageGuard initial={quase} profileId={PERFIL} faixa={faixa} />)
    const aviso = await screen.findByRole(papel)
    expect(aviso.textContent).toContain('Faltam 5 minutos')
    expect(within(aviso).getByRole('img', { name: 'Faltam 5 minutos' }).children).toHaveLength(5)
    fireEvent.click(within(aviso).getByRole('button', { name: botao }))
    expect(screen.queryByText(/Faltam 5 minutos/) === null).toBe(true)
  })
})

describe('a página que não abriu', () => {
  test('o Explorador ouve o nome da parte; as outras faixas, a frase de todas', () => {
    const nome = (caminho: string) => lugarDoCaminho(caminho, 'explorador').nome
    expect(nome('/')).toBe('O Início')
    expect(nome('/estudio/abc')).toBe('O Estúdio')
    expect(nome('/estudioso')).toBe('Esta página')
    const titulos: Record<string, string | null | undefined> = {}
    for (const faixa of AGE_BANDS) {
      const tentar = mock(() => {})
      const { unmount } = render(na(faixa, <PaginaNaoAbriu tentarDeNovo={tentar} />))
      titulos[faixa] = screen.getByRole('heading', { level: 1 }).textContent
      fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
      expect(tentar).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('button', { name: 'Chamar um adulto' }) !== null).toBe(
        faixa === 'faisca',
      )
      unmount()
    }
    expect(titulos).toEqual({
      faisca: 'Esta tela não abriu',
      explorador: 'O Mural não abriu agora',
      construtor: 'Esta página não abriu agora',
      inventor: 'Esta página não abriu agora',
      arquiteto: 'Esta página não abriu agora',
      visionario: 'Esta página não abriu agora',
      realizador: 'Esta página não abriu agora',
    })
  })

  test('onde o celular fica sem o menu, o Voltar é a saída', () => {
    const volta = (endereco: string) => {
      caminho = endereco
      const { unmount } = render(na('faisca', <PaginaNaoAbriu tentarDeNovo={() => {}} />))
      const link = screen.queryByRole('link', { name: /^Voltar/ })
      const saida = link && `${link.getAttribute('aria-label')}: ${link.getAttribute('href')}`
      unmount()
      return saida
    }
    expect(volta('/meu-avatar')).toBe('Voltar para Meu espaço: /perfil')
    expect(volta('/quarto')).toBe('Voltar para Meu espaço: /perfil')
    expect(volta('/oficinas/aulas/abc')).toBe('Voltar para Oficinas: /oficinas')
    expect(volta('/cursos/sapo/aulas/abc')).toBe('Voltar para o curso: /cursos/sapo')
    expect(volta('/estudio/abc')).toBe('Voltar para Criar: /criar')
    // Nas outras páginas o menu continua na tela.
    expect(volta('/perfil')).toBeNull()
  })

  test('o endereço que não existe leva ao Início', () => {
    render(na('faisca', <PaginaNaoExiste />))
    expect(screen.getByRole('heading', { name: 'Aqui não tem nada' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ir para o Início' }).getAttribute('href')).toBe('/')
  })

  test('só o erro de uma publicação antiga pede para atualizar', () => {
    expect(ehPaginaAntiga({ name: 'ChunkLoadError', message: 'Loading chunk 12 failed.' })).toBe(
      true,
    )
    expect(ehPaginaAntiga({ name: 'Error', message: 'Failed to find Server Action "x".' })).toBe(
      true,
    )
    expect(ehPaginaAntiga({ name: 'TypeError', message: 'x is not a function' })).toBe(false)
    render(<VersaoNova />)
    const janela = within(screen.getByRole('dialog', { name: 'Chegou uma versão nova!' }))
    expect(janela.getAllByRole('button').map((botao) => botao.textContent)).toEqual(['Atualizar'])
  })
})

describe('sem internet', () => {
  const rede = (ligada: boolean) =>
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => ligada })
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'onLine')
  })
  const abrir = (faixa: AgeBand) =>
    render(na(faixa, <SemInternet>o que já estava aberto</SemInternet>))

  test.each(['explorador', 'construtor', 'realizador'] as const)('%s: a faixa amarela', (faixa) => {
    rede(false)
    abrir(faixa)
    expect(screen.getByRole('status').textContent).toContain(
      'Sem internet agoraPode continuar o que já está aberto.',
    )
    expect(screen.getByText('o que já estava aberto').hidden).toBe(false)
    rede(true)
    act(() => {
      window.dispatchEvent(new Event('online'))
    })
    expect(screen.queryByRole('status') === null).toBe(true)
  })

  test('na Faísca a página espera atrás do recado; dentro de uma ferramenta, não', () => {
    rede(false)
    abrir('faisca')
    expect(screen.getByRole('heading', { name: 'A internet sumiu' })).toBeTruthy()
    expect(screen.getByText('o que já estava aberto').hidden).toBe(true)
  })

  test.each(['/estudio/abc', '/meu-computador'])('Faísca pode continuar em %s sem rede', (rota) => {
    rede(false)
    caminho = rota
    abrir('faisca')
    expect(screen.getByText('o que já estava aberto').hidden).toBe(false)
    expect(screen.getByRole('status').textContent).toContain('Sem internet agora')
  })
})
