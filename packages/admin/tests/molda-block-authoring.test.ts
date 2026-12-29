import { describe, expect, test } from 'bun:test'
import {
  isLearningManifest,
  type LessonDraftDocument,
  MOLDA_LESSON_TEMPLATE_IDS,
  moldaLessonBlockIssue,
} from '@sistemazero/core/learning'
import { createLessonSceneDocument, sceneToJson } from '@sistemazero/molda/scene-document'
import {
  assetClashIssue,
  importingGameAssetClash,
  lessonArtSlots,
  studioArtSlotsFormIssue,
} from '../src/lib/art-slot-authoring'
import {
  completionBlockLabel,
  copyLessonContent,
  lessonContentLabel,
  sectionCompletionCandidates,
} from '../src/lib/lesson-authoring'
import {
  type BlockForm,
  buildContent,
  EMPTY_BLOCK,
  MOLDA_START_OPTIONS,
  moldaFormFromContent,
  validateBlock,
} from '../src/lib/lesson-block-form'
import { LessonFormBufferSlot } from '../src/lib/lesson-form-buffer'
import { buildLessonFormContent } from '../src/lib/lesson-form-content'
import { buildLessonManifest } from '../src/lib/lesson-manifest-export'
import {
  isMoldaSceneLike,
  prepareMoldaDownload,
  readMoldaSubmission,
} from '../src/lib/molda-submission'
import type { LessonBlockContent, MoldaBlock } from '../src/lib/types'

const molda = (patch: Partial<BlockForm> = {}): BlockForm => ({
  ...EMPTY_BLOCK,
  kind: 'molda',
  ...patch,
})

describe('formulário do bloco de Molda', () => {
  test('o bloco novo sai vazio, com o nome padrão e sem campos opcionais', () => {
    const content = buildContent(molda())
    expect(content).toEqual({
      kind: 'molda',
      start: { kind: 'empty' },
      modelName: 'meu-modelo',
      purpose: 'submission',
    })
    expect(moldaLessonBlockIssue(content)).toBeNull()
    expect(validateBlock(molda())).toBeNull()
  })

  test('ida e volta: o form vira o bloco e o bloco salvo volta ao mesmo form', () => {
    const form = molda({
      moldaStart: 'carro',
      moldaModelName: 'meu-carro',
      moldaToolTier: 'intermediate',
      moldaMaxTriangles: '2500',
      moldaArtSlotName: 'carro-da-crianca',
    })
    const content = buildContent(form) as MoldaBlock
    expect(content).toEqual({
      kind: 'molda',
      start: { kind: 'template', templateId: 'carro' },
      modelName: 'meu-carro',
      purpose: 'submission',
      allowTools: 'intermediate',
      maxTriangles: 2500,
      artSlot: { name: 'carro-da-crianca' },
    })
    expect(moldaLessonBlockIssue(content)).toBeNull()
    const back: BlockForm = { ...EMPTY_BLOCK, kind: 'molda', ...moldaFormFromContent(content) }
    expect(back).toEqual(form)
    expect(buildContent(back)).toEqual(content)
  })

  test('a exploração não leva a vaga (o core recusa vaga sem entrega)', () => {
    const content = buildContent(
      molda({ toolPurpose: 'experiment', moldaArtSlotName: 'minha-nave' }),
    )
    expect(content).toEqual({
      kind: 'molda',
      start: { kind: 'empty' },
      modelName: 'meu-modelo',
      purpose: 'experiment',
    })
    expect(moldaLessonBlockIssue(content)).toBeNull()
  })

  test('os modelos prontos do formulário são os do core', () => {
    expect(MOLDA_START_OPTIONS.map((o) => o.value)).toEqual(['empty', ...MOLDA_LESSON_TEMPLATE_IDS])
  })

  test('avisa nome, teto e vaga fora da régua em vez de salvar um bloco recusado', () => {
    expect(validateBlock(molda({ moldaModelName: '' }))).toContain('nome ao modelo')
    expect(validateBlock(molda({ moldaModelName: 'Meu Carro' }))).toContain('letras minúsculas')
    expect(validateBlock(molda({ moldaMaxTriangles: '0' }))).toContain('de 1 a 20.000')
    expect(validateBlock(molda({ moldaMaxTriangles: '20001' }))).toContain('de 1 a 20.000')
    expect(validateBlock(molda({ moldaMaxTriangles: '12.5' }))).toContain('número inteiro')
    // O campo numérico do navegador aceita notação científica; a régua não.
    expect(validateBlock(molda({ moldaMaxTriangles: '1e3' }))).toContain('número inteiro')
    expect(validateBlock(molda({ moldaArtSlotName: 'Nave Nova' }))).toContain('vaga do modelo')
    expect(
      validateBlock(molda({ toolPurpose: 'experiment', moldaArtSlotName: 'Nave Nova' })),
    ).toBeNull()
    expect(validateBlock(molda({ moldaMaxTriangles: '20000' }))).toBeNull()
  })

  test('o conteúdo sai pelo buffer do formulário sem recurso preparado', () => {
    const opening = new LessonFormBufferSlot<BlockForm>(() => true).open('m', molda())
    expect(buildLessonFormContent(opening, { kind: 'none' }).kind).toBe('molda')
  })
})

