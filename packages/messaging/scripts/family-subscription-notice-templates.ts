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
  const pausedTitle = 'A assinatura da família foi pausada'
  const canceledTitle = 'A renovação da assinatura da família foi cancelada'
  return [
    {
      key: 'family-subscription-paused',
      channel: 'email',
      name: 'Pausa da assinatura familiar (aviso aos adultos)',
      subject: 'A assinatura da família foi pausada',
      variables: ['nome', 'quem', 'data', 'dias', 'link'],
      body: blocks.emailLayout({
        preheader: pausedTitle,
        title: pausedTitle,
        footerNote: FOOTER,
        content: [
          blocks.p(
            'Olá, {{nome}}. <strong>{{quem}}</strong> pausou a assinatura da família no Sistema Zero.',
          ),
          blocks.p(
            'O que muda: a próxima renovação não será cobrada. O acesso das crianças continua até <strong>{{data}}</strong>, e o histórico, os projetos e as conquistas ficam guardados.',
          ),
          blocks.p(
            'Daqui a {{dias}} dias enviamos um lembrete. Nada volta a ser cobrado sem uma nova contratação.',
          ),
          blocks.p('Se não foi combinado na família, abra a conta para conferir.'),
          blocks.ctaButton('Abrir a conta da família', '{{link}}'),
          blocks.fallbackLink('{{link}}'),
        ].join('\n'),
      }),
    },
    {
      key: 'family-subscription-canceled',
      channel: 'email',
      name: 'Cancelamento da renovação familiar (aviso aos adultos)',
      subject: 'A renovação da assinatura da família foi cancelada',
      variables: ['nome', 'quem', 'data', 'link'],
      body: blocks.emailLayout({
        preheader: canceledTitle,
        title: canceledTitle,
        footerNote: FOOTER,
        content: [
          blocks.p(
            'Olá, {{nome}}. <strong>{{quem}}</strong> cancelou a renovação da assinatura da família no Sistema Zero.',
          ),
          blocks.p(
            'O que muda: nenhuma nova cobrança acontece. O acesso das crianças continua até <strong>{{data}}</strong>, e o histórico, os projetos e as conquistas ficam guardados.',
          ),
          blocks.p(
            'Para voltar depois, basta contratar de novo pela conta. Se não foi combinado na família, abra a conta para conferir.',
          ),
          blocks.ctaButton('Abrir a conta da família', '{{link}}'),
          blocks.fallbackLink('{{link}}'),
        ].join('\n'),
      }),
    },
  ]
}
