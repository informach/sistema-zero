import type { EngineId } from '@sistemazero/core/multiplayer'
import { BEHAVIOR_AREA_LABELS as AREA } from '../../core/behaviorAreas'

/**
 * O que o Zappy sabe do Multiplayer em qualquer projeto (MP-52), em texto server-safe e leve: este
 * módulo entra no pacote do editor junto com a extensão, então não importa catálogo, blocos nem
 * exemplos. A seção de cada motor (`knowledge.ts`, só no servidor) parte DESTES fatos e acrescenta
 * o que é do motor; nenhum texto é copiado por motor.
 *
 * Vocabulário da criança: "a sala", "a sua vez", "quem cuida de você". Nunca "servidor" nem
 * "pais" (o teste de `knowledge.test.ts` confere).
 */

/** O nome de cada motor como a loja de extensões mostra. */
export const MULTIPLAYER_ENGINE_NAMES: Readonly<Record<EngineId, string>> = Object.freeze({
  'game-2d': 'Jogo 2D',
  'game-2d-advanced': 'Jogo 2D Avançado',
  'game-3d': 'Jogo 3D',
  'game-3d-advanced': 'Jogo 3D Avançado',
  'world-3d': 'Mundo 3D',
  'python-turtle': 'Turtle',
  'python-pgzero': 'Pygame Zero',
  'python-pygame': 'pygame-ce',
  'python-raylib-2d': 'Raylib 2D',
  'python-raylib-3d': 'Raylib 3D',
})

export interface MultiplayerFactSection {
  readonly title: string
  readonly lines: readonly string[]
}

/** As frases que a plataforma já mostra e que o Zappy repete igual (fonte: as telas). */
export const MULTIPLAYER_SCREEN_PHRASES = Object.freeze({
  /** `editorHost/playTogetherCopy.ts`, recusa `PARENT_PERMISSION_REQUIRED`. */
  guardianPermission:
    'Quem cuida de você ainda não deixou abrir salas com os seus jogos. Peça para olharem em Limites, no app Família.',
  /** O aviso da prévia de uma tela só (`runtime.ts`). */
  previewStops:
    'O jogo online ainda não está pronto. Seus blocos e o seu código continuam guardados.',
  /** `export/exportProject.ts`, `PYTHON_MULTIPLAYER_EXPORT_REFUSAL`. */
  pythonWebCopy:
    'A cópia web de um jogo Python com Multiplayer ainda não roda fora do Sistema Zero. Para jogar junto, use o Sistema Zero; para guardar o código, use Baixar fonte.',
})

/**
 * Os fatos que valem para todo motor. A ordem é a da explicação: quem é quem, o que é da sala e o
 * que é da tela, os três jeitos de jogar, testar e jogar de verdade, e o que nunca existe.
 */
