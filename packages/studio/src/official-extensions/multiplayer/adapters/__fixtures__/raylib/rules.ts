/**
 * Fixtures do Raylib no Multiplayer (MP-42 e MP-43), compiladas pelo compilador real com os
 * descritores `python-raylib-2d` e `python-raylib-3d`:
 * - Raylib 2D: as mesmas regras da partida de naves do Pygame Zero (`../pgzero/rules.ts`), seguidas
 *   do jogo individual da criança com o pyray (um `Vector2` dela andando com as setas);
 * - Raylib 3D: as regras do parque 3D do Jogo 3D (`../game3d/rules.ts`), seguidas do jogo
 *   individual em 3D (um `Vector3` dela e a câmera dela).
 * Nada do jogo individual vai para a partida: os structs são dela, não objetos distribuídos.
 */
import { validateRules } from '@sistemazero/core/multiplayer'
import {
  descriptor,
  pythonDocument,
  pythonFixtureSource,
  pythonParser,
} from '../../../../../python/extensions/multiplayer/__tests__/harness'
import { compileMultiplayerProject } from '../../../compiler'
import { type Game3dRulesVariant, game3dRules } from '../game3d/rules'
import { type PgzeroRulesVariant, pgzeroRules } from '../pgzero/rules'

export const RAYLIB2D_SOLO_SOURCE = `from pyray import *

init_window(640, 480, "Minha nave")
set_target_fps(60)
nave = Vector2(100, 400)
while not window_should_close():
    if is_key_down(KEY_LEFT):
        nave.x -= 4
    if is_key_down(KEY_RIGHT):
        nave.x += 4
    begin_drawing()
    clear_background(Color(20, 24, 60, 255))
    draw_circle_v(nave, 16, Color(15, 118, 110, 255))
    end_drawing()
close_window()
`

export const RAYLIB3D_SOLO_SOURCE = `from pyray import *

init_window(640, 480, "Meu parque")
camera = Camera3D(Vector3(0, 12, 14), Vector3(0, 0, 0), Vector3(0, 1, 0), 45, CAMERA_PERSPECTIVE)
heroi = Vector3(0, 1, 0)
set_target_fps(60)
while not window_should_close():
    if is_key_down(KEY_LEFT):
        heroi.x -= 0.1
    if is_key_down(KEY_RIGHT):
        heroi.x += 0.1
    begin_drawing()
    clear_background(RAYWHITE)
    begin_mode_3d(camera)
    draw_grid(20, 1)
    draw_cube(heroi, 0.7, 1.5, 0.7, Color(15, 118, 110, 255))
    end_mode_3d()
    end_drawing()
close_window()
`

export function raylib2dProjectSource(variant: PgzeroRulesVariant, solo = RAYLIB2D_SOLO_SOURCE) {
  return `${pythonFixtureSource(pgzeroRules(variant))}\n${solo}`
}

export function raylib3dProjectSource(variant: Game3dRulesVariant, solo = RAYLIB3D_SOLO_SOURCE) {
  return `${pythonFixtureSource(game3dRules(variant))}\n${solo}`
}

async function compile(
  source: string,
  engine: 'python-raylib-2d' | 'python-raylib-3d',
  kernelHash: string,
) {
  const result = await compileMultiplayerProject(
    {
      project: pythonDocument(source, engine, 'bridge'),
      // Descritor de teste: o inventário aprovado é do host confiável (MP-21/22), não daqui.
      descriptor: descriptor(engine),
      kernelHash,
      minimumPlayers: 2,
    },
    { pythonParser },
  )
  if (!result.ok) throw new Error(`Compilação falhou: ${JSON.stringify(result.diagnostics)}`)
  return result
}

/** Compila a variante 2D pelo compilador real (descritor de teste do Raylib 2D). */
export async function compileRaylib2dRules(variant: PgzeroRulesVariant, kernelHash: string) {
  const checked = validateRules(pgzeroRules(variant))
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const result = await compile(raylib2dProjectSource(variant), 'python-raylib-2d', kernelHash)
  return { compiled: result, rules: result.rules, declared: checked.value }
}

/** Compila a variante 3D pelo compilador real (descritor de teste do Raylib 3D). */
export async function compileRaylib3dRules(variant: Game3dRulesVariant, kernelHash: string) {
  const checked = validateRules(game3dRules(variant))
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const result = await compile(raylib3dProjectSource(variant), 'python-raylib-3d', kernelHash)
  return { compiled: result, rules: result.rules, declared: checked.value }
}
