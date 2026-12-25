/** bun docs/aulas-interativas/arquiteto/bibliotecas/computacao/basico.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  evidence,
  games,
} from '../../../../../packages/community-kids/public/computacao-arquiteto/basico/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'

const key = 'computacao-arquiteto-basico'
const sourceNamespace = 'informach.computacao'

const temas = [
  [
    'fila',
    'pc-algoritmos-sequencia',
    'Inserir, buscar e remover reservas de uma lista sem apagar homônimos e tratar a ausência em filas com ou sem registros.',
  ],
  [
    'cadastro',
    'pc-dados-organizados',
    'Classificar campos por tipo, preservar os zeros dos códigos e identificar valores incompatíveis na importação.',
  ],
  [
    'vagas',
    'pc-logica-decisoes',
    'Especificar entradas e retorno de uma função, prever seus resultados e corrigir a regra com um contraexemplo.',
  ],
  [
    'privacidade',
    'pc-dados-organizados',
    'Distinguir riscos de exposição dos dados e restringir as informações exibidas conforme a finalidade de cada equipe.',
  ],
  [
    'alerta',
    'pc-logica-decisoes',
    'Reconstruir um incidente fictício, diferenciar indícios de programa malicioso e engano por mensagem e buscar apoio em canal verificado.',
  ],
  [
    'debate',
    'pc-logica-decisoes',
    'Formular uma crítica respeitosa e negociar outra proposta diante de uma objeção, em uma conversa simulada.',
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
  switch (i) {
    case 0:
      if (!j)
        return choice('append', {
          front: 'Inserir no início',
          append: 'Acrescentar no fim e preservar as duas reservas',
          overwrite: 'Substituir a reserva de mesmo nome',
        })
      if (j === 1)
        return choice('code', {
          name: 'Buscar por nome',
          code: 'Percorrer, comparar o código e remover a reserva encontrada',
          order: 'Remover antes de verificar o código',
        })
      return choice('absent', {
        remove: 'Remover a primeira reserva',
        silent: 'Deixar uma busca sem resposta',
        absent: 'Informar ausência nos dois testes e manter a fila',
      })
    case 1:
      if (!j)
        return choice('typed', {
          typed: 'Código em texto, lugares inteiros e confirmação lógica',
          other: 'Atribuir outros tipos aos campos',
        })
      if (j === 1)
        return choice('places', {
          numeric: 'Converter o código em inteiro',
          codes: 'Somar códigos',
          places: 'Ler códigos como texto e somar os lugares',
        })
      return choice('review', {
        cell: 'Marcar outra célula',
        review: 'Separar a linha com Sim em lugares para revisão',
        change: 'Converter o valor ou apagar o registro',
      })
    case 2:
      if (!j)
        return choice('contract', {
          other: 'Trocar o tipo de uma entrada ou da saída',
          contract: 'Dois inteiros como entrada e um valor lógico como saída',
        })
      if (j === 1)
        return choice('fits', {
          fits: 'Aceitar até três e prever sim, sim e não',
          strict: 'Rejeitar o grupo de três',
          forecast: 'Prever outra sequência de resultados',
        })
      return choice('positive', {
        example: 'Escolher outro contraexemplo',
        positive: 'Testar zero e exigir um pedido maior que zero',
        bound: 'Aceitar zero ou rejeitar uma pessoa',
      })
    case 3:
      if (!j)
        return choice('gate', {
          extra: 'Exibir dados sem necessidade',
          missing: 'Omitir código ou turno',
          gate: 'Exibir apenas código e turno',
        })
      if (j === 1)
        return choice('risks', {
          risks: 'Relacionar apelido a identificação, endereço a localização e alergia a saúde',
          other: 'Trocar uma ou mais categorias',
        })
      return choice('limited', {
        open: 'Abrir a ficha para a comissão',
        limited: 'Restringir a ficha à saúde e mostrar código e turno na portaria',
        expose: 'Exibir alergia na portaria',
      })
    case 4:
      if (!j)
        return {
          ...common,
          kind: 'ordering',
          config: {
            steps: [
              { id: 'open', label: 'A equipe abriu o anexo' },
              { id: 'alert', label: 'O sistema alertou sobre um programa' },
              { id: 'invite', label: 'Chegou um convite falso' },
            ],
          },
          solution: { mode: 'exact', order: ['invite', 'open', 'alert'], explanation },
        }
      if (j === 1)
        return choice('cases', {
          other: 'Trocar o nome de um ou mais ataques',
          cases: 'Sequestro de arquivos em A, programa espião em B e excesso de pedidos em C',
        })
      return choice('official', {
        test: 'Abrir o convite',
        reply: 'Responder ao perfil',
        official: 'Interromper a interação e procurar o canal oficial da escola',
      })
    case 5:
      if (!j)
        return choice('fact', {
          attack: 'Julgar a comissão',
          fact: 'Explicar a sobreposição das oficinas',
          expose: 'Expor uma conversa privada',
        })
      if (j === 1)
        return choice('proposal', {
          proposal: 'Identificar o conflito e propor luz às 15h',
          attack: 'Reclamar sem dizer qual é o problema',
          expose: 'Propor um horário que mantém as oficinas juntas',
        })
      return choice('before', {
        dismiss: 'Prometer pressa em vez de reservar o tempo de embarque',
        late: 'Terminar depois do ônibus',
        before: 'Acolher a objeção e propor luz das 13h às 14h',
        tight: 'Terminar às 16h sem tempo para embarcar',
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
    title: 'Computação • Arquiteto • Básico',
    description:
      'Festival em Código para 13 e 14 anos. Programe reservas, teste regras, proteja os dados da turma e negocie horários.',
    curriculumFramework: 'BNCC',
    learner: libraryLearnerName(key),
  },
  activities: games.map((game, i) => {
    const [slug, primaryArea, goal] = temas[i]!
    const steps = game.rounds.map((row) => row[0]!)
    const criteria = steps.map((_, j) => 'rodada-' + (j + 1))
    const ask = game.ask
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
          ageBand: 'arquiteto',
          levels: { from: 8, to: 9 },
          suggestedAges: { from: 13, to: 14 },
          primaryArea,
          secondaryAreas: [],
          learningArea: 'computacao',
          pedagogicalClassifications: [
            {
              ageBand: 'arquiteto',
              topic: 'Computação',
              difficulty: { from: 'basic', to: 'basic' },
              status: 'reviewed',
              rationale: game.adult,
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
            title: 'Explorar o Festival em Código',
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
