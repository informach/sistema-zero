/** bun docs/aulas-interativas/visionario/bibliotecas/computacao/intermediario.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  answers,
  evidence,
  games,
  marks,
  sequences,
} from '../../../../../packages/community-kids/public/computacao-visionario/intermediario/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'
import { respostasDaRodada } from '../../../inventor/bibliotecas/computacao/rodadas'

const key = 'computacao-visionario-intermediario'
const sourceNamespace = 'informach.computacao'

const temas = [
  [
    'reserva',
    'pc-algoritmos-sequencia',
    'Selecionar requisitos, ordenar verificações e comparar duas versões do serviço de reservas.',
  ],
  [
    'buscas',
    'pc-algoritmos-sequencia',
    'Medir o custo de duas buscas, incluindo preparação, espaço adicional e consumo simulado de energia.',
  ],
  [
    'rede',
    'pc-codigos-maquinas',
    'Reconstituir um acesso pela rede, localizar gargalos e testar a redundância de um serviço.',
  ],
  [
    'modelo',
    'pc-dados-organizados',
    'Testar como os exemplos de treino influenciam uma previsão e reconhecer quando a decisão requer revisão humana.',
  ],
  [
    'mobilidade',
    'pc-dados-organizados',
    'Selecionar uma fonte pública, remover uma duplicata e comunicar uma conclusão limitada aos horários observados.',
  ],
  [
    'acesso',
    'pc-logica-decisoes',
    'Identificar uma barreira de foco e testar o uso de um botão por toque e teclado.',
  ],
  [
    'convites',
    'pc-logica-decisoes',
    'Configurar permissões, revisar uma contribuição simulada e encerrar o acesso preservando o histórico.',
  ],
  [
    'boletim',
    'pc-dados-organizados',
    'Conferir a origem de um aviso e corrigir uma publicação para o mesmo público no mural simulado.',
  ],
  [
    'vozes',
    'pc-dados-organizados',
    'Medir a concentração de mensagens, comparar regras de visibilidade e avaliar um canal de participação.',
  ],
  [
    'apoio',
    'pc-logica-decisoes',
    'Acolher diferenças e simular uma denúncia com evidência mínima e oferta de apoio privado.',
  ],
  [
    'criterios',
    'pc-logica-decisoes',
    'Separar medida de opinião, dar peso aos critérios pela necessidade da escola e planejar uma comparação justa entre dois aplicativos.',
  ],
  [
    'falhas',
    'pc-dados-organizados',
    'Conferir as fontes de um texto escrito por IA, comparar os erros por grupo e decidir que tarefas precisam de uma pessoa.',
  ],
] as const

// Chaves em ordem de marcação normalizada, seguidas pelos campos do simulador.
const planos: Record<number, Record<string, string>> = {
  0: { '0-2': 'Passe e estoque', '0-1': 'Passe e cor', '1-2': 'Cor e estoque' },
  2: {
    '1-0': 'B, atualizar em cada reserva',
    '0-1': 'A, atualizar no fim do lote',
    '1-1': 'B, atualizar no fim do lote',
  },
  3: { 0: 'Direta', 1: 'Metades', 2: 'Empate' },
  4: {
    '0-0': 'Somar 15 e escolher direta',
    '0-1': 'Somar 15 e escolher metades',
    '1-1': 'Ignorar a preparação e escolher metades',
  },
  5: {
    '4-1': 'Quatro, reservar espaço e revisar',
    '3-1': 'Três, reservar espaço e revisar',
    '4-0': 'Quatro, sem revisão',
  },
  7: { 0: 'Duplicar o roteador', 1: 'Ligar outro servidor', 2: 'Adicionar um ponto Wi-Fi' },
  8: { 0: 'Roteador', 1: 'Servidor do mapa', 2: 'Serviço DNS' },
  9: {
    '0-1-3-1': 'Exemplos 1, 2 e 4, trilha',
    '0-1-3-0': 'Exemplos 1, 2 e 4, urbana',
    '0-1-2-0': 'Exemplos 1, 2 e 3, urbana',
  },
  10: { 1: 'Um exemplo', 2: 'Dois exemplos', 3: 'Três exemplos' },
  11: {
    '0-1': 'Fechada, e conferir no aviso',
    '1-0': 'Aberta, e perguntar à IA se tem certeza',
    '1-1': 'Aberta, e conferir no aviso antes de publicar',
  },
  12: { '0-2': 'Contador e total', '0-0': 'Contador e norte', '0-1': 'Contador e sul' },
  13: { 2: 'Uma das duas leituras das 17 h', 1: 'A leitura das 16 h', 4: 'A leitura das 18 h' },
  14: {
    '2-1': '17 h, pico do recorte',
    '2-0': '17 h, pessoas distintas',
    '2-2': '17 h, pico permanente',
  },
  15: { 0: 'Texto pouco legível', 1: 'O foco pula Enviar', 2: 'Página sem rede' },
  16: { '2-0': '48 px, Salvar vistoria', '1-0': '32 px, Salvar vistoria', '2-1': '48 px, OK' },
  17: { 1: 'Incluir reserva', 0: 'Pular reserva' },
  18: {
    '1-1': 'Convite e comentário',
    '0-1': 'Link aberto e comentário',
    '1-0': 'Convite e edição',
  },
  19: {
    '0-1': 'Crédito e sem telefones',
    '0-0': 'Crédito e telefones',
    '1-1': 'Sem crédito e sem telefones',
  },
  20: {
    '0-1': 'Retirar o acesso e preservar os comentários',
    '0-0': 'Retirar o acesso e apagar os comentários',
    '1-1': 'Trocar por edição e preservar os comentários',
  },
  21: {
    '1-0': 'Estação, obra no Sul',
    '0-1': 'Repasse, rede fechada',
    '1-1': 'Estação, rede fechada',
  },
  22: { '0-1': 'Praça, Grupo Sul', '0-0': 'Praça, mural aberto', '1-1': 'Ponte, Grupo Sul' },
  23: {
    '1-0': 'Corrigir e alertar o Grupo Sul',
    '0-0': 'Manter e alertar o Grupo Sul',
    '1-1': 'Corrigir sem alerta',
  },
  24: {
    '0-1-2-3-1': 'Quatro primeiras mensagens, três autores',
    '0-1-2-3-2': 'Quatro primeiras mensagens, seis autores',
    '1-2-3-4-0': 'Mensagens de 2 a 5, dois autores',
  },
  25: { '1-2': 'Rodízio, três vozes', '0-0': 'Chegada, uma voz', '1-3': 'Rodízio, quatro vozes' },
  26: {
    '0-1': 'Ponto presencial, participantes do Norte',
    '1-1': 'Sala online, participantes do Norte',
    '0-0': 'Ponto presencial, cliques',
  },
  27: {
    '1-0': 'Agradecer e aceitar a ideia antes',
    '0-0': 'Pedir detalhes e aceitar a ideia antes',
    '1-1': 'Agradecer e mandar a gravação depois',
  },
  28: {
    '1-1': 'Ocultar e denunciar à moderação',
    '1-0': 'Ocultar e enviar ao grupo',
    '0-1': 'Manter e denunciar à moderação',
  },
  29: {
    '0-1': 'Mensagem 42 e apoio privado',
    '1-1': 'Conversa inteira e apoio privado',
    '0-0': 'Mensagem 42 e defesa em público',
  },
}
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
  const m = i * 3 + j
  const indices = answers[m]!
  const blocks = (sequences as Record<number, string[]>)[m]
  if (blocks) return order(blocks, indices)
  const selected = (marks as Record<number, number[]>)[m] ?? []
  const values = [...selected, ...indices]
  const labels = Object.entries(planos[m]!).map(([key, label]) => ['plano-' + key, label])
  return choice('plano-' + values.join('-'), Object.fromEntries(labels))
}
const manifest = ActivityManifestSchema.parse({
  schemaVersion: 1,
  kind: 'library',
  sourceNamespace,
  key,
  contentVersion: 1,
  library: {
    slug: key,
    title: 'Computação • Visionário • Intermediário',
    description:
      'Cidade em Movimento para 15 a 17 anos. Teste um serviço de bicicletas, compare custos, analise dados de mobilidade e modere uma comunidade simulada.',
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
          ageBand: 'visionario',
          levels: { from: 10, to: 12 },
          suggestedAges: { from: 15, to: 17 },
          primaryArea,
          secondaryAreas: [],
          learningArea: 'computacao',
          pedagogicalClassifications: [
            {
              ageBand: 'visionario',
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
            title: 'Explorar a Cidade em Movimento',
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
    materializeActivityManifestContent(item.content, () => randomUUID()),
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
