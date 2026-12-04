import { beforeEach, expect, mock, test } from 'bun:test'
import { Children, isValidElement } from 'react'

const getSession = mock()
mock.module('server-only', () => ({}))
mock.module('@/server/session', () => ({ getSession }))
mock.module('../../src/server/session', () => ({ getSession }))
mock.module('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`)
  },
  useRouter: () => ({ replace() {} }),
}))

const { ParentSessionFrame } = await import('../../src/components/kids/parent-session-frame')
const { ImpersonationBanner } = await import(
  '@sistemazero/member-shell/components/impersonation-banner'
)
const { SessionBoundary } = await import('../../src/components/kids/session-boundary')

beforeEach(() => {
  getSession.mockReset()
})

test('suporte da conta abre a área dos pais em leitura sem pedir perfil de criador', async () => {
  getSession.mockResolvedValue({
    id: 'account',
    firstName: 'Responsável',
    act: { sub: 'operator', name: 'Equipe', mode: 'readonly' },
  })
  const child = <p>Curso para pais</p>
  const result = await ParentSessionFrame({ children: child })
  const nodes = Children.toArray(result.props.children).filter(isValidElement)
  expect(nodes.some((node) => node.type === 'p')).toBe(true)
  expect(nodes.some((node) => node.type === SessionBoundary)).toBe(false)
  const banner = nodes.find((node) => node.type === ImpersonationBanner)
  expect(banner).toBeTruthy()
  if (!banner || !isValidElement<{ mode: string; allowWrite: boolean }>(banner))
    throw new Error('Banner de suporte ausente')
  expect(banner.props.mode).toBe('readonly')
  expect(banner.props.allowWrite).toBe(false)
})

test('o responsável mantém a fronteira de sua sessão real', async () => {
  getSession.mockResolvedValue({
    id: 'account',
    firstName: 'Responsável',
    kids: { kind: 'parent', sessionId: 'parent-session', authenticatedAt: 1 },
  })
  const result = await ParentSessionFrame({ children: <p>Curso</p> })
  const nodes = Children.toArray(result.props.children).filter(isValidElement)
  expect(nodes.some((node) => node.type === SessionBoundary)).toBe(true)
  expect(nodes.some((node) => node.type === ImpersonationBanner)).toBe(false)
})

test('perfil de criança em suporte continua recusado na área dos pais', async () => {
  getSession.mockResolvedValue({
    id: 'profile',
    firstName: 'Criador',
    activeProfile: { accountId: 'account' },
    act: { sub: 'operator', mode: 'readonly' },
  })
  await expect(ParentSessionFrame({ children: <p>Curso</p> })).rejects.toThrow(
    'REDIRECT:/login/responsavel',
  )
})
