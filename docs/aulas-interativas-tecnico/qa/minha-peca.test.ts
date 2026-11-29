/**
 * O extra "Minha primeira peça" (Construtor), o primeiro contato com o Molda: manifestos válidos no
 * core (o bloco de Molda, a vaga de arte do curso e as réguas de publicação do Estúdio), o modelo de
 * exemplo do Molda e o GLB dele, os objetivos da Aula 2 (a entrada reprova, a referência passa na
 * estrutura), o tamanho da importação, as convenções editoriais e os arquivos gerados em dia.
 *
 * ⚠️ Os objetivos que RODAM o jogo (a peça carregada e o extra do herói) são conferidos no executor
 * de verdade, num Chromium com WebGL: `bun docs/aulas-interativas-tecnico/qa/minha-peca-browser.ts`
 * (cenários correto, peca-larga, sem-peca, outro-modelo e sem-extra). Aqui só a forma e o prazo deles.
 */
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  isLearningManifest,
  type LearningManifest,
  type LessonSection,
  moldaLessonBlockIssue,
} from '../../../packages/core/src/learning'
import { artSlotCourseIssues } from '../../../packages/core/src/learning/art-slots'
import {
  LEARNING_IMPORT_BODY_MAX_BYTES,
  learningImportBodyBytes,
  remapStudioExampleSections,
} from '../../../packages/core/src/learning/authoring-manifest-projection'
import { cursoEditorialComum } from '../../../packages/core/src/learning/manifest-destination'
import {
  EXECUTION_LIMITS,
  executionRuleBudgetMs,
  isExecutionRule,
  isSectionExecutionRule,
  type SectionExecutionRule,
} from '../../../packages/core/src/learning/project-execution'
import { readManifestStudioProjectExamples } from '../../../packages/core/src/learning/studio-project-examples'
import {
  readSceneDocument,
  sceneToJson,
  sceneTriangleCount,
} from '../../../packages/molda/src/lesson/sceneDocument'
import { resolveBlockLevel } from '../../../packages/studio/src/blockly/blockLevels'
import {
  evaluateStudioSectionProject,
  studioSectionCompletionIssues,
} from '../../../packages/studio/src/blockly/projectCheckAuthoring'
import { sanitizeProjectForHost } from '../../../packages/studio/src/state/projectValidation'
import { avatarDaAula } from './avatares-video'
import { gravarArquivo } from './gravar-arquivo'
import { minhaPecaAjuda, minhaPecaAulas } from './minha-peca-conteudo'
import { minhaPecaChecks } from './minha-peca-criterios'
import {
  BLOCO_DO_MOLDA,
  MINHA_PECA_CURSO,
  MODELO_DO_HEROI,
  moldaDaPeca,
  montarProjetoMinhaPeca,
  TRIANGULOS_DA_PECA,
  VAGA_PECA,
} from './minha-peca-projeto'
import { extrairPartesElevenLabs } from './roteiro-elevenlabs'

const AULAS = ['aula-1', 'aula-2'] as const
const dir = fileURLToPath(
  new URL('../../aulas-interativas/construtor/minha-primeira-peca/', import.meta.url),
)
const ler = (nome: string) => readFileSync(`${dir}${nome}`, 'utf8')

function manifesto(aula: (typeof AULAS)[number]): LearningManifest {
  const value = JSON.parse(ler(`minha-peca-${aula}.manifesto.json`))
  if (!isLearningManifest(value)) throw new Error(`Manifesto inválido: ${aula}`)
  return value
}
const bloco = (m: LearningManifest, key: string) => {
  const block = m.blocks.find((b) => b.key === key)
  if (!block || !('content' in block)) throw new Error(`Bloco ausente: ${key}`)
  return block.content as Record<string, unknown>
}

/** O manifesto como a aula publicada o enxerga (ids = chaves), para as réguas de publicação. */
function publicada(m: LearningManifest) {
  const uuid = (n: number) => `00000000-0000-4000-8000-${String(n + 1).padStart(12, '0')}`
  const ids = new Map(m.sections.map((section, i) => [section.key, uuid(i)]))
  const sections = m.sections.map((section) => ({
    ...section,
    id: ids.get(section.key)!,
    blockIds: section.blockKeys,
    workspaceBlockId: section.workspaceKey,
  })) as unknown as LessonSection[]
  const blocks = m.blocks.map((block) => {
    if (!('content' in block)) return { id: block.key, content: { kind: 'video' } }
    if (!('projectExamples' in block.content)) return { id: block.key, content: block.content }
    const read = readManifestStudioProjectExamples(block.content.projectExamples)
    if (read.kind !== 'valid') throw new Error('Exemplos inválidos')
    return {
      id: block.key,
      content: {
        ...block.content,
        projectExamples: remapStudioExampleSections(read.value, (key) => ids.get(key)),
      },
    }
  })
  return { sections, blocks }
}

