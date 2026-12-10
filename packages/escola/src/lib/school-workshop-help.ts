/**
 * E-7, a ajuda das oficinas no Escola: o "Preciso de ajuda" que a criança pede num encontro chega à
 * educadora que pode conduzir ou ajudar a turma (o Members decide). Tipos e frases puros (as telas
 * e o teste usam direto).
 */

export interface SchoolWorkshopHelpItem {
  id: string
  title: string
  workshopTitle: string
  learnerName: string
  workflowStatus: string
  lastMessageAt: string
  unread: boolean
}

export interface SchoolWorkshopHelpMessage {
  id: string
  authorRole: string
  authorName: string | null
  mine: boolean
  body: string
  spoken: boolean
  createdAt: string
}

export interface SchoolWorkshopHelpConversationView {
  conversation: SchoolWorkshopHelpItem
  messages: SchoolWorkshopHelpMessage[]
  nextCursor: { sequence: number } | null
}

/** A situação da conversa em texto (estado sempre com texto). */
export function helpStatusText(item: Pick<SchoolWorkshopHelpItem, 'workflowStatus' | 'unread'>) {
  if (item.unread) return 'Pedido novo da criança'
  if (item.workflowStatus === 'waiting_student') return 'Respondido'
  if (item.workflowStatus === 'resolved') return 'Resolvido'
  return 'Esperando resposta'
}

/** Quem escreveu cada recado, do ponto de vista da educadora. */
export function helpAuthorText(message: SchoolWorkshopHelpMessage, learnerName: string) {
  if (message.authorRole === 'student')
    return message.spoken ? `${learnerName} (falou)` : learnerName
  if (message.mine) return 'Você'
  return message.authorName?.trim() || 'Equipe'
}

/** O resumo da lista para a página das Oficinas. */
export function helpSummary(items: readonly SchoolWorkshopHelpItem[]) {
  const unread = items.filter((item) => item.unread).length
  if (!items.length) return 'Nenhum pedido de ajuda das crianças nas suas oficinas.'
  if (!unread)
    return `${items.length === 1 ? '1 conversa' : `${items.length} conversas`}, nenhuma esperando você.`
  return unread === 1 ? '1 pedido novo de ajuda.' : `${unread} pedidos novos de ajuda.`
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isHelpItem(value: unknown): value is SchoolWorkshopHelpItem {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    UUID.test(item.id) &&
    typeof item.title === 'string' &&
    typeof item.workshopTitle === 'string' &&
    typeof item.learnerName === 'string' &&
    typeof item.workflowStatus === 'string' &&
    typeof item.lastMessageAt === 'string' &&
    typeof item.unread === 'boolean'
  )
}
