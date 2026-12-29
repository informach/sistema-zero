import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { AGE_BAND_DEFAULT_CAPABILITIES, AGE_BANDS, isAgeBand } from '@sistemazero/core/age-bands'
import {
  type AgeBandSettingsView,
  ageBandSettingsViews,
  type BandCoverageView,
  type LearningAreaView,
} from '@sistemazero/core/band-authoring'
import type {
  BandTrackMatrixView,
  BandTrackSummary,
  BandTrackView,
} from '@sistemazero/core/band-tracks'

if (typeof document === 'undefined') GlobalRegistrator.register()
if (window.location.href === 'about:blank') {
  ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost/admin/faixas',
  )
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  value: true,
  writable: true,
  configurable: true,
})

const replaced: string[] = []
const pushed: string[] = []
const nextNavigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nextNavigation,
  useRouter: () => ({
    back: () => {},
    forward: () => {},
    prefetch: () => {},
    push: (href: string) => pushed.push(href),
    refresh: () => {},
    replace: (href: string) => replaced.push(href),
  }),
}))

const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { FaixasClient } = await import('../src/app/admin/faixas/faixas-client')
const { MatrizClient } = await import('../src/app/admin/faixas/matriz/matriz-client')
const { RecursosClient } = await import('../src/app/admin/faixas/recursos/recursos-client')
const { CoberturaClient } = await import('../src/app/admin/faixas/cobertura/cobertura-client')
const { TrackEditor } = await import('../src/app/admin/faixas/trilhas/track-editor')
const { ForaDeTrilhaClient } = await import(
  '../src/app/admin/faixas/fora-de-trilha/fora-de-trilha-client'
)

/** Faixas e trilhas no Admin (trilhas por faixa, U4: pranchas Adm-Faixas, Matriz, Trilha, Recursos e Cobertura). */

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const PREV = id(1)
const TRACK = id(2)
const NEXT = id(3)
const PAIS = id(4)
const FAISCA = id(5)
const LOOSE = id(10)
const NOBAND = id(11)
const NAVE = id(20)
const PATRULHA = id(21)
const NEW_TRACK = id(30)

const bands: AgeBandSettingsView[] = ageBandSettingsViews(new Map())
const area = (patch: Partial<LearningAreaView> & Pick<LearningAreaView, 'slug' | 'name'>) => ({
  fromBand: 'faisca' as const,
  toBand: 'visionario' as const,
  audience: 'learners' as const,
  sortOrder: 0,
  archived: false,
  ...patch,
})
const areas: LearningAreaView[] = [
  area({ slug: 'criacao-de-jogos', name: 'Criação de Jogos', toBand: 'realizador' }),
  area({ slug: 'ciencias', name: 'Ciências', fromBand: 'explorador', sortOrder: 40 }),
  area({
    slug: 'para-pais',
    name: 'Autismo, TDAH, vida digital e aprender em casa',
    fromBand: 'realizador',
    toBand: 'realizador',
    audience: 'parents',
    sortOrder: 100,
  }),
]