describe('Minha primeira peça: manifestos', () => {
  test('os dois manifestos são válidos, do curso reservado, com as partes na ordem', () => {
    const a1 = manifesto('aula-1')
    const a2 = manifesto('aula-2')
    expect([a1.courseSlug, a1.lessonSlug, a2.courseSlug, a2.lessonSlug]).toEqual([
      'jornada-construtor-extra-3',
      'aula-1',
      'jornada-construtor-extra-3',
      'aula-2',
    ])
    expect(cursoEditorialComum(`${MINHA_PECA_CURSO}-adulto`)).toBe(MINHA_PECA_CURSO)
    expect(a1.sections.map((s) => [s.key, s.intent])).toEqual([
      ['abertura', 'explanation'],
      ['material', 'material'],
      ['conhecer', 'explanation'],
      ['fazer', 'delivery'],
    ])
    expect(a2.sections.map((s) => [s.key, s.intent])).toEqual([
      ['abertura', 'explanation'],
      ['colocar', 'delivery'],
      ['revisao', 'closing'],
    ])
  })

  test('a Aula 1 entrega o modelo no bloco de Molda, vazio, com a vaga de arte da peça', () => {
    const m = manifesto('aula-1')
    const molda = bloco(m, 'peca')
    expect(moldaLessonBlockIssue(molda)).toBe(null)
    expect(molda).toEqual({ ...BLOCO_DO_MOLDA })
    expect(molda.start).toEqual({ kind: 'empty' })
    expect(molda.maxTriangles).toBe(TRIANGULOS_DA_PECA)
    expect(molda.allowTools).toBe('basic')
    const fazer = m.sections.find((s) => s.key === 'fazer')!
    expect(fazer.workspaceKey).toBe('peca')
    expect(fazer.completion?.blockIds).toEqual(['video-fazer', 'peca'])
    expect(fazer.completion?.submissionUpToDate).toBe(true)
    expect(fazer.completion?.projectChecks).toBeUndefined()
    // A parte Conhecer: só o Zappy e o quiz de adivinhar, antes de montar.
    expect(m.sections.find((s) => s.key === 'conhecer')?.blockKeys).toEqual([
      'ponte-conhecer',
      'quiz-conhecer',
    ])
    expect(m.blocks.some((b) => 'content' in b && b.content.kind === 'studio')).toBe(false)
  })

  test('a vaga de arte liga o Molda da Aula 1 ao Estúdio da Aula 2 sem problema de curso', () => {
    const a1 = manifesto('aula-1')
    const a2 = manifesto('aula-2')
    const molda = bloco(a1, 'peca')
    const studio = bloco(a2, 'projeto')
    expect(molda.artSlot).toEqual({ name: VAGA_PECA })
    expect(studio.artSlots).toEqual([{ name: VAGA_PECA, mode: 'add' }])
    const order = (m: LearningManifest, lesson: number, key: string) => [
      0,
      lesson,
      m.sections.findIndex((s) => s.blockKeys.includes(key)),
      m.blocks.findIndex((b) => b.key === key),
    ]
    const initial = studio.initialProject as { assets: { name: string; kind: string }[] }
    const noJogo = (kind: string) =>
      initial.assets.filter((a) => a.kind === kind).map((a) => a.name)
    expect(noJogo('model3d')).toEqual([MODELO_DO_HEROI])
    expect(
      artSlotCourseIssues([
        {
          kind: 'molda',
          blockId: 'peca',
          lessonId: 'aula-1',
          lessonTitle: a1.title,
          order: order(a1, 0, 'peca'),
          published: true,
          slot: molda.artSlot as never,
        },
        {
          kind: 'studio',
          blockId: 'projeto',
          lessonId: 'aula-2',
          lessonTitle: a2.title,
          order: order(a2, 1, 'projeto'),
          published: true,
          slots: studio.artSlots as never,
          imageNames: noJogo('image'),
          modelNames: noJogo('model3d'),
        },
      ]),
    ).toEqual([])
    // O jogo inicial não tem o modelo da vaga: o `add` colidiria.
    expect(initial.assets.map((a) => a.name)).not.toContain(VAGA_PECA)
  })

  test('as conclusões passam pelas réguas de publicação do core e do Estúdio', () => {
    for (const aula of AULAS) {
      const { sections, blocks } = publicada(manifesto(aula))
      expect(studioSectionCompletionIssues(sections, blocks), aula).toEqual([])
    }
  })

  test('o Estúdio da Aula 2: Jogo 3D nos blocos, paleta do iniciante e exemplos válidos', () => {
    const studio = bloco(manifesto('aula-2'), 'projeto')
    expect(studio.purpose).toBe('submission')
    expect(studio.level).toBe('iniciante-3d')
    expect(studio.allowedModes).toEqual(['blocks'])
    expect(studio.allowLevelReveal).toBe(false)
    expect(readManifestStudioProjectExamples(studio.projectExamples).kind).toBe('valid')
    const paleta = studio.allowBlocks as string[]
    for (const tipo of [
      'sz_g3d_create_model_file',
      'sz_g3d_set_position',
      'sz_g3d_on_touch',
      'sz_g3d_hud_text',
    ])
      expect(paleta).toContain(tipo)
    for (const tipo of paleta)
      if (!tipo.startsWith('sz_frame_'))
        expect(resolveBlockLevel(tipo).startsWith('iniciante-'), tipo).toBe(true)
    const projeto = sanitizeProjectForHost(studio.initialProject)
    expect(projeto?.installedExtensions.map((e) => e.id)).toEqual(['game-3d'])
    expect(projeto?.blocksState).toEqual(
      (studio.initialProject as { blocksState: unknown }).blocksState,
    )
  })

  test('cada aula tem um envio só, na parte de entrega, com o envio em dia', () => {
    for (const aula of AULAS) {
      const m = manifesto(aula)
      const comEnvio = m.sections.filter((s) => s.workspaceKey)
      expect(comEnvio.map((s) => s.intent)).toEqual(['delivery'])
      expect(comEnvio[0]?.completion?.submissionUpToDate).toBe(true)
    }
  })

  test('a importação cabe no limite', () => {
    for (const aula of AULAS)
      expect(
        learningImportBodyBytes(
          manifesto(aula),
          'preserve',
          'a'.repeat(64),
          '00000000-0000-4000-8000-000000000000',
        ),
      ).toBeLessThan(LEARNING_IMPORT_BODY_MAX_BYTES)
  })

  test('as falas, os quizzes e os objetivos ficam dentro dos limites da tela', () => {
    for (const [i, aula] of minhaPecaAulas.entries()) {
      const m = manifesto(AULAS[i]!)
      for (const block of m.blocks)
        if ('content' in block && block.content.kind === 'dialogue')
          expect(block.content.text.length, block.key).toBeLessThanOrEqual(400)
      for (const q of aula.quiz.questions) {
        expect(
          q.choices.some((c) => q.correctChoiceIds.includes(c.id)),
          q.id,
        ).toBe(true)
        expect(q.explanation.trim().length, q.id).toBeGreaterThan(20)
      }
      // A resposta certa não fica sempre no mesmo lugar.
      expect(new Set(aula.quiz.questions.map((q) => q.correctChoiceIds[0])).size).toBeGreaterThan(1)
    }
    for (const check of minhaPecaChecks) {
      expect(check.label.length).toBeLessThanOrEqual(200)
      expect((check.hint ?? '').length).toBeLessThanOrEqual(300)
    }
  })
})

