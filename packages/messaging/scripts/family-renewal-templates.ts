import type { CreateTemplateInput } from '../src/domain/template/template.aggregate'
import type { EmailBlocks } from './email-blocks'

/** One notice per confirmed request and current adult, independently retried by the contract service. */
export function familyRenewalTemplates(
  blocks: EmailBlocks,
): Array<Omit<CreateTemplateInput, 'id' | 'now'>> {
  return [
    {
      key: 'family-renewal-ended',
      channel: 'email',
      name: 'Renovação encerrada — Família',
      subject: 'A renovação do pacote da sua família foi encerrada',
      variables: ['nome', 'link'],
      body: blocks.emailLayout({
        preheader: 'Confira a assinatura e seu período de acesso na plataforma.',
        title: 'Renovação encerrada',
        footerNote: 'Você recebeu este aviso porque participa desta família no Sistema Zero.',
        content: [
          blocks.p(
            'Olá, {{nome}}. O serviço de pagamentos confirmou o encerramento da renovação automática do pacote da sua família.',
          ),
          blocks.p(
            'Em <strong>Compras e assinatura</strong>, você consulta o estado da assinatura e seu período de acesso. O histórico de aprendizado fica preservado.',
          ),
          blocks.p(
            'Se precisar de ajuda para entender esse encerramento, entre na sua conta e fale com o Atendimento.',
          ),
          blocks.ctaButton('Consultar minha assinatura', '{{link}}'),
          blocks.fallbackLink('{{link}}'),
        ].join(''),
      }),
    },
    {
      key: 'family-renewal-cancellation-requested',
      channel: 'email',
      name: 'Pedido de cancelamento da renovação — Família',
      subject: 'Sua família pediu o cancelamento da renovação',
      variables: ['nome', 'link'],
      body: blocks.emailLayout({
        preheader: 'O pedido está registrado. Acompanhe a confirmação na sua conta.',
        title: 'Pedido de cancelamento da renovação',
        footerNote: 'Você recebeu este aviso porque participa desta família no Sistema Zero.',
        content: [
          blocks.p(
            'Olá, {{nome}}. Foi registrado um pedido para cancelar a renovação automática do pacote da sua família.',
          ),
          blocks.p(
            'O acesso do período já pago continua até a data informada na plataforma. Em <strong>Compras e assinatura</strong>, você acompanha o pedido e a confirmação da operadora.',
          ),
          blocks.p(
            'Se você não reconhece este pedido, entre na sua conta e fale com o Atendimento.',
          ),
          blocks.ctaButton('Acompanhar na minha conta', '{{link}}'),
          blocks.fallbackLink('{{link}}'),
        ].join(''),
      }),
    },
  ]
}