const summary = (patch: Partial<BandTrackSummary> & Pick<BandTrackSummary, 'id' | 'name'>) => ({
  audience: 'kids' as const,
  areaSlug: 'criacao-de-jogos',
  ageBand: 'faisca' as const,
  nextTrackId: null,
  status: 'published' as const,
  archived: false,
  items: 3,
  challenges: 0,
  ...patch,
})
const matrix: BandTrackMatrixView = {
  tracks: [
    summary({ id: FAISCA, name: 'Criação de Jogos · Faísca', items: 6, nextTrackId: PREV }),
    summary({
      id: PREV,
      name: 'Criação de Jogos · Explorador',
      ageBand: 'explorador',
      items: 8,
      challenges: 1,
    }),
    summary({
      id: TRACK,
      name: 'Criação de Jogos · Construtor',
      ageBand: 'construtor',
      items: 2,
      challenges: 1,
    }),
    summary({
      id: NEXT,
      name: 'Criação de Jogos · Inventor',
      ageBand: 'inventor',
      status: 'draft',
    }),
    summary({
      id: PAIS,
      name: 'Autismo no dia a dia',
      areaSlug: 'para-pais',
      ageBand: 'realizador',
      audience: 'adult',
      items: 5,
    }),
  ],
  itemsWithoutTrack: [
    { kind: 'course', id: LOOSE, title: 'Corrida Infinita', ageBand: 'construtor' },
    { kind: 'course', id: NOBAND, title: 'Escudo temporário', ageBand: null },
  ],
  activitiesWithoutTrack: [
    {
      kind: 'activity',
      id: id(20),
      title: 'Placar com vidas',
      libraryId: id(30),
      libraryTitle: 'Regras de jogo',
      ageBand: 'construtor',
      publishedAt: '2027-02-24T15:00:00.000Z',
    },
    {
      kind: 'activity',
      id: id(21),
      title: 'Desenho com simetria',
      libraryId: id(31),
      libraryTitle: 'Arte com regras',
      ageBand: null,
      publishedAt: '2027-02-20T15:00:00.000Z',
    },
    {
      kind: 'library',
      id: id(30),
      title: 'Regras de jogo',
      libraryId: id(30),
      libraryTitle: 'Regras de jogo',
      ageBand: 'construtor',
      publishedAt: '2027-02-01T15:00:00.000Z',
      activities: 12,
    },
  ],
}

const trackView: BandTrackView = {
  id: TRACK,
  name: 'Criação de Jogos · Construtor',
  objective: 'Jogos de nave, reciclagem e o seu primeiro jogo do seu jeito.',
  audience: 'kids',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'construtor',
  nextTrackId: NEXT,
  goals: ['Fazer a nave desviar e atirar', 'Guardar pontos e vidas'],
  status: 'published',
  featured: false,
  archived: false,
  sortOrder: 0,
  version: 4,
  updatedAt: '2026-12-07T12:00:00.000Z',
  items: [
    {
      kind: 'course',
      id: NAVE,
      title: 'Nave Contra Asteroides',
      state: 'live',
      ageBand: 'construtor',
      allAges: false,
      challenge: true,
      position: 0,
    },
    {
      kind: 'course',
      id: PATRULHA,
      title: 'Patrulha Espacial',
      state: 'live',
      ageBand: 'construtor',
      allAges: false,
      challenge: false,
      position: 1,
    },
  ],
}

const coverage = (band: string): BandCoverageView => ({
  band: isAgeBand(band) ? band : 'faisca',
  components: [
    {
      component: 'EF:CO',
      label: 'Computação',
      total: 3,
      covered: 1,
      skills: [
        {
          code: 'EF02CO02',
          text: 'Criar e simular algoritmos com repetições simples',
          items: [{ kind: 'course', id: NAVE, title: 'Moedas no caminho' }],
        },
        { code: 'EF03CO04', text: 'Relacionar o conceito de informação com o de dado', items: [] },
        { code: 'EF03CO07', text: 'Usar navegadores para pesquisar', items: [] },
      ],
    },
  ],
  socio: [
    {
      skill: 'pedir-ajuda',
      label: 'Pedir ajuda',
      items: [{ kind: 'course', id: NAVE, title: 'A Chave do Farol' }],
    },
    { skill: 'rever-uma-decisao', label: 'Rever uma decisão', items: [] },
  ],
})

type Call = { url: string; method: string; body: unknown }
const calls: Call[] = []
type Reply = { status: number; body: unknown }
let override: (call: Call) => Reply | undefined = () => undefined
const originalFetch = globalThis.fetch

