import { Opcao, Opcoes, PainelDoEditor } from '@sistemazero/ui/kids'
import {
  Check,
  Cloud,
  Code,
  Download,
  Eye,
  Folder,
  Globe,
  Image,
  type LucideIcon,
  MessageSquare,
  Music,
  Plus,
  Redo2,
  SunMoon,
  Undo2,
} from 'lucide-react'
import type { JSX, ReactNode } from 'react'
import type { MenuSection } from '#ui'
import type { StudioMenuItemId } from './menuLayout'

/** O desenho de cada opção no design system. O que não está aqui a faixa não tem. */
const DESENHO: Partial<Record<StudioMenuItemId, LucideIcon>> = {
  undo: Undo2,
  redo: Redo2,
  save: Check,
  sync: Cloud,
  extensions: Plus,
  assetsImages: Image,
  assetsSounds: Music,
  stage: Eye,
  console: MessageSquare,
  exportStudio: Download,
  download: Code,
  export: Globe,
  theme: SunMoon,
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
  largura,
  onFechar,
}: {
  id: string
  secoes: readonly MenuSection[]
  /** No celular, o que não coube na barra. */
  antes?: ReactNode
  /** A do lado do jogo, quando ele está à vista: o painel o cobre inteiro. */
  largura?: number
  onFechar: () => void
}): JSX.Element {
  return (
    <PainelDoEditor
      id={id}
      titulo="Mais opções"
      largo
      onFechar={onFechar}
      className="sz-opcoes"
      style={largura ? { width: largura } : undefined}
    >
      {antes}
      {secoes.map((secao) => (
        <Opcoes key={secao.id} nome={secao.label ?? ''}>
          {secao.items.map((item) => (
            <Opcao
              key={item.id}
              icone={DESENHO[item.id as StudioMenuItemId] ?? Folder}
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
