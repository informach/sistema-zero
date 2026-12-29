import { afterEach, describe, expect, mock, setSystemTime, spyOn, test } from 'bun:test'

// `server-only` lança fora do React Server: neutralizado para testar o cliente e a rota.
mock.module('server-only', () => ({}))

import type { AiTranscribeRequest, AiTranscribeResult } from '@sistemazero/ai-contracts'
import { type AiClient, AiClientError } from '@sistemazero/ai-contracts/client'
import { InMemoryRateLimiter } from '@sistemazero/core/security'
import type { ProfileView, SessionUser } from '../src/lib/types'
import {
  audioFormatFromBytes,
  isHallucinatedTranscript,
  PENSA_SPOKEN_TEXT_MAX_CHARS,
  SPOKEN_AUDIO_MAX_BYTES,
  SPOKEN_MAX_CHARS_HEADER,
  SPOKEN_TEXT_MAX_CHARS,
  sanitizeSpokenContext,
  TRANSCRIBE_KEYWORDS,
  tidyTranscript,
  transcribePrompt,
} from '../src/lib/voice/transcription'
import type { TranscribeDeps, TranscribeInput } from '../src/server/voice-transcribe'
import { aiAttempt, aiJson, fetchDouble, isAiCall } from './support/ai-service'

// Depois do mock: import estático sobe antes dele e o `server-only` lançaria.
const { createVoiceRoutes } = await import('../src/routes/voice')
const envModule = await import('../src/lib/env')
const { EnvSchema } = envModule
const { TranscribeError, transcribeSpeech, isVoiceInputConfigured } = await import(
  '../src/server/voice-transcribe'
)
type TranscribeError = InstanceType<typeof TranscribeError>

const WEBM = Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0])
const MP4 = Uint8Array.from([0, 0, 0, 0x20, ...Buffer.from('ftypM4A '), 0, 0, 0, 0])
const OGG = Uint8Array.from([...Buffer.from('OggS'), 0, 0, 0, 0, 0, 0, 0, 0])
const WAV = Uint8Array.from([...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('WAVE')])

/** Uma "gravação" do tamanho pedido, com a assinatura do formato na frente. */
function gravacao(bytes = 4096, cabecalho: Uint8Array = WEBM): Uint8Array {
  const out = new Uint8Array(bytes)
  out.set(cabecalho.subarray(0, Math.min(cabecalho.length, bytes)))
  return out
}

describe('regras puras da fala', () => {
  test('o formato sai dos BYTES, não do MIME do navegador', () => {
    expect(audioFormatFromBytes(WEBM)).toBe('webm')
    expect(audioFormatFromBytes(MP4)).toBe('m4a')
    expect(audioFormatFromBytes(OGG)).toBe('ogg')
    expect(audioFormatFromBytes(WAV)).toBe('wav')
    expect(audioFormatFromBytes(Uint8Array.from(Buffer.from('<html><body>oi</body>')))).toBeNull()
    expect(audioFormatFromBytes(WEBM.subarray(0, 8))).toBeNull()
  })

  test('o contexto da aula perde controle e marcação, e acima de 200 é cortado por caractere', () => {
    expect(sanitizeSpokenContext('Fase 2\n<script> · Parte {1}')).toBe('Fase 2 script · Parte 1')
    const longo = sanitizeSpokenContext('🎮'.repeat(250))
    expect(Array.from(longo)).toHaveLength(200)
    expect(longo.endsWith('🎮')).toBe(true)
    expect(sanitizeSpokenContext(null)).toBe('')
  })

  test('o prompt descreve a situação e só leva o vocabulário quando pedido', () => {
    const principal = transcribePrompt('O Farol · Andar')
    expect(principal).toContain('Ela está em: O Farol · Andar.')
    expect(principal).not.toContain('Zappy')
    const reserva = transcribePrompt('', true)
    expect(reserva).not.toContain('Ela está em')
    for (const palavra of ['Zappy', 'Estúdio', 'Mural dos Criadores'])
      expect(reserva).toContain(palavra)
  })

  test('as palavras-chave cabem no que o provedor aceita (até 5 palavras, sem <, > nem quebra)', () => {
    for (const palavra of TRANSCRIBE_KEYWORDS) {
      expect(palavra.split(' ').length).toBeLessThanOrEqual(5)
      expect(palavra).not.toMatch(/[<>\n]/)
    }
  })

  test('alucinação conhecida conta como vazio, mas a fala que a contém não perde nada', () => {
    for (const lixo of [
      'Legendas pela comunidade Amara.org',
      'Obrigado por assistir!',
      '  inscreva-se no canal ',
      '',
      '...',
    ])
      expect(isHallucinatedTranscript(lixo)).toBe(true)
    expect(isHallucinatedTranscript('meu jogo não pula, obrigado por assistir o vídeo')).toBe(false)
    expect(isHallucinatedTranscript('o Zappy não responde')).toBe(false)
    // A assinatura só conta como PALAVRAS inteiras ("a Samara organizou" é fala de verdade).
    expect(isHallucinatedTranscript('A Samara organizou os blocos e o personagem não pula')).toBe(
      false,
    )
    expect(isHallucinatedTranscript('minha amiga Tamara organizou a aula')).toBe(false)
    expect(isHallucinatedTranscript('a câmara orgânica do jogo')).toBe(false)
  })

  test('o texto final tem espaços simples e é cortado sem partir emoji', () => {
    expect(tidyTranscript('  oi \n\n tudo   bem ')).toBe('oi tudo bem')
    const longo = tidyTranscript('🙂'.repeat(SPOKEN_TEXT_MAX_CHARS + 50))
    expect(Array.from(longo)).toHaveLength(SPOKEN_TEXT_MAX_CHARS)
    expect(tidyTranscript('a'.repeat(1200), PENSA_SPOKEN_TEXT_MAX_CHARS)).toHaveLength(1200)
    expect(longo.endsWith('🙂')).toBe(true)
  })
})