function route(call: Call): Reply {
  const path = call.url.split('?')[0] ?? ''
  const ok = (body: unknown): Reply => ({ status: 200, body })
  if (path === '/api/members/faixas') return ok({ bands, areas })
  if (path === '/api/members/faixas/trilhas' && call.method === 'GET') return ok(matrix)
  if (path === '/api/members/faixas/ferramentas')
    return ok({
      bands: AGE_BANDS.map((band) => ({
        band,
        capabilities: AGE_BAND_DEFAULT_CAPABILITIES[band],
        revision: null,
      })),
    })
  if (path.startsWith('/api/members/faixas/cobertura/'))
    return ok(coverage(path.split('/').pop() ?? ''))
  if (path === `/api/members/faixas/trilhas/${TRACK}`) return ok(trackView)
  if (path === `/api/members/faixas/trilhas/${TRACK}/quem-comecou`)
    return ok({ trackId: TRACK, started: 32, continued: null })
  if (path === `/api/members/faixas/trilhas/${PREV}`)
    return ok({ ...trackView, id: PREV, ageBand: 'explorador', nextTrackId: TRACK, items: [] })
  if (path === '/api/members/courses') return ok({ items: [], total: 0 })
  return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Não encontrado.' } } }
}

function serve() {
  calls.length = 0
  globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input)
    const method = init?.method ?? 'GET'
    const call = { url, method, body: init?.body ? JSON.parse(String(init.body)) : null }
    calls.push(call)
    const reply = override(call) ?? route(call)
    return Promise.resolve(
      new Response(JSON.stringify(reply.body), {
        status: reply.status,
        headers: { 'content-type': 'application/json' },
      }),
    )
  }) as typeof fetch
}

const flush = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
async function settle() {
  for (let i = 0; i < 8; i += 1) await flush()
}

async function mount(node: React.ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(node))
  await settle()
  return root
}

const text = () => document.body.textContent ?? ''
const byText = (selector: string, label: string) =>
  [...document.querySelectorAll(selector)].filter((el) => el.textContent?.trim() === label)
const button = (label: string) => byText('button', label)[0] as HTMLButtonElement | undefined
const click = async (el: Element | null | undefined) => {
  if (!el) throw new Error('elemento não encontrado')
  await act(async () => (el as HTMLElement).click())
  await settle()
}
const setValue = async (el: Element | null, value: string) => {
  await act(async () => {
    if (!el) throw new Error('campo não encontrado')
    const proto =
      el instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : el instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value)
    el.dispatchEvent(
      new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }),
    )
  })
  await settle()
}
const sent = (method: string, path: string) =>
  calls.filter((call) => call.method === method && call.url === path).map((call) => call.body)
const input = (selector: string) => document.querySelector(selector) as HTMLInputElement | null