describe('vagas de arte com modelo 3D', () => {
  const blocks = [
    {
      id: 's',
      content: {
        kind: 'studio',
        initialProject: {
          assets: [
            { name: 'nave-pronta', kind: 'model3d' },
            { name: 'fundo', kind: 'image' },
          ],
        },
      },
    },
    {
      id: 'm1',
      content: {
        kind: 'molda',
        start: { kind: 'empty' },
        modelName: 'nave',
        artSlot: { name: 'minha-nave' },
      },
    },
    { id: 'p1', content: { kind: 'pinta', artSlot: { name: 'minha-chave', replaces: 'chave' } } },
  ]

  test('as vagas desta aula dizem o tipo do que as preenche', () => {
    expect(lessonArtSlots(blocks)).toEqual([
      { name: 'minha-nave', assetKind: 'model3d' },
      { name: 'minha-chave', replaces: 'chave', assetKind: 'image' },
    ])
    expect(lessonArtSlots(blocks, 'm1').map((s) => s.name)).toEqual(['minha-chave'])
  })

  test('a mesma vaga num Pinta e num Molda aparece uma vez, pelo primeiro bloco da aula', () => {
    const twice = [
      { id: 'p1', content: { kind: 'pinta', artSlot: { name: 'meu-heroi', replaces: 'heroi' } } },
      { id: 'm1', content: { kind: 'molda', artSlot: { name: 'meu-heroi' } } },
      { id: 'p2', content: { kind: 'pinta', artSlot: { name: 'meu-heroi' } } },
    ]
    expect(lessonArtSlots(twice)).toEqual([
      { name: 'meu-heroi', replaces: 'heroi', assetKind: 'image' },
    ])
    // Editando o primeiro, o próximo preenchedor na ordem é quem vale.
    expect(lessonArtSlots(twice, 'p1')).toEqual([{ name: 'meu-heroi', assetKind: 'model3d' }])
  })

  test('colisão de nome: só o jogo desta aula que importa a vaga "Nos materiais", imagem ou modelo', () => {
    const game = (artSlots: unknown) => ({
      id: 's2',
      content: {
        kind: 'studio',
        initialProject: {
          assets: [
            { name: 'minha-nave', kind: 'image' },
            { name: 'nave-pronta', kind: 'model3d' },
            { name: 'som-nave', kind: 'sound' },
          ],
        },
        artSlots,
      },
    })
    // O jogo não importa a vaga: nada a avisar, mesmo com o nome repetido.
    expect(importingGameAssetClash([game([])], 'minha-nave')).toBeNull()
    expect(importingGameAssetClash([game(undefined)], 'minha-nave')).toBeNull()
    // Importa "Nos materiais": a imagem de mesmo nome colide (para o Molda também).
    expect(
      importingGameAssetClash([game([{ name: 'minha-nave', mode: 'add' }])], 'minha-nave'),
    ).toBe('image')
    expect(
      importingGameAssetClash([game([{ name: 'nave-pronta', mode: 'add' }])], 'nave-pronta'),
    ).toBe('model3d')
    // Trocando a imagem, o nome da vaga não vira material; outros tipos de material não contam.
    expect(
      importingGameAssetClash([game([{ name: 'minha-nave', mode: 'replace' }])], 'minha-nave'),
    ).toBeNull()
    expect(
      importingGameAssetClash([game([{ name: 'som-nave', mode: 'add' }])], 'som-nave'),
    ).toBeNull()
    expect(importingGameAssetClash([game([{ name: 'minha-nave', mode: 'add' }])], '')).toBeNull()
    expect(assetClashIssue('nave-pronta', 'model3d')).toContain(
      'um modelo 3D chamado "nave-pronta"',
    )
    expect(assetClashIssue('minha-nave', 'image')).toContain('uma imagem chamada "minha-nave"')
  })

  test('trocar uma imagem por um modelo 3D é recusado antes da conferência do curso', () => {
    const candidates = lessonArtSlots(blocks)
    expect(studioArtSlotsFormIssue([{ name: 'minha-nave', mode: 'add' }], candidates)).toBeNull()
    expect(
      studioArtSlotsFormIssue([{ name: 'minha-nave', mode: 'replace' }], candidates),
    ).toContain('modelo 3D')
    // Vaga de desenho continua podendo trocar a imagem.
    expect(
      studioArtSlotsFormIssue([{ name: 'minha-chave', mode: 'replace' }], candidates),
    ).toBeNull()
    // Sem as vagas desta aula (outra aula), quem confere é o "Conferir" do curso.
    expect(studioArtSlotsFormIssue([{ name: 'minha-nave', mode: 'replace' }])).toBeNull()
  })

  test('o limite de vagas do jogo fala de criações, não só de desenhos', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ name: `vaga-${i}`, mode: 'add' as const }))
    expect(studioArtSlotsFormIssue(many)).toContain('8 criações')
  })
})

