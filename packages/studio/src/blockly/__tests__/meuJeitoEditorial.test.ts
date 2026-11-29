import { beforeAll, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import * as Blockly from 'blockly/core'
import 'blockly/blocks'
import { currentStudioDirections } from '../../../../../docs/aulas-interativas-tecnico/qa/jogo-2d-edicao-atual'
import { generateProjectFiles } from '../../generators'
import { exampleHarness } from '../../official-extensions/game-2d/__tests__/examplePlaythroughHarness'
import { gameTwoDBlocks } from '../../official-extensions/game-2d/blocks'
import { parseProjectFilesWithDiagnostics } from '../../parsers/project'
import { registerExtensionBlocks } from '../blocks'
import { buildIRFromWorkspace } from '../buildIR'
import { ensureBlocklyInitialized } from '../setup'

/**
 * "O Jogo do Meu Jeito" reescrito (29/11/2026): o projeto de cada bloco de Estúdio (Aulas 1, 6, 7
 * e 8) é a Nave Contra Asteroides pronta, com as trocas da aula. Aqui o workspace de verdade do
 * Blockly abre o projeto inicial e o gabarito da aula, refaz o programa e o jogo roda inteiro: a
 * abertura espera o Enter, o Espaço dispara, as pedras nascem (animadas desde a Aula 7, com o
 * desenho minha-pedra), a batida tira vida e o Enter depois do resultado volta à abertura.
 *
 * Os projetos saem dos MANIFESTOS gerados (o projeto inicial do bloco e o gabarito da parte de
 * entrega, nos `projectExamples`), e não das fontes do gerador: elas importam módulos dos outros
 * cursos que não passam no typecheck deste pacote.
 */
beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(gameTwoDBlocks)
})

type Projeto = {
  name: string
  blocksState: unknown
  assets?: unknown[]
}

/** O projeto inicial do bloco de Estúdio e o gabarito da entrega de uma aula, do manifesto. */
function projetosDaAula(aula: 1 | 6 | 7 | 8): { inicial: Projeto; gabarito: Projeto } {
  const manifesto = JSON.parse(
    readFileSync(
      new URL(
        `../../../../../docs/aulas-interativas/construtor/o-jogo-do-meu-jeito/meu-jeito-aula-0${aula}.manifesto.json`,
        import.meta.url,
      ),
      'utf8',
    ),
  ) as {
    blocks: Array<{ content?: Record<string, unknown> }>
    sections: Array<{ key: string; intent: string }>
  }
  const estudio = manifesto.blocks.find((b) => b.content?.kind === 'studio')?.content as {
    initialProject: Projeto
    projectExamples: {
      examples: Record<string, Projeto>
      sections: Record<string, { solutionExampleId: string }>
    }
  }
  const entrega = manifesto.sections.find((s) => s.intent === 'delivery')!.key
  const gabarito =
    estudio.projectExamples.examples[estudio.projectExamples.sections[entrega]!.solutionExampleId]
  if (!gabarito) throw new Error(`Aula ${aula}: gabarito ausente`)
  return { inicial: estudio.initialProject, gabarito }
}

/** O programa refeito pelo workspace do Blockly a partir do `blocksState` guardado. */
function refeito(projeto: Projeto) {
  const workspace = new Blockly.Workspace()
  try {
    Blockly.serialization.workspaces.load(projeto.blocksState as object, workspace)
    const ir = buildIRFromWorkspace(workspace)
    const files = generateProjectFiles({ ir, projectName: projeto.name })
    expect(parseProjectFilesWithDiagnostics(files).diagnostics).toEqual([])
    const quantos = (tipo: string) => workspace.getBlocksByType(tipo, false).length
    return { ir, antigos: quantos('sz_g2d_create_ship') + quantos('sz_g2d_spawn_asteroid') }
  } finally {
    workspace.dispose()
  }
}

type Sprite = { w: number; h: number; hp?: number; imageName?: string; anim?: unknown }

test.each(
  ([1, 6, 7, 8] as const).flatMap((aula) => [
    [aula, 'inicial'] as const,
    [aula, 'gabarito'] as const,
  ]),
)('aula %i, projeto %s: o workspace refaz o programa e a partida roda inteira', (aula, qual) => {
  const projeto = projetosDaAula(aula)[qual]
  const { ir } = refeito(projeto)
  // O projeto inicial das Aulas 6 a 8 não traz a arte das vagas (quem traz é a vaga `add`): o
  // jogo roda com as imagens que o projeto tem, e uma imagem ausente não derruba a partida.
  const game = exampleHarness(
    { name: projeto.name, experience: 'game', ir: ir as never, assets: projeto.assets } as never,
    () => 0.1,
  )
  game.nextFrame()
  expect(game.api.sceneIs('inicio')).toBe(true)
  // Antes do Enter, nada nasce.
  for (let frame = 0; frame < 120; frame++) game.nextFrame()
  expect(game.groups[1]!.items).toHaveLength(0)
  game.fireKey('Enter')
  game.fireKey('Enter', 'keyup')
  expect(game.api.sceneIs('jogando')).toBe(true)
  game.fireKey('Space')
  game.fireKey('Space', 'keyup')
  expect(game.groups[0]!.items).toHaveLength(1)
  for (let frame = 0; frame < 100 && !game.groups[1]!.items.length; frame++) game.nextFrame()
  const pedra = game.groups[1]!.items[0] as unknown as Sprite | undefined
  expect(pedra).toBeDefined()
  expect([pedra!.w, pedra!.h]).toEqual([48, 48])
  // A pedra ganha a animação ao nascer só quando a Aula 7 chegou nela (o gabarito da 7 e a 8).
  const pedraAnimada = (aula === 7 && qual === 'gabarito') || aula === 8
  expect(Boolean(pedra!.anim)).toBe(pedraAnimada)
  const nave = (game.sprites as unknown as Sprite[]).find((s) => s.w === 56 && s.h === 64)!
  expect(nave).toBeDefined()
  // A nave anima a folha minha-nave desde o gabarito da Aula 6.
  expect(Boolean(nave.anim)).toBe(aula > 6 || (aula === 6 && qual === 'gabarito'))
  nave.hp = 0
  game.nextFrame()
  expect(game.api.sceneIs('derrota')).toBe(true)
  game.fireKey('Enter')
  game.fireKey('Enter', 'keyup')
  game.nextFrame()
  expect(game.api.sceneIs('inicio')).toBe(true)
  expect(game.groups.slice(-2).every((group) => group.items.length === 0)).toBe(true)
  expect(game.errors).toEqual([])
})

test('o curso não usa mais os blocos do jogo antigo (criar nave e criar asteroide)', () => {
  for (const aula of [1, 6, 7, 8] as const) {
    expect(refeito(projetosDaAula(aula).gabarito).antigos).toBe(0)
  }
})

test('aplicar a direção atual novamente conserva seus endereços', () => {
  for (const text of [
    'Jogo 2D › Kit dino, arrastar Tocar som de pulo',
    'Jogo 2D, Muitos, em Posição e tamanho',
    'Jogo 2D, Vida, coloque Desenhar as vidas',
  ]) {
    const current = currentStudioDirections(text)
    expect(currentStudioDirections(current)).toBe(current)
  }
})