beforeEach(() => {
  replaced.length = 0
  override = () => undefined
  serve()
})
afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('Faixas', () => {
  test('oferta distingue lacunas da faixa e a preparação das trilhas', async () => {
    const root = await mount(<FaixasClient currentRole="staff" />)
    expect(text()).toContain('Oferta de Faísca')
    expect(text()).toContain('Publicadas: 1 · Em preparação: 0')
    expect(document.querySelector('a[href="/admin/faixas/guia?faixa=faisca"]')).not.toBeNull()
    await click(document.querySelector('[aria-label="Ver faixa Inventor"]') as HTMLButtonElement)
    expect(text()).toContain('Oferta de Inventor')
    expect(text()).toContain('Publicadas: 0 · Em preparação: 1')
    expect(text()).toContain('Áreas sem trilha publicada nesta faixa: Criação de Jogos, Ciências')
    await act(async () => root.unmount())
  })
  test('a tabela das faixas, sem número que o servidor não manda, e quem só lê vê tudo apagado', async () => {
    const root = await mount(<FaixasClient currentRole="staff" />)
    const rows = [...document.querySelectorAll('tbody tr')].map((row) =>
      [...row.querySelectorAll('td')].slice(0, 4).map((cell) => cell.textContent?.trim()),
    )
    expect(rows[0]).toEqual(['Faísca', '5 e 6 anos', 'Ed. Infantil e 1º ano', '1'])
    expect(rows[2]).toEqual(['Construtor', '9 e 10 anos', '4º e 5º ano', '1'])
    expect(rows[6]).toEqual(['Realizador', '18 anos ou mais', 'Adultos', '1'])
    expect(text().includes('Pessoas')).toBe(false)
    expect(text()).toContain('Só leitura')
    expect(button('Salvar')?.disabled).toBe(true)
    expect(button('Nova área')?.disabled).toBe(true)
    expect(text()).toContain('Explorador a Visionário')
    expect(text()).toContain('Realizador · trilhas para pais')
    await act(async () => root.unmount())
  })

  test('editar a faixa manda só o que mudou', async () => {
    override = (call) =>
      call.method === 'PATCH' && call.url === '/api/members/faixas/explorador'
        ? { status: 200, body: { ...bands[1], displayName: 'Exploradores' } }
        : undefined
    const root = await mount(<FaixasClient currentRole="admin" />)
    await click(document.querySelector('[aria-label="Editar faixa Explorador"]'))
    expect(text()).toContain('Editar faixa Explorador')
    expect(button('Salvar')?.disabled).toBe(true)
    await setValue(input('#faixa-explorador-nome'), 'Exploradores')
    await click(button('Salvar'))
    expect(sent('PATCH', '/api/members/faixas/explorador')).toEqual([
      { displayName: 'Exploradores' },
    ])
    expect(text()).toContain('Editar faixa Exploradores')
    await act(async () => root.unmount())
  })

  test('nova área com o código tirado do nome', async () => {
    override = (call) =>
      call.method === 'POST' && call.url === '/api/members/faixas/areas'
        ? { status: 200, body: { ...(call.body as object), sortOrder: 110, archived: false } }
        : undefined
    const root = await mount(<FaixasClient currentRole="admin" />)
    await click(button('Nova área'))
    await setValue(input('#area-nome'), 'Robótica')
    expect(input('#area-codigo')?.value).toBe('robotica')
    await click(button('Criar área'))
    expect(sent('POST', '/api/members/faixas/areas')).toEqual([
      {
        slug: 'robotica',
        name: 'Robótica',
        fromBand: 'faisca',
        toBand: 'visionario',
        audience: 'learners',
      },
    ])
    expect(byText('span', 'Robótica').length > 0).toBe(true)
    await act(async () => root.unmount())
  })
})

describe('Matriz de trilhas', () => {
  test('células, itens sem trilha e trilhas para adultos', async () => {
    const root = await mount(<MatrizClient currentRole="admin" />)
    const criar = document.querySelector(
      '[aria-label="Criar a trilha de Ciências na faixa Inventor"]',
    ) as HTMLAnchorElement | null
    expect(criar?.getAttribute('href')).toBe(
      '/admin/faixas/trilhas/nova?area=ciencias&faixa=inventor',
    )
    expect(text()).toContain('não se aplica')
    const faisca = document.querySelector(`a[href="/admin/faixas/trilhas/${FAISCA}"]`)
    expect(faisca?.textContent).toBe('6 itens1 desafio')
    const construtor = document.querySelector(`a[href="/admin/faixas/trilhas/${TRACK}"]`)
    // A trilha seguinte (Inventor) é rascunho: os desafios dela ainda não contam.
    expect(construtor?.textContent).toBe('2 itenssem desafio')
    expect(text()).toContain('Autismo no dia a dia')
    expect(text()).toContain('5 cursos · no ar')
    expect(
      document
        .querySelector(`a[href="/admin/membros/cursos/${NOBAND}?aba=faixa"]`)
        ?.textContent?.trim(),
    ).toBe('Dar faixa')
    await click(button('Pôr numa trilha'))
    const escolher = document.querySelector(
      `a[href="/admin/faixas/trilhas/${TRACK}?acrescentar=course%3A${LOOSE}"]`,
    )
    expect(escolher?.textContent?.trim()).toBe('Escolher')
    await act(async () => root.unmount())
  })

  test('quem só lê não cria', async () => {
    const root = await mount(<MatrizClient currentRole="staff" />)
    expect(button('Nova trilha')?.disabled).toBe(true)
    expect(document.querySelector('[aria-label^="Criar a trilha"]') === null).toBe(true)
    expect(text()).toContain('sem trilha')
    expect(button('Pôr numa trilha')?.disabled).toBe(true)
    await act(async () => root.unmount())
  })
})

