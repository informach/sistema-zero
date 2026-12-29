import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { isLearningManifest } from '@sistemazero/core/learning'
import {
  caminhoAula,
  listarArquivosAulas,
} from '../../../../../docs/aulas-interativas-tecnico/qa/caminhos'
import { prepareEditableStudioProject } from '../../state/editableProjectValidation'
import { sanitizeProjectForHost } from '../../state/projectValidation'

/**
 * O Jogo 3D é a extensão da Ilha do Farol e da Patrulha Espacial inteiras e da aula 2 do Jardim Secreto e dos Poderes do
 * Faísca (todos fazem o jogo em 2D na aula 1 e o levam para o 3D na aula 2); o resto ensina o Jogo 2D.
 */
function extensaoEnsinada(
  courseSlug: string,
  lessonSlug: string,
): 'game-2d' | 'game-3d' | 'python-turtle' {
  // A Tartaruga (extra do Construtor, 29/11/2026) é o primeiro curso em Python, com a Turtle.
  if (courseSlug === 'jornada-construtor-extra-2') return 'python-turtle'
  // Minha primeira peça (extra do Construtor, 29/11/2026): a peça do Molda num jogo 3D (só a aula-2
  // tem Estúdio; a aula-1 é o bloco de Molda).
  if (courseSlug === 'jornada-construtor-extra-3') return 'game-3d'
  // A Patrulha Espacial (base 3D do Construtor, 24/11/2026) é toda em 3D.
  if (courseSlug === 'jornada-faisca-base-3d' || courseSlug === 'jornada-construtor-base-3d')
    return 'game-3d'
  if (
    (courseSlug === 'jornada-faisca-missao' ||
      courseSlug.startsWith('jornada-faisca-poder-') ||
      // os Poderes do Construtor: a aula-2 é sobre a Patrulha Espacial
      courseSlug.startsWith('jornada-construtor-poder-')) &&
    lessonSlug === 'aula-2'
  )
    return 'game-3d'
  return 'game-2d'
}

test('lesson Studio projects retain their initial blocks and the extension taught by the course', async () => {
  let checked = 0
  const checked3d: string[] = []
  const checkedPython: string[] = []
  for (const file of listarArquivosAulas().filter((name) => name.endsWith('.manifesto.json'))) {
    const source: unknown = JSON.parse(readFileSync(caminhoAula(file), 'utf8'))
    if (!isLearningManifest(source)) throw new Error(`Manifesto inválido: ${file}`)
    for (const block of source.blocks) {
      if (!('content' in block) || block.content.kind !== 'studio') continue
      const initial = block.content.initialProject
      if (!initial || typeof initial !== 'object' || !('blocksState' in initial))
        throw new Error(`Projeto sem blocos: ${file}`)
      const extensionId = extensaoEnsinada(source.courseSlug, source.lessonSlug)
      // Python é um documento do formato 3 (só o main.py; os blocos são a projeção dele), que o
      // Estúdio abre pela porta dos projetos editáveis, não pela do JavaScript clássico.
      const project =
        extensionId === 'python-turtle'
          ? await prepareEditableStudioProject(initial)
          : sanitizeProjectForHost(initial)
      expect(project, file).not.toBeNull()
      expect(
        project?.installedExtensions.some((extension) => extension.id === extensionId),
        file,
      ).toBe(true)
      expect(project?.blocksState, file).toEqual(initial.blocksState)
      checked += 1
      if (extensionId === 'game-3d') checked3d.push(file)
      if (extensionId === 'python-turtle') checkedPython.push(file)
    }
  }
  expect(checked).toBeGreaterThan(20)
  expect(checked3d.sort()).toEqual([
    'arma-aula-2.manifesto.json',
    'aula-2.manifesto.json',
    'cabana-aula-2.manifesto.json',
    'chefao-aula-2.manifesto.json',
    'escudo-aula-2.manifesto.json',
    'ilha-aula-1.manifesto.json',
    'ilha-aula-2.manifesto.json',
    'ilha-aula-3.manifesto.json',
    'inimigo-aula-2.manifesto.json',
    'minha-peca-aula-2.manifesto.json',
    'moedas-aula-2.manifesto.json',
    'patrulha-espacial-aula-1.manifesto.json',
    'patrulha-espacial-aula-2.manifesto.json',
    'patrulha-espacial-aula-3.manifesto.json',
    'patrulha-espacial-aula-4.manifesto.json',
    'patrulha-espacial-aula-5.manifesto.json',
    'ponte-aula-2.manifesto.json',
    'simbolos-aula-2.manifesto.json',
    'triplo-aula-2.manifesto.json',
  ])
  expect(checkedPython.sort()).toEqual([
    'tartaruga-aula-1.manifesto.json',
    'tartaruga-aula-2.manifesto.json',
  ])
})
