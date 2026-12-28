import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { compileStatements } from '../../../generators/js'
import { parseJS } from '../../../parsers/js'
import { cenaVivaRuntime } from '../runtime'

/**
 * O palco 2D da Cena Viva (prancha P1) com o motor INTEIRO da prévia (Jogo 2D + linguagem +
 * palco), no happy-dom. Aqui vale a parte de interface: a barra, o placar e os pedidos ao
 * Estúdio (a fileira e o + moram no Estúdio desde 15/12/2026). O desenho no canvas (o happy-dom não tem) é conferido em navegador.
 */
interface CenaApi {
  runProject(fn: () => void): void
  restart(): void
  stop(): void
  disposeAll(): void
  estado(): { estrelas: number; rodando: number; personagens: { quem: string; coluna: number }[] }
}
type Win = Window & {
  SZCenaViva?: CenaApi
  SZGame2D?: unknown
  __SZProjectLifecycle?: unknown
  __szCenaVivaReport?: (info: Record<string, unknown>) => void
  __szCenaVivaParado?: boolean | 'bandeira'
}
const win = window as unknown as Win

const reports: Record<string, unknown>[] = []

beforeEach(() => {
  document.body.innerHTML = ''
  reports.length = 0
  for (const key of ['SZCenaViva', 'SZGame2D', '__SZProjectLifecycle', '__szCenaVivaParado'])
    delete (win as unknown as Record<string, unknown>)[key]
  win.__szCenaVivaReport = (info) => reports.push(info)
})
afterEach(() => {
  win.SZCenaViva?.disposeAll()
  delete win.__szCenaVivaReport
})

const SOURCE = `SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:praia",
  escolhido: "pronta:peixe",
  elenco: [
    { quem: "pronta:gato", coluna: 1, linha: 2 },
    { quem: "pronta:peixe", coluna: 4, linha: 0 },
  ],
  roteiros: [
    { quando: "comecar", quem: "pronta:gato", com: [], fazer: function (eu) { eu.estrela(); eu.andar("direita", 1); } },
    { quando: "cena", quem: "pronta:gato", com: ["pronta:floresta"], fazer: function (eu) { eu.pular(); } },
  ],
});`

