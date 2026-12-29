'use client'

import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { desde } from '@sistemazero/member-shell/components/kids'
import type { Materia } from '@sistemazero/ui/kids/mapa'
import {
  Apple,
  ChartColumn,
  ChartLine,
  CloudRain,
  Coins,
  FileText,
  Folder,
  Grid3x3,
  Keyboard,
  type LucideIcon,
  Monitor,
  Pencil,
  PiggyBank,
  Search,
  ShoppingBasket,
  Sprout,
  Store,
} from 'lucide-react'
import { createContext } from 'react'
import type { ParadaDoJogo } from './dados'
import type { Missao } from './estrelas'
import type { LugarDesenhado, MapaDesenhado } from './mapas'

/** As missões do computador das atividades que vieram com a biblioteca do mapa aberto. */
export type MissaoDoLaboratorio = Missao & { href: string }
export const Laboratorios = createContext<readonly MissaoDoLaboratorio[]>([])

type Tres<T> = readonly [T, T, T]
interface Ilha {
  nome: string
  marco: string
  icones: Tres<LucideIcon>
  /** Na Faísca os ícones são os da figura que ela procura. */
  daFaisca: Tres<LucideIcon>
  /** O que cada parada treina: vale nas sete faixas, porque o assunto de cada posição é o mesmo. */
  treina: Tres<string>
}

/** A ilha que o computador das atividades põe no mapa de cada matéria. */
export const ILHA_DO_LABORATORIO: Readonly<Record<Materia, Ilha>> = {
  empreendedorismo: {
    nome: 'Oficina de Ideias',
    marco: 'feira',
    icones: [ShoppingBasket, Coins, ChartLine],
    daFaisca: [Apple, ShoppingBasket, Coins],
    treina: ['Identificar um pedido', 'Testar uma solução', 'Conferir o resultado'],
  },
  digitacao: {
    nome: 'No teclado',
    marco: 'cabine',
    icones: [Keyboard, Pencil, FileText],
    daFaisca: [Keyboard, Pencil, FileText],
    treina: ['Encontrar as teclas', 'Digitar em sequência', 'Revisar o que escreveu'],
  },
  computacao: {
    nome: 'O computador',
    marco: 'cabine',
    icones: [Folder, Search, FileText],
    daFaisca: [Folder, Search, Pencil],
    treina: [
      'Guardar, organizar e achar um arquivo',
      'Procurar uma informação e conferir de onde ela veio',
      'Criar um trabalho, salvar e mostrar para alguém',
    ],
  },
  matematica: {
    nome: 'Laboratório',
    marco: 'laboratorio',
    icones: [Grid3x3, CloudRain, ChartColumn],
    daFaisca: [Sprout, CloudRain, Apple],
    treina: [
      'Medir um espaço contando e calculando',
      'Ler e comparar os dados do tempo',
      'Organizar uma pesquisa e tirar conclusões',
    ],
  },
  financas: {
    nome: 'Banco e mercado',
    marco: 'banco',
    icones: [ShoppingBasket, PiggyBank, ChartLine],
    daFaisca: [Store, PiggyBank, Coins],
    treina: [
      'Comparar o total de uma compra antes de pagar',
      'Planejar quanto guardar até a meta',
      'Decidir com os números na mão',
    ],
  },
}

type DoMapa = { faixa: AgeBand; materia: Materia }

/**
 * O desenho do mapa com a ilha do computador depois das outras. Onde cada jogo tem a própria ilha,
 * sem nome, as três paradas também ficam cada uma na sua. O baú da Faísca continua no fim.
 */
export function comLaboratorio(
  desenho: MapaDesenhado,
  { faixa, materia, jogos, missoes }: DoMapa & { jogos: number; missoes: number },
): MapaDesenhado {
  if (!missoes) return desenho
  const { nome, marco, icones, daFaisca } = ILHA_DO_LABORATORIO[materia]
  const paradas = Array.from({ length: missoes }, (_, i) => ({
    jogo: jogos + i + 1,
    icone: (faixa === 'faisca' ? daFaisca : icones)[i] ?? Monitor,
  }))
  const ilhas: LugarDesenhado[] = desenho.lugares[0]?.nome
    ? [{ nome, marco, paradas }]
    : paradas.map((parada) => ({ marco, paradas: [parada] }))
  const { lugares } = desenho
  const antesDoBau = lugares.at(-1)?.marco === 'bau' ? lugares.length - 1 : lugares.length
  return {
    ...desenho,
    lugares: [...lugares.slice(0, antesDoBau), ...ilhas, ...lugares.slice(antesDoBau)],
  }
}

/** As três rodadas de cada missão, onde o mapa de Computação diz o nome delas. */
const RODADAS = ['Primeiro caso', 'Outro caso', 'Sem ajuda']

/** O que o mapa mostra de cada missão, além das estrelas dela. */
export const paradasDoLaboratorio = (
  jogos: readonly ParadaDoJogo[],
  { faixa, materia }: DoMapa,
): readonly ParadaDoJogo[] =>
  jogos.map((jogo, i) => ({
    ...jogo,
    rodadas: materia === 'computacao' && desde(faixa, 'inventor') ? RODADAS : undefined,
    serve: faixa === 'realizador' ? ILHA_DO_LABORATORIO[materia].treina[i] : undefined,
  }))
