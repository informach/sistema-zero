import {
  ArrowRightLeft,
  Bot,
  Box,
  Building2,
  Calculator,
  CalendarDays,
  ChartColumn,
  ChartPie,
  Clock,
  Coins,
  CupSoda,
  Dice5,
  Divide,
  FlipHorizontal2,
  Hash,
  KeyRound,
  MapPin,
  MoveHorizontal,
  Package,
  Pencil,
  Repeat,
  RotateCw,
  Route,
  Ruler,
  Sandwich,
  Scale,
  Search,
  Shapes,
  Ship,
  Shuffle,
  Sprout,
  Sticker,
  Target,
  TrainFront,
  Truck,
} from 'lucide-react'
import type { MapasDaMateria } from './tipos'

export default {
  basico: {
    lugares: [
      {
        nome: 'Contar e comparar',
        marco: 'Contar e comparar',
        paradas: [
          { jogo: 1, icone: Sticker },
          { jogo: 2, icone: TrainFront },
          { jogo: 3, icone: RotateCw },
          { jogo: 4, icone: Pencil },
        ],
      },
      {
        nome: 'Medir e organizar',
        marco: 'Medir e organizar',
        paradas: [
          { jogo: 5, icone: Ruler },
          { jogo: 6, icone: Bot },
          { jogo: 7, icone: Shuffle },
          { jogo: 8, icone: ChartColumn },
        ],
      },
      {
        nome: 'Igualdades e caminhos',
        marco: 'Igualdades e caminhos',
        paradas: [
          { jogo: 9, icone: Scale },
          { jogo: 10, icone: Route },
          { jogo: 11, icone: Shapes },
          { jogo: 12, icone: Repeat },
        ],
      },
      {
        nome: 'Garantir e operar',
        marco: 'Garantir e operar',
        paradas: [
          { jogo: 13, icone: Dice5 },
          { jogo: 14, icone: KeyRound },
          { jogo: 15, icone: Package },
          { jogo: 16, icone: Ruler },
        ],
      },
      {
        nome: 'Tempo e números grandes',
        marco: 'Tempo e números grandes',
        paradas: [
          { jogo: 17, icone: CalendarDays },
          { jogo: 18, icone: Hash },
          { jogo: 19, icone: Box },
          { jogo: 20, icone: MapPin },
        ],
      },
      {
        nome: 'Contas e partes',
        marco: 'Contas e partes',
        paradas: [
          { jogo: 21, icone: ArrowRightLeft },
          { jogo: 22, icone: Sprout },
          { jogo: 23, icone: Sandwich },
          { jogo: 24, icone: ChartPie },
        ],
      },
      {
        nome: 'Formas e horas',
        marco: 'Formas e horas',
        paradas: [
          { jogo: 25, icone: Shapes },
          { jogo: 26, icone: Shapes },
          { jogo: 27, icone: FlipHorizontal2 },
          { jogo: 28, icone: Clock },
        ],
      },
      {
        nome: 'Medidas e pistas',
        marco: 'Medidas e pistas',
        paradas: [
          { jogo: 29, icone: CupSoda },
          { jogo: 30, icone: Dice5 },
          { jogo: 31, icone: ChartColumn },
          { jogo: 32, icone: Search },
        ],
      },
    ],
  },
  intermediario: {
    lugares: [
      {
        nome: 'Contar e comparar',
        marco: 'Contar e comparar',
        paradas: [
          { jogo: 1, icone: Hash },
          { jogo: 2, icone: TrainFront },
          { jogo: 3, icone: Shapes },
          { jogo: 4, icone: Pencil },
        ],
      },
      {
        nome: 'Medir e organizar',
        marco: 'Medir e organizar',
        paradas: [
          { jogo: 5, icone: Ruler },
          { jogo: 6, icone: Bot },
          { jogo: 7, icone: Shuffle },
          { jogo: 8, icone: ChartColumn },
        ],
      },
      {
        nome: 'Igualdades e caminhos',
        marco: 'Igualdades e caminhos',
        paradas: [
          { jogo: 9, icone: Scale },
          { jogo: 10, icone: Shapes },
          { jogo: 11, icone: FlipHorizontal2 },
          { jogo: 12, icone: Repeat },
        ],
      },
      {
        nome: 'Garantir e operar',
        marco: 'Garantir e operar',
        paradas: [
          { jogo: 13, icone: Dice5 },
          { jogo: 14, icone: KeyRound },
          { jogo: 15, icone: ChartPie },
          { jogo: 16, icone: Scale },
        ],
      },
      {
        nome: 'Tempo e números grandes',
        marco: 'Tempo e números grandes',
        paradas: [
          { jogo: 17, icone: CalendarDays },
          { jogo: 18, icone: Target },
          { jogo: 19, icone: Box },
          { jogo: 20, icone: Route },
        ],
      },
      {
        nome: 'Contas e partes',
        marco: 'Contas e partes',
        paradas: [
          { jogo: 21, icone: ArrowRightLeft },
          { jogo: 22, icone: Sprout },
          { jogo: 23, icone: Ship },
          { jogo: 24, icone: ChartPie },
        ],
      },
      {
        nome: 'Formas e horas',
        marco: 'Formas e horas',
        paradas: [
          { jogo: 25, icone: Box },
          { jogo: 26, icone: Shapes },
          { jogo: 27, icone: FlipHorizontal2 },
          { jogo: 28, icone: TrainFront },
        ],
      },
      {
        nome: 'Medidas e pistas',
        marco: 'Medidas e pistas',
        paradas: [
          { jogo: 29, icone: Ruler },
          { jogo: 30, icone: Dice5 },
          { jogo: 31, icone: ChartColumn },
          { jogo: 32, icone: Search },
        ],
      },
    ],
  },
  avancado: {
    lugares: [
      {
        nome: 'Contar e comparar',
        marco: 'Contar e comparar',
        paradas: [
          { jogo: 1, icone: Target },
          { jogo: 2, icone: Repeat },
          { jogo: 3, icone: Box },
          { jogo: 4, icone: Calculator },
        ],
      },
      {
        nome: 'Medir e organizar',
        marco: 'Medir e organizar',
        paradas: [
          { jogo: 5, icone: Ruler },
          { jogo: 6, icone: RotateCw },
          { jogo: 7, icone: KeyRound },
          { jogo: 8, icone: ChartColumn },
        ],
      },
      {
        nome: 'Igualdades e caminhos',
        marco: 'Igualdades e caminhos',
        paradas: [
          { jogo: 9, icone: ArrowRightLeft },
          { jogo: 10, icone: Route },
          { jogo: 11, icone: ChartPie },
          { jogo: 12, icone: Clock },
        ],
      },
      {
        nome: 'Garantir e operar',
        marco: 'Garantir e operar',
        paradas: [
          { jogo: 13, icone: Box },
          { jogo: 14, icone: Search },
          { jogo: 15, icone: Divide },
          { jogo: 16, icone: Ruler },
        ],
      },
      {
        nome: 'Tempo e números grandes',
        marco: 'Tempo e números grandes',
        paradas: [
          { jogo: 17, icone: CalendarDays },
          { jogo: 18, icone: Shapes },
          { jogo: 19, icone: Hash },
          { jogo: 20, icone: MoveHorizontal },
        ],
      },
      {
        nome: 'Contas e partes',
        marco: 'Contas e partes',
        paradas: [
          { jogo: 21, icone: Search },
          { jogo: 22, icone: Sprout },
          { jogo: 23, icone: Coins },
          { jogo: 24, icone: Route },
        ],
      },
      {
        nome: 'Formas e horas',
        marco: 'Formas e horas',
        paradas: [
          { jogo: 25, icone: Building2 },
          { jogo: 26, icone: Search },
          { jogo: 27, icone: FlipHorizontal2 },
          { jogo: 28, icone: CalendarDays },
        ],
      },
      {
        nome: 'Medidas e pistas',
        marco: 'Medidas e pistas',
        paradas: [
          { jogo: 29, icone: Truck },
          { jogo: 30, icone: Dice5 },
          { jogo: 31, icone: ChartColumn },
          { jogo: 32, icone: Search },
        ],
      },
    ],
  },
} satisfies MapasDaMateria
