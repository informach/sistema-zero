import { describe, expect, test } from 'bun:test'

// Famílias e Escolas, lote 15 (Conta e Planos): a troca de plano pronta (funil) e o fim do plano
// pelo código (members). Copy da seção 9.5 de docs/familias-e-escolas/contratos/lote-15-planos.md.
// O seed conecta no banco ao ser importado; a copy é conferida no texto da fonte, como em
// `access-ended-copy.test.ts`.
const source = await Bun.file(new URL('../scripts/seed-templates.ts', import.meta.url)).text()

function block(key: string): string {
  const start = source.indexOf(`key: '${key}'`)
  if (start < 0) throw new Error(`template ausente: ${key}`)
  const next = source.indexOf('key: ', start + 6)
  return source.slice(start, next < 0 ? undefined : next)
}

/** O texto que a pessoa lê: strings entre aspas simples, sem as chaves/URLs do código. */
function readable(key: string): string {
  return [...block(key).matchAll(/'([^'\n]*)'/g)].map((match) => match[1]).join('\n')
}

const CONTRACTS = {
  // O funil manda o nome do plano novo, o fim do período pago e o link da tela Planos.
  'plan-change-ready': ['nome', 'plano', 'data', 'link'],
  // O members manda o nome e o link da tela Planos do Kids.
  'code-plan-ended': ['nome', 'link'],
} as const

describe('Conta e Planos (lote 15)', () => {
  test('cada template existe uma vez, só em e-mail, com o contrato de variáveis', () => {
    for (const [key, variables] of Object.entries(CONTRACTS)) {
      expect(source.split(`key: '${key}'`).length - 1).toBe(1)
      expect(block(key)).toContain("channel: 'email'")
      expect(block(key)).not.toContain("channel: 'whatsapp'")
      expect(block(key)).toContain(
        `variables: [${variables.map((name) => `'${name}'`).join(', ')}]`,
      )
      for (const name of variables) expect(block(key)).toContain(`{{${name}}}`)
    }
  })

  test('assuntos, textos aprovados e botões', () => {
    const expectations: Record<keyof typeof CONTRACTS, string[]> = {
      'plan-change-ready': [
        "subject: 'Sua troca de plano está pronta, {{nome}}'",
        "title: 'Sua troca está pronta'",
        'Olá, {{nome}}. Hoje termina o período pago do seu plano, como você pediu. Para continuar com o {{plano}}, assine pelo link.',
        'Você digita o cartão de novo. Nos planos pagos no Pix, você gera o código na hora.',
        "ctaButton('Assinar o {{plano}}', '{{link}}')",
        'Se você já assinou, pode ignorar este e-mail.',
      ],
      'code-plan-ended': [
        "subject: 'O plano pelo código terminou, {{nome}}'",
        'Olá, {{nome}}. O perfil, o posto da Jornada, os projetos e os jogos publicados continuam na conta.',
        'Para voltar, assine de novo em Conta, na tela Planos: com a inscrição numa escola ou instituição, pelo preço do código; sem ela, pelo plano completo.',
        "ctaButton('Ver os planos', '{{link}}')",
      ],
    }
    for (const [key, texts] of Object.entries(expectations))
      for (const text of texts) expect(block(key)).toContain(text)
  })

  test('o link chega pronto do chamador: o template não monta URL nem cita preço', () => {
    for (const key of Object.keys(CONTRACTS)) {
      expect(block(key)).toContain("fallbackLink('{{link}}')")
      expect(block(key)).not.toMatch(/https?:\/\//)
      // Os preços vêm do catálogo: nenhum valor escrito à mão.
      expect(readable(key)).not.toMatch(/R\$\s?\d/)
    }
  })

  test('nada é cancelado nem prometido sem a família pedir', () => {
    // O e-mail da troca não diz que algo foi cobrado; o do fim não fala em cancelar.
    expect(readable('plan-change-ready')).not.toMatch(/cobramos|cobrado|debitado/i)
    expect(readable('code-plan-ended')).not.toMatch(/cancel/i)
  })

  test('Light Copy: sem exclamação, travessão, pergunta, emoji ou palavras vetadas', () => {
    for (const key of Object.keys(CONTRACTS)) {
      const text = readable(key)
      expect(text).not.toMatch(/[!?—–]/)
      expect(text).not.toMatch(/\p{Extended_Pictographic}/u)
      for (const banned of ['carreira', 'mesmo que', 'sem precisar', 'não é '])
        expect(text.toLowerCase()).not.toContain(banned)
    }
  })
})