describe('duplicar um bloco que preenche uma vaga', () => {
  test('a cópia do Pinta e a do Molda saem sem a vaga (e o Pinta sem a cadeia)', () => {
    const pinta = copyLessonContent({
      kind: 'pinta',
      initialAsset: null,
      chain: 'heroi',
      artSlot: { name: 'meu-heroi', replaces: 'heroi' },
    })
    expect(pinta).toEqual({ kind: 'pinta', initialAsset: null })
    const moldaCopy = copyLessonContent({
      kind: 'molda',
      start: { kind: 'empty' },
      modelName: 'nave',
      maxTriangles: 1500,
      artSlot: { name: 'minha-nave' },
    })
    expect(moldaCopy).toEqual({
      kind: 'molda',
      start: { kind: 'empty' },
      modelName: 'nave',
      maxTriangles: 1500,
    })
  })
})

describe('o bloco de Molda na autoria da parte e no manifesto', () => {
  const id = (n: number) => `${n.toString(16).padStart(8, '0')}-0000-4000-8000-000000000000`
  const content: MoldaBlock = {
    kind: 'molda',
    start: { kind: 'template', templateId: 'nave' },
    modelName: 'minha-nave',
    purpose: 'submission',
    allowTools: 'basic',
    maxTriangles: 1500,
    artSlot: { name: 'nave-da-crianca' },
  }
  const document: LessonDraftDocument<LessonBlockContent> = {
    title: 'Aula da nave',
    slug: 'aula-nave',
    estimatedMinutes: 20,
    attachments: [],
    plannedVideos: [],
    blocks: [{ id: id(1), content }],
    sections: [
      {
        id: id(99),
        title: 'Modelar a nave',
        objective: 'Enviar o modelo',
        intent: 'closing',
        blockIds: [id(1)],
        workspaceBlockId: id(1),
        externalTool: null,
        pendingMedia: [],
        completion: { version: 1, blockIds: [id(1)] },
      },
    ],
  }

  test('rótulos e candidatos de conclusão conhecem o Molda', () => {
    expect(lessonContentLabel({ id: id(1), content })).toBe('Modelo 3D no Molda (minha-nave)')
    expect(completionBlockLabel(content)).toBe('Enviar a criação à equipe')
    const section = document.sections[0]
    if (!section) throw new Error('seção ausente')
    expect(sectionCompletionCandidates(document, section).map((c) => c.id)).toEqual([id(1)])
  })

  test('a configuração viaja inteira no manifesto, que continua válido', () => {
    const result = buildLessonManifest(document, 'curso-3d')
    expect(isLearningManifest(result.manifest)).toBe(true)
    expect(result.levados).toBe(1)
    const block = result.manifest.blocks[0]
    expect(block && 'content' in block ? block.content : null).toEqual(content)
  })
})

