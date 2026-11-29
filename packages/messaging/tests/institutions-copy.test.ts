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
