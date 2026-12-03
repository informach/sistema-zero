import { beforeEach, expect, mock, test } from 'bun:test'
import { Children, isValidElement } from 'react'

const getSession = mock()
const gatewayFetchReadonly = mock()
mock.module('server-only', () => ({}))
mock.module('@/server/session', () => ({ getSession }))
mock.module('../../src/server/session', () => ({ getSession }))
mock.module('@/server/shell', () => ({ shell: { gateway: { gatewayFetchReadonly } } }))
mock.module('../../src/server/shell', () => ({ shell: { gateway: { gatewayFetchReadonly } } }))
mock.module('../../src/app/pais/_components/parent-shell', () => ({
  ParentShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))
mock.module('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error('REDIRECT:' + url)
  },
  useRouter: () => ({ replace() {} }),
}))

const { ParentSessionFrame } = await import('../../src/components/kids/parent-session-frame')
const { ImpersonationBanner } = await import(
  '@sistemazero/member-shell/components/impersonation-banner'
)
const { SessionBoundary } = await import('../../src/components/kids/session-boundary')
const { default: AtendimentoPage } = await import('../../src/app/pais/ajuda/atendimento/page')
const { CustomerHelpdeskPortal } = await import(
  '@sistemazero/member-shell/components/customer-helpdesk-portal'
)

beforeEach(() => {
  getSession.mockReset()
  gatewayFetchReadonly.mockReset()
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

test('suporte recebe orientação para o Admin sem abrir o portal exclusivo do responsável', async () => {
  getSession.mockResolvedValue({
    id: 'account',
    firstName: 'Responsável',
    act: { sub: 'operator', mode: 'readonly' },
  })
  const result = await AtendimentoPage({ searchParams: Promise.resolve({}) })
  expect(gatewayFetchReadonly).not.toHaveBeenCalled()
  expect(result.props.children.type).toBe('section')
  const children = Children.toArray(result.props.children.props.children).filter(
    isValidElement<{ children?: React.ReactNode }>,
  )
  expect(children.some((child) => child.type === CustomerHelpdeskPortal)).toBe(false)
  const paragraph = children.find((child) => child.type === 'p')
  expect(Children.toArray(paragraph?.props.children).join('')).toContain('Helpdesk no Admin')
})

test('responsável mantém o portal de atendimento e a leitura dos próprios chamados', async () => {
  getSession.mockResolvedValue({
    id: 'account',
    firstName: 'Responsável',
    kids: { kind: 'parent', sessionId: 'parent-session', authenticatedAt: 1 },
  })
  const page = { items: [], total: 0, hasMore: false, nextCursor: null }
  gatewayFetchReadonly.mockResolvedValue({ status: 200, body: page })
  const result = await AtendimentoPage({ searchParams: Promise.resolve({}) })
  expect(gatewayFetchReadonly).toHaveBeenCalledTimes(1)
  const portal = Children.toArray(result.props.children)
    .filter(isValidElement<{ initialPage: unknown; initialLoadFailed: boolean }>)
    .find((child) => child.type === CustomerHelpdeskPortal)
  expect(portal?.props.initialPage).toEqual(page)
  expect(portal?.props.initialLoadFailed).toBe(false)
})
