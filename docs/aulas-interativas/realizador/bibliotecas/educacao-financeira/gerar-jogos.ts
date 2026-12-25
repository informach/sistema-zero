/* Da raiz, rode bun docs/aulas-interativas/realizador/bibliotecas/educacao-financeira/gerar-jogos.ts [--check]. */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  realizadorAdvancedGames,
  realizadorGames,
  realizadorIntermediateGames,
  realizadorTitle,
} from '../../../../../packages/core/src/activity-games/arquiteto-financas'
import {
  realizadorAdvancedCatalogue,
  realizadorCatalogue,
  realizadorIntermediateCatalogue,
} from '../../../../../packages/core/src/activity-games/catalog-realizador'
import { INTERACTIVE_CRITERION_RULE_REF } from '../../../../../packages/core/src/activity-library/criteria'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { ActivityManifestSchema } from '../../../../../packages/core/src/activity-manifests'
import advancedPractice from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/realizador-avancado-pratica.json'
// A prova da 3ª rodada do básico usa os casos próprios do Realizador (revisão de 22/12/2026).
import {
  FONTES_R,
  PRATICA_R,
  TESTES_R,
} from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/realizador-casos.js'
import cases from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/realizador-intermediario-cenarios.json'
import topics from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/realizador-intermediario-pratica.json'
import practice from '../../../../../packages/member-shell/src/components/activity-library/games/construtor-financeira/realizador-pratica.json'

