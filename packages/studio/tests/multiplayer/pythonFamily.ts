/**
 * As regras da família do harness (MP-33) num projeto Python: as mesmas regras de `fixtures.ts`
 * (o `2d-race` do kernel com modo, fases, ponto seguro, passar a vez e a escolha de cor), escritas
 * em `sz.rules.*` no `main.py` e compiladas pelo compilador real da MP-08 com o analisador em
 * CPython 3.14.2 e o descritor do motor. O Raylib 3D usa a cena neutra em 3D, como os motores 3D
 * JavaScript. Depois das regras vem o jogo individual da criança de cada motor (as fixtures da
 * MP-39 a MP-43): nada dele vai para a partida.
 */
import { validateRules } from '@sistemazero/core/multiplayer'
import { PGZERO_SOLO_SOURCE } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/pgzero/rules'
import { PYGAME_SOLO_SOURCE } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/pygame/rules'
import {
  RAYLIB2D_SOLO_SOURCE,
  RAYLIB3D_SOLO_SOURCE,
} from '../../src/official-extensions/multiplayer/adapters/__fixtures__/raylib/rules'
import { TURTLE_SOLO_SOURCE } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/turtle/rules'
import {
  type CompileResult,
  compileMultiplayerProject,
} from '../../src/official-extensions/multiplayer/compiler'
import {
  descriptor,
  pythonDocument,
  pythonFixtureSource,
  pythonParser,
} from '../../src/python/extensions/multiplayer/__tests__/harness'
import { familyRules } from './fixtures'
import type { RulesVariant } from './harness-core'
import type { PythonFamilyEngine } from './pythonPresentation'

const SOLO: Readonly<Record<PythonFamilyEngine, string>> = {
  'python-turtle': TURTLE_SOLO_SOURCE,
  'python-pgzero': PGZERO_SOLO_SOURCE,
  'python-pygame': PYGAME_SOLO_SOURCE,
  'python-raylib-2d': RAYLIB2D_SOLO_SOURCE,
  'python-raylib-3d': RAYLIB3D_SOLO_SOURCE,
}

/** O `main.py` do projeto da família: as regras em `sz.rules.*` e o jogo individual do motor. */
export function pythonFamilySource(variant: RulesVariant, engine: PythonFamilyEngine): string {
  const checked = validateRules(
    familyRules(variant, engine === 'python-raylib-3d' ? 'game-3d' : 'game-2d'),
  )
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  return `${pythonFixtureSource(checked.value)}\n${SOLO[engine]}`
}

/** Compila a variante pelo compilador real, com o descritor de teste do motor Python. */
export async function compilePythonFamilyRules(
  variant: RulesVariant,
  kernelHash: string,
  engine: PythonFamilyEngine,
): Promise<Extract<CompileResult, { ok: true }>> {
  const result = await compileMultiplayerProject(
    {
      project: pythonDocument(pythonFamilySource(variant, engine), engine, 'bridge'),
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
