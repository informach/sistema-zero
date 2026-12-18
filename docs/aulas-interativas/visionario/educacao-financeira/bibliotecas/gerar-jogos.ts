/* Da raiz, rode bun docs/aulas-interativas/visionario/educacao-financeira/bibliotecas/gerar-jogos.ts [--check]. */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  visionarioGames,
  visionarioIntermediateGames,
  visionarioTitle,
} from '../../../../../packages/core/src/activity-games/arquiteto-financas'
import {
  visionarioCatalogue,
  visionarioIntermediateCatalogue,
} from '../../../../../packages/core/src/activity-games/catalog-visionario'
import { INTERACTIVE_CRITERION_RULE_REF } from '../../../../../packages/core/src/activity-library/criteria'
import { ActivityManifestSchema } from '../../../../../packages/core/src/activity-manifests'
import practice from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/visionario-pratica.json'

for (const tier of ['basico', 'intermediario'] as const) {
  const mid = tier === 'intermediario',
    label = mid ? 'Intermediário' : 'Básico',
    games = mid ? visionarioIntermediateCatalogue : visionarioCatalogue,
    scenes = mid ? visionarioIntermediateGames : visionarioGames
  const slug = 'educacao-financeira-visionario-' + tier
  const path = (name: string) => fileURLToPath(new URL('../' + name, import.meta.url))
  const source = ['01', '02'].flatMap((part) => {
    const manifest = ActivityManifestSchema.parse(
      JSON.parse(readFileSync(path(`nativo/${slug}-parte-${part}.biblioteca.json`), 'utf8')),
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
    ...(mid
      ? [
          'Planeje a feira. Mude a tiragem, o preço e a procura. Confira quanto é preciso pagar antes de vender. Guarde duas propostas diferentes.',
          'Compare as propostas. Simule uma queda na procura. Confira a sobra de livros, a margem e o resultado de cada plano.',
          'Escolha uma proposta. Defenda sua decisão com um número e explique quando mudaria de plano. O texto fica no seu navegador.',
          'A partir de sessenta exemplares, o desconto vale para todo o pedido. O custo de preparação é cobrado uma vez.',
          'Use os dados do caso. Mude apenas uma condição e registre o resultado para comparar.',
          'Explique qual dado sustenta sua escolha e o que faria você rever a decisão.',
          'Compare as duas propostas. Mude a procura uma pessoa por vez. Descubra quando cada proposta deixa de atingir a meta.',
          'Mude a condição e confira se a conclusão continua válida.',
          'Teste as duas opções de cada ficha. Registre a evidência que sustenta sua decisão.',
          'Confira a decisão, a evidência e o que faria você mudar de ideia.',
          'O que Bia aceita',
          'Só dinheiro',
          'O jogo',
          'Como obter o livro',
          'Troca direta',
          'Vender e pagar',
          'Momento do saque',
          'Antes',
          'Depois',
          'Saldo que completa o ciclo',
          'Escolha uma alternativa antes de conferir.',
          'Retome a decisão e explique qual dado mudou a sua resposta.',
          'O que mudou neste passo?',
        ]
      : [
          'Mude apenas um valor. Guarde dois resultados para compará-los no caderno.',
          'Compare as duas fontes. Qual delas ajuda a responder à pergunta?',
          'Guarde dois cenários com valores diferentes. Confira o saldo depois de pagar o espaço, a divulgação e o custo por pessoa. A meta é guardar pelo menos cem reais com ingresso de até doze reais.',
          'Compare o saldo dos dois cenários. Mude a queda de público e observe se a meta continua ao alcance.',
          'Escolha um cenário e explique a decisão para a equipe. Use o saldo e o risco de queda de público como evidências.',
        ]),
    'Use o resultado do teste para decidir.',
    'Agora, teste sua conclusão com uma mudança.',
    'Você usou o resultado para decidir.',
  ])
    lines.add(line)
  if (mid)
    for (const item of practice)
      for (const t of [item.ask, ...item.opts, item.h, ...(item.sources || [])]) lines.add(t)
  for (const game of scenes) {
    if (game.sources) for (const t of game.sources) lines.add(t)
    for (const word of game.words) lines.add(word)
    for (const scene of game.rounds) {
      if (scene.training) lines.add(scene.training.q)
      if ('lines' in scene && scene.lines) for (const t of scene.lines) lines.add(t)
      for (const t of scene.speech) lines.add(t)
      if ('forecast' in scene && scene.forecast) for (const t of scene.forecast) lines.add(t)
      if (mid && scene.cue) lines.add(scene.cue)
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
        description: skill,
        title: visionarioTitle(title, mid ? tier : undefined),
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
          'Que dado sustenta a decisão? Em que condições a recomendação mudaria?',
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
              'Simulação ou comparação de fontes na terceira estrela.',
              mid
                ? 'Projeto da feira de livros com duas propostas e um parecer.'
                : 'Projeto do festival com dois cenários e parecer para a escola.',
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
                title: ['Explorar', 'Comparar', 'Argumentar'][j],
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
      title: 'Educação financeira • Visionário • ' + label,
      description:
        '48 atividades para investigar escolhas financeiras. Três estrelas por atividade, com demonstrações, caderno e comparação de resultados.',
      curriculumFramework: null,
    },
    activities,
  })
  const target = path('nativo/' + slug + '-jogos-03.biblioteca.json')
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
    path('vozes/visionario-' + tier + '.elevenlabs.txt'),
    [...lines].map((t) => '[warm, curious voice] ' + t).join('\n\n') + '\n',
  )
  console.log('Visionário · ' + label + ' · 48 atividades · 144 rodadas')
}
