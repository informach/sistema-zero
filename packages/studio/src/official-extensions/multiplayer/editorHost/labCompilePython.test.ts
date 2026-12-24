import { describe, expect, test } from 'bun:test'
import {
  pythonDocument,
  pythonParser,
} from '../../../python/extensions/multiplayer/__tests__/harness'
import { pgzeroProjectSource } from '../adapters/__fixtures__/pgzero/rules'
import { pygameProjectSource } from '../adapters/__fixtures__/pygame/rules'
import { raylib2dProjectSource, raylib3dProjectSource } from '../adapters/__fixtures__/raylib/rules'
import { turtleProjectSource } from '../adapters/__fixtures__/turtle/rules'
import { compileMultiplayerProject, MultiplayerPythonParserFailure } from '../compiler'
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

  test('erro de sintaxe num .py vira a frase do Python com o arquivo e a linha', async () => {
    const source = turtleProjectSource('cooperative')
    const broken = pythonDocument(
      `${source}\n\ndef quebrado(:\n    pass\n`,
      'python-turtle',
      'bridge',
    )
    const error = await compileForLab(
      broken,
      kernelHash,
      new AbortController().signal,
      undefined,
      pythonParser,
    ).catch((caught) => caught)
    expect(error).toBeInstanceOf(LabProblem)
    expect((error as LabProblem).code).toBe('python-syntax')
    expect((error as LabProblem).params?.file).toBe('main.py')
    expect((error as LabProblem).params?.line).toBe(source.split('\n').length + 2)
  })

  test('o analisador fora do ar não é problema das regras, nem no compilador', async () => {
    const down = {
      parse: async () => {
        throw new Error('A análise Python excedeu o tempo permitido.')
      },
    }
    const error = await compileForLab(
      project,
      kernelHash,
      new AbortController().signal,
      undefined,
      down,
    ).catch((caught) => caught)
    expect((error as LabProblem).code).toBe('python-analyzer')
    expect((error as LabProblem).detail).toContain('excedeu o tempo')
    // O compilador devolve a falha da análise como exceção própria, não como RULES_INVALID.
    const thrown = await compileMultiplayerProject(
      {
        project,
        descriptor: {
          engineId: 'python-turtle',
          language: 'python',
          engineVersion: '1.0.0',
          adapterVersion: '1.0.0',
          engineHash: 'a'.repeat(64),
          protocolVersion: 1,
        },
        kernelHash,
        minimumPlayers: 2,
      },
      { pythonParser: down },
    ).catch((caught) => caught)
    expect(thrown).toBeInstanceOf(MultiplayerPythonParserFailure)
  })

  test('o Pygame Zero compila pelo mesmo caminho, com o descritor do Pygame Zero', async () => {
    const pgzero = pythonDocument(pgzeroProjectSource('cooperative'), 'python-pgzero', 'bridge')
    const compiled = await compileForLab(
      pgzero,
      kernelHash,
      new AbortController().signal,
      undefined,
      pythonParser,
    )
    expect(compiled.rules.dimension).toBe('2d')
    expect(compiled.rules.entities.map((entity) => entity.id)).toEqual([
      'nave',
      'estrela',
      'perigo',
    ])
    // Sem o parser do host, o Pygame Zero também não compila.
    const error = await compileForLab(pgzero, kernelHash, new AbortController().signal).catch(
      (caught) => caught,
    )
    expect((error as LabProblem).code).toBe('failed')
  })

  test('o pygame-ce compila pelo mesmo caminho, com o descritor do pygame-ce', async () => {
    const pygame = pythonDocument(pygameProjectSource('cooperative'), 'python-pygame', 'bridge')
    const compiled = await compileForLab(
      pygame,
      kernelHash,
      new AbortController().signal,
      undefined,
      pythonParser,
    )
    expect(compiled.rules.dimension).toBe('2d')
    expect(compiled.rulesHash).toMatch(/^[a-f0-9]{64}$/)
    expect(compiled.rules.entities.map((entity) => entity.id)).toEqual([
      'nave',
      'estrela',
      'perigo',
    ])
  })

  test('o Raylib 2D e o 3D compilam pelo mesmo caminho, cada um com a sua dimensão', async () => {
    const two = await compileForLab(
      pythonDocument(raylib2dProjectSource('cooperative'), 'python-raylib-2d', 'bridge'),
      kernelHash,
      new AbortController().signal,
      undefined,
      pythonParser,
    )
    expect(two.rules.dimension).toBe('2d')
    expect(two.rules.entities.map((entity) => entity.id)).toEqual(['nave', 'estrela', 'perigo'])
    const three = await compileForLab(
      pythonDocument(raylib3dProjectSource('cooperative'), 'python-raylib-3d', 'bridge'),
      kernelHash,
      new AbortController().signal,
      undefined,
      pythonParser,
    )
    expect(three.rules.dimension).toBe('3d')
    expect(three.rules.entities[0]?.id).toBe('hero')
  }, 60_000)

  test('Python sem extensão de tela é recusado antes de compilar', async () => {
    const document = pythonDocument(turtleProjectSource('cooperative'), 'python-turtle', 'bridge')
    const plain = {
      ...document,
      installedExtensions: document.installedExtensions.filter((item) => item.id === 'multiplayer'),
    }
    const error = await compileForLab(
      plain,
      kernelHash,
      new AbortController().signal,
      undefined,
      pythonParser,
    ).catch((caught) => caught)
    expect((error as LabProblem).code).toBe('python')
  })
})
