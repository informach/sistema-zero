import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'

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

const cartao = (nome: string) => {
  const titulo = screen.getByRole('heading', { level: 3, name: nome })
  const article = titulo.closest('article')
  if (!article) throw new Error(`sem o cartão de ${nome}`)
  return within(article as HTMLElement)
}

describe('Criar', () => {
  test('autoria em conferência direciona à ajuda sem mostrar publicações', () => {
    render(<CriarView dados={dados({ mural: { state: 'classificacao' } })} agora={AGORA} />)
    expect(screen.getByText(/confirmar a autoria/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Pedir ajuda' }).getAttribute('href')).toBe('/ajuda')
    expect(screen.queryByText('Adulto · Mariana')).toBeNull()
  })
  test('cabeçalho, as seis ferramentas com a contagem e o último, Recentes e o Mural', () => {
    render(<CriarView dados={dados()} agora={AGORA} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Criar')
    expect(screen.getByRole('link', { name: 'Trilha Criação de Jogos' }).getAttribute('href')).toBe(
      '/aprender/trilhas/criacao-de-jogos',
    )
    expect(screen.getByRole('link', { name: 'Continuar no Estúdio' }).getAttribute('href')).toBe(
      '/estudio',
    )

    expect(cartao('Pensa').getByText('3 planos')).toBeTruthy()
    expect(cartao('Pensa').getByText('Último: “Jogo da hora de dormir”, ontem')).toBeTruthy()
    expect(cartao('Pinta').getByText('mais de 24 desenhos')).toBeTruthy()
    expect(cartao('Estúdio').getByText('2 jogos, 1 publicado')).toBeTruthy()
    expect(cartao('Molda').getByRole('link', { name: 'Abrir o Molda' }).getAttribute('href')).toBe(
      '/molda',
    )
    expect(cartao('Sonora').getByText('8 músicas')).toBeTruthy()
    expect(cartao('Meu Computador').getByText('Arquivos neste aparelho')).toBeTruthy()
    expect(
      cartao('Meu Computador')
        .getByRole('link', { name: 'Abrir o Meu Computador' })
        .getAttribute('href'),
    ).toBe('/meu-computador')
    expect(
      screen.getByText(/Para desenhar, modelar e montar jogos, use o computador\./),
    ).toBeTruthy()

    const tabela = screen.getByRole('table')
    const cabecalhos = within(tabela)
      .getAllByRole('columnheader')
      .map((th) => th.textContent)
    expect(cabecalhos).toEqual(['Nome', 'Ferramenta', 'Mudou em', 'Abrir'])
    expect(cabecalhos.includes('Situação')).toBe(false)
    expect(within(tabela).getByText('Hoje, 14:20')).toBeTruthy()

    expect(screen.getByRole('link', { name: 'Bibliotecas' })).toBeTruthy()
    expect(screen.getByText('Biblioteca de lógica · sexta-feira')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Abrir o Mural' }).getAttribute('href')).toBe(
      '/comunidade/mural?aba=familia',
    )
    expect(screen.getByText('Adulto · Mariana')).toBeTruthy()
    expect(screen.getByText('Criança · Sofia')).toBeTruthy()
  })

  test('o filtro escolhe as linhas da ferramenta', () => {
    render(<CriarView dados={dados()} agora={AGORA} />)
    expect(screen.queryByRole('button', { name: 'Meu Computador' }) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Sonora' }))
    expect(within(screen.getByRole('table')).getByText('Festa na lua')).toBeTruthy()
    const filtro = screen.getByRole('button', { name: 'Molda' })
    fireEvent.click(filtro)
    expect(filtro.getAttribute('aria-pressed')).toBe('true')
    const linhas = within(screen.getByRole('table')).getAllByRole('row').slice(1)
    expect(linhas).toHaveLength(1)
    expect(linhas[0]?.textContent).toContain('Farol')
  })

  test('a leitura que falha diz que falhou, nunca vira zero nem "nada criado"', () => {
    const base = dados()
    render(
      <CriarView
        dados={dados({ resumos: { ...base.resumos, pinta: FALHOU }, experimentos: FALHOU })}
        agora={AGORA}
      />,
    )
    expect(cartao('Pinta').getByText('Não deu para ler agora')).toBeTruthy()
    expect(cartao('Pinta').queryByText(/desenho/) === null).toBe(true)
    expect(screen.getByText(/Falta o que você criou no/)).toBeTruthy()
    expect(screen.queryByText(/Nada criado ainda/) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Pinta' }))
    expect(screen.getAllByText('Não deu para ler agora').length).toBeGreaterThan(1)
  })

  test('ferramenta fechada mostra o cadeado com o motivo; sem trilha e sem criança, as partes somem', () => {
    const base = dados()
    render(
      <CriarView
        dados={dados({
          acesso: { ...base.acesso, pensa: { kind: 'fechada', motivo: 'plan' } },
          trilha: null,
          experimentos: null,
        })}
        agora={AGORA}
      />,
    )
    expect(cartao('Pensa').getByText('O uso livre faz parte da assinatura.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver ferramentas' }).getAttribute('href')).toBe(
      '#ferramentas',
    )
    expect(screen.queryByRole('link', { name: 'Trilha Criação de Jogos' }) === null).toBe(true)
    expect(screen.queryByRole('heading', { name: 'Meus experimentos' }) === null).toBe(true)
    expect(screen.getByRole('link', { name: 'Ver minhas anotações' })).toBeTruthy()
  })

  test('sem a assinatura, o Sonora e o Meu Computador continuam abertos', () => {
    const fechada = { kind: 'fechada', motivo: 'plan' } as const
    const base = dados()
    render(
      <CriarView
        dados={dados({
          acesso: {
            ...base.acesso,
            pensa: fechada,
            pinta: fechada,
            molda: fechada,
            estudio: fechada,
          },
          resumos: {
            ...base.resumos,
            sonora: lido({ total: 0, mais: false, itens: [], soNoAparelho: true }),
          },
        })}
        agora={AGORA}
      />,
    )
    expect(
      screen.queryByRole('link', {
        name: /^(Abrir o |Começar no |Continuar no )(Pinta|Molda|Estúdio|Pensa)/,
      }),
    ).toBeNull()
    expect(screen.getByRole('link', { name: 'Conhecer a assinatura' }).getAttribute('href')).toBe(
      '/pacote',
    )
    expect(cartao('Sonora').getByText('Músicas neste aparelho')).toBeTruthy()
    for (const nome of ['Sonora', 'Meu Computador'])
      expect(cartao(nome).getByRole('link', { name: `Abrir o ${nome}` })).toBeTruthy()
    expect(screen.getByText(/Você também pode fazer/)).toBeTruthy()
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
    expect(screen.getByText(/Participar não é obrigatório/)).toBeTruthy()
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
    expect(screen.getByRole('link', { name: 'Ver o pacote da família' })).toBeTruthy()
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
