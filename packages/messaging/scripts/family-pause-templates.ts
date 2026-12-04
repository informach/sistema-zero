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
  const title = 'O lembrete que você pediu ao pausar'
  return [
    {
      key: 'family-pause-reminder',
      channel: 'email',
      name: 'Lembrete da pausa — Assinatura familiar',
      subject: 'Lembrete da pausa da assinatura familiar',
      variables: ['nome', 'dias', 'link'],
      body: blocks.emailLayout({
        preheader: title,
        title,
        footerNote:
          'Você recebe este lembrete porque pediu um aviso ao pausar a assinatura familiar no Sistema Zero.',
        content: [
          blocks.p(
            'Olá, {{nome}}. Ao pausar a assinatura familiar, você pediu um lembrete em <strong>{{dias}} dias</strong>. Ele chegou.',
          ),
          blocks.p(
            'A assinatura não foi renovada e nenhuma cobrança acontece sem uma nova contratação. O histórico, os projetos e as conquistas permanecem preservados.',
          ),
          blocks.p(
            'Se quiserem voltar, contratem de novo pela conta. Se preferirem esperar, não é preciso fazer nada.',
          ),
          blocks.ctaButton('Abrir minha conta', '{{link}}'),
          blocks.fallbackLink('{{link}}'),
        ].join('\n'),
      }),
    },
  ]
}
