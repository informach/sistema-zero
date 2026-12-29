import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createFaiscaGameState } from '../../../packages/core/src/activity-games'
import {
  ActivityPublicationContentSchema,
  relatedLearnerLibraries,
} from '../../../packages/core/src/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '../../../packages/core/src/activity-manifests'
import {
  FAISCA_GAME_ANSWER_MOMENTO,
  faiscaGameAnswerKey,
  isLearningManifest,
  type LearningAnswers,
  validateLessonSections,
} from '../../../packages/core/src/learning'
import {
  evaluateLearningNoServidor,
  isFaiscaGameActivityCompleta,
} from '../../../packages/core/src/learning/faisca-game-server'
import { sectionCompletionIssues } from '../../../packages/core/src/learning/section-progression'
import { lerTrilha, planoDaTrilha } from '../../../scripts/cursos/lib/trilha-por-faixa'
import { AULAS_DA_FAIXA, FAIXAS } from '../computador/bibliotecas'
import { reproduzir, simConfig, simLogica, simSolution } from '../computador/nucleo'
import { arquivos } from '../digitacao/gerar'

for (const f of FAIXAS)
  test(`Digitação · ${f} · cinco etapas e 57 rodadas distintas`, () => {
    const praticados = new Set<string>()
    const alvos = new Set<string>()
    const ids = new Set<string>()
    const base = AULAS_DA_FAIXA(f)
    const ler = (nome: string) => readFileSync(join(base, nome), 'utf8')
    const json = (nome: string) => JSON.parse(ler(nome))
    const conferir = (
      { config, solution }: { config: unknown; solution: unknown },
      nivel: number,
      r: number,
    ) => {
      const c = simConfig.parse(config)
      const s = simSolution.parse(solution)
      const alvo = c.typing?.phrase
      if (!alvo) throw Error(c.id)
      expect(c.band).toBe(f)
      expect(c.steps?.[0]?.app).toBe('Digitação')
      expect(c.steps?.[0]?.tip).toBe(c.help)
      expect(c.steps?.[0]?.title.length).toBeGreaterThan(0)
      if (f === 'faisca') expect(alvo).toMatch(/^(?:[aeiou]+|[123]+)$/)
      // O desafio combina gestos já trabalhados, incluindo caixa, acentos e símbolos.
      for (const caractere of alvo) {
        if (nivel === 4) expect(praticados.has(caractere)).toBe(true)
        else praticados.add(caractere)
      }
      expect(c.typing).toEqual({ level: nivel, round: r + 1, phrase: alvo })
      expect(simLogica.configIssue?.(c)).toBeNull()
      expect(simLogica.solutionIssue?.(c, s)).toBeNull()
      const avaliar = (steps: [string, string][]) =>
        simLogica.evaluate(c, s, { mechanic: 'simulador', id: c.id, steps }, {} as never).result
      expect(avaliar([])).toBe('not_yet')
      expect(reproduzir(c, [['digitar', alvo.slice(1)]])).toBeNull()
      expect(avaliar([['digitar', alvo]])).toBe('passed')
      ids.add(c.id)
      alvos.add(alvo)
    }
    for (const [nome, dados] of arquivos(f))
      expect(typeof dados === 'string' ? ler(nome) : json(nome)).toEqual(dados)
    const trilha = lerTrilha(json('digitacao/trilha.json'))
    const curso = json('digitacao/nativo/curso.json')
    expect(trilha.faixa).toBe(f)
    expect(trilha.cursos.map((c) => c.slug)).toEqual([curso.courseSlug])
    expect(curso.lessonFiles).toHaveLength(9)
    for (const [i, arquivo] of curso.lessonFiles.entries()) {
      const m = json(`digitacao/nativo/${arquivo}`)
      if (!isLearningManifest(m)) throw Error(arquivo)
      expect(m.courseSlug).toBe(curso.courseSlug)
      const sections = m.sections.map((s) => ({
        ...s,
        id: s.key,
        blockIds: s.blockKeys,
        workspaceBlockId: s.workspaceKey,
      }))
      const blocks = m.blocks.map((b) => {
        if ('plannedVideo' in b)
          return { id: b.key, kind: 'video' as const, content: { kind: 'video' as const } }
        return { id: b.key, kind: b.content.kind, content: b.content }
      })
      expect(m.blocks.filter((b) => 'plannedVideo' in b)).toHaveLength(1)
      expect(sections[0]?.blockIds[0]).toBe('video-1')
      expect(
        readFileSync(join(base, `digitacao/nativo/capas-das-aulas/aula-0${i + 1}-parte-01.png`))
          .length,
      ).toBeGreaterThan(10000)
      const materiais = blocks.filter((b) => b.kind === 'materials')
      expect(materiais).toHaveLength(i === 0 ? 1 : 0)
      if (i === 0)
        expect(materiais[0]?.content).toMatchObject({
          bookPreview: false,
          title: 'Passo a passo do projeto · Digitação',
        })
      expect(validateLessonSections(sections, blocks)).toBeNull()
      expect(sectionCompletionIssues(sections, blocks)).toEqual([])
      const bloco = blocks.find((b) => b.id === 'faca-voce')?.content
      if (bloco?.kind !== 'interactive' || bloco.activity.type !== 'faisca-game')
        throw Error(arquivo)
      expect(sections.flatMap((s) => s.completion?.blockIds)).toEqual(['faca-voce'])
      const atividade = bloco.activity
      const answers: LearningAnswers = {}
      for (const [
        r,
        {
          interaction: { config, solution },
        },
      ] of atividade.momentos.entries()) {
        if (config.mechanic !== 'simulador' || solution.mechanic !== 'simulador')
          throw Error(arquivo)
        const vazio = createFaiscaGameState(config)
        answers[FAISCA_GAME_ANSWER_MOMENTO] = r
        answers[faiscaGameAnswerKey(r)] = JSON.stringify({
          ...vazio,
          play: { ...vazio.play, steps: solution.example },
        })
        expect(evaluateLearningNoServidor(bloco, answers).passed).toBe(r === 2)
      }
      expect(isFaiscaGameActivityCompleta(atividade)).toBe(true)
      expect(atividade.momentos).toHaveLength(3)
      for (const [r, momento] of atividade.momentos.entries())
        conferir(momento.interaction, Math.floor(i / 3) + 1, r)
    }
    const bibliotecas = ['basico', 'intermediario', 'avancado', 'desafio-final'].map((id, j) => {
      const arquivo =
        j === 3
          ? `digitacao/avaliacoes/digitacao-${f}-desafio-final.json`
          : `bibliotecas/digitacao/${id}.json`
      const l = parseActivityManifestJson(ler(arquivo))
      if (l.kind !== 'library') throw Error(arquivo)
      expect(l.activities).toHaveLength(j === 3 ? 1 : 3)
      for (const a of l.activities) {
        const content = ActivityPublicationContentSchema.parse(
          materializeActivityManifestContent(a.content, () => crypto.randomUUID()),
        )
        expect(content.record?.ageBand).toBe(f)
        expect(content.record?.learningArea).toBe(trilha.area)
        const steps = content.variants[0]!.steps
        expect(steps).toHaveLength(3)
        for (const [r, passo] of steps.entries()) {
          if (
            passo.workspace?.kind !== 'interactive' ||
            passo.workspace.interaction.kind !== 'faisca_game'
          )
            throw Error(a.key)
          conferir(passo.workspace.interaction, j + 1, r)
        }
      }
      return { slug: l.library.slug, id: crypto.randomUUID(), state: 'published' }
    })
    const irma = bibliotecas.map((b) => ({ libraryId: b.id, slug: b.slug }))
    for (const b of irma.slice(0, 3)) {
      const links = relatedLearnerLibraries(irma, b.libraryId)
      expect(links.niveis).toHaveLength(3)
      expect(links.final?.libraryId).toBe(irma[3]!.libraryId)
    }
    const id = crypto.randomUUID()
    const plano = planoDaTrilha(
      trilha,
      [
        {
          id,
          slug: curso.courseSlug,
          titulo: trilha.nome,
          status: 'published',
          marcacoes: {
            ageBand: f,
            allAges: false,
            primaryArea: trilha.area,
            supportCourseId: null,
            bnccCodes: [],
            socioSkills: [],
          },
        },
      ],
      null,
      { bibliotecas },
    )
    if (plano.acao !== 'criar') throw Error(f)
    expect(plano.corpo.items).toEqual([
      { kind: 'course', id, challenge: false },
      ...bibliotecas.map((b) => ({ kind: 'library', id: b.id, challenge: false })),
    ])
    expect(ids.size).toBe(57)
    expect(alvos.size).toBe(57)
  })