const MODELO = { provider: 'openai' as const, model: 'gpt-transcribe' }

type Chamada = { request: AiTranscribeRequest; signal?: AbortSignal }
type Resposta = AiTranscribeResult | Error | ((chamada: Chamada) => Promise<AiTranscribeResult>)

/** Um serviço de IA de mentira: cada resposta da lista atende uma chamada, na ordem. */
function servico(respostas: Resposta[]) {
  const chamadas: Chamada[] = []
  const client: AiClient = {
    async transcribe(request, signal) {
      const chamada = { request, signal }
      chamadas.push(chamada)
      const proxima = respostas.shift()
      if (!proxima) throw new Error('chamada a mais')
      if (proxima instanceof Error) throw proxima
      if (typeof proxima === 'function') return proxima(chamada)
      return proxima
    },
    complete: async () => {
      throw new Error('a voz não usa complete')
    },
    lookupGeneration: async () => {
      throw new Error('a voz não consulta gerações')
    },
    status: async () => {
      throw new Error('a voz não lê o estado')
    },
  }
  return { chamadas, client }
}

const ok = (text: string): AiTranscribeResult => ({
  ok: true,
  text,
  ...MODELO,
  costUsd: 0.0001,
  attempts: [aiAttempt({ ...MODELO, generationId: null })],
})
const falhou = (
  kind: 'not_configured' | 'unavailable' | 'invalid_request',
  reasons: Array<'quota' | 'timeout' | 'unavailable' | 'auth'> = ['unavailable'],
  message = 'texto da criança: meu nome é Ana',
): AiTranscribeResult => ({
  ok: false,
  kind,
  message,
  attempts: reasons.map((reason) =>
    aiAttempt({
      ...MODELO,
      outcome: 'failed',
      reason,
      certainty: reason === 'timeout' ? 'uncertain' : 'rejected',
      costUsd: null,
      generationId: null,
    }),
  ),
})

function deps(client: AiClient | null): TranscribeDeps {
  return { client }
}

async function falha(input: TranscribeInput, d: TranscribeDeps): Promise<TranscribeError> {
  const erro = await transcribeSpeech(input, d).then(
    () => null,
    (e: unknown) => e,
  )
  expect(erro).toBeInstanceOf(TranscribeError)
  return erro as TranscribeError
}

