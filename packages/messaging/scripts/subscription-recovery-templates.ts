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

/** Pure seed source. Rendering and persistence keep using the canonical email stack. */
export function subscriptionRecoveryTemplates(
  blocks: EmailBlocks,
): Array<Omit<CreateTemplateInput, 'id' | 'now'>> {
  return [...audienceTemplates(blocks), ...familyTemplates(blocks)]
}

interface RecoveryDetail {
  purpose: string
  name: string
  subject: string
  title: string
  paragraphs: string[]
  variables: string[]
  button: string
}

function toSeeds(
  blocks: EmailBlocks,
  program: string,
  product: string,
  footerNote: string,
  details: RecoveryDetail[],
): Array<Omit<CreateTemplateInput, 'id' | 'now'>> {
  return details.map((detail) => ({
    key: `recovery-${program}-${detail.purpose}`,
    channel: 'email',
    name: `${detail.name} — ${product}`,
    subject: detail.subject,
    variables: detail.variables,
    body: blocks.emailLayout({
      preheader: detail.title,
      title: detail.title,
      footerNote,
      content: [
        ...detail.paragraphs.map(blocks.p),
        blocks.ctaButton(detail.button, '{{link}}'),
        blocks.fallbackLink('{{link}}'),
      ].join('\n'),
    }),
  }))
}

/**
 * Assinatura familiar (proposta Família, 03/12/2026, "Falha na renovação"): o acesso continua na
 * carência depois do fim pago, o prazo é o da carência e nenhuma tentativa de pagamento acontece
 * sem a confirmação de quem paga. O Payments escolhe estas chaves pela política `program: 'family'`.
 */
function familyTemplates(blocks: EmailBlocks): Array<Omit<CreateTemplateInput, 'id' | 'now'>> {
  return toSeeds(
    blocks,
    'family',
    'Assinatura familiar',
    'Você recebe este aviso como responsável pela assinatura familiar no Sistema Zero.',
    [
      {
        purpose: 'initial',
        name: 'Aviso inicial',
        subject: 'Sua mensalidade não foi aprovada. Confira como regularizar',
        title: 'Como manter o acesso da sua família',
        paragraphs: [
          'Olá, {{nome}}. A cobrança de <strong>{{valor}}</strong> referente a <strong>{{produto}}</strong> não foi aprovada.',
          'O acesso da família continua liberado durante a carência de 7 dias após o fim do período pago. <strong>Fim da carência (horário de Brasília) — {{prazo}}</strong>. Sem a confirmação do pagamento, o acesso da assinatura pode ser interrompido e as renovações podem ser encerradas.',
          'Em Compras, procure a mensalidade recusada no histórico e selecione <strong>Conferir regularização</strong>. Confira o valor, o período e a próxima cobrança antes de confirmar.',
          'Abrir este link não autoriza uma cobrança. Só trocar o cartão não paga a mensalidade em aberto. Se já pagou ou o pagamento está em análise, aguarde a confirmação.',
        ],
        variables: ['nome', 'produto', 'valor', 'prazo', 'link'],
        button: 'Ver mensalidade em Compras',
      },
      {
        purpose: 'reminder',
        name: 'Lembrete',
        subject: 'Lembrete sobre a renovação de {{produto}}',
        title: 'Ainda dá tempo de conferir sua mensalidade',
        paragraphs: [
          'Olá, {{nome}}. Ainda não confirmamos o pagamento de <strong>{{valor}}</strong> referente a <strong>{{produto}}</strong>.',
          'O prazo para regularizar termina em <strong>{{prazo}} (horário de Brasília)</strong>. Até lá, o acesso da família continua liberado. Sem confirmação, o acesso da assinatura pode ser interrompido e as renovações podem ser encerradas.',
          'Se a mensalidade aparece como recusada no histórico de Compras, selecione <strong>Conferir regularização</strong>. Só trocar o cartão não paga a mensalidade. Se já pagou ou há uma tentativa em análise, aguarde a confirmação e evite pagar de novo.',
        ],
        variables: ['nome', 'produto', 'valor', 'prazo', 'link'],
        button: 'Conferir regularização',
      },
      {
        purpose: 'recovered',
        name: 'Pagamento confirmado',
        subject: 'Pagamento de {{produto}} confirmado',
        title: 'O pagamento foi confirmado',
        paragraphs: [
          'Olá, {{nome}}. Confirmamos um pagamento de <strong>{{valor}}</strong> referente a <strong>{{produto}}</strong>.',
          'Você não precisa tentar pagar esse valor de novo. Em Compras, confira qual cobrança foi paga, o período de acesso e a situação da assinatura.',
          'Este aviso não significa que todas as cobranças antigas foram pagas. Elas aparecem separadamente no histórico.',
        ],
        variables: ['nome', 'produto', 'valor', 'link'],
        button: 'Ver assinatura e período',
      },
      {
        purpose: 'canceled',
        name: 'Recorrência encerrada',
        subject: 'Encerramos as renovações de {{produto}}',
        title: 'As próximas renovações foram encerradas',
        paragraphs: [
          'Olá, {{nome}}. A assinatura <strong>{{produto}}</strong> não terá novas cobranças automáticas.',
          'A carência terminou. Os cursos comprados separadamente continuam disponíveis até o fim do prazo de cada compra.',
          'O histórico, os projetos e as conquistas continuam guardados. Para voltar, faça uma nova assinatura. Se você já pagou, peça ajuda na sua conta antes de assinar de novo.',
        ],
        variables: ['nome', 'produto', 'link'],
        button: 'Ver situação da conta',
      },
    ],
  )
}

