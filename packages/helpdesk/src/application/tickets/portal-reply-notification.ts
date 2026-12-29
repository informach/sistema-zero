import type { SendEmailInput } from '../../domain/ports/messaging-gateway.port'
import type { Ticket, TicketPortal } from '../../domain/ticket/ticket'
import type { TicketMessage } from '../../domain/ticket/ticket-message'

/** Chave do template no messaging (`scripts/seed-templates.ts`). NÃO renomear sem o seed. */
export const PORTAL_REPLY_TEMPLATE_KEY = 'helpdesk-reply'
/** P1-14: aviso do caso protegido, sem assunto nem trecho (só o link autenticado). */
export const PROTECTED_REPLY_TEMPLATE_KEY = 'helpdesk-reply-protegido'

/** Origens PÚBLICAS das áreas do aluno (COMMUNITY_URL / KIDS_COMMUNITY_URL). */
export interface PortalUrls {
  adult: string
  kids: string
}

/**
 * Caminho da Ajuda de cada portal. O chamado do portal `kids` foi aberto pelo responsável na área
 * dos pais, que mora no Família desde o corte (proposta Família, fase 2): a resposta leva à Ajuda
 * do Família, a mesma do adulto. Os `/pais/ajuda/atendimento` dos e-mails já enviados redirecionam
 * para lá.
 */
export const PORTAL_HELP_PATH: Record<TicketPortal, string> = {
  adult: '/ajuda',
  kids: '/ajuda',
}

/** Link da Ajuda no Família (`urls.adult`), para os dois portais e para o nulo/legado. */
export function portalHelpUrl(portal: TicketPortal | null, urls: PortalUrls): string {
  const key: TicketPortal = portal ?? 'adult'
  return `${urls.adult.replace(/\/$/, '')}${PORTAL_HELP_PATH[key]}`
}

/** "Olá, Maria!" ou "Olá!" — o nome do solicitante pode vir nulo; nunca expor e-mail. */
export function greetingFor(name: string | null): string {
  const first = name?.trim().split(/\s+/)[0]
  return first ? `Olá, ${first}!` : 'Olá!'
}

/**
 * Aviso de "a equipe respondeu" para o ticket do PORTAL. Leva SÓ o link: o portal
 * é autenticado e o e-mail não; e o remetente padrão do messaging é a própria
 * caixa contato@, então responder ao aviso viraria um chamado separado — o
 * template diz para continuar pela Ajuda. Puro: sem I/O, sem relógio.
 */
export function buildPortalReplyNotification(input: {
  ticket: Ticket
  message: TicketMessage
  urls: PortalUrls
}): SendEmailInput {
  const { ticket, message, urls } = input
  // Relato da criança não tem e-mail nem resposta (a equipe só registra notas).
  if (!ticket.requesterEmail) throw new Error('Chamado sem e-mail não recebe aviso')
  const protectedCase = ticket.protection === 'protected'
  const templateKey = protectedCase ? PROTECTED_REPLY_TEMPLATE_KEY : PORTAL_REPLY_TEMPLATE_KEY
  return {
    templateKey,
    // `recipient.name` é minLength 1 no DTO do messaging; sem o fallback, todo
    // solicitante sem nome viraria 400 engolido pelo warn.
    recipient: {
      name: ticket.requesterName?.trim() || 'Cliente',
      email: ticket.requesterEmail,
    },
    // Caso protegido: o assunto pode revelar o relato a quem lê a caixa de e-mail.
    variables: protectedCase
      ? { saudacao: greetingFor(ticket.requesterName), link: portalHelpUrl(ticket.portal, urls) }
      : {
          saudacao: greetingFor(ticket.requesterName),
          assunto: ticket.subject,
          link: portalHelpUrl(ticket.portal, urls),
        },
    // Por MENSAGEM, não por ticket: duas respostas são dois avisos, de propósito.
    idempotencyKey: `${templateKey}:${message.id}`,
  }
}
