import { afterEach, describe, expect, mock, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { FALHOU } from '../src/lib/home-data'
import type { ProfileView } from '../src/lib/types'
import { guardaDoTheo, PEDIDO, paginaDoTheo, THEO } from './fixtures/crianca-pagina'

// O roteador da prova: o registro de módulos do Bun é um só e outros arquivos trocam o
// `next/navigation`; este também troca, com o `refresh` que conta as releituras.
let refreshes = 0
mock.module('next/navigation', () => ({
  ...navigation,
  usePathname: () => `/minha-familia/crianca/${THEO}`,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({
    back() {},
    forward() {},
    push() {},
    replace() {},
    prefetch() {},
    refresh: () => {
      refreshes += 1
    },
  }),
}))
const { CriancaPaginaView } = await import('../src/components/familia/crianca/crianca-pagina')

/**
 * A página da criança (Mesa da família, lote 3): o cabeçalho, as quatro abas e cada aba com o que
 * o servidor leu. Quem acompanha sem todas as permissões vê só o que a guarda alcança; leitura
 * que falhou diz "Não deu para ler agora", nunca zero.
 */
const originalFetch = globalThis.fetch
type Chamada = { url: string; method: string; body: unknown }
function install(handler: (chamada: Chamada) => Response = () => Response.json({})) {
  const chamadas: Chamada[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const chamada = {
        url: String(input),
        method: init?.method ?? 'GET',
        body: init?.body ? JSON.parse(String(init.body)) : null,
      }
      chamadas.push(chamada)
      return handler(chamada)
    },
    { preconnect: originalFetch.preconnect },
  )
  return chamadas
}
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const abas = () =>
  within(screen.getByRole('navigation', { name: 'Partes da página de Theo' }))
    .getAllByRole('link')
    .map((link) => ({
      texto: link.textContent,
      href: link.getAttribute('href'),
      atual: link.getAttribute('aria-current') === 'page',
    }))

