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
import {
  buildMultiplayerExample,
  hybridReferenceExamples,
  MULTIPLAYER_EXAMPLE_DEFINITIONS,
  multiplayerExamples,
  referenceExamples,
} from '../../src/examples/multiplayer/catalog'
import { MULTIPLAYER_REFERENCE_INDEX } from '../../src/examples/serverExamples'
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
    for (const example of multiplayerExamples) {
      const source = Object.values(example.project.files).join('\n')
      expect(source).not.toMatch(
        /data:image|\.png|\.glb|\.gltf|\.wav|\.mp3|Actor\(|image\.load|load_texture|load_model/,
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

  test('fora da carga inicial: só o painel da equipe carrega o catálogo, sob demanda', () => {
    const studio = resolve(import.meta.dir, '../..')
    const panel = readFileSync(
      resolve(studio, 'src/official-extensions/multiplayer/editorHost/EditorMultiplayerPanel.tsx'),
      'utf8',
    )
    expect(panel).not.toMatch(/from ['"][^'"]*examples\/multiplayer[^'"]*['"]/)
    expect(panel).toMatch(/import\(['"][^'"]*ReferenceExamplesSection['"]\)/)
    const section = readFileSync(
      resolve(
        studio,
        'src/official-extensions/multiplayer/editorHost/ReferenceExamplesSection.tsx',
      ),
      'utf8',
    )
    expect(section).not.toMatch(/from ['"][^'"]*examples\/multiplayer\/catalog['"]/)
    expect(section).toMatch(/import\(['"][^'"]*examples\/multiplayer\/catalog['"]\)/)
  })
})
