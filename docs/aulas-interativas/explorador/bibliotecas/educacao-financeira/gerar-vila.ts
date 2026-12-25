/** Da raiz, rode bun docs/aulas-interativas/explorador/bibliotecas/educacao-financeira/gerar-vila.ts [--check]. */

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  VILA_JOGOS,
  VILA_JOGOS_AVANCADO,
  VILA_JOGOS_INTERMEDIARIO,
} from '../../../../../packages/core/src/activity-games/catalog-vila'
import {
  VILA_AVANCADO,
  VILA_INTERMEDIARIO,
  VILA_MISSOES,
  vilaTitle,
} from '../../../../../packages/core/src/activity-games/vila'
import {
  advancedDemos,
  intermediateDemos,
} from '../../../../../packages/core/src/activity-games/vila-map'
import { INTERACTIVE_CRITERION_RULE_REF } from '../../../../../packages/core/src/activity-library/criteria'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { ActivityManifestSchema } from '../../../../../packages/core/src/activity-manifests'

for (const tier of ['basico', 'intermediario', 'avancado'] as const) {
  const advanced = tier === 'avancado'
  const middle = tier === 'intermediario'
  const slug = 'educacao-financeira-explorador-' + tier
  const games = advanced ? VILA_JOGOS_AVANCADO : middle ? VILA_JOGOS_INTERMEDIARIO : VILA_JOGOS
  const scenes = advanced ? VILA_AVANCADO : middle ? VILA_INTERMEDIARIO : VILA_MISSOES
  const path = (name: string) => fileURLToPath(new URL(name, import.meta.url))
  const source = ['01', '02'].flatMap((part) => {
    const manifest = ActivityManifestSchema.parse(
      JSON.parse(readFileSync(path(`importacao/${slug}-parte-${part}.biblioteca.json`), 'utf8')),
    )
    if (manifest.kind !== 'library' || manifest.library.slug !== slug)
      throw new Error('Fonte incorreta')
    return manifest.activities
  })
  if (source.length !== 44 || games.length !== source.length)
    throw new Error('Faltam missões na vila.')
  const ns = 'informach.educacao-financeira'
  const lines = new Set<string>()
  if (advanced) for (const text of Object.values(advancedDemos).flat()) lines.add(text)
  if (middle) for (const text of Object.values(intermediateDemos).flat()) lines.add(text)
  const activities = games.map(({ key, title, rounds }, i) => {
    const old = source[i],
      game = scenes[i]
    if (!old || !game || old.key !== key || old.content.title !== game.source)
      throw new Error('A origem mudou em ' + key)
    const home = old.content.variants[0]
    if (!home) throw new Error(key)
    const keys = rounds.map((_, j) => 'rodada-' + (j + 1))
    for (const s of [
      ...game.story,
      game.fact,
      ...('coach' in game
        ? [game.intro, game.coach, game.whyHint, ...(game.compare?.flat() ?? [])]
        : []),
      ...('cards' in game ? (game.cards ?? []) : []).flatMap((card) => card.slice(1)),
      ...(game.terms ?? []),
      ...(game.labels ?? []),
      ...('samples' in game ? (game.samples ?? []) : []),
      ...('sobra' in game ? game.sobra.slice(1) : []),
      ...('dictionary' in game ? game.dictionary.flatMap((card) => card.slice(1)) : []),
    ])
      lines.add(s)
    return {
      sourceNamespace: ns,
      key,
      contentVersion: 3,
      content: {
        ...old.content,
        title: vilaTitle(title, tier),
        startingInstructions: game.intro,
        objectives: old.content.objectives.map((o) => ({ ...o, criterionKeys: keys })),
        criteria: keys.map((k, j) => ({
          key: k,
          statement: 'Resolver a rodada ' + (j + 1) + ' de ' + title + '.',
          verification: 'interactive_check',
          scope: 'creator_action',
          requiresAuthorialChange: false,
          ruleRef: INTERACTIVE_CRITERION_RULE_REF,
        })),
        homeGuidance: [
          game.fact,
          'coach' in game
            ? game.coach
            : 'Mostre uma escolha e peça à criança que a mude e confira o resultado.',
        ],
        professionalGuidance: [
          game.skill,
          'Observe como a criança testa, compara e explica a mudança. Ela pode apontar, falar ou mostrar na tela.',
        ],
        variants: [
          {
            ...home,
            interactionPolicy: { mode: 'mastery' },
            title: 'Jogar',
            authorialContribution: 'Manipular os objetos, fazer escolhas e conferir o resultado.',
            supports: [
              'Demonstração em três passos, leitura em voz alta e pistas.',
              'Toque como alternativa ao arraste.',
            ],
            steps: rounds.map((round, j) => {
              const scene = game.rounds[j]
              if (!scene) throw new Error(key)
              for (const s of [
                round.prompt,
                scene.q,
                ...scene.opts,
                ...('proof' in scene ? scene.proof : []),
                ...('proofAsk' in scene ? [scene.proofAsk] : []),
                ...('cards' in scene ? (scene.cards?.flatMap((card) => card.slice(1)) ?? []) : []),
                ...round.hints,
                round.solution.explanation,
              ])
                if (s) lines.add(s)
              return {
                key: keys[j],
                title: advanced
                  ? ['Explorar', 'Comparar', 'E se mudar?'][j]
                  : ['Experimentar', 'O que mudou?', middle ? 'Explicar' : 'Desafio'][j],
                learnerDocument: null,
                workspace: {
                  kind: 'interactive',
                  interaction: { version: 1, kind: 'faisca_game', ...round },
                },
                criterionKeys: [keys[j]],
                assets: [],
                learning: {
                  skillKey: game.skill,
                  problemFamilyKey: key,
                  purpose: j ? 'independent-practice' : 'guided-practice',
                  domain: 'olitef',
                  sourceItemId: key + '-r' + (j + 1),
                },
              }
            }),
          },
        ],
      },
    }
  })
  const manifest = ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: ns,
    key: slug,
    contentVersion: 3,
    library: {
      slug,
      title:
        'Educação financeira • Explorador • ' +
        (advanced ? 'Avançado' : middle ? 'Intermediário' : 'Básico'),
      description: advanced
        ? 'Vila das Moedas. 44 missões para explorar, comparar e explicar como uma mudança afeta uma decisão financeira.'
        : middle
          ? 'Vila das Moedas. 44 missões para comparar planos, prever consequências e explicar escolhas em três rodadas.'
          : 'Vila das Moedas. 44 missões em seis bairros para experimentar, comparar e planejar. Três rodadas em cada missão.',
      curriculumFramework: null,
      learner: libraryLearnerName(slug),
    },
    activities,
  })
  const target = path('importacao/' + slug + '-jogos-03.biblioteca.json')
  const biome = fileURLToPath(
    new URL('../../../../../node_modules/@biomejs/biome/bin/biome', import.meta.url),
  )
  const formatted = Bun.spawnSync(
    [process.execPath, biome, 'format', '--stdin-file-path', target],
    {
      stdin: new TextEncoder().encode(JSON.stringify(manifest)),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  if (formatted.exitCode) throw new Error(formatted.stderr.toString())
  function emit(file: string, data: string) {
    if (process.argv.includes('--check')) {
      if (readFileSync(file, 'utf8') !== data) throw new Error('Arquivo desatualizado ' + file)
    } else writeFileSync(file, data)
  }
  emit(target, formatted.stdout.toString())
  emit(
    path('../../educacao-financeira/vozes/vila-explorador-' + tier + '.elevenlabs.txt'),
    [...lines].map((s) => '[warm, playful voice] ' + s).join('\n\n') + '\n',
  )
  console.log('Vila das Moedas · ' + tier + ' · 44 missões · 132 rodadas')
}