describe('o cabeçalho e as abas', () => {
  test('o caminho, a faixa, a próxima faixa e as quatro abas com o número das autorizações', () => {
    install()
    render(<CriancaPaginaView pagina={paginaDoTheo()} />)
    const caminho = screen.getByRole('navigation', { name: 'Caminho' })
    expect(within(caminho).getByRole('link', { name: 'Minha família' }).getAttribute('href')).toBe(
      '/minha-familia/criancas',
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Theo' })).toBeTruthy()
    expect(screen.getByText(/Passa para a faixa Construtor/)).toBeTruthy()
    expect(abas()).toEqual([
      { texto: 'Semana', href: `/minha-familia/crianca/${THEO}`, atual: true },
      { texto: 'Criações', href: `/minha-familia/crianca/${THEO}?aba=criacoes`, atual: false },
      {
        texto: 'Permissões1 esperando sua decisão',
        href: `/minha-familia/crianca/${THEO}?aba=autorizacoes`,
        atual: false,
      },
      { texto: 'Perfil', href: `/minha-familia/crianca/${THEO}?aba=perfil`, atual: false },
    ])
    expect(screen.getByRole('button', { name: /Abrir o Kids de Theo/ })).toBeTruthy()
  })

  test('quem só acompanha (sem decidir nem organizar) vê a Semana e o Perfil', () => {
    install()
    render(
      <CriancaPaginaView
        pagina={paginaDoTheo({ guarda: guardaDoTheo('companion', ['read_progress']) })}
      />,
    )
    expect(abas().map((aba) => aba.texto)).toEqual(['Semana', 'Criações', 'Perfil'])
    expect(screen.getByText(/Você acompanha como responsável/)).toBeTruthy()
    // Sem decidir: nem os pedidos do Mural nem o limite do dia.
    expect(screen.queryByText('Pedidos do Mural') === null).toBe(true)
  })

  test('quem só organiza abre direto em Limites e aparelhos, só com os aparelhos', () => {
    install()
    render(
      <CriancaPaginaView
        pagina={paginaDoTheo({ guarda: guardaDoTheo('companion', ['organize_activities']) })}
      />,
    )
    expect(abas().map((aba) => [aba.texto, aba.atual])).toEqual([
      ['LimitesLimites e aparelhos', true],
      ['Perfil', false],
    ])
    expect(screen.getByRole('heading', { name: 'Aparelhos' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Tempo por dia' }) === null).toBe(true)
    expect(screen.queryByRole('heading', { name: 'No Arquipélago' }) === null).toBe(true)
    expect(screen.getByText(/ficam com quem decide pela criança/)).toBeTruthy()
  })

  test('perfil antigo sem data: o aviso leva à aba Perfil', () => {
    install()
    const pagina = paginaDoTheo()
    render(
      <CriancaPaginaView
        pagina={{
          ...pagina,
          origem: {
            kind: 'legado',
            profile: { ...(pagina.origem.profile as ProfileView), birthDate: null },
          },
        }}
      />,
    )
    expect(screen.getByRole('link', { name: 'Informar a data' }).getAttribute('href')).toBe(
      `/minha-familia/crianca/${THEO}?aba=perfil`,
    )
  })
})

describe('a aba Semana', () => {
  test('o que contou, praticou, jogos, testes, para conversar, trilha, tempo e total', () => {
    install()
    render(<CriancaPaginaView pagina={paginaDoTheo()} />)
    expect(screen.getByRole('heading', { name: 'O que contou nas aulas' })).toBeTruthy()
    expect(screen.getByText('“Troquei a cor da chave porque ninguém achava ela.”')).toBeTruthy()
    expect(screen.getByText('falado')).toBeTruthy()
    expect(screen.getByText('Desenhou na aula.')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Desenho de Theo · O primeiro achado' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Praticou nesta semana' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Jogos publicados nesta semana' })).toBeTruthy()
    expect(screen.getAllByText('Esconde-esconde no jardim', { selector: 'b' }).length).toBe(2)
    expect(screen.getByText('A porta não abria com a chave', { selector: 'td' })).toBeTruthy()
    expect(screen.getAllByText('Se confirmou').length).toBeGreaterThan(0)
    expect(screen.getByText('Que ideia você quis colocar neste jogo?')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Tempo nesta semana' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'No total' })).toBeTruthy()
    expect(screen.getByText(/Últimos 7 dias · de 9 a 15 de dezembro/)).toBeTruthy()
    // O pedido do Mural espera em "Precisa de você".
    expect(screen.getByRole('heading', { name: 'Pedidos do Mural' })).toBeTruthy()
  })

  test('o link de "Precisa de você" abre o pedido do Mural no diálogo', () => {
    install()
    render(<CriancaPaginaView pagina={paginaDoTheo({ pedido: PEDIDO })} />)
    const dialog = screen.getByRole('dialog', {
      name: 'Theo quer mostrar um jogo no Mural dos Criadores',
    })
    expect(dialog.textContent).toContain('Theo Veloz')
  })

  test('a semana que falhou não vira zero, e o "Tentar de novo" relê a página', () => {
    install()
    const pagina = paginaDoTheo()
    const semana = pagina.semana
    if (!semana) throw new Error('semana ausente')
    render(
      <CriancaPaginaView
        pagina={{
          ...pagina,
          semana: { ...semana, painel: FALHOU, notas: FALHOU, uso: FALHOU },
        }}
      />,
    )
    expect(screen.getByText(/A semana de Theo não carregou/)).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Praticou nesta semana' }) === null).toBe(true)
    expect(screen.queryByRole('heading', { name: 'No total' }) === null).toBe(true)
    expect(screen.getAllByText('Não deu para ler agora').length).toBeGreaterThan(1)
    const antes = refreshes
    fireEvent.click(screen.getAllByRole('button', { name: 'Tentar de novo' })[0] as HTMLElement)
    expect(refreshes).toBe(antes + 1)
  })

  test('com escola: o filtro Em casa | Na escola e a parte da escola no lugar da semana', () => {
    install(() => Response.json({ threads: [] }))
    const escola = { enrollments: [] } as never
    const { unmount } = render(<CriancaPaginaView pagina={paginaDoTheo({ escola })} />)
    const filtro = screen.getByRole('navigation', { name: 'Onde Theo praticou' })
    expect(
      within(filtro)
        .getAllByRole('link')
        .map((link) => [
          link.textContent,
          link.getAttribute('href'),
          link.getAttribute('aria-current'),
        ]),
    ).toEqual([
      ['Em casa', `/minha-familia/crianca/${THEO}`, 'page'],
      ['Na escola', `/minha-familia/crianca/${THEO}?onde=escola`, null],
    ])
    expect(
      screen.getByText(/junta o que Theo faz em casa e as aulas feitas no tablet/),
    ).toBeTruthy()
    unmount()
    render(<CriancaPaginaView pagina={paginaDoTheo({ escola, onde: 'escola' })} />)
    expect(screen.queryByRole('heading', { name: 'O que contou nas aulas' }) === null).toBe(true)
  })
})

describe('a aba Limites e aparelhos', () => {
  test('perfil pendente explica a ativação sem oferecer entrada ou autorização', () => {
    const chamadas = install()
    const pagina = paginaDoTheo({ aba: 'limites' })
    render(
      <CriancaPaginaView pagina={{ ...pagina, crianca: { ...pagina.crianca, pendente: true } }} />,
    )
    expect(screen.getByRole('link', { name: 'Pedir ajuda com a ativação' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Abrir o Kids/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Autorizar aparelho' })).toBeNull()
    expect(screen.queryByText(/Não deu para ler agora/)).toBeNull()
    expect(chamadas).toEqual([])
  })

  test('tempo por dia, aparelhos, No Arquipélago e as chaves, sem ler de novo no navegador', () => {
    const chamadas = install()
    render(<CriancaPaginaView pagina={paginaDoTheo({ aba: 'limites' })} />)
    expect(screen.getByRole('heading', { name: 'Tempo por dia' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '1 h 30' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('heading', { name: 'Aparelhos' })).toBeTruthy()
    expect(screen.getByRole('cell', { name: /Notebook da sala/ })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'No Arquipélago' })).toBeTruthy()
    expect(screen.getByRole('switch', { name: /Visitas de Sofia/ })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Conversas e participação' })).toBeTruthy()
    expect(chamadas).toEqual([])
  })

  test('No Arquipélago grava as três escolhas desta criança com o perfil', async () => {
    const chamadas = install((chamada) => Response.json(chamada.body ?? {}))
    render(<CriancaPaginaView pagina={paginaDoTheo({ aba: 'limites' })} />)
    const fotos = screen.getByRole('switch', { name: /Fotos no Clube/ })
    fireEvent.click(fotos)
    await waitFor(() => expect(chamadas.length).toBe(1))
    expect(chamadas[0]).toEqual({
      url: '/api/familia/arquipelago/permissoes',
      method: 'PUT',
      body: {
        visitasDeIrmaos: true,
        visitasDeOutrasCriancas: false,
        fotosNoClube: true,
        perfilId: THEO,
      },
    })
    expect(fotos.getAttribute('aria-checked')).toBe('true')
  })

  test('No Arquipélago que não gravou volta atrás e avisa', async () => {
    install(() => Response.json({}, { status: 503 }))
    render(<CriancaPaginaView pagina={paginaDoTheo({ aba: 'limites' })} />)
    const outras = screen.getByRole('switch', { name: /Visitas de outras crianças/ })
    fireEvent.click(outras)
    expect((await screen.findByRole('alert')).textContent).toContain('A escolha de antes')
    expect(outras.getAttribute('aria-checked')).toBe('false')
  })

  test('com o serviço que ainda não grava por criança, a escolha é da família e a tela diz', async () => {
    const chamadas = install((chamada) => Response.json(chamada.body ?? {}))
    const pagina = paginaDoTheo({ aba: 'limites' })
    const limites = pagina.limites
    if (limites?.arquipelago?.state !== 'ok') throw new Error('arquipélago ausente')
    render(
      <CriancaPaginaView
        pagina={{
          ...pagina,
          limites: {
            ...limites,
            arquipelago: {
              state: 'ok',
              value: { ...limites.arquipelago.value, porCrianca: false },
            },
          },
        }}
      />,
    )
    expect(screen.getByText(/valem para todas as crianças da família/)).toBeTruthy()
    fireEvent.click(screen.getByRole('switch', { name: /Fotos no Clube/ }))
    await waitFor(() => expect(chamadas.length).toBe(1))
    expect(chamadas[0]?.body).toEqual({
      visitasDeIrmaos: true,
      visitasDeOutrasCriancas: false,
      fotosNoClube: true,
    })
  })

  test('jogo fechado e leitura que falhou não inventam escolhas', () => {
    install()
    const pagina = paginaDoTheo({ aba: 'limites' })
    const limites = pagina.limites
    if (!limites) throw new Error('limites ausentes')
    const fechado = render(
      <CriancaPaginaView
        pagina={{ ...pagina, limites: { ...limites, arquipelago: { state: 'fechado' } } }}
      />,
    )
    expect(screen.getByText(/ainda não abriu para a sua família/)).toBeTruthy()
    expect(screen.queryByRole('switch', { name: /Fotos no Clube/ }) === null).toBe(true)
    fechado.unmount()
    render(
      <CriancaPaginaView
        pagina={{ ...pagina, limites: { ...limites, arquipelago: FALHOU, aparelhos: FALHOU } }}
      />,
    )
    expect(screen.getByText('As visitas e as fotos continuam como estavam.')).toBeTruthy()
    expect(screen.getByText(/Os aparelhos autorizados continuam entrando/)).toBeTruthy()
  })
})

describe('a aba Autorizações', () => {
  test('"Precisa de você" com o antes e o agora, a lista e quem vê o quê', () => {
    install()
    render(<CriancaPaginaView pagina={paginaDoTheo({ aba: 'autorizacoes' })} />)
    expect(
      screen.getByRole('heading', { name: 'Publicar no Mural dos Criadores mudou' }),
    ).toBeTruthy()
    expect(screen.getAllByText('Aguardando sua decisão').length).toBeGreaterThan(0)
    // O parágrafo que entrou na versão nova vem em negrito, com "(novo)" para o leitor de tela.
    const novo = screen.getByText('Cada jogo passa antes pelo seu pedido de aprovação.', {
      selector: 'b',
    })
    expect(novo.textContent).toContain('(novo)')
    expect(screen.getByRole('heading', { name: 'Tudo o que Theo pode fazer' })).toBeTruthy()
    expect(screen.getByText('Decisão de outro responsável', { exact: false })).toBeTruthy()
    const quem = screen.getByRole('heading', { name: 'Quem vê o quê' }).closest('section')
    expect(quem?.textContent).toContain('Rafael')
    expect(quem?.textContent).toContain('Não decide autorizações.')
    expect(quem?.textContent).toContain('Hoje não entra na área de Theo')
  })

  test('os filtros mostram só as linhas daquele estado', () => {
    install()
    render(<CriancaPaginaView pagina={paginaDoTheo({ aba: 'autorizacoes' })} />)
    const grupo = screen.getByRole('group', { name: 'Mostrar' })
    const botoes = within(grupo).getAllByRole('button')
    expect(botoes.length).toBeGreaterThan(1)
    const lista = () =>
      screen
        .getByRole('heading', { name: 'Tudo o que Theo pode fazer' })
        .closest('section')
        ?.querySelectorAll('li').length ?? 0
    const todas = lista()
    fireEvent.click(botoes[1] as HTMLElement)
    expect(botoes[1]?.getAttribute('aria-pressed')).toBe('true')
    expect(lista() < todas).toBe(true)
  })

  test('"Ler e decidir" abre o cartão da autorização num diálogo e relê ao fechar', async () => {
    const chamadas = install(() => Response.json({}, { status: 503 }))
    render(<CriancaPaginaView pagina={paginaDoTheo({ aba: 'autorizacoes' })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ler e decidir' }))
    expect(screen.getByRole('dialog', { name: 'Publicar no Mural dos Criadores' })).toBeTruthy()
    const fechar = screen.getAllByRole('button', { name: 'Fechar' })
    fireEvent.click(fechar[0] as HTMLElement)
    await waitFor(() =>
      expect(chamadas.some((chamada) => chamada.url.endsWith('/consents/overview'))).toBe(true),
    )
    // A releitura que falhou mantém a lista que já estava na tela.
    expect(screen.getByRole('heading', { name: 'Tudo o que Theo pode fazer' })).toBeTruthy()
  })

  test('a lista que não deu para ler oferece ler de novo, sem fingir lista vazia', async () => {
    const pagina = paginaDoTheo({ aba: 'autorizacoes' })
    const autorizacoes = pagina.autorizacoes
    if (!autorizacoes) throw new Error('autorizações ausentes')
    const chamadas = install(() => Response.json({}, { status: 503 }))
    render(
      <CriancaPaginaView
        pagina={{ ...pagina, autorizacoes: { ...autorizacoes, visao: FALHOU } }}
      />,
    )
    expect(screen.getByText('As autorizações continuam como estavam.')).toBeTruthy()
    expect(screen.queryByText('Nenhuma autorização para decidir agora.') === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await waitFor(() => expect(chamadas.length).toBe(1))
  })
})

describe('a aba Perfil', () => {
  test('os dados, a faixa com as vizinhas, a escola e a vaga', () => {
    install(() => Response.json({}, { status: 404 }))
    render(<CriancaPaginaView pagina={paginaDoTheo({ aba: 'perfil' })} />)
    expect(screen.getByRole('heading', { name: 'Dados de Theo' })).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: /Por que Theo está na faixa Explorador/ }),
    ).toBeTruthy()
    const faixas = screen.getByRole('list', { name: 'Faixas' })
    expect(within(faixas).getAllByRole('listitem').length).toBe(3)
    expect(screen.getByText(/passa para a faixa/)).toBeTruthy()
    expect(screen.getByText('Sem escola ligada')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Tenho um bilhete: usar o código' }).getAttribute('href'),
    ).toBe('/bilhete')
    expect(screen.getByRole('link', { name: /Consultar acessos/ }).getAttribute('href')).toBe(
      `/minha-familia/crianca/${THEO}/acessos`,
    )
  })

  test('quem só acompanha vê o próprio acompanhamento, sem editar nem excluir', () => {
    install()
    render(
      <CriancaPaginaView
        pagina={paginaDoTheo({
          aba: 'perfil',
          guarda: guardaDoTheo('companion', ['read_progress', 'communicate']),
        })}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Seu acompanhamento' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Consultar acessos/ }) === null).toBe(true)
    expect(screen.queryByText(/Quer só parar por um tempo/) === null).toBe(true)
  })
})

describe('a aba Criações (16/12/2026)', () => {
  test('as criações do Pinta e do Molda, os envios esperando e o tamanho da folha', async () => {
    const chamadas = install((chamada) =>
      chamada.method === 'PUT'
        ? Response.json({ controls: { pintaPaperSize: 'grande' } })
        : chamada.method === 'DELETE'
          ? Response.json({ id: '20000000-0000-4000-8000-000000000001', canceled: true })
          : Response.json({}),
    )
    render(<CriancaPaginaView pagina={paginaDoTheo({ aba: 'criacoes' })} />)
    expect(screen.getByRole('heading', { name: 'Desenhos do Pinta' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Criações do Molda' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Baixar imagem' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Baixar modelo 3D' })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Baixar arquivo' })).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'Trazer arquivo para a criança' })).toBeTruthy()
    expect(screen.getByText('nave.pinta.json')).toBeTruthy()
    // Cancelar o envio que espera.
    fireEvent.click(screen.getByRole('button', { name: /Cancelar o envio de nave.pinta.json/ }))
    await waitFor(() => expect(screen.queryByText('nave.pinta.json') === null).toBe(true))
    // O tamanho da folha grava pelas chaves dos pais.
    fireEvent.click(screen.getByRole('button', { name: /Grande/ }))
    await waitFor(() => expect(chamadas.some((chamada) => chamada.method === 'PUT')).toBe(true))
    const put = chamadas.find((chamada) => chamada.method === 'PUT')
    expect(put?.url).toBe(`/api/familia/children/${THEO}/controls`)
    expect(put?.body).toEqual({ pintaPaperSize: 'grande' })
  })

  test('quem só acompanha baixa, mas não manda arquivo nem muda a folha', () => {
    install()
    render(
      <CriancaPaginaView
        pagina={paginaDoTheo({
          aba: 'criacoes',
          guarda: guardaDoTheo('companion', ['read_progress']),
        })}
      />,
    )
    expect(screen.getByRole('button', { name: 'Baixar imagem' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Trazer arquivo para a criança' }) === null).toBe(
      true,
    )
    expect(screen.queryByRole('heading', { name: 'Tamanho da folha nova' }) === null).toBe(true)
    expect(screen.getByText(/ficam com quem decide pela criança/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Tirar da galeria' })).toBeNull()
    // Os jogos do Estúdio aparecem, sem os botões de quem decide.
    expect(screen.getByRole('heading', { name: 'Jogos do Estúdio' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Mudar o nome' }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: /Trazer de volta/ }) === null).toBe(true)
  })

  test('voltar à aba só consulta cada galeria uma vez e sair cancela a espera', async () => {
    const chamadas = install()
    const tela = render(<CriancaPaginaView pagina={paginaDoTheo({ aba: 'criacoes' })} />)
    const leituras = () => chamadas.filter((c) => c.url.endsWith('/studio-games'))
    expect(leituras()).toHaveLength(0)
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('focus'))
    window.dispatchEvent(new Event('online'))
    await waitFor(() => expect(leituras()).toHaveLength(1))
    window.dispatchEvent(new Event('focus'))
    tela.unmount()
    await new Promise((resolver) => setTimeout(resolver, 150))
    expect(leituras()).toHaveLength(1)
  })

  test('retirar requer confirmação e usa a data do servidor para a recuperação', async () => {
    const chamadas = install(() =>
      Response.json({
        id: 'nave-1',
        removed: {
          id: 'nave-1',
          name: 'Nave',
          thumb: null,
          removedAt: '2026-12-18T12:00:00.000Z',
          expiresAt: '2027-01-17T12:00:00.000Z',
        },
      }),
    )
    render(<CriancaPaginaView pagina={paginaDoTheo({ aba: 'criacoes' })} />)
    const clicar = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
    clicar('Tirar da galeria')
    expect(screen.getByText(/pedido de mudança de nome também será cancelado/)).toBeTruthy()
    clicar('Cancelar')
    expect(chamadas.some((c) => c.url.endsWith('/remove'))).toBe(false)
    clicar('Tirar da galeria')
    clicar('Sim, tirar da galeria')
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: 'Trazer de volta' })).toHaveLength(2),
    )
    expect(
      chamadas.filter(
        (c) =>
          c.method === 'POST' &&
          c.url === `/api/familia/children/${THEO}/studio-games/nave-1/remove`,
      ),
    ).toHaveLength(1)
    expect(screen.queryByText('Nome novo esperando: Nave do Theo')).toBeNull()
  })
  test('os jogos do Estúdio: o nome novo espera a criança e o tirado volta (18/12/2026)', async () => {
    const chamadas = install((chamada) =>
      chamada.url.endsWith('/restore')
        ? Response.json({ id: 'praia-1', restored: true })
        : Response.json({ id: 'nave-1', pendingName: 'Foguete' }),
    )
    render(<CriancaPaginaView pagina={paginaDoTheo({ aba: 'criacoes' })} />)
    expect(screen.getByRole('heading', { name: 'Jogos do Estúdio' })).toBeTruthy()
    expect(screen.getByText('Nome novo esperando: Nave do Theo')).toBeTruthy()
    expect(screen.getByText(/Pode voltar até/)).toBeTruthy()
    // Mudar o nome: o pedido leva o nome, e a etiqueta troca.
    fireEvent.click(screen.getByRole('button', { name: 'Mudar o nome' }))
    fireEvent.change(screen.getByLabelText('Nome novo'), { target: { value: 'Foguete' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar o nome' }))
    await waitFor(() =>
      expect(screen.queryByText('Nome novo esperando: Foguete') !== null).toBe(true),
    )
    const put = chamadas.find((chamada) => chamada.method === 'PUT')
    expect(put?.url).toBe(`/api/familia/children/${THEO}/studio-games/nave-1/name`)
    expect(put?.body).toEqual({ name: 'Foguete' })
    // Trazer de volta: o jogo sai dos tirados e volta para a lista.
    fireEvent.click(screen.getByRole('button', { name: /Trazer de volta/ }))
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Jogos tirados' }) === null).toBe(true),
    )
    expect(screen.getByText('Zappy na praia')).toBeTruthy()
    expect(
      chamadas.some(
        (chamada) =>
          chamada.method === 'POST' &&
          chamada.url === `/api/familia/children/${THEO}/studio-games/praia-1/restore`,
      ),
    ).toBe(true)
  })

  test('os desenhos do Pinta (19/12/2026): o tirado sai do baixar e o nome segue o Pinta', async () => {
    const chamadas = install(() => Response.json({ id: 'gato-1', pendingName: 'gatao-laranja' }))
    const pagina = paginaDoTheo({ aba: 'criacoes' })
    if (pagina.criacoes)
      pagina.criacoes = {
        ...pagina.criacoes,
        pinta: {
          state: 'ok',
          value: {
            profileId: THEO,
            tool: 'pinta',
            items: [
              ...(pagina.criacoes.pinta.state === 'ok' ? pagina.criacoes.pinta.value.items : []),
              {
                id: 'praia-2',
                name: 'praia',
                kind: 'vector',
                updatedAt: '2026-12-15T12:00:00.000Z',
                bytes: 900,
                formatVersion: 1,
                thumb: null,
              },
            ],
          },
        },
        pintaGaleria: {
          state: 'ok',
          value: {
            profileId: THEO,
            items: [
              {
                id: 'gato-1',
                name: 'gato',
                updatedAt: '2026-12-15T12:00:00.000Z',
                thumb: null,
                pendingName: null,
              },
            ],
            removed: [
              {
                id: 'praia-2',
                name: 'praia',
                thumb: null,
                removedAt: '2026-12-18T12:00:00.000Z',
                expiresAt: '2027-01-17T12:00:00.000Z',
              },
            ],
          },
        },
      }
    render(<CriancaPaginaView pagina={pagina} />)
    expect(screen.getByRole('heading', { name: 'Desenhos tirados' })).toBeTruthy()
    expect(screen.getAllByText('gato')).toHaveLength(1)
    expect(screen.getByText('gato').closest('li')?.textContent).toContain('Baixar imagem')
    expect(screen.getByText('gato').closest('li')?.textContent).toContain('Mudar o nome')
    // O tirado não aparece no "baixar": uma imagem só (a do gato).
    expect(screen.getAllByRole('button', { name: 'Baixar imagem' })).toHaveLength(1)
    const galeria = within(screen.getByRole('list', { name: 'Desenhos do Pinta' }))
    fireEvent.click(galeria.getByRole('button', { name: 'Mudar o nome' }))
    fireEvent.change(galeria.getByLabelText('Nome novo'), { target: { value: 'Gatão Laranja' } })
    expect(galeria.getByText('Fica assim no Pinta: gatao-laranja')).toBeTruthy()
    fireEvent.click(galeria.getByRole('button', { name: 'Guardar o nome' }))
    await waitFor(() =>
      expect(screen.queryByText('Nome novo esperando: gatao-laranja') !== null).toBe(true),
    )
    const put = chamadas.find((chamada) => chamada.method === 'PUT')
    expect(put?.url).toBe(`/api/familia/children/${THEO}/pinta-drawings/gato-1/name`)
  })
  test('os modelos do Molda (19/12/2026): o nome segue o Molda', async () => {
    const chamadas = install(() => Response.json({ id: 'nave-1', pendingName: 'nave-azul' }))
    const pagina = paginaDoTheo({ aba: 'criacoes' })
    if (pagina.criacoes)
      pagina.criacoes = {
        ...pagina.criacoes,
        moldaGaleria: {
          state: 'ok',
          value: {
            profileId: THEO,
            items: [
              {
                id: 'nave-1',
                name: 'nave',
                updatedAt: '2026-12-15T12:00:00.000Z',
                thumb: null,
                pendingName: null,
              },
            ],
            removed: [],
          },
        },
      }
    render(<CriancaPaginaView pagina={pagina} />)
    const galeria = within(screen.getByRole('list', { name: 'Criações do Molda' }))
    fireEvent.click(galeria.getByRole('button', { name: 'Mudar o nome' }))
    fireEvent.change(galeria.getByLabelText('Nome novo'), { target: { value: 'Nave Azul' } })
    expect(galeria.getByText('Fica assim no Molda: nave-azul')).toBeTruthy()
    fireEvent.click(galeria.getByRole('button', { name: 'Guardar o nome' }))
    await waitFor(() =>
      expect(screen.queryByText('Nome novo esperando: nave-azul') !== null).toBe(true),
    )
    const put = chamadas.find((chamada) => chamada.method === 'PUT')
    expect(put?.url).toBe(`/api/familia/children/${THEO}/molda-models/nave-1/name`)
  })

  test('as ideias do Pensa (19/12/2026): baixar, as tiradas e como o Pensa ajuda', async () => {
    const chamadas = install(() => Response.json({}, { status: 503 }))
    const pagina = paginaDoTheo({ aba: 'criacoes' })
    const IDEIA = '00000000-0000-4000-8000-0000000000aa'
    if (pagina.criacoes)
      pagina.criacoes = {
        ...pagina.criacoes,
        pensaGaleria: {
          state: 'ok',
          value: {
            profileId: THEO,
            items: [
              {
                id: IDEIA,
                name: 'O gato na praia',
                updatedAt: '2026-12-15T12:00:00.000Z',
                thumb: null,
                pendingName: null,
              },
            ],
            removed: [
              {
                id: '00000000-0000-4000-8000-0000000000bb',
                name: 'O sapo',
                thumb: null,
                removedAt: '2026-12-18T12:00:00.000Z',
                expiresAt: '2027-01-17T12:00:00.000Z',
              },
            ],
          },
        },
      }
    render(<CriancaPaginaView pagina={pagina} />)
    expect(screen.getByRole('heading', { name: 'Ideias tiradas' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Como o Pensa ajuda a criança' })).toBeTruthy()
    const galeria = within(screen.getByRole('list', { name: 'Ideias do Pensa' }))
    fireEvent.click(galeria.getByRole('button', { name: 'Baixar a ideia' }))
    await waitFor(() =>
      expect(screen.queryByText('Não deu para baixar a ideia agora. Tente de novo.') !== null).toBe(
        true,
      ),
    )
    expect(chamadas[0]?.url).toBe(`/api/familia/children/${THEO}/pensa-ideas/${IDEIA}/download`)
  })
})

const POLICY = '22222222-2222-4222-8222-222222222222'
const USER = '33333333-3333-4333-8333-333333333333'
const SHA = 'a'.repeat(64)
function revisar(purpose: 'social_publication' | 'voice_messages') {
  return {
    selection: { profileId: THEO, purpose, context: { kind: 'platform' } },
    policy: {
      id: POLICY,
      purpose,
      contextKind: 'platform',
      policyVersion: '2026-12-01',
      textVersion: '2026-12-01',
      textSha256: SHA,
      textBody: 'Texto do aceite atual.',
    },
    ownDecision: null,
    effective: { state: 'pending', reason: 'missing_consent' },
    custody: 'family_account',
    blockedByGeneralDecision: false,
    reauthenticationRequired: false,
    canAllow: true,
  }
}

function recibo(dados: unknown, profileId = THEO) {
  const body = dados as Record<string, string>
  const sequence = Number(body.expectedSequence) + 1
  return Response.json(
    {
      id: '44444444-4444-4444-8444-444444444444',
      profileId,
      userId: USER,
      purpose: body.purpose,
      context: body.context,
      decision: body.decision,
      sequence,
      guardianAuthorizationVersion: 3,
      authorityDecisionRef: '55555555-5555-4555-8555-555555555555',
      replacesDecisionId: body.replacesDecisionId,
      policyId: POLICY,
      policyVersion: '2026-12-01',
      textVersion: '2026-12-01',
      textSha256: SHA,
      createdAt: '2026-12-02T12:00:00.000Z',
      expiresAt: null,
    },
    { status: 201 },
  )
}
describe('permissões em uma página', () => {
  test.each([
    false,
    true,
  ])('só fecha e atualiza depois de um recibo do perfil correto (válido: %s)', async (valido) => {
    const chamadas = install(({ method, url, body }) => {
      if (method === 'POST') return recibo(body, valido ? THEO : USER)
      if (url.endsWith('/overview')) return Response.json({}, { status: 503 })
      return Response.json(revisar('social_publication'))
    })
    render(<CriancaPaginaView pagina={paginaDoTheo({ aba: 'autorizacoes' })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ler e decidir' }))
    const modal = within(screen.getByRole('dialog'))
    fireEvent.click(await modal.findByRole('checkbox'))
    fireEvent.click(modal.getByRole('button', { name: 'Autorizar' }))
    if (valido) {
      await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
      expect(chamadas.some((c) => c.url.endsWith('/overview'))).toBe(true)
      expect(screen.getByRole('button', { name: 'Desfazer' })).toBeTruthy()
    } else {
      await modal.findByRole('alert')
      expect(screen.getByRole('dialog')).toBeTruthy()
      expect(chamadas.some((c) => c.url.endsWith('/overview'))).toBe(false)
    }
  })
  test('ditado sem texto, falha de leitura e publicação durante a consulta', async () => {
    const pagina = paginaDoTheo({ aba: 'limites' })
    const dados = pagina.autorizacoes
    if (dados?.visao.state !== 'ok') throw Error('sem visão')
    const visao = dados.visao
    const voz = visao.value.items.find((item) => item.purpose === 'voice_messages')
    if (!voz) throw Error('sem voz')
    const inicial = {
      ...pagina,
      autorizacoes: { ...dados, visao: { ...visao, value: { ...visao.value, items: [] } } },
    }
    let publicada = false
    const chamadas = install(({ url }) => {
      if (!url.endsWith('/overview')) return Response.json(revisar('voice_messages'))
      if (!publicada) return Response.json({}, { status: 503 })
      return Response.json({
        ...visao.value,
        items: [
          {
            ...voz,
            state: 'pending',
            effective: { state: 'pending', reason: 'missing_consent' },
            ownDecision: null,
            lastDecision: null,
          },
        ],
      })
    })
    render(<CriancaPaginaView pagina={inicial} />)
    fireEvent.click(screen.getByRole('button', { name: 'Voz e Zappy' }))
    const modal = within(screen.getByRole('dialog'))
    const ditado = () => modal.getByRole<HTMLInputElement>('checkbox', { name: /Falar em vez/ })
    const consultar = () =>
      fireEvent.click(modal.getByRole('button', { name: 'Consultar ditado novamente' }))
    modal.getByText(/Falta publicar o texto/)
    expect(ditado().disabled).toBe(true)
    fireEvent.click(modal.getByRole('checkbox', { name: /Gravar a voz/ }))
    consultar()
    await modal.findByText(/Não foi possível consultar a permissão/)
    expect(ditado().disabled).toBe(true)
    publicada = true
    consultar()
    await modal.findByText('Texto do aceite atual.')
    expect(ditado().disabled).toBe(false)
    expect(ditado().checked).toBe(false)
    expect(modal.getByRole<HTMLInputElement>('checkbox', { name: /Gravar a voz/ }).checked).toBe(
      true,
    )
    expect(chamadas.every((c) => c.method === 'GET')).toBe(true)
  })
  test('ditado salvo e controle indisponível: tentar de novo não duplica o aceite', async () => {
    const pagina = paginaDoTheo({ aba: 'limites' })
    const visao = pagina.autorizacoes?.visao
    if (visao?.state !== 'ok') throw Error('sem visão')
    const ditado = visao.value.items.find((item) => item.purpose === 'voice_messages')
    if (!ditado) throw Error('sem ditado')
    if (!pagina.autorizacoes) throw Error('sem autorizações')
    const inicial = {
      ...pagina,
      autorizacoes: {
        ...pagina.autorizacoes,
        visao: {
          ...visao,
          value: {
            ...visao.value,
            items: visao.value.items.map((item) =>
              item === ditado
                ? { ...item, state: 'pending' as const, versionChanged: false }
                : item,
            ),
          },
        },
      },
    }
    let falha = true
    const chamadas = install(({ method, url, body }) => {
      if (method === 'POST') return recibo(body)
      if (method === 'PUT') {
        if (falha) return Response.json({}, { status: 503 })
        return Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, recordedVoices: true } })
      }
      if (url.endsWith('/overview')) return Response.json({}, { status: 503 })
      return Response.json(revisar('voice_messages'))
    })
    render(<CriancaPaginaView pagina={inicial} />)
    fireEvent.click(screen.getByRole('button', { name: 'Voz e Zappy' }))
    const modal = within(screen.getByRole('dialog'))
    await modal.findByText('Texto do aceite atual.')
    fireEvent.click(modal.getByRole('checkbox', { name: /Falar em vez/ }))
    fireEvent.click(modal.getByRole('checkbox', { name: /Gravar a voz/ }))
    const salvar = modal.getByRole('button', { name: 'Salvar escolhas' })
    fireEvent.click(salvar)
    await modal.findByRole('alert')
    falha = false
    fireEvent.click(salvar)
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    expect(chamadas.filter((c) => c.method === 'POST')).toHaveLength(1)
    expect(chamadas.filter((c) => c.method === 'PUT').map((c) => c.body)).toEqual([
      { recordedVoices: true },
      { recordedVoices: true },
    ])
  })
})
