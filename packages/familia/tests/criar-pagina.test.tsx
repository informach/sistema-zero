import { afterEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { acervo } from './fixtures/ideias'

// O "Tentar de novo" relê a página pelo roteador; o registro de módulos do Bun é um só, então
// este arquivo também troca o `next/navigation`.
mock.module('next/navigation', () => ({
  ...navigation,
  usePathname: () => '/criar',
  useRouter: () => ({
    back() {},
    forward() {},
    push() {},
    replace() {},
    prefetch() {},
    refresh() {},
  }),
}))
const { CriarView } = await import('../src/components/familia/criar/criar-view')
const { TemaDoMesView } = await import(
  '../src/components/familia/comunidade/tema-do-mes/tema-do-mes-view'
)
const { FALHOU, lido } = await import('../src/lib/home-data')
type CriarDados = import('../src/lib/criar').CriarDados
type ItemCriado = import('../src/lib/criar').ItemCriado
type TemaDados = import('../src/lib/tema-do-mes').TemaDados

// Criar e o Tema do mês (Mesa da família, lote 5): o que vem lido do servidor aparece como está; a
// leitura que falha diz "Não deu para ler agora", nunca zero; o que não existe some.

const AGORA = '2026-12-15T18:00:00.000Z'
const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const item = (ferramenta: ItemCriado['ferramenta'], nome: string, mudouEm: string): ItemCriado => ({
  ferramenta,
  id: `${ferramenta}-${nome}`,
  nome,
  mudouEm,
  href: `/${ferramenta}`,
})

function dados(parcial: Partial<CriarDados> = {}): CriarDados {
  return {
    acervo,
    acesso: {
      pensa: { kind: 'aberta' },
      pinta: { kind: 'aberta' },
      molda: { kind: 'aberta' },
      estudio: { kind: 'aberta' },
      sonora: { kind: 'aberta' },
      'meu-computador': { kind: 'aberta' },
    },
    resumos: {
      pensa: lido({
        total: 3,
        mais: false,
        itens: [item('pensa', 'Jogo da hora de dormir', '2026-12-15T00:05:00Z')],
      }),
      pinta: lido({
        total: 24,
        mais: true,
        itens: [item('pinta', 'Coruja da floresta', '2026-12-12T13:12:00Z')],
      }),
      molda: lido({
        total: 1,
        mais: false,
        itens: [item('molda', 'Farol', '2026-12-02T15:00:00Z')],
      }),
      estudio: lido({
        total: 2,
        mais: false,
        publicados: 1,
        itens: [item('estudio', 'Noite de estrelas', '2026-12-15T17:20:00Z')],
      }),
      sonora: lido({
        total: 8,
        mais: false,
        itens: [item('sonora', 'Festa na lua', '2026-12-14T17:20:00Z')],
      }),
    },
    trilha: { href: '/aprender/trilhas/criacao-de-jogos' },
    experimentos: lido([
      {
        demoId: 'd1',
        titulo: 'Sequência de passos',
        biblioteca: 'Biblioteca de lógica',
        criadoEm: '2026-12-11T15:00:00Z',
        href: '/aprender/bibliotecas/experimentar?crianca=c1&revisao=r1',
      },
    ]),
    mural: lido([
      {
        id: 'a1',
        titulo: 'Noite de estrelas',
        capa: null,
        autor: 'adulto',
        nome: 'Mariana',
        faixa: null,
        href: '/jogar/a1',
      },
      {
        id: 'c1',
        titulo: 'Noite no farol',
        capa: null,
        autor: 'crianca',
        nome: 'Sofia',
        faixa: 'construtor',
        href: 'https://kids.exemplo/jogar/c1',
      },
    ]),
    acessoFalhou: false,
    muralDoCurso: false,
    ...parcial,
  }
}

function abrir(nome: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name: nome }))
  return within(screen.getAllByRole('dialog').at(-1)!)
}
function fechar() {
  const d = screen.getAllByRole('dialog').at(-1)!
  fireEvent.click(within(d).getByRole('button', { name: 'Fechar' }))
}

