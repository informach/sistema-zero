import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createFaiscaGameState } from '../../../packages/core/src/activity-games'
import {
  diaDaOficina,
  inicioDaOficina,
  praticaDaOficina,
  prontaParaConferir,
  resolveuNoDia,
} from '../../../packages/core/src/activity-games/oficina'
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
import { explicacoes } from '../oficina/explicacoes'
import { arquivos } from '../oficina/gerar'
import { conferirProducao } from '../oficinas-aplicadas/verificar'

for (const f of FAIXAS)
  test(`Empreendedorismo · ${f} · 57 rodadas, conclusão e aplicação por faixa`, () => {
    const casos = new Set<string>()
    const gestos = new Set<string>()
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
      const tarefa = c.workshop
      if (typeof tarefa !== 'object') throw Error(c.id)
      const dia = diaDaOficina(tarefa)
      const t = praticaDaOficina(f, dia)
      if (t) {
        const caso = JSON.stringify([t.pedido, t.cena, [...t.pecas].sort(), t.lugares])
        expect(casos.has(caso)).toBe(false)
        casos.add(caso)
        gestos.add(t.tipo)
        expect(new Set(t.pecas).size).toBe(t.pecas.length)
        expect(prontaParaConferir(f, dia, inicioDaOficina(f, dia))).toBe(false)
        expect(c.goal).toBe(t.pedido)
        expect(c.help).toBe(t.dica)
        expect(prontaParaConferir(f, dia, t.meta.join())).toBe(true)
        expect(resolveuNoDia(f, dia, t.meta.join())).toBe(true)
        if (t.tipo === 'juntar')
          expect(resolveuNoDia(f, dia, t.meta.slice().reverse().join())).toBe(true)
      }
      expect(c.band).toBe(f)
      expect(c.apps).toEqual(['Oficina de Ideias'])
      expect(tarefa.round).toBe(r + 1)
      expect(c.steps?.[0]?.tip).toBe(c.help)
      if (nivel === 4) expect(tarefa.scenario).toBe(18)
      const alvo = [tarefa.scenario ?? 0, tarefa.round].join('/')
      expect(simLogica.configIssue?.(c)).toBeNull()
      expect(simLogica.solutionIssue?.(c, s)).toBeNull()
      const avaliar = (steps: [string, string][]) =>
        simLogica.evaluate(c, s, { mechanic: 'simulador', id: c.id, steps }, {} as never).result
      expect(avaliar([])).toBe('not_yet')
      for (const invalida of ['sim', '2,8', '1,1,2,3', 'banana,uva,maçã,banana', '999,5,0'])
        expect(reproduzir(c, [['oficina', invalida]])).toBeNull()
      // A cesta vazia é um passo (a criança tirou tudo); nas outras faixas, nada escolhido não é ação.
      if (f === 'faisca' || f === 'explorador') expect(avaliar([['oficina', '']])).toBe('not_yet')
      else expect(reproduzir(c, [['oficina', '']])).toBeNull()
      expect(avaliar(s.example)).toBe('passed')
      ids.add(c.id)
      alvos.add(alvo)
    }
    for (const [nome, dados] of arquivos(f))
      expect(typeof dados === 'string' ? ler(nome) : json(nome)).toEqual(dados)
    const trilha = lerTrilha(json('empreendedorismo/trilha.json'))
    const curso = json('empreendedorismo/nativo/curso.json')
    expect(trilha.faixa).toBe(f)
    expect(trilha.cursos.map((c) => c.slug)).toEqual([curso.courseSlug])
    expect(curso.lessonFiles).toHaveLength(9)
    for (const [i, arquivo] of curso.lessonFiles.entries()) {
      const m = json(`empreendedorismo/nativo/${arquivo}`)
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
      const exemplo = explicacoes[f][i]!
      const orientacao = blocks.find((b) => b.kind === 'dialogue')?.content
      expect(orientacao?.kind === 'dialogue' && orientacao.text).toBe(exemplo)
      expect(m.blocks.some((b) => 'plannedVideo' in b && b.plannedVideo.includes(exemplo))).toBe(
        true,
      )
      expect(sections[0]?.blockIds[0]).toBe('video-1')
      expect(
        readFileSync(
          join(base, `empreendedorismo/nativo/capas-das-aulas/aula-0${i + 1}-parte-01.png`),
        ).length,
      ).toBeGreaterThan(10000)
      const materiais = blocks.filter((b) => b.kind === 'materials')
      expect(materiais).toHaveLength(i === 0 ? 1 : 0)
      if (i === 0)
        expect(materiais[0]?.content).toMatchObject({
          bookPreview: false,
          title: 'Caderno do aluno',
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
        expect(evaluateLearningNoServidor(bloco, answers).passed).toBe(
          r === atividade.momentos.length - 1,
        )
      }
      expect(isFaiscaGameActivityCompleta(atividade)).toBe(true)
      conferirProducao(f, i + 1, atividade.momentos)
      for (const [r, momento] of atividade.momentos.slice(0, 3).entries())
        conferir(momento.interaction, Math.floor(i / 3) + 1, r)
    }
    const bibliotecas = ['basico', 'intermediario', 'avancado', 'desafio-final'].map((id, j) => {
      const arquivo =
        j === 3
          ? `empreendedorismo/avaliacoes/empreendedorismo-${f}-desafio-final.json`
          : `bibliotecas/empreendedorismo/${id}.json`
      const l = parseActivityManifestJson(ler(arquivo))
      if (l.kind !== 'library') throw Error(arquivo)
      expect(l.activities).toHaveLength(j === 3 ? 1 : 3)
      for (const a of l.activities) {
        const content = ActivityPublicationContentSchema.parse(
          materializeActivityManifestContent(a.content, () => crypto.randomUUID()),
        )
        expect(content.curricularReferences.some((r) => r.framework === 'EntreComp')).toBe(true)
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
      ...bibliotecas.map((b) => ({ kind: 'library' as const, id: b.id, challenge: false })),
    ])
    expect(gestos.size).toBeGreaterThanOrEqual(4)
    if (f === 'faisca') expect(casos.size).toBe(57)
    expect(ids.size).toBe(57)
    expect(alvos.size).toBe(57)
  })
