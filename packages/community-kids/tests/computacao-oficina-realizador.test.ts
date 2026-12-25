import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import { diagnoseActivityDraft, toLearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import avancado from '../public/computacao-realizador/avancado/roteiro.json'
import basico from '../public/computacao-realizador/basico/roteiro.json'
import intermediario from '../public/computacao-realizador/intermediario/roteiro.json'
import { ordemDosJogos } from '../src/components/kids/computacao/catalogo'
import { resposta } from '../src/components/kids/computacao/tentativas'

const levels = { basico, intermediario, avancado }
test('os três níveis trabalham as 26 habilidades de referência do Ensino Médio', () => {
  expect(
    [...new Set(Object.values(levels).flatMap((l) => l.games.flatMap((g) => g.bncc)))].sort(),
  ).toEqual(Array.from({ length: 26 }, (_, i) => 'EM13CO' + String(i + 1).padStart(2, '0')))
})
for (const [nivel, lib] of Object.entries(levels)) {
  test('o mapa identifica o nível e as 18 etapas recebem correção do Core em ' + nivel, () => {
    const manifest = parseActivityManifestJson(
      readFileSync(
        resolve(
          import.meta.dirname,
          '../../../docs/aulas-interativas/realizador/bibliotecas/computacao',
          nivel + '.json',
        ),
        'utf8',
      ),
    )
    if (manifest.kind !== 'library') throw Error()
    const items = manifest.activities.map((a, i) => {
      const game = lib.games[i]!
      const draft = materializeActivityManifestContent(a.content, () => crypto.randomUUID())
      const { issues, content } = diagnoseActivityDraft(draft, manifest.library)
      if (!content || issues.length) throw Error(JSON.stringify(issues))
      const v = content.variants[0]!,
        home = toLearnerActivityContent(content, v.id)!
      expect(content.curricularReferences.map((x) => x.code)).toEqual(game.bncc)
      const answers = [game.sequence.map((n) => 's' + n), String(game.target), 'c' + game.correct]
      const wrong = [['s0', 's1', 's2'], String(game.min), 'c' + ((game.correct + 1) % 3)]
      // Na etapa Decidir, cada escolha errada tem o seu recado, e a pista não é a da etapa 1.
      expect(game.replies).toHaveLength(game.choices.length)
      expect(game.replies[game.correct]).toBe('')
      const replies = game.replies.filter(Boolean)
      expect(new Set([...replies, game.clue, game.hint, game.formula]).size).toBe(
        replies.length + 3,
      )
      const decidir = v.steps[2]!.workspace
      if (decidir.kind !== 'interactive' || decidir.interaction.kind !== 'choice') throw Error()
      expect(decidir.interaction.hints).toEqual([game.clue])
      const { feedbackByChoiceId } = decidir.interaction.solution
      expect(game.choices.map((_, n) => feedbackByChoiceId['c' + n] ?? '')).toEqual(game.replies)
      for (const [j, step] of v.steps.entries()) {
        if (step.workspace.kind !== 'interactive') throw Error()
        expect(
          evaluateActivityInteraction(
            step.workspace.interaction,
            resposta(home.steps[j]!, answers[j]!),
          ).result,
        ).toBe('passed')
        expect(
          evaluateActivityInteraction(
            step.workspace.interaction,
            resposta(home.steps[j]!, wrong[j]!),
          ).result,
        ).not.toBe('passed')
      }
      return {
        title: content.title,
        activityId: crypto.randomUUID(),
        revisionId: crypto.randomUUID(),
        variants: content.variants.map((v) => ({ id: v.id, title: v.title })),
        number: i + 1,
        levels: null,
        ageBand: 'realizador' as const,
        learningArea: 'computacao',
        publishedAt: new Date().toISOString(),
      }
    })
    expect(items).toHaveLength(6)
    expect(ordemDosJogos([...items].reverse())).toEqual(items)
  })
}

test('o carrinho da oficina aparece batido, encostado ou parado conforme a conta', () => {
  const fonte = readFileSync(
    resolve(import.meta.dirname, '../public/computacao-realizador/jogos.js'),
    'utf8',
  )
  const trecho = fonte.slice(fonte.indexOf('function track('), fonte.indexOf('function simulate('))
  const { track, trackText } = runInNewContext(trecho + ';({ track, trackText })') as {
    track: (y: number) => string
    trackText: (y: number) => string
  }
  const frente = (y: number) => 58 + Number(/translate\((-?\d+) 26\)/.exec(track(y))![1])
  const parede = 440
  expect(frente(-2)).toBeGreaterThan(parede)
  expect(frente(0)).toBe(parede)
  expect(frente(2)).toBe(parede - 80)
  // A maior distância do controle (12 m, com 3 m de frenagem) ainda cabe no desenho.
  expect(frente(9) - 58).toBeGreaterThanOrEqual(0)
  // Só a batida ganha a marca.
  expect([-1, 0, 1, 2].map((y) => track(y).includes('#ffc537'))).toEqual([
    true,
    false,
    false,
    false,
  ])
  expect([-2, -1, 0, 1, 2].map(trackText)).toEqual([
    'Bateu: faltaram 2 m para parar.',
    'Bateu: faltou 1 m para parar.',
    'Parou encostado. O combinado é deixar 2 m.',
    'Parou a 1 m da parede. O combinado é deixar 2 m.',
    'Parou a 2 m da parede. Os 2 m livres ficaram guardados.',
  ])
})
