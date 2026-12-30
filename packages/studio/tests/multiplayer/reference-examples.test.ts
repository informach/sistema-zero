/**
 * MP-51: os trinta projetos de referência (dez motores × três modalidades) e os três híbridos.
 * Cada um roda de verdade pelo executor de referência (`reference-examples.ts`): abre no editor,
 * compila pelo compilador da MP-08, joga uma partida na sala local do laboratório com o kernel
 * qualificado e passa pelos alvos do motor (Pro e cópia web no JavaScript; cópia web recusada e
 * pacote local no Python).
 */
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { MULTIPLAYER_EXAMPLES_EDITOR_DATA } from '../../src/examples/multiplayer/__gen_editorData'
import {
  buildMultiplayerExample,
  exampleRules,
  hybridReferenceExamples,
  MULTIPLAYER_EXAMPLE_DEFINITIONS,
  multiplayerExamples,
  referenceExamples,
} from '../../src/examples/multiplayer/catalog'
import { SPACE_SENDS_FIRST_BUTTON } from '../../src/examples/multiplayer/programs'
import { BOLHAS_QUE_SE_DIVIDEM_MEDIA } from '../../src/examples/python/bolhasQueSeDividem.media.generated'
import { MULTIPLAYER_REFERENCE_INDEX } from '../../src/examples/serverExamples'
import { GAME_2D_BUTTON_KEYS } from '../../src/official-extensions/multiplayer/adapters/game2dRuntimeBridge'
import { LAB_PYTHON_ACTION_KEYS } from '../../src/official-extensions/multiplayer/editorHost/labPython'
import { simulatorControls } from '../../src/official-extensions/multiplayer/simulator/rulesControls'
import { type ReferenceRun, runReferenceExample } from './reference-examples'

const failures = (run: ReferenceRun) =>
  run.checks
    .filter((check) => !check.passed)
    .map((check) => `${run.id} (${run.players} jogadores) ${check.id}: ${check.detail}`)
    .join('\n')

/** Os ids das checagens que reprovaram. */
const failed = (run: ReferenceRun) => run.checks.filter((c) => !c.passed).map((c) => c.id)

test('cada motor possui exemplos executáveis para os três modos', async () => {
  expect(new Set(referenceExamples.map((e) => `${e.engineId}/${e.mode}`)).size).toBe(30)
  for (const example of referenceExamples) {
    const run = await runReferenceExample(example)
    expect(failures(run)).toBe('')
    expect(run.passed).toBe(true)
  }
  expect(hybridReferenceExamples).toHaveLength(3)
  for (const example of hybridReferenceExamples) {
    const run = await runReferenceExample(example)
    expect(failures(run)).toBe('')
    expect(run.passed).toBe(true)
  }
}, 1_200_000)

test('com duas pessoas: a vez roda entre as duas e os híbridos fecham as três partes', async () => {
  const twoPlayers = multiplayerExamples.filter(
    (example) => example.mode === 'turn-based' || example.hybrid,
  )
  expect(twoPlayers).toHaveLength(13)
  for (const example of twoPlayers) {
    const run = await runReferenceExample(example, { players: 2, targets: false })
    expect(failures(run)).toBe('')
  }
}, 600_000)

