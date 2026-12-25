import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { act, Suspense, use } from 'react'
import { Inicio } from '../src/components/kids/inicio/tela'
import { KidsAvatar } from '../src/components/kids/kids-avatar'
import { PlatformSupports } from '../src/components/kids/platform-supports'
import { chaveDoDiario } from '../src/lib/diario-de-testes'
import { creationThumb } from '../src/lib/home-data-read'
import { homeModel } from '../src/lib/home-model'
import type { DadosDoInicio } from '../src/lib/inicio'
import { partesDaAula } from '../src/lib/partes-da-aula'
import { emptyHome } from './fixtures/home-data'
import { type CenaDoInicio, dadosDoInicio, EU, trilhasDa } from './fixtures/jornada-dados'

/** O Início das sete faixas: retomar, a primeira vez, o dia, as criações e o que não veio. */
const nada = () => {}
let releituras = 0
let corpos: unknown[] = []
const fetchDeVerdade = globalThis.fetch
beforeEach(() => {
  releituras = 0
  corpos = []
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    corpos.push(JSON.parse(String(init?.body)))
    return Response.json({ platform: { version: 1 } })
  }) as unknown as typeof fetch
})
afterEach(() => {
  cleanup()
  window.localStorage.clear()
  globalThis.fetch = fetchDeVerdade
})
const rota = {
  back: nada,
  forward: nada,
  push: nada,
  replace: nada,
  prefetch: nada,
  refresh: () => {
    releituras += 1
  },
}
const inicio = (
  faixa: AgeBand,
  cena: CenaDoInicio,
  extra: Partial<Parameters<typeof Inicio>[0]> = {},
) =>
  render(
    <AppRouterContext.Provider value={rota as never}>
      <PlatformSupports viewerId={EU} band={faixa} readOnly={false}>
        <Inicio {...dadosDoInicio(faixa, cena)} {...extra} />
      </PlatformSupports>
    </AppRouterContext.Provider>,
  )
const dia = (faixa: AgeBand, extra: Partial<DadosDoInicio['dia']>) => ({
  dia: { ...dadosDoInicio(faixa, 'cheia').dia, ...extra },
})
const amarelos = (view: ReturnType<typeof render>) =>
  Array.from(view.container.querySelectorAll('.kz-botao--seguir'))

describe('a leitura', () => {
  test('"já montei" sugere a segunda etapa da trilha; sem resposta, a primeira', () => {
    const tracks = trilhasDa('explorador')
    const [trilha] = tracks.official
    if (!trilha) throw new Error('sem trilha')
    const items = trilha.items.map((item) => ({ ...item, done: false }))
    const sources = {
      ...emptyHome(),
      tracks: { ...tracks, official: [{ ...trilha, items, done: 0 }] },
    }
    const primeira = homeModel(sources).primary?.href
    expect(primeira).toContain(`/cursos/${items[0]?.slug}`)
    expect(homeModel(sources, 'guided', true).primary?.href).toContain(`/cursos/${items[1]?.slug}`)
  })

  test('as partes da aula: as feitas, a primeira aberta como agora e o resto depois', () => {
    const secao = (id: string, status: 'completed' | 'available' | 'locked') => ({
      id,
      title: id,
      status,
      pending: [],
      pendingItems: [],
    })
    expect(
      partesDaAula({
        revision: 'r',
        completed: 1,
        total: 4,
        percent: 25,
        sections: [
          secao('Veja', 'completed'),
          secao('Mude', 'available'),
          secao('Teste', 'locked'),
          secao('Conte', 'locked'),
        ],
      }).map((parte) => parte.estado),
    ).toEqual(['feito', 'agora', 'depois', 'depois'])
    expect(partesDaAula(undefined)).toEqual([])
  })

  test('a miniatura só aceita a imagem que o members guardaria', () => {
    expect(creationThumb('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA')
    expect(creationThumb('https://exemplo.com/a.png')).toBeNull()
    expect(creationThumb(`data:image/png;base64,${'A'.repeat(20_001)}`)).toBeNull()
    expect(creationThumb(null)).toBeNull()
  })
})

describe('as sete faixas', () => {
  for (const faixa of AGE_BANDS)
    test(`${faixa}: a saudação é o título e um só botão amarelo retoma o curso`, () => {
      const view = inicio(faixa, 'cheia')
      const oi = faixa === 'faisca' || faixa === 'explorador' ? 'Oi' : 'Olá'
      expect(view.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
        `${oi}, Debinha!`,
      ])
      expect(amarelos(view)).toHaveLength(1)
      expect(amarelos(view)[0]?.getAttribute('href')).toContain('/cursos/guarda-estrelas')
      expect(view.getByRole('heading', { name: 'Minhas criações' })).toBeTruthy()
    })

  for (const faixa of AGE_BANDS)
    test(`${faixa}, primeira vez: por onde começar, sem cobrar nada`, () => {
      const view = inicio(faixa, 'primeira')
      expect(amarelos(view).length <= 1).toBe(true)
      expect(view.queryByText(/0%|0 de|crie seu avatar|você ainda não criou/i) === null).toBe(true)
      expect(view.queryByRole('heading', { name: 'Minhas criações' }) === null).toBe(true)
      expect(view.container.querySelectorAll('a[href]').length).toBeGreaterThan(0)
    })

  test('do Visionário em diante não há dias, missões nem liga', () => {
    for (const faixa of ['visionario', 'realizador'] as const) {
      const view = inicio(faixa, 'cheia')
      expect(view.queryByRole('heading', { name: /Seu dia|Sua semana/ }) === null).toBe(true)
      view.unmount()
    }
  })
})

