import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  CaseSensitive,
  FilePenLine,
  Hand,
  Keyboard,
  ListChecks,
  type LucideIcon,
  ScanText,
  Space,
  TextCursor,
  WholeWord,
} from 'lucide-react'
import type { MapasDaMateria } from './tipos'

const marcos = {
  faisca: ['arvore', 'cabana', 'castelo'],
  explorador: ['escola', 'tenda', 'farol'],
  construtor: ['estufa', 'feira', 'placas'],
  inventor: ['laboratorio', 'robo', 'foguete'],
  arquiteto: ['fabrica', 'ponte', 'palco'],
  visionario: ['agenda', 'barras', 'trofeu'],
  realizador: ['mercado', 'banco', 'biblioteca'],
} as const

export function mapasDeDigitacao(faixa: AgeBand): MapasDaMateria {
  function nivel(...icones: [LucideIcon, LucideIcon, LucideIcon]) {
    return {
      lugares: icones.map((icone, i) => ({
        marco: marcos[faixa][i]!,
        paradas: [{ jogo: i + 1, icone }],
      })),
    }
  }
  return {
    basico: nivel(Keyboard, Hand, WholeWord),
    intermediario: nivel(CaseSensitive, Space, TextCursor),
    avancado: nivel(ScanText, FilePenLine, ListChecks),
  }
}