describe('Minha primeira peça: o modelo de exemplo e os objetivos', () => {
  test('o foguete é um modelo do Molda válido, abaixo do teto, guardado como o Molda envia', () => {
    const doc = moldaDaPeca()
    expect(doc.formatVersion).toBe(2)
    expect(doc.name).toBe(VAGA_PECA)
    expect(doc.nodes.map((n) => n.name)).toEqual(['Corpo', 'Ponta', 'Janela', 'Aleta', 'Aleta 2'])
    expect(sceneTriangleCount(doc)).toBeLessThanOrEqual(TRIANGULOS_DA_PECA)
    const guardado = JSON.parse(ler('minha-peca-referencia.molda.json'))
    expect(readSceneDocument(guardado).status).toBe('valid')
    expect(JSON.stringify(guardado)).toBe(JSON.stringify(sceneToJson(doc)))
  })

  test('o gabarito traz o GLB do foguete como a vaga de arte o põe, e o host o aceita', async () => {
    const gabarito = await montarProjetoMinhaPeca('gabarito')
    const peca = gabarito.assets?.find((a) => a.name === VAGA_PECA)
    expect(peca?.kind).toBe('model3d')
    expect(peca?.source).toBe('lesson-art')
    expect(peca?.originalFileName).toBe(`${VAGA_PECA}.glb`)
    const glb = Buffer.from(peca!.dataUrl.split(',')[1]!, 'base64')
    expect(glb.subarray(0, 4).toString('latin1')).toBe('glTF')
    expect(glb.length).toBeLessThan(64 * 1024)
    // O Estúdio guarda o modelo da vaga (não o descarta nem o troca por upload).
    const aberto = sanitizeProjectForHost(gabarito)
    expect(aberto?.assets?.find((a) => a.name === VAGA_PECA)?.source).toBe('lesson-art')
    const inicial = await montarProjetoMinhaPeca('inicio')
    expect(gabarito.files['script.js'].startsWith(inicial.files['script.js'].slice(0, 200))).toBe(
      true,
    )
  })

  test('os objetivos de montagem: o gabarito cumpre, o jogo inicial não', async () => {
    const estrutura = minhaPecaChecks.filter((c) => !isExecutionRule(c.rule)) as Parameters<
      typeof evaluateStudioSectionProject
    >[0]
    expect(estrutura.map((c) => c.id)).toEqual(['peca-criada', 'peca-no-lugar', 'peca-na-base'])
    const inicial = await montarProjetoMinhaPeca('inicio')
    const gabarito = await montarProjetoMinhaPeca('gabarito')
    expect(evaluateStudioSectionProject(estrutura, gabarito, inicial).every((r) => r.passed)).toBe(
      true,
    )
    expect(evaluateStudioSectionProject(estrutura, inicial, inicial).some((r) => r.passed)).toBe(
      false,
    )
  })

  test('os objetivos que rodam o jogo são válidos, um extra, e cabem no prazo da parte', () => {
    const exec = minhaPecaChecks.filter((c) => isExecutionRule(c.rule))
    expect(exec.map((c) => [c.id, c.optional === true])).toEqual([
      ['peca-carregada', false],
      ['achei-a-peca', true],
    ])
    for (const c of exec) expect(isSectionExecutionRule(c.rule), c.id).toBe(true)
    const total = exec.reduce(
      (s, c) => s + executionRuleBudgetMs(c.rule as SectionExecutionRule),
      0,
    )
    expect(total).toBeLessThanOrEqual(EXECUTION_LIMITS.maxSectionWaitMs)
    // O extra leva o herói até a peça com o robô de navegação 3D.
    const extra = exec.find((c) => c.id === 'achei-a-peca')!.rule as SectionExecutionRule
    expect(extra.type === 'behavior' && extra.steps[0]?.action).toBe('approachObject3d')
  })
})

