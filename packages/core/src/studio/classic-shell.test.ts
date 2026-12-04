import { describe, expect, it } from 'bun:test'
import {
  buildClassicShellPage,
  CLASSIC_SHELL_GAME_SANDBOX,
  CLASSIC_SHELL_LOAD,
  CLASSIC_SHELL_LOADED,
  CLASSIC_SHELL_MULTIPLAYER,
  classicShellHeaders,
  classicShellLoadedSeq,
  classicShellMultiplayer,
  classicShellUrlFromEnv,
  isClassicShellReady,
  parseClassicShellParentOrigins,
} from './classic-shell'

/** Roda o script da página da casca com uma janela e um documento falsos. */
function runShell(origins: string[], focus = { has: false }) {
  const page = buildClassicShellPage(origins)
  const script = page.slice(page.indexOf('<script>') + 8, page.lastIndexOf('</script>'))
  const windowListeners = new Map<string, (event: unknown) => void>()
  const frames: {
    listeners: Map<string, () => void>
    removed: boolean
    focused: number
    srcdoc: string
    messages: { data: unknown; target: string; ports: readonly unknown[] }[]
    contentWindow: {
      postMessage: (data: unknown, target: string, ports?: readonly unknown[]) => void
    }
  }[] = []
  const parentMessages: { data: unknown; target: string }[] = []
  const parent = {
    postMessage: (data: unknown, target: string) => parentMessages.push({ data, target }),
  }
  const document = {
    createElement: () => {
      const frame = {
        listeners: new Map<string, () => void>(),
        removed: false,
        setAttribute: () => undefined,
        addEventListener(type: string, listener: () => void) {
          this.listeners.set(type, listener)
        },
        remove() {
          this.removed = true
        },
        focused: 0,
        // O elemento, como a prévia direta: `contentWindow.focus()` o navegador ignora sem gesto.
        focus() {
          this.focused += 1
        },
        blur: () => undefined,
        messages: [] as { data: unknown; target: string; ports: readonly unknown[] }[],
        contentWindow: {
          postMessage: (data: unknown, target: string, ports: readonly unknown[] = []) =>
            frame.messages.push({ data, target, ports }),
        },
        srcdoc: '',
      }
      frames.push(frame)
      return frame
    },
    body: { append: () => undefined },
    hasFocus: () => focus.has,
    activeElement: null,
  }
  const addEventListener = (type: string, listener: (event: unknown) => void) =>
    windowListeners.set(type, listener)
  new Function('parent', 'document', 'addEventListener', script)(parent, document, addEventListener)
  const host = origins[0] as string
  const send = (data: unknown, extra: Record<string, unknown> = {}) =>
    windowListeners.get('message')?.({
      source: parent,
      origin: host,
      isTrusted: true,
      ports: [],
      data,
      ...extra,
    })
  const load = (data: Record<string, unknown>) => send({ type: CLASSIC_SHELL_LOAD, ...data })
  return { frames, parentMessages, load, send, parent, host }
}

describe('casca da prévia do Clássico', () => {
  it('aceita só origens http(s) exatas, sem caminho nem credencial', () => {
    expect(
      parseClassicShellParentOrigins(
        'https://www.sistemazero.com.br, http://localhost:5195  https://a.test/caminho javascript:alert(1) https://u:p@b.test',
      ),
    ).toEqual(['https://www.sistemazero.com.br', 'http://localhost:5195'])
    expect(parseClassicShellParentOrigins(undefined)).toEqual([])
  })

  it('a página usa o mesmo sandbox da prévia direta e nunca allow-same-origin', () => {
    const page = buildClassicShellPage(['https://a.test'])
    expect(page).toContain(JSON.stringify(CLASSIC_SHELL_GAME_SANDBOX))
    expect(page).not.toContain('allow-same-origin')
    expect(page).toContain('"https://a.test"')
    // O script é JavaScript válido (é uma string; o TypeScript não olha dentro).
    const script = page.slice(page.indexOf('<script>') + 8, page.indexOf('</script>'))
    expect(() => new Function(script)).not.toThrow()
  })

  it('os cabeçalhos só restringem quem embute: um srcdoc herda a CSP da casca', () => {
    const headers = classicShellHeaders(['https://a.test', 'https://b.test'])
    expect(headers['content-security-policy']).toBe('frame-ancestors https://a.test https://b.test')
    expect(headers['cross-origin-embedder-policy']).toBe('credentialless')
    expect(headers['cross-origin-resource-policy']).toBe('cross-origin')
    expect(classicShellHeaders([])['content-security-policy']).toBe("frame-ancestors 'none'")
  })

  it('reconhece o aviso de pronta', () => {
    expect(isClassicShellReady({ type: 'sz-shell:ready' })).toBe(true)
    expect(isClassicShellReady('sz-shell:ready')).toBe(false)
  })
})

