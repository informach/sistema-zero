import { describe, expect, test } from 'bun:test'

// O seed conecta no banco ao ser importado; a copy é conferida no texto da fonte,
// como em `kids-access-copy.test.ts`.
const source = await Bun.file(new URL('../scripts/seed-templates.ts', import.meta.url)).text()

/** Um template: do `key:` dele até o próximo `key:` (o par e-mail e WhatsApp sai em duas partes). */
function templates(key: string): string[] {
  const parts: string[] = []
  let from = source.indexOf(`key: '${key}'`)
  while (from >= 0) {
    const next = source.indexOf('key: ', from + 6)
    parts.push(source.slice(from, next < 0 ? undefined : next))
    from = source.indexOf(`key: '${key}'`, from + 6)
  }
  return parts
}

describe('curso para pais liberado (parents-course-access, 10/12/2026)', () => {
  const [email, whatsapp] = templates('parents-course-access')

  test('existe em e-mail e WhatsApp, com o nome do curso e o link', () => {
    expect(email).toContain("channel: 'email'")
    expect(whatsapp).toContain("channel: 'whatsapp'")
    for (const part of [email, whatsapp]) {
      expect(part).toContain("variables: ['nome', 'curso', 'link']")
      expect(part).toContain('{{curso}}')
      expect(part).toContain('{{link}}')
      expect(part).toContain('Aprender, na prateleira Para pais')
    }
  })

  test('ensina a entrar pelo código e não fala em criança, aparelho nem senha a criar', () => {
    for (const part of [email ?? '', whatsapp ?? '']) {
      expect(part).toContain('Enviar código')
      expect(part).toContain('Você não precisa criar senha nem cadastrar criança para assistir.')
      for (const childFlow of ['Adicionar criança', 'Autorizar aparelho', 'Crie sua senha'])
        expect(part).not.toContain(childFlow)
    }
  })

  test('copy sem travessão', () => {
    for (const part of [email ?? '', whatsapp ?? '']) expect(part).not.toContain('—')
  })
})
