import {
  Accessibility,
  Bell,
  Blocks,
  Bot,
  ChartNoAxesColumn,
  CircuitBoard,
  ClipboardList,
  Clock,
  CodeXml,
  ListOrdered,
  Megaphone,
  MessagesSquare,
  Network,
  Newspaper,
  PanelsTopLeft,
  Router,
  Scale,
  SearchCode,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Workflow,
} from 'lucide-react'
import type { MapasDaMateria } from './tipos'

export default {
  basico: {
    lugares: [
      {
        nome: 'Modelos e dados',
        marco: 'Modelos e dados',
        paradas: [
          { jogo: 1, icone: ListOrdered },
          { jogo: 2, icone: ChartNoAxesColumn },
          { jogo: 3, icone: Blocks },
        ],
      },
      {
        nome: 'Tecnologia e sociedade',
        marco: 'Tecnologia e sociedade',
        paradas: [
          { jogo: 4, icone: ShieldCheck },
          { jogo: 5, icone: SlidersHorizontal },
          { jogo: 6, icone: Newspaper },
        ],
      },
      {
        nome: 'Comunicação e saúde',
        marco: 'Comunicação e saúde',
        paradas: [
          { jogo: 7, icone: PanelsTopLeft },
          { jogo: 8, icone: Bell },
        ],
      },
    ],
  },
  intermediario: {
    lugares: [
      {
        nome: 'Sistemas e custo',
        marco: 'Sistemas e custo',
        paradas: [
          { jogo: 1, icone: Workflow },
          { jogo: 2, icone: SearchCode },
          { jogo: 3, icone: Router },
          { jogo: 11, icone: Scale },
        ],
      },
      {
        nome: 'Dados e experiência',
        marco: 'Dados e experiência',
        paradas: [
          { jogo: 4, icone: Sparkles },
          { jogo: 5, icone: ChartNoAxesColumn },
          { jogo: 6, icone: Accessibility },
          { jogo: 12, icone: Bot },
        ],
      },
      {
        nome: 'Comunidades digitais',
        marco: 'Comunidades digitais',
        paradas: [
          { jogo: 7, icone: Network },
          { jogo: 8, icone: Megaphone },
          { jogo: 9, icone: MessagesSquare },
          { jogo: 10, icone: ShieldCheck },
        ],
      },
    ],
  },
  avancado: {
    lugares: [
      {
        nome: 'Código e controle',
        marco: 'Código e controle',
        paradas: [
          { jogo: 1, icone: CodeXml },
          { jogo: 2, icone: Clock },
          { jogo: 3, icone: CircuitBoard },
        ],
      },
      {
        nome: 'Projeto e defesa',
        marco: 'Projeto e defesa',
        paradas: [
          { jogo: 4, icone: ClipboardList },
          { jogo: 5, icone: Megaphone },
        ],
      },
      {
        nome: 'Direitos e publicação',
        marco: 'Direitos e publicação',
        paradas: [
          { jogo: 6, icone: ShieldCheck },
          { jogo: 7, icone: PanelsTopLeft },
        ],
      },
    ],
  },
} satisfies MapasDaMateria
