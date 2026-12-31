import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { useFocusMode } from '@/components/kids/focus-mode'
import {
  BarraDoCelular,
  TopoChegando,
  TopoDoCelular,
} from '@/components/kids/moldura/menu-do-celular'
import { GrupoDoMenu, MenuLateral } from '@/components/kids/moldura/menu-lateral'
import { menuDoLadoDesde } from '@/components/kids/moldura/use-menu-da-pagina'
import { NAV_ITEMS, type NavItem, visibleChildren } from '@/components/kids/nav'
import { contaDe, Moldura, NUMEROS, rotaDoContexto } from './apoio'

const fetchDeAntes = globalThis.fetch
let devolveRota = () => {}
beforeAll(async () => {
  devolveRota = await rotaDoContexto()
  globalThis.fetch = (async () => new Response('{}', { status: 404 })) as unknown as typeof fetch
})
afterAll(() => {
  globalThis.fetch = fetchDeAntes
  devolveRota()
})
afterEach(cleanup)

const semDias = {
  ...NUMEROS,
  parentControls: { ...DEFAULT_PARENT_CONTROLS, streak: false },
} as typeof NUMEROS

describe('o menu do lado', () => {
  test('é o mesmo nas sete faixas: a mesma peça, com o ladrilho colorido em cada parte', () => {
    for (const faixa of AGE_BANDS) {
      const { container } = render(
        <Moldura>
          <MenuLateral conta={contaDe(faixa)} />
        </Moldura>,
      )
      const menu = container.querySelector('#kids-app-sidebar')
      expect(menu?.getAttribute('data-band')).toBe(faixa)
      const nav = within(screen.getByRole('navigation', { name: 'Navegação principal' }))
      expect(nav.getByText('Início').closest('.kz-menu__item') !== null).toBe(true)
      expect(container.querySelectorAll('nav > * .kz-ladrilho').length).toBeGreaterThan(3)
      cleanup()
    }
  })

  test('os números ficam no pé do Arquiteto em diante; antes, moram no Início', () => {
    for (const faixa of AGE_BANDS) {
      render(
        <Moldura>
          <MenuLateral conta={contaDe(faixa)} />
        </Moldura>,
      )
      expect([faixa, screen.queryAllByRole('img', { name: '1.240 XP' }).length]).toEqual([
        faixa,
        ['arquiteto', 'visionario', 'realizador'].includes(faixa) ? 1 : 0,
      ])
      cleanup()
    }
  })

  test('com os dias seguidos escondidos pela família, ficam o XP e as moedas', () => {
    render(
      <Moldura>
        <MenuLateral conta={contaDe('arquiteto', { gamification: semDias })} />
      </Moldura>,
    )
    expect(screen.queryAllByRole('img', { name: /dias? seguidos?/ }).length).toBe(0)
    expect(screen.getAllByRole('img', { name: '1.240 XP' }).length).toBe(1)
    expect(screen.getAllByRole('img', { name: '30 moedas' }).length).toBe(1)
  })

  test('o Arquipélago só aparece com a liberação, e aceso na página dele', () => {
    for (const faixa of AGE_BANDS) {
      const view = render(
        <Moldura rota="/arquipelago">
          <MenuLateral conta={contaDe(faixa)} arquipelagoLiberado />
        </Moldura>,
      )
      const link = screen.getByRole('link', { name: 'Arquipélago' })
      expect(link.getAttribute('href')).toBe('/arquipelago')
      expect(link.getAttribute('aria-current')).toBe('page')
      view.rerender(
        <Moldura rota="/arquipelago">
          <MenuLateral conta={contaDe(faixa)} />
        </Moldura>,
      )
      expect(screen.queryAllByRole('link', { name: 'Arquipélago' }).length).toBe(0)
      cleanup()
    }
  })

  test('recolhido, ele fica inerte: o Tab não passa por links que ninguém vê', () => {
    const { container } = render(
      <Moldura rota="/quarto">
        <MenuLateral conta={contaDe('inventor')} />
      </Moldura>,
    )
    const menu = container.querySelector('#kids-app-sidebar')
    expect(menu?.getAttribute('aria-hidden')).toBe('true')
    expect(menu?.hasAttribute('inert')).toBe(true)
  })

  test('a ajuda tem o nome da faixa e acende na página dela', () => {
    render(
      <Moldura rota="/como-fazer/pinta-camada">
        <MenuLateral conta={contaDe('faisca')} />
        <MenuLateral conta={contaDe('inventor')} />
      </Moldura>,
    )
    for (const nome of ['Me ajuda', 'Como fazer']) {
      const link = screen.getByRole('link', { name: nome })
      expect(link.getAttribute('href')).toBe('/como-fazer')
      expect(link.getAttribute('aria-current')).toBe('page')
    }
  })
})

