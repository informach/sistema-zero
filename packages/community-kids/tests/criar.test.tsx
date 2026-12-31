import { afterEach, describe, expect, mock, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { kidsPageCopy } from '@sistemazero/core/kids-platform'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type { AcervoItem } from '../src/lib/home-data-read'
import type { KidsCreativeTool } from '../src/server/creative-tools'
import { naFaixa } from './support/plataforma'
import { fingirNavegacao } from './support/rota'

/** Criar e Minhas criações, nas sete faixas. As fotos e as medidas são do `criar-browser.mjs`. */
const refresh = mock(() => {})
await fingirNavegacao({
  usePathname: () => '/criar',
  useRouter: () => ({ refresh }),
})
const { Criar, falaDoCriar } = await import('../src/components/kids/criar/criar')
const { escolhasDoCriar, FERRAMENTA, motivo, ORDEM } = await import(
  '../src/components/kids/criar/ferramentas'
)
const { nomeDaCriacao } = await import('../src/components/kids/criar/nome')
const { PorFerramenta } = await import('../src/components/kids/criar/por-ferramenta')
const { TodasAsCriacoes } = await import('../src/components/kids/criar/todas')
const { tamanhoLegivel } = await import('../src/lib/tamanho-legivel')

const fetchReal = globalThis.fetch
const responder = (corpo: unknown, status = 200) => {
  const pedido = mock(async (_url: RequestInfo | URL, _init?: RequestInit) =>
    Response.json(corpo, { status }),
  )
  globalThis.fetch = Object.assign(pedido, { preconnect: fetchReal.preconnect })
  return pedido
}
afterEach(() => {
  cleanup()
  refresh.mockClear()
  globalThis.fetch = fetchReal
})

const criacao = (
  n: number,
  tool: AcervoItem['tool'],
  title: string,
  extra: Partial<AcervoItem> = {},
): AcervoItem => ({
  kind: 'creation',
  title,
  href: `/abrir/${n}`,
  description: '',
  coverImageUrl: null,
  updatedAt: new Date(Date.now() - n * 86_400_000).toISOString(),
  itemId: `i${n}`,
  tool,
  ...extra,
})
const abertas = ORDEM.map((id) => ({ id, estado: 'abre' as const }))
const criar = (faixa: AgeBand, props: Partial<ComponentProps<typeof Criar>> = {}) =>
  render(
    <Criar
      frase={kidsPageCopy(faixa).create}
      escolhas={abertas}
      criacoes={[]}
      completo
      {...props}
    />,
    { wrapper: naFaixa(faixa) },
  )
const amarelos = () => [...document.querySelectorAll('.kz-botao--seguir')]

describe('as palavras', () => {
  test('a fala da Faísca cita cada escolha com a palavra dela', () => {
    const fala = kidsPageCopy('faisca').create
    for (const id of ORDEM)
      expect([
        id,
        fala.includes(FERRAMENTA[id].faisca.titulo.toLowerCase().split(' ').pop()!),
      ]).toEqual([id, true])
  })

  test('o Ouvir lê a página até o Explorador e nunca o nome de uma criação', () => {
    expect(falaDoCriar('Frase.', abertas, 'faisca', false)).toEqual([
      'Criar',
      'Frase.',
      'Criar um jogo',
      'Desenhar',
      'Montar',
      'Nova ideia',
      'Fazer música',
      'Computador',
      'Minhas criações',
    ])
    expect(falaDoCriar('Frase.', abertas, 'explorador', false)[2]).toBe(
      'Criar um jogo. No Estúdio, com blocos.',
    )
    expect(falaDoCriar('Frase.', abertas, 'construtor', false)).toEqual(['Criar', 'Frase.'])
  })

  test('cada escolha do Explorador tem a figura', () => {
    for (const { explorador } of Object.values(FERRAMENTA)) {
      const arquivo = join(
        import.meta.dir,
        '../public/ilustra/explorador',
        `${explorador.arte}.svg`,
      )
      expect([explorador.arte, existsSync(arquivo)]).toEqual([explorador.arte, true])
    }
  })

  test('o nome do arquivo vira nome só no Pinta e no Molda, até o Explorador', () => {
    expect(nomeDaCriacao({ tool: 'molda', title: 'ceu-da-manha' }, 'explorador')).toBe(
      'Céu da manhã',
    )
    expect(nomeDaCriacao({ tool: 'pinta', title: 'Gato herói' }, 'faisca')).toBe('Gato herói')
    expect(nomeDaCriacao({ tool: 'pensa', title: 'bem-te-vi' }, 'explorador')).toBe('bem-te-vi')
    expect(nomeDaCriacao({ tool: 'molda', title: 'ceu-da-manha' }, 'construtor')).toBe(
      'ceu-da-manha',
    )
  })

  test('o tamanho como se lê', () => {
    expect([800, 123_456, 1_400_000].map(tamanhoLegivel)).toEqual(['800 B', '123 KB', '1,4 MB'])
  })
})

describe('as escolhas da faixa', () => {
  const ferramenta = (id: (typeof ORDEM)[number], mais: Partial<KidsCreativeTool> = {}) =>
    ({ id, state: 'available', owned: true, ...mais }) as KidsCreativeTool
  const AS_DUAS = ['sonora:abre', 'meu-computador:abre']
  const ler = (faixa: AgeBand, tools: KidsCreativeTool[]) =>
    escolhasDoCriar(tools, faixa, (qual) => qual)
      .map(({ id, estado }) => `${id}:${estado}`)
      .filter((escolha) => !AS_DUAS.includes(escolha))

  test('a Faísca começa pelo desenho; as outras, pelo Estúdio', () => {
    const todas = ORDEM.map((id) => ferramenta(id))
    expect(ler('faisca', todas)[0]).toBe('pinta:abre')
    expect(ler('explorador', todas)[0]).toBe('estudio-completo:abre')
  })

  test('o Sonora e o Meu Computador vêm no fim e abrem para todo perfil com faixa', () => {
    for (const faixa of AGE_BANDS)
      expect(
        escolhasDoCriar([ferramenta('pinta', { state: 'not-included' })], faixa, String)
          .slice(-2)
          .map(({ id, estado }) => `${id}:${estado}`),
      ).toEqual(AS_DUAS)
    expect(escolhasDoCriar([], null, String)).toEqual([])
  })

  test('fora do acesso some no Construtor e no Inventor; de outra faixa só do Arquiteto em diante', () => {
    const fora = [ferramenta('molda', { state: 'not-included' })]
    const outra = [ferramenta('pensa', { state: 'band-locked' })]
    expect(AGE_BANDS.filter((faixa) => ler(faixa, fora).length === 0)).toEqual([
      'construtor',
      'inventor',
    ])
    expect(AGE_BANDS.filter((faixa) => ler(faixa, outra).length === 1)).toEqual([
      'arquiteto',
      'visionario',
      'realizador',
    ])
  })

  test('o Estúdio sem blocos leva aos cursos; sem a leitura, é falha', () => {
    expect(
      ler('explorador', [ferramenta('estudio-completo', { studioCurriculum: 'empty' })]),
    ).toEqual(['estudio-completo:cursos'])
    expect(
      ler('explorador', [
        ferramenta('estudio-completo', { studioCurriculum: 'unavailable' as never }),
      ]),
    ).toEqual(['estudio-completo:falhou'])
  })
})

describe('a página', () => {
  test('nas sete faixas, a última criação é o único amarelo e "novo" fica em branco', () => {
    for (const faixa of AGE_BANDS) {
      criar(faixa, { criacoes: [criacao(1, 'pinta', 'gato'), criacao(2, 'pensa', 'O sapo')] })
      expect([faixa, amarelos().map((botao) => botao.getAttribute('href'))]).toEqual([
        faixa,
        ['/abrir/1'],
      ])
      const novo = screen.queryByRole('link', { name: /^Nov[oa] (projeto|criação)$/ })
      const crianca = faixa === 'faisca' || faixa === 'explorador'
      expect([faixa, novo?.className.includes('kz-botao--branco')]).toEqual([
        faixa,
        crianca ? undefined : true,
      ])
      cleanup()
    }
  })

  test('sem criação nenhuma, "novo" é o amarelo e leva à primeira ferramenta aberta', () => {
    criar('construtor', {
      escolhas: [{ id: 'estudio-completo', estado: 'cursos' }, abertas[1]!],
    })
    expect(amarelos().map((botao) => botao.getAttribute('href'))).toEqual(['/pinta'])
    expect(screen.getByText('Tudo fica guardado sozinho na sua conta.')).toBeTruthy()
  })

  test('a criação de uma ferramenta que não abre não vira o Continuar', () => {
    criar('explorador', {
      criacoes: [
        criacao(1, 'molda', 'castelo', { href: '/criar#acervo' }),
        criacao(2, 'pinta', 'gato'),
      ],
    })
    expect(amarelos().map((botao) => botao.getAttribute('href'))).toEqual(['/abrir/2'])
    expect(screen.getByText('O Molda não abre agora')).toBeTruthy()
  })

  test('primeira vez: o convite de cada faixa, sem Continuar', () => {
    const convite: Partial<Record<AgeBand, RegExp>> = {
      faisca: /Escolha uma e faça a primeira!/,
      explorador: /Suas criações vão ficar aqui/,
      inventor: /aparecem aqui assim que você guardar a primeira/,
      arquiteto: /Ainda não há criações guardadas/,
    }
    for (const [faixa, frase] of Object.entries(convite)) {
      criar(faixa as AgeBand)
      expect(screen.getAllByText(frase).length).toBeGreaterThan(0)
      expect(screen.queryByRole('link', { name: 'Continuar' }) === null).toBe(true)
      cleanup()
    }
  })

  test('o Explorador encontra a pergunta e pode ouvi-la na primeira visita', () => {
    criar('explorador')
    expect(screen.getByRole('heading', { name: 'O que você quer fazer?' })).toBeTruthy()
    expect(falaDoCriar('Frase.', abertas, 'explorador', true)).toContain('O que você quer fazer?')
  })

  test('a leitura que falhou não vira primeira vez', () => {
    for (const props of [
      { criacoes: null, completo: false },
      { criacoes: [], completo: false },
    ]) {
      criar('faisca', props)
      expect(screen.getByRole('heading', { name: 'Suas criações não vieram agora' })).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
      expect(refresh).toHaveBeenCalled()
      cleanup()
    }
    criar('explorador', { criacoes: [criacao(1, 'pinta', 'gato')], completo: false })
    expect(screen.getByRole('status').textContent).toContain('Algumas criações não carregaram')
  })

  test('a ferramenta que não abre diz o motivo e o caminho, sem preço', async () => {
    const { container } = criar('explorador', {
      escolhas: [
        { id: 'estudio-completo', estado: 'cursos' },
        { id: 'pinta', estado: 'abre' },
        { id: 'molda', estado: 'acesso' },
        { id: 'pensa', estado: 'falhou' },
      ],
      criacoes: [criacao(1, 'pinta', 'gato')],
    })
    expect(screen.getByText('O Molda não faz parte do seu acesso.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver os cursos' }).getAttribute('href')).toBe(
      '/trilhas',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(container.textContent).not.toMatch(/R\$|assinatura|plano|pais/i)
    const consulta = responder({ state: 'ready', recipient: 'Rita', binding: 'a'.repeat(64) })
    fireEvent.click(screen.getByRole('button', { name: 'Pedir ajuda' }))
    await screen.findByText(/Posso avisar Rita/)
    expect(consulta.mock.calls[0]?.[1]?.method ?? 'GET').toBe('GET')
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(consulta).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Sim, avisar')).toBeNull()
    expect(motivo({ id: 'pensa', estado: 'faixa', chega: 'Inventor' }, 'arquiteto')).toBe(
      'Chega na faixa Inventor.',
    )
  })

  test('o aviso da próxima faixa vem depois das criações, em uma linha da lista', () => {
    criar('construtor', {
      proximaFaixa: {
        faixa: 'inventor',
        titulo: 'Na faixa Inventor chegam mais coisas',
        frase: 'A Ponte, que leva os blocos para o código.',
      },
    })
    const aviso = screen.getByText(
      'Na faixa Inventor chegam mais coisas: a Ponte, que leva os blocos para o código.',
    )
    const acervo = screen.getByRole('heading', { name: 'Minhas criações' })
    expect(aviso.closest('li')).toBeTruthy()
    expect(acervo.compareDocumentPosition(aviso) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  test('a Ponte só aparece para quem a tem', () => {
    criar('inventor', { comPonte: true })
    expect(screen.getByRole('link', { name: 'Abrir o Estúdio' }).getAttribute('href')).toBe(
      '/estudio',
    )
    cleanup()
    criar('inventor')
    expect(screen.queryByRole('link', { name: 'Abrir o Estúdio' }) === null).toBe(true)
  })
})

describe('Minhas criações', () => {
  test('Faísca: três e "Ver mais", com o foco na primeira nova', () => {
    criar('faisca', {
      criacoes: Array.from({ length: 14 }, (_, n) => criacao(n + 1, 'pensa', `Ideia ${n + 1}`)),
    })
    const parte = within(document.getElementById('acervo') as HTMLElement)
    expect(parte.getAllByRole('listitem')).toHaveLength(3)
    fireEvent.click(parte.getByRole('button', { name: 'Ver mais' }))
    expect(parte.getAllByRole('listitem')).toHaveLength(12)
    expect(document.activeElement?.closest('li')?.textContent).toContain('Ideia 4')
  })

  test('Explorador: "⋯" continua e leva à galeria, onde se cuida dela', () => {
    criar('explorador', {
      criacoes: [criacao(1, 'pinta', 'gato'), criacao(2, 'molda', 'casa-da-praia')],
    })
    expect(screen.getAllByRole('link', { name: 'Ver todas' })[0]?.getAttribute('href')).toBe(
      '/criar/acervo',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Mais opções de Casa da praia' }))
    const janela = within(screen.getByRole('dialog'))
    expect(janela.getByRole('link', { name: 'Continuar' }).getAttribute('href')).toBe('/abrir/2')
    expect(janela.getByRole('link', { name: 'Ver no Molda' }).getAttribute('href')).toBe('/molda')
  })

  const NA_CONTA = [
    criacao(1, 'estudio-completo', 'Coleta na floresta', {
      bytes: 123_456,
      publicado: { href: '/mural-dos-criadores?thread=t1' },
    }),
    criacao(2, 'pinta', 'heroi', {
      imagem: { formato: 'png', exportadoEm: new Date().toISOString() },
    }),
    criacao(3, 'pensa', 'Plano'),
  ]

  test('Construtor: a tabela com a situação, o Ver do Mural e o filtro das que existem', () => {
    criar('construtor', { criacoes: NA_CONTA })
    const tabela = within(screen.getByRole('table', { name: 'Minhas criações' }))
    expect(tabela.getAllByText('Publicado')).toHaveLength(1)
    expect(
      tabela.getByRole('link', { name: 'Ver Coleta na floresta no Mural' }).getAttribute('href'),
    ).toBe('/mural-dos-criadores?thread=t1')
    expect(tabela.getByText('PNG baixada hoje')).toBeTruthy()
    expect(tabela.queryByText('123 KB') === null).toBe(true)
    expect(screen.queryByRole('option', { name: 'Molda' }) === null).toBe(true)
    fireEvent.change(screen.getByRole('combobox', { name: 'Mostrar' }), {
      target: { value: 'pinta' },
    })
    expect(tabela.getAllByRole('link', { name: /^Abrir / })).toHaveLength(1)
  })

  test('Inventor: entra o tamanho, e o Pensa não inventa o dele', () => {
    criar('inventor', { criacoes: NA_CONTA })
    const tabela = screen.getByRole('table', { name: 'Minhas criações' })
    expect(within(tabela).getByRole('columnheader', { name: 'Tamanho' })).toBeTruthy()
    expect(within(tabela).getByText('123 KB')).toBeTruthy()
    expect(within(tabela).getByRole('row', { name: /Plano/ }).textContent?.includes('KB')).toBe(
      false,
    )
  })

  test('Arquiteto: as dúvidas abertas do quadro entram ao lado da data', () => {
    criar('arquiteto', {
      criacoes: NA_CONTA,
      etiquetas: { '/abrir/3': '3 dúvidas abertas' },
    })
    expect(screen.getByText(/3 dúvidas abertas/)).toBeTruthy()
  })
})

describe('todas, no Explorador', () => {
  test('a página nova entra sem repetir, e a falha conserva o que veio', async () => {
    const pedido = responder({}, 503)
    render(
      <TodasAsCriacoes
        viewerId="perfil"
        inicial={{
          falhou: false,
          cursores: { pinta: 'c1' },
          itens: [
            {
              chave: 'pinta:a',
              ferramenta: 'pinta',
              titulo: 'Meu dragão',
              capa: null,
              href: '/pinta?desenho=a',
              quando: '2026-12-20T12:00:00Z',
            },
          ],
        }}
      />,
      { wrapper: naFaixa('explorador') },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Ver mais' }))
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain('O que já apareceu continua aqui'),
    )
    expect(screen.getByText('Meu dragão')).toBeTruthy()
    expect(pedido.mock.calls[0]?.[1]?.headers).toMatchObject({ 'x-sz-viewer': 'perfil' })
  })
})

describe('por ferramenta', () => {
  const parte = (mais: Partial<ComponentProps<typeof PorFerramenta>['partes'][number]> = {}) => ({
    id: 'pinta' as const,
    itens: [{ id: 'a', nome: 'Meu desenho', capa: null }],
    cursor: null,
    abre: true,
    ...mais,
  })
  const montar = (props: Partial<ComponentProps<typeof PorFerramenta>>) =>
    render(<PorFerramenta viewerId="perfil" partes={[parte()]} {...props} />, {
      wrapper: naFaixa('visionario'),
    })
  const verMais = () => fireEvent.click(screen.getByRole('button', { name: 'Ver mais' }))

  test('a criação abre na ferramenta dela, e cada galeria tem a porta', () => {
    montar({
      partes: [
        parte(),
        parte({ id: 'pensa' as never, itens: [{ id: 'q', nome: 'O sapo', capa: null }] }),
        parte({ id: 'sonora' as never, itens: [{ id: 's', nome: 'Festa', capa: null }] }),
      ],
      planos: [{ id: 'p', nome: 'Gato', feitas: 2, total: 5 }],
    })
    const href = (name: string | RegExp) => screen.getByRole('link', { name }).getAttribute('href')
    expect(href(/Meu desenho/)).toBe('/pinta?desenho=a')
    expect(href(/O sapo/)).toBe('/pensa?quadro=q')
    expect(href(/Festa/)).toBe('/sonora?musica=s')
    const portas = screen.getAllByRole('link', { name: 'Abrir galeria' })
    expect(portas.map((porta) => porta.getAttribute('href'))).toEqual(['/pinta', '/sonora'])
    expect(href('Abrir minhas ideias')).toBe('/pensa')
    expect(href('Abrir meus planos')).toBe('/pensa?modo=planos')
    expect(href(/Gato/)).toBe('/pensa?plano=p')
  })

  test('sem a ferramenta, os nomes ficam e nada abre', async () => {
    const pedido = responder({
      items: [{ itemId: 'old', name: 'Antigo', itemUpdatedAt: '2026-12-01T12:00:00Z' }],
      nextCursor: null,
    })
    montar({ partes: [parte({ itens: [], cursor: 'depois-das-lapides', abre: false })] })
    expect(screen.queryByText(/Ainda não há/) === null).toBe(true)
    verMais()
    await waitFor(() => expect(screen.getByText('Antigo')).toBeTruthy())
    expect(screen.queryByRole('link') === null).toBe(true)
    expect(screen.getByText(/A edição depende do acesso/)).toBeTruthy()
    expect(pedido.mock.calls[0]?.[1]?.headers).toMatchObject({ 'x-sz-viewer': 'perfil' })
  })

  test('a falha conserva o que veio; o recomeço troca a lista', async () => {
    responder({}, 503)
    montar({ partes: [parte({ cursor: 'c' })] })
    verMais()
    await waitFor(() => expect(screen.getByText(/continua aqui/)).toBeTruthy())
    expect(screen.getByText('Meu desenho')).toBeTruthy()
    responder({
      items: [{ itemId: 'novo', name: 'Nova época', itemUpdatedAt: '2026-12-01T12:00:00Z' }],
      nextCursor: null,
      restarted: true,
    })
    verMais()
    await waitFor(() => expect(screen.getByText('Nova época')).toBeTruthy())
    expect(screen.queryByText('Meu desenho') === null).toBe(true)
  })

  test('a parte que não veio e os planos que não vieram dizem que continuam guardados', () => {
    montar({ partes: [parte({ itens: null })], planos: null })
    expect(screen.getAllByText(/continuam guardad/)).toHaveLength(2)
  })
})