describe('Recursos das ferramentas', () => {
  test('aponta a dependência que o servidor recusaria e salva só a faixa que mudou', async () => {
    override = (call) =>
      call.method === 'PUT'
        ? { status: 200, body: { band: 'faisca', ...(call.body as object) } }
        : undefined
    const root = await mount(<RecursosClient currentRole="admin" />)
    expect((document.querySelector('#recurso-pinta-construtor') as HTMLSelectElement).value).toBe(
      'complete',
    )
    expect((document.querySelector('#recurso-molda-arquiteto') as HTMLSelectElement).value).toBe(
      'professional',
    )
    expect(button('Salvar')?.disabled).toBe(true)
    await click(document.querySelector('#recurso-pensa-faisca'))
    expect(text()).toContain('Faísca: Planejador com Zappy precisa de Zappy no Estúdio e no Pensa.')
    expect(button('Salvar')?.disabled).toBe(true)
    await click(document.querySelector('#recurso-ai-faisca'))
    expect(button('Salvar')?.disabled).toBe(false)
    await click(button('Salvar'))
    expect(
      calls.filter((call) => call.method === 'PUT').map((call) => [call.url, call.body]),
    ).toEqual([
      [
        '/api/members/faixas/faisca/ferramentas',
        { capabilities: ['studio', 'pinta', 'molda', 'pensa', 'ai'], expectedRevision: null },
      ],
    ])
    expect(button('Salvar')?.disabled).toBe(true)
    await act(async () => root.unmount())
  })
})

describe('Cobertura da BNCC', () => {
  test('cartões, o que falta e a troca de faixa', async () => {
    const root = await mount(<CoberturaClient />)
    expect(text()).toContain('Faísca usa a referência da Educação Infantil e do 1º ano')
    expect(text()).toContain('1 de 3')
    expect(text()).toContain('Faltam EF03CO04 e EF03CO07.')
    expect(text()).toContain('Falta Rever uma decisão.')
    expect(text()).toContain('EF02CO02')
    await click(button('Só as que faltam'))
    expect(text().includes('EF02CO02')).toBe(false)
    expect(text()).toContain('EF03CO04')
    expect(byText('span', 'sem item').length).toBe(2)
    await click(button('Inventor'))
    expect(calls.some((call) => call.url === '/api/members/faixas/cobertura/inventor')).toBe(true)
    expect(text()).toContain('Inventor usa a referência do 6º e do 7º ano')
    await act(async () => root.unmount())
  })
})

