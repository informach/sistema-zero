import { describe, expect, test } from 'bun:test'

// O seed conecta no banco ao ser importado; a copy é conferida no texto da fonte.
const source = await Bun.file(new URL('../scripts/seed-templates.ts', import.meta.url)).text()

function block(key: string): string {
  const start = source.indexOf(`key: '${key}'`)
  if (start < 0) throw new Error(`template ausente: ${key}`)
  // O bloco termina no fecho do objeto: o comentário do template seguinte não entra.
  const end = source.indexOf('\n  },\n', start)
  return source.slice(start, end < 0 ? undefined : end)
}

const VARIABLES = ['nome', 'programa', 'fim', 'renovacao', 'link']
const KEYS = [
  'scholarship-awarded',
  'scholarship-expiring',
  'scholarship-renewed',
  'scholarship-ended',
]

describe('P1-09: avisos das bolsas próprias', () => {
  test('cada template existe uma vez, só em e-mail, com o contrato de variáveis do Members', () => {
    for (const key of KEYS) {
      expect(source.split(`key: '${key}'`).length - 1).toBe(1)
      const text = block(key)
      expect(text).toContain("channel: 'email'")
      expect(text).toContain(`variables: [${VARIABLES.map((name) => `'${name}'`).join(', ')}]`)
      for (const used of text.matchAll(/\{\{(\w+)\}\}/g)) {
        const variable = used[1]
        if (variable === undefined) throw new Error('Nome de variável ausente no template.')
        expect(VARIABLES).toContain(variable)
      }
    }
  })

  test('nenhum aviso fala em motivo, justificativa, cobrança pendente ou presente', () => {
    for (const key of KEYS) {
      const text = block(key).toLowerCase()
      for (const word of ['justificativa', 'motivo', 'presente', 'pagar agora', '—'])
        expect(text.includes(word)).toBe(false)
    }
    expect(block('scholarship-ended')).toContain('30 dias')
    expect(block('scholarship-ended')).toContain('exportar por 90')
  })
})
