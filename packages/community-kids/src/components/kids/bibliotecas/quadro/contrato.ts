import type { ParadaDoJogo } from '../dados'

/**
 * A conversa entre a plataforma e um jogo que roda em quadro (`<iframe>`). O mapa é da plataforma; o
 * jogo guarda as rodadas e conta como estão.
 *
 * Do jogo para a plataforma:
 * - `mapa`: abriu ou voltou ao mapa, e as paradas estão assim;
 * - `jogo`: um jogo está na tela;
 * - `falhou`: houve um erro ao montar a partida;
 * - `janela`: uma janela do jogo abriu ou fechou.
 *
 * Da plataforma para o jogo:
 * - `jogar`: abra este jogo (de 0 em diante, como no `jogos.js`);
 * - `voltar`: cancele a abertura e retorne ao mapa;
 * - `janela`: abra o adulto ou o diário por cima do mapa.
 */
export interface ContaDoJogo {
  paradas: readonly ParadaDoJogo[]
  /** O último jogo aberto, contando de 1. */
  ultima: number | null
}
export type JanelaDoMapa = 'adult' | 'journal'
export type RecadoDoJogo =
  | ({ type: 'mapa' } & ContaDoJogo)
  | { type: 'jogo' }
  | { type: 'falhou' }
  | { type: 'janela'; aberta: boolean; central?: true }
export type RecadoAoJogo =
  | { type: 'voltar' }
  | { type: 'jogar'; jogo: number }
  | { type: 'janela'; qual: JanelaDoMapa; jogo?: number }

const texto = (valor: unknown) => (typeof valor === 'string' && valor ? valor : undefined)
const inteiro = (valor: unknown, de: number, ate: number) =>
  Number.isInteger(valor) && (valor as number) >= de && (valor as number) <= ate
    ? (valor as number)
    : null

/** Lê o recado do jogo; o que não é um deles devolve `null` e fica para quem cuida da matéria. */
export function lerRecado(dados: unknown): RecadoDoJogo | null {
  if (!dados || typeof dados !== 'object') return null
  const { type, aberta, central, paradas, ultima } = dados as Record<string, unknown>
  if (type === 'jogo' || type === 'falhou') return { type }
  if (type === 'janela')
    return {
      type,
      aberta: aberta === true,
      ...(aberta === true && central === true ? { central: true } : {}),
    }
  if (type !== 'mapa' || !Array.isArray(paradas)) return null
  return {
    type,
    ultima: inteiro(ultima, 1, paradas.length),
    paradas: paradas.map((parada: Record<string, unknown>) => ({
      nome: texto(parada?.nome) ?? '',
      estrelas: inteiro(parada?.estrelas, 0, 3),
      rodada: inteiro(parada?.rodada, 1, 3),
      rodadas: Array.isArray(parada?.rodadas)
        ? parada.rodadas.flatMap((r) => texto(r) ?? [])
        : undefined,
      serve: texto(parada?.serve),
      falta: texto(parada?.falta),
    })),
  }
}
