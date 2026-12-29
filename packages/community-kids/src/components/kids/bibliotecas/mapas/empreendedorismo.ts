import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  Apple,
  CalendarDays,
  ChartColumn,
  Coins,
  CupSoda,
  FileText,
  FlaskConical,
  Hammer,
  HandHeart,
  Handshake,
  Lightbulb,
  ListChecks,
  type LucideIcon,
  Megaphone,
  Package,
  Receipt,
  Recycle,
  Search,
  ShoppingBasket,
  Store,
  Sun,
  Target,
  Truck,
  Users,
  Wallet,
} from 'lucide-react'
import type { MapasDaMateria } from './tipos'

type Trio = [LucideIcon, LucideIcon, LucideIcon]
const bancadas: Record<AgeBand, [string, string, string, ...Trio]> = {
  faisca: ['arvore', 'tenda', 'feira', Apple, ShoppingBasket, HandHeart],
  explorador: ['tenda', 'mercado', 'banco', Coins, Store, Receipt],
  construtor: ['estufa', 'feira', 'placas', CupSoda, Sun, ChartColumn],
  inventor: ['escola', 'laboratorio', 'robo', Lightbulb, Hammer, FlaskConical],
  arquiteto: ['fabrica', 'agenda', 'ponte', Package, CalendarDays, Truck],
  visionario: ['palco', 'barras', 'trofeu', Recycle, Megaphone, Users],
  realizador: ['biblioteca', 'banco', 'mercado', FileText, Wallet, Handshake],
}
export function mapasDaOficina(faixa: AgeBand): MapasDaMateria {
  const [um, dois, tres, a, b, c] = bancadas[faixa]
  function nivel(icones: Trio) {
    return {
      lugares: icones.map((icone, i) => ({
        marco: [um, dois, tres][i]!,
        paradas: [{ jogo: i + 1, icone }],
      })),
    }
  }
  return {
    basico: nivel([a, b, c]),
    intermediario: nivel([Search, a, b]),
    avancado: nivel([c, ListChecks, Target]),
  }
}
