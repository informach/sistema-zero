import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import { programaDe } from '../../../simulador/programas'

type Falta = string | Partial<Record<'objeto' | 'desenho' | 'brinquedo', string>>

/** O que ainda não foi feito, com o nome da coisa que está na tela (rodadas de 1 a 18). */
const FALTA: Partial<Record<FaiscaGameConfig['mechanic'], Falta>> = {
  figurinhas: 'Falta dar figurinhas para a Debinha.',
  trem: 'Falta pôr uma figura no vagão vazio.',
  formas: 'Falta levar uma forma para a caixa.',
  historia: { objeto: 'Falta dar balas para Dedé.', desenho: 'Falta mudar o número de balas.' },
  grafico: 'Falta pôr uma figurinha na linha da banana.',
  pesos: { objeto: 'Falta tirar um cubo do prato.', desenho: 'Falta pôr uma laranja no prato.' },
  cobrir: 'Falta pôr uma peça no retângulo.',
  torres: {
    objeto: 'Falta pôr um cubo na figura 4.',
    desenho: 'Falta pôr um palito na figura 4.',
  },
  codigo: {
    objeto: 'Falta pôr cubos nos saquinhos.',
    desenho: 'Falta mudar o valor de um símbolo.',
  },
  bandejas: {
    objeto: 'Falta pôr biscoitos nas bandejas.',
    desenho: 'Falta guardar biscoitos nas caixas.',
  },
  calendario: 'Falta girar o ponteiro grande.',
  algarismos: 'Falta pôr uma carta em uma casa.',
  doispassos: 'Falta montar a barra.',
  trocas: 'Falta trocar uma fruta da esquerda.',
  certeza: 'Falta escolher quantas bolas tirar.',
  cofre: {
    objeto: 'Falta pôr um cubo em um saquinho.',
    desenho: 'Falta separar um cartão.',
  },
  virada: 'Falta andar com o relógio.',
  melhor: 'Falta pôr uma carta em uma casa.',
  menoscubos: 'Falta pôr um cubo na planta.',
  nivelar: 'Falta passar um cubo de uma torre alta para uma baixa.',
  provar: 'Falta trocar uma galinha por um cachorro.',
}

/** Nos jogos do ano (19 a 32) o que falta depende do quadro. */
const FALTA_NO_QUADRO = {
  blocos: 'Falta mexer nos blocos.',
  ordenar: 'Falta tocar no primeiro número.',
  sobrepor: 'Falta levar uma figura para cima da outra.',
  reta: 'Falta mover o pino na reta.',
  contas: 'Falta montar uma conta.',
  grupos: 'Falta montar o primeiro grupo.',
  problema: 'Falta escolher as palavras do problema.',
  partes: 'Falta repartir. Ponha uma peça em cada parte.',
  pintar: 'Falta pintar uma parte.',
  separar: 'Falta levar uma peça para o lugar dela.',
  malha: 'Falta pintar um quadradinho.',
  relogio: 'Falta mexer no relógio.',
  medidas: 'Falta usar uma das medidas.',
  saco: 'Falta pôr uma bola no saco.',
  pesquisa: 'Falta subir uma coluna do gráfico.',
  tabela: 'Falta tocar em um número da tabela.',
  pares: 'Falta formar um par.',
  planta: 'Falta mexer na planta.',
  latino: 'Falta pôr uma figura no quadro.',
} as const

/** O “Conferir” do Explorador antes da primeira jogada: diz o que falta. */
export function faltaNoExplorador(config: FaiscaGameConfig): string {
  // Uma missão de um programa só já abre com ele.
  if (config.mechanic === 'simulador') {
    const [primeiro] = config.steps?.map((p) => p.app).filter(Boolean) ?? []
    const app = primeiro ?? config.apps[0]
    const so = config.apps.filter((a) => a !== 'Calculadora').length === 1
    return so || !app
      ? 'Falta começar. A missão está no computador.'
      : `Falta começar. Abra ${programaDe(config.band, app).nome}.`
  }
  if (config.mechanic === 'aula_exp_ano') {
    const { quadro } = config
    if (quadro.tipo === 'reta' && quadro.mostraAlvo) return 'Falta fazer o sapo saltar.'
    if (quadro.tipo === 'reta' && quadro.desenho) return 'Falta mexer no termômetro.'
    if (quadro.tipo === 'ordenar' && quadro.roleta) return 'Falta tocar na primeira letra.'
    if (quadro.tipo === 'ordenar' && quadro.vidro) return 'Falta tocar na primeira figura.'
    if (quadro.tipo === 'ordenar' && quadro.pistas) return 'Falta tocar em quem vem primeiro.'
    if (quadro.tipo === 'malha' && quadro.modo === 'dobra') return 'Falta marcar um furo.'
    if (quadro.tipo === 'planta' && quadro.modo === 'caminho') return 'Falta traçar o caminho.'
    return FALTA_NO_QUADRO[quadro.tipo as keyof typeof FALTA_NO_QUADRO] ?? 'Falta mexer no jogo.'
  }
  const { placa } = config as { placa?: Readonly<{ quem: string }> }
  if (placa && (config.mechanic === 'menoscubos' || config.mechanic === 'triplo'))
    return `Falta responder: ${placa.quem === 'dede' ? 'o Dedé' : 'a Debinha'} tem razão?`
  const falta = FALTA[config.mechanic]
  const { stage } = config as { stage?: 'objeto' | 'desenho' | 'brinquedo' }
  return (typeof falta === 'string' ? falta : stage && falta?.[stage]) || 'Falta mexer no jogo.'
}