describe('o dia', () => {
  test('três cartões: os dias, as missões e a liga, só com a posição da pessoa', () => {
    const view = inicio('explorador', 'cheia')
    expect(view.getByRole('heading', { name: 'Seu dia' })).toBeTruthy()
    expect(view.getByRole('heading', { name: '5 dias seguidos' })).toBeTruthy()
    expect(view.getByRole('heading', { name: 'Missões de hoje' })).toBeTruthy()
    expect(view.getByText('Você está em 5º lugar.')).toBeTruthy()
    expect(view.getByRole('link', { name: 'Ver a liga' }).getAttribute('href')).toBe(
      '/ranking#liga',
    )
  })

  test('o que a família escondeu some sem deixar buraco; sem nada, a parte some', () => {
    const sem = inicio('explorador', 'cheia', dia('explorador', { liga: null, dias: null }))
    expect(sem.queryByText(/Liga/) === null).toBe(true)
    expect(sem.queryByText(/dias seguidos/) === null).toBe(true)
    expect(sem.getByRole('heading', { name: 'Missões de hoje' })).toBeTruthy()
    sem.unmount()
    const vazio = inicio(
      'explorador',
      'cheia',
      dia('explorador', { liga: null, dias: null, missoes: [] }),
    )
    expect(vazio.queryByRole('heading', { name: 'Seu dia' }) === null).toBe(true)
  })

  test('missões todas feitas: o Explorador comemora e o convite é para criar', () => {
    const view = inicio('explorador', 'pronto')
    expect(view.getByRole('heading', { name: 'Você fez tudo de hoje!' })).toBeTruthy()
    expect(view.queryByRole('link', { name: 'Continuar' }) === null).toBe(true)
    expect(view.getByRole('link', { name: 'Criar do meu jeito' }).getAttribute('href')).toBe(
      '/criar',
    )
  })

  test('a meta do dia só no Inventor; o Arquiteto lê a semana', () => {
    const inventor = inicio('inventor', 'cheia')
    expect(inventor.getByText(/^Meta do dia: 20 de/)).toBeTruthy()
    inventor.unmount()
    const arquiteto = inicio('arquiteto', 'cheia')
    expect(arquiteto.getByRole('heading', { name: 'Sua semana' })).toBeTruthy()
    expect(arquiteto.getByText('Você fez 180 XP nesta semana.')).toBeTruthy()
    expect(arquiteto.queryByText(/^Meta do dia/) === null).toBe(true)
  })
})

