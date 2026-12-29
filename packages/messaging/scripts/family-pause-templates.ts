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
 * Lembrete da pausa mensal (proposta Família, "Pausa mensal": cancelar a próxima renovação e
 * oferecer lembrete em 30 ou 60 dias, sem reativação automática). O Payments manda UM por
 * assinatura pausada (`pause-reminder:<id>`), só se ela terminou e a família não voltou.
 */
export function familyPauseTemplates(
  blocks: EmailBlocks,
): Array<Omit<CreateTemplateInput, 'id' | 'now'>> {
  const title = 'Querem continuar de onde pararam?'
  return [
    {
      key: 'family-pause-reminder',
      channel: 'email',
      name: 'Lembrete da pausa — Assinatura familiar',
      subject: 'Seu lembrete da pausa no Sistema Zero',
      variables: ['nome', 'dias', 'link'],
      body: blocks.emailLayout({
        preheader: title,
        title,
        footerNote: 'Este é o lembrete solicitado na pausa da assinatura da família.',
        content: [
          blocks.p(
            'Olá, {{nome}}. Este é o lembrete de <strong>{{dias}} dias</strong> que sua família escolheu ao pausar a assinatura.',
          ),
          blocks.p(
            'Vocês podem retomar um projeto no Kids ou começar por uma aula no Família, mesmo que as crianças ainda não voltem. O histórico e as conquistas continuam guardados.',
          ),
          blocks.p(
            'Em Compras, confira os planos para voltar. A pausa continua e nenhuma cobrança acontece sem uma nova contratação. Se preferirem esperar, não precisam fazer nada.',
          ),
          blocks.ctaButton('Conferir minha assinatura', '{{link}}'),
          blocks.fallbackLink('{{link}}'),
        ].join('\n'),
      }),
    },
  ]
}
