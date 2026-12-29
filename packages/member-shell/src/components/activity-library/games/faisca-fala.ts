import {
  type ActivityFaiscaGameState,
  type FaiscaGameConfig,
  faiscaChanceAnswer,
  faiscaGameClaim,
  faiscaGameWays,
  faiscaNumberWord,
  isExploradorGame,
} from '@sistemazero/core/activity-games'
import { faltaNoExplorador } from './explorador/falta-no-jogo'
import type { PedidosDoJogo } from './explorador/pedido-da-vez'

/** As versões já publicadas ainda incluem a apresentação do personagem na pergunta. */
export function falaDaRodada(texto: string) {
  if (texto.startsWith('O Zappy escolheu um monstrinho. '))
    return texto.replace('O Zappy escolheu', 'Escolhi')
  if (texto === 'Isso! Com duas perguntas você achou o monstrinho do Zappy.')
    return 'Isso! Com duas perguntas você achou o meu monstrinho.'
  if (!texto.startsWith('O Zappy diz: '))
    return texto.replace(/ O Zappy errou([.!])$/, ' Eu me enganei$1')
  return texto
    .replace(
      /^O Zappy diz: ([a-z])([^.!]*[.!]) /,
      (_, inicial, resto) => `${inicial.toUpperCase() + resto} Acertei? `,
    )
    .replace('Ligue os pares e mostre se ele acertou.', 'Ligue os pares para conferir.')
    .replace('no álbum dele.', 'no meu álbum.')
}

/** “bola”, “3”, “10”: o nome ou a contagem que o desenho já mostra, sem dizer mais nada. */
export function palavraSolta(texto: string): boolean {
  return /^[\p{L}\p{N}]+[.!]?$/u.test(texto.trim())
}

/** O “Conferir” fica ligado. Antes da primeira jogada, ele diz o que falta. */
export function faltaNoJogo(config: FaiscaGameConfig, state: ActivityFaiscaGameState): string {
  if (config.card) return 'Falta escolher. Toque em uma das respostas.'
  if (config.mechanic === 'pergunta') return 'Escolha uma carta.'
  if (isExploradorGame(config)) return faltaNoExplorador(config)
  const { play } = state
  switch (config.mechanic) {
    case 'ninhos':
      // Os filhotes já comeram: falta só dizer o número.
      if (play.mechanic === 'ninhos' && play.nestOf.some((nest) => nest !== null))
        return 'Falta a resposta. Toque em um número.'
      return 'Falta dar comida. Ponha uma minhoca em um ninho.'
    case 'balanca':
      return 'Falta passar uma maçã para o outro prato.'
    case 'colar':
      return 'Ainda tem conta sem cor. Pinte o colar todo.'
    case 'montagem':
      return 'Falta encaixar uma peça.'
    case 'medir':
      return 'Falta colocar um bloco na fita.'
    case 'sequencia':
      return 'Falta colocar uma figura no lugar vazio.'
    case 'espelho':
    case 'malha':
    case 'cubos3d':
      return 'Falta pintar um quadradinho.'
    case 'casas':
      return 'Falta colocar uma criança no lugar.'
    case 'combinacoes':
      return 'Falta guardar uma foto.'
    case 'potes':
      return 'Falta colocar uma moedinha em um pote.'
    default:
      return 'Falta mexer em uma peça do jogo.'
  }
}

/** O que fazer depois de responder à placa do Zappy: a prova de cada jogo. */
const PROVA_DA_PLACA: Partial<Record<FaiscaGameConfig['mechanic'], string>> = {
  filas: 'Ligue os pares e descubra.',
  caminho: 'Aperte Voar e veja. Depois troque só uma seta.',
  dominos: 'Tente cobrir tudo. Se não der, aperte Não dá!',
  contorno: 'Toque nos lados e conte a volta das duas. Qual volta é maior?',
  casas: 'Arrume os bichos do jeito que a pista pede. Depois guarde.',
  fotos: 'Monte as fotos que faltam no meu álbum.',
}
/** O segundo jeito, quando o primeiro já está guardado. */
function outroJeito(config: FaiscaGameConfig): string {
  switch (config.mechanic) {
    case 'barquinho':
      return `Agora faça ele chegar com ${faiscaNumberWord(config.target ?? 0, true)} de outro jeito.`
    case 'colar':
      return 'Agora invente outro. A conta da bandeira tem que ficar vermelha.'
    case 'sorteio':
      return 'Agora monte outra caixa. A estrela talvez saia. A lua nunca sai.'
    case 'dominos':
      return 'Agora cubra a mesma figura de outro jeito.'
    case 'casas':
      return 'Agora arrume os bichos de outro jeito que a pista também aceita.'
    default:
      return 'Agora faça de outro jeito.'
  }
}

/**
 * Uma ordem por vez: a rodada com mais de um pedido troca a pergunta quando a parte anterior fica
 * pronta, e a parte pronta continua escrita em cima (`feita`). `null` = vale a pergunta da rodada.
 */
