import {
  BadgeCheck,
  Binary,
  BookOpen,
  Clapperboard,
  ClipboardCheck,
  Cloud,
  Cpu,
  FileSearch,
  Grid3x3,
  LayoutGrid,
  ListOrdered,
  NotebookPen,
  PackageCheck,
  Palette,
  PanelsTopLeft,
  Printer,
  Puzzle,
  Repeat2,
  Route,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  Waypoints,
  Wifi,
} from 'lucide-react'
import type { MapasDaMateria } from './tipos'

export default {
  basico: {
    lugares: [
      {
        nome: 'Organize a feira',
        marco: 'Organize a feira',
        paradas: [
          { jogo: 1, icone: LayoutGrid },
          { jogo: 2, icone: ListOrdered },
        ],
      },
      {
        nome: 'Monte a cabine',
        marco: 'Monte a cabine',
        paradas: [
          { jogo: 3, icone: Cpu },
          { jogo: 4, icone: ScanLine },
        ],
      },
      {
        nome: 'Prepare o guia',
        marco: 'Prepare o guia',
        paradas: [
          { jogo: 5, icone: FileSearch },
          { jogo: 6, icone: NotebookPen },
        ],
      },
    ],
  },
  intermediario: {
    lugares: [
      {
        nome: 'Regras e caminhos',
        marco: 'Regras e caminhos',
        paradas: [
          { jogo: 1, icone: PackageCheck },
          { jogo: 2, icone: Ticket },
          { jogo: 3, icone: Waypoints },
        ],
      },
      {
        nome: 'Crie o mural',
        marco: 'Crie o mural',
        paradas: [
          { jogo: 4, icone: Binary },
          { jogo: 5, icone: Palette },
          { jogo: 6, icone: ClipboardCheck },
          { jogo: 7, icone: BadgeCheck },
        ],
      },
      {
        nome: 'Máquinas em equipe',
        marco: 'Máquinas em equipe',
        paradas: [
          { jogo: 8, icone: Cloud },
          { jogo: 9, icone: Printer },
          { jogo: 10, icone: Cpu },
          { jogo: 11, icone: Repeat2 },
        ],
      },
    ],
  },
  avancado: {
    lugares: [
      {
        nome: 'Prepare a feira',
        marco: 'Prepare a feira',
        paradas: [
          { jogo: 1, icone: Grid3x3 },
          { jogo: 2, icone: LayoutGrid },
          { jogo: 3, icone: Ticket },
          { jogo: 4, icone: Puzzle },
        ],
      },
      {
        nome: 'Investigue e crie',
        marco: 'Investigue e crie',
        paradas: [
          { jogo: 5, icone: Route },
          { jogo: 6, icone: Search },
          { jogo: 7, icone: PanelsTopLeft },
          { jogo: 8, icone: Wifi },
        ],
      },
      {
        nome: 'Receba a turma',
        marco: 'Receba a turma',
        paradas: [
          { jogo: 9, icone: BookOpen },
          { jogo: 10, icone: ShieldCheck },
          { jogo: 11, icone: Clapperboard },
          { jogo: 12, icone: Sparkles },
          { jogo: 13, icone: Users },
        ],
      },
    ],
  },
} satisfies MapasDaMateria
