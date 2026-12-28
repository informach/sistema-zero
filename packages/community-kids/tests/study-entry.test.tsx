import { afterEach, describe, expect, mock, setSystemTime, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { StudentEntry } from '../src/components/kids/student-entry'
import { SupportProfileSelector } from '../src/components/kids/support-profile-selector'
import { CONNECTION_MESSAGE } from '../src/lib/study-access-client'

/**
 * A entrada da criança no Kids. O painel de aparelhos da área dos pais mudou para o Família
 * (`packages/familia/tests/study-device-manager.test.tsx`).
 */

const originalFetch = globalThis.fetch
const profileId = '11111111-1111-4111-8111-111111111111'
const siblingId = '22222222-2222-4222-8222-222222222222'
function install(
  handler: (
    path: string,
    body: Record<string, unknown>,
    method: string,
  ) => Response | Promise<Response>,
) {
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) =>
      handler(
        String(input),
        typeof init?.body === 'string' ? JSON.parse(init.body) : {},
        init?.method ?? 'GET',
      ),
    ),
    { preconnect: originalFetch.preconnect },
  )
}
const profiles = [
  { id: profileId, name: 'André', available: true, expiresAt: null, revoked: false },
  { id: siblingId, name: 'Débora', available: false, expiresAt: null, revoked: false },
]
afterEach(() => {
  setSystemTime()
  globalThis.fetch = originalFetch
})

