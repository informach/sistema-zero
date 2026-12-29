import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'
import type { StudioProjectPlayerProps } from '@sistemazero/studio/player'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { forwardRef } from 'react'
import { pythonEnvironmentFixture } from '../../studio/src/state/fixtures/pythonEnvironment'

// O `mock.module` do bun:test vale para o processo inteiro: sem devolver o player de verdade no
// fim, os arquivos que rodam depois (o Mural da escola, que abre Python e Pro) recebem o falso.
const realStudioPlayer = { ...(await import('@sistemazero/studio/player')) }
let reportFailure: StudioProjectPlayerProps['onError']
const MockPlayer = forwardRef<HTMLIFrameElement, Pick<StudioProjectPlayerProps, 'onError'>>(
  function MockPlayer(props, ref) {
    reportFailure = props.onError
    return <iframe ref={ref} title="Jogo de teste" />
  },
)
mock.module('@sistemazero/studio/player', () => ({ StudioProjectPlayer: MockPlayer }))
afterAll(() => {
  mock.module('@sistemazero/studio/player', () => realStudioPlayer)
})

const { PublicPlayer } = await import('../src/components/kids/public-player')
const originalFetch = globalThis.fetch
const originalInnerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth')
const originalInnerHeight = Object.getOwnPropertyDescriptor(window, 'innerHeight')
const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia')

function restoreWindowProperty(
  name: 'innerWidth' | 'innerHeight' | 'matchMedia',
  descriptor?: PropertyDescriptor,
) {
  if (descriptor) Object.defineProperty(window, name, descriptor)
  else Reflect.deleteProperty(window, name)
}

afterEach(() => {
  globalThis.fetch = originalFetch
  restoreWindowProperty('innerWidth', originalInnerWidth)
  restoreWindowProperty('innerHeight', originalInnerHeight)
  restoreWindowProperty('matchMedia', originalMatchMedia)
})

/** Celular em pé, com tela sensível ao toque. */
function fakeCelular({ w = 393, h = 660 }: { w?: number; h?: number } = {}) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: w })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: h })
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: mock(
      (query: string) =>
        ({
          matches: query === '(pointer: coarse)',
          media: query,
          onchange: null,
          addListener() {},
          removeListener() {},
          addEventListener() {},
          removeEventListener() {},
          dispatchEvent: () => false,
        }) satisfies MediaQueryList,
    ),
  })
  globalThis.fetch = Object.assign(
    mock(async () => Response.json({ name: 'Meu primeiro jogo' })),
    { preconnect: originalFetch.preconnect },
  )
}

async function renderPlayer() {
  const view = render(<PublicPlayer id="11111111-1111-4111-8111-111111111111" />)
  await screen.findByRole('button', { name: 'Ocultar controles' })
  // ⚠️ O botão no DOM NÃO prova que os efeitos já rodaram: o ouvinte de
  // `sz:stage` nasce num efeito passivo, e uma mensagem despachada antes dele
  // cai no vazio — a moldura ficava no 5:3 de fábrica. Local isso nunca dava,
  // no CI (pacotes disputando CPU) dava.
  await act(async () => {})
  return view
}

function stageMessage(source: MessageEventSource | null, w: number, h: number) {
  return new MessageEvent('message', { source, data: { type: 'sz:stage', w, h } })
}

/** O happy-dom normaliza `aspect-ratio: 1.66` para a forma `1.66 / 1`. */
function aspectOf(el: Element | null): number {
  const raw = (el as HTMLElement | null)?.style.aspectRatio ?? ''
  const [width, height = '1'] = raw.split('/').map((part) => part.trim())
  return Number(width) / Number(height)
}