describe('Editar trilha', () => {
  test('desafios para a faixa anterior, a trilha anterior e publicar alterações', async () => {
    override = (call) =>
      call.method === 'PATCH'
        ? {
            status: 200,
            body: {
              ...trackView,
              version: 5,
              items: trackView.items.map((item) => ({ ...item, challenge: true })),
            },
          }
        : undefined
    const root = await mount(<TrackEditor trackId={TRACK} currentRole="admin" />)
    expect(input('#trilha-nome')?.value).toBe('Criação de Jogos · Construtor')
    expect((document.querySelector('#trilha-seguinte') as HTMLSelectElement).value).toBe(NEXT)
    expect(byText('label', 'Desafio para Explorador').length).toBe(2)
    expect(text()).toContain('A trilha desafio do Explorador')
    expect(text()).toContain('Criação de Jogos · Explorador aponta para esta como trilha seguinte.')
    // Quem já começou (lote FE): a linha com o piso de privacidade, e só os cursos contam.
    expect(text()).toContain(
      'Começaram: 32 crianças · Seguiram para outro curso da trilha: não exibido por privacidade',
    )
    expect(text()).toContain('só os cursos da trilha: as atividades não entram')
    const statsReads = () =>
      calls.filter((call) => call.url === `/api/members/faixas/trilhas/${TRACK}/quem-comecou`)
        .length
    expect(statsReads()).toBe(1)
    expect(button('Publicar alterações')?.disabled).toBe(true)
    await click(document.querySelector(`#desafio-course-${PATRULHA}`))
    expect(button('Publicar alterações')?.disabled).toBe(false)
    await click(button('Publicar alterações'))
    expect(sent('PATCH', `/api/members/faixas/trilhas/${TRACK}`)).toEqual([
      {
        version: 4,
        items: [
          { kind: 'course', id: NAVE, challenge: true },
          { kind: 'course', id: PATRULHA, challenge: true },
        ],
      },
    ])
    expect(button('Publicar alterações')?.disabled).toBe(true)
    // Os itens mudaram: os números são lidos de novo.
    expect(statsReads()).toBe(2)
    await act(async () => root.unmount())
  })

  test('os números de quem já começou não carregaram: a trilha segue editável', async () => {
    override = (call) =>
      call.url.endsWith('/quem-comecou')
        ? { status: 502, body: { error: { code: 'UPSTREAM_CONTRACT', message: 'Fora.' } } }
        : undefined
    const root = await mount(<TrackEditor trackId={TRACK} currentRole="staff" />)
    expect(text()).toContain('Os números da trilha não carregaram.')
    expect(input('#trilha-nome')?.value).toBe('Criação de Jogos · Construtor')
    await act(async () => root.unmount())
  })

  test('reordenar e tirar itens', async () => {
    const root = await mount(<TrackEditor trackId={TRACK} currentRole="admin" />)
    await click(document.querySelector('[aria-label="Descer Nave Contra Asteroides"]'))
    const titles = () =>
      [...document.querySelectorAll('ol li p.font-bold')].map((el) => el.textContent)
    expect(titles()).toEqual(['Patrulha Espacial', 'Nave Contra Asteroides'])
    await click(document.querySelector('[aria-label="Tirar Patrulha Espacial"]'))
    expect(titles()).toEqual(['Nave Contra Asteroides'])
    expect(button('Publicar alterações')?.disabled).toBe(false)
    await act(async () => root.unmount())
  })

  test('"Pôr numa trilha" acrescenta o item no fim e limpa o endereço', async () => {
    window.history.replaceState(
      null,
      '',
      `/admin/faixas/trilhas/${TRACK}?acrescentar=course:${LOOSE}`,
    )
    const root = await mount(
      <TrackEditor trackId={TRACK} currentRole="admin" append={`course:${LOOSE}`} />,
    )
    expect(text()).toContain('Corrida Infinita')
    expect(window.location.pathname + window.location.search).toBe(`/admin/faixas/trilhas/${TRACK}`)
    expect(button('Publicar alterações')?.disabled).toBe(false)
    await act(async () => root.unmount())
  })

  test('outra pessoa mudou antes: a tela diz e oferece abrir de novo', async () => {
    override = (call) =>
      call.method === 'PATCH'
        ? {
            status: 409,
            body: {
              error: {
                code: 'BAND_TRACK_CONFLICT',
                message: 'Outra pessoa mudou esta trilha enquanto você editava.',
              },
            },
          }
        : undefined
    const root = await mount(<TrackEditor trackId={TRACK} currentRole="admin" />)
    await setValue(input('#trilha-nome'), 'Jogos do Construtor')
    await click(button('Publicar alterações'))
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(
      'Outra pessoa mudou esta trilha',
    )
    const reads = calls.filter(
      (call) => call.url === `/api/members/faixas/trilhas/${TRACK}` && call.method === 'GET',
    ).length
    await click(button('Abrir de novo'))
    expect(
      calls.filter(
        (call) => call.url === `/api/members/faixas/trilhas/${TRACK}` && call.method === 'GET',
      ).length,
    ).toBe(reads + 1)
    await act(async () => root.unmount())
  })

  test('a trilha nova vem da célula "criar" e nasce como rascunho', async () => {
    override = (call) =>
      call.method === 'POST' && call.url === '/api/members/faixas/trilhas'
        ? { status: 200, body: { ...trackView, id: NEW_TRACK, status: 'draft', version: 1 } }
        : undefined
    const root = await mount(
      <TrackEditor
        trackId={null}
        currentRole="admin"
        initial={{ area: 'ciencias', faixa: 'inventor' }}
      />,
    )
    expect(input('#trilha-nome')?.value).toBe('Ciências · Inventor')
    expect((document.querySelector('#trilha-area') as HTMLSelectElement).value).toBe('ciencias')
    expect(button('Salvar rascunho')?.disabled).toBe(true)
    await setValue(input('#trilha-frase'), 'Luz, som e o farol que guia o barco.')
    await setValue(document.querySelector('#trilha-metas'), 'Ver a luz\nOuvir o som')
    await click(button('Salvar rascunho'))
    expect(sent('POST', '/api/members/faixas/trilhas')).toEqual([
      {
        name: 'Ciências · Inventor',
        objective: 'Luz, som e o farol que guia o barco.',
        audience: 'kids',
        areaSlug: 'ciencias',
        ageBand: 'inventor',
        nextTrackId: null,
        goals: ['Ver a luz', 'Ouvir o som'],
        items: [],
      },
    ])
    expect(replaced).toEqual([`/admin/faixas/trilhas/${NEW_TRACK}`])
    // A trilha nova ainda não tem números.
    expect(text().includes('Quem já começou')).toBe(false)
    expect(calls.some((call) => call.url.endsWith('/quem-comecou'))).toBe(false)
    await act(async () => root.unmount())
  })

  test('quem só lê vê a trilha com tudo apagado', async () => {
    const root = await mount(<TrackEditor trackId={TRACK} currentRole="staff" />)
    expect(text()).toContain('Só leitura')
    expect(input('#trilha-nome')?.disabled).toBe(true)
    expect(button('Publicar alterações') === undefined).toBe(true)
    expect(button('Adicionar etapa')?.disabled).toBe(true)
    await act(async () => root.unmount())
  })
})

