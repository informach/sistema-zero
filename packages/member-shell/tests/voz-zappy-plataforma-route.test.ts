import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { InMemoryRateLimiter } from '@sistemazero/core/security'
import type { Env } from '../src/lib/env'
import type { SessionUser } from '../src/lib/types'
import { semNomeDaCrianca } from '../src/lib/voz-zappy-plataforma'
import { saudacaoDoInicio } from '../src/lib/zappy-greeting'

mock.module('server-only', () => ({}))
const env = await import('../src/lib/env')
const { createVozZappyPlataformaRoutes } = await import('../src/routes/voz-zappy-plataforma')

const restorers: Array<() => void> = []
afterEach(() => {
  for (const restore of restorers.splice(0)) restore()
})

const CRIANCA: SessionUser = {
  id: '00000000-0000-4000-8000-000000000001',
  email: '',
  firstName: 'Lia',
  lastName: 'Souza',
  role: 'student',
  status: 'active',
  activeProfile: { accountId: '00000000-0000-4000-8000-000000000002', name: 'Lia Souza' },
  kids: {
    kind: 'student',
    sessionId: '00000000-0000-4000-8000-000000000003',
    deviceId: '00000000-0000-4000-8000-000000000004',
    grantId: '00000000-0000-4000-8000-000000000005',
  },
}

/** O mesmo roteiro do teste do core: a key fixa prova que a rota grava onde o admin grava. */
const KEY_DO_ADMIN = 'aulas/voz/88fed8e272794442064af0d1b33e98b4.mp3'
const PUBLICO = 'https://media.test'

function setup({
  user = CRIANCA as SessionUser | null,
  chave = 'fake-test-key' as string | null,
  existentes = [] as string[],
  porPerfil = 40,
  audience = 'kids' as 'kids' | 'adult',
} = {}) {
  const config = spyOn(env, 'getEnv').mockReturnValue({
    ELEVENLABS_API_KEY: chave ?? undefined,
  } as Env)
  restorers.push(() => config.mockRestore())
  const gravados = new Set(existentes)
  const criar = mock(async (key: string, _mp3: Uint8Array) => {
    gravados.add(key)
    return `${PUBLICO}/${key}`
  })
  const sintetizar = mock(async (_roteiro: string) => new Uint8Array(200))
  const limites = {
    perfil: new InMemoryRateLimiter(porPerfil, 86_400_000),
    global: new InMemoryRateLimiter(400, 86_400_000),
    emVoo: new Map<string, Promise<string | null>>(),
  }
  const route = createVozZappyPlataformaRoutes({
    session: { getSession: async () => user },
    audience,
    armazenamento: {
      existe: async (key) => gravados.has(key),
      criar,
      url: (key) => `${PUBLICO}/${key}`,
    },
    sintetizar,
    limites: () => limites,
  }).vozZappyFalas
  const pedir = async (textos: unknown) => {
    const response = await route.POST(
      new Request('https://kids.test/api/voz-zappy/falas', {
        method: 'POST',
        body: JSON.stringify({ textos }),
      }),
    )
    return { status: response.status, body: await response.json() }
  }
  return { pedir, criar, sintetizar }
}

test('o nome da criança sai antes de qualquer síntese ("Oi, Lia!" vira "Oi!")', async () => {
  const f = setup()
  const { status, body } = await f.pedir(['Oi, Lia!', 'Lia Souza, vamos criar?', 'Parabéns Lia!'])
  expect(status).toBe(200)
  expect(body.audios).toHaveLength(3)
  expect(body.audios.every((url: string | null) => url?.startsWith(`${PUBLICO}/aulas/voz/`))).toBe(
    true,
  )
  const enviados = f.sintetizar.mock.calls.map((call) => call[0])
  expect(enviados.sort()).toEqual(['Oi!', 'Parabéns!', 'Vamos criar?'])
  expect(enviados.some((texto) => /lia|souza/i.test(texto))).toBe(false)
})