function boot(source = SOURCE): CenaApi {
  new Function(cenaVivaRuntime)()
  const api = win.SZCenaViva as CenaApi
  const program = new Function('SZCenaViva', compileStatements(parseJS(source), 0))
  api.runProject(() => program(api))
  return api
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const byLabel = (label: string) =>
  document.querySelector(`[aria-label="${label}"]`) as HTMLElement | null

describe('palco 2D da Cena Viva', () => {
  test('a barra tem Rodar e Parar grandes e o placar de três estrelas', async () => {
    boot()
    expect(byLabel('Rodar')).not.toBeNull()
    expect(byLabel('Parar')).not.toBeNull()
    // Sem o título "Cena Viva · palco 2D" (C4): o canvas se chama só "Palco".
    expect(document.body.textContent).not.toContain('Cena Viva · palco')
    expect(byLabel('Palco')?.tagName).toBe('CANVAS')
    await wait(50)
    // O "começar" ganhou uma estrela: o placar acende uma das três.
    expect(byLabel('Placar: 1 de 3 estrelas')).not.toBeNull()
    expect(reports.filter((info) => info.acao === 'placar')).toEqual([
      { acao: 'placar', estrelas: 0 },
      { acao: 'placar', estrelas: 1 },
    ])
  })

  test('a fileira, o + e as cenas moram no Estúdio: o palco do jogo não tem botões de arrumar', () => {
    boot()
    expect(byLabel('gato')).toBeNull()
    expect(byLabel('Trazer do Pinta')).toBeNull()
    expect(byLabel('cena praia')).toBeNull()
    // A barra tem a altura fixa que o Estúdio soma ao palco (sem faixas escuras).
    const bar = byLabel('Rodar')?.closest('div[style*="height"]') as HTMLElement | null
    expect(bar?.style.height).toBe('100px')
  })

  test('o placar abre zerado e o Parar avisa o Estúdio', () => {
    boot()
    expect(reports).toEqual([{ acao: 'placar', estrelas: 0 }])
    byLabel('Parar')?.click()
    expect(reports).toEqual([{ acao: 'placar', estrelas: 0 }, { acao: 'parar' }])
  })

  test('o documento que nasceu de arrumar o palco abre parado; o Rodar roda', async () => {
    win.__szCenaVivaParado = true
    const api = boot()
    await wait(600)
    expect(api.estado().estrelas).toBe(0)
    expect(api.estado().personagens[0]?.coluna).toBe(1)
    byLabel('Rodar')?.click()
    await wait(600)
    expect(api.estado().estrelas).toBe(1)
    expect(api.estado().personagens[0]?.coluna).toBe(2)
  })

  test('na aula, à espera da bandeira: ela pulsa e o dedo no gato não o arrasta', async () => {
    const pulsos: Array<number | undefined> = []
    const original = Element.prototype.animate
    Element.prototype.animate = (_frames, options) => {
      pulsos.push((options as KeyframeAnimationOptions).iterations)
      return { cancel: () => pulsos.push(-1) } as unknown as Animation
    }
    try {
      win.__szCenaVivaParado = 'bandeira'
      const api = boot()
      await wait(600)
      expect(api.estado().estrelas).toBe(0)
      expect(pulsos).toEqual([Number.POSITIVE_INFINITY])
      byLabel('Rodar')?.click()
      expect(pulsos.slice(0, 2)).toEqual([Number.POSITIVE_INFINITY, -1])
      await wait(600)
      expect(api.estado().personagens[0]?.coluna).toBe(2)
    } finally {
      Element.prototype.animate = original
    }
  })

  test('Parar congela a cena', async () => {
    const api = boot()
    byLabel('Parar')?.click()
    await wait(600)
    expect(api.estado().rodando).toBe(0)
    expect(api.estado().personagens[0]?.coluna).toBe(1)
  })

  test('A7: a estrela ganha voa ao placar e o fim mostra a estrela grande', async () => {
    new Function(cenaVivaRuntime)()
    const api = win.SZCenaViva as CenaApi
    const source = `SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:praia",
  elenco: [{ quem: "pronta:gato", coluna: 1, linha: 2 }],
  roteiros: [
    { quando: "comecar", quem: "pronta:gato", com: [], fazer: function (eu) { eu.estrela(); eu.fim(); } },
  ],
});`
    const program = new Function('SZCenaViva', compileStatements(parseJS(source), 0))
    api.runProject(() => program(api))
    await wait(150)
    expect(byLabel('Placar: 1 de 3 estrelas') !== null).toBe(true)
    expect(document.querySelector('[data-sz-cena-festa]') !== null).toBe(true)
  })
})

describe('palco 2D da Cena Viva: o Estúdio guiando (F6 e A7 do canvas da Faísca)', () => {
  const originalGetContext = HTMLCanvasElement.prototype.getContext
  const originalRect = HTMLCanvasElement.prototype.getBoundingClientRect
  const noop = () => {}
  const context = new Proxy({} as Record<string, unknown>, {
    get: (target, key) =>
      key === 'measureText' ? () => ({ width: 10 }) : key in target ? target[key as string] : noop,
    set: (target, key, value) => {
      target[key as string] = value
      return true
    },
  })
  beforeEach(() => {
    ;(win as unknown as Record<string, unknown>).__szCenaVivaJeito = 'faisca'
    HTMLCanvasElement.prototype.getContext = (() =>
      context) as unknown as typeof HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 1180, height: 600, right: 1180, bottom: 600 }) as DOMRect
  })
  afterEach(() => {
    delete (win as unknown as Record<string, unknown>).__szCenaVivaJeito
    HTMLCanvasElement.prototype.getContext = originalGetContext
    HTMLCanvasElement.prototype.getBoundingClientRect = originalRect
  })
  /** O meio da casa no palco de 1180 × 600 (casas de 1180/6 × 150, no cenário inteiro). */
  const cell = (col: number, row: number) => ({
    clientX: (1180 / 6) * (col + 0.5),
    clientY: 150 * (row + 0.5),
  })
  function pointer(type: string, at: { clientX: number; clientY: number }, target: EventTarget) {
    const event = new Event(type, { bubbles: true }) as Event & Record<string, number>
    Object.assign(event, { ...at, pointerId: 1, button: 0 })
    target.dispatchEvent(event)
  }

  test('F6: o balão de quem anda mostra a figura da direção do passo', async () => {
    const api = boot()
    const g = win.SZGame2D as unknown as { loadImage(url: string): unknown }
    const asked: string[] = []
    const load = g.loadImage.bind(g)
    g.loadImage = (url: string) => {
      asked.push(url)
      return load(url)
    }
    await wait(250)
    // A figura do bloco "andar para a direita" (o mesmo desenho do bloco: a seta de 8 a 36).
    expect(asked.some((url) => decodeURIComponent(url).includes('M8 24h28'))).toBe(true)
    expect(api.estado().personagens[0]?.coluna).toBeGreaterThanOrEqual(1)
  })

  test('Ir até mantém os dois visíveis e tocáveis na mesma casa', async () => {
    const xs: number[] = []
    const ctx = context as Record<string, unknown>
    ctx.ellipse = (x: number) => xs.push(x)
    try {
      const api = boot(
        SOURCE.replace('coluna: 4, linha: 0', 'coluna: 2, linha: 2')
          .replace('eu.estrela(); eu.andar("direita", 1);', 'eu.irAte("pronta:peixe");')
          .replace(
            'roteiros: [',
            'roteiros: [{ quando: "tocar", quem: "pronta:peixe", com: [], fazer: function (eu) { eu.estrela(); } },',
          ),
      )
      await wait(660)
      expect(api.estado().personagens.map((p) => p.coluna)).toEqual([2, 2])
      const [direita, esquerda] = xs.slice(-2)
      expect(direita! - esquerda!).toBeGreaterThan(85)
      const canvas = document.querySelector('#tela') as HTMLCanvasElement
      const local = { ...cell(2, 2), clientX: direita! }
      pointer('pointerdown', local, canvas)
      pointer('pointerup', local, window)
      await wait(160)
      expect(api.estado().estrelas).toBe(1)
    } finally {
      delete ctx.ellipse
    }
  })

  test('quem anda passa na frente dos outros, e o Começo devolve a ordem da criança', async () => {
    const sombras: number[] = []
    ;(context as Record<string, unknown>).ellipse = (_x: number, y: number) => sombras.push(y)
    /** A linha de cada um no último quadro, de trás para a frente: o gato está na 2, o peixe na 0. */
    const linhas = () => sombras.slice(-2).map((y) => Math.floor(y / 150))
    boot()
    await wait(120)
    expect(linhas()).toEqual([0, 2])
    byLabel('Voltar ao começo')?.click()
    await wait(120)
    expect(linhas()).toEqual([2, 0])
    delete (context as Record<string, unknown>).ellipse
  })

  test('A7: soltar sobre outro desenho encaixa e permite separar os dois', async () => {
    win.__szCenaVivaParado = true
    boot()
    const g = win.SZGame2D as unknown as { playSound(frequency: number, ms: number): void }
    const sounds: number[] = []
    g.playSound = (frequency: number) => sounds.push(frequency)
    await wait(50)
    const canvas = document.querySelector('#tela') as HTMLCanvasElement
    // O gato vai para a frente do peixe.
    pointer('pointerdown', cell(1, 2), canvas)
    pointer('pointermove', cell(4, 0), window)
    pointer('pointerup', cell(4, 0), window)
    expect(sounds).toEqual([880])
    expect(reports).toContainEqual({ acao: 'casa', quem: 'pronta:gato', coluna: 4, linha: 0 })
    pointer('pointerdown', cell(4, 0), canvas)
    pointer('pointermove', cell(2, 3), window)
    pointer('pointerup', cell(2, 3), window)
    expect(sounds).toEqual([880, 880])
    // (O Estúdio grava a casa e refaz o documento; o motor desta prévia continua o mesmo.)
    expect(reports).toContainEqual({ acao: 'casa', quem: 'pronta:gato', coluna: 2, linha: 3 })
  })
})
