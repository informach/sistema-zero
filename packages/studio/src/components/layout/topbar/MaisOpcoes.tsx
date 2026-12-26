import { Opcao, Opcoes, PainelDoEditor } from '@sistemazero/ui/kids'
import {
  Box,
  Check,
  Cloud,
  Code,
  Download,
  Eye,
  Folder,
  Globe,
  GraduationCap,
  Image,
  Keyboard,
  type LucideIcon,
  MessageSquare,
  Music,
  Plus,
  Puzzle,
  Redo2,
  SquareTerminal,
  SunMoon,
  Undo2,
} from 'lucide-react'
import type { JSX, ReactNode } from 'react'
import type { MenuSection } from '#ui'
import type { StudioMenuItemId } from './menuLayout'

/** O desenho de cada opção no design system. */
const DESENHO: Record<StudioMenuItemId, LucideIcon> = {
  undo: Undo2,
  redo: Redo2,
  save: Check,
  sync: Cloud,
  extensions: Plus,
  blocksVersion: Puzzle,
  convert: GraduationCap,
  assetsImages: Image,
  assetsSounds: Music,
  assetsModels: Box,
  stage: Eye,
  console: MessageSquare,
  terminal: SquareTerminal,
  exportStudio: Download,
  download: Code,
  export: Globe,
  theme: SunMoon,
  shortcuts: Keyboard,
  projects: Folder,
}

/**
 * As mesmas opções do menu "⋯" (`menuLayout.ts`), num painel ao lado dos blocos, no lugar do jogo.
 * Escolher fecha o painel, menos no que só muda aqui dentro.
 */
export function MaisOpcoes({
  id,
  secoes,
  antes,
  onFechar,
}: {
  id: string
  secoes: readonly MenuSection[]
  /** O que não coube na barra. */
  antes?: ReactNode
  onFechar: () => void
}): JSX.Element {
  return (
    <PainelDoEditor id={id} titulo="Mais opções" largo onFechar={onFechar}>
      {antes}
      {secoes.map((secao) => (
        <Opcoes key={secao.id} nome={secao.label ?? ''}>
          {secao.items.map((item) => (
            <Opcao
              key={item.id}
              icone={DESENHO[item.id as StudioMenuItemId]}
              nome={item.label}
              frase={item.hint}
              ligada={item.active}
              disabled={item.disabled}
              onClick={() => {
                onFechar()
                item.onSelect()
              }}
            />
          ))}
        </Opcoes>
      ))}
    </PainelDoEditor>
  )
}
