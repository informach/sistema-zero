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
const checkCreativeToolsAccessReadonly = mock()
const getStudioUnlocksReadonly = mock()
const checkPintaAccessReadonly = mock()
// A página lê a env (a chave da narração); um segredo de desenvolvimento basta para o parse.
process.env.JWT_HS256_SECRET ??= 'pensa-page-support-test-secret-0123456789'

mock.module('server-only', () => ({}))
mock.module('@/server/session', () => ({ getSession }))
mock.module('../../src/server/session', () => ({ getSession }))
const membersMock = {
  checkCreativeToolsAccessReadonly,
  checkPensaAccessReadonly,
  checkPintaAccessReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
}
mock.module('@/server/members', () => membersMock)
mock.module('../../src/server/members', () => membersMock)
const shellMock = { shell: { auth: { getMyProfileReadonly: async () => null } } }
mock.module('@/server/shell-context', () => shellMock)
mock.module('../../src/server/shell-context', () => shellMock)

const { kidsTools, kidsToolsInBand } = await import('../learner-tools-fixtures')
const { default: PensaPage } = await import('../../src/app/(app)/pensa/page')
const { PensaClient } = await import('../../src/components/kids/pensa-client')

async function clientProps() {
  const element = (await PensaPage({ searchParams: Promise.resolve({}) })) as {
    type: unknown
    props: {
      supportReadOnly?: boolean
      voiceEnabled?: boolean
      aiAllowed?: boolean
      band?: string | null
      studioIdeas?: boolean
      studioCreationSource?: string
      pintaDrawings?: boolean
    }
  }
  expect(element.type).toBe(PensaClient)
  return element.props
}

