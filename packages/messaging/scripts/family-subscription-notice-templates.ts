import type { CreateTemplateInput } from '../src/domain/template/template.aggregate'

interface EmailBlocks {
  emailLayout(input: {
    preheader: string
    title: string
    content: string
    footerNote: string
  }): string
  p(html: string): string
  ctaButton(label: string, href: string): string
  fallbackLink(href: string): string
}

const FOOTER =
  'Você recebe este aviso porque é um dos adultos da família na assinatura familiar do Sistema Zero.'

/**
 * Aviso aos adultos da família quando a renovação da assinatura do pacote é pausada ou cancelada
 * (Mesa da família, lote 6). O Payments manda UM por adulto atual, inclusive para quem pediu
 * (`quem` = "Você" para ele, o primeiro nome de quem pediu para o outro), com a chave
 * `<modelo>:<assinatura>:<conta>`. `data` é o fim do período já pago (ou o texto "o fim do
 * período já pago" quando ainda não é conhecido); `dias` é o lembrete da pausa.
 */
export function familySubscriptionNoticeTemplates(
  blocks: EmailBlocks,
): Array<Omit<CreateTemplateInput, 'id' | 'now'>> {
  const pausedTitle = 'Recebemos o pedido de pausa da assinatura'
  const canceledTitle = 'Recebemos o pedido de cancelamento da renovação'
  return [
    {
      key: 'family-subscription-paused',
      channel: 'email',
      name: 'Pausa da assinatura familiar (aviso aos adultos)',
      subject: 'Recebemos o pedido de pausa da assinatura',
      variables: ['nome', 'quem', 'data', 'dias', 'link'],
      body: blocks.emailLayout({
        preheader: pausedTitle,
        title: pausedTitle,
        footerNote: FOOTER,
        content: [
          blocks.p(
            'Olá, {{nome}}. <strong>{{quem}}</strong> pediu uma pausa na assinatura da família.',
          ),
          blocks.p(
            'Com a confirmação da operadora, as renovações param. O período pago é preservado. <strong>Fim do período pago</strong> · {{data}}.',
          ),
          blocks.p(
            'Se a família ainda não tiver voltado, o lembrete vai para o e-mail de quem paga. Os <strong>{{dias}} dias</strong> contam do fim do período pago ou da data do pedido, se o período já terminou. A assinatura não volta sozinha.',
          ),
          blocks.p(
            'Os projetos e as conquistas ficam guardados. Confira o andamento do pedido e a data do lembrete em Compras.',
          ),
          blocks.ctaButton('Conferir em Compras', '{{link}}'),
          blocks.fallbackLink('{{link}}'),
        ].join('\n'),
      }),
    },
    {
      key: 'family-subscription-canceled',
      channel: 'email',
      name: 'Cancelamento da renovação familiar (aviso aos adultos)',
      subject: 'Recebemos o pedido de cancelamento da renovação',
      variables: ['nome', 'quem', 'data', 'link'],
      body: blocks.emailLayout({
        preheader: canceledTitle,
        title: canceledTitle,
        footerNote: FOOTER,
        content: [
          blocks.p(
            'Olá, {{nome}}. <strong>{{quem}}</strong> pediu para cancelar a renovação da assinatura da família.',
          ),
          blocks.p(
            'Com a confirmação da operadora, as renovações param. <strong>Fim do período pago</strong> · {{data}}. Os cursos comprados separadamente mantêm seus próprios prazos.',
          ),
          blocks.p(
            'Para voltar depois, basta contratar de novo pela conta. Os projetos e as conquistas ficam guardados. Confira o andamento do pedido e a data do lembrete em Compras.',
          ),
          blocks.ctaButton('Conferir em Compras', '{{link}}'),
          blocks.fallbackLink('{{link}}'),
        ].join('\n'),
      }),
    },
  ]
}