describe('player público', () => {
  test('a Python runtime error is distinct from a missing public game and renders bounded text safely', async () => {
    fakeCelular()
    const { project } = await pythonEnvironmentFixture('classic')
    globalThis.fetch = Object.assign(
      mock(async () =>
        Response.json(project, { headers: { 'X-Studio-Python-Revision': 'a'.repeat(64) } }),
      ),
      { preconnect: originalFetch.preconnect },
    )
    const view = await renderPlayer()
    await act(async () => {
      reportFailure?.(new Error(`Imagem inválida <img src=x>\n${'x'.repeat(3000)}`))
    })
    expect(screen.getByText('Não foi possível executar este jogo.')).toBeTruthy()
    expect(screen.queryByText('Não encontramos este jogo.')).toBeNull()
    const detail = screen.getByText(/Imagem inválida/)
    expect(detail.textContent).toHaveLength(2000)
    expect(detail.querySelector('img') === null).toBe(true)
    expect(view.container.querySelector('iframe') === null).toBe(true)
  })
  test('a escolha manual oculta controles ativados automaticamente no mobile', async () => {
    fakeCelular()
    await renderPlayer()

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar controles' }))
    expect(screen.getByRole('button', { name: 'Mostrar controles' })).toBeTruthy()
  })

  test('esconder os controles NÃO recria o iframe: a partida continua', async () => {
    fakeCelular()
    await renderPlayer()
    const antes = screen.getByTitle('Jogo de teste')

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar controles' }))
    // Mesmo ELEMENTO, não um igual: um iframe novo recarrega o jogo do zero, e
    // era o que acontecia quando cada modo tinha o seu ramo de JSX.
    expect(screen.getByTitle('Jogo de teste')).toBe(antes)

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar controles' }))
    expect(screen.getByTitle('Jogo de teste')).toBe(antes)
  })

  test('sem os controles, o palco gira para usar o lado comprido do celular', async () => {
    fakeCelular()
    const { container } = await renderPlayer()

    // Com o console na tela nada gira: ele já preenche o celular em pé.
    expect(container.querySelector('[style*="rotate(90deg)"]')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar controles' }))
    expect(container.querySelector('[style*="rotate(90deg)"]')).not.toBeNull()
  })

  test('no desktop o palco nunca gira', async () => {
    fakeCelular({ w: 1440, h: 800 })
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: mock(
        (query: string) =>
          ({
            matches: false,
            media: query,
            onchange: null,
            addListener() {},
            removeListener() {},
            addEventListener() {},
            removeEventListener() {},
            dispatchEvent: () => false,
          }) satisfies MediaQueryList,
      ),
    })
    const { container } = render(<PublicPlayer id="11111111-1111-4111-8111-111111111111" />)
    await screen.findByRole('button', { name: 'Mostrar controles' })

    expect(container.querySelector('[style*="rotate(90deg)"]')).toBeNull()
  })

  test('a moldura assume a proporção que o jogo informa', async () => {
    fakeCelular()
    const { container } = await renderPlayer()
    const iframe = screen.getByTitle('Jogo de teste') as HTMLIFrameElement

    // Um jogo EM PÉ (320x480) encaixotado num palco 5:3 é o pior caso de "pouca
    // área de jogo" que existia aqui.
    act(() => {
      window.dispatchEvent(stageMessage(iframe.contentWindow, 320, 480))
    })

    const moldura = container.querySelector('[style*="aspect-ratio"]')
    expect(moldura).not.toBeNull()
    expect(aspectOf(moldura)).toBeCloseTo(320 / 480, 6)
    // E jogo em pé não gira: girar o encolheria.
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar controles' }))
    expect(container.querySelector('[style*="rotate(90deg)"]')).toBeNull()
  })

  test('ignora formato de palco que não veio do iframe do jogo', async () => {
    fakeCelular()
    const { container } = await renderPlayer()
    const antes = aspectOf(container.querySelector('[style*="aspect-ratio"]'))
    expect(antes).toBeCloseTo(5 / 3, 6)

    act(() => {
      window.dispatchEvent(stageMessage(window, 320, 480))
    })

    expect(aspectOf(container.querySelector('[style*="aspect-ratio"]'))).toBe(antes)
  })

  test('a tela cheia sobrevive a esconder os controles', async () => {
    fakeCelular()
    await renderPlayer()
    // Com o console, ela mora na barra do pé.
    expect(screen.getAllByRole('button', { name: 'Tela cheia' })).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar controles' }))
    // Sem o console a barra some junto, e quem esconde os controles é justamente
    // quem mais quer área de jogo: a tela cheia passa para o cabeçalho.
    expect(screen.getAllByRole('button', { name: 'Tela cheia' })).toHaveLength(1)
  })

  test('trocar o id não reaproveita o autor do jogo anterior', async () => {
    fakeCelular({ w: 1440, h: 800 })
    const responses = [
      Response.json(
        { name: 'Primeiro jogo' },
        { headers: { 'X-Author-Name': encodeURIComponent('Alice') } },
      ),
      Response.json({ name: 'Segundo jogo' }),
    ]
    globalThis.fetch = Object.assign(
      mock(async () => {
        const response = responses.shift()
        if (!response) throw new Error('Fetch inesperado')
        return response
      }),
      { preconnect: originalFetch.preconnect },
    )

    const view = render(<PublicPlayer id="11111111-1111-4111-8111-111111111111" />)
    await screen.findByText('Primeiro jogo')
    expect(screen.getByText('Alice')).toBeTruthy()

    view.rerender(<PublicPlayer id="22222222-2222-4222-8222-222222222222" />)
    await screen.findByText('Segundo jogo')

    expect(screen.queryByText('Alice')).toBeNull()
  })
})

