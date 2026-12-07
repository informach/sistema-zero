/**
 * A foto do mundo do Mundo 3D no laboratório (Etapa 3.4): só a primeira mensagem do quadro da
 * foto, com o token dele e a porta, vale; a resposta chega por essa porta. Sem WebGL, sem a foto e
 * passado o prazo, a recusa tem a frase do mundo. O quadro sai sempre.
 */
import { describe, expect, test } from 'bun:test'
import { runInThisContext } from 'node:vm'
import type { World3dCollisionMapExport } from '../../world-3d/runtimeContract'
import { simulatorCopy } from '../simulator/panelCopy'
import { LabProblem } from './labInputs'
import {
  captureWorldPhoto,
  LAB_WORLD_CAPTURE_MESSAGE,
  worldCaptureScript,
  worldCaptureTransform,
} from './labWorldCapture'

const PHOTO = { version: 1, worldSize: 120 } as unknown as World3dCollisionMapExport

function bench(deadlineMs = 2_000) {
  const owner = new EventTarget()
  const frameWindow = {} as Window
  let removed = 0
  const controller = new AbortController()
  const result = captureWorldPhoto({
    document: '<!doctype html>',
    token: 'token-certo',
    createFrame: () => ({
      window: frameWindow,
      remove() {
        removed++
      },
    }),
    signal: controller.signal,
    deadlineMs,
    owner: owner as unknown as Window,
  })
  const deliver = (source: unknown, data: unknown, port?: MessagePort) => {
    const event = new MessageEvent('message', { data, ports: port ? [port] : [] })
    Object.defineProperty(event, 'source', { value: source })
    owner.dispatchEvent(event)
  }
  return { result, deliver, frameWindow, controller, removed: () => removed }
}

const settle = () => new Promise((done) => setTimeout(done, 20))

describe('laboratório do Multiplayer: foto do mundo', () => {
  test('vale a primeira mensagem do quadro com o token; a foto chega pela porta dela', async () => {
    const { result, deliver, frameWindow, removed } = bench()
    const forged = new MessageChannel()
    deliver({}, { type: LAB_WORLD_CAPTURE_MESSAGE, token: 'token-certo' }, forged.port2)
    deliver(frameWindow, { type: LAB_WORLD_CAPTURE_MESSAGE, token: 'outro' }, forged.port2)
    const channel = new MessageChannel()
    deliver(frameWindow, { type: LAB_WORLD_CAPTURE_MESSAGE, token: 'token-certo' }, channel.port2)
    // Uma segunda porta do mesmo quadro (o código da criança roda depois) não é ouvida.
    const late = new MessageChannel()
    deliver(frameWindow, { type: LAB_WORLD_CAPTURE_MESSAGE, token: 'token-certo' }, late.port2)
    late.port1.postMessage({ ok: true, map: { version: 1, worldSize: 999 } })
    forged.port1.postMessage({ ok: true, map: { version: 1, worldSize: 999 } })
    await settle()
    channel.port1.postMessage({ ok: true, map: PHOTO })
    expect(await result).toEqual(PHOTO)
    expect(removed()).toBe(1)
    for (const port of [forged.port1, late.port1, channel.port1]) port.close()
  })

  test('sem WebGL no quadro, a recusa é a do mundo, na hora', async () => {
    const { result, deliver, frameWindow, removed } = bench()
    const channel = new MessageChannel()
    deliver(frameWindow, { type: LAB_WORLD_CAPTURE_MESSAGE, token: 'token-certo' }, channel.port2)
    channel.port1.postMessage({ ok: false, code: 'webgl' })
    const problem = await result.catch((error: unknown) => error)
    expect(problem).toBeInstanceOf(LabProblem)
    expect((problem as LabProblem).code).toBe('world')
    expect((problem as LabProblem).detail).toContain('WebGL')
    expect(removed()).toBe(1)
    channel.port1.close()
  })

  test('passado o prazo sem a foto, a recusa é a do mundo que não se montou (não a do WebGL)', async () => {
    const { result, removed } = bench(30)
    const problem = await result.catch((error: unknown) => error)
    expect((problem as LabProblem).code).toBe('world-pending')
    expect((problem as LabProblem).detail).toContain('não ficou pronto')
    expect((problem as LabProblem).detail).not.toContain('WebGL')
    expect(removed()).toBe(1)
  })

  test('encerrar o laboratório antes da foto tira o quadro', async () => {
    const { result, controller, removed } = bench()
    controller.abort(new LabProblem('changed'))
    const problem = await result.catch((error: unknown) => error)
    expect((problem as LabProblem).code).toBe('changed')
    expect(removed()).toBe(1)
  })

  test('o script do quadro abre o canal antes de tudo e prende a foto do motor', () => {
    const script = worldCaptureScript('abc')
    expect(script.indexOf('new MessageChannel()')).toBeLessThan(script.indexOf('SZWorld3D'))
    expect(script).toContain('"abc"')
    expect(script).toContain('exportCollisionMap')
    expect(() => new Function(script)).not.toThrow()
  })
})

