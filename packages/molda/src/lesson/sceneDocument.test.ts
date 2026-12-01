import { describe, expect, test } from 'bun:test'
import { MOLDA_TOOL_FAMILIES } from '../core/toolFamilies'
import { SceneValidationError } from '../scene/validation'
import { MOLDA_TEMPLATES } from '../templates/catalog'
import {
  createLessonSceneDocument,
  isMoldaTemplateId,
  MOLDA_MAX_TRIANGLES,
  MOLDA_TEMPLATE_IDS,
  moldaLessonToolFamilies,
  readSceneDocument,
  sceneFromJson,
  sceneToJson,
  sceneToJsonText,
  sceneTriangleCount,
} from './sceneDocument'

describe('documento do bloco de Molda', () => {
  test('nasce vazio ou de um modelo pronto, com o nome do modelo e o id pedido', () => {
    const vazio = createLessonSceneDocument({ start: { kind: 'empty' }, modelName: 'minha-peca' })
    expect(vazio.formatVersion).toBe(2)
    expect(vazio.name).toBe('minha-peca')
    const nave = createLessonSceneDocument({
      start: { kind: 'template', templateId: 'nave' },
      modelName: 'minha-nave',
      id: 'bloco-1-perfil-2',
    })
    expect(nave.id).toBe('bloco-1-perfil-2')
    expect(nave.name).toBe('minha-nave')
    expect(sceneTriangleCount(nave)).toBeGreaterThan(0)
    expect(sceneTriangleCount(nave)).toBeLessThanOrEqual(MOLDA_MAX_TRIANGLES)
    expect(() =>
      createLessonSceneDocument({ start: { kind: 'template', templateId: 'x' }, modelName: 'a' }),
    ).toThrow()
    expect(() =>
      createLessonSceneDocument({ start: { kind: 'empty' }, modelName: 'a', id: 'com:dois' }),
    ).toThrow()
  })

  test('id inválido lança SceneValidationError com a frase', () => {
    let error: unknown
    try {
      createLessonSceneDocument({ start: { kind: 'empty' }, modelName: 'a', id: 'com:dois' })
    } catch (caught) {
      error = caught
    }
    expect(error).toBeInstanceOf(SceneValidationError)
    expect((error as Error).message).toBe('Identificador de criação inválido.')
  })

  test('com id, o começo de um modelo pronto é o MESMO em qualquer aparelho (só as datas mudam)', () => {
    const semDatas = (id: string, templateId: string) => {
      const {
        createdAt: _c,
        updatedAt: _u,
        ...rest
      } = sceneToJson(
        createLessonSceneDocument({ start: { kind: 'template', templateId }, modelName: 'm', id }),
      )
      return JSON.stringify(rest)
    }
    for (const templateId of MOLDA_TEMPLATE_IDS) {
      const um = semDatas('aula-bloco-1', templateId)
      expect(semDatas('aula-bloco-1', templateId)).toBe(um)
      // Outro bloco, outras peças; e o resultado continua um documento válido.
      expect(semDatas('aula-bloco-2', templateId)).not.toBe(um)
      const inteiro = createLessonSceneDocument({
        start: { kind: 'template', templateId },
        modelName: 'm',
        id: 'aula-bloco-1',
      })
      expect(readSceneDocument(sceneToJson(inteiro)).status).toBe('valid')
    }
    // Sem id, as peças nascem novas a cada vez.
    const nave = () =>
      sceneToJson(
        createLessonSceneDocument({
          start: { kind: 'template', templateId: 'nave' },
          modelName: 'm',
        }),
      ).nodes.map((node) => node.id)
    expect(nave()).not.toEqual(nave())
  })

  test('todo modelo pronto do catálogo serve de começo', () => {
    expect([...MOLDA_TEMPLATE_IDS].sort()).toEqual(MOLDA_TEMPLATES.map((t) => t.id).sort())
    for (const id of MOLDA_TEMPLATE_IDS) {
      expect(isMoldaTemplateId(id)).toBe(true)
      const document = createLessonSceneDocument({
        start: { kind: 'template', templateId: id },
        modelName: id,
      })
      expect(readSceneDocument(document).status).toBe('valid')
    }
  })

  test('o JSON viaja de ida e volta, como objeto e como texto', () => {
    const nave = createLessonSceneDocument({
      start: { kind: 'template', templateId: 'personagem' },
      modelName: 'heroi',
    })
    const text = sceneToJsonText(nave)
    expect(text).toBe(JSON.stringify(sceneToJson(nave)))
    const back = readSceneDocument(text)
    expect(back.status).toBe('valid')
    if (back.status !== 'valid') throw new Error('round trip')
    // Igualdade pelo TEXTO: o JSON não preserva o zero com sinal (-0 volta +0, de propósito).
    expect(sceneToJsonText(back.document)).toBe(text)
    const parsed = sceneFromJson(JSON.parse(text))
    expect(parsed && sceneToJsonText(parsed)).toBe(text)
  })

  test('recusa sem lançar: texto quebrado, outra geração e documento torto', () => {
    expect(readSceneDocument('{nada')).toMatchObject({ status: 'invalid', path: '$' })
    expect(readSceneDocument({ formatVersion: 1 })).toEqual({ status: 'unsupported', version: 1 })
    const nave = sceneToJson(
      createLessonSceneDocument({ start: { kind: 'empty' }, modelName: 'peca' }),
    )
    expect(readSceneDocument({ ...nave, extra: true }).status).toBe('invalid')
    expect(readSceneDocument({ ...nave, nodes: [{ id: 'x' }] }).status).toBe('invalid')
    expect(sceneFromJson(null)).toBeNull()
  })

  test('as faixas de ferramenta são cumulativas', () => {
    const basic = moldaLessonToolFamilies('basic')
    const intermediate = moldaLessonToolFamilies('intermediate')
    const all = moldaLessonToolFamilies('professional')
    expect(basic.length).toBeGreaterThan(0)
    expect(basic.every((id) => intermediate.includes(id))).toBe(true)
    expect(all.length).toBe(MOLDA_TOOL_FAMILIES.length)
  })
})
