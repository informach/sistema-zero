import { afterAll, afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render } from '@testing-library/react'

/**
 * Resolução do vídeo em tela cheia (09/2026).
 *
 * O Vimeo escolhe a qualidade pelo tamanho RENDERIZADO do iframe. Na aula por
 * seções o player nasce estreito (o editor divide a linha), então ele assentava
 * numa rendition baixa; e como a nossa tela cheia é do CONTAINER, e não do
 * iframe (é o que mantém o watermark visível), para o player lá dentro entrar em
 * tela cheia é só um resize: o atalho interno "tela cheia logo a melhor
 * qualidade" nunca dispara. Daí o piso + o pedido na mão.
 */
type Opcoes = Record<string, unknown>

const construidos: Opcoes[] = []
const chamadas: string[] = []
let qualidadesDisponiveis: Array<{ id: string }> = [{ id: 'auto' }, { id: '1080p' }, { id: '540p' }]
let setQualityFalha = false

const realPlayer = { ...(await import('@vimeo/player')) }

let reproducoes = 0
class PlayerFalso {
  play() {
    reproducoes++
    return Promise.resolve()
  }
  constructor(_host: unknown, opcoes: Opcoes) {
    construidos.push(opcoes)
  }
  ready() {
    return Promise.resolve()
  }
  on() {}
  setCurrentTime() {
    return Promise.resolve(0)
  }
  getQualities() {
    return Promise.resolve(qualidadesDisponiveis)
  }
  setQuality(q: string) {
    chamadas.push(q)
    return setQualityFalha ? Promise.reject(new Error('conta sem o recurso')) : Promise.resolve(q)
  }
  destroy() {
    return Promise.resolve()
  }
}

mock.module('@vimeo/player', () => ({ default: PlayerFalso }))

afterAll(() => {
  mock.module('@vimeo/player', () => realPlayer)
})

const { VimeoPlayer } = await import('@sistemazero/member-shell/components/vimeo-player')
const { LessonVideo } = await import('@sistemazero/member-shell/components/lesson-video')
const { LessonVideoFloatContext, LessonVideoFrame } = await import(
  '@sistemazero/member-shell/components/lesson-video-float'
)

/** Finge a Fullscreen API: o jsdom/happy-dom não a implementa. */
function entrarEmTelaCheia(alvo: Element | null) {
  Object.defineProperty(document, 'fullscreenElement', { value: alvo, configurable: true })
  act(() => {
    document.dispatchEvent(new Event('fullscreenchange'))
  })
}

beforeEach(() => {
  construidos.length = 0
  chamadas.length = 0
  setQualityFalha = false
  qualidadesDisponiveis = [{ id: 'auto' }, { id: '1080p' }, { id: '540p' }]
})

afterEach(() => {
  cleanup()
  entrarEmTelaCheia(null)
})

describe('resolução do vídeo da aula', () => {
  test('o player NÃO nasce com piso de qualidade', () => {
    // Piso parece proteger de imagem ruim e faz o contrário: proíbe o adaptativo
    // de cair, e quem está no 4G da escola troca "borrado" por "travando".
    render(<VimeoPlayer vimeoId="123456" />)
    expect(construidos[0]).not.toHaveProperty('min_quality')
    expect(construidos[0]?.playsinline).toBe(true)
  })

  test('entrar em tela cheia pede a melhor qualidade concreta, e sair devolve o automático', async () => {
    const { container } = render(<VimeoPlayer vimeoId="123456" />)
    const moldura = container.firstElementChild

    entrarEmTelaCheia(moldura)
    await Promise.resolve()
    await Promise.resolve()
    expect(chamadas).toEqual(['1080p'])

    entrarEmTelaCheia(null)
    expect(chamadas).toEqual(['1080p', 'auto'])
  })

  test('conta sem o recurso de qualidade não derruba a aula', async () => {
    setQualityFalha = true
    const { container } = render(<VimeoPlayer vimeoId="123456" />)
    entrarEmTelaCheia(container.firstElementChild)
    await Promise.resolve()
    await Promise.resolve()
    // a promessa rejeitada é engolida; o que importa é não sobrar erro nenhum
    expect(chamadas).toEqual(['1080p'])
  })
})

for (const entry of ['bloco de vídeo', 'player da gravação'] as const)
  test(`${entry}: a miniatura não oferece tela cheia e a volta ao layout normal preserva o player`, () => {
    const content = {
      kind: 'video' as const,
      provider: 'vimeo' as const,
      src: 'https://vimeo.com/123456',
    }
    const slot = { viewerId: null, onMinimize: () => {} }
    const view = (mode: 'floating' | 'hidden' | null) => (
      <LessonVideoFloatContext.Provider value={{ ...slot, mode }}>
        {entry === 'bloco de vídeo' ? (
          <LessonVideo content={content} />
        ) : (
          <LessonVideoFrame>
            <VimeoPlayer vimeoId="123456" />
          </LessonVideoFrame>
        )}
      </LessonVideoFloatContext.Provider>
    )
    const { getByRole, queryByRole, rerender } = render(view(null))
    expect(getByRole('button', { name: 'Tela cheia' })).toBeTruthy()
    expect(construidos).toHaveLength(1)
    // O iframe não deve deixar um segundo atalho de expansão dentro da miniatura.
    expect(construidos[0]?.fullscreen).toBe(false)

    rerender(view('floating'))
    expect(queryByRole('button', { name: 'Tela cheia' }) === null).toBe(true)
    expect(getByRole('button', { name: 'Aumentar o vídeo' })).toBeTruthy()
    expect(getByRole('button', { name: 'Minimizar o vídeo' })).toBeTruthy()
    expect(construidos).toHaveLength(1)

    rerender(view(null))
    expect(getByRole('button', { name: 'Tela cheia' })).toBeTruthy()
    expect(construidos).toHaveLength(1)
  })

test('só na aula Kids o botão central inicia o Vimeo uma vez e libera a imagem', async () => {
  reproducoes = 0
  const view = render(<VimeoPlayer vimeoId="12" />)
  const comando = { name: 'Reproduzir vídeo' }
  expect(view.queryByRole('button', comando)).toBeNull()
  view.rerender(<VimeoPlayer kidsLesson vimeoId="13" />)
  const iniciar = await view.findByRole('button', comando)
  expect(iniciar.classList.contains('kz-aula-iniciar-video')).toBe(true)
  expect(iniciar.parentElement?.classList.contains('border')).toBe(false)
  fireEvent.click(iniciar)
  expect(reproducoes).toBe(1)
  expect(view.queryByRole('button', comando)).toBeNull()
  view.rerender(<VimeoPlayer kidsLesson vimeoId="14" />)
  expect(await view.findByRole('button', comando)).toBeTruthy()
})