describe('o interruptor VOICE_INPUT_ENABLED', () => {
  const base = { ...process.env }
  const ler = (valor: string | undefined) => {
    const parsed = EnvSchema.safeParse({ ...base, VOICE_INPUT_ENABLED: valor })
    expect(parsed.success).toBe(true)
    return parsed.success ? parsed.data.VOICE_INPUT_ENABLED : null
  }
  test('um valor digitado errado nunca derruba o app: só "true" liga', () => {
    for (const ligado of ['true', 'TRUE', ' True ']) expect(ler(ligado)).toBe(true)
    for (const desligado of [undefined, '', 'false', '1', 'sim', 'yes'])
      expect(ler(desligado)).toBe(false)
  })
})

describe('transcribeSpeech (serviço de IA)', () => {
  // Full review de 14/10/2026: o servidor tinha tirado o teto de TODOS os formulários para servir
  // só o Pensa. O padrão volta a ser 1000; o teto maior só com o pedido explícito.
  test('o teto de 1000 vale por padrão, e só o pedido explícito leva até 4000', async () => {
    const fala = 'a'.repeat(1200)
    const padrao = await transcribeSpeech(
      { audio: gravacao(64), format: 'webm' },
      deps(servico([ok(fala)]).client),
    )
    expect(padrao.text).toHaveLength(SPOKEN_TEXT_MAX_CHARS)
    const pensa = await transcribeSpeech(
      { audio: gravacao(64), format: 'webm', maxChars: PENSA_SPOKEN_TEXT_MAX_CHARS },
      deps(servico([ok(fala)]).client),
    )
    expect(pensa.text).toHaveLength(1200)
  })

  test('manda o áudio em base64 com idioma, os dois prompts, o vocabulário e o prazo único', async () => {
    const { chamadas, client } = servico([ok('  meu personagem   não pula ')])
    const audio = gravacao(64)
    const result = await transcribeSpeech(
      { audio, format: 'webm', context: 'O Farol · Andar' },
      deps(client),
    )
    expect(result).toEqual({ text: 'meu personagem não pula', model: 'openai:gpt-transcribe' })
    expect(chamadas).toHaveLength(1)
    const { request } = chamadas[0] as Chamada
    expect(request.audioBase64).toBe(Buffer.from(audio).toString('base64'))
    expect(request.format).toBe('webm')
    expect(request.language).toBe('pt')
    expect(request.timeoutMs).toBe(30_000)
    // O 1º modelo da fila recebe o vocabulário em `keywords`; as reservas, no texto do prompt.
    expect(request.prompt).toContain('O Farol · Andar')
    expect(request.prompt).toBe(transcribePrompt('O Farol · Andar'))
    expect(request.keywords).toEqual([...TRANSCRIBE_KEYWORDS])
    expect(request.fallbackPrompt).toBe(transcribePrompt('O Farol · Andar', true))
    expect(request.fallbackPrompt).toContain('Zappy')
  })

  test('o recorte do áudio vai inteiro e só ele (sem os bytes vizinhos do buffer)', async () => {
    const { chamadas, client } = servico([ok('oi')])
    const buffer = gravacao(128)
    const recorte = buffer.subarray(16, 80)
    await transcribeSpeech({ audio: recorte, format: 'ogg' }, deps(client))
    expect((chamadas[0] as Chamada).request.audioBase64).toBe(
      Buffer.from(recorte).toString('base64'),
    )
  })

  test('a fila de reserva roda no serviço: aqui é UMA chamada, sem repetir em nenhuma falha', async () => {
    for (const resposta of [
      falhou('unavailable', ['quota', 'unavailable']),
      falhou('not_configured', []),
      falhou('invalid_request', ['auth']),
      new AiClientError('Serviço de IA indisponível', 'unavailable'),
      new AiClientError('IA recusado (502)', 'unavailable', 502),
      new AiClientError('Serviço de IA não configurado', 'not_configured', 503),
    ]) {
      const { chamadas, client } = servico([resposta, ok('nunca')])
      const erro = await falha({ audio: gravacao(64), format: 'webm' }, deps(client))
      expect(erro.reason).toBe('unavailable')
      expect(chamadas).toHaveLength(1)
    }
  })

  test('algum elo estourou o prazo: o motivo é "timeout"', async () => {
    const { chamadas, client } = servico([falhou('unavailable', ['unavailable', 'timeout'])])
    const erro = await falha({ audio: gravacao(64), format: 'webm' }, deps(client))
    expect(erro.reason).toBe('timeout')
    expect(chamadas).toHaveLength(1)
  })

  test('silêncio que virou "Obrigado por assistir" (ou nada) conta como vazio', async () => {
    for (const texto of ['Obrigado por assistir!', '', '   \n ', '...']) {
      const erro = await falha(
        { audio: gravacao(64), format: 'webm' },
        deps(servico([ok(texto)]).client),
      )
      expect(erro.reason).toBe('empty')
    }
  })

  test('nenhum erro nem log leva o áudio, a mensagem do serviço ou o texto da fala', async () => {
    const avisos: unknown[] = []
    const original = console.warn
    console.warn = (...args: unknown[]) => {
      avisos.push(args)
    }
    try {
      // Bytes reconhecíveis: nenhum pedaço do áudio em base64 pode aparecer no registro.
      const audio = Uint8Array.from({ length: 96 }, (_, i) => (i * 37 + 11) & 255)
      audio.set(WEBM.subarray(0, 4))
      const trecho = Buffer.from(audio).toString('base64').slice(8, 40)
      for (const resposta of [
        falhou('unavailable', ['unavailable', 'quota']),
        new AiClientError(`IA recusado: texto da criança: meu nome é Ana ${trecho}`, 'unavailable'),
      ]) {
        avisos.length = 0
        const erro = await falha({ audio, format: 'webm' }, deps(servico([resposta]).client))
        expect(erro.reason).toBe('unavailable')
        const tudo = JSON.stringify([String(erro), erro.message, avisos])
        expect(tudo).not.toContain('Ana')
        expect(tudo).not.toContain('texto da criança')
        expect(tudo).not.toContain(trecho)
        expect(avisos).toHaveLength(1)
      }

      // O caminho do vazio (alucinação descartada) não registra NADA, nem o texto descartado.
      avisos.length = 0
      const vazio = await falha(
        { audio, format: 'webm' },
        deps(servico([ok('Obrigado por assistir!')]).client),
      )
      expect(vazio.reason).toBe('empty')
      expect(avisos).toHaveLength(0)
      expect(vazio.message).not.toContain('assistir')
    } finally {
      console.warn = original
    }
  })

  test('o navegador foi embora: nada é chamado e o motivo é "aborted"', async () => {
    const { chamadas, client } = servico([ok('nunca')])
    const controle = new AbortController()
    controle.abort()
    const erro = await falha(
      { audio: gravacao(64), format: 'webm', signal: controle.signal },
      deps(client),
    )
    expect(erro.reason).toBe('aborted')
    expect(chamadas).toHaveLength(0)
  })

  test('o navegador vai embora NO MEIO da chamada: o sinal chega ao serviço e o motivo é "aborted"', async () => {
    const controle = new AbortController()
    let abortouNoServico = false
    const { chamadas, client } = servico([
      ({ signal }) =>
        new Promise<AiTranscribeResult>((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            abortouNoServico = true
            reject(new AiClientError('Pedido cancelado', 'unavailable'))
          })
          queueMicrotask(() => controle.abort())
        }),
    ])
    const erro = await falha(
      { audio: gravacao(64), format: 'webm', signal: controle.signal },
      deps(client),
    )
    expect(erro.reason).toBe('aborted')
    expect(abortouNoServico).toBe(true)
    expect(chamadas).toHaveLength(1)
  })

  test('sem o serviço de IA: indisponível, sem chamar ninguém', async () => {
    const erro = await falha({ audio: gravacao(64), format: 'webm' }, deps(null))
    expect(erro.reason).toBe('unavailable')
  })

  test('sem deps, vai ao serviço de IA pelo gateway e ir embora derruba o socket', async () => {
    const urls: string[] = []
    let socket: AbortSignal | null | undefined
    const controle = new AbortController()
    const rede = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble((url, init) => {
        urls.push(String(url))
        if (urls.length === 1) return aiJson(ok('pelo gateway'))
        return new Promise<Response>((_resolve, reject) => {
          socket = init?.signal
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('abortado', 'AbortError')),
          )
          queueMicrotask(() => controle.abort())
        })
      }),
    )
    try {
      expect(await transcribeSpeech({ audio: gravacao(64), format: 'webm' })).toEqual({
        text: 'pelo gateway',
        model: 'openai:gpt-transcribe',
      })
      const erro = await falha({ audio: gravacao(64), format: 'webm', signal: controle.signal }, {})
      expect(erro.reason).toBe('aborted')
      expect(socket?.aborted).toBe(true)
      expect(urls.every((url) => isAiCall(url, '/ai/internal/transcribe'))).toBe(true)
    } finally {
      rede.mockRestore()
    }
  })

  test('a fala só fica ligada com o interruptor E o serviço de IA alcançável', () => {
    const real = envModule.getEnv()
    const env = spyOn(envModule, 'getEnv')
    try {
      env.mockReturnValue({ ...real, VOICE_INPUT_ENABLED: true })
      expect(isVoiceInputConfigured()).toBe(true)
      env.mockReturnValue({ ...real, VOICE_INPUT_ENABLED: false })
      expect(isVoiceInputConfigured()).toBe(false)
      env.mockReturnValue({
        ...real,
        VOICE_INPUT_ENABLED: true,
        MEMBER_SHELL_HMAC_SECRET: undefined,
      })
      expect(isVoiceInputConfigured()).toBe(false)
    } finally {
      env.mockRestore()
    }
  })
})

