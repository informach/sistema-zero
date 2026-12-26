/** bun docs/aulas-interativas/arquiteto/bibliotecas/computacao/intermediario.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  evidence,
  games,
} from '../../../../../packages/community-kids/public/computacao-arquiteto/intermediario/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'
import { respostasDaRodada } from '../../../inventor/bibliotecas/computacao/rodadas'

const key = 'computacao-arquiteto-intermediario'
const sourceNamespace = 'informach.computacao'

const temas = [
  [
    'porta',
    'pc-logica-decisoes',
    'Programar uma porta com três estados, testar as transições e corrigir o efeito de eventos repetidos.',
  ],
  [
    'recepcao',
    'pc-algoritmos-sequencia',
    'Organizar a leitura, a decisão e o registro de passes, encerrar o laço e testar as exceções do contrato.',
  ],
  [
    'fila',
    'pc-algoritmos-sequencia',
    'Realizar busca sequencial e ordenar por inserção sem perder reservas.',
  ],
  [
    'servidor',
    'pc-codigos-maquinas',
    'Traçar o caminho entre redes e distinguir serviços locais de serviços que dependem da internet.',
  ],
  [
    'pacotes',
    'pc-codigos-maquinas',
    'Dividir uma imagem em pacotes, reenviar um trecho por outra rota e reconstruir a imagem na ordem original.',
  ],
  [
    'arquivo',
    'pc-dados-organizados',
    'Identificar a versão, compactar uma cópia e recuperar o arquivo preservando dados e autoria.',
  ],
  [
    'protecao',
    'pc-codigos-maquinas',
    'Distinguir criptografia de disco, proteção da transmissão e autorização de leitura.',
  ],
  [
    'sala',
    'pc-logica-decisoes',
    'Analisar termos de uso e negociar acessos para a edição e a revisão sem expor os originais.',
  ],
  [
    'manchete',
    'pc-dados-organizados',
    'Comparar as fontes de um vídeo, um boletim e um gráfico e corrigir uma afirmação sobre presença.',
  ],
  [
    'campanha',
    'pc-dados-organizados',
    'Criar um cartaz, documentar autoria e escolher fonte e público de acordo com as condições de uso.',
  ],
  [
    'feed',
    'pc-dados-organizados',
    'Calcular os pontos de cada post, mudar a conta que ordena o feed e comparar o alcance de duas formas de corrigir um boato.',
  ],
  [
    'conta',
    'pc-logica-decisoes',
    'Explicar o que a verificação em duas etapas barra, calcular o tempo para descobrir uma senha e apagar os rastros deixados num computador compartilhado.',
  ],
  [
    'portaria',
    'pc-algoritmos-sequencia',
    'Montar um programa com uma decisão dentro de uma repetição, prever a saída com outras filas e corrigir um bloco fora do lugar.',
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
  function order(labels: string[], indices: number[]) {
    const steps = labels.map((label, n) => ({ id: 'bloco-' + n, label }))
    return {
      ...common,
      kind: 'ordering',
      config: { steps },
      solution: { mode: 'exact', order: indices.map((n) => steps[n]!.id), explanation },
    }
  }
  const nova = respostasDaRodada(games[i]!, j)
  if (nova) return choice(nova.certa, nova.opcoes)
  switch (i * 3 + j) {
    case 0:
      return choice('libera', {
        abre: 'Abrir ao passar o cartão',
        libera: 'Liberada, aberta, trancada',
        outra: 'Prever outra sequência de estados',
      })
    case 1:
      return choice('ciclo', {
        ciclo: 'Cartão, empurrar, fechar',
        outra: 'Ligar os eventos a outras transições',
      })
    case 2:
      return choice('manter', {
        abrir: 'Abrir na repetição',
        manter: 'Manter a liberação e terminar com a porta trancada',
        outra: 'Cancelar a liberação ou terminar destrancada',
      })
    case 3:
      return order(['Registrar decisão', 'Ler o ingresso', 'Testar a validade'], [1, 2, 0])
    case 4:
      return choice('consumir', {
        uma: 'Executar só uma vez',
        consumir: 'Repetir enquanto houver fichas e retirar a primeira',
        repetir: 'Manter a ficha processada na fila',
      })
    case 5:
      return choice('ambas', {
        ou: 'Aceitar uma das condições no contrato',
        ambas: 'Exigir validade e ausência de uso no contrato e no programa',
        outra: 'Programar um teste que deixa passar exceções',
      })
    case 6:
      return choice('igual', {
        maior: 'Parar no primeiro maior',
        igual: 'Parar na igualdade após três comparações',
        outra: 'Percorrer até o fim ou errar a contagem',
      })
    case 7:
      return choice('dois', {
        inverter: 'Mover os menores',
        dois: 'Mover os maiores e deslocar 2 cartões quando o 23 entra',
        contagem: 'Mover os maiores e deslocar outra quantidade',
      })
    case 8:
      return choice('metades', {
        sequencial: 'Abrir desde o primeiro cartão',
        lado: 'Abrir o do meio e seguir para os menores que 42',
        metades: 'Abrir o do meio, seguir para os maiores e usar no máximo 3 aberturas',
        'pior-caso': 'Seguir pelas metades e errar a quantidade no pior caso',
      })
    case 9:
      return order(['Provedor', 'Servidor do estúdio', 'Roteador da escola'], [2, 0, 1])
    case 10:
      return choice('rota', {
        falha: 'Enviar pelo link interrompido',
        rota: 'Enviar e receber pelo link B',
        outra: 'Usar impressora ou voltar pela rota interrompida',
      })
    case 11:
      return choice('local', {
        local: 'Funcionam a impressora e o site com endereço guardado',
        outra: 'Confundir quais pedidos dependem do DNS',
      })
    case 12:
      return choice('posicao', {
        quantidade: 'Fazer dois ou quatro pacotes',
        posicao: 'Três pacotes com a posição de origem',
        chegada: 'Numerar pela chegada',
      })
    case 13:
      return choice('reenviar', {
        repetir: 'Reenviar um trecho já recebido',
        reenviar: 'Reenviar a posição dois pelo roteador B',
        falha: 'Usar a rota interrompida',
      })
    case 14:
      return order(['Posição 2', 'Posição 3', 'Posição 1'], [2, 0, 1])
    case 15:
      return choice('autor', {
        nome: 'Usar nome genérico ou indicar outra versão',
        autor: 'cartaz-v2.svg da equipe Luz',
        copia: 'Atribuir a quem copiou',
      })
    case 16:
      return choice('copia', {
        perda: 'Recortar ou exceder o limite',
        copia: 'Compactar e manter o original',
        apagar: 'Excluir a única cópia verificada',
      })
    case 17:
      return choice('extrair', {
        outra: 'Abrir uma versão diferente',
        extrair: 'Descompactar a versão dois',
        nome: 'Trocar somente a extensão',
      })
    case 18:
      return choice('vdod', {
        outra: 'TBMB',
        vdod: 'VDOD',
        'para-tras': 'PXIX',
      })
    case 19:
      return choice('todas', {
        chave: 'Parar em uma chave que não forma palavra',
        todas: 'Chave 3, que dá CASA, entre 25 chaves possíveis',
        quantas: 'Chave 3, com outra quantidade de chaves',
      })
    case 20:
      return choice('camadas', {
        camadas: 'Disco cifrado, conexão TLS e acesso só para a edição',
        outra: 'Trocar as funções das medidas',
      })
    case 21:
      return choice('turma', {
        anuncio: 'Marcar uma cláusula que o app precisa ter',
        turma: 'Achar as cláusulas 2, 3 e 5 e negar os pedidos',
        outra: 'Achar as cláusulas e aceitar mesmo assim',
      })
    case 22:
      return choice('papeis', {
        papeis: 'Edição altera originais e público vê a versão final',
        outra: 'Bloquear uma tarefa necessária ou expor os originais',
      })
    case 23:
      return choice('convite', {
        recusar: 'Ignorar a objeção',
        convite: 'Convidar a revisão para comentar a prévia',
        outra: 'Liberar originais ou acesso público',
      })
    case 24:
      return choice('promover', {
        fonte: 'Atribuir à bilheteria',
        promover: 'Identificar um convite da produção para divulgar a sessão',
        contar: 'Interpretar como contagem de entradas',
      })
    case 25:
      return choice('inscricoes', {
        publico: 'Dobrar as presenças',
        inscricoes: 'Dobrar as inscrições e identificar 24 presentes na sexta',
        outra: 'Informar outro número de presentes',
      })
    case 26:
      return choice('entradas', {
        dobro: 'Dizer que o público dobrou',
        entradas: 'Mais seis presentes segundo as listas de entrada',
        outra: 'Usar vídeo ou reservas para contar entradas',
      })
    case 27: {
      // As duas ilustrações têm autorização. A primeira de cada grupo identifica o cartaz para a próxima etapa.
      const labels = {
        serra: 'Serra',
        orbita: 'Órbita',
        retrato: 'Retrato sem autorização',
        luz: 'Luz às 15h',
        sessao: 'Sessão das 15h',
        festival: 'Festival',
        sol: 'Pôr do sol',
        floresta: 'Floresta',
      }
      const steps = Object.entries(labels).map(([id, label]) => ({ id, label }))
      return {
        ...common,
        kind: 'ordering',
        config: { steps },
        solution: {
          mode: 'precedence',
          constraints: [
            ['serra', 'retrato'],
            ['orbita', 'retrato'],
            ['retrato', 'luz'],
            ['retrato', 'sessao'],
            ...['luz', 'sessao'].flatMap((call) =>
              ['festival', 'sol', 'floresta'].map((color) => [call, color]),
            ),
          ],
          explanation,
        },
      }
    }
    case 28:
      return choice('credito', {
        autor: 'Indicar outra equipe',
        credito: 'Creditar a equipe da ilustração escolhida e limitar o uso à turma',
        canal: 'Autorizar qualquer canal',
      })
    case 29:
      return choice('agenda', {
        repasse: 'Usar o horário do repasse anônimo',
        agenda: 'Confirmar na agenda e contar 27 pessoas no terceiro repasse',
        aberto: 'Confirmar na agenda e errar a conta do repasse',
      })
    default:
      throw Error('Rodada desconhecida')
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
    title: 'Computação • Arquiteto • Intermediário',
    description:
      'Estúdio em Rede para 13 e 14 anos. Programe a entrada, ordene reservas, simule uma rede e crie uma campanha com fontes e créditos.',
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
              difficulty: { from: 'intermediate', to: 'intermediate' },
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
            title: 'Explorar o Estúdio em Rede',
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