describe('relay restrito do Multiplayer na casca clássica', () => {
  const multiplayer = { version: 1 as const, nonce: 'a'.repeat(32) }
  const message = (kind: string, nonce = multiplayer.nonce) => ({
    type: `sz:multiplayer:${kind}`,
    version: 1,
    nonce,
  })
  const wrapped = (kind: string, seq = 7) => ({
    type: CLASSIC_SHELL_MULTIPLAYER,
    seq,
    message: message(kind),
  })
  function fixture() {
    const shell = runShell(['https://kids.exemplo.test'])
    shell.load({ document: '<p>partida</p>', seq: 7, multiplayer })
    const frame = shell.frames[0]!
    frame.listeners.get('load')?.()
    const child = (kind: string, extra: Record<string, unknown> = {}) =>
      shell.send(message(kind), {
        source: frame.contentWindow,
        origin: 'null',
        ...extra,
      })
    return { ...shell, frame, child }
  }

  it('confere versão, nonce e campos sem invocar getters', () => {
    expect(classicShellMultiplayer(multiplayer)).toEqual(multiplayer)
    for (const value of [
      null,
      [],
      { ...multiplayer, version: 2 },
      { ...multiplayer, extra: true },
      { version: 1, nonce: '../escape' },
      {
        version: 1,
        get nonce() {
          throw new Error('getter')
        },
      },
    ]) {
      expect(classicShellMultiplayer(value)).toBeNull()
    }
  })

  it('anuncia suporte e transfere uma única porta após o handshake do documento exato', () => {
    const shell = fixture()
    expect(shell.parentMessages[0]?.data).toEqual({
      type: 'sz-shell:ready',
      multiplayer: { version: 1 },
    })
    expect(shell.parentMessages.at(-1)?.data).toEqual({
      type: CLASSIC_SHELL_LOADED,
      seq: 7,
      multiplayer,
    })
    shell.send(wrapped('hello'))
    expect(shell.frame.messages.at(-1)).toEqual({ data: message('hello'), target: '*', ports: [] })
    shell.child('ready')
    expect(shell.parentMessages.at(-1)).toEqual({ data: wrapped('ready'), target: shell.host })
    const port = {
      close: () => {
        throw new Error('Porta válida não deve ser descartada')
      },
    }
    shell.send(wrapped('offer'), { ports: [port] })
    expect(shell.frame.messages.at(-1)).toEqual({
      data: message('offer'),
      target: '*',
      ports: [port],
    })
    shell.child('bound')
    expect(shell.parentMessages.at(-1)?.data).toEqual(wrapped('bound'))
    const count = shell.frame.messages.length
    let discarded = 0
    shell.send(wrapped('offer'), {
      ports: [
        {
          close: () => {
            discarded++
          },
        },
      ],
    })
    expect(discarded).toBe(1)
    expect(shell.frame.messages).toHaveLength(count)
  })

  it('recusa sequência antiga, mensagem sintética, irmão e nonce incorreto antes da porta', () => {
    const shell = fixture()
    const before = shell.parentMessages.length
    shell.send(wrapped('hello', 6))
    shell.send(wrapped('hello'), { isTrusted: false })
    expect(shell.frame.messages).toHaveLength(0)
    shell.send(wrapped('hello'))
    shell.child('ready', { isTrusted: false })
    shell.child('ready', { source: {} })
    shell.child('ready', { origin: shell.host })
    shell.child('ready', { data: message('ready', 'b'.repeat(32)) })
    expect(shell.parentMessages).toHaveLength(before)
    let discarded = 0
    shell.send(wrapped('offer'), {
      ports: [
        {
          close: () => {
            discarded++
          },
        },
      ],
    })
    expect(discarded).toBe(1)
    expect(shell.frame.messages).toHaveLength(1)
    shell.child('ready')
    expect(shell.parentMessages.at(-1)?.data).toEqual(wrapped('ready'))
  })

  it('não encaminha portas genéricas nem handshake direto fora do namespace reservado', () => {
    const shell = fixture()
    let discarded = 0
    const port = {
      close: () => {
        discarded++
      },
    }
    shell.send(message('hello'))
    shell.send({ type: 'programa:qualquer' }, { ports: [port] })
    shell.child('ready', { ports: [port] })
    shell.child('ready', { data: { type: 'programa:qualquer' }, ports: [port] })
    expect(discarded).toBe(3)
    expect(shell.frame.messages).toHaveLength(0)
    shell.send({ type: 'sz:pause' })
    expect(shell.frame.messages.at(-1)?.data).toEqual({ type: 'sz:pause' })
  })

  it('troca de documento ou navegação interna revoga o handshake anterior', () => {
    const shell = fixture()
    shell.send(wrapped('hello'))
    shell.child('ready')
    shell.frame.listeners.get('load')?.()
    expect(shell.parentMessages.at(-1)?.data).toEqual({ type: CLASSIC_SHELL_LOADED, seq: 7 })
    let discarded = 0
    shell.send(wrapped('offer'), {
      ports: [
        {
          close: () => {
            discarded++
          },
        },
      ],
    })
    expect(discarded).toBe(1)
    shell.load({
      document: '<p>novo</p>',
      seq: 8,
      multiplayer: { ...multiplayer, nonce: 'b'.repeat(32) },
    })
    expect(shell.frame.removed).toBe(true)
    const count = shell.parentMessages.length
    shell.child('bound')
    expect(shell.parentMessages).toHaveLength(count)
  })

  it('recusa anexo inválido sem substituir o documento atual', () => {
    const shell = fixture()
    for (const data of [
      { seq: 0, multiplayer },
      { seq: 8, multiplayer: { ...multiplayer, version: 2 } },
      { multiplayer },
    ])
      shell.load({ document: '<p>inválido</p>', ...data })
    shell.send(
      { type: CLASSIC_SHELL_LOAD, document: '<p>sintético</p>', seq: 8, multiplayer },
      { isTrusted: false },
    )
    expect(shell.frames).toHaveLength(1)
    expect(shell.frame.removed).toBe(false)
  })
})