describe('laboratório do Multiplayer: o código da criança no quadro da foto', () => {
  test('roda até o fim com o mp local sem partida (a prévia individual pararia no primeiro mp)', () => {
    // O script confiável define o mp local antes de tudo (aqui, sem WebGL, ele para logo depois).
    new Function(worldCaptureScript('t'))()
    const scope = globalThis.window as unknown as Record<string, unknown>
    const child = `mp.rules.configure({ mode: 'cooperative' });
mp.rules.action({ id: 'andar' });
window.__mundo = 'montado';
mp.bindPlayer(window.__pessoa, mp.myPlayer());
mp.whenStarted(function () { window.__partida = 'nunca'; });
window.__jogador = mp.myPlayer();
var __topoDaCrianca = 7;
function __funcaoDaCrianca() { return __topoDaCrianca + 1; }`
    // Como script clássico (código global, fora do modo estrito): o escopo `with` só responde `mp`.
    runInThisContext(worldCaptureTransform(child))
    expect(scope.__mundo).toBe('montado')
    expect(scope.__jogador).toBe(1)
    expect(scope.__partida).toBeUndefined()
    // As declarações do topo continuam globais, como no script de verdade.
    expect(scope.__topoDaCrianca).toBe(7)
    expect((scope.__funcaoDaCrianca as () => number)()).toBe(8)
    // O mp global de verdade continua como estava: só o nome é sombreado.
    expect(Object.hasOwn(scope, 'mp')).toBe(false)
  })

  test('num script módulo, o mp local é uma constante no topo e as importações seguem válidas', () => {
    const module = "import * as THREE from 'three';\nmp.rules.configure({});"
    const transformed = worldCaptureTransform(module)
    expect(transformed.startsWith('const mp = window.__szLabWorldMp;\n')).toBe(true)
    expect(transformed).toContain("import * as THREE from 'three';")
    expect(transformed).not.toContain('with (')
    // Sem import/export, é script clássico: o escopo `with`.
    expect(worldCaptureTransform('mp.rules.configure({});')).toContain('with (window.')
  })
})

describe('laboratório do Multiplayer: as duas frases da foto do mundo', () => {
  test('sem WebGL fala do navegador; o mundo que não se montou fala do projeto, sem WebGL', () => {
    const t = simulatorCopy('pt-BR')
    const webgl = t('lab.problem.world')
    const pending = t('lab.problem.world-pending')
    expect(webgl).toContain('WebGL')
    expect(pending).not.toContain('WebGL')
    expect(pending).toContain('não terminou de se montar')
    expect(pending).toContain('arquivo principal')
    expect(pending).toContain('Seu projeto foi preservado.')
    expect(simulatorCopy('en')('lab.problem.world-pending')).not.toContain('WebGL')
  })
})