describe('o executor reprova exemplos quebrados', () => {
  const definition = (id: string) => {
    const found = MULTIPLAYER_EXAMPLE_DEFINITIONS.find(
      (item) => buildMultiplayerExample(item).id === id,
    )
    if (!found) throw new Error(id)
    return found
  }

  test('o código que diz outra regra do que o catálogo reprova as regras e a partida', async () => {
    const example = buildMultiplayerExample(definition('multiplayer:game-2d:turnos'))
    const script = example.project.files['script.js'] ?? ''
    // "Não passar do alvo" vira "ficar abaixo do alvo": chegar no alvo deixa de valer.
    const broken = script.replace(
      "op: 'lte',\n            left: {\n                kind: 'binary',\n                op: 'add',",
      "op: 'lt',\n            left: {\n                kind: 'binary',\n                op: 'add',",
    )
    expect(broken).not.toBe(script)
    const run = await runReferenceExample(
      {
        ...example,
        project: { ...example.project, files: { ...example.project.files, 'script.js': broken } },
      },
      { targets: false },
    )
    expect(run.passed).toBe(false)
    expect(failed(run)).toEqual(expect.arrayContaining(['regras', 'vez-roda']))
  }, 120_000)

  test('um bloco prometido que o código não usa reprova a abertura no editor', async () => {
    const example = buildMultiplayerExample(definition('multiplayer:python-pgzero:cooperacao'))
    const run = await runReferenceExample(
      {
        ...example,
        requiredBlocks: [...example.requiredBlocks, 'sz_py_multiplayer_follow_player'],
      },
      { targets: false },
    )
    expect(failed(run)).toEqual(['abre-no-editor'])
  }, 120_000)

  test('um exemplo Python que não liga o personagem de cada jogador reprova a abertura', async () => {
    // Sem `bind_player` e `use_player_controls`, a tela do Python (execução protegida) e o pacote
    // local não mandam as setas para a sala: o personagem não anda (achado do e2e da MP-51).
    const example = buildMultiplayerExample(definition('multiplayer:python-pygame:cooperacao'))
    const main = example.project.files['main.py'] ?? ''
    const start = main.indexOf('CORES = ')
    const end = main.indexOf('@sz.when_started()')
    expect(start).toBeGreaterThan(0)
    expect(end).toBeGreaterThan(start)
    const broken = (main.slice(0, start) + main.slice(end))
      .replace('    ligar_personagens()\n', '')
      .replace(
        '    for personagem in personagens.values():\n        tela.blit(personagem.image, personagem.rect)\n',
        '',
      )
    // Sem os personagens da tela (a regra `andar` continua igual).
    expect(broken.includes('personagens')).toBe(false)
    expect(broken.includes('sz.bind_player(')).toBe(false)
    const run = await runReferenceExample(
      {
        ...example,
        project: { ...example.project, files: { ...example.project.files, 'main.py': broken } },
      },
      { targets: false },
    )
    expect(failed(run)).toEqual(['abre-no-editor'])
    expect(failures(run)).toContain('sz_py_multiplayer_use_player_controls')
  }, 120_000)

  test('uma bandeira ao lado de quem começa reprova o "longe é recusado"', async () => {
    const base = definition('multiplayer:game-3d-advanced:acao')
    if (base.blueprint.kind !== 'action' || base.blueprint.theme.kind !== 'flag') throw new Error()
    const example = buildMultiplayerExample({
      ...base,
      blueprint: { kind: 'action', theme: { ...base.blueprint.theme, flag: [-4, -3] } },
    })
    const run = await runReferenceExample(example, { targets: false })
    expect(failed(run)).toContain('longe-recusado')
  }, 120_000)
})

