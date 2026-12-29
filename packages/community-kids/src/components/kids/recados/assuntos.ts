import type { CorDeFuncao } from '@sistemazero/member-shell/components/kids'
import { Blocks, BookOpen, type LucideIcon, Mail, Pencil, Video } from 'lucide-react'
import type { TeacherThreadContext } from '@/lib/types'

export const RECADOS = '/recados'
export const SEM_TITULO = 'Conversa com a equipe'

/** Do que o recado fala: a palavra, a figura e a cor do lugar. */
export const SOBRE: Record<
  TeacherThreadContext,
  { nome: string; icone: LucideIcon; cor: CorDeFuncao }
> = {
  lesson_section: { nome: 'Sua dúvida', icone: BookOpen, cor: 'verde' },
  studio_submission: { nome: 'Seu jogo', icone: Blocks, cor: 'azul' },
  mural_publication: { nome: 'Seu jogo', icone: Blocks, cor: 'azul' },
  general: { nome: 'Recado', icone: Mail, cor: 'noite' },
  pinta_recovery: { nome: 'Seu desenho', icone: Pencil, cor: 'roxo' },
  workshop_occurrence: { nome: 'Oficina', icone: Video, cor: 'teal' },
}
