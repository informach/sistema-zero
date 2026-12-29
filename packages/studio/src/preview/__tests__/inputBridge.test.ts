import { describe, expect, it } from 'bun:test'
import { buildInputBridgeRuntime, buildInputRuntime } from '../inputBridge'

it('encaminha Escape do jogo somente à origem configurada do host', () => {
  const bridge = load({ runtime: buildInputBridgeRuntime('https://kids.test') })
  bridge.fire('keydown', { key: 'Escape', code: 'Escape' })
  expect(bridge.sent).toEqual([
    { message: { type: 'sz:escape' }, targetOrigin: 'https://kids.test' },
  ])
  const exported = load({ runtime: buildInputRuntime() })
  exported.fire('keydown', { key: 'Escape', code: 'Escape' })
  expect(exported.sent).toEqual([])
  const noOrigin = load()
  noOrigin.fire('keydown', { key: 'Escape', code: 'Escape' })
  expect(noOrigin.sent).toEqual([])
})

interface InputApi {
  key: (name: string) => boolean
  gamepadConnected: (index: number) => boolean
  gamepadAxis: (index: number, axis: number) => number
  gamepadButton: (index: number, button: number) => number
  x: number
  y: number
  down: boolean
}

/** Carrega o bridge num escopo controlado e devolve __szInput + disparadores. */
function load(
  opts: {
    canvas?: unknown
    canvases?: unknown[]
    gamepads?: unknown[]
    onGamepadQuery?: () => void
    onQuery?: () => void
    runtime?: string
    /** Globais que o jogo publica (ex.: o `SZGame2D` do runtime do Jogo 2D). */
    globals?: Record<string, unknown>
  } = {},
) {
  type Listener = (ev: unknown) => void
  const listeners: Record<string, Listener[]> = {}
  const options: Record<string, unknown> = {}
  const sent: Array<{ message: unknown; targetOrigin: string }> = []
  const dispatched: Array<{ type: string; key?: string; code?: string }> = []
  class FakeAudio {
    muted = false
  }
  class FakeKeyboardEvent {
    type: string
    key?: string
    code?: string

    constructor(type: string, init: { key?: string; code?: string }) {
      this.type = type
      this.key = init.key
      this.code = init.code
    }
  }
  const parent = {
    postMessage(message: unknown, targetOrigin: string) {
      sent.push({ message, targetOrigin })
    },
  }
  const win = {
    addEventListener(name: string, fn: Listener, opt?: unknown) {
      listeners[name] ??= []
      listeners[name].push(fn)
      if (opt !== undefined) options[name] = opt
    },
    dispatchEvent(event: { type: string; key?: string; code?: string }) {
      dispatched.push(event)
    },
    document: {
      querySelector: () => {
        opts.onQuery?.()
        return opts.canvas ?? null
      },
      querySelectorAll: () => opts.canvases ?? (opts.canvas ? [opts.canvas] : []),
    },
    Audio: FakeAudio,
    navigator: {
      getGamepads: () => {
        opts.onGamepadQuery?.()
        return opts.gamepads ?? []
      },
    },
    parent,
    __szInput: undefined,
    ...opts.globals,
  } as unknown as Record<string, unknown>
  // O bridge usa `window`, `document` (globais). Passamos como argumentos.
  new Function('window', 'document', 'KeyboardEvent', opts.runtime ?? buildInputBridgeRuntime())(
    win,
    win.document,
    FakeKeyboardEvent,
  )
  const fire = (name: string, ev: unknown) => {
    for (const fn of listeners[name] ?? []) fn(ev)
  }
  return {
    input: (win as { __szInput: InputApi }).__szInput,
    fire,
    options,
    parent,
    sent,
    dispatched,
    createAudio: () => new (win.Audio as typeof FakeAudio)(),
    createAudioContext: <T>() => new (win.AudioContext as new () => T)(),
    pontos: (estrelas: unknown) =>
      (win.__szCenaVivaReport as (info: unknown) => void)({ acao: 'placar', estrelas }),
    reportGroupClick: (x: number, y: number) =>
      (win.__szReportGroupClick as (x: number, y: number) => void)(x, y),
    reportGameReady: () => (win.__szReportGameReady as () => void)(),
  }
}