export function pedidoDaVez(
  config: FaiscaGameConfig,
  state: ActivityFaiscaGameState,
): Readonly<{ feita: string; pergunta: string }> | null {
  if (config.card || isExploradorGame(config)) return null
  const { play } = state
  const guardados = state.found?.length ?? 0
  if (guardados > 0 && guardados < faiscaGameWays(config))
    return {
      feita: config.mechanic === 'sorteio' ? 'Uma caixa pronta.' : 'Um jeito pronto.',
      pergunta: outroJeito(config),
    }
  const claim = faiscaGameClaim(config)
  const prova = PROVA_DA_PLACA[config.mechanic]
  if (claim && prova && state.verdict)
    return {
      feita: `${claim} Você disse: ${state.verdict === 'certo' ? 'está certo' : 'não está certo'}.`,
      pergunta: prova,
    }
  if (config.mechanic === 'colar' && play.mechanic === 'colar' && config.create) {
    if (play.filled.length && play.filled.every((conta) => conta !== null))
      return {
        feita: 'As três primeiras contas têm cor.',
        pergunta: 'A conta da bandeira tem que ficar vermelha.',
      }
    return null
  }
  if (config.mechanic === 'medir' && play.mechanic === 'medir') {
    const [cima, baixo] = config.snakes ?? []
    if (config.fill && config.units && cima && baixo) {
      const [a = 0, b = 0] = play.filled ?? []
      const coberta = a * config.units[0] === cima.length && b * config.units[1] === baixo.length
      return coberta
        ? { feita: 'Cubra as duas fitas com blocos.', pergunta: 'Quantos blocos grandes couberam?' }
        : null
    }
    // Escolheu a maior com as duas na parede: falta dizer quantos blocos a mais.
    if (
      config.asks.includes('maior') &&
      config.asks.includes('diferenca') &&
      play.bigger &&
      play.offsets.every((longe) => longe === 0)
    )
      return {
        feita: `Você escolheu a cobrinha ${play.bigger}.`,
        pergunta: 'Quantos blocos a maior tem a mais?',
      }
    return null
  }
  if (config.mechanic === 'sorteio' && play.mechanic === 'sorteio' && config.questions.length > 1) {
    const saco = config.bag.filter((_, index) => play.kept[index])
    const feitas = config.questions.findIndex(
      (questao, index) => play.answers[index] !== faiscaChanceAnswer(saco, questao.target),
    )
    const antes = config.questions[feitas - 1]
    const agora = config.questions[feitas]
    if (antes && agora)
      return {
        feita: `Vai sair ${antes.target}? ${RESPOSTA_DO_SAQUINHO[play.answers[feitas - 1] ?? 'pode']}.`,
        pergunta: `E ${agora.target}? Vai sair ${agora.target}?`,
      }
  }
  return null
}

type PlacaDoJogo = Readonly<{ quem: string; texto: string; sim?: string; nao?: string }>

/**
 * No Explorador quem sabe a parte da rodada é o jogo: a segunda pergunta, o que provar depois da
 * placa e o porquê chegam aqui por `usePedidoDaVez`. `null` = vale a pergunta da rodada.
 */
export function pedidoDoExplorador(
  config: FaiscaGameConfig,
  state: ActivityFaiscaGameState,
  prompt: string,
  pedidos: PedidosDoJogo,
): Readonly<{ feita: string; pergunta: string }> | null {
  const pergunta = pedidos.porque ?? pedidos.parte
  if (config.card || !pergunta) return null
  if (pedidos.porque && pedidos.parte) return { feita: pedidos.parte, pergunta }
  const { placa } = config as { placa?: PlacaDoJogo }
  const { veredito } = state.play as { veredito?: 'certo' | 'errado' | null }
  if (!placa || !veredito) return { feita: falaDaRodada(prompt), pergunta }
  const resposta =
    veredito === 'certo' ? (placa.sim ?? 'Está certo') : (placa.nao ?? 'Não está certo')
  return {
    feita: `${placa.quem === 'dede' ? 'O Dedé' : 'A Debinha'} disse: ${placa.texto} Você respondeu: ${resposta.toLowerCase()}.`,
    pergunta,
  }
}

/**
 * As dicas da parte em que a criança está. Nas rodadas de 1 a 18 do Explorador com mais de uma
 * pergunta elas vêm na ordem das partes: com três, uma para cada; com duas e um porquê no fim, a
 * segunda é a do porquê. Uma dica só vale para a rodada inteira.
 */
export function dicasDaParte(
  config: FaiscaGameConfig,
  hints: readonly string[],
  pedidos: PedidosDoJogo,
): readonly string[] {
  if (hints.length < 2 || config.mechanic.startsWith('aula_') || !isExploradorGame(config))
    return hints
  if (pedidos.porque) return hints.slice(-1)
  const ateOPorque = hints.length === 2 && 'porque' in config && Boolean(config.porque)
  const qual = pedidos.parte && !ateOPorque ? 1 : 0
  return hints.slice(qual, qual + 1)
}

const RESPOSTA_DO_SAQUINHO = {
  certeza: 'Com certeza',
  pode: 'Pode ser',
  impossivel: 'Não tem como',
} as const
