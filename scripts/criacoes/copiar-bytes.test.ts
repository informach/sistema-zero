import { expect, test } from 'bun:test'
import { AMBIENTES } from '../cursos/lib/railway'
import { COPIAR_BYTES_CONFIRMATION, parseCopiaBytesArgs, pedidoDaCopia } from './copiar-bytes'

/** Virada, lote V7a: o operador do trabalhador dos bytes (só as partes puras; nada de Railway). */
test('os argumentos: ambiente, confirmação, serviço e os limites', () => {
  const base = ['--ambiente', 'staging', '--confirmar', COPIAR_BYTES_CONFIRMATION]
  expect(parseCopiaBytesArgs(base)).toEqual({
    ambiente: 'staging',
    servico: 'community-kids',
    limit: 50,
    maxPages: 200,
  })
  expect(
    parseCopiaBytesArgs([...base, '--servico', 'community', '--lote', '20', '--paginas', '3']),
  ).toEqual({ ambiente: 'staging', servico: 'community', limit: 20, maxPages: 3 })
  for (const argv of [
    ['--ambiente', 'local', '--confirmar', COPIAR_BYTES_CONFIRMATION],
    ['--ambiente', 'staging', '--confirmar', 'SIM'],
    [...base, '--servico', 'members'],
    [...base, '--lote', '0'],
    [...base, '--paginas', '1001'],
  ])
    expect(() => parseCopiaBytesArgs(argv)).toThrow('Nada foi feito.')
})

test('o pedido: o endereço privado e o token do Members, nunca um endereço público', () => {
  const args = parseCopiaBytesArgs([
    '--ambiente',
    'staging',
    '--confirmar',
    COPIAR_BYTES_CONFIRMATION,
  ])
  const token = 'token-interno-do-members'
  expect(
    pedidoDaCopia(args, {
      RAILWAY_PRIVATE_DOMAIN: 'members.railway.internal',
      PORT: '3004',
      INTERNAL_API_TOKEN: token,
    }),
  ).toEqual({
    environmentId: AMBIENTES.staging,
    service: 'community-kids',
    membersUrl: 'http://members.railway.internal:3004',
    token,
    limit: 50,
    maxPages: 200,
  })
  for (const vars of [
    { RAILWAY_PRIVATE_DOMAIN: 'members-production.up.railway.app', INTERNAL_API_TOKEN: token },
    { RAILWAY_PRIVATE_DOMAIN: 'members.railway.internal', INTERNAL_API_TOKEN: 'curto' },
    { RAILWAY_PRIVATE_DOMAIN: 'members.railway.internal', PORT: 'x', INTERNAL_API_TOKEN: token },
  ])
    expect(() => pedidoDaCopia(args, vars)).toThrow('Nada foi feito.')
})
