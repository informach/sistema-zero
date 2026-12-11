import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

GlobalRegistrator.register({ url: 'https://kids.test/cursos/c/aulas/a' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
// O happy-dom não faz layout: toda caixa vale 0. Aqui todo elemento fora de `[hidden]` tem tamanho.
HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
  const r = this.closest('[hidden]') ? 0 : 40
  return {
    x: 100,
    y: 100,
    left: 100,
    top: 100,
    width: r,
    height: r,
    right: 100 + r,
    bottom: 100 + r,
    toJSON() {},
  } as DOMRect
}
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { CONHECA_FIM } = await import('@sistemazero/core/learning')
const { encontrarAlvo, observarPasso } = await import('../../src/lib/conheca-alvos')
const { ConhecaTour, proximoPassoPossivel } = await import(
  '../../src/components/conheca/conheca-tour'
)

const espera = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
let root: ReturnType<typeof createRoot> | undefined

afterEach(async () => {
  await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ''
})

function aula() {
  document.body.innerHTML = `
    <main>
      <div role="separator" aria-label="Mudar o tamanho dos dois lados" aria-valuenow="50" tabindex="0"></div>
      <nav class="sz-lesson-nav sz-lesson-nav-immersive">
        <button class="sz-lesson-nav-help" aria-expanded="false">Preciso de ajuda</button>
        <button class="sz-lesson-nav-next">Próxima parte</button>
      </nav>
      <div class="sz-lesson-video-float"><button class="sz-lesson-video-float-size" aria-label="Aumentar o vídeo">+</button></div>
    </main>`
}

describe('Conheça a aula: os alvos', () => {
  test('acha os controles reais e pula o que está desligado', () => {
    aula()
    expect(encontrarAlvo('ajuda')?.textContent).toBe('Preciso de ajuda')
    expect(encontrarAlvo('proxima')?.textContent).toBe('Próxima parte')
    expect(encontrarAlvo('divisoria')).not.toBeNull()
    document.querySelector('[role="separator"]')?.setAttribute('aria-disabled', 'true')
    expect(encontrarAlvo('divisoria')).toBeNull()
    expect(encontrarAlvo('jogo-ampliar')).toBeNull()
  })

  test('percebe o gesto: ajuda aberta, divisória arrastada e o + do vídeo', async () => {
    aula()
    const feitos: string[] = []
    const pararAjuda = observarPasso('ajuda', () => feitos.push('ajuda'))
    const pararDivisoria = observarPasso('divisoria', () => feitos.push('divisoria'))
    const pararVideo = observarPasso('jogo-video-maior', () => feitos.push('video'))
    document.querySelector('.sz-lesson-nav-help')?.setAttribute('aria-expanded', 'true')
    document.querySelector('[role="separator"]')?.setAttribute('aria-valuenow', '62')
    ;(document.querySelector('.sz-lesson-video-float-size') as HTMLElement).click()
    await espera(20)
    expect(feitos.sort()).toEqual(['ajuda', 'divisoria', 'video'])
    pararAjuda()
    pararDivisoria()
    pararVideo()
  })

  test('não confunde controles parecidos de outras telas nem aponta botão desligado', () => {
    document.body.innerHTML = `
      <button>Reduzir a transmissão</button>
      <button aria-label="Tela cheia">livro</button>
      <div class="sz-lesson-block"><button>Expandir</button></div>
      <nav class="sz-lesson-nav sz-lesson-nav-immersive">
        <button class="sz-lesson-nav-next" disabled>Próxima parte</button>
      </nav>`
    expect(encontrarAlvo('editor-reduzir')).toBeNull()
    expect(encontrarAlvo('video-tela-cheia')).toBeNull()
    expect(encontrarAlvo('editor-expandir')?.textContent).toBe('Expandir')
    expect(encontrarAlvo('proxima')).toBeNull()
  })

  test('o próximo passo possível pula o que a parte não tem', () => {
    expect(proximoPassoPossivel(['divisoria', 'ajuda'], 0, (a) => a === 'ajuda')).toBe(1)
    expect(proximoPassoPossivel(['divisoria', 'ajuda'], 0, () => false)).toBe(-1)
  })
})

describe('Conheça a aula: a experiência', () => {
  test('Faísca: mostra, acolhe o toque fora com "Quase!", anda com o gesto real e termina no adesivo', async () => {
    aula()
    const host = document.createElement('div')
    document.body.append(host)
    let concluiu = 0
    root = createRoot(host)
    await act(async () =>
      root?.render(
        <ConhecaTour
          tema="botoes"
          estilo="mostra"
          onConcluir={() => concluiu++}
          onFechar={() => {}}
        />,
      ),
    )
    await act(async () => espera(30))
    const fala = () => document.querySelector('.sz-conheca-fala')?.textContent
    expect(fala()).toBe('Arraste esta faixa para o lado. Um lado cresce e o outro diminui.')
    expect(document.querySelector('.sz-conheca-dedo') !== null).toBe(true)
    await act(async () => (document.querySelector('.sz-conheca-veu') as HTMLElement).click())
    expect(fala()).toBe('Quase! Toque no botão que brilha.')
    await act(async () => {
      document.querySelector('[role="separator"]')?.setAttribute('aria-valuenow', '61')
      await espera(30)
    })
    expect(fala()).toBe('Isso!')
    await act(async () => espera(1000))
    expect(fala()).toBe('Ficou com dúvida? Toque em Preciso de ajuda.')
    await act(async () => {
      document.querySelector('.sz-lesson-nav-help')?.setAttribute('aria-expanded', 'true')
      await espera(30)
    })
    await act(async () => espera(1000))
    expect(fala()).toBe(CONHECA_FIM.mostra)
    expect(concluiu).toBe(1)
  })

  test('parte sem o controle do tema: avisa e NÃO grava como feito', async () => {
    aula()
    const host = document.createElement('div')
    document.body.append(host)
    let concluiu = 0
    root = createRoot(host)
    await act(async () =>
      root?.render(
        <ConhecaTour
          tema="estudio"
          estilo="mostra"
          onConcluir={() => concluiu++}
          onFechar={() => {}}
        />,
      ),
    )
    await act(async () => espera(30))
    expect(document.querySelector('.sz-conheca-fala')?.textContent).toBe(
      'Nesta parte da aula não tem o que este passeio mostra.',
    )
    expect(concluiu).toBe(0)
  })

  test('dicas (mais velhos e adultos): o véu não segura o toque e a dica anda sozinha', async () => {
    aula()
    const host = document.createElement('div')
    document.body.append(host)
    let fechou = false
    root = createRoot(host)
    await act(async () =>
      root?.render(
        <ConhecaTour
          tema="botoes"
          estilo="dicas"
          onConcluir={() => {}}
          onFechar={() => {
            fechou = true
          }}
        />,
      ),
    )
    await act(async () => espera(30))
    expect(document.querySelector('.sz-conheca-veu[data-bloqueia]') === null).toBe(true)
    expect(document.querySelector('.sz-conheca-passo')?.textContent).toBe('Dica 1 de 2')
    const botao = (texto: string) =>
      [...document.querySelectorAll('button')].find((b) => b.textContent?.includes(texto))
    await act(async () => botao('Próxima dica')?.click())
    expect(document.querySelector('.sz-conheca-passo')?.textContent).toBe('Dica 2 de 2')
    await act(async () => botao('Pular tudo')?.click())
    expect(fechou).toBe(true)
  })

  test('Explorador: sem dedo até pedir "Mostrar como"', async () => {
    aula()
    const host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    await act(async () =>
      root?.render(
        <ConhecaTour tema="botoes" estilo="tenta" onConcluir={() => {}} onFechar={() => {}} />,
      ),
    )
    await act(async () => espera(30))
    expect(document.querySelector('.sz-conheca-dedo') === null).toBe(true)
    const mostrar = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Mostrar como'),
    )
    await act(async () => mostrar?.click())
    expect(document.querySelector('.sz-conheca-dedo') !== null).toBe(true)
  })
})
