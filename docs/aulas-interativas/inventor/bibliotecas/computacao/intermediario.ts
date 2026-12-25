/** bun docs/aulas-interativas/inventor/bibliotecas/computacao/intermediario.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  evidence,
  games,
} from '../../../../../packages/community-kids/public/computacao-inventor/intermediario/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'
import { respostasDaRodada } from './rodadas'

const key = 'computacao-inventor-intermediario'
const sourceNamespace = 'informach.computacao'

const temas = [
  [
    'moeda',
    'pc-algoritmos-sequencia',
    'Identificar a primeira divergência no placar, implementar a regra de coleta e testar duas moedas em um percurso de ida e volta.',
  ],
  [
    'fichas',
    'pc-dados-organizados',
    'Editar um registro e programar uma busca no vetor que distinga carga zero de código ausente.',
  ],
  [
    'rede',
    'pc-dados-organizados',
    'Construir uma ligação, calcular o grau, traçar o menor caminho e prever a separação da rede.',
  ],
  [
    'arquivos',
    'pc-codigos-maquinas',
    'Organizar versões, compactar a pasta e recuperar os documentos para conferir conteúdo e autoria.',
  ],
  [
    'conta',
    'pc-logica-decisoes',
    'Reconhecer uma tentativa de engano e testar o encerramento de uma sessão e a verificação em duas etapas.',
  ],
  [
    'conversa',
    'pc-logica-decisoes',
    'Reconhecer o cyberbullying, apoiar a pessoa em particular e justificar no caso simulado como buscar ajuda sem ampliar a exposição.',
  ],
  [
    'internet',
    'pc-codigos-maquinas',
    'Seguir um pedido do aparelho ao servidor, corrigir um endereço errado e usar testes para achar a parte da internet que falhou.',
  ],
  [
    'paralelo',
    'pc-logica-decisoes',
    'Comparar o tempo de uma e de duas máquinas, prever a espera por uma impressora dividida e juntar as partes de um vídeo.',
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
        return choice('contact', {
          instant: 'A primeira diferença aparece em outro instante',
          contact: 'No instante 2, o jogo volta a somar durante o contato',
          new: 'Uma nova moeda aparece a cada instante',
        })
      if (j === 1)
        return choice('once', {
          sequence: 'Executar as ações antes de verificar a moeda',
          loop: 'Deixar a moeda disponível',
          once: 'Testar disponibilidade, somar e ocultar ou marcar o código conforme a regra escolhida',
          mismatch: 'Escolher uma regra e executar outra',
        })
      return choice('two', { one: 'Um ponto', two: 'Dois pontos', three: 'Três pontos' })
    case 1:
      if (!j)
        return choice('b2', {
          b2: 'A1 mantém 6, C3 mantém 3 e B2 passa a 6',
          other: 'Deixar B2 sem o ganho ou alterar outra ficha',
        })
      if (j === 1)
        return choice('by-code', {
          'by-name': 'Parar na primeira bateria',
          'by-code': 'Percorrer as fichas, comparar o código e devolver a carga ao encontrar B2',
          order: 'Mostrar a carga antes de verificar o código',
        })
      return choice('missing', {
        early: 'Avisar na primeira diferença',
        missing: 'Avisar somente no fim se nenhuma ficha servir',
        zero: 'Usar zero para qualquer código ausente',
      })
    case 2:
      if (!j)
        return choice('degree', {
          edge: 'Ligar outro par',
          degree: 'Ligar Helena e Júlio e contar três vizinhos da Helena',
          neighbors: 'Ligar os dois e contar vizinhos indiretos',
        })
      if (j === 1)
        return choice('shortest', {
          shortest: 'Debinha → Helena → Júlio → Zappy',
          detour: 'Fazer um desvio por Dedé ou Robô',
        })
      return choice('bridge', {
        linked: 'Retirar uma aresta que possui desvio',
        bridge: 'Retirar Helena – Júlio e prever dois grupos',
        prediction: 'Retirar Helena – Júlio e prever outra quantidade',
      })
    case 3:
      if (!j)
        return choice('recent', {
          version: 'Deixar a versão anterior ou uma pasta incompleta',
          recent: 'Comparar as rotas e guardar a de 12/05 com o mapa',
          dates: 'Mover sem verificar as duas datas',
        })
      if (j === 1)
        return choice('zip', {
          zip: 'Guardar o pacote com os dois documentos e os metadados',
          partial: 'Guardar somente os nomes ou o mapa',
        })
      return choice('restored', {
        wrong: 'Escolher outro autor ou outro destino',
        restored: 'Extrair, abrir a rota da Debinha e identificar a cratera Azul',
      })
    case 4:
      if (!j)
        return choice('official', {
          risk: 'Usar só a aparência como sinal',
          sender: 'Confirmar pelo contato da mensagem',
          official: 'Identificar a pressa e o pedido de código e consultar a ajuda do jogo',
        })
      if (j === 1)
        return choice('secured', {
          session: 'Encerrar a sessão errada ou manter a desconhecida',
          secured: 'Manter apenas o tablet, criar uma senha difícil e ativar duas etapas',
          password: 'Usar uma senha fácil ou repetida, ou ficar sem duas etapas',
        })
      return choice('deny', {
        approve: 'Aprovar a solicitação',
        deny: 'Recusar e buscar ajuda oficial com um adulto',
        share: 'Repassar o código',
      })
    case 5:
      if (!j)
        return choice('repeated', {
          repeated: 'Identificar a exposição repetida de terça e quarta',
          other: 'Confundir uma crítica ou oferta de ajuda com ataque',
        })
      if (j === 1)
        return choice('support', {
          public: 'Expor o caso ao grupo',
          blame: 'Responsabilizar a Debinha',
          support: 'Oferecer companhia para pedir ajuda em conversa particular',
        })
      return choice('protect', {
        protect: 'Combinar apoio privado e denúncia com um adulto, justificando a primeira ação',
        spread: 'Repassar a imagem',
        reason: 'Apresentar justificativa incompatível com a ação',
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
    title: 'Computação • Inventor • Intermediário',
    description:
      'Missão Órbita para 11 e 12 anos. Depure um jogo, programe buscas, explore redes, recupere arquivos e pratique segurança e convivência digital.',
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
              difficulty: { from: 'intermediate', to: 'intermediate' },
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
            title: 'Explorar a Missão Órbita',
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
save('intermediario', manifest)
save('mapa-intermediario', {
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
