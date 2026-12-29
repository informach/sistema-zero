import { describe, expect, test } from 'bun:test'
import {
  createPgzeroHostPresentation,
  PGZERO_GLIDE_MS,
  PGZERO_POINTER_INTERVAL_MS,
  type PgzeroHostImage,
} from './hostPresentation'
import {
  PGZERO_PRESENTATION_LIMITS,
  PGZERO_PRESENTATION_VERSION,
  type PgzeroPresentationBatch,
  PgzeroPresentationError,
  type PgzeroPresentationInput,
  type PgzeroPresentationOperation,
  readPgzeroPresentationInput,
} from './presentationProtocol'

type Actor = Extract<PgzeroPresentationOperation, { op: 'actor' }>
const actor = (change: Partial<Actor> = {}): Actor => ({
  op: 'actor',
  id: 1,
  shape: 'box',
  x: 0,
  y: 0,
  w: 32,
  h: 24,
  angle: 0,
  color: '#22c55e',
  pattern: 'solid',
  ring: null,
  label: 'Jogador 1',
  visible: true,
  image: null,
  move: 'glide',
  ...change,
})
const batch = (
  layer: number,
  operations: PgzeroPresentationOperation[],
): PgzeroPresentationBatch => ({
  version: PGZERO_PRESENTATION_VERSION,
  layer,
  operations,
})

/** Um contexto 2D que só registra as chamadas (o desenho real é conferido no Chromium). */
function recordingContext() {
  const calls: [string, ...unknown[]][] = []
  const ctx = new Proxy(
    {},
    {
      get: (_target, key) =>
        key === 'measureText'
          ? (text: string) => ({ width: text.length * 7 })
          : (...args: unknown[]) => {
              calls.push([String(key), ...args])
            },
      set: (_target, key, value) => {
        calls.push([`set:${String(key)}`, value])
        return true
      },
    },
  ) as unknown as CanvasRenderingContext2D
  return { ctx, calls }
}

function clock() {
  let time = 1000
  const timers = new Map<number, { at: number; run(): void }>()
  let next = 1
  return {
    now: () => time,
    setTimer(run: () => void, ms: number) {
      const id = next++
      timers.set(id, { at: time + ms, run })
      return id
    },
    clearTimer(id: unknown) {
      timers.delete(id as number)
    },
    advance(ms: number) {
      time += ms
      for (const [id, timer] of [...timers].sort((a, b) => a[1].at - b[1].at))
        if (timer.at <= time) {
          timers.delete(id)
          timer.run()
        }
    },
    pending: () => timers.size,
  }
}