describe('inputBridge — window.__szInput', () => {
  it('registra uma participação por entrada real, não por restauração, navegação ou carregamento', () => {
    const bridge = load({ runtime: buildInputBridgeRuntime('https://aula.example') })
    bridge.fire('pointermove', { isTrusted: true })
    bridge.fire('pointerdown', { isTrusted: false })
    for (const key of ['Tab', 'Shift', 'Control', 'Alt', 'Meta']) {
      bridge.fire('keydown', { isTrusted: true, key })
    }
    bridge.fire('keydown', { isTrusted: false, key: 'ArrowRight' })
    expect(bridge.sent).toEqual([])
    bridge.fire('keydown', { isTrusted: true, key: 'ArrowRight' })
    bridge.fire('pointerdown', { isTrusted: true })
    expect(bridge.sent).toEqual([
      { message: { type: 'sz:game-interaction' }, targetOrigin: 'https://aula.example' },
    ])
    const touch = load({ runtime: buildInputBridgeRuntime('https://aula.example') })
    touch.fire('pointerdown', { isTrusted: true })
    expect(touch.sent).toHaveLength(1)
    const noOrigin = load()
    noOrigin.fire('pointerdown', { isTrusted: true })
    expect(noOrigin.sent).toEqual([])
  })
  it('informa o clique real do grupo apenas à origem configurada', () => {
    const bridge = load({ runtime: buildInputBridgeRuntime('https://aula.example') })
    bridge.reportGroupClick(137, 224)
    expect(bridge.sent).toEqual([
      {
        message: { type: 'sz:g2d:group-click', x: 137, y: 224 },
        targetOrigin: 'https://aula.example',
      },
    ])
  })

  it('não divulga cliques nem prontidão sem origem do host configurada', () => {
    const bridge = load()
    bridge.reportGroupClick(137, 224)
    bridge.reportGameReady()
    expect(bridge.sent).toEqual([])
  })

  it('avisa uma vez quando o grupo foi desenhado e pode receber toques', () => {
    const bridge = load({ runtime: buildInputBridgeRuntime('https://aula.example') })
    bridge.reportGameReady()
    bridge.reportGameReady()
    expect(bridge.sent).toEqual([
      { message: { type: 'sz:g2d:ready' }, targetOrigin: 'https://aula.example' },
    ])
  })

  it('a restauração dos achados despacha toque no canvas somente quando vem do parent', () => {
    const hits: Array<{ type: string; clientX: number; clientY: number }> = []
    class PointerFromButton {
      type: string
      clientX: number
      clientY: number
      constructor(type: string, init: { clientX: number; clientY: number }) {
        this.type = type
        this.clientX = init.clientX
        this.clientY = init.clientY
      }
    }
    const canvas = {
      clientWidth: 320,
      clientHeight: 180,
      clientLeft: 0,
      clientTop: 0,
      getBoundingClientRect: () => ({ left: 10, top: 20 }),
      dispatchEvent: (event: { type: string; clientX: number; clientY: number }) =>
        hits.push(event),
    }
    const bridge = load({ canvas, globals: { MouseEvent: PointerFromButton } })
    const data = { type: 'sz:pointer-at', x: 137, y: 224, w: 640, h: 360 }
    bridge.fire('message', { source: {}, data })
    expect(hits).toEqual([])
    bridge.fire('message', { source: bridge.parent, data })
    expect(hits.map((event) => event.type)).toEqual(['pointerdown', 'pointerup'])
    expect(hits[0]).toMatchObject({ clientX: 78.5, clientY: 132 })
  })

  it('o runtime de produção mantém a entrada e exclui controles exclusivos do preview', () => {
    const runtime = buildInputRuntime()
    const { input, fire } = load({ runtime })
    fire('keydown', { key: 'ArrowRight', code: 'ArrowRight' })
    expect(input.key('ArrowRight')).toBe(true)
    expect(runtime).not.toContain('sz:screenshot')
    expect(runtime).not.toContain('sz:audio')
    expect(runtime).not.toContain('sz:stage')
  })

  it('key() é true enquanto a tecla está apertada e false após soltar', () => {
    const { input, fire } = load()
    expect(input.key('ArrowRight')).toBe(false)
    fire('keydown', { key: 'ArrowRight', code: 'ArrowRight' })
    expect(input.key('ArrowRight')).toBe(true)
    fire('keyup', { key: 'ArrowRight', code: 'ArrowRight' })
    expect(input.key('ArrowRight')).toBe(false)
  })

  it('barra de espaço casa com "Space" e " "', () => {
    const { input, fire } = load()
    fire('keydown', { key: ' ', code: 'Space' })
    expect(input.key('Space')).toBe(true)
  })

  it('lê gamepad físico com deadzone, normalização e limites seguros', () => {
    const { input } = load({
      gamepads: [
        {
          connected: true,
          axes: [0.1, -0.575, 2, Number.NaN],
          buttons: [{ value: 0.75 }, 2, { value: Number.NaN }],
        },
      ],
    })

    expect(input.gamepadConnected(0)).toBe(true)
    expect(input.gamepadAxis(0, 0)).toBe(0)
    expect(input.gamepadAxis(0, 1)).toBeCloseTo(-0.5, 5)
    expect(input.gamepadAxis(0, 2)).toBe(1)
    expect(input.gamepadAxis(0, 3)).toBe(0)
    expect(input.gamepadButton(0, 0)).toBe(0.75)
    expect(input.gamepadButton(0, 1)).toBe(1)
    expect(input.gamepadButton(0, 2)).toBe(0)
    expect(input.gamepadButton(99, 0)).toBe(0)
  })

  it('consulta o navegador uma vez para todas as leituras do mesmo frame', () => {
    let queries = 0
    const { input } = load({
      gamepads: [{ connected: true, axes: [0.5], buttons: [{ value: 1 }] }],
      onGamepadQuery: () => {
        queries += 1
      },
    })

    input.gamepadConnected(0)
    input.gamepadAxis(0, 0)
    input.gamepadButton(0, 0)

    expect(queries).toBe(1)
  })

  it('atualiza x/y do ponteiro no pointermove', () => {
    const { input, fire } = load()
    fire('pointermove', { clientX: 42, clientY: 17 })
    expect(input.x).toBe(42)
    expect(input.y).toBe(17)
  })

  it('usa a tela onde o evento aconteceu quando há mais de um Canvas', () => {
    const first = {
      isConnected: true,
      getContext: () => ({}),
      getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 100,
        height: 100,
      }),
      width: 100,
      height: 100,
    }
    const second = {
      isConnected: true,
      getContext: () => ({}),
      getBoundingClientRect: () => ({
        left: 200,
        top: 50,
        width: 200,
        height: 100,
      }),
      width: 400,
      height: 200,
    }
    const { input, fire } = load({ canvas: first })

    fire('pointermove', { clientX: 250, clientY: 75, target: second })

    expect(input.x).toBe(100)
    expect(input.y).toBe(50)
  })

  it('ignora o alvo que lança ao ser lido (Firefox: evento de uma extensão do navegador)', () => {
    const canvas = {
      isConnected: true,
      getContext: () => ({}),
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
      width: 100,
      height: 100,
    }
    const { input, fire } = load({ canvas })
    const strange = {
      clientX: 30,
      clientY: 40,
      get target(): never {
        throw new Error('Permission denied to access property "target"')
      },
    }
    expect(() => fire('pointermove', strange)).not.toThrow()
    expect(() => fire('pointerdown', strange)).not.toThrow()
    expect(input.x).toBe(30)
    expect(input.y).toBe(40)
    expect(input.down).toBe(true)
  })

  for (const prop of ['clientX', 'clientY']) {
    it(`preserva o toque quando o Firefox bloqueia ${prop}`, () => {
      const { input, fire } = load()
      fire('pointermove', { clientX: 23, clientY: 31 })
      const foreign = Object.defineProperty({ clientX: 99, clientY: 99 }, prop, {
        get() {
          throw new Error(`Permission denied to access property "${prop}"`)
        },
      })
      fire('pointermove', foreign)
      fire('pointerdown', foreign)
      expect(input).toMatchObject({ x: 23, y: 31, down: false })
      fire('pointerdown', { clientX: 7, clientY: 5 })
      expect(input).toMatchObject({ x: 7, y: 5, down: true })
    })
  }

  it('limpa as teclas apertadas no blur (corrige tecla presa após alt-tab)', () => {
    const { input, fire } = load()
    fire('keydown', { key: 'ArrowLeft', code: 'ArrowLeft' })
    expect(input.key('ArrowLeft')).toBe(true)
    fire('blur', {})
    // Sem o keyup (que o navegador às vezes engole no alt-tab), a tecla ficaria
    // "presa"; o blur zera o mapa.
    expect(input.key('ArrowLeft')).toBe(false)
  })

  it('solta o ponteiro em cancelamento e blur', () => {
    const { input, fire } = load()
    fire('pointerdown', { clientX: 1, clientY: 1 })
    expect(input.down).toBe(true)
    fire('pointercancel', {})
    expect(input.down).toBe(false)

    fire('pointerdown', { clientX: 1, clientY: 1 })
    expect(input.down).toBe(true)
    fire('blur', {})
    expect(input.down).toBe(false)
  })

  it('cacheia o canvas: não re-consulta o DOM a cada pointermove', () => {
    let queries = 0
    const canvas = {
      isConnected: true,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
      width: 0,
      height: 0,
    }
    const { fire } = load({ canvas, onQuery: () => queries++ })
    fire('pointermove', { clientX: 1, clientY: 1 })
    fire('pointermove', { clientX: 2, clientY: 2 })
    fire('pointermove', { clientX: 3, clientY: 3 })
    // Uma única consulta ao DOM mesmo com vários moves (canvas conectado em cache).
    expect(queries).toBe(1)
  })

  it('re-consulta o canvas quando o anterior foi removido da página (isConnected=false)', () => {
    let queries = 0
    const canvas = {
      isConnected: false,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
      width: 0,
      height: 0,
    }
    const { fire } = load({ canvas, onQuery: () => queries++ })
    fire('pointermove', { clientX: 1, clientY: 1 })
    fire('pointermove', { clientX: 2, clientY: 2 })
    // Canvas desconectado → re-busca a cada move (não fica preso num elemento morto).
    expect(queries).toBe(2)
  })

  it('registra os listeners de ponteiro como passivos (hot-path mais leve)', () => {
    const { options } = load()
    expect((options.pointermove as { passive?: boolean })?.passive).toBe(true)
    expect((options.pointerdown as { passive?: boolean })?.passive).toBe(true)
    expect((options.pointerup as { passive?: boolean })?.passive).toBe(true)
  })

  it('ignora screenshot pedido por um subframe e responde somente ao parent autenticado', () => {
    const canvas = {
      isConnected: true,
      toDataURL: () => 'data:image/png;base64,SEGREDO',
    }
    const { fire, parent, sent } = load({ canvas })
    const attackerSent: unknown[] = []

    fire('message', {
      data: { type: 'sz:screenshot' },
      source: { postMessage: (message: unknown) => attackerSent.push(message) },
      origin: 'https://atacante.invalid',
    })
    expect(attackerSent).toEqual([])
    expect(sent).toEqual([])

    fire('message', {
      data: { type: 'sz:screenshot' },
      source: parent,
      origin: 'https://comunidade.sistemazero.com.br',
    })
    expect(sent).toEqual([
      {
        message: {
          type: 'sz:screenshot:result',
          dataUrl: 'data:image/png;base64,SEGREDO',
        },
        targetOrigin: 'https://comunidade.sistemazero.com.br',
      },
    ])
  })

  it('responde o formato do palco ao parent, para ele dar ao jogo a caixa certa', () => {
    const canvas = {
      isConnected: true,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
      // Resolução INTERNA depois do resize de nitidez (DPR 2 sobre 800x480): o
      // tamanho não é o lógico, mas a proporção — que é o que o parent usa — sim.
      width: 1600,
      height: 960,
    }
    const { fire, parent, sent } = load({ canvas })

    fire('message', {
      data: { type: 'sz:stage?' },
      source: parent,
      origin: 'https://kids.sistemazero.com.br',
    })

    expect(sent).toEqual([
      {
        message: { type: 'sz:stage', w: 1600, h: 960 },
        targetOrigin: 'https://kids.sistemazero.com.br',
      },
    ])
  })

  it('responde 0 por 0 quando o projeto não tem palco (só HTML e CSS)', () => {
    const { fire, parent, sent } = load()

    fire('message', {
      data: { type: 'sz:stage?' },
      source: parent,
      origin: 'https://kids.sistemazero.com.br',
    })

    // "Não tenho palco" é uma resposta, não silêncio: é ela que faz o parent
    // parar de encaixotar a página numa proporção de jogo.
    expect(sent).toEqual([
      {
        message: { type: 'sz:stage', w: 0, h: 0 },
        targetOrigin: 'https://kids.sistemazero.com.br',
      },
    ])
  })

  it('o palco é o MAIOR canvas, e tocar num secundário não muda a resposta', () => {
    const palco = {
      isConnected: true,
      getContext: () => ({}),
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 480 }),
      width: 800,
      height: 480,
    }
    const miniMapa = {
      isConnected: true,
      getContext: () => ({}),
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 120, height: 120 }),
      width: 120,
      height: 120,
    }
    // O primeiro do DOM é o pequeno: quem decide é o TAMANHO, não a ordem.
    const { fire, parent, sent } = load({ canvas: miniMapa, canvases: [miniMapa, palco] })

    // Encostar no mini-mapa move o cache do PONTEIRO para ele. Se o formato do
    // palco saísse desse cache, o jogo mudaria de tamanho no meio da partida.
    fire('pointerdown', { clientX: 10, clientY: 10, target: miniMapa })
    fire('message', {
      data: { type: 'sz:stage?' },
      source: parent,
      origin: 'https://kids.sistemazero.com.br',
    })

    expect(sent).toEqual([
      {
        message: { type: 'sz:stage', w: 800, h: 480 },
        targetOrigin: 'https://kids.sistemazero.com.br',
      },
    ])
  })

  it('desliga o pad que o próprio jogo desenha, para não ficarem dois na tela', () => {
    const chamadas: string[] = []
    const { fire, parent } = load({
      globals: {
        SZGame2D: {
          enableClassicControls: (mode: string) => {
            chamadas.push(mode)
          },
        },
      },
    })

    fire('message', { data: { type: 'sz:pad-interno', mode: 'off' }, source: parent, origin: 'x' })
    expect(chamadas).toEqual(['off'])

    fire('message', {
      data: { type: 'sz:pad-interno', mode: 'always' },
      source: parent,
      origin: 'x',
    })
    expect(chamadas).toEqual(['off', 'always'])

    // De um subframe, nada acontece.
    fire('message', { data: { type: 'sz:pad-interno', mode: 'auto' }, source: {}, origin: 'y' })
    expect(chamadas).toEqual(['off', 'always'])
  })

  it('jogo sem esse pad ignora o pedido em silêncio', () => {
    const { fire, parent } = load()
    expect(() => {
      fire('message', {
        data: { type: 'sz:pad-interno', mode: 'off' },
        source: parent,
        origin: 'x',
      })
    }).not.toThrow()
  })

  it('ignora o pedido de formato do palco vindo de um subframe', () => {
    const canvas = {
      isConnected: true,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
      width: 800,
      height: 480,
    }
    const { fire, sent } = load({ canvas })
    const attackerSent: unknown[] = []

    fire('message', {
      data: { type: 'sz:stage?' },
      source: { postMessage: (message: unknown) => attackerSent.push(message) },
      origin: 'https://atacante.invalid',
    })

    expect(attackerSent).toEqual([])
    expect(sent).toEqual([])
  })

  it('aceita gamepad e áudio somente quando a mensagem vem do parent', () => {
    const { createAudio, dispatched, fire, parent } = load()
    const audio = createAudio()
    const attacker = {}

    fire('message', {
      data: { type: 'sz:gamepad', action: 'keydown', key: 'ArrowRight' },
      source: attacker,
      origin: 'https://atacante.invalid',
    })
    fire('message', {
      data: { type: 'sz:audio', muted: true },
      source: attacker,
      origin: 'https://atacante.invalid',
    })
    expect(dispatched).toEqual([])
    expect(audio.muted).toBe(false)

    fire('message', {
      data: { type: 'sz:gamepad', action: 'keydown', key: 'ArrowRight' },
      source: parent,
      origin: 'https://comunidade.sistemazero.com.br',
    })
    fire('message', {
      data: { type: 'sz:audio', muted: true },
      source: parent,
      origin: 'https://comunidade.sistemazero.com.br',
    })
    expect(dispatched).toEqual([{ type: 'keydown', key: 'ArrowRight', code: 'ArrowRight' }])
    expect(audio.muted).toBe(true)
  })
})

