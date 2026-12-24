import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { modelosDoMural } from '@sistemazero/core/mural/triagem'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { buildProjectFromIR } from '../projects/projectFromIR'
import {
  corridaInfinitaNaMaoExample,
  dinoNaMaoExample,
  labirintoDosRobosNaMaoExample,
  pongNaMaoExample,
} from './core'

// O servidor não importa a galeria nem Blockly. Se um kit mudar, conferir o conteúdo inteiro
// antes de substituir a assinatura do modelo. Nunca atualizar a lista no build.
for (const kit of [
  pongNaMaoExample,
  dinoNaMaoExample,
  labirintoDosRobosNaMaoExample,
  corridaInfinitaNaMaoExample,
]) {
  test(`modelo de Mural da galeria sem mídia própria • ${kit.name}`, async () => {
    const project = await prepareEditableStudioProject(
      buildProjectFromIR(kit.name, kit.ir, {
        assets: kit.assets,
        workspaceOptions: kit.workspaceOptions,
      }),
    )
    if (!project) throw new Error(kit.name)
    const { id: _id, createdAt: _created, updatedAt: _updated, ...game } = project
    expect(game.assets ?? []).toHaveLength(0)
    expect(game.installedExtensions).toHaveLength(0)
    const modelo = modelosDoMural.find(([title]) => title === kit.name)
    if (!modelo) throw new Error(`Modelo ausente na lista do Mural: ${kit.name}`)
    expect(
      createHash('sha256')
        .update(canonicalJson(JSON.parse(JSON.stringify(game))))
        .digest('hex'),
    ).toBe(modelo[1])
  })
}