describe('um grupo do menu', () => {
  const criar = NAV_ITEMS.find((item) => item.href === '/criar') as NavItem
  const grupo = (aberto: boolean, onMudar: (aberto: boolean) => void) => (
    <GrupoDoMenu
      item={criar}
      filhos={visibleChildren(criar, ['estudio-completo', 'pinta'])}
      pathname="/estudio"
      aberto={aberto}
      onMudar={onMudar}
    />
  )

  test('o clique no nome avisa que abriu, em vez de navegar', () => {
    // Decisão da dona: o nome do grupo ABRE; a página da parte é o primeiro filho.
    const avisos: boolean[] = []
    render(grupo(false, (aberto) => avisos.push(aberto)))
    expect(screen.getByText('Criar').closest('a') === null).toBe(true)
    fireEvent.click(screen.getByText('Criar'))
    expect(avisos).toEqual([true])
  })

  test('fechar por fora NÃO volta como escolha da criança', () => {
    const avisos: boolean[] = []
    const view = render(grupo(true, (aberto) => avisos.push(aberto)))
    view.rerender(grupo(false, (aberto) => avisos.push(aberto)))
    // ⚠️ O happy-dom não dispara o `toggle` quando o atributo muda pelo React; o navegador dispara.
    // Sem simular aqui, este caso passaria com e sem o conserto.
    const details = view.container.querySelector('details')
    expect(details?.open).toBe(false)
    if (details) fireEvent(details, new Event('toggle'))
    expect(avisos).toEqual([])
  })

  test('o filho da página atual é o marcado, e o grupo não', () => {
    render(grupo(true, () => {}))
    expect(screen.getByRole('link', { name: 'Estúdio' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByText('Criar').closest('[aria-current]') === null).toBe(true)
  })
})

describe('no celular', () => {
  test('o alto mostra os dias seguidos; escondidos pela família, o XP; na Faísca, nada', () => {
    const numero = (conta: ReturnType<typeof contaDe>) => {
      const { container } = render(
        <Moldura>
          <TopoDoCelular conta={conta} />
        </Moldura>,
      )
      const de = [...container.querySelectorAll('.kz-numero')].map((no) =>
        no.getAttribute('data-de'),
      )
      cleanup()
      return de
    }
    expect(numero(contaDe('explorador'))).toEqual(['dias'])
    expect(numero(contaDe('explorador', { gamification: semDias }))).toEqual(['xp'])
    expect(numero(contaDe('faisca'))).toEqual([])
  })

  test('um grupo abre a gaveta com os destinos dele, e ela fecha', () => {
    render(
      <Moldura>
        <BarraDoCelular faixa="construtor" tools={['estudio-completo', 'pinta']} />
      </Moldura>,
    )
    const criar = screen.getByRole('button', { name: 'Criar' })
    expect(criar.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(criar)
    const gaveta = document.querySelector('dialog')
    expect(gaveta?.parentElement === document.body).toBe(true)
    expect([...(gaveta?.querySelectorAll('a') ?? [])].map((a) => a.getAttribute('href'))).toEqual([
      '/criar',
      '/estudio',
      '/pinta',
    ])
    // As ferramentas aparecem com o próprio desenho.
    expect(gaveta?.querySelectorAll('[data-tool-art]').length).toBe(2)
    fireEvent.click(within(gaveta as HTMLElement).getByRole('button', { name: 'Fechar' }))
    expect(document.querySelector('dialog') === null).toBe(true)
  })

  test('do Inventor em diante as Oficinas ficam na gaveta da Comunidade', () => {
    render(
      <Moldura>
        <BarraDoCelular faixa="inventor" />
      </Moldura>,
    )
    expect(screen.queryAllByRole('link', { name: 'Oficinas' }).length).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: 'Comunidade' }))
    const oficinas = document.querySelector('dialog a[href="/oficinas"]')
    expect(oficinas?.textContent).toBe('Oficinas')
  })

  test('o Arquipélago entra na barra só com a liberação', () => {
    for (const faixa of AGE_BANDS) {
      const { container } = render(
        <Moldura>
          <BarraDoCelular faixa={faixa} arquipelagoLiberado />
          <BarraDoCelular faixa={faixa} />
        </Moldura>,
      )
      const [com, sem] = container.querySelectorAll('nav')
      expect(com?.children[2]?.getAttribute('href')).toBe('/arquipelago')
      expect(com?.children[2]?.textContent).toBe('Jogo')
      expect(sem?.querySelector('a[href="/arquipelago"]') === null).toBe(true)
      cleanup()
    }
  })
})

