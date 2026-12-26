import {
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  Download,
  Eye,
  FlaskConical,
  Folder,
  Music,
  NotebookPen,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Undo2,
  Users,
} from 'lucide-react'
import { createElement, forwardRef } from 'react'
import type { Icone } from '../tipos'

/** Os desenhos que a moldura usa. Os das peças de cada jogo vêm do próprio jogo. */
export const ICONES = {
  adulto: Users,
  baixar: Download,
  calculadora: Calculator,
  caderno: BookOpen,
  conferir: Check,
  continuar: Play,
  denovo: RefreshCw,
  desfazer: Undo2,
  diario: NotebookPen,
  laboratorio: FlaskConical,
  pausar: Pause,
  projeto: Folder,
  recomecar: RotateCcw,
  seguir: ArrowRight,
  sons: Music,
  ver: Eye,
} as const satisfies Record<string, Icone>

export type NomeDoIcone = keyof typeof ICONES

const guardados = new Map<string, Icone>()

/** O desenho que o jogo já tem em texto (o miolo de um `<svg>` de 24 por 24) vira um ícone das peças. */
export function iconeDeTexto(corpo: string): Icone {
  const guardado = guardados.get(corpo)
  if (guardado) return guardado
  const icone: Icone = forwardRef(
    ({ size: _tamanho, absoluteStrokeWidth: _traco, ...props }, _ref) =>
      createElement('svg', {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        ...props,
        dangerouslySetInnerHTML: { __html: corpo },
      }),
  )
  guardados.set(corpo, icone)
  return icone
}
