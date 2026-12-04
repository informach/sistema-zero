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

/**
 * Aviso do fim do plano de 12 meses (proposta Família, "Plano de 12 meses": aviso 30 e 7 dias
 * antes do fim, com novo aceite para renovar). O Funil manda um por base e por prazo
 * (`annual-renewal:<pedido>:<componente>:<dias>`), só enquanto a família não renovou.
 */
export function familyAnnualRenewalTemplates(
  blocks: EmailBlocks,
): Array<Omit<CreateTemplateInput, 'id' | 'now'>> {
  const title = 'O plano de 12 meses da família está terminando'
  return [
    {
      key: 'family-annual-renewal-notice',
      channel: 'email',
      name: 'Aviso do fim do plano de 12 meses — Assinatura familiar',
      subject: 'O plano de 12 meses da família termina em {{data}}',
      variables: ['nome', 'dias', 'data', 'link'],
      body: blocks.emailLayout({
        preheader: title,
        title,
        footerNote:
          'Você recebe este aviso porque contratou o plano familiar de 12 meses no Sistema Zero.',
        content: [
          blocks.p(
            'Olá, {{nome}}. O plano familiar de 12 meses termina em <strong>{{data}}</strong>, daqui a {{dias}} dias.',
          ),
          blocks.p(
            'A renovação não é automática: continuar exige um novo aceite de mais 12 meses, e nenhuma cobrança acontece sem essa confirmação. O novo período começa quando o atual termina.',
          ),
          blocks.p(
            'Se não renovarem, o acesso do plano termina nessa data. Trabalhos já iniciados ficam 30 dias disponíveis para edição e 90 dias para consulta e exportação, contados do fim do acesso.',
          ),
          blocks.ctaButton('Abrir minha conta', '{{link}}'),
          blocks.fallbackLink('{{link}}'),
        ].join('\n'),
      }),
    },
  ]
}