describe('entrada da criança', () => {
  test('o prazo até meia-noite mostra o último dia de acesso no horário de São Paulo', async () => {
    setSystemTime(new Date('2026-12-31T18:00:00Z'))
    install(() => Response.json({ ok: true }))
    await act(async () => {
      render(
        <StudentEntry
          profiles={profiles.map((profile) => ({
            ...profile,
            available: true,
            expiresAt: profile.id === profileId ? '2027-01-01T03:00:00Z' : '2027-01-01T03:01:00Z',
          }))}
        />,
      )
    })
    expect(screen.getByRole('button', { name: /André/ }).textContent).toContain(
      'O acesso termina em 31/12, à meia-noite.',
    )
    expect(screen.getByRole('button', { name: /Débora/ }).textContent).toContain(
      'O acesso termina em 01/01.',
    )
  })

  test('perfil autorizado com PIN só envia a entrada após 4 ou 6 algarismos e limpa o campo em erro', async () => {
    const submitted: unknown[] = []
    install((path, body) => {
      if (path.endsWith('prepare')) return Response.json({ ok: true })
      submitted.push(body)
      return Response.json({ error: { code: 'STUDY_PIN_INVALID' } }, { status: 403 })
    })
    await act(async () => {
      render(<StudentEntry profiles={profiles.map((p) => ({ ...p, pinRequired: true }))} />)
    })
    fireEvent.click(screen.getByRole('button', { name: /André/ }))
    const input = screen.getByLabelText('Seu número secreto') as HTMLInputElement
    const button = screen.getByRole('button', { name: 'Entrar' })
    fireEvent.change(input, { target: { value: '12345' } })
    expect(button.hasAttribute('disabled')).toBe(true)
    expect(submitted).toEqual([])
    fireEvent.change(input, { target: { value: '012345' } })
    expect(screen.getByRole('button', { name: 'Entrar' }).hasAttribute('disabled')).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    // O número recusado para a tela: tentar de novo com calma, com o campo vazio, ou chamar um adulto.
    expect((await screen.findByRole('alert')).textContent).toContain('Não foi esse número.')
    expect(submitted).toEqual([{ profileId, pin: '012345' }])
    expect(screen.getByRole('button', { name: /Chamar um adulto/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect((screen.getByLabelText('Seu número secreto') as HTMLInputElement).value).toBe('')
  })
  test('Voltar do PIN limpa os números e devolve o foco ao perfil sem trocar de página', async () => {
    install(() => Response.json({ ok: true }))
    await act(async () => {
      render(
        <StudentEntry
          profiles={profiles.map((p) => ({ ...p, pinRequired: true }))}
          destination="/cursos/cade/aulas/1"
          familia="https://familia.example/login"
        />,
      )
    })
    const perfil = () => screen.getByRole('button', { name: /André/ })
    fireEvent.click(perfil())
    fireEvent.click(screen.getByRole('button', { name: '1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(document.activeElement).toBe(perfil())
    expect(screen.getByRole('link', { name: /Sou responsável/ }).getAttribute('href')).toBe(
      'https://familia.example/login',
    )
    fireEvent.click(perfil())
    expect(
      (screen.getByLabelText('Seu número secreto', { selector: 'input' }) as HTMLInputElement)
        .value,
    ).toBe('')
  })

  test('o teclado da tela digita e apaga, e tentativas demais pedem para esperar', async () => {
    install((path) =>
      path.endsWith('prepare')
        ? Response.json({ ok: true })
        : Response.json({ error: { code: 'TOO_MANY_ATTEMPTS' } }, { status: 429 }),
    )
    await act(async () => {
      render(<StudentEntry profiles={profiles.map((p) => ({ ...p, pinRequired: true }))} />)
    })
    fireEvent.click(screen.getByRole('button', { name: /André/ }))
    const campo = screen.getByLabelText('Seu número secreto') as HTMLInputElement
    for (const tecla of ['1', '2', '3', '9'])
      fireEvent.click(screen.getByRole('button', { name: tecla }))
    fireEvent.click(screen.getByRole('button', { name: 'Apagar' }))
    fireEvent.click(screen.getByRole('button', { name: '4' }))
    expect(campo.value).toBe('1234')
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Vamos esperar um pouquinho.')
  })
  test('após resgatar o código uma vez, pede só o PIN', async () => {
    install((path) => {
      if (path.endsWith('enter'))
        return Response.json({ error: { code: 'STUDY_PIN_REQUIRED' } }, { status: 403 })
      return Response.json({ profileId })
    })
    await act(async () => {
      render(<StudentEntry profiles={[]} />)
    })
    fireEvent.change(screen.getByLabelText('Código de acesso'), {
      target: { value: 'ABCDE-FGHJK' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByLabelText('Seu número secreto', { selector: 'input' })).toBeTruthy()
    expect(screen.queryByLabelText('Código de acesso')).toBeNull()
  })
  test('a preparação só prepara o aparelho: não avisa as outras abas de troca de sessão', async () => {
    // O responsável não tem mais sessão no Kids (corte da área dos pais, camada 3): o preparo não
    // encerra sessão nenhuma.
    const key = 'sz:kids:session-change'
    const before = localStorage.getItem(key)
    const paths: string[] = []
    install((path) => {
      paths.push(path)
      return Response.json({ ok: true })
    })
    render(<StudentEntry profiles={profiles} />)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /André/ }).hasAttribute('disabled')).toBe(false),
    )
    expect(paths).toEqual(['/api/study/prepare'])
    expect(localStorage.getItem(key)).toBe(before)
  })

  test('preparação que falha mantém os perfis bloqueados para entrada', async () => {
    const paths: string[] = []
    install((path) => {
      paths.push(path)
      return Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
    })
    render(<StudentEntry profiles={profiles} />)
    expect(await screen.findByText(/Não conseguimos preparar o acesso/)).toBeTruthy()
    const card = screen.getByRole('button', { name: /André/ })
    expect(card.hasAttribute('disabled')).toBe(true)
    fireEvent.click(card)
    expect(paths).toEqual(['/api/study/prepare'])
  })

  test('o suporte escolhe o perfil sem preparar aparelho nem pedir código dos pais', async () => {
    const paths: string[] = []
    install((path) => {
      paths.push(path)
      return Response.json({}, { status: 503 })
    })
    render(
      <SupportProfileSelector
        profiles={[{ id: profileId, name: 'André' }]}
        actorName="Equipe"
        familyName="Helena"
        mode="readonly"
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'André' }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(paths).toEqual([`/api/profiles/${profileId}/select`])
    expect(Boolean(screen.queryByLabelText('Código de acesso'))).toBe(false)
  })

  test('a entrada inicial só anuncia ações locais depois de ligar os cliques', () => {
    for (const dados of [[], profiles]) {
      const tela = document.createElement('div')
      tela.innerHTML = renderToStaticMarkup(<StudentEntry profiles={dados} />)
      const acoes = [...tela.querySelectorAll('button')].filter((botao) =>
        /Chamar um adulto|Tenho um código/.test(botao.textContent ?? ''),
      )
      expect(acoes.length).toBe(dados.length ? 2 : 1)
      for (const botao of acoes) expect(botao.disabled).toBe(true)
    }
  })

  test('no aparelho novo, só aceita o código quando a entrada está pronta', async () => {
    const preparo = Promise.withResolvers<Response>()
    install(() => preparo.promise)
    render(<StudentEntry profiles={[]} />)
    // Chamar um adulto independe do servidor, mesmo com o preparo ainda pendente.
    expect(screen.getByRole('button', { name: 'Chamar um adulto' }).hasAttribute('disabled')).toBe(
      false,
    )
    const campo = screen.getByRole('textbox', { name: 'Código de acesso' })
    const entrar = screen.getByRole('button', { name: 'Entrar' })
    expect(campo.hasAttribute('disabled')).toBe(true)
    expect(entrar.hasAttribute('disabled')).toBe(true)
    await act(async () => {
      preparo.resolve(Response.json({ ok: true }))
    })
    expect(campo.hasAttribute('disabled')).toBe(false)
    expect(document.activeElement).toBe(campo)
    expect(entrar.hasAttribute('disabled')).toBe(true)
    fireEvent.change(campo, { target: { value: 'ABCDE-FGHJK' } })
    expect(entrar.hasAttribute('disabled')).toBe(false)
  })

  test('navegador novo pede o código de acesso, sem e-mail ou senha do responsável', async () => {
    install(() => Response.json({ ok: true }))
    await act(async () => {
      render(<StudentEntry profiles={[]} />)
    })
    expect(screen.getByLabelText('Código de acesso')).toBeTruthy()
    expect(screen.queryByLabelText('E-mail')).toBeNull()
    expect(screen.queryByLabelText('Senha')).toBeNull()
    expect(screen.getByRole('button', { name: 'Entrar' }).hasAttribute('disabled')).toBe(true)
  })

  test('escolher irmã sem autorização pede o código dela, com o erro preso ao campo', async () => {
    const requests: Array<{ path: string; body: Record<string, unknown> }> = []
    install((path, body) => {
      requests.push({ path, body })
      return path.endsWith('/redeem')
        ? Response.json({ error: { code: 'STUDY_ACCESS_REQUIRED' } }, { status: 403 })
        : Response.json({ ok: true })
    })
    render(<StudentEntry profiles={profiles} />)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Débora/ }).hasAttribute('disabled')).toBe(false),
    )
    fireEvent.click(screen.getByRole('button', { name: /Débora/ }))
    expect(screen.getByText(/Digite o código para entrar como Débora/)).toBeTruthy()
    const field = screen.getByLabelText('Código de acesso')
    fireEvent.change(field, { target: { value: 'ABCDE-FGHJK' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    const alert = await screen.findByRole('alert')
    expect(alert.id).toBe('study-code-error')
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(field.getAttribute('aria-describedby')).toContain('study-code-error')
    // O código digitado continua lá para corrigir.
    expect((field as HTMLInputElement).value).toBe('ABCDE-FGHJK')
    expect(
      requests.find((request) => request.path.endsWith('/redeem'))?.body.expectedProfileId,
    ).toBe(siblingId)
    expect(requests.some((request) => request.path.endsWith('/enter'))).toBe(false)
  })

  test('a criança não tem como remover o acesso dos irmãos neste aparelho', async () => {
    const paths: string[] = []
    install((path) => {
      paths.push(path)
      return Response.json({ ok: true })
    })
    render(<StudentEntry profiles={profiles} />)
    await waitFor(() => expect(paths).toContain('/api/study/prepare'))
    expect(screen.queryByText(/Remover/)).toBeNull()
    expect(paths.some((path) => path.includes('/forget'))).toBe(false)
  })

  test('escolher um perfil mostra "Entrando…" no cartão e não envia duas vezes', async () => {
    const enters: string[] = []
    install((path) => {
      if (path.endsWith('/enter')) {
        enters.push(path)
        return new Promise<Response>(() => {})
      }
      return Response.json({ ok: true })
    })
    render(<StudentEntry profiles={profiles} />)
    const card = await screen.findByRole('button', { name: /André/ })
    await waitFor(() => expect(card.hasAttribute('disabled')).toBe(false))
    fireEvent.click(card)
    fireEvent.click(card)
    expect(within(card).getByText('Entrando…')).toBeTruthy()
    expect(card.getAttribute('aria-busy')).toBe('true')
    expect(enters).toHaveLength(1)
  })

  test('internet fora mostra a frase de conexão, nunca o erro do navegador', async () => {
    install((path) =>
      path.endsWith('/enter')
        ? Promise.reject(new TypeError('Failed to fetch'))
        : Response.json({ ok: true }),
    )
    render(<StudentEntry profiles={profiles} />)
    const card = await screen.findByRole('button', { name: /André/ })
    await waitFor(() => expect(card.hasAttribute('disabled')).toBe(false))
    fireEvent.click(card)
    expect((await screen.findByRole('alert')).textContent).toBe(CONNECTION_MESSAGE)
    expect(screen.queryByText(/Failed to fetch/)).toBeNull()
  })

  test('código com a internet fora não marca o campo como errado', async () => {
    install((path) =>
      path.endsWith('/redeem')
        ? new Response('<html>Bad gateway</html>', { status: 502 })
        : Response.json({ ok: true }),
    )
    await act(async () => {
      render(<StudentEntry profiles={[]} />)
    })
    const field = screen.getByLabelText('Código de acesso')
    fireEvent.change(field, { target: { value: 'ABCDE-FGHJK' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect((await screen.findByRole('alert')).textContent).toBe(CONNECTION_MESSAGE)
    expect(field.getAttribute('aria-invalid')).toBeNull()
  })

  test('"Voltar aos perfis" devolve o foco ao cartão que abriu o código', async () => {
    install(() => Response.json({ ok: true }))
    render(<StudentEntry profiles={profiles} />)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Débora/ }).hasAttribute('disabled')).toBe(false),
    )
    fireEvent.click(screen.getByRole('button', { name: /Débora/ }))
    fireEvent.click(screen.getByRole('button', { name: /Voltar aos perfis/ }))
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: /Débora/ })),
    )
  })

  test('do Família com a criança escolhida e acesso em dia: o cartão dela vem primeiro e com o foco', async () => {
    install(() => Response.json({ ok: true }))
    render(
      <StudentEntry
        profiles={[
          { id: siblingId, name: 'Débora', available: true, expiresAt: null, revoked: false },
          { id: profileId, name: 'André', available: true, expiresAt: null, revoked: false },
        ]}
        preferredProfileId={profileId}
      />,
    )
    const cards = await screen.findAllByRole('button', { name: /André|Débora/ })
    expect(cards[0]?.textContent).toContain('André')
    await waitFor(() =>
      expect(document.activeElement === screen.getByRole('button', { name: /André/ })).toBe(true),
    )
    expect(Boolean(screen.queryByLabelText('Código de acesso'))).toBe(false)
  })

  test('do Família com a criança sem acesso neste aparelho: abre o código dela', async () => {
    install(() => Response.json({ ok: true }))
    await act(async () => {
      render(<StudentEntry profiles={profiles} preferredProfileId={siblingId} />)
    })
    expect(screen.getByLabelText('Código de acesso')).toBeTruthy()
    expect(screen.getByText(/Digite o código para entrar como Débora/)).toBeTruthy()
  })

  test('do Família com uma criança que o aparelho não conhece: o código, sem nome nenhum', async () => {
    install(() => Response.json({ ok: true }))
    await act(async () => {
      render(
        <StudentEntry
          profiles={profiles}
          preferredProfileId="99999999-9999-4999-8999-999999999999"
        />,
      )
    })
    expect(screen.getByLabelText('Código de acesso')).toBeTruthy()
    expect(screen.getByText(/Este aparelho ainda não está liberado para você/)).toBeTruthy()
    expect(screen.queryByText(/entrar como/)).toBeNull()
  })
})