function audienceTemplates(blocks: EmailBlocks): Array<Omit<CreateTemplateInput, 'id' | 'now'>> {
  return (['kids', 'adult'] as const).flatMap((audience) => {
    const product = audience === 'kids' ? 'Comunidade Kids' : 'Comunidade Adulta'
    const owner =
      audience === 'kids' ? 'da assinatura que dá acesso à criança' : 'da sua assinatura'
    const footerNote =
      audience === 'kids'
        ? 'Você recebe este aviso como responsável pela assinatura no Sistema Zero.'
        : 'Você recebe este aviso sobre sua assinatura no Sistema Zero.'
    const details: RecoveryDetail[] = [
      {
        purpose: 'initial',
        name: 'Aviso inicial',
        subject: 'Precisamos conferir a renovação de {{produto}}',
        title: 'A renovação não foi confirmada',
        paragraphs: [
          'Olá, {{nome}}. A cobrança de <strong>{{valor}}</strong> referente a <strong>{{produto}}</strong> não foi aprovada.',
          `Confira o pagamento ${owner}. O prazo para regularizar é de <strong>{{dias}} dias a partir deste aviso</strong>. Se o pagamento continuar sem confirmação ao fim do prazo, encerraremos as próximas renovações desta assinatura.`,
          'Esse prazo não amplia o período de acesso já pago. Na sua conta, você pode consultar a assinatura, atualizar o cartão ou solicitar o cancelamento.',
          'Abrir este link não autoriza uma cobrança. Uma tentativa de pagamento pelo painel exige sua confirmação; atualizar somente o cartão vale para as próximas renovações.',
        ],
        variables: ['nome', 'produto', 'valor', 'dias', 'link'],
        button: 'Conferir assinatura',
      },
      {
        purpose: 'reminder',
        name: 'Lembrete',
        subject: 'Lembrete sobre a renovação de {{produto}}',
        title: 'O prazo de regularização está chegando',
        paragraphs: [
          'Olá, {{nome}}. Ainda não confirmamos o pagamento de <strong>{{valor}}</strong> referente a <strong>{{produto}}</strong>.',
          `O prazo para regularizar termina em <strong>{{prazo}} (horário de Brasília)</strong>. Se continuar sem confirmação, encerraremos as próximas renovações ${owner}.`,
          'Você pode conferir a situação ou solicitar o cancelamento na sua conta. Não cobramos os meses recusados em bloco. Atualizar somente o cartão não quita uma cobrança anterior.',
        ],
        variables: ['nome', 'produto', 'valor', 'prazo', 'link'],
        button: 'Conferir regularização',
      },
      {
        purpose: 'recovered',
        name: 'Pagamento confirmado',
        subject: 'Pagamento de {{produto}} confirmado',
        title: 'O pagamento foi confirmado',
        paragraphs: [
          'Olá, {{nome}}. Confirmamos um pagamento de <strong>{{valor}}</strong> referente a <strong>{{produto}}</strong>.',
          `O acompanhamento de regularização ${owner} foi encerrado. Consulte na conta qual cobrança foi paga, o período correspondente e a situação da assinatura.`,
          'O histórico das cobranças, inclusive recusas anteriores, permanece disponível. Este aviso não significa que todas as cobranças antigas foram pagas. Se houver outra pendência, ela aparecerá separadamente na conta.',
        ],
        variables: ['nome', 'produto', 'valor', 'link'],
        button: 'Ver assinatura e período',
      },
      {
        purpose: 'canceled',
        name: 'Recorrência encerrada',
        subject: 'Recorrência de {{produto}} encerrada',
        title: 'As próximas renovações foram encerradas',
        paragraphs: [
          `Olá, {{nome}}. Confirmamos o encerramento da recorrência ${owner}, referente a <strong>{{produto}}</strong>.`,
          'Não serão geradas novas renovações desta assinatura. O encerramento não altera o período que já foi pago. Consulte a validade atual na conta, respeitando outros acessos que você tenha.',
          'O histórico, os projetos e as conquistas permanecem preservados. Para voltar depois, será necessária uma nova contratação.',
        ],
        variables: ['nome', 'produto', 'link'],
        button: 'Ver situação da conta',
      },
    ]
    return toSeeds(blocks, audience, product, footerNote, details)
  })
}