describe('inputBridge — ciclo de vida do áudio do host', () => {
  class Context {
    state: AudioContextState = 'suspended'
    suspensions = 0
    resumptions = 0
    rejectResume = false
    suspend() {
      this.suspensions++
      this.state = 'suspended'
      return Promise.resolve()
    }
    resume() {
      this.resumptions++
      if (this.rejectResume) return Promise.reject(new Error('Context closed during resume'))
      this.state = 'running'
      return Promise.resolve()
    }
  }

  function fixture() {
    const bridge = load({ globals: { AudioContext: Context } })
    return {
      create: () => bridge.createAudioContext<Context>(),
      mute: (muted: boolean) =>
        bridge.fire('message', { source: bridge.parent, data: { type: 'sz:audio', muted } }),
    }
  }

  it('som ligado inicial não tenta iniciar contextos sem gesto nem reabrir os fechados', () => {
    const { create, mute } = fixture()
    const idle = create()
    const closed = create()
    closed.state = 'closed'
    mute(false)
    expect(idle.resumptions).toBe(0)
    expect(closed.resumptions).toBe(0)
  })

  it('retoma apenas o áudio que o host suspendeu, uma vez por alternância', () => {
    const { create, mute } = fixture()
    const playing = create()
    playing.state = 'running'
    const idle = create()
    mute(true)
    expect(playing.suspensions).toBe(1)
    expect(idle.suspensions).toBe(0)
    mute(false)
    mute(false)
    expect(playing.resumptions).toBe(1)
    expect(idle.resumptions).toBe(0)
  })

  it('descarta contexto fechado enquanto estava mudo', () => {
    const { create, mute } = fixture()
    const playing = create()
    playing.state = 'running'
    mute(true)
    playing.state = 'closed'
    mute(false)
    expect(playing.resumptions).toBe(0)
  })

  it('trata a rejeição assíncrona quando o jogo fecha o contexto durante a retomada', async () => {
    const { create, mute } = fixture()
    const playing = create()
    playing.state = 'running'
    mute(true)
    playing.rejectResume = true
    mute(false)
    await Promise.resolve()
    expect(playing.resumptions).toBe(1)
  })
})

it('o placar da Cena Viva envia apenas a contagem após gesto, sem confirmar o exercício', () => {
  const bridge = load({ runtime: buildInputBridgeRuntime('https://aula.example') })
  bridge.pontos(1)
  expect(bridge.sent).toEqual([])
  bridge.fire('pointerup', { isTrusted: true })
  for (const invalido of [-1, 1.5, NaN, '2', null]) bridge.pontos(invalido)
  bridge.pontos(2)
  expect(bridge.sent).toEqual([
    { message: { type: 'sz:cena-viva-placar', estrelas: 2 }, targetOrigin: 'https://aula.example' },
  ])
})
