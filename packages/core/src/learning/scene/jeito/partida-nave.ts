/**
 * ⭐ A partida da Nave Contra Asteroides que as cenas das Aulas 1 e 8 de O Jogo do Meu Jeito jogam
 * (`jeito-aparencia-regra` e `jeito-versao-publicada`, 29/11/2026), sem relógio: cada gesto da
 * criança é um momento da partida (Enter, um tiro que acerta uma pedra, uma pedra que bate na nave).
 *
 * As telas e os números são os do jogo base do curso (`fonteNavePoder` dos Poderes, que o curso
 * reaproveita): `inicio` espera o Enter; `jogando` conta os acertos e as vidas; a `vitoria` chega
 * quando os acertos alcançam a meta; o fim de jogo (`derrota`), quando as vidas acabam; e o Enter
 * numa tela de resultado recomeça o jogo (`SZGame2D.restart()`): a abertura de volta, com zero
 * acertos e três vidas.
 *
 * ⚠️ Módulo FOLHA (não importa nada): os arquivos das cenas importam daqui, e o registro
 * (`jeito/index.ts`) o reexporta para o member-shell.
 */

/**
 * As regras do jogo base: a meta, as vidas e a velocidade da nave (`arrowsX(nave, 5)`). ⚠️ A meta
 * daqui é também o teto dos acertos guardados: nenhuma cena pede mais que 20.
 */
export const JEITO_PARTIDA_NAVE = {
  meta: 20,
  vidas: 3,
  velocidade: 5,
  /** A nave no jogo e a caixa de colisão de 75% (`setHitboxScale(nave, 75)`): 42 × 48. */
  nave: { largura: 56, altura: 64 },
  caixa: 75,
} as const

export type JeitoTelaDaPartida = 'inicio' | 'jogando' | 'vitoria' | 'derrota'
export const JEITO_TELAS_DA_PARTIDA: readonly JeitoTelaDaPartida[] = [
  'inicio',
  'jogando',
  'vitoria',
  'derrota',
]

/** O que a partida guarda: a tela, os acertos e as vidas. */
export interface JeitoPartidaNave {
  tela: JeitoTelaDaPartida
  acertos: number
  vidas: number
}

/** A partida de fábrica: a abertura, com zero acertos e três vidas. */
export const jeitoPartidaNaveInicial = (): JeitoPartidaNave => ({
  tela: 'inicio',
  acertos: 0,
  vidas: JEITO_PARTIDA_NAVE.vidas,
})

const inteiro = (v: unknown, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max

/**
 * A régua da partida com esta meta: a abertura sempre zerada, a partida antes da meta e com vida, a
 * vitória com algum acerto e vida, e o fim de jogo sem vidas. ⚠️ Na tela de resultado os acertos
 * não se comparam com a meta: a meta pode mudar depois do fim (a Aula 1 troca a meta a qualquer
 * hora), e a tela continua a do resultado até o Enter.
 */
export function jeitoPartidaNaveValida(
  p: { tela: unknown; acertos: unknown; vidas: unknown },
  meta: number,
): boolean {
  if (!JEITO_TELAS_DA_PARTIDA.includes(p.tela as JeitoTelaDaPartida)) return false
  if (!inteiro(p.acertos, JEITO_PARTIDA_NAVE.meta) || !inteiro(p.vidas, JEITO_PARTIDA_NAVE.vidas))
    return false
  switch (p.tela) {
    case 'inicio':
      return p.acertos === 0 && p.vidas === JEITO_PARTIDA_NAVE.vidas
    case 'jogando':
      return p.acertos < meta && p.vidas > 0
    case 'vitoria':
      return p.acertos > 0 && p.vidas > 0
    default:
      return p.vidas === 0
  }
}

/**
 * O Enter: na abertura começa a partida; numa tela de resultado recomeça o jogo (a abertura, com
 * zero acertos e três vidas). Durante a partida não faz nada (`null`).
 */
export function jeitoPartidaNaveEnter(p: JeitoPartidaNave): 'comecou' | 'recomecou' | null {
  if (p.tela === 'jogando') return null
  if (p.tela === 'inicio') {
    p.tela = 'jogando'
    return 'comecou'
  }
  Object.assign(p, jeitoPartidaNaveInicial())
  return 'recomecou'
}

/** Um tiro acerta uma pedra: mais um acerto e, na meta, a vitória. Fora da partida, nada (`null`). */
export function jeitoPartidaNaveAcerto(
  p: JeitoPartidaNave,
  meta: number,
): 'acertou' | 'venceu' | null {
  if (p.tela !== 'jogando') return null
  p.acertos += 1
  if (p.acertos < meta) return 'acertou'
  p.tela = 'vitoria'
  return 'venceu'
}

/** Uma pedra bate na nave: uma vida a menos e, sem vidas, o fim de jogo. Fora da partida, nada. */
export function jeitoPartidaNaveBatida(p: JeitoPartidaNave): 'bateu' | 'perdeu' | null {
  if (p.tela !== 'jogando') return null
  p.vidas -= 1
  if (p.vidas > 0) return 'bateu'
  p.tela = 'derrota'
  return 'perdeu'
}

/** A caixa de colisão da nave, em pixels do jogo: 75% de 56 × 64, com qualquer desenho. */
export function jeitoPartidaNaveCaixa(): { largura: number; altura: number } {
  const { nave, caixa } = JEITO_PARTIDA_NAVE
  return {
    largura: Math.round((nave.largura * caixa) / 100),
    altura: Math.round((nave.altura * caixa) / 100),
  }
}

/** O nome da tela para a faixa, a frase e o leitor de tela. */
export const JEITO_NOME_DA_TELA: Record<JeitoTelaDaPartida, string> = {
  inicio: 'tela de início',
  jogando: 'partida',
  vitoria: 'vitória',
  derrota: 'fim de jogo',
}
