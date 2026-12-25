/**
 * MP-39 com o interpretador REAL: o programa Turtle da criança roda em CPython 3.14.2 (a versão do
 * Pyodide) com o `_sz_turtle_backend.py` e o `turtle.py` do navegador, falando com o renderizador
 * real; a partida vem do kernel qualificado pela ponte e pelo adaptador fino. O Pyodide no quadro
 * isolado é provado no navegador (e2e-runtime/python-turtle-multiplayer.spec.ts).
 */
import { afterAll, describe, expect, test } from 'bun:test'
import {
  installRecordingCanvas,
  sharedMarks,
} from '../../../runtime/python/turtle/__fixtures__/recordingCanvas'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { runChildProgram } from './__fixtures__/turtle/child'
import { drawingMatches } from './__fixtures__/turtle/expect'
import { openTurtleRoom, publicHash, type TurtleRoom } from './__fixtures__/turtle/room'
import { compileTurtleRules, TURTLE_LAYOUT, TURTLE_PALETTE } from './__fixtures__/turtle/rules'
import { createTurtleScreen } from './__fixtures__/turtle/screen'

const canvasPort = installRecordingCanvas()
afterAll(() => canvasPort.restore())

const CHILD = '#0f766e'

/** A estrela da criança, a tartaruga dela andando por `forward`/`goto` e teclas locais. */
const PROGRAM = `import turtle

tela = turtle.Screen()
caneta = turtle.Turtle()
caneta.speed(0)
caneta.color("${CHILD}")
for _ in range(5):
    caneta.forward(120)
    caneta.right(144)
# forward/goto locais: só a tartaruga da criança anda.
caneta.penup()
caneta.goto(250, -200)
caneta.pendown()
caneta.forward(30)

def limpar():
    caneta.clear()

def reiniciar():
    caneta.reset()
    caneta.color("${CHILD}")
    caneta.forward(50)

def tudo():
    tela.clearscreen()

def fechar():
    turtle.bye()

def quebrar():
    1 / 0

tela.onkey(limpar, "1")
tela.onkey(reiniciar, "2")
tela.onkey(fechar, "3")
tela.onkey(quebrar, "4")
tela.onkey(tudo, "5")
tela.listen()
print("pronto")
turtle.done()
`

/** O mesmo desenho, e o programa quebra no nível de cima (erro do interpretador). */
const FAILING = `import turtle

caneta = turtle.Turtle()
caneta.speed(0)
caneta.color("${CHILD}")
caneta.forward(120)
raise RuntimeError("erro de propósito")
`

async function open(): Promise<TurtleRoom> {
  const kernel = await qualifiedKernel()
  const { rules } = await compileTurtleRules('cooperative', kernel.hash)
  const match = await openTurtleRoom({
    rules,
    kernel,
    frames: () => canvasPort.frames(),
    screens: (slot) => (slot === 1 ? createTurtleScreen({ child: false }) : null),
  })
  // A camada da partida nasce com o primeiro estado; antes dele as teclas não são da partida.
  await match.step(2)
  return match
}

/** Linhas da criança na última pintura da tela 1 (a cena dela é pintada com `stroke(path)`). */
function childLines(match: TurtleRoom) {
  return canvasPort
    .lastPaint(match.seat(1).screen.canvas())
    .filter(
      (call) => call.name === 'stroke' && call.args.length === 1 && call.strokeStyle === CHILD,
    ).length
}

/** Uma tecla na tela 1: o Python e a partida recebem; espera o Python voltar ao mainloop. */
async function key(match: TurtleRoom, child: ReturnType<typeof runChildProgram>, value: string) {
  const before = child.requests()
  tap(match, value)
  await child.waiting(before)
  canvasPort.frames()
}

/** Os jogadores 2 e 3 marcam um ponto cada; espera o kernel confirmar cada um. */
async function drawShared(match: TurtleRoom) {
  for (const slot of [2, 3] as const) {
    const before = match.entities(1, 'ponto').length
    match.seat(slot).screen.key(' ', 'keydown')
    match.seat(slot).screen.key(' ', 'keyup')
    for (let tick = 0; tick < 20 && match.entities(1, 'ponto').length === before; tick++)
      await match.step()
    await match.step()
  }
}

