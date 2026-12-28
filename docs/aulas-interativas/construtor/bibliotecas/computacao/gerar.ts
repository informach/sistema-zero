/** bun docs/aulas-interativas/construtor/bibliotecas/computacao/gerar.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  asks,
  evidence,
  games,
} from '../../../../../packages/community-kids/public/computacao-construtor/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'

const key = 'computacao-construtor-basico'
const sourceNamespace = 'informach.computacao'

const temas = [
  [
    'planta',
    'pc-dados-organizados',
    'Localizar uma banca pela linha e coluna e atualizar a ficha certa depois da mudança.',
  ],
  [
    'fila',
    'pc-dados-organizados',
    'Inserir, remover e reordenar materiais sem perder outros itens da fila.',
  ],
  [
    'pecas',
    'pc-codigos-maquinas',
    'Relacionar captura, processamento, armazenamento e exibição às peças da cabine.',
  ],
  [
    'teste',
    'pc-codigos-maquinas',
    'Prever e testar como uma falha altera a exibição e o armazenamento da imagem.',
  ],
  [
    'fontes',
    'pc-logica-decisoes',
    'Localizar autor e data, comparar evidências e buscar uma fonte independente.',
  ],
  [
    'guia',
    'pc-algoritmos-sequencia',
    'Compor instruções ilustradas para usar a cabine e revisar o guia para incluir o salvamento.',
  ],
] as const
function interaction(i: number, j: number, row: string[]) {
  const [title, prompt, hint, explanation] = row
  const common = { version: 1, prompt: title + ' ' + prompt, hints: [hint] }
  function choice(goal: string, labels: Record<string, string>, question = common.prompt) {
    const choices = Object.entries(labels).map(([id, label]) => ({ id, label }))
    return {
      ...common,
      prompt: question,
      kind: 'choice',
      config: { choices },
      solution: {
        answerId: goal,
        explanation,
        feedbackByChoiceId: Object.fromEntries(
          choices.filter((o) => o.id !== goal).map((o) => [o.id, hint]),
        ),
      },
    }
  }
  const order = (labels: Record<string, string>, solution: object, question = common.prompt) => ({
    ...common,
    kind: 'ordering',
    prompt: question,
    config: { steps: Object.entries(labels).map(([id, label]) => ({ id, label })) },
    solution: { ...solution, explanation },
  })
  const exact = (labels: Record<string, string>, sequence: string[]) =>
    order(labels, { mode: 'exact', order: sequence })

  const camera = 'Câmera',
    monitor = 'Monitor',
    cpu = 'Processador',
    disk = 'Disco'
  const paper = 'Papel',
    tape = 'Fita',
    ink = 'Tinta',
    pencils = 'Lápis'
  switch (i) {
    case 0:
      if (!j)
        return choice('cell-6', {
          'cell-9': 'Livros L1',
          'cell-3': 'Flores V1',
          'cell-6': 'Frutas F1',
        })
      if (j === 1)
        return choice('row4-col3', {
          'row3-col4': 'Linha 3, coluna 4',
          'row4-col3': 'Linha 4, coluna 3',
          'row1-col2': 'Linha 1, coluna 2',
        })
      return choice('cell9-row3-col2', {
        'cell9-row3-col2': 'F2 na casa (3, 2) e ficha (3, 2)',
        'cell9-row1-col2': 'F2 na casa (3, 2) e ficha antiga',
        'cell6-row2-col3': 'F2 na casa (2, 3) e ficha (2, 3)',
      })
    case 1:
      if (!j) return exact({ tape, pencils, paper, ink }, ['paper', 'tape', 'ink', 'pencils'])
      if (j === 1) return exact({ pencils, ink, paper }, ['paper', 'pencils', 'ink'])
      return exact({ tape, pencils, paper, ink }, ['ink', 'paper', 'pencils', 'tape'])
    case 2:
      if (!j) return exact({ monitor, camera }, ['camera', 'monitor'])
      if (j === 1) return exact({ disk, cpu }, ['cpu', 'disk'])
      return exact({ disk, monitor, camera, cpu }, ['camera', 'cpu', 'disk', 'monitor'])
    case 3:
      if (!j) return exact({ cpu, monitor, camera }, ['camera', 'cpu', 'monitor'])
      return choice(
        j === 1 ? 'disk-1' : 'cpu-2',
        Object.fromEntries(
          [
            'Aparece e fica salva',
            'Aparece sem salvar',
            'Não aparece nem fica salva',
            'Só fica salva',
          ].map((v, k) => [(j === 1 ? 'disk-' : 'cpu-') + k, v]),
        ),
      )
    case 4:
      if (!j)
        return choice('proof01', {
          proof02: 'Autoria e curtidas',
          proof01: 'Autoria e data',
          proof12: 'Data e curtidas',
        })
      if (j === 1)
        return choice('source0', { source1: 'Mural da feira', source0: 'Diário da horta' })
      return choice('source1-why0', {
        'source0-why1': 'Blog da vila para conferir a repetição',
        'source1-why1': 'Turma do Ipê para conferir a repetição',
        'source1-why0': 'Turma do Ipê para comparar outro plantio',
        'source0-why0': 'Blog da vila para comparar outro plantio',
      })
    case 5:
      if (!j)
        return exact(
          { show: 'Veja a foto na tela', look: 'Olhe para a câmera', click: 'Toque em Fotografar' },
          ['look', 'click', 'show'],
        )
      if (j === 1)
        return exact({ monitor, button: 'Botão', camera }, ['camera', 'button', 'monitor'])
      return choice('line3-disk', {
        'line4-disk': 'Fechar sem guardar e disco',
        'line3-camera': 'Guardar e câmera',
        'line3-disk': 'Guardar e disco',
      })
    default:
      throw Error('Atividade sem interação')
  }
}
const manifest = ActivityManifestSchema.parse({
  schemaVersion: 1,
  kind: 'library',
  sourceNamespace,
  key,
  contentVersion: 1,
  library: {
    slug: key,
    title: 'Computação · Construtor · Básico',
    description:
      'Feira das Invenções para 9 e 10 anos. Organize as bancas, teste uma cabine de fotos, compare fontes e monte um manual ilustrado.',
    curriculumFramework: 'BNCC',
    learner: libraryLearnerName(key),
  },
  activities: games.map((game, i) => {
    const [slug, primaryArea, goal] = temas[i]!
    const steps = game.rounds.map((row) => row[0]!)
    const criteria = steps.map((_, j) => 'rodada-' + (j + 1))
    const ask = asks[i]!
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
        curricularReferences: game.bncc.split(' · ').map((code) => ({
          framework: 'BNCC',
          code,
          sourceDocument:
            'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf',
          practice: 'playing',
        })),
        startingInstructions: game.rounds[0]![1],
        playtestProcedure: [],
        homeGuide: null,
        professionalGuide: null,
        homeGuidance: [game.adult, ask],
        professionalGuidance: [goal, game.adult, ask],
        record: {
          ageBand: 'construtor',
          levels: { from: 3, to: 5 },
          suggestedAges: { from: 9, to: 10 },
          primaryArea,
          secondaryAreas: [],
          learningArea: 'computacao',
          pedagogicalClassifications: [
            {
              ageBand: 'construtor',
              topic: 'Computação',
              difficulty: { from: 'basic', to: 'basic' },
              status: 'reviewed',
              rationale: game.adult,
              objective: goal,
              prerequisites: [
                'Ler instruções curtas com apoio da narração e reconhecer os números de 1 a 4.',
              ],
              supports: ['Figuras, instruções faladas e dicas para testar outra vez.'],
              rubricVersion: 1,
            },
          ],
        },
        variants: [
          {
            key: 'jogar',
            title: 'Explorar a feira',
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
            alternatives: ['Usar os controles da tela para fazer uma escolha por vez.'],
            steps: game.rounds.map((row, j) => ({
              key: criteria[j],
              title: steps[j],
              learnerDocument: null,
              workspace: { kind: 'interactive', interaction: interaction(i, j, row) },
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
    materializeActivityManifestContent(item.content, randomUUID),
    manifest.library,
  )
  if (issues.length) throw Error(JSON.stringify(issues))
}
function save(name: string, value: unknown) {
  writeFileSync(join(import.meta.dir, name + '.json'), JSON.stringify(value, null, 2) + '\n')
}
save('basico', manifest)
save('mapa-basico', {
  biblioteca: key,
  versao: 1,
  paradas: games.map((game, i) => ({
    numero: i + 1,
    atividade: manifest.activities[i]?.key,
    titulo: game.title,
    bncc: game.bncc.split(' · '),
    rodadas: game.rounds.map((row) => row[0]),
    evidencias: evidence[i],
  })),
})