describe('o catálogo', () => {
  test('um catálogo só, com ids únicos e um percurso por motor', () => {
    expect(multiplayerExamples).toHaveLength(33)
    expect(new Set(multiplayerExamples.map((e) => e.id)).size).toBe(33)
    expect(new Set(multiplayerExamples.map((e) => e.name)).size).toBe(33)
    // Os recortes não duplicam projetos: cada um é o mesmo objeto do catálogo.
    for (const example of [...referenceExamples, ...hybridReferenceExamples])
      expect(multiplayerExamples).toContain(example)
    expect(referenceExamples.length + hybridReferenceExamples.length).toBe(33)
    // Híbridos: 2D JavaScript, 3D JavaScript e Python.
    expect(
      hybridReferenceExamples.map((e) => [e.space.dimension, e.project.programmingLanguage]),
    ).toEqual([
      ['2d', 'javascript'],
      ['3d', 'javascript'],
      ['2d', 'python'],
    ])
    for (const example of hybridReferenceExamples)
      expect(example.enabledModes).toEqual(['cooperative', 'turn-based', 'competitive-action'])
    // O percurso: cooperação, turnos, ação (e o híbrido por último) em cada motor.
    const engines = [...new Set(multiplayerExamples.map((e) => e.engineId))]
    expect(engines).toHaveLength(10)
    for (const engine of engines) {
      const path = multiplayerExamples.filter((e) => e.engineId === engine)
      expect(path.map((e) => Number(e.order))).toEqual(path.map((_, index) => index + 1))
      expect(path.slice(0, 3).map((e) => e.mode)).toEqual([
        'cooperative',
        'turn-based',
        'competitive-action',
      ])
    }
  })

  test('o Espaço que já é botão do controle não pede a mesma ação de novo no programa', () => {
    // Com `usePlayerControls`, o Espaço já manda a primeira ação sem valores das regras no Jogo 2D
    // e nos motores Python (no editor e no pacote local). Se o programa também pedisse a ação no
    // Espaço, cada aperto sairia como dois pedidos (achado do e2e da MP-51: uma marca virava duas).
    const spaceButton = (engineId: string) =>
      engineId.startsWith('python-')
        ? LAB_PYTHON_ACTION_KEYS.indexOf(' ')
        : engineId === 'game-2d'
          ? GAME_2D_BUTTON_KEYS.indexOf(' ')
          : -1
    const engines = new Set(multiplayerExamples.map((example) => example.engineId))
    expect([...engines].filter((engineId) => spaceButton(engineId) >= 0).sort()).toEqual(
      [...SPACE_SENDS_FIRST_BUTTON].sort(),
    )
    let checked = 0
    for (const example of multiplayerExamples) {
      const index = spaceButton(example.engineId)
      const rules = exampleRules(example.space, example.blueprint)
      const action = index < 0 ? undefined : simulatorControls(rules).buttons[index]
      if (!action) continue
      checked++
      const source = Object.values(example.project.files).join('\n')
      expect(source.includes(`request_action("${action}"`), example.id).toBe(false)
      expect(source.includes(`requestAction('${action}'`), example.id).toBe(false)
    }
    // O desenho do Turtle, as bandeiras do Jogo 2D, do Pygame Zero e do Raylib 3D.
    expect(checked).toBe(4)
  })

  test('o Turtle desenha e se move: sem tiro em nenhum motor', () => {
    const turtle = multiplayerExamples.filter((e) => e.engineId === 'python-turtle')
    expect(turtle.map((e) => e.blueprint.kind)).toEqual(['drawing', 'turns', 'action'])
    expect(turtle[2]?.blueprint).toMatchObject({ kind: 'action', theme: { kind: 'race' } })
    for (const example of multiplayerExamples) {
      const source = Object.values(example.project.files).join('\n')
      expect(source).not.toMatch(/hitscan|atirar|tiro|bala/i)
    }
  })

  test('texto para criança: frases curtas, passo a passo e sem palavra difícil', () => {
    const forbidden = /\b(pais|kernel|servidor|autoritativ\w*|tick|sincroniz\w*|lat[eê]ncia)\b/i
    for (const example of multiplayerExamples) {
      const child = [example.name, example.summary, ...example.steps]
      for (const sentence of child) {
        expect(sentence).not.toMatch(forbidden)
        expect(sentence).not.toContain('—')
      }
      for (const step of example.steps) expect(step.length).toBeLessThanOrEqual(110)
      expect(example.steps.length).toBeGreaterThanOrEqual(4)
      expect(example.summary.length).toBeLessThanOrEqual(170)
      // A tela da criança também (o código mostra estes textos).
      const shown = [
        ...Object.values(example.project.files)
          .join('\n')
          .matchAll(/["']([^"'\n]{3,})["']/g),
      ]
        .map((match) => match[1]!)
        .filter((text) => /[ ]/.test(text) && /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(text))
      for (const text of shown) expect(text).not.toMatch(/\bpais\b/i)
    }
  })

  test('independentes dos cursos gravados: outro nome e nenhum curso trocado', () => {
    const courses = /ilha do farol|\bchave\b|\bjardim\b|\bcad[eê]\b/i
    for (const example of multiplayerExamples) {
      expect(example.name).not.toMatch(courses)
      expect(example.summary).not.toMatch(courses)
    }
  })

  test('arte só do motor: nenhuma imagem, modelo ou som novo', () => {
    const jogador = BOLHAS_QUE_SE_DIVIDEM_MEDIA['images/jogador.svg']
    if (!jogador) throw new Error('A galeria do Pygame Zero não tem images/jogador.svg.')
    for (const example of multiplayerExamples) {
      const source = Object.values(example.project.files).join('\n')
      // O Pygame Zero só cria o personagem (Actor) de uma imagem do projeto: o desenho `jogador`
      // que a galeria já tem (Bolhas que se Dividem), e nenhum outro.
      const pgzero = example.engineId === 'python-pgzero'
      expect(pgzero ? source.replaceAll('Actor("jogador")', '') : source).not.toMatch(
        /data:image|\.png|\.glb|\.gltf|\.wav|\.mp3|Actor\(|image\.load|load_texture|load_model/,
      )
      expect(example.project.assets.map((asset) => [asset.name, asset.dataUrl])).toEqual(
        pgzero ? [['jogador', jogador]] : [],
      )
    }
  })

  test('o índice do servidor tem os mesmos exemplos, sem o código', () => {
    expect(MULTIPLAYER_REFERENCE_INDEX.map((entry) => entry.id)).toEqual(
      multiplayerExamples.map((example) => example.id),
    )
    const sample = MULTIPLAYER_REFERENCE_INDEX[0]!
    expect(Object.keys(sample)).not.toContain('project')
    expect(JSON.stringify(MULTIPLAYER_REFERENCE_INDEX)).not.toContain('mp.rules')
  })

  test('fora da carga inicial: a seção da equipe só baixa um módulo de dados sem imports', () => {
    const studio = resolve(import.meta.dir, '../..')
    const read = (path: string) => readFileSync(resolve(studio, path), 'utf8')
    const panel = read('src/official-extensions/multiplayer/editorHost/EditorMultiplayerPanel.tsx')
    expect(panel).not.toMatch(/from ['"][^'"]*examples\/multiplayer[^'"]*['"]/)
    expect(panel).toMatch(/import\(['"]\.\/ReferenceExamplesSection['"]\)/)
    const section = read(
      'src/official-extensions/multiplayer/editorHost/ReferenceExamplesSection.tsx',
    )
    // Só duas entradas sob demanda: os dados gerados e a que a galeria já usa (`projectFromIR`).
    // Importar o catálogo, a Ponte, o gerador ou os blocos daqui criaria pedaços novos no pacote
    // dos modos (initialBundleBudget).
    expect([...section.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1])).toEqual([
      '../../../projects/projectFromIR',
      '../../../examples/multiplayer/__gen_editorData',
    ])
    expect(section).not.toMatch(
      /from ['"][^'"]*(examples\/multiplayer\/catalog|parsers|generators|blockly)[^'"]*['"]/,
    )
    const data = read('src/examples/multiplayer/__gen_editorData.ts')
    expect(data).not.toMatch(/^import /m)
    // Os dados do editor são os do catálogo.
    expect(MULTIPLAYER_EXAMPLES_EDITOR_DATA.map((entry) => entry.id)).toEqual(
      multiplayerExamples.map((example) => example.id),
    )
    for (const entry of MULTIPLAYER_EXAMPLES_EDITOR_DATA) {
      const example = multiplayerExamples.find((item) => item.id === entry.id)!
      expect(entry.steps).toEqual([...example.steps])
      if (entry.language === 'python') expect(entry.mainPy).toBe(example.project.files['main.py'])
      else expect(entry.ir).toBeDefined()
    }
  })
})