describe('classicShellUrlFromEnv: a casca só liga com a chave e um runtime válido', () => {
  const runtime = 'https://runtime-staging.exemplo.test'
  it('liga com a chave e o endereço do runtime, sem barra dupla', () => {
    expect(
      classicShellUrlFromEnv({
        STUDIO_CLASSIC_SHELL_ENABLED: '1',
        STUDIO_PRO_RUNTIME_URL: `${runtime}/`,
      }),
    ).toBe(`${runtime}/v1/classic-shell/1.html`)
  })
  it('sem a chave, sem runtime ou com endereço inseguro, não liga', () => {
    expect(classicShellUrlFromEnv({ STUDIO_PRO_RUNTIME_URL: runtime })).toBeNull()
    expect(
      classicShellUrlFromEnv({
        STUDIO_CLASSIC_SHELL_ENABLED: '0',
        STUDIO_PRO_RUNTIME_URL: runtime,
      }),
    ).toBeNull()
    expect(classicShellUrlFromEnv({ STUDIO_CLASSIC_SHELL_ENABLED: '1' })).toBeNull()
    expect(
      classicShellUrlFromEnv({
        STUDIO_CLASSIC_SHELL_ENABLED: '1',
        STUDIO_PRO_RUNTIME_URL: 'http://runtime.exemplo.test',
      }),
    ).toBeNull()
    expect(
      classicShellUrlFromEnv({ STUDIO_CLASSIC_SHELL_ENABLED: '1', STUDIO_PRO_RUNTIME_URL: 'nada' }),
    ).toBeNull()
  })
  it('o computador local pode usar http', () => {
    expect(
      classicShellUrlFromEnv({
        STUDIO_CLASSIC_SHELL_ENABLED: '1',
        STUDIO_PRO_RUNTIME_URL: 'http://127.0.0.1:8787',
      }),
    ).toBe('http://127.0.0.1:8787/v1/classic-shell/1.html')
  })

  it('o "carregou" devolve o número do documento, e o de um documento trocado não sai', () => {
    // Achado E7 da revisão de 20/11: sem o número, o aviso do documento antigo passava pelo novo.
    const shell = runShell(['https://kids.exemplo.test'])
    shell.load({ document: '<p>um</p>', seq: 7 })
    shell.load({ document: '<p>dois</p>', seq: 8 })
    const [antigo, novo] = shell.frames
    antigo?.listeners.get('load')?.()
    novo?.listeners.get('load')?.()
    const avisos = shell.parentMessages.filter(
      (message) => (message.data as { type?: string }).type === CLASSIC_SHELL_LOADED,
    )
    expect(avisos).toEqual([{ data: { type: CLASSIC_SHELL_LOADED, seq: 8 }, target: shell.host }])
    expect(antigo?.removed).toBe(true)
  })

  it('sem número no pedido (editor antigo), o aviso sai como antes', () => {
    const shell = runShell(['https://kids.exemplo.test'])
    shell.load({ document: '<p>um</p>' })
    shell.frames[0]?.listeners.get('load')?.()
    expect(shell.parentMessages.at(-1)).toEqual({
      data: { type: CLASSIC_SHELL_LOADED },
      target: shell.host,
    })
  })

  it('lê o número do aviso só quando é inteiro', () => {
    expect(classicShellLoadedSeq({ type: CLASSIC_SHELL_LOADED, seq: 3 })).toBe(3)
    expect(classicShellLoadedSeq({ type: CLASSIC_SHELL_LOADED })).toBeNull()
    expect(classicShellLoadedSeq({ type: CLASSIC_SHELL_LOADED, seq: 1.5 })).toBeNull()
    expect(classicShellLoadedSeq({ type: CLASSIC_SHELL_LOADED, seq: '3' })).toBeNull()
    expect(classicShellLoadedSeq({ type: 'outro', seq: 3 })).toBeNull()
  })

  it('com a casca em foco, o jogo novo herda o foco ao carregar (as setas chegam depois de Rodar)', () => {
    // Conferência em staging, 20/11: o editor focava o quadro da casca, a casca trocava o quadro do
    // jogo e as setas iam para a casca vazia.
    const focus = { has: true }
    const shell = runShell(['https://kids.exemplo.test'], focus)
    shell.load({ document: '<p>um</p>', seq: 1 })
    shell.frames[0]?.listeners.get('load')?.()
    expect(shell.frames[0]?.focused).toBe(1)
  })

  it('sem foco na casca (a criança no editor), o jogo novo não rouba o foco', () => {
    const shell = runShell(['https://kids.exemplo.test'], { has: false })
    shell.load({ document: '<p>um</p>', seq: 1 })
    shell.frames[0]?.listeners.get('load')?.()
    expect(shell.frames[0]?.focused).toBe(0)
  })
})
