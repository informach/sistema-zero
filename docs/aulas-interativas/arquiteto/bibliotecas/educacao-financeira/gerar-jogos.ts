/* Da raiz, rode bun docs/aulas-interativas/arquiteto/bibliotecas/educacao-financeira/gerar-jogos.ts [--check]. */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  arquitetoAdvancedGames,
  arquitetoGames,
  arquitetoIntermediateGames,
  arquitetoTitle,
} from '../../../../../packages/core/src/activity-games/arquiteto-financas'
import {
  arquitetoAdvancedCatalogue,
  arquitetoCatalogue,
  arquitetoIntermediateCatalogue,
} from '../../../../../packages/core/src/activity-games/catalog-arquiteto'
import { INTERACTIVE_CRITERION_RULE_REF } from '../../../../../packages/core/src/activity-library/criteria'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { ActivityManifestSchema } from '../../../../../packages/core/src/activity-manifests'

for (const tier of ['basico', 'intermediario', 'avancado'] as const) {
  const advanced = tier === 'avancado'
  const mid = tier === 'intermediario'
  const games = advanced
    ? arquitetoAdvancedCatalogue
    : mid
      ? arquitetoIntermediateCatalogue
      : arquitetoCatalogue
  const scenes = advanced
    ? arquitetoAdvancedGames
    : mid
      ? arquitetoIntermediateGames
      : arquitetoGames
  const label = advanced ? 'Avançado' : mid ? 'Intermediário' : 'Básico'
  const slug = 'educacao-financeira-arquiteto-' + tier
  const path = (name: string) => fileURLToPath(new URL(name, import.meta.url))
  const source = ['01', '02'].flatMap((part) => {
    const manifest = ActivityManifestSchema.parse(
      JSON.parse(readFileSync(path(`importacao/${slug}-parte-${part}.biblioteca.json`), 'utf8')),
    )
    if (manifest.kind !== 'library' || manifest.library.slug !== slug)
      throw new Error('Fonte incorreta')
    return manifest.activities
  })
  if (source.length !== 48 || games.length !== source.length)
    throw new Error('Faltam missões no mapa.')
  const ns = 'informach.educacao-financeira'
  const lines = new Set<string>()
  for (const line of [
    'Use o resultado do teste para decidir.',
    'Agora, teste sua conclusão com uma mudança.',
    'Você usou o resultado para decidir.',
  ])
    lines.add(line)
  for (const game of scenes) {
    if (game.sources) for (const t of game.sources) lines.add(t)
    for (const word of game.words) lines.add(word)
    for (const scene of game.rounds) {
      if (advanced && scene.training) lines.add(scene.training.q)
      if ('lines' in scene && scene.lines) for (const t of scene.lines) lines.add(t)
      for (const t of scene.speech) lines.add(t)
      if ('forecast' in scene && scene.forecast) for (const t of scene.forecast) lines.add(t)
      if ('evidence' in scene && scene.evidence) {
        lines.add(scene.evidence)
        if (scene.cue) lines.add(scene.cue)
      }
    }
  }
  for (const t of [
    'Escolha uma atividade no mapa. Cada uma tem três estrelas. Você pode começar por qualquer uma.',
    'Dados conferidos. Qual conclusão combina com eles?',
    'Escolha uma explicação antes de conferir.',
    'Confira sua escolha com os dados do caso.',
    'Você usou evidências para justificar sua decisão.',
  ])
    lines.add(t)
  const activities = games.map(({ key, title, source: original, rounds }, i) => {
    const old = source[i],
      game = scenes[i]
    if (!old || !game || old.key !== key || old.content.title !== original)
      throw new Error('A origem mudou em ' + key)
    const home = old.content.variants[0]
    if (!home) throw new Error(key)
    const keys = rounds.map((_, j) => 'rodada-' + (j + 1))
    const skill = game.skill
    if (!skill || !rounds[0]) throw Error(key)
    return {
      sourceNamespace: ns,
      key,
      contentVersion: 3,
      content: {
        ...old.content,
        title: arquitetoTitle(title, tier === 'basico' ? undefined : tier),
        startingInstructions: rounds[0].prompt,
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
          'Peça uma previsão e mude uma condição por vez. Compare dois registros no caderno.',
          'Pergunte o que mudou e confira a resposta na tela.',
        ],
        professionalGuidance: [
          skill,
          'Observe como o estudante testa, compara e explica a mudança. Ele pode apontar, falar ou mostrar na tela.',
        ],
        variants: [
          {
            ...home,
            interactionPolicy: { mode: 'mastery' },
            title: 'Jogar',
            authorialContribution: 'Manipular os objetos, fazer escolhas e conferir o resultado.',
            supports: [
              'Demonstração em quatro quadros, leitura em voz alta e pistas.',
              'Caderno de investigação com duas tentativas para comparar.',
              'Toque como alternativa ao arraste.',
            ],
            steps: rounds.map((round, j) => {
              const scene = game.rounds[j]
              if (!scene) throw new Error(key)
              for (const line of [
                scene.q,
                scene.goal,
                scene.h,
                round.solution.explanation,
                round.solution.lesson,
              ])
                lines.add(line)
              if ('ask' in scene && scene.ask && scene.proof)
                for (const text of [scene.ask, ...scene.proof]) lines.add(text)
              if ('rows' in scene && scene.rows && scene.facts) {
                for (const text of scene.facts) lines.add(text)
                for (const [, title, desc] of scene.rows) lines.add(title + '. ' + desc)
              }
              if (round.solution.detail) lines.add(round.solution.detail)
              return {
                key: keys[j],
                title: advanced
                  ? ['Investigar', 'Comparar', 'Defender'][j]
                  : ['Explorar', 'Comparar', 'Argumentar'][j],
                learnerDocument: null,
                workspace: {
                  kind: 'interactive',
                  interaction: { version: 1, kind: 'faisca_game', ...round },
                },
                criterionKeys: [keys[j]],
                assets: [],
                learning: {
                  skillKey: skill,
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
      title: 'Educação financeira • Arquiteto • ' + label,
      description:
        '48 atividades para investigar escolhas financeiras. Três estrelas por atividade, com demonstrações, caderno e comparação de resultados.',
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
    path('../../educacao-financeira/vozes/arquiteto-' + tier + '.elevenlabs.txt'),
    [...lines].map((t) => '[warm, curious voice] ' + t).join('\n\n') + '\n',
  )
  console.log('Arquiteto · ' + label + ' · 48 atividades · 144 rodadas')
}
