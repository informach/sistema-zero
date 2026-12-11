import { afterEach, describe, expect, mock, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ChildLimits } from '../src/app/(app)/minha-familia/_components/child-limits'

// A aba Limites da página do filho (Famílias e Escolas, lote 2): a chave da conversa com o Zappy.

const originalFetch = globalThis.fetch
const PERFIL = '11111111-1111-4111-8111-111111111111'

afterEach(() => {
  globalThis.fetch = originalFetch
})

function serve(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const calls: { url: string; init?: RequestInit }[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      calls.push({ url, init })
      return handler(url, init)
    }),
    { preconnect: originalFetch.preconnect },
  )
  return calls
}

describe('aba Limites', () => {
  test('falas gravadas (Cena Viva): nasce desligada e liga ao tocar', async () => {
    const calls = serve((_url, init) =>
      init?.method === 'PUT'
        ? Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, recordedVoices: true } })
        : Response.json({ controls: DEFAULT_PARENT_CONTROLS }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" readUsage={false} />)
    const chave = await screen.findByRole('switch', {
      name: /Deixar Gabriel gravar a própria voz nos projetos/,
    })
    expect((chave as HTMLInputElement).checked === false).toBe(true)
    fireEvent.click(chave)
    await waitFor(() => expect(calls.some((call) => call.init?.method === 'PUT')).toBe(true))
    const put = calls.find((call) => call.init?.method === 'PUT')
    expect(JSON.parse(String(put?.init?.body))).toEqual({ recordedVoices: true })
  })
  test('Multiplayer (5.2): sem o Multiplayer aberto para as famílias, as chaves não aparecem', async () => {
    serve(() => Response.json({ controls: DEFAULT_PARENT_CONTROLS }))
    render(<ChildLimits profileId={PERFIL} name="Gabriel" readUsage={false} />)
    await screen.findByRole('switch', { name: /Deixar Gabriel gravar a própria voz nos projetos/ })
    expect(screen.queryByText('Jogar com outras pessoas') === null).toBe(true)
  })
  test('Multiplayer (5.2): as duas chaves nascem desligadas e cada uma grava só a sua', async () => {
    const calls = serve((_url, init) =>
      init?.method === 'PUT'
        ? Response.json({
            controls: {
              ...DEFAULT_PARENT_CONTROLS,
              ...(JSON.parse(String(init.body)) as Record<string, boolean>),
            },
          })
        : Response.json({ controls: DEFAULT_PARENT_CONTROLS }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" readUsage={false} multiplayerControls />)
    const entrar = await screen.findByRole('switch', {
      name: /Deixar Gabriel entrar nas salas de jogo de outras pessoas/,
    })
    const abrir = screen.getByRole('switch', {
      name: /Deixar Gabriel abrir salas com os jogos que criou/,
    })
    expect((entrar as HTMLInputElement).checked === false).toBe(true)
    expect((abrir as HTMLInputElement).checked === false).toBe(true)
    fireEvent.click(abrir)
    await waitFor(() => expect(calls.some((call) => call.init?.method === 'PUT')).toBe(true))
    const put = calls.find((call) => call.init?.method === 'PUT')
    expect(JSON.parse(String(put?.init?.body))).toEqual({ multiplayerHost: true })
  })
  test('o recado do Zappy pelo que o members diz das ferramentas (proteção do menor, 07/12)', async () => {
    // A criança de 5 anos numa turma Construtor: a idade segura o Zappy.
    serve(() => Response.json({ controls: DEFAULT_PARENT_CONTROLS, zappyInTools: false }))
    render(<ChildLimits profileId={PERFIL} name="Gabriel" readUsage={false} />)
    expect(
      await screen.findByText(
        'O Zappy ainda não aparece nas ferramentas. Chega com a idade, na faixa Construtor (9 e 10 anos).',
      ),
    ).toBeTruthy()
  })
  test('com o Zappy nas ferramentas (9 anos numa turma Explorador), nenhum recado de "ainda não"', async () => {
    serve(() => Response.json({ controls: DEFAULT_PARENT_CONTROLS, zappyInTools: true }))
    render(<ChildLimits profileId={PERFIL} name="Gabriel" readUsage={false} />)
    await screen.findByRole('switch', { name: /conversar com o Zappy/ })
    expect(screen.queryByText(/O Zappy ainda não aparece/) === null).toBe(true)
  })
  test('gerenciar limites não busca tempo de uso quando a guarda não permite ler progresso', async () => {
    const calls = serve(() => Response.json({ controls: DEFAULT_PARENT_CONTROLS }))
    render(<ChildLimits profileId={PERFIL} name="Gabriel" readUsage={false} />)
    await screen.findByRole('switch', { name: /conversar com o Zappy/ })
    expect(calls.some((call) => call.url.endsWith('/usage'))).toBe(false)
    expect(screen.queryByText(/horas nesta semana/) === null).toBe(true)
  })
  test('revisão do lote F: a regra da escola que não deu para conferir diz isso, sem culpar a escola', async () => {
    serve((url) =>
      url.endsWith('/controls')
        ? Response.json({
            controls: DEFAULT_PARENT_CONTROLS,
            school: { aiChat: false, reason: 'indisponivel', seatUnavailable: true },
          })
        : Response.json({ error: { code: 'X' } }, { status: 503 }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" readUsage={false} />)
    await screen.findByText(/Não deu para conferir a regra da escola agora/)
    expect(screen.getByText('Desligada até conferir')).toBeTruthy()
    const text = document.body.textContent ?? ''
    expect(text.includes('Desligada pela escola')).toBe(false)
    expect(text.includes('A escola não desliga a conversa agora')).toBe(false)
    expect(text.includes('nunca ligar o que a escola desligou')).toBe(false)
  })
  test('mostra a chave ligada e desliga ao tocar', async () => {
    const calls = serve((_url, init) =>
      init?.method === 'PUT'
        ? Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, aiChat: false } })
        : Response.json({ controls: DEFAULT_PARENT_CONTROLS }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const chave = await screen.findByRole('switch', {
      name: /Deixar Gabriel conversar com o Zappy/,
    })
    expect((chave as HTMLInputElement).checked).toBe(true)
    expect(document.body.textContent).toContain('As falas do Zappy dentro das aulas não dependem')
    fireEvent.click(chave)
    await waitFor(() => expect(calls.some((call) => call.init?.method === 'PUT')).toBe(true))
    const put = calls.find((call) => call.init?.method === 'PUT')
    expect(put?.url).toBe(`/api/familia/children/${PERFIL}/controls`)
    expect(JSON.parse(String(put?.init?.body))).toEqual({ aiChat: false })
    await waitFor(() => expect((chave as HTMLInputElement).checked === false).toBe(true))
  })

  test('se não gravar, a chave volta ao que era', async () => {
    serve((_url, init) =>
      init?.method === 'PUT'
        ? Response.json({ error: { code: 'X' } }, { status: 503 })
        : Response.json({ controls: DEFAULT_PARENT_CONTROLS }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const chave = await screen.findByRole('switch', { name: /conversar com o Zappy/ })
    fireEvent.click(chave)
    await waitFor(() => expect((chave as HTMLInputElement).disabled === false).toBe(true))
    expect((chave as HTMLInputElement).checked).toBe(true)
  })

  test('ranking (lote 12): desliga ao tocar, uma gravação por vez, e volta se não gravar', async () => {
    let resolvePut: (res: Response) => void = () => {}
    const calls = serve((_url, init) =>
      init?.method === 'PUT'
        ? new Promise<Response>((resolve) => {
            resolvePut = resolve
          })
        : // Trilhas por faixa (G1): sem escolha dos pais, vale o padrão da faixa (aqui, ligado).
          Response.json({ controls: DEFAULT_PARENT_CONTROLS, rankingDefault: true }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const ranking = await screen.findByRole('switch', {
      name: /Deixar Gabriel aparecer no ranking/,
    })
    expect((ranking as HTMLInputElement).checked).toBe(true)
    expect(document.body.textContent).toContain('o XP continua contando')
    expect(document.body.textContent).toContain('vale o padrão pela idade: desligada até os 6 anos')

    fireEvent.click(ranking)
    await waitFor(() => expect(calls.some((call) => call.init?.method === 'PUT')).toBe(true))
    const put = calls.find((call) => call.init?.method === 'PUT')
    expect(put?.url).toBe(`/api/familia/children/${PERFIL}/controls`)
    expect(JSON.parse(String(put?.init?.body))).toEqual({ ranking: false })
    // Enquanto grava, as outras chaves esperam (uma gravação por vez).
    const zappy = screen.getByRole('switch', { name: /conversar com o Zappy/ }) as HTMLInputElement
    expect(zappy.disabled).toBe(true)
    fireEvent.click(zappy)
    expect(calls.filter((call) => call.init?.method === 'PUT')).toHaveLength(1)

    // O servidor recusa: a chave volta a ligada.
    resolvePut(Response.json({ error: { code: 'X' } }, { status: 503 }))
    await waitFor(() => expect((ranking as HTMLInputElement).disabled === false).toBe(true))
    expect((ranking as HTMLInputElement).checked).toBe(true)
  })

  test('ranking desligado na leitura aparece desligado e liga ao tocar', async () => {
    const calls = serve((_url, init) =>
      init?.method === 'PUT'
        ? Response.json({ controls: DEFAULT_PARENT_CONTROLS })
        : Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, ranking: false } }),
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const ranking = await screen.findByRole('switch', { name: /aparecer no ranking/ })
    expect((ranking as HTMLInputElement).checked).toBe(false)
    fireEvent.click(ranking)
    await waitFor(() => expect((ranking as HTMLInputElement).checked === true).toBe(true))
    const put = calls.find((call) => call.init?.method === 'PUT')
    expect(JSON.parse(String(put?.init?.body))).toEqual({ ranking: true })
  })

  test('sem conseguir ler, diz que não abriu (não finge uma chave)', async () => {
    serve(() => Response.json({ error: { code: 'X' } }, { status: 503 }))
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    await screen.findByText(/Não foi possível abrir os limites agora/)
    expect(screen.queryByRole('switch') === null).toBe(true)
  })
})

describe('aba Limites: perfil não encontrado', () => {
  test('404 não manda tentar de novo', async () => {
    serve(() => Response.json({ error: { code: 'CONTENT_NOT_FOUND' } }, { status: 404 }))
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    await screen.findByText(/ainda não estão disponíveis/)
    expect(document.body.textContent?.includes('Tente de novo')).toBe(false)
  })

  test('trilhas por faixa (G1): sem escolha, a Faísca aparece com o ranking desligado', async () => {
    serve(() => Response.json({ controls: DEFAULT_PARENT_CONTROLS, rankingDefault: false }))
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const ranking = await screen.findByRole('switch', {
      name: /Deixar Gabriel aparecer no ranking/,
    })
    expect((ranking as HTMLInputElement).checked).toBe(false)
  })
})
