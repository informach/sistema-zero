import { describe, expect, test } from 'bun:test'
import {
  pythonDocument,
  pythonParser,
} from '../../../python/extensions/multiplayer/__tests__/harness'
import { turtleProjectSource } from '../adapters/__fixtures__/turtle/rules'
import { compileForLab } from './labCompile'
import { LabProblem } from './labInputs'

/**
 * O Turtle compila no laboratório pelo caminho do Python: descritor da distribuição do projeto e o
 * parser que o host entrega. Aqui o parser é o de servidor (o mesmo `analyzer.py` em CPython
 * 3.14.2) no lugar do quadro de análise do navegador, que roda o mesmo analisador.
 */
describe('laboratório do Multiplayer: regras do Turtle', () => {
  const kernelHash = 'f'.repeat(64)
  const project = pythonDocument(turtleProjectSource('cooperative'), 'python-turtle', 'bridge')

  test('compila as regras do main.py com o descritor da distribuição Python do projeto', async () => {
    const compiled = await compileForLab(
      project,
      kernelHash,
      new AbortController().signal,
      undefined,
      pythonParser,
    )
    expect(compiled.rules.dimension).toBe('2d')
    expect(compiled.rulesHash).toMatch(/^[a-f0-9]{64}$/)
    expect(compiled.rules.entities.some((entity) => entity.owner === 'player')).toBe(true)
  })

  test('sem o parser do host, o Turtle não compila', async () => {
    const error = await compileForLab(project, kernelHash, new AbortController().signal).catch(
      (caught) => caught,
    )
    expect(error).toBeInstanceOf(LabProblem)
    expect((error as LabProblem).code).toBe('failed')
  })

  test('outro motor Python é recusado antes de compilar', async () => {
    const pgzero = pythonDocument(turtleProjectSource('cooperative'), 'python-pgzero', 'bridge')
    const error = await compileForLab(
      pgzero,
      kernelHash,
      new AbortController().signal,
      undefined,
      pythonParser,
    ).catch((caught) => caught)
    expect((error as LabProblem).code).toBe('python')
  })
})
