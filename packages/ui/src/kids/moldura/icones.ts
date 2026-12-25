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
