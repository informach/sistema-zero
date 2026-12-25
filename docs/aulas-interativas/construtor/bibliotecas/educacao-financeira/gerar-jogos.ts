/* Da raiz, rode bun docs/aulas-interativas/construtor/bibliotecas/educacao-financeira/gerar-jogos.ts [--check]. */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  advancedCatalogue,
  constructorCatalogue,
  intermediateCatalogue,
} from '../../../../../packages/core/src/activity-games/catalog-construtor'
import basicDemos from '../../../../../packages/core/src/activity-games/construtor-demonstracoes.json'
import {
  advancedDemos,
  advancedGames,
  constructorGames,
  constructorTitle,
  intermediateDemos,
  intermediateGames,
} from '../../../../../packages/core/src/activity-games/construtor-financas'
import { FALAS_DOS_CASOS_PROPRIOS } from '../../../../../packages/core/src/activity-games/exemplos-financas'
import { INTERACTIVE_CRITERION_RULE_REF } from '../../../../../packages/core/src/activity-library/criteria'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { ActivityManifestSchema } from '../../../../../packages/core/src/activity-manifests'

// O que o Zappy diz na segunda pergunta de qualquer jogo. O resumo com ✓ sai da mesa da criança.
const FALAS_DA_SEGUNDA_PERGUNTA = [
  'Falta escolher uma resposta.',
  'Essa resposta você já testou. Escolha outra.',
  'Sobrou uma resposta. Leia por que ela combina com o caso.',
]

for (const tier of ['basico', 'intermediario', 'avancado'] as const) {
  const advanced = tier === 'avancado'
  const intermediate = tier !== 'basico'
  const games = advanced
    ? advancedCatalogue
    : intermediate
      ? intermediateCatalogue
      : constructorCatalogue
  const scenes = advanced ? advancedGames : intermediate ? intermediateGames : constructorGames
  const demos = advanced ? advancedDemos : intermediate ? intermediateDemos : basicDemos
  const slug = 'educacao-financeira-construtor-' + tier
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
    throw new Error('Faltam missões no mapa.')
  const ns = 'informach.educacao-financeira'
  const lines = new Set<string>()
  for (const line of Object.values(demos).flat()) lines.add(line)
  // Os casos próprios do Ver exemplo (bilhete de treino, bases, prazo, partes, recibos, menor saldo).
  for (const line of FALAS_DOS_CASOS_PROPRIOS) lines.add(line)
  if (intermediate) {
    for (const game of advanced ? advancedGames : intermediateGames) {
      for (const line of game.words) lines.add(line)
      for (const scene of game.rounds) {
        if ('lines' in scene && scene.lines) for (const l of scene.lines) lines.add(l)
        if ('speech' in scene && scene.speech) for (const l of scene.speech) lines.add(l)
      }
    }
    for (const line of [
      'Escolha uma atividade no mapa. Cada uma tem três estrelas. Você pode começar por qualquer uma.',
      ...FALAS_DA_SEGUNDA_PERGUNTA,
    ])
      lines.add(line)
  } else {
    for (const game of constructorGames) for (const line of game.words) lines.add(line)
    for (const line of [
      'Escolha uma atividade no mapa. Cada uma tem três estrelas. Você pode começar por qualquer uma.',
      'Debinha vai desenhar. Escolha o que ela precisa.',
      'No exemplo, o pão custa seis reais.',
      'No exemplo, teste quanto custam dois produtos.',
      'No exemplo, avance as duas contas e compare os ganhos.',
      'No exemplo, acompanhe os dias depois do crédito.',
      'No exemplo, pratique marcar e desmarcar opções.',
      ...FALAS_DA_SEGUNDA_PERGUNTA,
      'Primeiro troco certo. Agora monte com outras peças.',
    ])
      lines.add(line)
  }
  const activities = games.map(({ key, title, source: original, rounds }, i) => {
    const old = source[i],
      game = scenes[i]
    if (!old || !game || old.key !== key || old.content.title !== original)
      throw new Error('A origem mudou em ' + key)
    const home = old.content.variants[0]
    if (!home) throw new Error(key)
    const keys = rounds.map((_, j) => 'rodada-' + (j + 1))
    const skill = old.content.objectives[0]?.observableResult
    if (!skill || !rounds[0]) throw Error(key)
    return {
      sourceNamespace: ns,
      key,
      contentVersion: 3,
      content: {
        ...old.content,
        title: constructorTitle(title, tier),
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
          'Experimente o exemplo e devolva o controle à criança. Peça uma previsão antes de mudar uma escolha.',
          'Pergunte o que mudou e confira a resposta na mesa.',
        ],
        professionalGuidance: [
          skill,
          'Observe como a criança testa, compara e explica a mudança. Ela pode apontar, falar ou mostrar na tela.',
        ],
        variants: [
          {
            ...home,
            interactionPolicy: { mode: 'mastery' },
            title: 'Jogar',
            authorialContribution: 'Manipular os objetos, fazer escolhas e conferir o resultado.',
            supports: [
              'Demonstração passo a passo, leitura em voz alta e pistas.',
              intermediate
                ? 'Caderno de palavras e exemplo com narração opcional.'
                : 'Caderno de palavras.',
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
              if ('cue' in scene && scene.cue) lines.add(scene.cue).add('Ainda não. ' + scene.cue)
              if ('rows' in scene && scene.rows && scene.facts) {
                for (const text of scene.facts) lines.add(text)
                for (const [, title, desc] of scene.rows) lines.add(title + '. ' + desc)
              }
              if ('visual' in scene && scene.visual)
                for (const [k, values] of Object.entries(scene.visual)) {
                  if (['goods', 'items', 'facts'].includes(k) && Array.isArray(values))
                    for (const row of values)
                      if (Array.isArray(row) && typeof row[1] === 'string') lines.add(row[1])
                }
              return {
                key: keys[j],
                title: advanced
                  ? ['Montar', 'Investigar', 'Explicar'][j]
                  : ['Explorar', 'Comparar', 'Resolver'][j],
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
      title:
        'Educação financeira • Construtor • ' +
        (advanced ? 'Avançado' : intermediate ? 'Intermediário' : 'Básico'),
      description:
        '44 atividades para planejar, comparar e explicar decisões. Três estrelas por atividade, com exemplos, pistas e novas tentativas.',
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
    path('../../educacao-financeira/vozes/construtor-' + tier + '.elevenlabs.txt'),
    [...lines].map((s) => '[warm, playful voice] ' + s).join('\n\n') + '\n',
  )
  console.log('Construtor · ' + tier + ' · 44 atividades · 132 rodadas')
}
