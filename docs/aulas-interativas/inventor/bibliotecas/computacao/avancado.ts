/** bun docs/aulas-interativas/inventor/bibliotecas/computacao/avancado.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  evidence,
  games,
} from '../../../../../packages/community-kids/public/computacao-inventor/avancado/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'
import { respostasDaRodada } from './rodadas'

const key = 'computacao-inventor-avancado'
const sourceNamespace = 'informach.computacao'

const temas = [
  [
    'chuva',
    'pc-algoritmos-sequencia',
    'Decompor a chuva em rotinas, integrá-las e reutilizar o programa com diferentes intervalos sem misturar as cenas.',
  ],
  [
    'sensor',
    'pc-dados-organizados',
    'Representar os canteiros por fichas, programar a rega e testar o efeito de combinar a umidade com a chuva.',
  ],
  [
    'mensagem',
    'pc-codigos-maquinas',
    'Aplicar regras de identificação, ordem, reenvio e confirmação para que uma mensagem produza apenas uma rega.',
  ],
  [
    'aparelho',
    'pc-logica-decisoes',
    'Reconstruir o caminho de produção do sensor e comparar vida útil, descarte e segurança em decisões de consumo.',
  ],
  [
    'destino',
    'pc-logica-decisoes',
    'Distinguir reúso e coleta, comparar pontos simulados e avaliar as fontes e os riscos ambientais.',
  ],
  [
    'boletim',
    'pc-dados-organizados',
    'Criar e documentar um boletim multimídia com fonte e descrição, publicar no mural local e preparar a circulação autorizada.',
  ],
  [
    'rotina',
    'pc-decomposicao-reuso',
    'Criar uma rotina, usar a mesma rotina em várias casas e mudar todas as janelas num lugar só, com o tamanho como valor recebido.',
  ],
  [
    'termometro',
    'pc-dados-organizados',
    'Guardar as temperaturas da semana numa lista, programar a média e escolher a regra que liga o aviso de calor.',
  ],
  [
    'senha',
    'pc-logica-decisoes',
    'Reconhecer senhas fáceis de adivinhar, trocar as senhas iguais depois de um vazamento e verificar um programa recebido antes de abrir.',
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
  const nova = respostasDaRodada(games[i]!, j)
  if (nova) return choice(nova.certa, nova.opcoes)
  switch (i) {
    case 0:
      if (!j)
        return choice('cycle', {
          cycle: 'Criar no alto, descer e retirar no chão',
          other: 'Inverter a ordem ou apagar tudo',
        })
      if (j === 1)
        return choice('periods', {
          other: 'Usar intervalos que não atendem às duas metas',
          periods: 'A cada 2 pulsos em A e 4 em B',
        })
      return choice('isolated', {
        frequency: 'Criar outra quantidade em C',
        isolated: 'Usar intervalo 3 em C e limpar só C',
        erase: 'Apagar também a cena de A',
      })
    case 1:
      if (!j)
        return choice('record', {
          record: 'Canteiro e umidade',
          other: 'Guardar a cor da placa ou o dia',
        })
      if (j === 1)
        return choice('below', {
          limit: 'Incluir o sensor que marca 40%',
          below: 'Percorrer cada ficha e abrir a válvula somente abaixo de 40%',
          order: 'Abrir a válvula antes de testar',
        })
      return choice('only-a', {
        or: 'Aceitar qualquer uma das condições',
        other: 'Prever outra combinação de válvulas',
        'only-a': 'Abaixo de 40% e sem chuva, apenas A',
      })
    case 2:
      if (!j)
        return choice('h7', { other: 'Misturar envios ou posições', h7: 'H7 na ordem 1, 2, 3' })
      if (j === 1)
        return choice('missing', {
          other: 'Pedir H7, parte 3',
          duplicate: 'Pedir H8, parte 5',
          missing: 'Pedir H8, parte 3',
          none: 'Não pedir nada, porque chegaram cinco pacotes',
        })
      return choice('ack', {
        ack: 'Manter a válvula fechada e confirmar H9',
        again: 'Repetir a rega',
        silent: 'Ficar em silêncio',
      })
    case 3:
      if (!j)
        return choice('production', {
          other: 'Inverter etapas',
          production: 'Extrair cobre, fabricar peças, montar o sensor e medir na horta',
        })
      if (j === 1)
        return choice('repair', {
          repair: 'Reparo com 550 g a menos de descarte',
          other: 'Outra diferença ou decisão sem comparação',
          replace: 'Troca do aparelho inteiro',
        })
      return choice('local', {
        connect: 'Reconectar sem suporte',
        local: 'Usar a tela local e encaminhar peças à coleta eletrônica',
        trash: 'Jogar peças no lixo comum',
      })
    case 4:
      if (!j)
        return choice('separate', {
          separate: 'Reutilizar o cabo e separar pilha e sensor para as coletas apropriadas',
          other: 'Enviar itens para destinos inadequados',
        })
      if (j === 1)
        return choice('shop', {
          other: 'Ignorar os materiais aceitos ou o dia de atendimento',
          shop: 'Comparar os três locais e escolher a oficina',
        })
      return choice('verify', {
        rumor: 'Usar uma página antiga de uma loja',
        verify: 'Consultar o localizador e reconhecer o risco de contaminação',
        failure: 'Achar que o risco é o ponto de coleta ficar cheio',
      })
    case 5:
      if (!j)
        return choice('cover', {
          cover: 'Combinar título e imagem com a pauta escolhida',
          other: 'Deixar a capa incompleta ou misturar pautas',
        })
      if (j === 1)
        return choice('credit', {
          school: 'Atribuir ao levantamento na escola',
          credit: 'Indicar o simulador e descrever a imagem escolhida',
          other: 'Descrever outra figura',
        })
      return choice('private', {
        open: 'Publicar na internet aberta',
        private: 'Revisar e publicar para a turma autorizada no mural local',
        skip: 'Pular a revisão',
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
    title: 'Computação • Inventor • Avançado',
    description:
      'Horta em Rede para 11 e 12 anos. Programe a chuva e a rega, transmita mensagens, investigue o destino dos sensores e produza um boletim acessível.',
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
          ageBand: 'inventor',
          levels: { from: 6, to: 7 },
          suggestedAges: { from: 11, to: 12 },
          primaryArea,
          secondaryAreas: [],
          learningArea: 'computacao',
          pedagogicalClassifications: [
            {
              ageBand: 'inventor',
              topic: 'Computação',
              difficulty: { from: 'advanced', to: 'advanced' },
              status: 'reviewed',
              rationale: game.adult,
              objective: goal,
              prerequisites: [
                'Ler instruções curtas, comparar informações e somar números naturais pequenos.',
              ],
              supports: ['Figuras, instruções faladas e dicas para testar outra vez.'],
              rubricVersion: 1,
            },
          ],
        },
        variants: [
          {
            key: 'jogar',
            title: 'Explorar a Horta em Rede',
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
            alternatives: ['Apontar e pedir que um adulto toque.'],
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
save('avancado', manifest)
save('mapa-avancado', {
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