describe('Minha primeira peça: roteiros', () => {
  test.each(
    minhaPecaAulas.map((aula, i) => [aula.slug, i] as const),
  )('%s: a Debinha ou o Dedé nas frases marcadas, na tabela e na voz', (slug, i) => {
    const aula = minhaPecaAulas[i]!
    const personagem = avatarDaAula(i)
    const trocas = extrairPartesElevenLabs(ler(`minha-peca-${slug}.roteiro.md`)).flatMap(
      (p) => p.intervencoes,
    )
    const marcadas = aula.trechos.flatMap((t) =>
      (t.kids ?? []).map((frase) => [`video-${t.key}`, frase]),
    )
    expect(marcadas.length).toBeGreaterThan(1)
    expect(trocas.map((t) => [t.clipe, t.falaPersonagem])).toEqual(marcadas)
    expect(new Set(trocas.map((t) => t.personagem))).toEqual(new Set([personagem]))
    const voz = ler(
      `minha-peca-${slug}.${personagem === 'Dedé' ? 'dede' : 'debinha'}.elevenlabs.txt`,
    )
    expect(voz.split('[long pause]').map((f) => f.trim())).toEqual(
      trocas.map((t) => `${t.tags.join(' ')} ${t.falaPersonagem}`),
    )
  })

  test('nenhuma fala nem recado espera o "Salvo"', () => {
    for (const aula of minhaPecaAulas)
      for (const t of aula.trechos) {
        expect(`${t.key}: ${t.text}`).not.toMatch(/\bSalvo\b/)
        expect(`${t.key}: ${t.ponte}`).not.toMatch(/\bSalvo\b/)
      }
  })

  test('nenhum passo manda clicar em Guardar agora (o Molda guarda sozinho; o envio guarda antes)', () => {
    const textos = [
      ...minhaPecaAulas.flatMap((a) => a.trechos.flatMap((t) => [t.text, t.ponte, t.screen])),
      ...minhaPecaAjuda.flatMap((h) => [h.idea, ...h.steps, h.test, h.correction]),
      ler('passo-a-passo.md'),
    ]
    for (const texto of textos) expect(texto).not.toContain('Guardar agora')
  })

  test('as partes do Molda são gravadas à mão: só os gestos de página levam colchetes', () => {
    const [aula1] = minhaPecaAulas
    const PAGINA = /^\[(?:próxima parte|concluir aula|apontar livro|livro [^\]]+|baixar)\]$/
    for (const t of aula1!.trechos.filter((x) => x.kind !== 'material' && x.kind !== 'quiz')) {
      expect(t.screen, t.key).toContain('Gravação à mão')
      for (const gesto of t.screen.match(/\[[^\]]+\]/g) ?? []) expect(gesto, t.key).toMatch(PAGINA)
    }
  })

  test('a montagem no Estúdio usa os verbos do palco e as frases fixas de verificar e enviar', () => {
    const colocar = minhaPecaAulas[1]!.trechos.find((t) => t.kind === 'delivery')!
    expect(colocar.screen).toContain('[expandir estúdio]')
    expect(colocar.screen).toMatch(/\[(encaixar|escolher|abrir campo) /)
    expect(colocar.screen).toContain('[clicar "Enviar meu projeto"]')
    expect(colocar.screen).toContain('[clicar "Enviar"]')
    expect(colocar.screen).not.toContain('[enviar projeto]')
    expect((colocar.screen.match(/\[[^\]]+\]/g) ?? []).length).toBeGreaterThan(8)
    expect(colocar.text).toMatch(
      /Funcionou\? Clique em Verificar projeto\. Se faltar alguma coisa, corrija os blocos e clique novamente\./,
    )
    expect(colocar.text).toContain('Quando aparecer Objetivo cumprido!, clique em')
    // A entrega da Aula 1 é o envio do modelo, com os rótulos do bloco do Molda.
    const fazer = minhaPecaAulas[0]!.trechos.find((t) => t.kind === 'model')!
    expect(fazer.text).toContain('clique em Enviar meu modelo e confirme em Enviar')
    expect(fazer.text).toContain('Quando aparecer Modelo enviado!, clique em Concluir aula.')
  })
})

