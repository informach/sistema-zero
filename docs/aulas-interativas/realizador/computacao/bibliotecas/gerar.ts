import { randomUUID } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import avancado from '../../../../../packages/community-kids/public/computacao-realizador/avancado/roteiro.json'
import basico from '../../../../../packages/community-kids/public/computacao-realizador/basico/roteiro.json'
import intermediario from '../../../../../packages/community-kids/public/computacao-realizador/intermediario/roteiro.json'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'

const sourceNamespace = 'informach.computacao'
const levels = { basico, intermediario, avancado }
function interactions(g: (typeof basico.games)[number]) {
  const choices = g.choices.map((label, i) => ({ label, id: 'c' + i }))
  return [
    {
      version: 1,
      kind: 'ordering',
      prompt: g.context + ' Organize as ações em ordem de execução.',
      hints: [g.hint],
      config: { steps: g.order.map((label, i) => ({ label, id: 's' + i })) },
      solution: {
        mode: 'exact',
        order: g.sequence.map((i) => 's' + i),
        explanation: g.sequence.map((i) => g.order[i]).join(' → '),
      },
    },
    {
      version: 1,
      kind: 'numeric',
      prompt: g.prompt,
      hints: [g.formula],
      config: { answerLabel: g.param, acceptedForms: ['integer'] },
      solution: {
        value: g.target,
        tolerance: 0,
        misreads: [],
        explanation: g.param + ' = ' + g.target + '. ' + g.formula,
      },
    },
    {
      version: 1,
      kind: 'choice',
      prompt: g.transfer,
      hints: ['Compare a nova condição com o teste anterior. ' + g.formula],
      config: { choices },
      solution: {
        answerId: 'c' + g.correct,
        explanation: g.why,
        feedbackByChoiceId: Object.fromEntries(
          choices
            .filter((_, i) => i !== g.correct)
            .map((c) => [c.id, 'Confira as consequências dessa escolha. ' + g.formula]),
        ),
      },
    },
  ]
}
for (const [nivel, lib] of Object.entries(levels)) {
  const key = 'computacao-realizador-' + nivel
  const diff = { basico: 'basic', intermediario: 'intermediate', avancado: 'advanced' }[nivel]
  const games = lib.games
  const evidence = games.map((g) => [
    'Ordenar as ações de ' + g.title + ' e justificar a dependência.',
    g.prompt,
    'Justificar uma decisão no novo cenário. ' + g.transfer,
  ])
  const manifest = ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace,
    key,
    contentVersion: 1,
    library: {
      slug: key,
      title: 'Computação • Realizador • ' + lib.level,
      description: lib.title + '. ' + lib.goal,
      curriculumFramework: 'BNCC',
    },
    activities: games.map((game, i) => {
      const slug = game.slug,
        goal = game.context,
        primaryArea = ['01', '02', '03', '04', '05', '16'].includes(game.bncc[0]!.slice(-2))
          ? 'pc-algoritmos-sequencia'
          : ['10', '11', '12', '13', '14'].includes(game.bncc[0]!.slice(-2))
            ? 'pc-dados-organizados'
            : ['07', '08'].includes(game.bncc[0]!.slice(-2))
              ? 'pc-codigos-maquinas'
              : 'pc-logica-decisoes'
      const steps = ['Planejar', 'Simular', 'Decidir']
      const criteria = steps.map((_, j) => 'rodada-' + (j + 1))
      const ask = 'Que mudança faria você rever sua decisão?'
      return {
        sourceNamespace,
        key: key + '-' + slug,
        contentVersion: 1,
        content: {
          title: game.title,
          description: goal,
          objectives: [{ key: 'jogar', observableResult: goal, criterionKeys: criteria }],
          criteria: steps.map((_, j) => ({
            key: criteria[j],
            statement: evidence[i]![j],
            verification: 'interactive_check',
            scope: 'creator_action',
            requiresAuthorialChange: false,
            ruleRef: 'interactive-response-v1',
          })),
          skillsPracticed: ['planejar', 'testar'],
          curricularReferences: game.bncc.map((code) => ({
            framework: 'BNCC',
            code,
            sourceDocument:
              'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf',
            practice: 'playing',
          })),
          startingInstructions: goal,
          playtestProcedure: [],
          homeGuide: null,
          professionalGuide: null,
          homeGuidance: [game.why, ask],
          professionalGuidance: [goal, game.why, ask],
          record: {
            ageBand: 'realizador',
            levels: { from: 0, to: 12 },
            suggestedAges: null,
            primaryArea,
            secondaryAreas: [],
            learningArea: 'computacao',
            pedagogicalClassifications: [
              {
                ageBand: 'realizador',
                topic: 'Computação',
                difficulty: { from: diff, to: diff },
                status: 'reviewed',
                rationale: game.why,
                objective: goal,
                prerequisites: [
                  'Interpretar tabelas, comparar quantidades e acompanhar uma sequência de ações.',
                ],
                supports: ['Figuras, instruções faladas e dicas para testar outra vez.'],
                rubricVersion: 1,
              },
            ],
          },
          variants: [
            {
              key: 'jogar',
              title: 'Explorar · ' + lib.title,
              modality: 'interactive',
              interactionPolicy: { mode: 'mastery' },
              audience: 'home',
              devices: ['desktop', 'tablet', 'phone'],
              format: 'solve',
              authorialContribution:
                'Experimentar uma escolha, observar o efeito e revisar a solução.',
              requiredChanges: [],
              baseline: null,
              solution: null,
              estimatedMinutes: 6,
              prerequisites: [],
              supports: ['Figuras e voz do Zappy.'],
              alternatives: ['Usar o teclado e explicar a solução em voz alta.'],
              steps: interactions(game).map((interaction, j) => ({
                key: criteria[j],
                title: steps[j],
                learnerDocument: null,
                workspace: { kind: 'interactive', interaction },
                criterionKeys: [criteria[j]],
                assets: [],
              })),
            },
          ],
        },
      }
    }),
  })
  if (manifest.kind !== 'library') throw Error()
  for (const item of manifest.activities) {
    const { issues } = diagnoseActivityDraft(
      materializeActivityManifestContent(item.content, () => randomUUID()),
      manifest.library,
    )
    if (issues.length) throw Error(JSON.stringify(issues))
  }
  function save(name: string, value: unknown) {
    const path = join(import.meta.dir, name + '.json')
    const biome = join(import.meta.dir, '../../../../../node_modules/@biomejs/biome/bin/biome')
    const result = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', path], {
      stdin: new TextEncoder().encode(JSON.stringify(value)),
    })
    if (result.exitCode !== 0) throw Error(new TextDecoder().decode(result.stderr))
    const formatted = new TextDecoder().decode(result.stdout)
    if (process.argv.includes('--check')) {
      if (readFileSync(path, 'utf8') !== formatted) throw Error('Manifesto desatualizado: ' + name)
    } else writeFileSync(path, formatted)
  }

  save(nivel, manifest)
  save('mapa-' + nivel, {
    biblioteca: key,
    versao: 1,
    paradas: games.map((g, i) => ({
      atividade: manifest.activities[i]!.key,
      titulo: g.title,
      bncc: g.bncc,
      evidencias: evidence[i],
    })),
  })
}
