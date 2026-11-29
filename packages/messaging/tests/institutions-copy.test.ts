import { describe, expect, test } from 'bun:test'

// Convite para a equipe de uma instituição (Famílias e Escolas, lote 11, 28/11/2026), enviado pelo
// serviço `institutions`. Contrato em docs/familias-e-escolas/contratos/lote-11-api.md. A copy é
// conferida no texto da fonte (o seed conecta no banco ao ser importado).
const source = await Bun.file(new URL('../scripts/seed-templates.ts', import.meta.url)).text()

function block(key: string): string {
  const start = source.indexOf(`key: '${key}'`)
  if (start < 0) throw new Error(`template ausente: ${key}`)
  const next = source.indexOf('key: ', start + 6)
  return source.slice(start, next < 0 ? undefined : next)
}

/** Só o texto que a pessoa lê (as strings entre aspas simples do bloco). */
function readable(key: string): string {
  return [...block(key).matchAll(/'([^'\n]*)'/g)].map((match) => match[1]).join('\n')
}

const KEY = 'institutions-staff-invite'

describe('convite para a equipe da instituição', () => {
  test('existe uma vez, só em e-mail, com o contrato de variáveis', () => {
    expect(source.split(`key: '${KEY}'`).length - 1).toBe(1)
    expect(block(KEY)).toContain("channel: 'email'")
    expect(block(KEY)).toContain("variables: ['instituicao', 'papel', 'link']")
    for (const name of ['instituicao', 'papel', 'link']) expect(block(KEY)).toContain(`{{${name}}}`)
    expect(block(KEY)).toContain("ctaButton('Aceitar o convite', '{{link}}')")
    expect(block(KEY)).toContain("fallbackLink('{{link}}')")
  })

  test('diz quem convidou, o papel, como aceitar e o prazo de 14 dias', () => {
    const text = readable(KEY)
    expect(text).toContain('<strong>{{instituicao}}</strong> convidou você')
    expect(text).toContain('<strong>{{papel}}</strong>')
    expect(text).toContain('conta que você já tem no Sistema Zero')
    expect(text).toContain('crie uma')
    expect(text).toContain('14 dias')
  })

  test('voz da casa: sem travessão, exclamação, pergunta nem artigo antes da instituição', () => {
    const text = readable(KEY)
    expect(text).not.toMatch(/[—–!?]/)
    expect(text).not.toMatch(/\b(da|do|na|no|a|o) \{\{instituicao\}\}/i)
  })
})

// O plano de cortesia (Famílias e Escolas, lote 16, 29/11/2026): contrato na seção 10.4 de
// docs/familias-e-escolas/contratos/lote-16-cortesia.md.
const COURTESY = {
  'institutions-courtesy-invite': ['instituicao', 'crianca', 'email', 'link'],
  'institutions-courtesy-ending': ['de_instituicao', 'crianca', 'data', 'link'],
} as const

describe('o plano de cortesia da instituição', () => {
  test('cada template existe uma vez, só em e-mail, com o contrato de variáveis', () => {
    for (const [key, variables] of Object.entries(COURTESY)) {
      expect(source.split(`key: '${key}'`).length - 1).toBe(1)
      expect(block(key)).toContain("channel: 'email'")
      expect(block(key)).toContain(
        `variables: [${variables.map((name) => `'${name}'`).join(', ')}]`,
      )
      for (const name of variables) expect(block(key)).toContain(`{{${name}}}`)
      expect(block(key)).toContain("fallbackLink('{{link}}')")
    }
  })

  test('a indicação: o assunto, o texto aprovado, o prazo de 30 dias e o botão', () => {
    const key = 'institutions-courtesy-invite'
    expect(block(key)).toContain(
      "subject: '{{instituicao}} indicou a sua família para um plano de cortesia'",
    )
    expect(block(key)).toContain("ctaButton('Fazer a inscrição', '{{link}}')")
    const text = readable(key)
    expect(text).toContain(
      'Olá! {{instituicao}} indicou a sua família para um plano de cortesia do <strong>Sistema Zero</strong>, para <strong>{{crianca}}</strong>.',
    )
    expect(text).toContain(
      'A criança aprende a pensar criando os próprios jogos, com o plano da família pelo código, sem pagar.',
    )
    expect(text).toContain(
      'Para usar, abra o link, entre com a sua conta ou crie uma com este e-mail: <strong>{{email}}</strong>. Na inscrição, no lugar do pagamento, aparece a cortesia.',
    )
    expect(text).toContain('A indicação vale por 30 dias.')
  })

  test('o fim: o assunto, o texto aprovado (nada é cobrado, tudo fica guardado) e o botão', () => {
    const key = 'institutions-courtesy-ending'
    expect(block(key)).toContain(
      "subject: 'O plano de cortesia {{de_instituicao}} termina em {{data}}'",
    )
    expect(block(key)).toContain("ctaButton('Ver os planos', '{{link}}')")
    const text = readable(key)
    expect(text).toContain(
      'Olá! O plano de cortesia {{de_instituicao}} vale até <strong>{{data}}</strong> e não será renovado. Nada é cobrado.',
    )
    expect(text).toContain('Tudo o que <strong>{{crianca}}</strong> criou continua guardado.')
    expect(text).toContain(
      'Para continuar com Estúdio, Pinta, Pensa e Molda livres, você pode assinar o plano pelo código em Conta, na tela Planos.',
    )
  })

  test('voz da casa: sem travessão nem pergunta; a instituição chega com o artigo pronto', () => {
    for (const key of Object.keys(COURTESY)) {
      const text = readable(key)
      expect(text).not.toMatch(/[—–?]/)
      // O serviço manda "A Clínica…" e "da Clínica…": o texto nunca põe outro artigo antes.
      expect(text).not.toMatch(/\b(da|do|na|no|a|o|de) \{\{(instituicao|de_instituicao)\}\}/i)
    }
  })
})