describe('camada da partida no Pygame Zero', () => {
  test('uma tecla fora do protocolo (ç, é) nunca sai: ela derrubaria a execução', () => {
    const host = createPgzeroHostPresentation({ onChange: () => {} })
    const got: PgzeroPresentationInput[] = []
    host.subscribeInput((input) => got.push(input))
    host.apply(batch(1, []))
    for (const [code, key] of [
      ['Semicolon', 'ç'],
      ['Quote', 'é'],
      ['KeyA', 'a'.repeat(30)],
    ] as const) {
      host.key(code, key, true, false)
      host.key(code, key, false, false)
    }
    host.key('KeyA', 'a', true, false)
    expect(got).toEqual([{ kind: 'key', key: 'a', down: true }])
    for (const input of got) expect(readPgzeroPresentationInput(input)).toEqual(input)
  })

  test('com a imagem carregada, cada vaga continua com a cor e o padrão dela', () => {
    const source = {} as CanvasImageSource
    const host = createPgzeroHostPresentation({
      onChange: () => {},
      image: () => ({ source, width: 8, height: 8 }),
    })
    const { ctx, calls } = recordingContext()
    host.apply(
      batch(1, [
        actor({ id: 1, image: 'images/heroi.png', color: '#ef4444', pattern: 'stripes' }),
        actor({ id: 2, x: 60, image: 'images/heroi.png', color: '#2563eb', pattern: 'dots' }),
      ]),
    )
    host.draw(ctx, 200, 100, 0)
    expect(calls.filter(([name]) => name === 'drawImage')).toHaveLength(2)
    const styles = calls.filter(([name]) => name === 'set:strokeStyle' || name === 'set:fillStyle')
    for (const color of ['#ef4444', '#2563eb'])
      expect(styles.some(([, value]) => value === color)).toBe(true)
  })

  test('o texto da camada não fica pequeno demais quando a tela do jogo encolhe', () => {
    const host = createPgzeroHostPresentation({ onChange: () => {} })
    host.apply(batch(1, [actor(), { op: 'hud', lines: ['Família: 1'] }]))
    const { ctx, calls } = recordingContext()
    // A tela do jogo aparece com metade do tamanho (1 pixel do jogo = 0,5 pixel da página).
    host.draw(ctx, 640, 480, 0, 0.5)
    const fonts = calls.filter(([name]) => name === 'set:font').map(([, value]) => String(value))
    expect(fonts.some((font) => font.includes('24px'))).toBe(true)
    expect(fonts.some((font) => font.includes('28px'))).toBe(true)
  })

  test('o giro mostrado vai pelo caminho mais curto', () => {
    const time = clock()
    const host = createPgzeroHostPresentation({ onChange: () => {}, now: time.now })
    const { ctx, calls } = recordingContext()
    host.apply(batch(1, [actor({ angle: 170, move: 'snap' })]))
    host.apply(batch(1, [actor({ angle: -170 })]))
    host.draw(ctx, 200, 100, time.now() + PGZERO_GLIDE_MS / 2)
    const rotation = calls.find(([name]) => name === 'rotate')![1] as number
    // No meio do giro de 170° a −170°, a nave aponta para 180° (não para 0°).
    expect(Math.abs(Math.abs(rotation) - Math.PI)).toBeLessThan(1e-9)
  })

  test('o aviso igual a uma linha do placar não é lido duas vezes', () => {
    const host = createPgzeroHostPresentation({ onChange: () => {} })
    host.apply(
      batch(1, [
        { op: 'hud', lines: ['Fim: o Jogador 2 venceu', 'Família: 3'] },
        { op: 'notice', text: 'Fim: o Jogador 2 venceu' },
      ]),
    )
    expect(host.text()).toBe('Fim: o Jogador 2 venceu. Família: 3')
  })

  test('descartar a camada solta as teclas e o toque presos antes de parar de avisar', () => {
    const host = createPgzeroHostPresentation({ onChange: () => {} })
    const got: PgzeroPresentationInput[] = []
    host.subscribeInput((input) => got.push(input))
    host.apply(batch(1, []))
    host.key('ArrowLeft', 'ArrowLeft', true, false)
    host.pointer(10, 10, true)
    got.length = 0
    host.dispose()
    expect(got).toEqual([
      { kind: 'key', key: 'ArrowLeft', down: false },
      { kind: 'pointer', x: 0, y: 0, down: false },
    ])
  })

  test('um lote é aplicado inteiro ou nada, e uma camada antiga é ignorada', () => {
    let changes = 0
    const host = createPgzeroHostPresentation({ onChange: () => changes++ })
    expect(host.live()).toBe(false)
    expect(host.apply(batch(2, [actor(), { op: 'hud', lines: ['Pontos: 1'] }]))).toBe('applied')
    expect(host.counts()).toMatchObject({ layer: 2, actors: 1 })
    const tooMany = Array.from({ length: PGZERO_PRESENTATION_LIMITS.actors }, (_, i) =>
      actor({ id: i + 2 }),
    )
    expect(() => host.apply(batch(2, tooMany))).toThrow(PgzeroPresentationError)
    // Nada do lote recusado ficou.
    expect(host.counts()).toMatchObject({ layer: 2, actors: 1 })
    expect(host.apply(batch(1, [actor({ id: 9 })]))).toBe('stale')
    expect(host.inspect().actors.map((item) => item.id)).toEqual([1])
    // Uma camada maior começa do zero.
    expect(host.apply(batch(3, [actor({ id: 5 })]))).toBe('applied')
    expect(host.inspect()).toMatchObject({ layer: 3, hud: [], notice: null })
    expect(host.inspect().actors.map((item) => item.id)).toEqual([5])
    expect(changes).toBe(2)
  })

  test('o mesmo lote duas vezes não duplica, e a inspeção é uma cópia', () => {
    const host = createPgzeroHostPresentation({ onChange: () => {} })
    const operations = [actor(), actor({ id: 2, x: 40 })]
    host.apply(batch(1, operations))
    host.apply(batch(1, operations))
    expect(host.counts().actors).toBe(2)
    const seen = host.inspect()
    ;(seen.actors[0] as { x: number }).x = 999
    ;(seen.hud as string[]).push('falso')
    expect(host.inspect().actors[0]!.x).toBe(0)
    expect(host.inspect().hud).toEqual([])
  })

  test('a pose mostrada desliza até a nova; o teleporte pula na hora', () => {
    const time = clock()
    const host = createPgzeroHostPresentation({ onChange: () => {}, now: time.now })
    const { ctx, calls } = recordingContext()
    const translations = () =>
      calls.filter(([name]) => name === 'translate').map(([, x, y]) => [x, y])
    host.apply(batch(1, [actor({ x: 0, y: 0 })]))
    host.apply(batch(1, [actor({ x: 100, y: 0 })]))
    expect(host.counts().gliding).toBe(1)
    calls.length = 0
    // Na metade do caminho, a pose desenhada está no meio; ainda vale pintar de novo.
    expect(host.draw(ctx, 200, 100, time.now() + PGZERO_GLIDE_MS / 2)).toBe(true)
    expect(translations()).toContainEqual([50, 0])
    calls.length = 0
    expect(host.draw(ctx, 200, 100, time.now() + PGZERO_GLIDE_MS)).toBe(false)
    expect(translations()).toContainEqual([100, 0])
    // O que vale para a partida é sempre a pose mandada.
    expect(host.inspect().actors[0]).toMatchObject({ x: 100 })
    host.apply(batch(1, [actor({ x: -80, y: 30, move: 'snap' })]))
    expect(host.counts().gliding).toBe(0)
    calls.length = 0
    expect(host.draw(ctx, 200, 100, time.now())).toBe(false)
    expect(translations()).toContainEqual([-80, 30])
  })

  test('a imagem é só aparência: chega depois, e o tamanho continua o do collider', () => {
    const loaded = new Map<string, PgzeroHostImage>()
    const host = createPgzeroHostPresentation({
      onChange: () => {},
      image: (path) => loaded.get(path) ?? null,
    })
    const { ctx, calls } = recordingContext()
    host.apply(batch(1, [actor({ image: 'images/nave.png', w: 30, h: 20, move: 'snap' })]))
    host.draw(ctx, 200, 100, 0)
    // Sem a imagem ainda: o formato do collider.
    expect(calls.some(([name]) => name === 'drawImage')).toBe(false)
    expect(calls).toContainEqual(['rect', -15, -10, 30, 20])
    // A imagem chega (de outro tamanho): é desenhada no tamanho do collider.
    const source = {} as CanvasImageSource
    loaded.set('images/nave.png', { source, width: 640, height: 480 })
    calls.length = 0
    host.draw(ctx, 200, 100, 0)
    expect(calls).toContainEqual(['drawImage', source, -15, -10, 30, 20])
    expect(host.inspect().actors[0]).toMatchObject({ w: 30, h: 20, x: 0, y: 0 })
  })

  test('as teclas saem por tecla física, sem repetição, e a soltura sempre chega', () => {
    const host = createPgzeroHostPresentation({ onChange: () => {} })
    const got: PgzeroPresentationInput[] = []
    host.subscribeInput((input) => got.push(input))
    // Sem camada viva, a pressão não sai.
    host.key('KeyW', 'w', true, false)
    expect(got).toEqual([])
    host.apply(batch(1, []))
    host.key('KeyW', 'w', true, false)
    host.key('KeyW', 'w', true, true)
    // Com o Shift, o `key` muda; a soltura sai com o nome da pressão.
    host.key('KeyW', 'W', false, false)
    host.key('ArrowLeft', 'ArrowLeft', true, false)
    host.release()
    host.key('ArrowLeft', 'ArrowLeft', false, false)
    expect(got).toEqual([
      { kind: 'key', key: 'w', down: true },
      { kind: 'key', key: 'w', down: false },
      { kind: 'key', key: 'ArrowLeft', down: true },
      { kind: 'key', key: 'ArrowLeft', down: false },
    ])
  })

  test('o arrasto sai no máximo 30 vezes por segundo, o último ponto vence e a soltura sai', () => {
    const time = clock()
    const host = createPgzeroHostPresentation({
      onChange: () => {},
      now: time.now,
      setTimer: time.setTimer,
      clearTimer: time.clearTimer,
    })
    const got: PgzeroPresentationInput[] = []
    host.subscribeInput((input) => got.push(input))
    host.apply(batch(1, []))
    host.pointer(10, 10, true)
    // Dez movimentos em 10 ms: nenhum sai agora.
    for (let i = 1; i <= 10; i++) {
      time.advance(1)
      host.pointer(10 + i, 10, true)
    }
    expect(got).toHaveLength(1)
    time.advance(PGZERO_POINTER_INTERVAL_MS)
    expect(got).toHaveLength(2)
    expect(got[1]).toEqual({ kind: 'pointer', x: 20, y: 10, down: true })
    // Num segundo de arrasto contínuo (um movimento por ms), no máximo 31 entradas.
    const before = got.length
    for (let i = 0; i < 1000; i++) {
      time.advance(1)
      host.pointer(i % 50, 0, true)
    }
    expect(got.length - before).toBeLessThanOrEqual(31)
    host.pointer(3, 4, false)
    expect(got.at(-1)).toEqual({ kind: 'pointer', x: 3, y: 4, down: false })
    expect(time.pending()).toBe(0)
    // Perder o foco no meio de um arrasto solta o ponteiro.
    host.pointer(1, 1, true)
    host.release()
    expect(got.at(-1)).toMatchObject({ kind: 'pointer', down: false })
  })

  test('depois do descarte nada é aplicado, desenhado nem avisado', () => {
    const time = clock()
    const host = createPgzeroHostPresentation({
      onChange: () => {},
      now: time.now,
      setTimer: time.setTimer,
      clearTimer: time.clearTimer,
    })
    const got: PgzeroPresentationInput[] = []
    host.subscribeInput((input) => got.push(input))
    host.apply(batch(1, [actor()]))
    host.pointer(0, 0, true)
    time.advance(1)
    host.pointer(5, 5, true)
    host.key('KeyA', 'a', true, false)
    host.dispose()
    const count = got.length
    host.dispose()
    time.advance(PGZERO_POINTER_INTERVAL_MS * 2)
    host.key('KeyA', 'a', false, false)
    host.release()
    expect(got).toHaveLength(count)
    expect(() => host.apply(batch(2, []))).toThrow(PgzeroPresentationError)
    const { ctx, calls } = recordingContext()
    expect(host.draw(ctx, 10, 10, 0)).toBe(false)
    expect(calls).toEqual([])
    expect(host.live()).toBe(false)
    expect(host.counts()).toMatchObject({ actors: 0, listeners: 0 })
    expect(host.text()).toBe('')
    expect(host.subscribeInput(() => {})).toBeInstanceOf(Function)
    expect(host.counts().listeners).toBe(0)
  })

  test('o placar e o aviso também em texto', () => {
    const host = createPgzeroHostPresentation({ onChange: () => {} })
    host.apply(
      batch(1, [
        { op: 'hud', lines: ['Pontos da família: 2', 'Sua ficha: 3'] },
        { op: 'notice', text: 'Fim da partida' },
      ]),
    )
    expect(host.text()).toBe('Pontos da família: 2. Sua ficha: 3. Fim da partida')
  })
})