describe('Biblioteca inteira e atividades fora de trilha (Marco B)', () => {
  test('"Adicionar etapa" tem Curso, Atividade e Biblioteca inteira', async () => {
    const root = await mount(<TrackEditor trackId={TRACK} currentRole="admin" />)
    await click(button('Adicionar etapa'))
    const options = [...document.querySelectorAll('[aria-label="Tipo de etapa"] button')].map(
      (el) => el.querySelector('span span')?.textContent,
    )
    expect(options).toEqual(['Curso', 'Atividade', 'Biblioteca inteira'])
    await act(async () => root.unmount())
  })

  test('"Pôr numa trilha" da biblioteca inteira entra no fim com o número de atividades', async () => {
    window.history.replaceState(
      null,
      '',
      `/admin/faixas/trilhas/${TRACK}?acrescentar=library:${id(30)}`,
    )
    const root = await mount(
      <TrackEditor trackId={TRACK} currentRole="admin" append={`library:${id(30)}`} />,
    )
    expect(text()).toContain('Regras de jogo')
    expect(text()).toContain('Biblioteca inteira · 12 atividades publicadas')
    await act(async () => root.unmount())
  })

  test('a lista: abas, filtros e o diálogo com as trilhas da faixa', async () => {
    pushed.length = 0
    const root = await mount(<ForaDeTrilhaClient currentRole="admin" />)
    expect(text()).toContain('Atividades (2)')
    expect(text()).toContain('Bibliotecas inteiras (1)')
    expect(text()).toContain('Placar com vidas')
    expect(text()).toContain('sem faixa ainda')
    expect(text().includes('12 atividades')).toBe(false)
    await click(
      [...document.querySelectorAll('[role="tab"]')].find((el) =>
        el.textContent?.startsWith('Bibliotecas'),
      ) ?? null,
    )
    expect(text()).toContain('12 atividades')
    expect(text().includes('Placar com vidas')).toBe(false)
    await click(button('Pôr numa trilha'))
    expect(text()).toContain('Pôr numa trilha: Regras de jogo')
    await click(button('Escolher'))
    expect(pushed).toEqual([`/admin/faixas/trilhas/${TRACK}?acrescentar=library%3A${id(30)}`])
    await act(async () => root.unmount())
  })
})