/** O onkey do Turtle responde ao soltar a tecla, como no Tk. */
function tap(match: TurtleRoom, value: string) {
  match.seat(1).screen.key(value, 'keydown')
  match.seat(1).screen.key(value, 'keyup')
}

describe('Turtle · o programa da criança no interpretador real', () => {
  test('o programa desenha o dele; forward/goto locais não mexem na partida, e a partida não mexe nele', async () => {
    const match = await open()
    const child = runChildProgram(PROGRAM, match.seat(1).screen.renderer)
    try {
      await child.waiting()
      await match.step(2)
      const kernelTurtle = () =>
        match.entities(1, 'tartaruga').find((turtle) => turtle.ownerSlot === 1)!.position
      // O Python andou com a tartaruga dele até (250, -200); a do kernel continua no começo.
      expect(kernelTurtle()).toEqual([...TURTLE_LAYOUT.turtles[1], 0])
      expect(match.seat(1).adapter.collectInput(match.room.stats().tick + 1)).toEqual([])
      await drawShared(match)
      expect(drawingMatches(match)).toBe(true)
      canvasPort.frames()
      expect(childLines(match)).toBeGreaterThan(0)
      const paint = canvasPort.lastPaint(match.seat(1).screen.canvas())
      expect(sharedMarks(paint, TURTLE_PALETTE[1]!).dots).toBe(1)
      expect(sharedMarks(paint, TURTLE_PALETTE[2]!).dots).toBe(1)
      // Um erro dentro de um onkey é impresso e o programa segue, como no Tk; a partida também.
      await key(match, child, '4')
      expect(child.requests()).toBeGreaterThan(0)
      await drawShared(match)
      expect(drawingMatches(match)).toBe(true)
      expect(match.seat(1).errors).toEqual([])
      child.stop()
      expect((await child.exited).stderr).toContain('ZeroDivisionError')
    } finally {
      child.stop()
      await child.exited
      await match.close()
    }
  }, 120_000)

  // MP-39: `speed()` só muda a animação da tartaruga da criança na tela dela. Com a mesma entrada,
  // a partida e o desenho compartilhado são os mesmos na animação mais lenta (1) e sem animação (0).
  test('a velocidade da animação da criança não muda a partida nem o desenho compartilhado', async () => {
    const run = async (speed: 0 | 1) => {
      const match = await open()
      const child = runChildProgram(
        PROGRAM.replace('caneta.speed(0)', `caneta.speed(${speed})`),
        match.seat(1).screen.renderer,
      )
      try {
        await child.waiting(undefined, 90_000)
        await match.step(2)
        await drawShared(match)
        await match.step(3)
        return {
          hash: await publicHash(match.state(1).publicState),
          drawing: drawingMatches(match),
          points: match.entities(1, 'ponto').length,
        }
      } finally {
        child.stop()
        await child.exited
        await match.close()
      }
    }
    const instant = await run(0)
    const animated = await run(1)
    expect(instant.points).toBe(2)
    expect(animated).toEqual(instant)
    expect(animated.drawing).toBe(true)
  }, 240_000)

  test('clear(), reset() e clearscreen() do Python real não apagam a partida', async () => {
    const match = await open()
    const child = runChildProgram(PROGRAM, match.seat(1).screen.renderer)
    try {
      await child.waiting()
      await drawShared(match)
      const shared = match.seat(1).screen.renderer.presentation.inspect()
      expect(shared.strokes).toHaveLength(2)
      canvasPort.frames()
      const drawn = childLines(match)
      // clear(): somem os traços da tartaruga da criança; só a forma dela fica (um contorno).
      await key(match, child, '1')
      const cleared = childLines(match)
      expect(cleared).toBeLessThan(drawn)
      expect(cleared).toBeLessThanOrEqual(1)
      expect(match.seat(1).screen.renderer.presentation.inspect()).toEqual(shared)
      // reset() e um traço novo.
      await key(match, child, '2')
      expect(childLines(match)).toBeGreaterThan(cleared)
      expect(match.seat(1).screen.renderer.presentation.inspect()).toEqual(shared)
      // clearscreen(): a tela da criança inteira recomeça.
      await key(match, child, '5')
      expect(childLines(match)).toBeLessThanOrEqual(1)
      expect(match.seat(1).screen.renderer.presentation.inspect()).toEqual(shared)
      const paint = canvasPort.lastPaint(match.seat(1).screen.canvas())
      expect(sharedMarks(paint, TURTLE_PALETTE[1]!).dots).toBe(1)
      await match.step(2)
      expect(drawingMatches(match)).toBe(true)
    } finally {
      child.stop()
      await child.exited
      await match.close()
    }
  }, 120_000)

  test('bye() do Python real fecha a tela dele; a partida continua visível e atualizada', async () => {
    const match = await open()
    const child = runChildProgram(PROGRAM, match.seat(1).screen.renderer)
    try {
      await child.waiting()
      await drawShared(match)
      tap(match, '3')
      const result = await child.exited
      expect(result.code).not.toBeNull()
      canvasPort.frames()
      // A tela da criança fechou; o canvas volta só com a partida.
      expect(match.seat(1).screen.canvas()).not.toBeNull()
      expect(childLines(match)).toBe(0)
      // A partida segue: um ponto novo chega à tela fechada pelo Python.
      match.seat(4).screen.key(' ', 'keydown')
      match.seat(4).screen.key(' ', 'keyup')
      await match.step(4)
      canvasPort.frames()
      expect(drawingMatches(match)).toBe(true)
      const paint = canvasPort.lastPaint(match.seat(1).screen.canvas())
      expect(sharedMarks(paint, TURTLE_PALETTE[3]!).dots).toBe(1)
      // As teclas da partida continuam chegando à ponte com a tela da criança fechada.
      match.seat(1).screen.key('ArrowRight', 'keydown')
      await match.step(6)
      match.seat(1).screen.key('ArrowRight', 'keyup')
      await match.step(1)
      expect(
        match.entities(1, 'tartaruga').find((turtle) => turtle.ownerSlot === 1)!.position[0],
      ).toBeGreaterThan(TURTLE_LAYOUT.turtles[1][0])
    } finally {
      child.stop()
      await child.exited
      await match.close()
    }
  }, 120_000)

  test('erro do Python: a execução descartada não recebe nem avisa nada; rodar de novo reconstrói sem duplicar', async () => {
    const match = await open()
    await drawShared(match)
    const first = runChildProgram(FAILING, match.seat(1).screen.renderer)
    let second: ReturnType<typeof runChildProgram> | null = null
    try {
      const result = await first.exited
      expect(result.code).not.toBe(0)
      expect(result.completed).toBe(false)
      expect(result.stderr).toContain('RuntimeError: erro de propósito')
      // Como o quadro faz com o erro do programa: o renderizador e a ponte da execução saem.
      const old = match.seat(1)
      const oldCanvas = old.screen.canvas()
      second = null
      const rerun = await match.rerun(1, async () => {
        const screen = await createTurtleScreen({ child: false })
        second = runChildProgram(PROGRAM, screen.renderer)
        return screen
      })
      const oldBatches = old.screen.batches()
      const keys: string[] = []
      old.screen.renderer.presentation.subscribeKeys((value) => keys.push(value))
      oldCanvas?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))
      await drawShared(match)
      expect(old.screen.batches()).toBe(oldBatches)
      expect(keys).toEqual([])
      expect(() => old.bridge.findBoundEntity(1)).toThrow(
        expect.objectContaining({ code: 'DETACHED' }),
      )
      // A execução nova: o programa desenha de novo e a partida volta inteira, uma vez só.
      await second!.waiting()
      await match.step(2)
      canvasPort.frames()
      expect(drawingMatches(match)).toBe(true)
      expect(rerun.screen.renderer.presentation.counts().points).toBe(
        match.entities(1, 'ponto').length,
      )
      expect(match.entities(1, 'ponto')).toHaveLength(4)
      expect(childLines(match)).toBeGreaterThan(0)
    } finally {
      first.stop()
      ;(second as ReturnType<typeof runChildProgram> | null)?.stop()
      await first.exited
      await (second as ReturnType<typeof runChildProgram> | null)?.exited
      await match.close()
    }
  }, 120_000)
})