const KIDS_ID = '11111111-1111-4111-8111-111111111111'
const SESSION = '22222222-2222-4222-8222-222222222222'
const DEVICE = '33333333-3333-4333-8333-333333333333'
const GRANT = '44444444-4444-4444-8444-444444444444'

const crianca: SessionUser = {
  id: KIDS_ID,
  email: '',
  firstName: 'Ana',
  lastName: '',
  role: 'customer',
  status: 'active',
  kids: { kind: 'student', sessionId: SESSION, deviceId: DEVICE, grantId: GRANT },
}

function perfil(extra: Partial<ProfileView> = {}): ProfileView {
  return {
    id: KIDS_ID,
    name: 'Ana',
    avatarUrl: null,
    whatsapp: null,
    birthDate: null,
    publicProfileEnabled: false,
    voiceInputEnabled: true,
    sortOrder: 0,
    ...extra,
  }
}

function limitesNovos() {
  const box = {
    minute: new InMemoryRateLimiter(6, 60_000),
    hour: new InMemoryRateLimiter(40, 3_600_000),
    global: new InMemoryRateLimiter(600, 3_600_000),
    inflight: new Set<string>(),
  }
  return () => box
}

type PerfilResposta = { status: number; body: { profile: ProfileView | null } | null }

function montar(
  opts: {
    sessao?: SessionUser | null
    perfil?: PerfilResposta
    configurada?: boolean
    transcrever?: (input: TranscribeInput) => Promise<{ text: string; model: string }>
    limites?: ReturnType<typeof limitesNovos>
  } = {},
) {
  const recebidos: TranscribeInput[] = []
  const leiturasDoPerfil: number[] = []
  const routes = createVoiceRoutes({
    session: { getSession: async () => (opts.sessao === undefined ? crianca : opts.sessao) },
    auth: {
      getMyProfile: async () => {
        leiturasDoPerfil.push(1)
        return (opts.perfil ?? { status: 200, body: { profile: perfil() } }) as never
      },
    },
    configured: () => opts.configurada ?? true,
    limits: opts.limites ?? limitesNovos(),
    transcribe:
      opts.transcrever ??
      (async (input) => {
        recebidos.push(input)
        return { text: 'meu personagem não pula', model: 'openai/gpt-transcribe' }
      }),
  })
  return { routes, recebidos, leiturasDoPerfil }
}

