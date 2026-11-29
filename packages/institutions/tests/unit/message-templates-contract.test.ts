import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import {
  COURTESY_ENDING_TEMPLATE,
  COURTESY_INVITE_TEMPLATE,
} from '../../src/application/institution-courtesy.service'
import { STAFF_INVITE_TEMPLATE } from '../../src/application/institution-people.service'

/**
 * Contrato com o Messaging: o template que o serviço manda existe no seed versionado
 * (`packages/messaging/scripts/seed-templates.ts`) como e-mail, com as MESMAS variáveis que o
 * serviço preenche. O seed conecta no banco ao ser importado, então a conferência é no texto.
 */
const SEED = readFileSync(
  new URL('../../../messaging/scripts/seed-templates.ts', import.meta.url),
  'utf8',
)
const SERVICE = readFileSync(
  new URL('../../src/application/institution-people.service.ts', import.meta.url),
  'utf8',
)

describe('template do convite no Messaging', () => {
  test('a chave existe no seed, só como e-mail', () => {
    expect(STAFF_INVITE_TEMPLATE).toBe('institutions-staff-invite')
    const declarations = [
      ...SEED.matchAll(/\bkey:\s*'([a-z0-9-]+)',\s*channel:\s*'(email|whatsapp)'/g),
    ].filter((m) => m[1] === STAFF_INVITE_TEMPLATE)
    expect(declarations.map((m) => m[2])).toEqual(['email'])
  })

  test('as variáveis do seed são as que o serviço preenche', () => {
    const start = SEED.indexOf(`key: '${STAFF_INVITE_TEMPLATE}'`)
    const seeded = SEED.slice(start).match(/variables:\s*\[([^\]]*)\]/)?.[1] ?? ''
    const names = [...seeded.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort()
    expect(names).toEqual(['instituicao', 'link', 'papel'])
    const sent = SERVICE.slice(SERVICE.indexOf('variables: {'))
    for (const name of names) expect(sent).toContain(`${name}:`)
  })
})

/** Lote 16: os dois e-mails do plano de cortesia, com as variáveis que o serviço preenche. */
const COURTESY_SERVICE = readFileSync(
  new URL('../../src/application/institution-courtesy.service.ts', import.meta.url),
  'utf8',
)

describe('templates do plano de cortesia no Messaging', () => {
  for (const [key, expected] of [
    [COURTESY_INVITE_TEMPLATE, ['crianca', 'email', 'instituicao', 'link']],
    [COURTESY_ENDING_TEMPLATE, ['crianca', 'data', 'de_instituicao', 'link']],
  ] as const) {
    test(`${key}: existe só como e-mail, com as variáveis que o serviço manda`, () => {
      const declarations = [
        ...SEED.matchAll(/\bkey:\s*'([a-z0-9-]+)',\s*channel:\s*'(email|whatsapp)'/g),
      ].filter((m) => m[1] === key)
      expect(declarations.map((m) => m[2])).toEqual(['email'])
      const start = SEED.indexOf(`key: '${key}'`)
      const seeded = SEED.slice(start).match(/variables:\s*\[([^\]]*)\]/)?.[1] ?? ''
      const names = [...seeded.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort()
      expect(names).toEqual([...expected])
      // O bloco do envio deste template no serviço preenche cada variável.
      const templateConst =
        key === COURTESY_INVITE_TEMPLATE ? 'COURTESY_INVITE_TEMPLATE' : 'COURTESY_ENDING_TEMPLATE'
      const sent = COURTESY_SERVICE.slice(COURTESY_SERVICE.indexOf(`templateKey: ${templateConst}`))
      const from = sent.indexOf('variables: {')
      const variables = sent.slice(from, from + 600)
      for (const name of names) expect(variables).toContain(`${name}:`)
    })
  }
})