describe('a primeira vez', () => {
  test('a Faísca começa pela trilha ou desenhando, com as três portas e os combinados', () => {
    const view = inicio('faisca', 'primeira')
    expect(view.getByRole('link', { name: 'Quero desenhar' }).getAttribute('href')).toBe('/pinta')
    expect(
      view.getByRole('navigation', { name: 'Aonde ir' }).querySelectorAll('a[href]'),
    ).toHaveLength(3)
    expect(view.getByText('Um adulto fica com você.')).toBeTruthy()
  })

  test('a pergunta guarda a resposta na conta e refaz a sugestão', async () => {
    const view = inicio('explorador', 'primeira', { preferencias: {} })
    fireEvent.click(view.getByRole('button', { name: 'Já montei' }))
    await waitFor(() => expect(releituras).toBe(1), { timeout: 5000 })
    expect(corpos).toEqual([{ platform: { version: 1, priorBlocks: true } }])
  })

  test('do Inventor em diante também pergunta se já escreveu código', async () => {
    const view = inicio('inventor', 'primeira', { preferencias: {} })
    fireEvent.click(view.getByRole('button', { name: /Já escrevi código/ }))
    await waitFor(() => expect(releituras).toBe(1), { timeout: 5000 })
    expect(corpos).toEqual([{ platform: { version: 1, priorBlocks: true, priorCode: true } }])
  })

  test('o tema do Inventor dá nome e partes ao primeiro projeto', async () => {
    const view = inicio('inventor', 'primeira', { preferencias: {} })
    fireEvent.click(view.getByRole('button', { name: 'Fundo do mar' }))
    await waitFor(() => expect(corpos).toHaveLength(1), { timeout: 5000 })
    expect(corpos[0]).toEqual({ platform: { version: 1, projectTheme: 'fundo-do-mar' } })
    view.unmount()
    const depois = inicio('inventor', 'primeira', {
      preferencias: { projectTheme: 'fundo-do-mar' },
    })
    expect(depois.getByText(/Base Submarina, em três partes/)).toBeTruthy()
  })

  test('quando não dá para guardar, a resposta volta e a página avisa', async () => {
    globalThis.fetch = (async () => new Response('{}', { status: 503 })) as unknown as typeof fetch
    const view = inicio('explorador', 'primeira', { preferencias: {} })
    fireEvent.click(view.getByRole('button', { name: 'Já montei' }))
    await view.findByText('Não conseguimos guardar agora. Tente de novo.', {}, { timeout: 5000 })
    expect(view.getByRole('button', { name: 'Já montei' }).getAttribute('aria-pressed')).toBe(
      'false',
    )
    expect(releituras).toBe(0)
  })
})

describe('o que pode faltar', () => {
  test('criações que não vieram: avisa, sem dizer que a pessoa não criou nada', () => {
    const view = inicio('construtor', 'faltou')
    expect(view.getByText('Suas criações não vieram agora')).toBeTruthy()
    expect(view.getByText('Elas continuam guardadas.')).toBeTruthy()
    expect(view.queryByText(/ainda não criou|primeira criação/i) === null).toBe(true)
  })

  test('sem os cursos, o destaque dá lugar ao aviso e o que há para continuar não some', () => {
    const view = inicio('realizador', 'sem-curso')
    expect(view.getByText('O seu curso não veio agora')).toBeTruthy()
    expect(view.getByRole('heading', { name: 'Minhas criações' })).toBeTruthy()
  })

  test('a porta Meu espaço abre enquanto o retrato ainda carrega', async () => {
    const { promise, resolve } = Promise.withResolvers<string>()
    function Retrato() {
      return <KidsAvatar photoUrl={use(promise)} />
    }
    const view = await act(async () =>
      inicio('faisca', 'cheia', {
        avatar: (
          <Suspense fallback={<KidsAvatar />}>
            <Retrato />
          </Suspense>
        ),
      }),
    )
    const porta = view.getByRole('link', { name: /Meu espaço/ })
    expect(porta.getAttribute('href')).toBe('/perfil')
    expect(porta.querySelector('svg title')?.textContent).toBe('Avatar padrão')
    await act(async () => resolve('/avatar-lia.webp'))
    expect(porta.querySelector('img')?.getAttribute('src')).toBe('/avatar-lia.webp')
  })
})

test('a hipótese em aberto do Inventor vem do aparelho e leva à aula dela', async () => {
  window.localStorage.setItem(
    chaveDoDiario(EU) as string,
    JSON.stringify([
      {
        id: 'i1',
        quando: '2026-12-11T10:00:00Z',
        onde: 'Investigar o erro',
        href: '/cursos/c/aulas/a',
        caso: 'Drone 2 com velocidade 6',
        esperava: 'Que virasse',
        hipotese: 'Com 6 ele pula a parede.',
        rotulo: 'suponho',
        mudanca: '',
        resultado: '',
        estado: 'aberta',
      },
    ]),
  )
  const view = inicio('inventor', 'cheia')
  await waitFor(() =>
    expect(view.container.querySelector('a[href="/cursos/c/aulas/a"]') !== null).toBe(true),
  )
  expect(view.getByText(/Com 6 ele pula a parede\./)).toBeTruthy()
})

test('o encontro ao vivo e o aviso da família aparecem no dia deles', () => {
  const view = inicio('explorador', 'ao-vivo', { avisoDaFamilia: true })
  expect(view.getByRole('heading', { name: 'Sua oficina ao vivo' })).toBeTruthy()
  expect(view.getByText('Sua família vê o que você faz aqui e quanto tempo você usa.')).toBeTruthy()
})