function pedido(
  corpo: Uint8Array | null = gravacao(),
  headers: Record<string, string> = {},
): Request {
  return new Request('https://kids.test/api/voice/transcribe', {
    method: 'POST',
    headers: { 'content-type': 'audio/webm;codecs=opus', 'x-sz-viewer': KIDS_ID, ...headers },
    body: corpo as BodyInit | null,
  })
}

async function codigo(res: Response): Promise<string> {
  return ((await res.json()) as { error: { code: string } }).error.code
}

describe('POST /api/voice/transcribe', () => {
  test('a criança com a fala ligada recebe só o texto, com o contexto da aula decodificado', async () => {
    const { routes, recebidos } = montar()
    const res = await routes.voiceTranscribe.POST(
      pedido(gravacao(), { 'x-sz-voice-context': encodeURIComponent('O Farol 🌊 · Andar') }),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(await res.json()).toEqual({ text: 'meu personagem não pula' })
    expect(recebidos).toHaveLength(1)
    const recebido = recebidos[0] as TranscribeInput
    expect(recebido.format).toBe('webm')
    expect(recebido.context).toBe('O Farol 🌊 · Andar')
    expect(recebido.audio.byteLength).toBe(4096)
  })

  test('o teto maior só vale para o formulário que pede EXATAMENTE o do Pensa', async () => {
    const tetos: (number | undefined)[] = []
    for (const header of [null, '4000', '9999', '1000', ' 4000 ', 'abc']) {
      const { routes, recebidos } = montar()
      const res = await routes.voiceTranscribe.POST(
        pedido(gravacao(), header === null ? {} : { [SPOKEN_MAX_CHARS_HEADER]: header }),
      )
      expect(res.status).toBe(200)
      tetos.push(recebidos[0]?.maxChars)
    }
    expect(tetos).toEqual([1000, 4000, 1000, 1000, 4000, 1000])
  })

  test('o MIME do Safari (audio/mp4) passa, e o formato vem dos bytes', async () => {
    const { routes, recebidos } = montar()
    const res = await routes.voiceTranscribe.POST(
      pedido(gravacao(4096, MP4), { 'content-type': 'audio/mp4' }),
    )
    expect(res.status).toBe(200)
    expect(recebidos[0]?.format).toBe('m4a')
  })

  test('contexto com percent-encoding quebrado é ignorado, sem derrubar o pedido', async () => {
    const { routes, recebidos } = montar()
    const res = await routes.voiceTranscribe.POST(
      pedido(gravacao(), { 'x-sz-voice-context': '%E0%A4%A' }),
    )
    expect(res.status).toBe(200)
    expect(recebidos[0]?.context).toBe('')
  })

  test('cada recusa antes da transcrição, sem chamar o provedor', async () => {
    const suporte = { ...crianca, act: { sub: 'admin', mode: 'write' } } as unknown as SessionUser
    const { kids: _kids, ...semKids } = crianca
    const suporteReal = {
      ...semKids,
      act: { sub: 'admin', mode: 'write' },
    } as unknown as SessionUser
    const desligada = { status: 200, body: { profile: perfil({ voiceInputEnabled: false }) } }
    const semCampo = { status: 200, body: { profile: perfil({ voiceInputEnabled: undefined }) } }
    const outraCrianca = { status: 200, body: { profile: perfil({ id: 'outra' }) } }
    const casos: Array<[string, ReturnType<typeof montar>, Request, number, string]> = [
      ['sem sessão', montar({ sessao: null }), pedido(), 401, 'UNAUTHORIZED'],
      // A sessão de suporte REAL não tem `kids` (o `claimsToUser` recusa os dois juntos).
      [
        'suporte em modo de escrita',
        montar({ sessao: suporteReal }),
        pedido(),
        403,
        'STUDENT_SESSION_REQUIRED',
      ],
      // Defesa extra: mesmo que uma sessão de criança chegasse com `act`, a fala recusa.
      ['criança com act', montar({ sessao: suporte }), pedido(), 403, 'SUPPORT_SESSION'],
      [
        'conta inativa',
        montar({ sessao: { ...crianca, status: 'blocked' } }),
        pedido(),
        403,
        'FORBIDDEN',
      ],
      [
        'outro perfil na aba',
        montar(),
        pedido(gravacao(), { 'x-sz-viewer': 'outro' }),
        409,
        'VIEWER_CHANGED',
      ],
      ['interruptor desligado', montar({ configurada: false }), pedido(), 503, 'VOICE_UNAVAILABLE'],
      [
        'não é áudio',
        montar(),
        pedido(gravacao(), { 'content-type': 'text/plain' }),
        415,
        'VOICE_FORMAT',
      ],
      ['os pais desligaram', montar({ perfil: desligada }), pedido(), 403, 'VOICE_INPUT_DISABLED'],
      [
        'auth antigo, sem o campo',
        montar({ perfil: semCampo }),
        pedido(),
        403,
        'VOICE_INPUT_DISABLED',
      ],
      [
        'perfil de outra criança',
        montar({ perfil: outraCrianca }),
        pedido(),
        403,
        'VOICE_INPUT_DISABLED',
      ],
      [
        'auth fora do ar',
        montar({ perfil: { status: 503, body: null } }),
        pedido(),
        503,
        'VOICE_UNAVAILABLE',
      ],
      ['gravação vazia', montar(), pedido(new Uint8Array(0)), 422, 'VOICE_EMPTY'],
      ['menos de 1 KB', montar(), pedido(gravacao(512)), 422, 'VOICE_EMPTY'],
      [
        'bytes que não são áudio',
        montar(),
        pedido(Uint8Array.from(Buffer.from('<html>'.repeat(400)))),
        415,
        'VOICE_FORMAT',
      ],
      [
        'Content-Length acima de 2 MB',
        montar(),
        pedido(gravacao(), { 'content-length': String(SPOKEN_AUDIO_MAX_BYTES + 1) }),
        413,
        'PAYLOAD_TOO_LARGE',
      ],
      [
        'corpo acima de 2 MB sem declarar',
        montar(),
        pedido(gravacao(SPOKEN_AUDIO_MAX_BYTES + 1)),
        413,
        'PAYLOAD_TOO_LARGE',
      ],
    ]
    for (const [nome, { routes, recebidos }, req, esperado, code] of casos) {
      const res = await routes.voiceTranscribe.POST(req)
      expect({ nome, status: res.status, code: await codigo(res) }).toEqual({
        nome,
        status: esperado,
        code,
      })
      expect({ nome, chamadas: recebidos.length }).toEqual({ nome, chamadas: 0 })
    }
  })

  test('a escolha dos pais é relida a cada pedido (desligar vale na hora)', async () => {
    const { routes, leiturasDoPerfil } = montar()
    await routes.voiceTranscribe.POST(pedido())
    await routes.voiceTranscribe.POST(pedido())
    expect(leiturasDoPerfil).toHaveLength(2)
  })

  test('seis gravações por minuto; a sétima espera, com Retry-After', async () => {
    const { routes, recebidos } = montar()
    for (let i = 0; i < 6; i++)
      expect((await routes.voiceTranscribe.POST(pedido())).status).toBe(200)
    const setima = await routes.voiceTranscribe.POST(pedido())
    expect(setima.status).toBe(429)
    expect(await codigo(setima)).toBe('VOICE_RATE_LIMITED')
    expect(Number(setima.headers.get('retry-after'))).toBeGreaterThan(0)
    expect(recebidos).toHaveLength(6)
  })

  test('pedido recusado antes do limite não gasta a cota da criança', async () => {
    const { routes } = montar()
    for (let i = 0; i < 10; i++)
      await routes.voiceTranscribe.POST(pedido(gravacao(), { 'content-type': 'text/plain' }))
    for (let i = 0; i < 6; i++)
      expect((await routes.voiceTranscribe.POST(pedido())).status).toBe(200)
  })

  test('o sinal do navegador chega à transcrição (ir embora aborta o provedor)', async () => {
    const { routes, recebidos } = montar()
    const controle = new AbortController()
    const req = new Request('https://kids.test/api/voice/transcribe', {
      method: 'POST',
      headers: { 'content-type': 'audio/webm', 'x-sz-viewer': KIDS_ID },
      body: gravacao() as BodyInit,
      signal: controle.signal,
    })
    expect((await routes.voiceTranscribe.POST(req)).status).toBe(200)
    controle.abort()
    expect(recebidos[0]?.signal?.aborted).toBe(true)
  })

  test('uma transcrição por vez por criança', async () => {
    const pendentes: Array<() => void> = []
    let chamadas = 0
    const { routes } = montar({
      transcrever: () => {
        chamadas++
        return new Promise((resolve) => {
          pendentes.push(() => resolve({ text: 'oi', model: 'm' }))
        })
      },
    })
    const ate = async (n: number) => {
      for (let i = 0; i < 50 && chamadas < n; i++)
        await new Promise((resolve) => setTimeout(resolve, 0))
      expect(chamadas).toBe(n)
    }
    const primeira = routes.voiceTranscribe.POST(pedido())
    await ate(1)
    // Sem a trava, a segunda ficaria esperando o provedor: a corrida reprova em vez de pendurar.
    const segunda = await Promise.race([
      routes.voiceTranscribe.POST(pedido()),
      new Promise<'pendurou'>((resolve) => setTimeout(() => resolve('pendurou'), 300)),
    ])
    for (const soltar of pendentes.splice(1)) soltar()
    expect(segunda === 'pendurou' ? 'pendurou' : segunda.status).toBe(429)
    pendentes.shift()?.()
    expect((await primeira).status).toBe(200)
    // Terminou: a próxima passa.
    const terceira = routes.voiceTranscribe.POST(pedido())
    await ate(2)
    pendentes.shift()?.()
    expect((await terceira).status).toBe(200)
  })

  describe('limites com o relógio', () => {
    afterEach(() => setSystemTime())

    test('insistir depois do limite do minuto não gasta a hora nem a fala das outras crianças', async () => {
      setSystemTime(new Date('2026-10-14T12:00:00Z'))
      const limites = limitesNovos()
      const ana = montar({ limites })
      for (let i = 0; i < 40; i++) await ana.routes.voiceTranscribe.POST(pedido())
      expect(ana.recebidos).toHaveLength(6)

      // Outra criança, no mesmo minuto: a cota global não foi gasta pelas recusas da Ana.
      const outro = '99999999-9999-4999-8999-999999999999'
      const bia = montar({
        limites,
        sessao: { ...crianca, id: outro },
        perfil: { status: 200, body: { profile: perfil({ id: outro }) } },
      })
      expect(
        (await bia.routes.voiceTranscribe.POST(pedido(gravacao(), { 'x-sz-viewer': outro })))
          .status,
      ).toBe(200)

      // Um minuto depois a Ana volta a falar: as recusas não gastaram a hora dela.
      setSystemTime(new Date('2026-10-14T12:01:01Z'))
      expect((await ana.routes.voiceTranscribe.POST(pedido())).status).toBe(200)
      expect(ana.recebidos).toHaveLength(7)
    })
  })

  test('erro inesperado deixa rastro só com o NOME, nunca a mensagem', async () => {
    const avisos: unknown[] = []
    const original = console.warn
    console.warn = (...args: unknown[]) => {
      avisos.push(args)
    }
    try {
      const { routes } = montar({
        transcrever: async () => {
          throw new TypeError('meu nome é Ana e moro na rua tal')
        },
      })
      expect((await routes.voiceTranscribe.POST(pedido())).status).toBe(503)
      expect(avisos).toHaveLength(1)
      expect(JSON.stringify(avisos)).toContain('TypeError')
      expect(JSON.stringify(avisos)).not.toContain('Ana')
    } finally {
      console.warn = original
    }
  })

  test('as falhas da transcrição viram códigos de criança, sem o texto', async () => {
    const casos: Array<[Error, number, string]> = [
      [new TranscribeError('empty'), 422, 'VOICE_EMPTY'],
      [new TranscribeError('timeout'), 504, 'VOICE_TIMEOUT'],
      [new TranscribeError('unavailable'), 503, 'VOICE_UNAVAILABLE'],
      [new Error('qualquer coisa inesperada'), 503, 'VOICE_UNAVAILABLE'],
    ]
    for (const [erro, esperado, code] of casos) {
      const { routes } = montar({
        transcrever: async () => {
          throw erro
        },
      })
      const res = await routes.voiceTranscribe.POST(pedido())
      expect(res.status).toBe(esperado)
      expect(await codigo(res)).toBe(code)
    }
  })
})

test('voz para recados só autoriza o ditado para a equipe e é relida antes de transcrever', async () => {
  const response = {
    status: 200,
    body: { profile: perfil({ voiceInputEnabled: false, voiceMessagesEnabled: true }) },
  }
  const { routes, recebidos } = montar({ perfil: response })
  const post = (headers: Record<string, string>) =>
    routes.voiceTranscribe.POST(pedido(gravacao(), headers))
  expect((await post({})).status).toBe(403)
  const team = { 'x-sz-voice-team-message': '1', [SPOKEN_MAX_CHARS_HEADER]: '4000' }
  expect((await post(team)).status).toBe(200)
  expect(recebidos[0]?.maxChars).toBe(1000)
  response.body.profile = perfil({ voiceInputEnabled: true, voiceMessagesEnabled: false })
  expect((await post(team)).status).toBe(403)
  expect(recebidos).toHaveLength(1)
})