for (const tier of ['basico', 'intermediario', 'avancado'] as const) {
  const advanced = tier === 'avancado',
    mid = tier === 'intermediario',
    label = advanced ? 'Avançado' : mid ? 'Intermediário' : 'Básico',
    games = advanced
      ? realizadorAdvancedCatalogue
      : mid
        ? realizadorIntermediateCatalogue
        : realizadorCatalogue,
    scenes = advanced
      ? realizadorAdvancedGames
      : mid
        ? realizadorIntermediateGames
        : realizadorGames
  const slug = 'educacao-financeira-realizador-' + tier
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
  if (advanced) {
    const { nativeRI, quizVA, filmLines } = advancedPractice
    if (nativeRI.length !== 48 || nativeRI.flat().length !== 84 || quizVA.length !== 48)
      throw Error('Banco do avançado incompleto')
    for (const task of nativeRI.flat()) {
      for (const line of [task.q, ...task.opts, task.why, ...task.rubric]) lines.add(line)
      if (typeof task.a === 'string') lines.add(task.a)
    }
    for (const text of [
      ...quizVA.flat(),
      ...filmLines,
      ...[
        'Notas de R$ 10',
        'Diferença ao receber R$ 50',
        'R$ 50 recebidos menos o valor das notas entregues.',
        'Estojos necessários',
        'Economia do conjunto',
        'Compare o conjunto de R$ 105 com uma mochila de R$ 90 e só os estojos necessários. Valor negativo indica gasto extra.',
        'Entrada extra',
        'Saldo final',
        'Caixa mais entrada, menos compromisso e compra.',
        'Peças necessárias',
        'Economia com o pacote',
        'Preço das peças avulsas menos R$ 79. Valor negativo indica gasto extra.',
        'Aporte por rodada',
        'Após quatro rodadas',
        'Some R$ 20 a quatro aportes iguais. Busque o mínimo para R$ 135.',
        'Fração de B',
        'Peças de B',
        'O grupo A separou 60 peças. O grupo B tem 240 peças.',
        'Desconto',
        'Preço após desconto',
        'A alta leva a R$ 240. O desconto atua sobre essa nova base.',
        'Meses',
        'Juros simples, saldo',
        'O capital de R$ 200 rende R$ 20 por mês.',
        'Meses',
        'Juros compostos, saldo',
        'A cada mês multiplique o saldo anterior por 1,10.',
        'Entrada hoje',
        'Após pagamento e reserva',
        'Dos R$ 300 mais a entrada, retire a compra e a reserva.',
        'Inflação',
        'Ganho real',
        'Divida R$ 112 pelo novo preço de uma cesta de R$ 100. Compare a razão com 1.',
        'Mudança do volume',
        'Receita',
        'A receita de R$ 1.000 já subiu 20% pelo preço. Aplique a variação do volume.',
        'Referência',
        'Taxa neste cenário',
        'Neste modelo de um período, 110% da referência equivale a 1,1 vez a taxa.',
        'Segundo crédito',
        'Dentro do limite',
        'Mesmo titular e grupo. Some ao crédito de R$ 180 mil e limite a R$ 250 mil.',
        'Venda',
        'Resultado total',
        'Some o repasse de R$ 8 ao preço de venda e retire o custo de R$ 100.',
        'Tarifa adicional',
        'Ganho real',
        'A tarifa reduz o saldo de R$ 112. A cesta custa R$ 106.',
        'Pagamento em um mês',
        'Diferença na data futura',
        'Hoje são R$ 100. Em um mês a 10%, equivalem a R$ 110. Compare na mesma data.',
        'CDI suposto',
        'Ganho bruto simulado',
        'Capital de R$ 1.000 vezes 110% da taxa do cenário.',
        'Aporte',
        'Rendimento',
        'Diferença entre os saldos de R$ 135 e R$ 100 menos o dinheiro novo.',
        'Agrupamento',
        'Dentro dos limites',
        'Dois saldos de R$ 180 mil. Cada grupo independente admite até R$ 250 mil nas condições informadas.',
        'Meses',
        'Taxa acumulada',
        'O fator mensal 1,005 se repete. Arredonde só no fim.',
        'Histórico na janela',
        'Pagamento possível',
        'Use o menor valor entre R$ 250 mil e a margem global restante.',
        'Meses',
        'Aporte mínimo',
        'Divida os R$ 1.600 que faltam pelos meses. Se preciso, arredonde para cima ao centavo.',
        'Meses',
        'Compostos menos simples',
        'Compare R$ 1.500 sob os dois regimes à taxa de 1,5% ao mês.',
        'Peso de A',
        'Variação da cesta',
        'A sobe 15% e B cai 10%. O peso de B é o que falta para 100%.',
        'Mês de liberação',
        'Disponibilidade',
        'O recurso precisa estar liberado até o mês 9.',
        'Frete de B',
        'Pedido B',
        'B precisa de três pacotes a R$ 16 e um frete. A custa R$ 64.',
        'Segunda queda',
        'Retorno acumulado',
        'Aplique a queda depois da alta de 15%. Subtraia 1 do fator acumulado.',
      ],
      'Qual evidência ajuda a responder?',
      'Escolha uma fonte para conferir a mudança.',
      'Registre a referência. Depois, mude a condição e registre o novo resultado.',
      'No mapa, escolha uma atividade, um objetivo ou a revisão. Você também pode abrir seu projeto.',
      'Escolha uma situação do seu dia a dia. Cada percurso sugere quatro atividades. Você pode começar por qualquer uma.',
      'Registre a referência e a mudança antes de concluir.',
      'Agora escolha a conclusão que os dados sustentam.',
      'Você usou o resultado para decidir.',
      'Use o resultado do teste para decidir.',
      'Agora, teste sua conclusão com uma mudança.',
    ])
      if (typeof text === 'string' && text) lines.add(text)
  } else if (mid) {
    if (topics.length !== 48 || topics.flat().length !== 84 || cases.length !== 48)
      throw Error('Prática incompleta')
    for (const row of topics)
      for (const task of row) {
        for (const line of [task.q, ...task.opts, task.why, ...task.rubric]) lines.add(line)
        if (typeof task.a === 'string') lines.add(task.a)
      }
    for (const item of cases)
      for (const t of [item.ask, ...item.opts, item.h, ...(item.sources ?? [])]) lines.add(t)
    for (const line of [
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
      'Escolha uma situação do seu dia a dia. Cada percurso sugere quatro atividades. Você pode começar por qualquer uma.',
      'No mapa, escolha uma atividade, um objetivo ou a revisão. Você também pode abrir seu projeto.',
      'Registre duas condições diferentes. Compare os resultados antes de justificar.',
      'Agora escolha a conclusão que os dados sustentam.',
      'Você usou o resultado para decidir.',
      'Use o resultado do teste para decidir.',
      'Agora, teste sua conclusão com uma mudança.',
    ])
      lines.add(line)
  } else
    for (const line of [
      ...practice.quizVA.flat().filter((t): t is string => typeof t === 'string'),
      ...practice.quizHint,
      ...practice.planRead,
      ...Object.values(PRATICA_R).map((t) => String(t[1])),
      ...Object.values(FONTES_R).flat().map(String),
      ...Object.values(TESTES_R).map((t) => String(t[6])),
      'Escolha uma situação do seu dia a dia. Cada percurso sugere quatro atividades. Você pode começar por qualquer uma.',
      'Compare o resultado com e sem o pagamento extra neste mês. Os planos originais continuam guardados.',
      'Duas frases conferidas. Falta registrar a evidência.',
      'Evidência registrada. Agora escolha sua conclusão.',
      'Escolha o documento que responde à pergunta e registre a fonte.',
      'Guarde o resultado do teste no caderno. Depois, justifique a decisão.',
      'Use o resultado do teste para decidir.',
      'Agora, teste sua conclusão com uma mudança.',
      'Você usou o resultado para decidir.',
    ])
      lines.add(line)
  for (const game of scenes) {
    if (game.sources) for (const t of game.sources) lines.add(t)
    for (const word of game.words) lines.add(word)
    for (const scene of game.rounds) {
      if ((advanced || mid) && scene.cue) lines.add(scene.cue)
      if (scene.training) lines.add(scene.training.q)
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
    'Escolha uma atividade ou um objetivo. Você pode retomar o percurso, revisar ou montar um projeto.',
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
        title: realizadorTitle(title, tier === 'basico' ? undefined : tier),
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
              advanced
                ? 'Mostra de cinema com dois planos, gráfico de sensibilidade, fluxo de caixa e parecer. Prática por tema, revisão e 48 novos casos.'
                : mid
                  ? 'Feira do bairro com duas propostas, gráfico de saldos e parecer. Prática por tema e revisão de 20 questões.'
                  : 'Projeto de orçamento com dois planos, simulação de atraso e justificativa. Revisão livre de 20 questões.',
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
                title: (advanced
                  ? ['Investigar', 'Comparar', 'Defender']
                  : ['Explorar', 'Comparar', 'Argumentar'])[j],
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
      title: 'Educação financeira • Realizador • ' + label,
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
    path('../../educacao-financeira/vozes/realizador-' + tier + '.elevenlabs.txt'),
    [...lines].map((t) => '[warm, curious voice] ' + t).join('\n\n') + '\n',
  )
  console.log('Realizador · ' + label + ' · 48 atividades · 144 rodadas')
}