describe('entrega do bloco de Molda', () => {
  const scene = sceneToJson(
    createLessonSceneDocument({
      start: { kind: 'template', templateId: 'carro' },
      modelName: 'meu-carro',
    }),
  )
  const wire = JSON.parse(JSON.stringify(scene))

  test('o modelo se distingue do desenho e do projeto pelo envelope', () => {
    expect(isMoldaSceneLike(wire)).toBe(true)
    expect(isMoldaSceneLike({ kind: 'pixel-sprite' })).toBe(false)
    expect(isMoldaSceneLike({ kind: 'blocks', files: {} })).toBe(false)
    // Qualquer versão numérica é do Molda: a futura não pode abrir como projeto do Estúdio.
    expect(isMoldaSceneLike({ kind: 'model', formatVersion: 4 })).toBe(true)
    expect(isMoldaSceneLike({ kind: 'model', formatVersion: '2' })).toBe(false)
    expect(isMoldaSceneLike({ kind: 'model' })).toBe(false)
  })

  test('um modelo de outra versão do Molda diz isso, e o arquivo continua baixável', () => {
    // 5 = o Arquiteto (17/12/2026), 6 = o Visionário (18/12/2026): o futuro passou a ser o 7.
    const future = { kind: 'model', formatVersion: 7, name: 'nave-futura' }
    expect(readMoldaSubmission(future)).toEqual({
      status: 'invalid',
      message: 'Este modelo é de outra versão do Molda (7) e não dá para resumir aqui.',
    })
    expect(prepareMoldaDownload(future)?.filename).toBe('nave-futura.molda.json')
  })

  test('a miniatura só passa como data URL de PNG, JPEG ou WebP', () => {
    const withThumb = (thumb: string) => {
      const read = readMoldaSubmission({ ...wire, thumb })
      if (read.status !== 'valid') throw new Error('o modelo pronto deveria ser legível')
      return read.summary.thumb
    }
    expect(withThumb('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA')
    expect(withThumb('data:image/webp;base64,AAAA')).toBe('data:image/webp;base64,AAAA')
    // O Molda aceita qualquer `data:image/`; o cartão não põe SVG (nem GIF) num <img>.
    expect(withThumb('data:image/svg+xml;base64,PHN2Zz4=')).toBeNull()
    expect(withThumb('data:image/gif;base64,AAAA')).toBeNull()
    // O que nem é data URL de imagem a régua do pacote já recusa: nada de miniatura.
    expect(readMoldaSubmission({ ...wire, thumb: 'javascript:alert(1)' }).status).toBe('invalid')
    expect(readMoldaSubmission({ ...wire, thumb: 'https://exemplo.com/m.png' }).status).toBe(
      'invalid',
    )
  })

  test('o resumo traz nome, peças e triângulos pela régua do Molda', () => {
    const read = readMoldaSubmission(wire)
    if (read.status !== 'valid') throw new Error('o modelo pronto deveria ser legível')
    expect(read.summary.name).toBe('meu-carro')
    expect(read.summary.pieces).toBeGreaterThan(0)
    expect(read.summary.triangles).toBeGreaterThan(0)
    expect(readMoldaSubmission({ kind: 'model', formatVersion: 2 }).status).toBe('invalid')
  })

  test('o arquivo baixado é o JSON entregue, com o nome do modelo', () => {
    const download = prepareMoldaDownload(wire)
    expect(download?.filename).toBe('meu-carro.molda.json')
    expect(JSON.parse(download?.content ?? 'null')).toEqual(wire)
    expect(prepareMoldaDownload({ kind: 'pixel-sprite' })).toBeNull()
  })
})