describe('onde o menu fica do lado', () => {
  test('páginas e galerias, a partir de 1024px; telas de criar e aula, de 768px', () => {
    expect(menuDoLadoDesde('/', false)).toBe('lg')
    expect(menuDoLadoDesde('/trilhas', false)).toBe('lg')
    expect(menuDoLadoDesde('/estudio', true)).toBe('lg')
    expect(menuDoLadoDesde('/estudio', false)).toBe('md')
    expect(menuDoLadoDesde('/cursos/oi-gato/aulas/a1', false)).toBe('md')
    expect(menuDoLadoDesde('/quarto', false)).toBe('md')
  })

  test('com a aula ou uma criação aberta, o celular fica sem o alto e sem a barra', () => {
    for (const [rota, some] of [
      ['/trilhas', false],
      ['/estudio', false],
      ['/cursos/oi-gato/aulas/a1', true],
      ['/quarto', true],
      ['/meu-avatar', true],
    ] as const) {
      const { container } = render(
        <Moldura rota={rota}>
          <TopoChegando />
          <BarraDoCelular faixa="inventor" />
        </Moldura>,
      )
      const alto = container.querySelector('div.sticky')
      const barra = container.querySelector('nav')
      for (const peca of [alto, barra]) {
        expect([rota, peca?.classList.contains('hidden')]).toEqual([rota, some])
        expect([rota, peca?.classList.contains('lg:hidden')]).toEqual([rota, !some])
      }
      cleanup()
    }
  })

  test('o HTML das galerias já recolhe o menu só para a Faísca, antes de a página carregar', () => {
    const lugar = document.createElement('div')
    for (const rota of ['/estudio', '/pinta', '/molda', '/pensa', '/sonora']) {
      for (const faixa of AGE_BANDS) {
        lugar.innerHTML = renderToString(
          <Moldura rota={rota}>
            <MenuLateral conta={contaDe(faixa)} />
          </Moldura>,
        )
        const menu = lugar.querySelector('#kids-app-sidebar')
        expect(menu?.classList.contains('kz-lateral--recolhido')).toBe(faixa === 'faisca')
        expect(menu?.getAttribute('aria-hidden')).toBe(String(faixa === 'faisca'))
      }
    }
  })

  test('o menu que chega depois da página hidrata igual ao HTML e só então acompanha a criação', async () => {
    // A criação abriu ANTES de o menu chegar pelo `<Suspense>`: o HTML ainda é o da galeria.
    const lugar = document.createElement('div')
    const Cena = ({ aberta }: { aberta: boolean }) => (
      <Moldura rota="/pinta">
        <Abre aberta={aberta} />
        <MenuLateral conta={contaDe('inventor')} />
      </Moldura>
    )
    let abrir: (aberta: boolean) => void = () => {}
    function Abre({ aberta }: { aberta: boolean }) {
      const { setWorkspaceActive } = useFocusMode()
      abrir = setWorkspaceActive
      return <i data-aberta={aberta} />
    }
    lugar.innerHTML = renderToString(<Cena aberta={false} />)
    const erros: unknown[] = []
    let raiz: Root | undefined
    try {
      await act(async () => {
        raiz = hydrateRoot(lugar, <Cena aberta={false} />, {
          onRecoverableError: (erro) => erros.push(erro),
        })
      })
      expect(erros).toEqual([])
      const menu = lugar.querySelector('#kids-app-sidebar')
      expect(menu?.classList.contains('lg:block')).toBe(true)
      await act(async () => abrir(true))
      expect(menu?.classList.contains('md:block')).toBe(true)
      expect(menu?.classList.contains('kz-lateral--recolhido')).toBe(true)
      await act(async () => abrir(false))
      expect(menu?.classList.contains('lg:block')).toBe(true)
    } finally {
      await act(async () => raiz?.unmount())
    }
  })
})

describe('posição no menu da conta', () => {
  test('entrar no Criar não consulta o ranking e abrir a conta mostra só a própria posição', async () => {
    const anterior = globalThis.fetch
    const consultas: string[] = []
    globalThis.fetch = (async (url: string) => {
      if (!url.includes('/gamification/ranking')) return new Response('{}', { status: 404 })
      consultas.push(url)
      return Response.json({ items: [{ position: 1 }], me: { isMe: true, position: 23 } })
    }) as unknown as typeof fetch
    try {
      render(
        <Moldura rota="/criar">
          <MenuLateral conta={contaDe('inventor')} />
        </Moldura>,
      )
      expect(consultas).toEqual([])
      fireEvent.click(screen.getByRole('button', { name: /Menu da conta/ }))
      expect(await screen.findByText(/23º no ranking/)).toBeTruthy()
      expect(consultas).toEqual(['/api/members/gamification/ranking?limit=1'])
    } finally {
      globalThis.fetch = anterior
    }
  })

  test('respeita o controle da família antes de pedir a posição', () => {
    const anterior = globalThis.fetch
    const consultas: string[] = []
    globalThis.fetch = (async (url: string) => {
      if (url.includes('/gamification/ranking')) consultas.push(url)
      return new Response('{}', { status: 404 })
    }) as unknown as typeof fetch
    try {
      const gamification = {
        ...NUMEROS,
        parentControls: { ...DEFAULT_PARENT_CONTROLS, ranking: false },
      }
      render(
        <Moldura rota="/criar">
          <MenuLateral conta={contaDe('inventor', { gamification })} />
        </Moldura>,
      )
      fireEvent.click(screen.getByRole('button', { name: /Menu da conta/ }))
      expect(consultas).toEqual([])
    } finally {
      globalThis.fetch = anterior
    }
  })
})
