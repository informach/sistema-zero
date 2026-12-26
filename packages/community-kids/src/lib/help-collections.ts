import type { HelpCollectionIcon, HelpCollectionTone } from '@sistemazero/core/help'
import type { CreativeToolId } from '@sistemazero/core/journey'
import type { CorDeFuncao } from '@sistemazero/member-shell/components/kids'
import {
  Blocks,
  BookOpen,
  Box,
  Compass,
  Gamepad2,
  Lightbulb,
  type LucideIcon,
  Palette,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react'

/**
 * A APRESENTAÇÃO das coleções do "Como fazer". A coleção mora no banco com um `icon` e um
 * `tone` das allowlists do core; aqui cada nome vira o ícone do lucide e a cor do lugar.
 *
 * ⚠️ São `Record`s completos de propósito: ícone ou tom novo no core sem entrada aqui é erro
 * de tipo, não um cartão sem cor.
 */
export const HELP_COLLECTION_ICON: Record<HelpCollectionIcon, LucideIcon> = {
  compass: Compass,
  palette: Palette,
  blocks: Blocks,
  lightbulb: Lightbulb,
  box: Box,
  gamepad: Gamepad2,
  sparkles: Sparkles,
  book: BookOpen,
  users: Users,
  user: UserRound,
}

const COR_DO_TOM: Record<Exclude<HelpCollectionTone, 'marca'>, CorDeFuncao> = {
  estudio: 'azul',
  pinta: 'roxo',
  pensa: 'laranja',
  molda: 'teal',
}

/** A cor do lugar de que o assunto fala. As coleções da plataforma se dividem entre gente e aprender. */
export function corDoAssunto(tom: HelpCollectionTone, icone: HelpCollectionIcon): CorDeFuncao {
  if (tom !== 'marca') return COR_DO_TOM[tom] ?? 'azul'
  return icone === 'user' || icone === 'users' ? 'rosa' : 'verde'
}

/** A ferramenta de um tutorial (`toolRef`): o nome, a página, o desenho e o convite da Faísca. */
export const HELP_TOOL_INFO: Record<
  CreativeToolId,
  { label: string; href: string; icone: LucideIcon; convite: string }
> = {
  'estudio-completo': { label: 'Estúdio', href: '/estudio', icone: Blocks, convite: 'Ir criar' },
  pinta: { label: 'Pinta', href: '/pinta', icone: Palette, convite: 'Ir desenhar' },
  pensa: { label: 'Pensa', href: '/pensa', icone: Lightbulb, convite: 'Ir ter uma ideia' },
  molda: { label: 'Molda', href: '/molda', icone: Box, convite: 'Ir montar' },
}