test('o dado pessoal sai pela régua do tutor e só o texto limpo é gerado', async () => {
  const f = setup()
  const { body } = await f.pedir(['Escreva para crianca@example.com agora.'])
  expect(body.audios[0]).toBeString()
  const enviado = String(f.sintetizar.mock.calls[0]?.[0])
  expect(enviado).not.toContain('crianca@example.com')
})

test('o Olá usa somente o primeiro nome editorial e gera a saudação uma vez', async () => {
  const f = setup()
  const primeira = saudacaoDoInicio('Olá', 'Lia Souza')
  expect(primeira.texto).toBe('Olá, Lia!')
  const gerada = await f.pedir([primeira.catalogo])
  expect(gerada.status).toBe(200)
  expect((await f.pedir([saudacaoDoInicio('Olá', 'Lia Fernandes').catalogo])).body).toEqual(
    gerada.body,
  )
  expect(f.sintetizar.mock.calls.map(([roteiro]) => roteiro)).toEqual(['Olá, Lia!'])
  expect(saudacaoDoInicio('Olá', 'Nome Fora do Catálogo').catalogo).toBeNull()
  expect((await f.pedir([{ saudacao: 'Olá', nome: 'Lia Souza' }])).status).toBe(400)
  expect((await f.pedir([{ saudacao: 'Olá', nome: 'Lia', texto: 'Outro texto' }])).status).toBe(400)
})

test('a fala que o admin já gerou não volta ao ElevenLabs nem gasta a cota', async () => {
  const f = setup({ existentes: [KEY_DO_ADMIN], porPerfil: 1 })
  const { status, body } = await f.pedir([
    'Oi! Vamos criar um jogo com a tecla X?',
    'Oi! Vamos criar um jogo com a tecla X?',
  ])
  expect(status).toBe(200)
  expect(body.audios).toEqual([`${PUBLICO}/${KEY_DO_ADMIN}`, `${PUBLICO}/${KEY_DO_ADMIN}`])
  expect(f.sintetizar).not.toHaveBeenCalled()
  // A cota (1) continua inteira para uma fala nova.
  const nova = await f.pedir(['Uma fala nova.'])
  expect(nova.body.audios[0]).toBeString()
  expect(f.sintetizar).toHaveBeenCalledTimes(1)
})

test('a fala nova é gravada na MESMA key da autoria', async () => {
  const f = setup()
  const { body } = await f.pedir(['Oi! Vamos criar um jogo com a tecla X?'])
  expect(body.audios).toEqual([`${PUBLICO}/${KEY_DO_ADMIN}`])
  expect(f.criar.mock.calls[0]?.[0]).toBe(KEY_DO_ADMIN)
  expect(f.sintetizar.mock.calls[0]?.[0]).toBe('Oi! Vamos criar um jogo com a tecla xis?')
})

test('a cota por perfil conta só as falas novas; a que passa do teto volta null', async () => {
  const f = setup({ porPerfil: 2 })
  const { body } = await f.pedir(['Primeira.', 'Segunda.', 'Terceira.'])
  expect(body.audios.filter((url: string | null) => url === null)).toHaveLength(1)
  expect(f.sintetizar).toHaveBeenCalledTimes(2)
})

test('texto acima do limite volta null sem gerar; o resto do pedido segue', async () => {
  const f = setup()
  const { status, body } = await f.pedir(['a'.repeat(301), 'Curta.'])
  expect(status).toBe(200)
  expect(body.audios[0]).toBeNull()
  expect(body.audios[1]).toBeString()
  expect(f.sintetizar).toHaveBeenCalledTimes(1)
})

test('mais de 8 textos ou corpo torto é 400', async () => {
  const f = setup()
  expect((await f.pedir(Array.from({ length: 9 }, (_, i) => `Fala ${i}.`))).status).toBe(400)
  expect((await f.pedir('não é lista')).status).toBe(400)
  expect(f.sintetizar).not.toHaveBeenCalled()
})

