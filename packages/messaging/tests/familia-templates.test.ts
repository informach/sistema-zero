import { expect, test } from 'bun:test'
import { seeds } from '../scripts/seed-templates'
import { renderTemplate } from '../src/domain/services/render-template'

test('todo modelo publicado rende as variáveis declaradas sem duplicar canal e chave', () => {
  const keys = new Set<string>()
  for (const seed of seeds) {
    const id = `${seed.channel}/${seed.key}`
    expect(keys.has(id), id).toBe(false)
    keys.add(id)
    const subject = 'subject' in seed ? (seed.subject ?? null) : null
    const fields = Array.from(
      `${subject ?? ''} ${seed.body}`.matchAll(/{{\s*([\w.-]+)\s*}}/g),
      ([, field]) => field,
    )
    for (const field of fields) expect(seed.variables, id).toContain(field)
    const variables = seed.variables ?? []
    const vars = Object.fromEntries(variables.map((name) => [name, 'Ana & João <exemplo>']))
    const message = renderTemplate({ ...seed, subject, variables }, vars)
    if (!message.ok) throw new Error(id)
    expect(message.value.body, id).not.toContain('{{')
    if (seed.channel === 'email') {
      expect(message.value.subject?.trim(), id).toBeTruthy()
      expect(message.value.body, id).not.toContain('<exemplo>')
      expect(message.value.body, id).not.toMatch(/(?:^|[;"])width:600px/)
    }
  }
})

test('os dois canais de curso avulso levam o adulto à própria aula com os rótulos da entrada', () => {
  const avulso = seeds.filter((seed) => seed.key === 'parents-course-access')
  expect(avulso).toHaveLength(2)
  for (const seed of avulso) {
    const output = renderTemplate(
      { ...seed, subject: null, variables: seed.variables ?? [] },
      {
        nome: 'Marina',
        curso: 'Meu curso',
        link: 'https://example.invalid/login?next=%2Fcursos%2Fmeu-curso',
      },
    )
    if (!output.ok) throw new Error(seed.channel)
    expect(output.value.body).toContain('Com código por e-mail')
    expect(output.value.body).toContain('Meu curso')
    expect(output.value.body).toContain('login?next=%2Fcursos%2Fmeu-curso')
    expect(output.value.body).not.toContain('Adicionar uma criança')
  }
})

test('a família encontra o acompanhamento e a opção de parar os resumos na aba Semana', () => {
  for (const key of ['weekly-report', 'challenge-expiry-7d']) {
    const template = seeds.find((seed) => seed.channel === 'email' && seed.key === key)
    if (!template) throw new Error(key)
    expect(template.body).toContain('Minha família')
    expect(template.body).toContain('aba <strong>Semana</strong>')
    expect(template.body).not.toContain('aba <strong>Progresso</strong>')
    if (key === 'weekly-report') {
      expect(template.body).toContain('Resumo da semana por e-mail')
      expect(template.body).toContain('todas as crianças da sua conta')
    }
  }
})