describe('as unidades da trilha (Marco B, B5)', () => {
  test('nova unidade, renomear, mover item, prêmio próprio e o PATCH com unidades e itens', async () => {
    const root = await mount(<TrackEditor trackId={TRACK} currentRole="admin" />)
    // Sem unidades, a "Unidade 1" implícita com os itens de antes.
    expect(text()).toContain('Unidade 1')
    await click(button('Nova unidade'))
    const titulos = [...document.querySelectorAll<HTMLInputElement>('input[id^="unidade-titulo-"]')]
    expect(titulos.map((el) => el.value)).toEqual(['Unidade 1', 'Unidade 2'])
    // Mover o segundo item para a Unidade 2.
    const mover = document.querySelector<HTMLSelectElement>(
      '[aria-label="Unidade de Patrulha Espacial"]',
    )
    const segunda = titulos[1]?.id.replace('unidade-titulo-', '') ?? ''
    await act(async () => {
      if (!mover) throw new Error('sem seletor')
      mover.value = segunda
      mover.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await settle()
    // Todo baú é o da unidade, também o da última (decisão da dona, 12/12); prêmio próprio.
    expect(text().includes('Baú da trilha')).toBe(false)
    expect(text()).toContain('Baú da unidade')
    await click(document.querySelector(`#bau-padrao-${segunda}`))
    expect(input(`#bau-xp-${segunda}`)?.value).toBe('60')
    calls.length = 0
    await click(button('Publicar alterações'))
    const patch = calls.find((call) => call.method === 'PATCH')?.body as {
      units?: { id: string; title: string; chest: unknown }[]
      items?: { id: string; unit?: string }[]
    }
    expect(patch?.units?.map((unit) => [unit.title, unit.chest])).toEqual([
      ['Unidade 1', null],
      ['Unidade 2', { xp: 60, coins: 35 }],
    ])
    expect(patch?.items?.map((item) => item.unit)).toEqual([patch?.units?.[0]?.id, segunda])
    await act(async () => root.unmount())
  })
})

describe('o resumo e a animação da unidade (Marco B, B6)', () => {
  test('resumo vai no PATCH; o envio da animação fica em cada unidade', async () => {
    const root = await mount(<TrackEditor trackId={TRACK} currentRole="admin" />)
    await click(button('Nova unidade'))
    const resumos = [...document.querySelectorAll<HTMLInputElement>('input[id^="unidade-resumo-"]')]
    expect(resumos).toHaveLength(2)
    expect(document.querySelectorAll('input[id^="unidade-animacao-"]')).toHaveLength(2)
    await setValue(resumos[0] ?? null, 'Mover o herói e contar pontos.')
    calls.length = 0
    await click(button('Publicar alterações'))
    const patch = calls.find((call) => call.method === 'PATCH')?.body as {
      units?: { summary: string | null; animation: unknown }[]
    }
    expect(patch?.units?.map((unit) => [unit.summary, unit.animation])).toEqual([
      ['Mover o herói e contar pontos.', null],
      [null, null],
    ])
    await act(async () => root.unmount())
  })
})
