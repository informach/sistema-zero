import { describe, expect, test } from 'bun:test'

// O seed conecta no banco ao ser importado; a copy é conferida no texto da fonte.
const source = await Bun.file(new URL('../scripts/seed-templates.ts', import.meta.url)).text()

function block(key: string): string {
  const start = source.indexOf(`key: '${key}'`)
  if (start < 0) throw new Error(`template ausente: ${key}`)
  const end = source.indexOf('\n  },\n', start)
  return source.slice(start, end < 0 ? undefined : end)
}

describe('P1-14: aviso do caso protegido', () => {
  test('existe uma vez, só em e-mail, com saudação e link, sem assunto do chamado', () => {
    expect(source.split("key: 'helpdesk-reply-protegido'").length - 1).toBe(1)
    const text = block('helpdesk-reply-protegido')
    expect(text).toContain("channel: 'email'")
    expect(text).toContain("variables: ['saudacao', 'link']")
    const used = [...text.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1])
    expect(new Set(used)).toEqual(new Set(['saudacao', 'link']))
    expect(text).not.toContain('assunto')
  })

  test('não fala do conteúdo nem do tipo do relato', () => {
    const text = block('helpdesk-reply-protegido').toLowerCase()
    for (const word of ['denúncia', 'denuncia', 'privacidade', 'abuso', 'segurança', '—'])
      expect(text).not.toContain(word)
  })
})
