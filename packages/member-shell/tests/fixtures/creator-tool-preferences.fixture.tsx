import { afterEach, beforeEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type {
  CreatorPresentationTool,
  CreatorToolPreference,
  CreatorToolPreferences,
} from '@sistemazero/core/creator-tools'
import type { CreatorToolPreferenceController } from '../../src/components/creator/use-creator-tool-preference'
import type { CreatorToolPreferencesEndpoint } from '../../src/lib/creator-tool-preferences-client'

const NativeResponse = globalThis.Response
GlobalRegistrator.register({ url: 'https://kids.test/criar/estudio' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { useCreatorToolPreference } = await import(
  '../../src/components/creator/use-creator-tool-preference'
)
const { useCreatorPresentationState } = await import(
  '../../src/components/creator/use-creator-presentation-state'
)
const { CreatorPresentationProvider, CreatorPresentationActionsProvider } = await import(
  '@sistemazero/ui/creator-presentation'
)
const { CreatorPresentationControls } = await import(
  '@sistemazero/ui/creator-presentation-controls'
)
const { resetPageSessionIdForTests } = await import('../../src/lib/session-fetch')
const { readCreatorToolPreferencesForViewer } = await import(
  '../../src/lib/creator-tool-preferences-client'
)

interface PendingRequest {
  url: string
  init: RequestInit
  resolve: (response: Response) => void
  reject: (cause: unknown) => void
}
const nativeFetch = globalThis.fetch
let calls: PendingRequest[] = []
let root: ReturnType<typeof createRoot> | undefined
let host: HTMLDivElement | undefined
let meta: HTMLMetaElement | undefined
let current: CreatorToolPreferenceController
let renders: Array<{ viewerId: string | null; preference: CreatorToolPreference | null }> = []

const ENTRY: CreatorToolPreference = {
  presetRef: { id: 'studio-inventor-entry', version: 1 },
  detail: 'initial',
}
const EXPANDED: CreatorToolPreference = { ...ENTRY, detail: 'expanded' }
const ADVANCED: CreatorToolPreference = {
  presetRef: { id: 'studio-inventor-advanced', version: 1 },
  detail: 'initial',
  supports: { words: true, reducedMotion: true },
}
const PINTA: CreatorToolPreference = {
  presetRef: { id: 'pinta-inventor-entry', version: 1 },
  detail: 'expanded',
}
const snapshot = (tools: CreatorToolPreferences['tools'] = {}) => ({
  palette: 'purple',
  creatorTools: { version: 1, tools },
})

beforeEach(() => {
  calls = []
  renders = []
  resetPageSessionIdForTests()
  meta = document.createElement('meta')
  meta.name = 'sz-session'
  meta.content = 'document-session'
  document.head.append(meta)
  globalThis.fetch = Object.assign(
    (input: RequestInfo | URL, init: RequestInit = {}) =>
      new Promise<Response>((resolve, reject) => {
        calls.push({ url: String(input), init, resolve, reject })
      }),
    { preconnect: nativeFetch.preconnect },
  )
})

afterEach(async () => {
  await act(async () => root?.unmount())
  root = undefined
  host?.remove()
  meta?.remove()
  globalThis.fetch = nativeFetch
  resetPageSessionIdForTests()
})

function Harness({
  viewerId = 'ana',
  tool = 'studio',
  readOnly = false,
  picker = false,
  band = 'inventor',
  endpoint = '/api/members/preferences',
}: {
  viewerId?: string | null
  tool?: CreatorPresentationTool
  readOnly?: boolean
  picker?: boolean
  band?: AgeBand | null
  endpoint?: CreatorToolPreferencesEndpoint
}) {
  return picker ? (
    <SupportsHarness
      viewerId={viewerId}
      tool={tool === 'molda-cenarios' ? 'molda' : tool}
      readOnly={readOnly}
      band={band}
      endpoint={endpoint}
    />
  ) : (
    <PreferenceHarness viewerId={viewerId} tool={tool} readOnly={readOnly} endpoint={endpoint} />
  )
}
function PreferenceHarness(props: Parameters<typeof useCreatorToolPreference>[0]) {
  current = useCreatorToolPreference(props)
  renders.push({ viewerId: props.viewerId, preference: current.preference })
  return null
}
function SupportsHarness(props: Parameters<typeof useCreatorPresentationState>[0]) {
  const state = useCreatorPresentationState(props)
  current = state.preference
  renders.push({ viewerId: props.viewerId, preference: current.preference })
  return (
    <CreatorPresentationProvider value={state.presentation ?? null}>
      <CreatorPresentationActionsProvider value={state.controls ?? null}>
        <CreatorPresentationControls />
      </CreatorPresentationActionsProvider>
    </CreatorPresentationProvider>
  )
}

async function render(props: Parameters<typeof Harness>[0] = {}) {
  if (!root) {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
  }
  await act(async () => root!.render(<Harness {...props} />))
}

async function respond(index: number, body: unknown, status = 200) {
  await act(async () => {
    calls[index]!.resolve(NativeResponse.json(body, { status }))
  })
}

async function beginSave(
  preference: CreatorToolPreference | null,
): Promise<{ pending: Promise<boolean> }> {
  let pending!: Promise<boolean>
  await act(async () => {
    pending = current.save(preference)
  })
  return { pending }
}

function button(label: string): HTMLButtonElement {
  const found = [...host!.querySelectorAll('button')].find((item) => item.textContent === label)
  if (!found) throw new Error(`Botão não encontrado: ${label}`)
  return found
}

/** O interruptor do menu Apoios pelo nome da linha (`aria-labelledby`). */
function chave(nome: string): HTMLInputElement {
  const field = [...host!.querySelectorAll<HTMLInputElement>('input[role="switch"]')].find(
    (item) =>
      document.getElementById(item.getAttribute('aria-labelledby') ?? '')?.textContent === nome,
  )
  if (!field) throw new Error(`Interruptor não encontrado: ${nome}`)
  return field
}
async function alternar(nome: string) {
  await act(async () => chave(nome).click())
}

test('lê o endpoint existente com perfil e sessão; defaults nunca disparam PUT', async () => {
  await render()
  expect(current.status).toBe('loading')
  expect(current.canSave).toBe(false)
  expect(calls).toHaveLength(1)
  expect(calls[0]!.url).toBe('/api/members/preferences')
  const headers = new Headers(calls[0]!.init.headers)
  expect(headers.get('x-sz-viewer')).toBe('ana')
  expect(headers.get('x-sz-session')).toBe('document-session')
  expect(calls[0]!.init.cache).toBe('no-store')
  await respond(0, snapshot({ pinta: PINTA }))
  expect(current.status).toBe('ready')
  expect(current.preference).toBeNull()
  expect(current.canSave).toBe(true)
  expect(current.saved).toBe(false)
  expect(calls).toHaveLength(1)
})

test('guarda só uma ferramenta e não aplica a escolha antes do 200', async () => {
  await render()
  await respond(0, snapshot({ studio: ENTRY, pinta: PINTA }))
  const { pending } = await beginSave(ADVANCED)
  expect(current.preference).toEqual(ENTRY)
  expect(current.status).toBe('saving')
  expect(current.saved).toBe(false)
  expect(current.canSave).toBe(false)
  expect(calls[1]!.init.method).toBe('PUT')
  expect(JSON.parse(String(calls[1]!.init.body))).toEqual({ tool: 'studio', preference: ADVANCED })
  expect(new Headers(calls[1]!.init.headers).get('x-sz-viewer')).toBe('ana')
  expect(new Headers(calls[1]!.init.headers).get('x-sz-session')).toBe('document-session')
  // O segundo clique em voo não cria uma disputa entre duas gravações.
  expect(await current.save(ENTRY)).toBe(false)
  expect(calls).toHaveLength(2)
  await respond(1, snapshot({ studio: ADVANCED, pinta: PINTA }))
  expect(await pending).toBe(true)
  expect(current.preference).toEqual(ADVANCED)
  expect(current.saved).toBe(true)
})

test('falha preserva a confirmação anterior e permite nova tentativa explícita', async () => {
  await render()
  await respond(0, snapshot({ studio: ENTRY }))
  const first = await beginSave(EXPANDED)
  await respond(1, { error: { code: 'UNAVAILABLE' } }, 503)
  expect(await first.pending).toBe(false)
  expect(current.preference).toEqual(ENTRY)
  expect(current.status).toBe('error')
  expect(current.errorKind).toBe('save')
  expect(current.saved).toBe(false)
  const second = await beginSave(EXPANDED)
  await respond(2, snapshot({ studio: EXPANDED }))
  expect(await second.pending).toBe(true)
  expect(current.preference).toEqual(EXPANDED)
})

test('corpo inválido ou resposta apenas aceita não anuncia uma gravação confirmada', async () => {
  await render()
  await respond(0, snapshot({ studio: ENTRY }))
  for (const reply of [
    { body: snapshot({ studio: EXPANDED }), status: 202 },
    { body: { palette: null }, status: 200 },
    { body: snapshot({ studio: ENTRY }), status: 200 },
  ]) {
    const { pending } = await beginSave(EXPANDED)
    await respond(calls.length - 1, reply.body, reply.status)
    expect(await pending).toBe(false)
    expect(current.preference).toEqual(ENTRY)
    expect(current.saved).toBe(false)
    if (reply.status === 200) {
      expect(current.errorKind).toBe('load')
      expect(current.canSave).toBe(false)
      await act(async () => current.reload())
      await respond(calls.length - 1, snapshot({ studio: ENTRY }))
    }
  }
})

test('troca de perfil cancela a leitura e ignora resposta tardia mesmo ao voltar à pessoa', async () => {
  await render({ viewerId: 'ana' })
  await render({ viewerId: 'bia' })
  expect(calls[0]!.init.signal?.aborted).toBe(true)
  await respond(1, snapshot({ studio: EXPANDED }))
  expect(current.preference).toEqual(EXPANDED)
  await render({ viewerId: 'ana' })
  expect(current.preference).toBeNull()
  expect(
    renders.filter((entry) => entry.viewerId === 'ana').every((entry) => entry.preference === null),
  ).toBe(true)
  await respond(0, snapshot({ studio: ADVANCED }))
  expect(current.preference).toBeNull()
  expect(current.status).toBe('loading')
  await respond(2, snapshot({ studio: ENTRY }))
  expect(current.preference).toEqual(ENTRY)
})

test('troca de perfil durante o PUT não leva confirmação nem erro à outra pessoa', async () => {
  await render({ viewerId: 'ana' })
  await respond(0, snapshot({ studio: ENTRY }))
  const { pending } = await beginSave(ADVANCED)
  await render({ viewerId: 'bia' })
  expect(calls[1]!.init.signal?.aborted).toBe(true)
  expect(current.preference).toBeNull()
  expect(current.saved).toBe(false)
  await respond(2, snapshot({ studio: EXPANDED }))
  await respond(1, snapshot({ studio: ADVANCED }))
  expect(await pending).toBe(false)
  expect(current.preference).toEqual(EXPANDED)
  expect(current.saved).toBe(false)
  expect(current.error).toBeNull()
})

test('troca de ferramenta também descarta o estado anterior e usa o comando certo', async () => {
  await render()
  await respond(0, snapshot({ studio: ENTRY, pinta: PINTA }))
  await render({ tool: 'pinta' })
  expect(current.preference).toBeNull()
  await respond(1, snapshot({ studio: ENTRY, pinta: PINTA }))
  expect(current.preference).toEqual(PINTA)
  const { pending } = await beginSave(null)
  expect(JSON.parse(String(calls[2]!.init.body))).toEqual({ tool: 'pinta', preference: null })
  await respond(2, snapshot({ studio: ENTRY }))
  expect(await pending).toBe(true)
  expect(current.preference).toBeNull()
})

test('sem perfil não lê; somente leitura não grava; desmontar cancela a requisição', async () => {
  await render({ viewerId: null })
  expect(calls).toHaveLength(0)
  expect(current.canSave).toBe(false)
  expect(await current.save(ENTRY)).toBe(false)
  await render({ readOnly: true })
  await respond(0, snapshot({ studio: ENTRY }))
  expect(current.preference).toEqual(ENTRY)
  expect(current.canSave).toBe(false)
  expect(await current.save(ADVANCED)).toBe(false)
  expect(calls).toHaveLength(1)
  await render({ readOnly: false })
  await act(async () => root?.unmount())
  root = undefined
  expect(calls[1]!.init.signal?.aborted).toBe(true)
  await respond(1, snapshot({ studio: ADVANCED }))
})

test('falha de leitura exige nova leitura, sem salvar um fallback por acidente', async () => {
  await render()
  await respond(0, { palette: null, creatorTools: { version: 2, tools: {} } })
  expect(current.status).toBe('error')
  expect(current.errorKind).toBe('load')
  expect(current.canSave).toBe(false)
  expect(await current.save(ENTRY)).toBe(false)
  expect(calls).toHaveLength(1)
  await act(async () => current.reload())
  await respond(1, snapshot({ studio: ENTRY }))
  expect(current.preference).toEqual(ENTRY)
  expect(current.canSave).toBe(true)
})

test('apoios valem na hora: gravam no perfil, sem "Guardar apoios" e sem mexer na referência', async () => {
  await render({ picker: true })
  await respond(0, snapshot({ studio: ADVANCED }))
  expect(host!.querySelector('select')).toBeNull()
  expect(host!.textContent).not.toContain('Abrir o estúdio')
  expect(host!.textContent).not.toContain('Guardar apoios')
  expect(host!.textContent).not.toContain('Usar padrão')
  expect(chave('Botões maiores').checked).toBe(false)
  await alternar('Botões maiores')
  expect(JSON.parse(String(calls[1]!.init.body))).toEqual({
    platform: { version: 1, largeControls: true },
  })
  // Enquanto o servidor não confirma, o interruptor já mostra a escolha e os outros esperam.
  expect(chave('Botões maiores').checked).toBe(true)
  expect(chave('Menos movimento').disabled).toBe(true)
  await respond(1, {
    ...snapshot({ studio: ADVANCED }),
    platform: { version: 1, largeControls: true },
  })
  expect(current.platform).toEqual({ version: 1, largeControls: true })
  expect(current.preference).toEqual(ADVANCED)
  expect(chave('Botões maiores').checked).toBe(true)
  expect(chave('Menos movimento').disabled).toBe(false)
})

test('a escolha antiga da ferramenta só vale enquanto o perfil não tem a sua', async () => {
  await render({ picker: true })
  // ADVANCED guardou "menos movimento" e "palavras" no Estúdio, antes do menu único.
  await respond(0, snapshot({ studio: ADVANCED }))
  expect(chave('Menos movimento').checked).toBe(true)
  await render({ picker: true, viewerId: 'bia' })
  await respond(1, {
    ...snapshot({ studio: ADVANCED }),
    platform: { version: 1, reducedMotion: false },
  })
  expect(chave('Menos movimento').checked).toBe(false)
})

test('falha ao gravar devolve o interruptor e avisa, sem trocar a referência', async () => {
  await render({ picker: true })
  await respond(0, snapshot({ studio: ENTRY }))
  await alternar('Menos movimento')
  await respond(1, { error: { code: 'UNAVAILABLE' } }, 503)
  expect(chave('Menos movimento').checked).toBe(false)
  expect(host!.textContent).toContain('Não consegui confirmar sua escolha agora')
  expect(current.preference).toEqual(ENTRY)
  expect(calls).toHaveLength(2)
})

test('a escolha do menu não atravessa a troca de perfil', async () => {
  await render({ picker: true, viewerId: 'ana' })
  await respond(0, {
    ...snapshot({ studio: ENTRY }),
    platform: { version: 1, reducedMotion: true },
  })
  expect(chave('Menos movimento').checked).toBe(true)
  await render({ picker: true, viewerId: 'bia' })
  expect(chave('Menos movimento').checked).toBe(false)
  await respond(1, snapshot({ studio: ENTRY }))
  expect(chave('Menos movimento').checked).toBe(false)
  expect(calls).toHaveLength(2)
})

test('o menu da página grava e o das ferramentas segue o mesmo retrato, sem gravar de volta', async () => {
  await render({ picker: true })
  await respond(0, snapshot({ studio: ENTRY }))
  const { avisarApoios } = await import('../../src/lib/apoios-evento')
  await act(async () => avisarApoios('ana', { version: 1, words: false, listen: true }))
  expect(chave('Palavras junto aos ícones').checked).toBe(false)
  expect(chave('Botão para ouvir').checked).toBe(true)
  // Outro perfil na mesma página não mexe neste.
  await act(async () => avisarApoios('bia', { version: 1, words: true }))
  expect(chave('Palavras junto aos ícones').checked).toBe(false)
  expect(calls).toHaveLength(1)
})

test('referência futura permanece guardada sem seletor nem gravação automática', async () => {
  const future: CreatorToolPreference = {
    presetRef: { id: 'studio-inventor-entry', version: 99 },
    detail: 'expanded',
  }
  await render({ picker: true })
  await respond(0, snapshot({ studio: future }))
  expect(current.preference).toEqual(future)
  expect(host!.querySelector('select')).toBeNull()
  expect(calls).toHaveLength(1)
})

test('recusa de formato futuro mantém escolha e bloqueia outra gravação', async () => {
  await render({ picker: true })
  await respond(0, snapshot({ studio: ENTRY }))
  await alternar('Menos movimento')
  await respond(1, { error: { code: 'INVALID_STATE_TRANSITION' } }, 409)
  expect(current.preference).toEqual(ENTRY)
  expect(current.canSave).toBe(false)
  expect(host!.textContent).toContain('formato mais novo')
  expect(await current.save(EXPANDED)).toBe(false)
  expect(await current.savePlatform({ words: false })).toBe(false)
  expect(calls).toHaveLength(2)
})

test('apoios em suporte não podem alterar a preferência', async () => {
  await render({ picker: true, readOnly: true })
  await respond(0, snapshot({ studio: ENTRY }))
  expect(chave('Menos movimento').disabled).toBe(true)
  expect(host!.textContent).toContain('Esta sessão só permite consultar.')
  expect(await current.save(EXPANDED)).toBe(false)
  expect(await current.savePlatform({ reducedMotion: true })).toBe(false)
  expect(calls).toHaveLength(1)
})

test('endpoint escolar é explícito, com sessão e viewer do crachá, sem fallback familiar', async () => {
  meta!.content = 'badge-session'
  await render({
    viewerId: 'badge-session',
    endpoint: '/api/escola/membros/preferences',
  })
  expect(calls[0]!.url).toBe('/api/escola/membros/preferences')
  expect(new Headers(calls[0]!.init.headers).get('x-sz-viewer')).toBe('badge-session')
  expect(new Headers(calls[0]!.init.headers).get('x-sz-session')).toBe('badge-session')
  await respond(0, snapshot({ studio: ENTRY }))
  const { pending } = await beginSave(EXPANDED)
  expect(calls[1]!.url).toBe('/api/escola/membros/preferences')
  expect(new Headers(calls[1]!.init.headers).get('x-sz-viewer')).toBe('badge-session')
  expect(new Headers(calls[1]!.init.headers).get('x-sz-session')).toBe('badge-session')
  expect(JSON.parse(String(calls[1]!.init.body))).toEqual({
    tool: 'studio',
    preference: EXPANDED,
  })
  await respond(1, snapshot({ studio: EXPANDED }))
  expect(await pending).toBe(true)
  expect(calls.every((call) => call.url === '/api/escola/membros/preferences')).toBe(true)
})

test('trocar endpoint aposenta respostas antigas; recusa escolar não tenta outro endpoint', async () => {
  await render()
  await render({ endpoint: '/api/escola/membros/preferences', picker: true })
  expect(calls[0]!.init.signal?.aborted).toBe(true)
  expect(current.preference).toBeNull()
  await respond(0, snapshot({ studio: ADVANCED }))
  expect(current.preference).toBeNull()
  await respond(1, { error: { code: 'SCHOOL_SESSION_REQUIRED' } }, 401)
  expect(current.errorCode).toBe('SCHOOL_SESSION_REQUIRED')
  expect(current.canSave).toBe(false)
  expect(button('Tentar novamente').disabled).toBe(false)
  expect(calls.map((call) => call.url)).toEqual([
    '/api/members/preferences',
    '/api/escola/membros/preferences',
  ])
})

test('indisponibilidade escolar mantém tentativa no mesmo endpoint, sem pedir nova sessão', async () => {
  await render({ endpoint: '/api/escola/membros/preferences', picker: true })
  await respond(0, { error: { code: 'SCHOOL_SESSION_UNAVAILABLE' } }, 503)
  expect(current.errorCode).toBe('SCHOOL_SESSION_UNAVAILABLE')
  expect(host!.textContent).not.toContain('Atualizar página')
  await act(async () => button('Tentar novamente').click())
  expect(calls[1]!.url).toBe('/api/escola/membros/preferences')
  await respond(1, snapshot())
  expect(current.status).toBe('ready')
  expect(calls.every((call) => call.url === '/api/escola/membros/preferences')).toBe(true)
})

test('transporte recusa endereço fora da união antes de enviar identidade', async () => {
  await expect(
    readCreatorToolPreferencesForViewer(
      'ana',
      new AbortController().signal,
      'https://other.test/preferences' as never,
    ),
  ).rejects.toThrow('Não consegui abrir estas preferências.')
  expect(calls).toHaveLength(0)
})

test('as cinco ferramentas guardam e leem preferências próprias, sem gravar defaults', async () => {
  const tools: CreatorPresentationTool[] = ['studio', 'pinta', 'molda', 'molda-cenarios', 'pensa']
  const saved: Partial<Record<CreatorPresentationTool, CreatorToolPreference>> = {}
  for (const tool of tools) {
    const start = calls.length
    await render({ tool })
    expect(calls).toHaveLength(start + 1)
    await respond(start, snapshot(saved))
    expect(current.preference).toBeNull()
    expect(calls).toHaveLength(start + 1)
    const next: CreatorToolPreference = {
      presetRef: { id: `${tool}-inventor-entry`, version: 1 },
      detail: 'expanded',
    }
    const { pending } = await beginSave(next)
    expect(JSON.parse(String(calls[start + 1]!.init.body))).toEqual({ tool, preference: next })
    saved[tool] = next
    await respond(start + 1, snapshot(saved))
    expect(await pending).toBe(true)
    expect(current.preference).toEqual(next)
  }
  expect(Object.keys(saved)).toEqual(tools)
})