export const MULTIPLAYER_GENERAL_FACTS: readonly MultiplayerFactSection[] = [
  {
    title: 'O que é',
    lines: [
      'O Multiplayer é um COMPLEMENTO: ele funciona junto com UM motor de jogo do projeto e não troca o motor.',
      'No JavaScript: Jogo 2D, Jogo 2D Avançado, Jogo 3D, Jogo 3D Avançado e Mundo 3D. No Python: Turtle, Pygame Zero, pygame-ce, Raylib 2D e Raylib 3D. A Cena Viva e o Jogo de Treino não têm Multiplayer.',
    ],
  },
  {
    title: 'Quem é quem',
    lines: [
      'A sala é onde a partida acontece. Cabem até 4 pessoas, cada uma no próprio aparelho.',
      'Cada pessoa na sala é um jogador, numerado de 1 a 4.',
      'O autor é quem criou o jogo. Cada autor tem no máximo 3 salas abertas ao mesmo tempo, somando todos os seus jogos.',
      'Quem abre a sala aprova quem pede para entrar e começa a partida. A sala usa a última versão salva do projeto (ou a versão do Mural, quando é aberta pela página do jogo publicado).',
    ],
  },
  {
    title: 'O que é da sala e o que é da sua tela',
    lines: [
      'Valor compartilhado: a sala guarda e é igual para todos (placar, vez, equipe, vencedor, quem pegou o quê). Ele é número, verdadeiro ou falso, uma escolha da lista ou um jogador ou objeto do jogo. Nunca texto livre.',
      'Regra: a "Regra da ação" roda na sala, igual para todos. Só uma regra muda placar, vez, equipe ou vencedor.',
      'Apresentação: o que roda na sua tela só PEDE ("Pedir a ação da partida", "Enviar a jogada") e mostra o que a sala confirmou (os "Quando…"). Cores, câmera, avisos e sons são só da sua tela.',
      'Na paleta, cada família de blocos tem "Na sua tela" e "Regras da sala". Essa separação é a ideia mais importante do Multiplayer.',
    ],
  },
  {
    title: 'Onde cada bloco mora',
    lines: [
      `${AREA.molds}: as regras da sala (a configuração da partida, os valores compartilhados, o objetivo coletivo e a "Regra da ação"). Elas valem para todos os jogadores.`,
      `${AREA.start}: associar cada personagem a um jogador e ligar os controles do seu jogador.`,
      `${AREA.events}: os "Quando…" (a partida começou, alguém entrou ou saiu, um valor mudou, a equipe completou o objetivo).`,
      `${AREA.loops}: consultar o que a sala confirmou ("meu jogador", "é a minha vez", "valor compartilhado") e pedir ações.`,
    ],
  },
  {
    title: 'Três jeitos de jogar junto',
    lines: [
      'Cooperação: a turma inteira tem um objetivo só e vence junta. Cada coisa pega conta uma vez só, para todos.',
      'Turnos: cada um joga na sua vez, e a regra confere se a jogada vale e passa a vez.',
      'Ação e competição: todos jogam ao mesmo tempo, e vale o primeiro pedido que a sala confirmar (pegar a bandeira, chegar primeiro, juntar mais).',
      'Os três jeitos podem se misturar no mesmo jogo, em fases e com equipes.',
    ],
  },
  {
    title: 'Testar e jogar de verdade',
    lines: [
      `A prévia de uma tela só não roda a partida: ela para e avisa "${MULTIPLAYER_SCREEN_PHRASES.previewStops}"`,
      'Jogar de verdade é numa sala: na aba "Jogar junto" do Estúdio, com um link de convite (na escola, "Jogar com a turma"). A aba só aparece quando a conta pode abrir salas.',
      `Se a aba não aparece ou a sala recusa por permissão ou por tempo, quem está jogando pede ajuda a quem cuida dele, sem falar de compra: "${MULTIPLAYER_SCREEN_PHRASES.guardianPermission}"`,
    ],
  },
  {
    title: 'O que não existe',
    lines: [
      'Não há chat nem texto livre: quem está na sala usa as reações. Cada pessoa aparece com número, forma e cor, sem nome, foto ou outro dado pessoal.',
      'O jogo não abre conexão própria: as pessoas só jogam juntas numa sala do Sistema Zero. Não há sala escondida, entrar sem convite, nem entrar com a conta de outra pessoa. Convites e salas são da plataforma, com a permissão de quem cuida de cada criança.',
    ],
  },
]

export function renderMultiplayerFacts(sections: readonly MultiplayerFactSection[]): string {
  return sections
    .map((section) =>
      [`## ${section.title}`, ...section.lines.map((line) => `- ${line}`)].join('\n'),
    )
    .join('\n\n')
}

/** O manual do Multiplayer para qualquer projeto (sem motor). */
export const multiplayerPromptContext = `# Multiplayer (complemento)\n\n${renderMultiplayerFacts(MULTIPLAYER_GENERAL_FACTS)}\n`

export const multiplayerPromptSummary = multiplayerPromptContext