describe('perfil publicado na página pública (R09)', () => {
  for (const kind of ['classic', 'pro'] as const)
    test(`Python ${kind} mostra o perfil do próprio documento publicado, sem outra busca`, async () => {
      fakeCelular()
      const { project } = await pythonEnvironmentFixture(kind)
      const fetcher = mock(async () =>
        Response.json(project, { headers: { 'X-Studio-Python-Revision': 'a'.repeat(64) } }),
      )
      globalThis.fetch = Object.assign(fetcher, { preconnect: originalFetch.preconnect })
      const view = await renderPlayer()
      const badge = view.container.querySelector('[data-runtime-profile]')
      expect(badge?.textContent).toBe(
        `${kind === 'pro' ? 'Python Pro' : 'Python Clássico'}. Perfil python-test, versão test-1`,
      )
      expect(badge?.getAttribute('title')).toBe('Perfil python-test, versão test-1')
      // O rótulo sai do documento que o player já baixou: nenhuma chamada a mais.
      expect(fetcher).toHaveBeenCalledTimes(1)
    })

  test('JavaScript continua como era: sem selo de perfil nem identidade de runtime', async () => {
    fakeCelular()
    const view = await renderPlayer()
    expect(view.container.querySelector('[data-runtime-profile]')).toBeNull()
  })
})

describe('jogo guardado pela regra de hospedagem (MP-26)', () => {
  const dormant = () =>
    Response.json(
      {
        error: {
          code: 'STUDIO_PLAY_DORMANT',
          message: 'Este jogo está guardado.',
          displayState: 'dormant',
          singlePlayerEnd: '2026-01-01T00:00:00.000Z',
        },
      },
      { status: 403 },
    )

  test('o /jogar guardado mostra o estado guardado, sem jogo e sem "não encontramos"', async () => {
    fakeCelular()
    globalThis.fetch = Object.assign(
      mock(async () => dormant()),
      { preconnect: originalFetch.preconnect },
    )
    const view = render(<PublicPlayer id="11111111-1111-4111-8111-111111111111" />)
    expect(await screen.findByText('Este jogo está guardado.')).toBeTruthy()
    expect(
      screen.getByText(
        'O jogo e o link continuam salvos e voltam a abrir quando o acesso de quem criou voltar.',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('Não encontramos este jogo.') === null).toBe(true)
    expect(view.container.querySelector('iframe') === null).toBe(true)
    expect(view.container.querySelector('[data-hosting-state="dormant"]') !== null).toBe(true)
  })

  test('outra recusa 403 continua como erro comum', async () => {
    fakeCelular()
    globalThis.fetch = Object.assign(
      mock(async () => Response.json({ error: { code: 'OUTRA' } }, { status: 403 })),
      { preconnect: originalFetch.preconnect },
    )
    render(<PublicPlayer id="11111111-1111-4111-8111-111111111111" />)
    expect(await screen.findByText('Não encontramos este jogo.')).toBeTruthy()
    expect(screen.queryByText('Este jogo está guardado.') === null).toBe(true)
  })

  test('o player aberto reconfere no fim da cauda e mostra o guardado sem recarregar a página', async () => {
    fakeCelular()
    const until = new Date(Date.now() + 150).toISOString()
    let calls = 0
    globalThis.fetch = Object.assign(
      mock(async () => {
        calls++
        return calls === 1
          ? Response.json(
              { name: 'Meu primeiro jogo' },
              { headers: { 'X-Studio-Hosting-Until': until } },
            )
          : dormant()
      }),
      { preconnect: originalFetch.preconnect },
    )
    const view = render(<PublicPlayer id="11111111-1111-4111-8111-111111111111" />)
    await screen.findByRole('button', { name: 'Ocultar controles' })
    expect(await screen.findByText('Este jogo está guardado.', {}, { timeout: 3_000 })).toBeTruthy()
    expect(calls).toBe(2)
    expect(view.container.querySelector('iframe') === null).toBe(true)
  })
})

describe('"Jogar junto" no jogo publicado (MP-45)', () => {
  const ID = '11111111-1111-4111-8111-111111111111'
  function jogo(project: Record<string, unknown>) {
    fakeCelular()
    globalThis.fetch = Object.assign(
      mock(async () => Response.json(project)),
      { preconnect: originalFetch.preconnect },
    )
  }

  test('sem o endereço da sala (quem vê não é a criança autora), nada aparece', async () => {
    jogo({ name: 'Pega-pega', installedExtensions: [{ id: 'multiplayer' }] })
    render(<PublicPlayer id={ID} />)
    await screen.findByRole('button', { name: 'Ocultar controles' })
    expect(screen.queryByRole('link', { name: 'Jogar junto' }) === null).toBe(true)
  })

  test('jogo sem o Multiplayer não oferece a sala, mesmo para a autora', async () => {
    jogo({ name: 'Pega-pega' })
    render(<PublicPlayer id={ID} jogarJunto={`/jogar/${ID}/sala`} />)
    await screen.findByRole('button', { name: 'Ocultar controles' })
    expect(screen.queryByRole('link', { name: 'Jogar junto' }) === null).toBe(true)
  })

  test('a autora de um jogo com o Multiplayer vê "Jogar junto", que leva à sala do jogo', async () => {
    jogo({ name: 'Pega-pega', installedExtensions: [{ id: 'multiplayer' }] })
    render(<PublicPlayer id={ID} jogarJunto={`/jogar/${ID}/sala`} />)
    const link = await screen.findByRole('link', { name: 'Jogar junto' })
    expect(link.getAttribute('href')).toBe(`/jogar/${ID}/sala`)
  })
})
