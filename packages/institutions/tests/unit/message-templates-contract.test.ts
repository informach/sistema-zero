import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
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
