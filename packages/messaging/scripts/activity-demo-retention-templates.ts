import type { CreateTemplateInput } from '../src/domain/template/template.aggregate'
import type { familyPauseTemplates } from './family-pause-templates'

export function activityDemoRetentionTemplates(
  blocks: Parameters<typeof familyPauseTemplates>[0],
): Array<Omit<CreateTemplateInput, 'id' | 'now'>> {
  return [
    {
      key: 'activity-demo-retention',
      channel: 'email',
      name: 'Retenção da demonstração própria',
      subject: 'Aviso sobre a retenção da sua demonstração',
      variables: ['nome', 'dataFim', 'dataLimite', 'link'],
      body: blocks.emailLayout({
        title: 'Sua demonstração e o prazo de retenção',
        preheader: 'Aviso antecipado sobre um trabalho próprio guardado no Sistema Zero.',
        footerNote: 'Aviso ao dono da demonstração. Nenhum dado ou trabalho da criança é incluído.',
        content: [
          blocks.p(
            'Olá, {{nome}}. O último acesso aplicável a uma demonstração sua terminou em {{dataFim}}.',
          ),
          blocks.p(
            'A retenção interna mínima desse trabalho termina em {{dataLimite}}. Uma eventual remoção respeita também pelo menos 30 dias após a entrega deste aviso. Se houver outro acesso vigente aplicável, o trabalho permanece preservado.',
          ),
          blocks.p(
            'Os prazos originais para editar, consultar e exportar continuam contados do fim do acesso. Para conferir sua situação ou pedir atendimento, abra sua conta.',
          ),
          blocks.ctaButton('Abrir minha conta', '{{link}}'),
          blocks.fallbackLink('{{link}}'),
        ].join('\n'),
      }),
    },
  ]
}
