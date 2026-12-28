import { expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { deriveCompletionPolicy } from '../../../packages/core/src/activity-attempts'
import { createFaiscaGameState } from '../../../packages/core/src/activity-games'
import { AULAS_EXPLORADOR } from '../../../packages/core/src/activity-games/aulas-explorador'
import { evaluateActivityInteraction } from '../../../packages/core/src/activity-interactions/evaluate'
import { ActivityPublicationContentSchema } from '../../../packages/core/src/activity-library/content'
import { toLearnerActivityContent } from '../../../packages/core/src/activity-library/learner'
import { materializeActivityManifestContent } from '../../../packages/core/src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../../../packages/core/src/activity-manifests/schemas'
import { AGE_BAND_DEFINITIONS, AgeBandSchema } from '../../../packages/core/src/age-bands'
import {
  evaluateLearning,
  isLearningManifest,
  type LearningManifest,
  publicInteractiveBlock,
  sectionCompletionIssues,
} from '../../../packages/core/src/learning'
import { withMaterials } from '../matematica-olimpica/producao/apoios'
import { comFacaVoceArquiteto } from '../matematica-olimpica/producao/faca-voce-arquiteto'
import { comFacaVoceConstrutor } from '../matematica-olimpica/producao/faca-voce-construtor'
import { comFacaVoceExplorador } from '../matematica-olimpica/producao/faca-voce-explorador'
import { comFacaVoce } from '../matematica-olimpica/producao/faca-voce-faisca'
import { comFacaVoceInventor } from '../matematica-olimpica/producao/faca-voce-inventor'
import { comFacaVoceRealizador } from '../matematica-olimpica/producao/faca-voce-realizador'
import { comFacaVoceVisionario } from '../matematica-olimpica/producao/faca-voce-visionario'

const root = resolve(import.meta.dir, '../../..')
const common = resolve(root, 'docs/aulas-interativas-tecnico/matematica-olimpica')
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
const catalog = read(resolve(common, 'catalogo-cursos.json')) as {
  band: string
  pasta: string
  aulas: number
}[]

const rascunhosPortateis = catalog
  .filter((course) => !['pais', 'professores'].includes(course.band))
  .map((course) => ({
    band: course.band,
    files: [
      '../bibliotecas/matematica-olimpica/importacao',
      'experiencias/nativas',
      'simulados/importacao',
    ]
      .filter((folder) => folder !== 'simulados/importacao' || course.band !== 'faisca')
      .flatMap((folder) => {
        const dir = resolve(root, course.pasta, folder)
        return [...new Bun.Glob('*.json').scanSync({ cwd: dir })].map((file) => resolve(dir, file))
      }),
  }))

test('matemática: as faixas somam os rascunhos portáteis esperados', () => {
  expect(rascunhosPortateis.every(({ files }) => files.length > 0)).toBe(true)
  expect(rascunhosPortateis.reduce((n, { files }) => n + files.length, 0)).toBeGreaterThan(100)
})

// Um teste por faixa: o limite de tempo vale para os rascunhos dela, e não para as sete juntas.
for (const { band, files } of rascunhosPortateis)
  test(`matemática ${band}: os rascunhos portáteis também passam pelo contrato real de publicação`, () => {
    for (const file of files) {
      const manifest = parseActivityManifestJson(readFileSync(file, 'utf8'))
      const entries = manifest.kind === 'library' ? manifest.activities : [manifest]
      for (const entry of entries) {
        const content = ActivityPublicationContentSchema.parse(
          materializeActivityManifestContent(entry.content, () => randomUUID()),
        )
        expect(content.variants.length).toBeGreaterThan(0)
      }
    }
  }, 20_000)

test('matemática: cada simulado é uma tentativa completa, sem pistas ou solução na projeção do aluno', () => {
  const exams = read(resolve(common, 'indice-simulados.json')) as {
    band: string
    id: string
    questoes: number
  }[]
  expect(exams).toHaveLength(16)
  for (const exam of exams) {
    const path = resolve(
      root,
      'docs/aulas-interativas',
      exam.band,
      'matematica-olimpica/simulados/importacao',
      `${exam.id}.json`,
    )
    const manifest = parseActivityManifestJson(readFileSync(path, 'utf8'))
    if (manifest.kind !== 'library') throw new Error('Biblioteca de simulado ausente.')
    expect(manifest.activities).toHaveLength(1)
    const content = ActivityPublicationContentSchema.parse(
      materializeActivityManifestContent(manifest.activities[0]!.content, () => randomUUID()),
    )
    const variant = content.variants[0]!
    expect(variant.steps).toHaveLength(exam.questoes)
    expect(deriveCompletionPolicy(content, variant.id)?.interactionMode).toBe('assessment')
    const learner = toLearnerActivityContent(content, variant.id)
    expect(learner).not.toBeNull()
    for (const step of learner!.steps) {
      if (step.workspace.kind !== 'interactive') throw new Error('Questão sem interação.')
      const interaction = step.workspace.interaction
      expect(interaction.hints).toEqual([])
      expect('solution' in interaction).toBe(false)
      expect(interaction.representationTools).toBeUndefined()
      if (interaction.kind === 'choice')
        expect(interaction.config.choices.some((choice) => choice.id === 'blank')).toBe(true)
    }
  }
})

test('matemática: a conferência independente corresponde aos bancos atuais', () => {
  const report = read(resolve(common, 'pesquisa/verificacao-editorial.json'))
  expect(report.errors).toEqual([])
  // As duas conhecidas: a aula tem jogo nos outros dois níveis (`producao/cobertura_do_construtor.py`).
  expect(report.lacunasDaMatriz).toEqual([
    { faixa: 'construtor', aula: 'garantir-e-pensar-no-pior-caso', nivel: 'intermediarias' },
    { faixa: 'construtor', aula: 'por-cento-uma-parte-de-que', nivel: 'avancadas' },
  ])
  expect(report.verificadasPorReferenciaIndependente).toBe(report.fechadas)
  expect(report.questoesDeSimuladoRecalculadas).toBe(report.alternativasVerificadas)
  expect(report.arquivosVerificados).toHaveLength(23)
  const active = report.conferenciaDosPercursos
  expect(active.simulados).toBe(25)
  expect(active.questoes).toBe(476)
  expect(active.etapas).toEqual({ choice: 451, numeric: 50, justification: 25 })
  const staging = read(resolve(common, 'producao/catalogo-staging.json'))
  const selected = new Set(
    staging.tracks.flatMap((track: any) => track.items.map((item: any) => item.slug)),
  )
  const sources = staging.libraries
    .filter((lib: any) => lib.kind === 'simulados' && selected.has(lib.slug))
    .flatMap((lib: any) => lib.files)
    .flatMap((file: string) => [
      file,
      file.replace('/importacao/', '/').replace(/\.json$/, '.privado.json'),
    ])
  expect(active.arquivos.map((file: { arquivo: string }) => file.arquivo).sort()).toEqual(
    sources.sort(),
  )
  for (const file of [...report.arquivosVerificados, ...active.arquivos]) {
    const hash = createHash('sha256')
      .update(readFileSync(resolve(root, file.arquivo)))
      .digest('hex')
    expect(hash, file.arquivo).toBe(file.sha256)
  }
})

test('matemática: os nove cursos têm todas as aulas em manifestos nativos', () => {
  expect(catalog).toHaveLength(9)
  for (const course of catalog) {
    const dir = resolve(root, course.pasta, course.band === 'pais' ? '.' : 'aulas')
    const manifests = [...new Bun.Glob('*.manifesto.json').scanSync({ cwd: dir })]
    expect(manifests, course.band).toHaveLength(course.aulas)
    for (const file of manifests)
      expect(isLearningManifest(read(resolve(dir, file))), `${course.band}/${file}`).toBe(true)
  }
}, 20_000)

test('matemática: o vídeo e a prática dão passagem sem exigir o quiz formativo nem o download', () => {
  const { courses } = read(resolve(common, 'producao/catalogo-staging.json')) as {
    courses: { modules: { lessons: string[] }[] }[]
  }
  for (const course of courses) {
    const files = course.modules.flatMap((module) => module.lessons)
    for (const [i, file] of files.entries()) {
      const m = withMaterials(read(resolve(root, file)) as LearningManifest, i === 0)
      expect(isLearningManifest(m), file).toBe(true)
      const sections = m.sections.map((s) => ({
        ...s,
        id: s.key,
        blockIds: s.blockKeys,
        workspaceBlockId: s.workspaceKey,
      }))
      const blocks = m.blocks.map((b) => ({
        id: b.key,
        content: 'content' in b ? b.content : { kind: 'video' },
      }))
      expect(sectionCompletionIssues(sections, blocks), file).toEqual([])
      const required = sections.flatMap((s) => s.completion?.blockIds ?? [])
      expect(required.sort(), file).toEqual(
        blocks
          .filter(
            (b) =>
              ['video', 'interactive', 'certificate'].includes(b.content.kind) ||
              (m.lessonSlug.endsWith('-simulado-final') && b.content.kind === 'quiz'),
          )
          .map((b) => b.id)
          .sort(),
      )
      expect(
        blocks.filter((b) => b.content.kind === 'materials'),
        file,
      ).toHaveLength(i === 0 ? 1 : 0)
    }
  }
})

test('matemática para adultos: as duas práticas de cada aula validam participação e resposta', () => {
  let praticas = 0
  let aposentados = 0
  let momentos = 0
  for (const curso of catalog.filter((c) =>
    ['realizador', 'pais', 'professores'].includes(c.band),
  )) {
    const pasta = resolve(root, curso.pasta, curso.band === 'pais' ? '.' : 'aulas')
    for (const arquivo of new Bun.Glob('*.manifesto.json').scanSync({ cwd: pasta })) {
      const manifesto = read(resolve(pasta, arquivo)) as LearningManifest
      const indice = manifesto.sections.findIndex((s) => s.key === 'faca-voce')
      const fechamento = manifesto.sections.findIndex((s) => s.key === 'conferir')
      expect(indice, arquivo).toBe(fechamento < 0 ? manifesto.sections.length - 1 : fechamento - 1)
      const secao = manifesto.sections[indice]
      if (curso.band === 'realizador') {
        expect(secao.blockKeys).toEqual(['faca-voce'])
        expect(secao.completion?.blockIds).toEqual(secao.blockKeys)
        expect(manifesto.retireBlockKeys).toEqual(
          expect.arrayContaining(['faca-voce-explorar', 'faca-voce-aplicar']),
        )
        if (manifesto.retireBlockKeys?.includes('verificacao')) aposentados++
        const item = manifesto.blocks.find((b) => b.key === 'faca-voce')
        if (
          !item ||
          !('content' in item) ||
          item.content.kind !== 'interactive' ||
          item.content.activity.type !== 'faisca-game'
        )
          throw new Error(arquivo)
        expect(item.content.required).toBe(true)
        expect(item.content.activity.momentos).toHaveLength(2)
        expect(evaluateLearning(item.content, { participated: true }).passed).toBe(false)
        const publico = publicInteractiveBlock(item.content)
        expect(JSON.stringify(publico)).not.toContain('"solution":')
        momentos += item.content.activity.momentos.length
        continue
      }
      expect(secao.blockKeys).toEqual(['faca-voce-explorar', 'faca-voce-aplicar'])
      expect(secao.completion?.blockIds).toEqual(secao.blockKeys)
      expect(manifesto.blocks.some((b) => b.key === 'verificacao')).toBe(false)
      if (manifesto.retireBlockKeys?.includes('verificacao')) aposentados++
      for (const chave of secao.blockKeys) {
        const item = manifesto.blocks.find((b) => b.key === chave)
        if (!item || !('content' in item) || item.content.kind !== 'interactive')
          throw new Error(`Prática ausente: ${arquivo}/${chave}`)
        const bloco = item.content
        const pergunta = bloco.checkpoint
        if (!pergunta || bloco.activity.type !== 'html')
          throw new Error(`Prática sem painel ou pergunta: ${arquivo}/${chave}`)
        expect(bloco.required).toBe(true)
        const correta = pergunta.correctChoiceId
        const incorreta = pergunta.choices.find((opcao) => opcao.id !== correta)?.id
        expect(evaluateLearning(bloco, { checkpoint: correta }).passed).toBe(false)
        expect(
          evaluateLearning(bloco, { participated: true, checkpoint: incorreta ?? '' }).passed,
        ).toBe(false)
        expect(evaluateLearning(bloco, { participated: true, checkpoint: correta })).toMatchObject({
          passed: true,
          verifiedBy: 'server',
        })
        const paraAluno = publicInteractiveBlock(bloco)
        expect(paraAluno.checkpoint).toEqual({ prompt: pergunta.prompt, choices: pergunta.choices })
        expect(bloco.activity.html).not.toContain(pergunta.explanation)
        praticas++
      }
    }
  }
  expect(praticas).toBe(36)
  expect(momentos).toBe(136)
  expect(praticas + momentos).toBe(172)
  expect(aposentados).toBe(58)
})

test('Faísca encerra Matemática com seis desafios em jogo, de três cartas', () => {
  const staging = read(resolve(common, 'producao/catalogo-staging.json'))
  const slug = 'matematica-faisca-desafio-final'
  const track = staging.tracks.find((entry: { ageBand: string }) => entry.ageBand === 'faisca')
  expect(track?.items.slice(-2)).toEqual([
    { kind: 'library', slug: 'matematica-faisca-avancado' },
    { kind: 'library', slug },
  ])
  const library = staging.libraries.find((entry: { slug: string }) => entry.slug === slug)
  expect(library).toMatchObject({ kind: 'desafios', profile: 'faisca', items: 1 })
  expect(library.files).toHaveLength(1)
  const manifest = parseActivityManifestJson(readFileSync(resolve(root, library.files[0]), 'utf8'))
  if (manifest.kind !== 'library') throw Error('Desafio sem biblioteca')
  expect(manifest.activities).toHaveLength(1)
  const content = ActivityPublicationContentSchema.parse(
    materializeActivityManifestContent(manifest.activities[0]!.content, () => randomUUID()),
  )
  expect(content.record.ageBand).toBe('faisca')
  expect(content.variants.map((variant) => variant.audience)).toEqual(['home', 'professional'])
  for (const variant of content.variants) {
    expect(deriveCompletionPolicy(content, variant.id)?.interactionMode).toBe('mastery')
    expect(variant.steps).toHaveLength(6)
    const learner = toLearnerActivityContent(content, variant.id)
    expect(learner).not.toBeNull()
    for (const [index, step] of variant.steps.entries()) {
      if (
        step.workspace.kind !== 'interactive' ||
        step.workspace.interaction.kind !== 'faisca_game'
      )
        throw Error('Cada desafio é uma rodada de jogo')
      const interaction = step.workspace.interaction
      expect(interaction.hints).toHaveLength(1)
      const workspace = learner?.steps[index]?.workspace
      if (workspace?.kind !== 'interactive') throw Error('Desafio ausente na visão da criança')
      expect(workspace.interaction).not.toHaveProperty('solution')
      // Conta refeita à parte: 9 crianças de 2 em 2; (8 − 2) ÷ 2; a casa (4, 1); quinta + 4 dias.
      const certa = [1, 2, 0, 1, 1, 2][index]
      const { config } = interaction
      const jogadas = [0, 1, 2].map((carta) =>
        config.mechanic === 'pergunta'
          ? { kind: 'faisca_game' as const, play: { mechanic: 'pergunta' as const, carta } }
          : { ...createFaiscaGameState(config), choice: carta },
      )
      expect(config.mechanic === 'pergunta' ? config.cartas : config.card?.options).toHaveLength(3)
      const recados = jogadas.map((jogada, carta) => {
        const { result, feedback } = evaluateActivityInteraction(interaction, jogada)
        expect(result).toBe(carta === certa ? 'passed' : 'not_yet')
        return feedback
      })
      expect(new Set(recados).size).toBe(3)
    }
  }
})

test('matemática: toda etapa publicada encontra atividades de sua própria faixa', () => {
  const staging = read(resolve(common, 'producao/catalogo-staging.json'))
  const libraries = new Map<string, any>(staging.libraries.map((l: any) => [l.slug, l]))
  const adapted: string[] = []
  const adult: string[] = []
  const routes = read(
    resolve(root, 'docs/aulas-interativas/realizador/matematica-olimpica/simulados/percursos.json'),
  ) as { atividadeNativa: string; questoes: number; discursivo: boolean }[]
  expect(routes).toHaveLength(6)
  expect(new Set(routes.map((route) => route.atividadeNativa)).size).toBe(6)
  expect(routes.reduce((n, route) => n + route.questoes, 0)).toBe(92)
  for (const track of staging.tracks) {
    for (const item of track.items.filter((i: any) => i.kind === 'library')) {
      const library = libraries.get(item.slug)!
      expect(library.profile).toBe(track.ageBand)
      for (const file of library.files) {
        const manifest = parseActivityManifestJson(readFileSync(resolve(root, file), 'utf8'))
        if (manifest.kind !== 'library') throw Error('Etapa sem biblioteca')
        expect(manifest.activities.every((a) => a.content.record.ageBand === track.ageBand)).toBe(
          true,
        )
        if (library.kind === 'simulados' && track.ageBand === 'realizador') {
          expect(manifest.activities).toHaveLength(1)
          const activity = manifest.activities[0]!
          const route = routes.find((r) => r.atividadeNativa === activity.key)
          if (!route) throw Error(`Simulado fora do percurso: ${activity.key}`)
          adult.push(activity.key)
          expect(activity.content.record.suggestedAges).toBeNull()
          expect(activity.content.learning?.sourceKey).toBe(activity.key)
          expect(activity.content.variants).toHaveLength(1)
          expect(activity.content.variants[0]!.steps).toHaveLength(
            route.questoes * (route.discursivo ? 3 : 1),
          )
        }
        if (!file.includes('/adaptado-')) continue
        adapted.push(item.slug)
        const definition = AGE_BAND_DEFINITIONS[AgeBandSchema.parse(track.ageBand)]
        expect(manifest.activities[0]!.content.record.suggestedAges).toEqual({
          from: definition.minAge,
          to: definition.maxAge,
        })
        const match = /\/adaptado-([\w-]+)(?:\.v(\d+))?\.json$/.exec(file)
        if (!match?.[1]) throw Error(`Nome de adaptação inválido: ${file}`)
        const examId = match[1]
        const originalLibrary = libraries.get(`avaliacao-${examId}`)
        const source = originalLibrary?.files[0]
        if (!source) throw Error(`Sem avaliação de origem para ${file}`)
        // As adaptações v1 do Realizador continuam ligadas à edição original, inclusive
        // quando a prova de outra faixa passou a ter outra versão com questões próprias.
        const original = read(
          resolve(root, match[2] ? source : source.replace(/\.v\d+\.json$/, '.json')),
        )
        const activity = manifest.activities[0]!
        if (match[2]) {
          const exam = read(
            resolve(root, file.replace('/importacao/', '/').replace(/\.json$/, '.privado.json')),
          )
          expect(activity.key).toBe(`exam.mo.${examId}.${track.ageBand}`)
          expect(exam.versao).toBe(Number(match[2]))
          expect(exam.band).toBe(track.ageBand)
          expect(exam.items).toHaveLength(original.activities[0].content.variants[0].steps.length)
          expect(activity.content.variants).toHaveLength(1)
          const steps = activity.content.variants[0]!.steps
          expect(steps).toHaveLength(exam.items.length)
          expect(activity.content.criteria).toHaveLength(exam.items.length)
          for (const [i, step] of steps.entries()) {
            const item = exam.items[i]
            expect(item.numero).toBe(i + 1)
            if (
              step.workspace.kind !== 'interactive' ||
              step.workspace.interaction.kind !== 'choice'
            )
              throw Error('Questão adaptada sem alternativas')
            const { interaction } = step.workspace
            expect(interaction.prompt).toBe(item.prompt)
            expect(interaction.solution.answerId).toBe(item.correctChoice.toLowerCase())
            expect(
              interaction.config.choices.find(
                (choice) => choice.id === interaction.solution.answerId,
              )?.label,
            ).toBe(item.answer)
            expect(step.learning?.skillKey).toBe(
              `${track.ageBand}-aula-${String(item.aula).padStart(2, '0')}`,
            )
            // O trecho do treino diz o nível e o jogo que o "Treinar" abre; só entra na questão que já tem.
            const treino = item.treino
              ? `:treino-${item.treino.nivel}-${String(item.treino.jogo).padStart(2, '0')}`
              : ''
            expect(step.learning?.problemFamilyKey).toBe(
              `simulado-${track.ageBand}:adaptado-${examId}${treino}:${item.points}pts`,
            )
            expect(activity.content.criteria[i]?.statement).toBe(`Questão ${i + 1}: ${item.tema}.`)
          }
        } else {
          expect(activity.content.variants).toEqual(original.activities[0].content.variants)
          expect(activity.content.criteria).toEqual(original.activities[0].content.criteria)
        }
        expect(activity.key).not.toBe(original.activities[0].key)
        expect(activity.content.learning?.sourceKey).toBe(activity.key)
      }
    }
  }
  expect(adapted.sort()).toEqual([
    'avaliacao-canguru-b-inventor',
    'avaliacao-canguru-e-construtor',
    'avaliacao-canguru-p-explorador',
  ])
  expect(adult.sort()).toEqual(routes.map((route) => route.atividadeNativa).sort())
})

test('faísca: cada aula tem o "Faça você" do catálogo e nenhuma pergunta de múltipla escolha', () => {
  const dir = resolve(root, 'docs/aulas-interativas/faisca/matematica-olimpica/aulas')
  const nomes = readdirSync(dir).filter((nome) => nome.endsWith('.manifesto.json'))
  expect(nomes).toHaveLength(12)
  for (const nome of nomes) {
    const manifesto = read(resolve(dir, nome))
    expect(comFacaVoce(manifesto, Number(nome.slice(0, 2)))).toEqual(manifesto)
    expect(
      manifesto.blocks.some((b: { content?: { kind?: string } }) => b.content?.kind === 'quiz'),
    ).toBe(false)
    expect(manifesto.sections.at(-1).key).toBe('faca-voce')
  }
})

test('explorador: cada aula tem o "Faça você" do catálogo, no lugar certo, e nenhuma pergunta de múltipla escolha', () => {
  const dir = resolve(root, 'docs/aulas-interativas/explorador/matematica-olimpica/aulas')
  const nomes = readdirSync(dir).filter((nome) => nome.endsWith('.manifesto.json'))
  expect(nomes.map((nome) => Number(nome.slice(0, 2))).sort((a, b) => a - b)).toEqual(
    Object.keys(AULAS_EXPLORADOR)
      .map(Number)
      .sort((a, b) => a - b),
  )
  for (const nome of nomes) {
    const numero = Number(nome.slice(0, 2))
    const manifesto = read(resolve(dir, nome))
    expect(comFacaVoceExplorador(manifesto, numero)).toEqual(manifesto)
    expect(
      manifesto.blocks.some((b: { content?: { kind?: string } }) => b.content?.kind === 'quiz'),
    ).toBe(false)
    const chaves = manifesto.sections.map((s: { key: string }) => s.key)
    // Flat 2D (22/12/2026). Aulas 1–13: dois vídeos, o Faça você e o vídeo 3 (o engano comum, que
    // fecha a aula); os vídeos 3 a 6 antigos (exemplos resolvidos) saem pelo retireBlockKeys.
    // Da aula 14 em diante, as aulas 17 e 32 têm uma segunda parte de ideia antes de aplicar.
    if (numero <= 13) {
      expect(chaves).toEqual(['ideia', 'ideia-1', 'faca-voce', 'conferir'])
      expect(manifesto.retireBlockKeys).toEqual(
        expect.arrayContaining([2, 3, 4, 5].map((k) => `video-${numero}-ideia-${k}`)),
      )
    } else if (numero === 17 || numero === 32) {
      expect(chaves).toEqual(['ideia', 'ideia-1', 'aplicar', 'faca-voce'])
    } else expect(chaves).toEqual(['ideia', 'aplicar', 'faca-voce'])
  }
})

test('construtor: cada aula tem o "Faça você" do catálogo, no lugar certo, e nenhuma pergunta de múltipla escolha', () => {
  const dir = resolve(root, 'docs/aulas-interativas/construtor/matematica-olimpica/aulas')
  const nomes = readdirSync(dir).filter((nome) => nome.endsWith('.manifesto.json'))
  expect(nomes).toHaveLength(45)
  for (const nome of nomes) {
    const numero = Number(nome.slice(0, 2))
    const manifesto = read(resolve(dir, nome))
    expect(comFacaVoceConstrutor(manifesto, numero)).toEqual(manifesto)
    expect(
      manifesto.blocks.some((b: { content?: { kind?: string } }) => b.content?.kind === 'quiz'),
    ).toBe(false)
    const chaves = manifesto.sections.map((s: { key: string }) => s.key)
    // As 45 aulas de 27/12/2026: duas ou três ideias, o Faça você e o "Olho no engano", que fecha a aula.
    const ideias = [31, 33, 40].includes(numero)
      ? ['ideia', 'ideia-1', 'ideia-2']
      : ['ideia', 'ideia-1']
    expect(chaves).toEqual([...ideias, 'faca-voce', 'conferir'])
  }
})

test('inventor: cada aula tem o "Faça você" do catálogo, no lugar certo, e nenhuma pergunta de múltipla escolha', () => {
  const dir = resolve(root, 'docs/aulas-interativas/inventor/matematica-olimpica/aulas')
  const nomes = readdirSync(dir).filter((nome) => nome.endsWith('.manifesto.json'))
  expect(nomes).toHaveLength(32)
  for (const nome of nomes) {
    const numero = Number(nome.slice(0, 2))
    const manifesto = read(resolve(dir, nome))
    expect(comFacaVoceInventor(manifesto, numero)).toEqual(manifesto)
    expect(
      manifesto.blocks.some((b: { content?: { kind?: string } }) => b.content?.kind === 'quiz'),
    ).toBe(false)
    const chaves = manifesto.sections.map((s: { key: string }) => s.key)
    // Flat 2D (22/12/2026). Aulas 1–18: dois vídeos, o Faça você e o vídeo 3 (o engano comum, que
    // fecha a aula); os vídeos 3 a 6 antigos (exemplos resolvidos) saem pelo retireBlockKeys.
    // Aulas 19–32: dois vídeos e o Faça você.
    if (numero <= 18) {
      expect(chaves).toEqual(['ideia', 'ideia-1', 'faca-voce', 'conferir'])
      expect(manifesto.retireBlockKeys).toEqual(
        expect.arrayContaining([2, 3, 4, 5].map((k) => `video-${numero}-ideia-${k}`)),
      )
    } else expect(chaves).toEqual(['ideia', 'aplicar', 'faca-voce'])
  }
})

test('arquiteto: cada aula tem o "Faça você" do catálogo, no lugar certo, e nenhuma pergunta de múltipla escolha', () => {
  const dir = resolve(root, 'docs/aulas-interativas/arquiteto/matematica-olimpica/aulas')
  const nomes = readdirSync(dir).filter((nome) => nome.endsWith('.manifesto.json'))
  expect(nomes).toHaveLength(38)
  for (const nome of nomes) {
    const numero = Number(nome.slice(0, 2))
    const manifesto = read(resolve(dir, nome))
    expect(comFacaVoceArquiteto(manifesto, numero)).toEqual(manifesto)
    expect(
      manifesto.blocks.some((b: { content?: { kind?: string } }) => b.content?.kind === 'quiz'),
    ).toBe(false)
    const chaves = manifesto.sections.map((s: { key: string }) => s.key)
    // Flat 2D (22/12/2026). Aulas 1–22: dois vídeos, o Faça você e o vídeo 3 (a revisão com critério,
    // que fecha a aula); os vídeos 3 a 6 antigos (exemplos resolvidos) saem pelo retireBlockKeys.
    // Aulas 23–38: dois vídeos e o Faça você.
    if (numero <= 22) {
      expect(chaves).toEqual(['ideia', 'ideia-1', 'faca-voce', 'conferir'])
      expect(manifesto.retireBlockKeys).toEqual(
        expect.arrayContaining([2, 3, 4, 5].map((k) => `video-${numero}-ideia-${k}`)),
      )
    } else expect(chaves).toEqual(['ideia', 'aplicar', 'faca-voce'])
  }
})

test('visionario: cada aula tem o "Faça você" do catálogo, no lugar certo, e nenhuma pergunta de múltipla escolha', () => {
  const dir = resolve(root, 'docs/aulas-interativas/visionario/matematica-olimpica/aulas')
  const nomes = readdirSync(dir).filter((nome) => nome.endsWith('.manifesto.json'))
  expect(nomes).toHaveLength(42)
  for (const nome of nomes) {
    const numero = Number(nome.slice(0, 2))
    const manifesto = read(resolve(dir, nome))
    expect(comFacaVoceVisionario(manifesto, numero)).toEqual(manifesto)
    expect(
      manifesto.blocks.some((b: { content?: { kind?: string } }) => b.content?.kind === 'quiz'),
    ).toBe(false)
    const chaves = manifesto.sections.map((s: { key: string }) => s.key)
    // Flat 2D (22/12/2026). Aulas 1–23: dois vídeos, o Faça você e o vídeo 3 (prova ou
    // contraexemplo, que fecha a aula); os vídeos 3 a 6 antigos (exemplos resolvidos) saem pelo
    // retireBlockKeys. Aulas 24–42: dois vídeos e o Faça você.
    if (numero <= 23) {
      expect(chaves).toEqual(['ideia', 'ideia-1', 'faca-voce', 'conferir'])
      expect(manifesto.retireBlockKeys).toEqual(
        expect.arrayContaining([2, 3, 4, 5].map((k) => `video-${numero}-ideia-${k}`)),
      )
    } else expect(chaves).toEqual(['ideia', 'aplicar', 'faca-voce'])
  }
})

test('realizador: cada aula tem o "Faça você" do catálogo, no lugar certo, e nenhuma pergunta de múltipla escolha', () => {
  const dir = resolve(root, 'docs/aulas-interativas/realizador/matematica-olimpica/aulas')
  const nomes = readdirSync(dir).filter((nome) => nome.endsWith('.manifesto.json'))
  expect(nomes).toHaveLength(68)
  for (const nome of nomes) {
    const numero = Number(nome.slice(0, 2))
    const manifesto = read(resolve(dir, nome))
    expect(comFacaVoceRealizador(manifesto, numero)).toEqual(manifesto)
    expect(
      manifesto.blocks.some((b: { content?: { kind?: string } }) => b.content?.kind === 'quiz'),
    ).toBe(false)
    const chaves = manifesto.sections.map((s: { key: string }) => s.key)
    // Flat 2D (22/12/2026). Aulas 1–47: dois vídeos, o Faça você e o vídeo 3 (conferir a solução,
    // que fecha a aula); os vídeos 3 a 6 antigos (exemplos resolvidos) saem pelo retireBlockKeys.
    // Aulas 48–68: dois vídeos e o Faça você.
    if (numero <= 47) {
      expect(chaves).toEqual(['ideia', 'ideia-1', 'faca-voce', 'conferir'])
      expect(manifesto.retireBlockKeys).toEqual(
        expect.arrayContaining([2, 3, 4, 5].map((k) => `video-${numero}-ideia-${k}`)),
      )
    } else expect(chaves).toEqual(['ideia', 'aplicar', 'faca-voce'])
  }
})
