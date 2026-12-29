import {
  Blocks,
  CloudRain,
  Coins,
  Folder,
  Gauge,
  Globe,
  HeartHandshake,
  KeyRound,
  ListOrdered,
  LockKeyhole,
  MessagesSquare,
  Network,
  Newspaper,
  Package,
  Printer,
  Radio,
  Recycle,
  Search,
  Split,
  Thermometer,
  Trophy,
} from 'lucide-react'
import type { MapasDaMateria } from './tipos'

export default {
  basico: {
    lugares: [
      { marco: 'placar', paradas: [{ jogo: 1, icone: Trophy }] },
      { marco: 'antena', paradas: [{ jogo: 2, icone: Network }] },
      { marco: 'foguete', paradas: [{ jogo: 3, icone: MessagesSquare }] },
      { marco: 'palco', paradas: [{ jogo: 4, icone: HeartHandshake }] },
      { marco: 'fabrica', paradas: [{ jogo: 5, icone: Split }] },
      { marco: 'mural', paradas: [{ jogo: 6, icone: ListOrdered }] },
    ],
  },
  intermediario: {
    lugares: [
      { marco: 'cofrinho', paradas: [{ jogo: 1, icone: Coins }] },
      { marco: 'biblioteca', paradas: [{ jogo: 2, icone: Search }] },
      { marco: 'antena', paradas: [{ jogo: 3, icone: Network }] },
      { marco: 'cabine', paradas: [{ jogo: 4, icone: Folder }] },
      { marco: 'escudo', paradas: [{ jogo: 5, icone: KeyRound }] },
      { marco: 'palco', paradas: [{ jogo: 6, icone: MessagesSquare }] },
      { marco: 'servidor', paradas: [{ jogo: 7, icone: Globe }] },
      { marco: 'relogio', paradas: [{ jogo: 8, icone: Printer }] },
    ],
  },
  avancado: {
    lugares: [
      { marco: 'estufa', paradas: [{ jogo: 1, icone: CloudRain }] },
      { marco: 'laboratorio', paradas: [{ jogo: 2, icone: Gauge }] },
      { marco: 'antena', paradas: [{ jogo: 3, icone: Radio }] },
      { marco: 'fabrica', paradas: [{ jogo: 4, icone: Recycle }] },
      { marco: 'robo', paradas: [{ jogo: 5, icone: Package }] },
      { marco: 'mural', paradas: [{ jogo: 6, icone: Newspaper }] },
      { marco: 'cubos', paradas: [{ jogo: 7, icone: Blocks }] },
      { marco: 'observatorio', paradas: [{ jogo: 8, icone: Thermometer }] },
      { marco: 'escudo', paradas: [{ jogo: 9, icone: LockKeyhole }] },
    ],
  },
} satisfies MapasDaMateria
