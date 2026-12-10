import { beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * O `/pensa` passa ao Pensa a sessão de suporte só leitura que ele já conhece (a mesma régua que
 * desliga a fala), para a faixa de leitura aparecer desde o primeiro quadro, sem esperar a
 * primeira recusa do BFF. Só os adaptadores de sessão, do Members e do shell são falsos. Roda em processo próprio
 * (`tests/pensa-page-support.test.ts`): o `mock.module` do bun vale para todos os arquivos.
 * Revisão da E6: a mesma página fecha a conversa pela regra do Zappy da escola, não só pelos pais.
 */
const getSession = mock()
const checkPensaAccessReadonly = mock()
const getGamificationReadonly = mock()
// A página lê a env (a chave da narração); um segredo de desenvolvimento basta para o parse.
process.env.JWT_HS256_SECRET ??= 'pensa-page-support-test-secret-0123456789'

mock.module('server-only', () => ({}))
mock.module('@/server/session', () => ({ getSession }))
mock.module('../../src/server/session', () => ({ getSession }))
const membersMock = { checkPensaAccessReadonly, getGamificationReadonly }
mock.module('@/server/members', () => membersMock)
mock.module('../../src/server/members', () => membersMock)
const shellMock = { shell: { auth: { getMyProfileReadonly: async () => null } } }
mock.module('@/server/shell-context', () => shellMock)
mock.module('../../src/server/shell-context', () => shellMock)

const { kidsTools } = await import('../learner-tools-fixtures')
const { default: PensaPage } = await import('../../src/app/(app)/pensa/page')
const { PensaClient } = await import('../../src/components/kids/pensa-client')
const { KidsPensaAiOff } = await import('../../src/components/kids/kids-pensa-ai-off')
const { ToolRouteRecado } = await import('../../src/components/kids/tool-route-recado')

async function clientProps() {
  const element = (await PensaPage({ searchParams: Promise.resolve({}) })) as {
    type: unknown
    props: { supportReadOnly?: boolean; voiceEnabled?: boolean }
  }
  expect(element.type).toBe(PensaClient)
  return element.props
}

beforeEach(() => {
  getSession.mockReset()
  checkPensaAccessReadonly.mockReset()
  getGamificationReadonly.mockReset()
  checkPensaAccessReadonly.mockResolvedValue({ status: 200, body: { access: { pensa: true } } })
  getGamificationReadonly.mockResolvedValue({
    status: 200,
    body: { tools: kidsTools(['studio', 'pinta', 'molda', 'pensa', 'ai']) },
  })
})

describe('o /pensa e a sessão de suporte', () => {
  test('suporte só leitura começa em leitura e sem a fala', async () => {
    getSession.mockResolvedValue({
      id: 'perfil-1',
      kids: { kind: 'student' },
      act: { sub: 'equipe-1', mode: 'readonly' },
    })
    const props = await clientProps()
    expect(props.supportReadOnly).toBe(true)
    expect(props.voiceEnabled).toBe(false)
  })
  test('suporte com escrita liberada e a criança sozinha não ligam a leitura', async () => {
    getSession.mockResolvedValue({
      id: 'perfil-1',
      kids: { kind: 'student' },
      act: { sub: 'equipe-1', mode: 'write' },
    })
    expect((await clientProps()).supportReadOnly).toBe(false)
    getSession.mockResolvedValue({ id: 'perfil-1', kids: { kind: 'student' } })
    expect((await clientProps()).supportReadOnly).toBe(false)
  })
})

describe('o /pensa com a conversa com o Zappy desligada (revisão da E6)', () => {
  /** A tela do recado que a página devolveu (o componente e as props dele). */
  async function recado() {
    const element = (await PensaPage({ searchParams: Promise.resolve({}) })) as {
      type: unknown
      props: { screen: { type?: unknown; props?: { schoolReason?: string } } | unknown }
    }
    // Comparar o tipo, nunca o elemento inteiro (a falha formataria a árvore toda).
    expect(element.type === ToolRouteRecado).toBe(true)
    return element.props.screen as { type?: unknown; props?: { schoolReason?: string } }
  }

  test('a escola desligou: o recado da escola, com o motivo', async () => {
    getSession.mockResolvedValue({ id: 'perfil-1', kids: { kind: 'student' } })
    getGamificationReadonly.mockResolvedValue({
      status: 200,
      body: {
        tools: kidsTools(['studio', 'pinta', 'molda', 'pensa', 'ai']),
        parentControls: { aiChat: true },
        schoolControls: { aiChat: false, rule: 'desligado', reason: 'faixa' },
      },
    })
    const screen = await recado()
    expect(screen.type === KidsPensaAiOff).toBe(true)
    expect(screen.props?.schoolReason).toBe('faixa')
  })

  test('os pais desligaram: o recado da família (vence a escola)', async () => {
    getSession.mockResolvedValue({ id: 'perfil-1', kids: { kind: 'student' } })
    getGamificationReadonly.mockResolvedValue({
      status: 200,
      body: {
        tools: kidsTools(['studio', 'pinta', 'molda', 'pensa', 'ai']),
        parentControls: { aiChat: false },
        schoolControls: { aiChat: false, rule: 'desligado', reason: 'faixa' },
      },
    })
    const screen = await recado()
    expect(screen === KidsPensaAiOff).toBe(true)
  })
})