test('sem a chave do ElevenLabs, 503 (o botão fica na voz do navegador)', async () => {
  const f = setup({ chave: null })
  expect((await f.pedir(['Oi!'])).status).toBe(503)
  expect(f.sintetizar).not.toHaveBeenCalled()
})

test('a sessão de suporte (só leitura) é recusada', async () => {
  const suporte: SessionUser = {
    ...CRIANCA,
    kids: { kind: 'support', sessionId: '00000000-0000-4000-8000-000000000006' },
    act: { sub: '00000000-0000-4000-8000-000000000007', mode: 'readonly' },
  }
  const f = setup({ user: suporte })
  expect((await f.pedir(['Oi!'])).status).toBe(403)
  expect(f.sintetizar).not.toHaveBeenCalled()
})

test('a equipe ouve; o adulto comum e a sessão vazia não', async () => {
  const equipe: SessionUser = {
    ...CRIANCA,
    kids: undefined,
    activeProfile: undefined,
    role: 'admin',
  }
  expect((await setup({ user: equipe }).pedir(['Oi!'])).status).toBe(200)
  const adulto: SessionUser = { ...equipe, role: 'student' }
  expect((await setup({ user: adulto }).pedir(['Oi!'])).status).toBe(403)
  expect((await setup({ user: null }).pedir(['Oi!'])).status).toBe(401)
  expect((await setup({ audience: 'adult' }).pedir(['Oi!'])).status).toBe(403)
  expect((await setup({ audience: 'adult', user: adulto }).pedir(['Oi!'])).status).toBe(200)
  expect(
    (
      await setup({
        audience: 'adult',
        user: { ...adulto, activeProfile: CRIANCA.activeProfile },
      }).pedir(['Oi!'])
    ).status,
  ).toBe(403)
})

test('semNomeDaCrianca: tira o nome com a vírgula e devolve igual o texto sem nome', () => {
  expect(semNomeDaCrianca('Oi, Lia!', ['Lia'])).toBe('Oi!')
  expect(semNomeDaCrianca('Muito bem, Lia Souza.', ['Lia', 'Lia Souza'])).toBe('Muito bem.')
  expect(semNomeDaCrianca('A Liana chegou.', ['Lia'])).toBe('A Liana chegou.')
  expect(semNomeDaCrianca('Vamos criar?', ['Lia'])).toBe('Vamos criar?')
})

test('em staging um 401 do provedor pausa só a síntese, preserva o cache e permite nova tentativa', async () => {
  const anterior = process.env.RAILWAY_ENVIRONMENT_NAME
  const tempo = spyOn(Date, 'now')
  const log = spyOn(console, 'error').mockImplementation(() => {})
  try {
    process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
    const f = setup({ existentes: [KEY_DO_ADMIN] })
    f.sintetizar.mockRejectedValueOnce(new Error('VOICE_PROVIDER_401'))
    expect((await f.pedir(['Uma frase.'])).body.audios).toEqual([null])
    expect(
      (await f.pedir(['Outra frase.', 'Oi! Vamos criar um jogo com a tecla X?'])).body.audios,
    ).toEqual([null, `${PUBLICO}/${KEY_DO_ADMIN}`])
    expect(f.sintetizar).toHaveBeenCalledTimes(1)
    tempo.mockReturnValue(Date.now() + 61_000)
    expect((await f.pedir(['Outra frase.'])).body.audios[0]).toBeString()
    expect(f.sintetizar).toHaveBeenCalledTimes(2)
  } finally {
    tempo.mockRestore()
    log.mockRestore()
    if (anterior === undefined) delete process.env.RAILWAY_ENVIRONMENT_NAME
    else process.env.RAILWAY_ENVIRONMENT_NAME = anterior
  }
})