describe('Minha primeira peça: arquivos gerados', () => {
  test('o gerador não muda nada (os arquivos estão em dia)', () => {
    const antes = new Map(
      [
        'passo-a-passo.md',
        'modulos.md',
        'blocos.json',
        'minha-peca-referencia.molda.json',
        'minha-peca-aula-2.szproject.json',
        'minha-peca-aula-2-inicio.szproject.json',
        ...AULAS.flatMap((a) => [
          `minha-peca-${a}.manifesto.json`,
          `minha-peca-${a}.roteiro.md`,
          `minha-peca-${a}.elevenlabs.txt`,
          `minha-peca-${a}.edicao.json`,
          `minha-peca-${a}.md`,
        ]),
      ].map((nome) => [nome, ler(nome)]),
    )
    const result = Bun.spawnSync(
      ['bun', fileURLToPath(new URL('./gerar-minha-peca.ts', import.meta.url))],
      { stdout: 'pipe', stderr: 'pipe' },
    )
    expect(result.exitCode, result.stderr.toString()).toBe(0)
    const mudaram = [...antes].filter(([nome, texto]) => ler(nome) !== texto).map(([n]) => n)
    // Volta ao que estava, para o teste nunca deixar a árvore diferente do commit.
    for (const [nome, texto] of antes)
      if (ler(nome) !== texto) gravarArquivo(`${dir}${nome}`, texto)
    expect(mudaram, 'rode bun docs/aulas-interativas-tecnico/qa/gerar-minha-peca.ts').toEqual([])
  }, 60_000)
})
