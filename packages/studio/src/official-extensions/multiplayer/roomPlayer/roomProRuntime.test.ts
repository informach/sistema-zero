/**
 * MP-44 (31/12/2026): o jogo Pro na PÁGINA DA SALA (`/sala` de quem entra e `/jogar/<id>/sala` de
 * quem abre) vem sempre do compilador do app (`…/salas/:id/jogo-pro`).
 *
 * O aceite da staging de 31/12 (run 53004589216) achou o defeito: o Mundo 3D do Pro monta pela
 * execução leve desde 29/12, e a página da sala usava esse documento. Os módulos dele são `blob:`, e a
 * CSP estrita das páginas da sala (`script-src 'self' 'unsafe-inline' data: https:
 * 'wasm-unsafe-eval'`, herdada pelo quadro `srcdoc`) os recusa: a convidada ficou com a tela vazia,
 * "mp is not defined", e caiu da sala. No editor (`/estudio/pro`, com `blob:`) nada muda.
 */
import { beforeEach, describe, expect, test } from 'bun:test'
import type { Project } from '#core'
import { proProject } from '../../../../tests/multiplayer/proTarget'
import {
  buildProMultiplayerGame,
  forgetProMultiplayerBuilds,
  projectProMultiplayerTree,
} from '../../../modes/pro/multiplayerBuild'
import { roomProRuntime } from './roomHost'

const ROOM = { roomId: '7c9e6679-7425-40de-944b-e07fc1f90ae7', generation: 3 }
const ARTIFACT = {
  id: 'a'.repeat(64),
  sha256: 'b'.repeat(64),
  url: `https://runtime.example.com/v1/artifacts/${'a'.repeat(64)}/index.html`,
  expiresAt: Date.now() + 60 * 60_000,
}

async function worldPro(): Promise<Project> {
  return (await proProject('cooperative', 'world-3d')) as unknown as Project
}

beforeEach(() => forgetProMultiplayerBuilds())

describe('o jogo Pro na página da sala (MP-44)', () => {
  test('o compilador da sala é o único caminho da página (hostedOnly)', () => {
    const runtime = roomProRuntime(
      () => ROOM,
      async () => ({}),
    )
    expect(runtime?.hostedOnly).toBe(true)
    expect(roomProRuntime(() => ROOM, undefined)).toBeNull()
  })

  test('o Mundo 3D do Pro, que monta pela execução leve, vem do jogo-pro na página da sala', async () => {
    const project = await worldPro()
    const { revision } = await projectProMultiplayerTree(project)
    const pedidos: { roomId: string; generation: number }[] = []
    const runtime = roomProRuntime(
      () => ROOM,
      async (room) => {
        pedidos.push(room)
        return { artifact: ARTIFACT, revision }
      },
    )
    const build = await buildProMultiplayerGame(project, runtime)
    expect(pedidos).toEqual([ROOM])
    expect(build.engineId).toBe('world-3d')
    expect(build.game).toEqual({
      kind: 'artifact',
      url: ARTIFACT.url,
      expiresAt: ARTIFACT.expiresAt,
      revision,
    })
  }, 60_000)

  test('no editor (sem hostedOnly), o mesmo projeto continua na execução leve', async () => {
    const build = await buildProMultiplayerGame(await worldPro(), null)
    expect(build.game.kind).toBe('document')
  }, 60_000)
})
