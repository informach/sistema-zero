import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  ActivityPublicationContentSchema,
  relatedLearnerLibraries,
} from '../../../packages/core/src/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '../../../packages/core/src/activity-manifests'
import { isLearningManifest } from '../../../packages/core/src/learning'
import { isFaiscaGameActivityCompleta } from '../../../packages/core/src/learning/faisca-game-server'
import { lerTrilha, planoDaTrilha } from '../../../scripts/cursos/lib/trilha-por-faixa'
import { AULAS_DA_FAIXA, FAIXAS } from '../computador/bibliotecas'
import { reproduzir, simConfig, simLogica, simSolution } from '../computador/nucleo'
import { arquivos } from '../digitacao/gerar'

for (const f of FAIXAS)
  test(`Digitação · ${f} · cinco etapas e 57 rodadas distintas`, () => {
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
      expect(isLearningManifest(m)).toBe(true)
      expect(m.courseSlug).toBe(curso.courseSlug)
      const atividade = m.blocks.at(-1).content.activity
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
