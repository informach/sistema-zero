import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { desde } from '@sistemazero/member-shell/components/kids'
import type { LugarDoMapa, Materia, ParadaDoMapa } from '@sistemazero/ui/kids/mapa'
import { Gamepad2 } from 'lucide-react'
import type { MapaDesenhado } from './mapas'

/** O que cada jogo conta ao mapa. A ordem é a do catálogo: o jogo 1, o 2, o 3… */
export interface ParadaDoJogo {
  nome: string
  /** De 0 a 3; `null` quando as estrelas não vieram: somem, em vez de zerar. */
  estrelas: number | null
  /** A rodada que ficou aberta, de 1 a 3. */
  rodada?: number | null
  /** O nome das três rodadas, onde o jogo tem (Computação, do Inventor em diante). */
  rodadas?: readonly string[]
  /** Para que serve, numa frase (Realizador). */
  serve?: string
  /** O que ainda falta depois das três estrelas: "Falta o desafio final". */
  falta?: string
}

/** Uma parada já no lugar dela: o que o mapa desenha mais o que a tela precisa saber. */
export interface ParadaNoMapa extends ParadaDoMapa {
  /** Qual jogo abre, a partir de 1. O número da parada é a ordem no caminho, e pode ser outro. */
  jogo: number
  rodada: number | null
  serve?: string
}

export interface LugarNoMapa extends LugarDoMapa {
  paradas: readonly ParadaNoMapa[]
}

/**
 * Põe cada jogo no lugar dele. Um jogo que o desenho ainda não conhece entra no último lugar com um
 * ícone comum: aparecer sem desenho próprio é melhor que sumir.
 */
export function juntarMapa(
  desenho: MapaDesenhado,
  jogos: readonly ParadaDoJogo[],
): readonly LugarNoMapa[] {
  let numero = 0
  const conhecidos = new Set<number>()
  const parada = (
    jogo: number,
    icone: ParadaDoMapa['icone'],
    desafio?: boolean,
  ): ParadaNoMapa[] => {
    const dados = jogos[jogo - 1]
    if (!dados) return []
    conhecidos.add(jogo)
    numero += 1
    const { nome, estrelas, rodada = null, rodadas, serve, falta } = dados
    return [{ jogo, numero, nome, icone, estrelas, rodada, rodadas, serve, falta, desafio }]
  }
  const lugares = desenho.lugares
    .map((lugar) => ({
      ...lugar,
      paradas: lugar.paradas.flatMap(({ jogo, icone, desafio }) => parada(jogo, icone, desafio)),
    }))
    .filter((lugar) => lugar.paradas.length)
  const novos = jogos.flatMap((_, i) => (conhecidos.has(i + 1) ? [] : parada(i + 1, Gamepad2)))
  if (!novos.length) return lugares
  const ultimo = lugares.at(-1)
  if (!ultimo?.nome)
    return [...lugares, ...novos.map((nova) => ({ marco: 'mural', paradas: [nova] }))]
  return [...lugares.slice(0, -1), { ...ultimo, paradas: [...ultimo.paradas, ...novos] }]
}

export const paradasDe = (lugares: readonly LugarNoMapa[]) => lugares.flatMap((l) => l.paradas)

/** Terminou de verdade: as três estrelas e nada faltando. */
export const terminada = (p: ParadaNoMapa) => p.estrelas === 3 && !p.falta
export const emAndamento = (p: ParadaNoMapa) =>
  !terminada(p) && (p.rodada != null || (p.estrelas ?? 0) > 0)

/**
 * A parada de agora: a última aberta, se ainda falta alguma coisa nela; senão, a primeira que falta
 * depois dela, dando a volta. `null` quando não falta nenhuma.
 */
export function paradaDeAgora(
  paradas: readonly ParadaNoMapa[],
  ultimoJogo: number | null,
): ParadaNoMapa | null {
  const i = Math.max(
    0,
    paradas.findIndex((p) => p.jogo === ultimoJogo),
  )
  return [...paradas.slice(i), ...paradas.slice(0, i)].find((p) => (p.estrelas ?? 0) < 3) ?? null
}

/** O que o convite diz antes do nome: a rodada só entra do Inventor em diante. */
export function acaoDoConvite(faixa: AgeBand, agora: ParadaNoMapa | null, comecou: boolean) {
  if (!agora) return 'Jogar de novo'
  if (!comecou) return 'Começar'
  const rodada = agora.rodada ?? ((agora.estrelas ?? 0) > 0 ? (agora.estrelas ?? 0) + 1 : null)
  return rodada && desde(faixa, 'inventor') ? `Continuar, rodada ${rodada} de 3` : 'Continuar'
}

/** Educação financeira, do Construtor em diante, tem o mapa em duas partes. */
export const LUGARES_POR_PARTE = 5
/** A segunda parte fica com todos os outros lugares, mesmo quando são mais que cinco. */
export const parteDoLugar = (indice: number) => (indice < LUGARES_POR_PARTE ? 0 : 1)
export function partesDoMapa(faixa: AgeBand, materia: Materia): readonly [string, string] | null {
  if (materia !== 'financas' || !desde(faixa, 'construtor')) return null
  return desde(faixa, 'arquiteto') ? ['Fundamentos', 'Aplicações'] : ['Dia a dia', 'Investigações']
}

export const MATERIAS = {
  matematica: { nome: 'Matemática', cor: 'azul', final: 'Simulado final' },
  financas: { nome: 'Educação financeira', cor: 'verde', final: 'Revisão final' },
  empreendedorismo: { nome: 'Empreendedorismo', cor: 'laranja', final: 'Desafio final' },
  digitacao: { nome: 'Digitação', cor: 'azul', final: 'Desafio final' },
  computacao: { nome: 'Computação', cor: 'roxo', final: 'Simulado final' },
} as const satisfies Record<Materia, { nome: string; cor: string; final: string }>

export const NOME_DO_NIVEL = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
} as const

const semAcento = (texto: string) =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim()

export type Filtro = 'todas' | 'andamento' | 'fazer' | 'feitas'

/** "Todas as paradas": o que combina com a busca e com o filtro, sem perder o lugar de cada uma. */
export function filtrarLugares(
  lugares: readonly LugarNoMapa[],
  { busca = '', filtro = 'todas' }: { busca?: string; filtro?: Filtro },
): readonly LugarNoMapa[] {
  const alvo = semAcento(busca)
  const serve = (p: ParadaNoMapa, lugar: LugarNoMapa) =>
    (!alvo ||
      String(p.numero) === alvo ||
      [p.nome, p.serve, lugar.nome].some((t) => t && semAcento(t).includes(alvo))) &&
    (filtro === 'todas' ||
      (filtro === 'feitas'
        ? terminada(p)
        : filtro === 'andamento'
          ? emAndamento(p)
          : !terminada(p) && !emAndamento(p)))
  return lugares
    .map((lugar) => ({ ...lugar, paradas: lugar.paradas.filter((p) => serve(p, lugar)) }))
    .filter((lugar) => lugar.paradas.length)
}