describe('Criar', () => {
  test('autoria em conferência direciona à ajuda sem mostrar publicações', () => {
    render(<CriarView dados={dados({ mural: { state: 'classificacao' } })} agora={AGORA} />)
    const mural = abrir(/Mural da família/)
    expect(mural.getByText(/confirmar a autoria/)).toBeTruthy()
    expect(mural.getByRole('link', { name: 'Pedir ajuda' }).getAttribute('href')).toBe('/ajuda')
    expect(mural.queryByText('Adulto · Mariana')).toBeNull()
  })
  test('a ferramenta apresenta o exemplo, o último item e a coleção correspondente', () => {
    render(<CriarView dados={dados()} agora={AGORA} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'O que você quer criar hoje?',
    )
    expect(screen.getByRole('link', { name: 'Trilha Criação de Jogos' }).getAttribute('href')).toBe(
      '/aprender/trilhas/criacao-de-jogos',
    )
    expect(screen.getByText(/Use o computador para desenhar, modelar e criar jogos/)).toBeTruthy()
    for (const [nome, href, texto] of [
      ['Pensa', '/pensa', '3 planos'],
      ['Pinta', '/pinta', 'mais de 24 desenhos'],
      ['Estúdio', '/estudio', '2 jogos, 1 publicado'],
      ['Molda', '/molda', '1 modelo'],
      ['Sonora', '/sonora', '8 músicas'],
      ['Meu Computador', '/meu-computador', 'Os arquivos ficam neste aparelho.'],
    ] as const) {
      const cartao = abrir(new RegExp(`· ${nome}$`))
      expect(cartao.getByText(texto)).toBeTruthy()
      if (nome === 'Pensa')
        expect(cartao.getByText('Último: “Jogo da hora de dormir”, ontem')).toBeTruthy()
      expect(cartao.getByRole('link', { name: `Abrir o ${nome}` }).getAttribute('href')).toBe(href)
      fechar()
    }
    const exp = abrir(/Meus experimentos/)
    expect(exp.getByRole('link', { name: 'Bibliotecas' })).toBeTruthy()
    expect(exp.getByText('Biblioteca de lógica · sexta-feira')).toBeTruthy()
    fechar()
    const mural = abrir(/Mural da família/)
    expect(mural.getByRole('link', { name: 'Abrir o Mural' }).getAttribute('href')).toBe(
      '/comunidade/mural?aba=familia',
    )
    expect(mural.getByText('Adulto · Mariana')).toBeTruthy()
    expect(mural.getByText('Criança · Sofia')).toBeTruthy()
  })
  test('três atalhos recentes e o filtro combinado por nome e ferramenta', () => {
    render(<CriarView dados={dados()} agora={AGORA} />)
    const recentes = within(screen.getByRole('region', { name: 'Minhas criações' })).getAllByRole(
      'link',
    )
    expect(recentes).toHaveLength(3)
    expect(recentes[0]?.getAttribute('href')).toBe('/estudio')
    expect(recentes[0]?.textContent).toContain('Hoje, 14:20')
    const lista = abrir('Ver todas')
    expect(lista.getAllByRole('link')).toHaveLength(5)
    fireEvent.change(lista.getByRole('combobox'), { target: { value: 'molda' } })
    expect(lista.getAllByRole('link')).toHaveLength(1)
    expect(lista.getByText('Farol')).toBeTruthy()
    fireEvent.change(lista.getByRole('searchbox'), { target: { value: 'lua' } })
    expect(lista.getByText('Nenhuma criação encontrada.')).toBeTruthy()
    fireEvent.click(lista.getByRole('button', { name: 'Limpar filtros' }))
    expect(lista.getByText('Festa na lua')).toBeTruthy()
  })
  test('uma falha na leitura não vira zero nem apaga os outros projetos', () => {
    const base = dados()
    render(
      <CriarView
        dados={dados({ resumos: { ...base.resumos, pinta: FALHOU }, experimentos: FALHOU })}
        agora={AGORA}
      />,
    )
    expect(screen.getByText(/Falta o que você criou no/)).toBeTruthy()
    expect(screen.queryByText(/Nada criado ainda/)).toBeNull()
    const lista = abrir('Ver todas')
    expect(lista.getByText(/Faltam os projetos do Pinta/)).toBeTruthy()
    expect(lista.getByText('Festa na lua')).toBeTruthy()
    fechar()
    expect(abrir(/· Pinta/).getByText('Não deu para ler agora')).toBeTruthy()
  })
  test('a pessoa sem criança pode criar sem passar por um cadastro ou tela vazia', () => {
    const base = dados()
    render(
      <CriarView
        dados={dados({
          acesso: { ...base.acesso, pensa: { kind: 'fechada', motivo: 'plan' } },
          trilha: null,
          experimentos: null,
          mural: null,
        })}
        agora={AGORA}
      />,
    )
    expect(
      within(screen.getByRole('button', { name: /· Pensa$/ })).getByText(
        'O uso livre faz parte da assinatura.',
      ),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Quero uma ideia' }).getAttribute('href')).toBe(
      '#ideias',
    )
    expect(screen.queryByRole('link', { name: 'Trilha Criação de Jogos' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Meus experimentos|Mural da família/ })).toBeNull()
    expect(screen.getByRole('link', { name: /Minhas anotações/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Para mim' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
  })
  test('o avulso tem exemplo no papel, sem criar fora do plano, e ferramentas locais', () => {
    const fechada = { kind: 'fechada', motivo: 'plan' } as const
    const base = dados()
    render(
      <CriarView
        dados={dados({
          cursos: { vivi: '/cursos/frustracoes' },
          acesso: {
            ...base.acesso,
            pensa: fechada,
            pinta: fechada,
            estudio: fechada,
            molda: fechada,
          },
          resumos: {
            ...base.resumos,
            sonora: lido({ total: 0, mais: false, itens: [], soNoAparelho: true }),
          },
        })}
        agora={AGORA}
      />,
    )
    expect(screen.getByText(/ficam só neste aparelho/)).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Noite de estrelas/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Para a rotina' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    const guia = abrir('Ver passo a passo')
    expect(guia.queryByRole('link', { name: /Começar no/ })).toBeNull()
    expect(guia.getByRole('link', { name: 'Voltar ao curso' }).getAttribute('href')).toBe(
      '/cursos/frustracoes',
    )
    fechar()
    for (const nome of ['Sonora', 'Meu Computador']) {
      expect(
        abrir(new RegExp(`· ${nome}$`)).getByRole('link', { name: `Abrir o ${nome}` }),
      ).toBeTruthy()
      fechar()
    }
    expect(
      abrir('Conhecer as ferramentas')
        .getByRole('link', { name: 'Conhecer a assinatura' })
        .getAttribute('href'),
    ).toBe('/pacote')
    expect(abrir(/· Pinta/).queryByRole('link', { name: 'Abrir o Pinta' })).toBeNull()
  })
  test('os sete roteiros têm três passos, sem repetição até fechar o ciclo', () => {
    render(<CriarView dados={dados()} agora={AGORA} />)
    const vistos = new Set()
    for (const [nome, n] of [
      ['Para mim', 3],
      ['Para a rotina', 2],
      ['Para fazer juntos', 2],
    ] as const) {
      fireEvent.click(screen.getByRole('button', { name: nome }))
      for (let i = 0; i < n; i++) {
        const guia = abrir('Ver passo a passo')
        vistos.add(guia.getByRole('heading').textContent)
        expect(guia.getAllByRole('listitem')).toHaveLength(3)
        fechar()
        fireEvent.click(screen.getByRole('button', { name: 'Outra ideia' }))
      }
    }
    expect(vistos.size).toBe(7)
  })
})

function tema(parcial: Partial<TemaDados> = {}): TemaDados {
  return {
    chave: 'm:2026-12',
    titulo: 'Luz no escuro',
    descricao: 'Um jogo em que alguém precisa achar o caminho com pouca luz.',
    participou: false,
    fechado: false,
    prateleira: lido({
      total: 9,
      jogos: [
        {
          id: 't1',
          titulo: 'Luz no escuro',
          capa: null,
          autor: 'Rafa Inventa',
          jogadas: 22,
          href: '/jogar/t1',
        },
        { id: 't2', titulo: 'A lanterna perdida', capa: null, autor: null, jogadas: 9, href: null },
      ],
    }),
    trilha: { href: '/aprender/trilhas/criacao-de-jogos' },
    ...parcial,
  }
}

function preferencias() {
  globalThis.fetch = Object.assign(async () => Response.json({ leagueVisibility: null }), {
    preconnect: originalFetch.preconnect,
  })
}

/** Monta o Tema do mês e espera o ranking ler a escolha (a leitura muda o estado depois). */
async function montar(tela: Parameters<typeof render>[0]) {
  preferencias()
  render(tela)
  await waitFor(() =>
    expect(document.body.textContent?.includes('Lendo a sua escolha') ?? false).toBe(false),
  )
}

describe('o Tema do mês', () => {
  test('a equipe vê o tema sem convite para o ranking', async () => {
    await montar(<TemaDoMesView tema={{ kind: 'ok', dados: tema() }} viewerId="u1" equipe />)
    expect(screen.getByText(/Contas da equipe não participam/)).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Ver o ranking sem participar' })).toBeNull()
  })
  test('o convite, os passos verdadeiros, a prateleira e o ranking opcional', async () => {
    await montar(
      <TemaDoMesView tema={{ kind: 'ok', dados: tema() }} viewerId="u1" readOnly={false} />,
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Luz no escuro')
    expect(screen.getByText('Tema do mês · dezembro')).toBeTruthy()
    expect(screen.getByText(/Participar é opcional/)).toBeTruthy()
    expect(screen.getByText('Ainda não participou neste mês')).toBeTruthy()
    expect(screen.getByText(/durante o mês do tema/)).toBeTruthy()
    expect(screen.queryByText(/já tem/) === null).toBe(true)
    expect(screen.getByRole('link', { name: 'Abrir o Estúdio' }).getAttribute('href')).toBe(
      '/estudio',
    )
    expect(screen.getByRole('link', { name: 'Aprender a criar jogos' }).getAttribute('href')).toBe(
      '/aprender/trilhas/criacao-de-jogos',
    )
    expect(screen.getByText('9 jogos até agora')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver todos' }).getAttribute('href')).toBe(
      '/comunidade/mural?desafio=1',
    )
    expect(screen.getByText('Rafa Inventa · 22 jogadas')).toBeTruthy()
    expect(screen.getByText('9 jogadas')).toBeTruthy()
    expect(screen.getByText('Opcional')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Ver o ranking sem participar' }).getAttribute('href'),
    ).toBe('/ranking')
  })

  test('quem já participou e a prateleira vazia', async () => {
    await montar(
      <TemaDoMesView
        tema={{
          kind: 'ok',
          dados: tema({ participou: true, prateleira: lido({ total: 0, jogos: [] }) }),
        }}
        viewerId="u1"
        readOnly={false}
      />,
    )
    expect(screen.getByText('Participou neste mês')).toBeTruthy()
    expect(screen.getByText('Nenhum jogo ainda')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Ver todos' }) === null).toBe(true)
  })

  test('a prateleira que falha diz que falhou, sem total', async () => {
    await montar(
      <TemaDoMesView
        tema={{ kind: 'ok', dados: tema({ prateleira: FALHOU }) }}
        viewerId="u1"
        readOnly={false}
      />,
    )
    expect(screen.getByText('Não deu para ler agora')).toBeTruthy()
    expect(screen.queryByText(/até agora/) === null).toBe(true)
  })

  test('fechado: o cadeado com o pacote da família, sem "Abrir o Estúdio"', async () => {
    await montar(
      <TemaDoMesView
        tema={{ kind: 'ok', dados: tema({ fechado: true, prateleira: { state: 'fechado' } }) }}
        viewerId="u1"
        readOnly={false}
      />,
    )
    expect(screen.getByText(/O Tema do mês faz parte da assinatura/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Conhecer a assinatura' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Abrir o Estúdio' }) === null).toBe(true)
    expect(screen.queryByRole('heading', { name: 'Prateleira do tema' }) === null).toBe(true)
  })

  test('sem o tema, a página diz que não deu para ler', async () => {
    await montar(<TemaDoMesView tema={{ kind: 'falhou' }} viewerId="u1" readOnly={false} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Tema do mês')
    expect(screen.getByText('Não deu para ler agora')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Como participar' }) === null).toBe(true)
  })
})

test('nova ideia do acervo, retorno da Comunidade e grupo com uma opção', async () => {
  const { safeLoginNext } = await import('../src/lib/login-next')
  const { lerConvite } = await import('../src/lib/convite-comunidade')
  const id = crypto.randomUUID()
  const nova = { ...acervo[0]!, id, titulo: 'O mapa das minhas ideias' }
  render(<CriarView dados={dados({ acervo: [nova], ideia: id })} agora={AGORA} />)
  expect(screen.getByRole('heading', { level: 3, name: nova.titulo })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Outra ideia' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Para a rotina' })).toBeNull()
  const link = abrir('Ver passo a passo')
    .getByRole('link', { name: /Explorar o assunto/ })
    .getAttribute('href')!
  const url = new URL(link, 'https://example.com')
  expect(safeLoginNext(link)).toBe(link)
  const destino = `/criar?ideia=${id}`
  expect(safeLoginNext(destino)).toBe(destino)
  expect(lerConvite(url.searchParams.get('de'))?.href).toBe(destino)
  fechar()
})
test('ideia retirada não reaparece nem deixa atalho sem destino', () => {
  const view = render(<CriarView dados={dados({ acervo: [], ideia: 'juntos' })} agora={AGORA} />)
  expect(screen.getByText(/Essa ideia não está disponível/)).toBeTruthy()
  expect(screen.queryByText('Quero uma ideia')).toBeNull()
  view.rerender(<CriarView dados={dados({ acervo: null })} agora={AGORA} />)
  expect(screen.getByText(/Não conseguimos buscar as ideias/)).toBeTruthy()
})

test('a espera do acervo não impede abrir o Sonora nem exibe ideias antigas', async () => {
  const espera = Promise.withResolvers<typeof acervo>()
  await act(async () => {
    render(<CriarView dados={dados()} agora={AGORA} leituraDoAcervo={espera.promise} />)
  })
  expect(screen.getByText('Buscando ideias…')).toBeTruthy()
  expect(document.querySelector('a[href="/sonora"]')).toBeTruthy()
  expect(screen.queryByText('Quero uma ideia')).toBeNull()
  await act(async () => {
    espera.resolve(acervo)
  })
  expect(screen.getByText('Quero uma ideia')).toBeTruthy()
  expect(screen.queryByText('Buscando ideias…')).toBeNull()
})

test('o HTML inicial já permite abrir e fechar o roteiro e navegar pelas ideias sem JavaScript', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const host = document.createElement('div')
  host.innerHTML = renderToStaticMarkup(
    <CriarView dados={dados({ ideia: 'rotina' })} agora={AGORA} />,
  )
  const ideas = host.querySelector('#ideias')!
  const trigger = ideas.querySelector('button[popovertargetaction="show"]')!
  const panel = ideas.querySelector('dialog[popover="auto"]')!
  expect(trigger.getAttribute('popovertarget')).toBe(panel.id)
  expect(panel.querySelectorAll('ol li')).toHaveLength(3)
  expect(panel.querySelector('[popovertargetaction="hide"]')?.getAttribute('popovertarget')).toBe(
    panel.id,
  )
  const form = ideas.querySelector('form')!
  expect(form.getAttribute('action')).toBe('/criar#ideias')
  const next = ideas.querySelector('button[form]')!
  expect(next.getAttribute('form')).toBe(form.id)
  expect(next.getAttribute('value')).toBe('vivi')
  expect(form.querySelectorAll('button[name=ideia]')).toHaveLength(3)
})