beforeEach(() => {
  getSession.mockReset()
  checkPensaAccessReadonly.mockReset()
  getGamificationReadonly.mockReset()
  checkCreativeToolsAccessReadonly.mockReset()
  getStudioUnlocksReadonly.mockReset()
  checkPintaAccessReadonly.mockReset()
  checkPintaAccessReadonly.mockResolvedValue({ status: 503, body: null })
  checkCreativeToolsAccessReadonly.mockResolvedValue({ status: 503, body: null })
  getStudioUnlocksReadonly.mockResolvedValue({ status: 503, body: null })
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
    expect(getGamificationReadonly).toHaveBeenCalledWith({ purpose: 'required' })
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

describe('o quadro manual continua disponível com a conversa de IA desligada', () => {
  test.each(['parent', 'school'])('%s desliga a ajuda sem bloquear o quadro manual', async (by) => {
    getSession.mockResolvedValue({ id: 'perfil-1', kids: { kind: 'student' } })
    getGamificationReadonly.mockResolvedValue({
      status: 200,
      body: {
        tools: kidsTools(['studio', 'pinta', 'molda', 'pensa', 'ai']),
        parentControls: { aiChat: by !== 'parent' },
        schoolControls: { aiChat: by !== 'school' },
      },
    })
    expect((await clientProps()).aiAllowed).toBe(false)
  })
  test('Faísca abre o quadro com sua faixa e sem oferecer IA', async () => {
    getSession.mockResolvedValue({ id: 'perfil-1', kids: { kind: 'student' } })
    getGamificationReadonly.mockResolvedValue({
      status: 200,
      body: { tools: kidsToolsInBand('faisca') },
    })
    const props = await clientProps()
    expect(props.aiAllowed).toBe(false)
    expect(props.band).toBe('faisca')
  })
})

describe('"Fazer no Estúdio" do quadro da Faísca', () => {
  const faiscaComEstudio = () => {
    getSession.mockResolvedValue({ id: 'perfil-1', kids: { kind: 'student' } })
    getGamificationReadonly.mockResolvedValue({
      status: 200,
      body: { tools: kidsTools(['studio', 'pinta', 'molda', 'pensa'], 'faisca') },
    })
    getStudioUnlocksReadonly.mockResolvedValue({
      status: 200,
      body: { blocks: ['sz_frame_cv_comecar', 'sz_cv_andar'] },
    })
  }
  test('com o Estúdio comprado e a Cena Viva da Faísca, o botão aparece', async () => {
    faiscaComEstudio()
    checkCreativeToolsAccessReadonly.mockResolvedValue({
      status: 200,
      body: { access: { 'estudio-completo': true } },
    })
    expect((await clientProps()).studioIdeas).toBe(true)
  })
  test('usa a fonte do Estúdio para conferir o jogo existente em outro aparelho', async () => {
    faiscaComEstudio()
    checkCreativeToolsAccessReadonly.mockResolvedValue({
      status: 200,
      body: { access: { 'estudio-completo': true }, creationSource: 'canonical_subject' },
    })
    expect((await clientProps()).studioCreationSource).toBe('canonical_subject')
    checkCreativeToolsAccessReadonly.mockResolvedValue({
      status: 200,
      body: { access: { 'estudio-completo': true }, creationSource: 'migrating' },
    })
    expect((await clientProps()).studioIdeas).toBe(false)
  })
  test('sem o Estúdio comprado, sem a leitura ou fora da Faísca, nada de botão', async () => {
    faiscaComEstudio()
    checkCreativeToolsAccessReadonly.mockResolvedValue({
      status: 200,
      body: { access: { 'estudio-completo': false } },
    })
    expect((await clientProps()).studioIdeas).toBe(false)
    checkCreativeToolsAccessReadonly.mockRejectedValue(new Error('fora do ar'))
    expect((await clientProps()).studioIdeas).toBe(false)
    checkCreativeToolsAccessReadonly.mockResolvedValue({
      status: 200,
      body: { access: { 'estudio-completo': true } },
    })
    getGamificationReadonly.mockResolvedValue({
      status: 200,
      body: { tools: kidsTools(['studio', 'pinta', 'molda', 'pensa'], 'construtor') },
    })
    expect((await clientProps()).studioIdeas).toBe(false)
  })
})

describe('"Meus desenhos" do quadro da Faísca', () => {
  const faiscaComPinta = (
    tools: Parameters<typeof kidsTools>[0] = ['studio', 'pinta', 'molda', 'pensa'],
    band: Parameters<typeof kidsTools>[1] = 'faisca',
  ) => {
    getSession.mockResolvedValue({ id: 'perfil-1', kids: { kind: 'student' } })
    getGamificationReadonly.mockResolvedValue({
      status: 200,
      body: { tools: kidsTools(tools, band) },
    })
  }
  test('com o Pinta comprado e na faixa, a aba aparece', async () => {
    faiscaComPinta()
    checkPintaAccessReadonly.mockResolvedValue({ status: 200, body: { access: { pinta: true } } })
    expect((await clientProps()).pintaDrawings).toBe(true)
  })
  test('sem o Pinta comprado, com a leitura falhando, sem a ferramenta ou fora da Faísca, nada', async () => {
    faiscaComPinta()
    checkPintaAccessReadonly.mockResolvedValue({ status: 200, body: { access: { pinta: false } } })
    expect((await clientProps()).pintaDrawings).toBe(false)
    checkPintaAccessReadonly.mockRejectedValue(new Error('fora do ar'))
    expect((await clientProps()).pintaDrawings).toBe(false)
    checkPintaAccessReadonly.mockResolvedValue({ status: 200, body: { access: { pinta: true } } })
    faiscaComPinta(['studio', 'molda', 'pensa'])
    expect((await clientProps()).pintaDrawings).toBe(false)
    faiscaComPinta(['studio', 'pinta', 'molda', 'pensa'], 'construtor')
    expect((await clientProps()).pintaDrawings).toBe(false)
  })
})

test('outras faixas e suporte só leitura não fazem as duas consultas exclusivas da Faísca', async () => {
  getSession.mockResolvedValue({ id: 'perfil-1', kids: { kind: 'student' } })
  expect((await clientProps()).studioIdeas).toBe(false)
  getSession.mockResolvedValue({
    id: 'perfil-1',
    kids: { kind: 'student' },
    act: { sub: 'equipe-1', mode: 'readonly' },
  })
  getGamificationReadonly.mockResolvedValue({
    status: 200,
    body: { tools: kidsTools(['studio', 'pensa'], 'faisca') },
  })
  expect((await clientProps()).studioIdeas).toBe(false)
  expect(checkCreativeToolsAccessReadonly).not.toHaveBeenCalled()
  expect(getStudioUnlocksReadonly).not.toHaveBeenCalled()
  expect(checkPintaAccessReadonly).not.toHaveBeenCalled()
})
