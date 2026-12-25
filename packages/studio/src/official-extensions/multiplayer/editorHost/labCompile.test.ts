import { describe, expect, test } from 'bun:test'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import { familyProject } from '../../../../tests/multiplayer/fixtures'
import { prepareEditableStudioProject } from '../../../state/editableProjectValidation'
import { compileForLab } from './labCompile'
import { LabProblem } from './labInputs'

describe('laboratório do Multiplayer: compilação no editor', () => {
  test('compila o projeto salvo do Jogo 2D com o kernel versionado', async () => {
    const project = await prepareEditableStudioProject(familyProject('cooperative', 'game-2d'))
    const compiled = await compileForLab(
      project,
      COMMITTED_KERNEL_HASH,
      new AbortController().signal,
    )
    expect(compiled.rulesHash).toMatch(/^[a-f0-9]{64}$/)
    expect(compiled.rules.entities.length).toBeGreaterThan(0)
    expect(compiled.declarationRules).toBeTruthy()
  })

  test('compila o projeto salvo do Jogo 2D Avançado com o descritor dele', async () => {
    const project = await prepareEditableStudioProject(
      familyProject('cooperative', 'game-2d-advanced'),
    )
    const compiled = await compileForLab(
      project,
      COMMITTED_KERNEL_HASH,
      new AbortController().signal,
    )
    expect(compiled.rules.dimension).toBe('2d')
    expect(compiled.rules.actions.some((action) => action.id === 'move')).toBe(true)
  })

  test('compila o projeto salvo do Jogo 3D com as regras em três dimensões', async () => {
    const project = await prepareEditableStudioProject(familyProject('cooperative', 'game-3d'))
    const compiled = await compileForLab(
      project,
      COMMITTED_KERNEL_HASH,
      new AbortController().signal,
    )
    expect(compiled.rules.dimension).toBe('3d')
    expect(compiled.rules.entities.length).toBeGreaterThan(0)
  })

  test('a aventura que não cabe vira a frase da aventura, com a fase e o lugar (MP-35)', async () => {
    const project = familyProject('cooperative', 'game-2d-advanced')
    // Um bloco de trocar de fase: na partida, quem troca a fase é a saída da aventura.
    project.files['script.js'] +=
      '\nSZGameKit.onFixedUpdate(function () { SZGameKit.goToStage("campo-2"); });'
    const prepared = await prepareEditableStudioProject(project)
    const problem = await compileForLab(
      prepared,
      COMMITTED_KERNEL_HASH,
      new AbortController().signal,
    ).catch((error) => error)
    expect(problem).toBeInstanceOf(LabProblem)
    expect((problem as LabProblem).code).toBe('campaign')
    expect((problem as LabProblem).detail).toContain('saída da aventura')
  })

  test('regras quebradas viram um problema de regras, com o detalhe do compilador', async () => {
    const project = familyProject('cooperative', 'game-2d')
    // Regra declarada por um apelido: o compilador recusa (ver compiler.test.ts).
    project.files['script.js'] =
      `const declare = mp.rules.action;\n${project.files['script.js']}\ndeclare({});`
    const prepared = await prepareEditableStudioProject(project)
    const problem = await compileForLab(
      prepared,
      COMMITTED_KERNEL_HASH,
      new AbortController().signal,
    ).catch((error) => error)
    expect(problem).toBeInstanceOf(LabProblem)
    expect((problem as LabProblem).code).toBe('rules')
    expect((problem as LabProblem).detail?.length).toBeGreaterThan(0)
  })

  test('compila o projeto salvo do Jogo 3D Avançado com as regras em três dimensões', async () => {
    const project = await prepareEditableStudioProject(
      familyProject('cooperative', 'game-3d-advanced'),
    )
    const compiled = await compileForLab(
      project,
      COMMITTED_KERNEL_HASH,
      new AbortController().signal,
    )
    expect(compiled.rules.dimension).toBe('3d')
    expect(compiled.rules.entities.length).toBeGreaterThan(0)
  })

  test('outro motor é recusado antes de compilar', async () => {
    // Dois motores principais no mesmo projeto (o arquivo nem abre no editor): nenhum deles abre as
    // quatro telas, e o laboratório recusa antes do compilador.
    const source = familyProject('cooperative', 'world-3d')
    source.installedExtensions.push({ id: 'game-3d', version: '1.0.0', installedAt: 1 })
    const problem = await compileForLab(
      source,
      COMMITTED_KERNEL_HASH,
      new AbortController().signal,
    ).catch((error) => error)
    expect((problem as LabProblem).code).toBe('engine')
  })
})
