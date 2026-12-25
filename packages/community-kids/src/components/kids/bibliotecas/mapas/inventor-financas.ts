import {
  ArrowRightLeft,
  Bike,
  BookOpen,
  CalendarDays,
  ChartLine,
  ChartPie,
  Clock,
  Coins,
  CupSoda,
  Factory,
  FileText,
  Gauge,
  Globe,
  House,
  IdCard,
  Landmark,
  Milk,
  Pencil,
  PiggyBank,
  School,
  ShieldCheck,
  ShoppingBasket,
  Smartphone,
  Sprout,
  Store,
  Tag,
  Users,
  Wallet,
} from 'lucide-react'
import type { MapasDaMateria } from './tipos'

export default {
  basico: {
    lugares: [
      {
        nome: 'Dinheiro e escolhas',
        marco: 'Dinheiro e escolhas',
        paradas: [
          { jogo: 1, icone: Wallet },
          { jogo: 2, icone: IdCard },
          { jogo: 3, icone: Smartphone },
          { jogo: 4, icone: IdCard },
          { jogo: 5, icone: ShoppingBasket },
        ],
      },
      {
        nome: 'Metas e cálculos',
        marco: 'Metas e cálculos',
        paradas: [
          { jogo: 6, icone: PiggyBank },
          { jogo: 7, icone: ChartLine },
          { jogo: 8, icone: Tag },
          { jogo: 9, icone: Sprout },
          { jogo: 10, icone: ChartLine },
        ],
      },
      {
        nome: 'Preços e economia',
        marco: 'Preços e economia',
        paradas: [
          { jogo: 11, icone: CalendarDays },
          { jogo: 12, icone: ShoppingBasket },
          { jogo: 13, icone: Landmark },
          { jogo: 14, icone: Factory },
        ],
      },
      {
        nome: 'Poupar e investir',
        marco: 'Poupar e investir',
        paradas: [
          { jogo: 15, icone: Milk },
          { jogo: 16, icone: FileText },
          { jogo: 17, icone: FileText },
          { jogo: 18, icone: ShoppingBasket },
        ],
      },
      {
        nome: 'Dinheiro e proteção',
        marco: 'Dinheiro e proteção',
        paradas: [
          { jogo: 19, icone: Milk },
          { jogo: 20, icone: Landmark },
          { jogo: 21, icone: Landmark },
          { jogo: 22, icone: FileText },
        ],
      },
      {
        nome: 'Escolhas conscientes',
        marco: 'Escolhas conscientes',
        paradas: [
          { jogo: 23, icone: ChartPie },
          { jogo: 24, icone: Store },
          { jogo: 25, icone: Clock },
          { jogo: 26, icone: Pencil },
        ],
      },
      {
        nome: 'Regras e prazos',
        marco: 'Regras e prazos',
        paradas: [
          { jogo: 27, icone: Landmark },
          { jogo: 28, icone: FileText },
          { jogo: 29, icone: Landmark },
          { jogo: 30, icone: Gauge },
          { jogo: 31, icone: School },
        ],
      },
      {
        nome: 'Planos para o futuro',
        marco: 'Planos para o futuro',
        paradas: [
          { jogo: 32, icone: Clock },
          { jogo: 33, icone: House },
          { jogo: 34, icone: Users },
          { jogo: 35, icone: Landmark },
          { jogo: 36, icone: House },
        ],
      },
      {
        nome: 'Retorno e proteção',
        marco: 'Retorno e proteção',
        paradas: [
          { jogo: 37, icone: ChartLine },
          { jogo: 38, icone: ChartLine },
          { jogo: 39, icone: Gauge },
          { jogo: 40, icone: ShieldCheck },
        ],
      },
      {
        nome: 'Laboratórios',
        marco: 'Laboratórios',
        paradas: [
          { jogo: 41, icone: Wallet },
          { jogo: 42, icone: Sprout },
          { jogo: 43, icone: ShoppingBasket },
          { jogo: 44, icone: Clock },
          { jogo: 45, icone: Tag },
          { jogo: 46, icone: Landmark },
        ],
      },
    ],
  },
  intermediario: {
    lugares: [
      {
        nome: 'Dinheiro e escolhas',
        marco: 'Dinheiro e escolhas',
        paradas: [
          { jogo: 1, icone: ArrowRightLeft },
          { jogo: 2, icone: Smartphone },
          { jogo: 3, icone: Bike },
          { jogo: 4, icone: Wallet },
          { jogo: 5, icone: Store },
        ],
      },
      {
        nome: 'Metas e cálculos',
        marco: 'Metas e cálculos',
        paradas: [
          { jogo: 6, icone: PiggyBank },
          { jogo: 7, icone: BookOpen },
          { jogo: 8, icone: Tag },
          { jogo: 9, icone: Coins },
          { jogo: 10, icone: Sprout },
        ],
      },
      {
        nome: 'Preços e economia',
        marco: 'Preços e economia',
        paradas: [
          { jogo: 11, icone: CalendarDays },
          { jogo: 12, icone: ShoppingBasket },
          { jogo: 13, icone: Landmark },
          { jogo: 14, icone: Store },
        ],
      },
      {
        nome: 'Poupar e investir',
        marco: 'Poupar e investir',
        paradas: [
          { jogo: 15, icone: Milk },
          { jogo: 16, icone: Clock },
          { jogo: 17, icone: FileText },
          { jogo: 18, icone: Gauge },
        ],
      },
      {
        nome: 'Dinheiro e proteção',
        marco: 'Dinheiro e proteção',
        paradas: [
          { jogo: 19, icone: Milk },
          { jogo: 20, icone: Landmark },
          { jogo: 21, icone: Factory },
          { jogo: 22, icone: ShieldCheck },
        ],
      },
      {
        nome: 'Escolhas conscientes',
        marco: 'Escolhas conscientes',
        paradas: [
          { jogo: 23, icone: ChartPie },
          { jogo: 24, icone: ChartLine },
          { jogo: 25, icone: Tag },
          { jogo: 26, icone: FileText },
        ],
      },
      {
        nome: 'Regras e prazos',
        marco: 'Regras e prazos',
        paradas: [
          { jogo: 27, icone: Landmark },
          { jogo: 28, icone: ShoppingBasket },
          { jogo: 29, icone: CalendarDays },
          { jogo: 30, icone: FileText },
          { jogo: 31, icone: CalendarDays },
        ],
      },
      {
        nome: 'Planos para o futuro',
        marco: 'Planos para o futuro',
        paradas: [
          { jogo: 32, icone: Clock },
          { jogo: 33, icone: House },
          { jogo: 34, icone: Landmark },
          { jogo: 35, icone: ShieldCheck },
          { jogo: 36, icone: Sprout },
        ],
      },
      {
        nome: 'Retorno e proteção',
        marco: 'Retorno e proteção',
        paradas: [
          { jogo: 37, icone: ChartLine },
          { jogo: 38, icone: ChartLine },
          { jogo: 39, icone: Milk },
          { jogo: 40, icone: ShieldCheck },
        ],
      },
      {
        nome: 'Laboratórios',
        marco: 'Laboratórios',
        paradas: [
          { jogo: 41, icone: PiggyBank },
          { jogo: 42, icone: ChartLine },
          { jogo: 43, icone: ShoppingBasket },
          { jogo: 44, icone: Clock },
          { jogo: 45, icone: Store },
          { jogo: 46, icone: ChartPie },
        ],
      },
    ],
  },
  avancado: {
    lugares: [
      {
        nome: 'Trocas e escolhas',
        marco: 'Trocas e escolhas',
        paradas: [
          { jogo: 1, icone: Wallet },
          { jogo: 2, icone: Landmark },
          { jogo: 3, icone: Pencil },
          { jogo: 4, icone: Wallet },
          { jogo: 5, icone: CupSoda },
        ],
      },
      {
        nome: 'Metas e cálculos',
        marco: 'Metas e cálculos',
        paradas: [
          { jogo: 6, icone: PiggyBank },
          { jogo: 7, icone: BookOpen },
          { jogo: 8, icone: Tag },
          { jogo: 9, icone: Coins },
          { jogo: 10, icone: Sprout },
        ],
      },
      {
        nome: 'Preços e economia',
        marco: 'Preços e economia',
        paradas: [
          { jogo: 11, icone: CalendarDays },
          { jogo: 12, icone: ShoppingBasket },
          { jogo: 13, icone: Gauge },
          { jogo: 14, icone: Factory },
        ],
      },
      {
        nome: 'Poupar e investir',
        marco: 'Poupar e investir',
        paradas: [
          { jogo: 15, icone: Milk },
          { jogo: 16, icone: ShieldCheck },
          { jogo: 17, icone: FileText },
          { jogo: 18, icone: ChartLine },
        ],
      },
      {
        nome: 'Contratos e proteção',
        marco: 'Contratos e proteção',
        paradas: [
          { jogo: 19, icone: PiggyBank },
          { jogo: 20, icone: Landmark },
          { jogo: 21, icone: Users },
          { jogo: 22, icone: ShieldCheck },
        ],
      },
      {
        nome: 'Escolhas conscientes',
        marco: 'Escolhas conscientes',
        paradas: [
          { jogo: 23, icone: ChartPie },
          { jogo: 24, icone: House },
          { jogo: 25, icone: Smartphone },
          { jogo: 26, icone: FileText },
        ],
      },
      {
        nome: 'Regras e prazos',
        marco: 'Regras e prazos',
        paradas: [
          { jogo: 27, icone: Landmark },
          { jogo: 28, icone: Gauge },
          { jogo: 29, icone: IdCard },
          { jogo: 30, icone: Landmark },
          { jogo: 31, icone: CalendarDays },
        ],
      },
      {
        nome: 'Títulos e fundos',
        marco: 'Títulos e fundos',
        paradas: [
          { jogo: 32, icone: Clock },
          { jogo: 33, icone: Sprout },
          { jogo: 34, icone: Landmark },
          { jogo: 35, icone: ShieldCheck },
          { jogo: 36, icone: House },
        ],
      },
      {
        nome: 'Retorno e limites',
        marco: 'Retorno e limites',
        paradas: [
          { jogo: 37, icone: Globe },
          { jogo: 38, icone: ChartLine },
          { jogo: 39, icone: Milk },
          { jogo: 40, icone: ShieldCheck },
        ],
      },
      {
        nome: 'Laboratórios',
        marco: 'Laboratórios',
        paradas: [
          { jogo: 41, icone: PiggyBank },
          { jogo: 42, icone: ChartLine },
          { jogo: 43, icone: ShoppingBasket },
          { jogo: 44, icone: Clock },
          { jogo: 45, icone: Store },
          { jogo: 46, icone: ChartPie },
        ],
      },
    ],
  },
} satisfies MapasDaMateria
