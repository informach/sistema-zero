import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { isLearningManifest } from '../../../packages/core/src/learning'
import {
  LEARNING_IMPORT_BODY_MAX_BYTES,
  learningImportBodyBytes,
} from '../../../packages/core/src/learning/authoring-manifest-projection'
import { isStudioAuthoringProject } from '../../../packages/core/src/studio/authoring-project'
import {
  evaluateStudioProjectStructure,
  projectCheckAuthoring,
} from '../../../packages/studio/src/blockly/projectCheckAuthoring'
import { PASTA_CURSOS } from './caminhos'
import { APP_DA_FAIXA, CURSOS, manifestoDoCurso } from './faixa-faisca-cena-viva'
import { arquivosDoCurso } from './gerar-faixa-faisca-cena-viva'

/**
 * Os 7 cursos da Cena Viva na trilha Criação de Jogos · Faísca (C7): cada aula importa como
 * rascunho no admin, os objetivos passam na conferência de autoria (a que roda antes de
 * publicar), o projeto inicial ainda não cumpre nenhum deles e o gabarito cumpre todos.
 */
describe.each(CURSOS.map((curso) => [curso.slug, curso] as const))('%s', (_slug, curso) => {
  const { manifest, inicio, pronto, paleta } = manifestoDoCurso(curso)

  test('o manifesto é válido e cabe na importação', () => {
    expect(isLearningManifest(manifest)).toBe(true)
    const bytes = learningImportBodyBytes(
      manifest,
      'preserve',
      'a'.repeat(64),
      '00000000-0000-4000-8000-000000000000',
    )
    expect(bytes).toBeLessThanOrEqual(LEARNING_IMPORT_BODY_MAX_BYTES)
  })

  test('os projetos são da Cena Viva, no palco da aula', () => {
    for (const projeto of [inicio, pronto]) {
      expect(isStudioAuthoringProject(projeto)).toBe(true)
      expect(projeto.installedExtensions.map((e) => e.id)).toEqual(['cena-viva'])
      expect(projeto.files['script.js']).toContain(`palco: "${curso.palco}"`)
      // O ciclo de vida da extensão: sem ele, o Rodar do palco não roda o projeto de novo.
      expect(projeto.files['script.js']).toContain('SZCenaViva.runProject(')
    }
    for (const objetivo of curso.objetivos)
      expect(paleta, objetivo.rule.blockType).toContain(objetivo.rule.blockType)
  })

  test('a autoria aceita os objetivos; o inicial não cumpre e o gabarito cumpre', () => {
    const estudio = manifest.blocks.find((b) => b.key === 'projeto')?.content
    const autoria = projectCheckAuthoring(estudio)
    for (const objetivo of curso.objetivos) {
      expect({ id: objetivo.id, problemas: autoria.issues(objetivo.rule) }).toEqual({
        id: objetivo.id,
        problemas: [],
      })
      expect({
        id: objetivo.id,
        gabarito: evaluateStudioProjectStructure(objetivo.rule, pronto),
      }).toEqual({ id: objetivo.id, gabarito: true })
      expect({
        id: objetivo.id,
        inicial: evaluateStudioProjectStructure(objetivo.rule, inicio),
      }).toEqual({ id: objetivo.id, inicial: false })
    }
  })

  test('os arquivos da pasta são os do gerador', () => {
    const pasta = resolve(PASTA_CURSOS, APP_DA_FAIXA, curso.slug)
    for (const [nome, texto] of Object.entries(arquivosDoCurso(curso)))
      expect({ nome, igual: readFileSync(resolve(pasta, nome), 'utf8') === texto }).toEqual({
        nome,
        igual: true,
      })
  })
})
