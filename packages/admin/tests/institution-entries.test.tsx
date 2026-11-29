import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

// O happy-dom vem ANTES do react-dom (com o import estático, o React nasce sem DOM).
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { InstitutionEntries, institutionSpaceHref } = await import(
  '../src/app/admin/instituicoes/[id]/institution-entries'
)

/**
 * A entrada da equipe abre o espaço na comunidade (Famílias e Escolas, lote 19; contrato
 * `docs/familias-e-escolas/contratos/lote-19-area.md`, seções 11, 12.4 e 15.8): depois de registrar,
 * o link "Abrir o espaço na comunidade" só numa clínica ou num projeto e com o `COMMUNITY_URL`; a
 * escola, ou sem a URL, só "Entrada registrada.". Nenhuma rota nova: o registro é o de sempre.
 */

const ID = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const COMMUNITY = 'https://comunidade.example'

type Call = { url: string; method: string; body: unknown }
const originalFetch = globalThis.fetch
let calls: Call[] = []

function mockFetch(status = 201) {
  calls = []
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({
      url: String(url),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : null,
    })
    return status < 400
      ? Response.json({ entry: { id: 'e1' } }, { status })
      : Response.json({ error: { code: 'X', message: 'Não deu.' } }, { status })
  }) as typeof fetch
}

const flush = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))

async function mount(node: React.ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(node))
  return { container, root }
}

/** Escreve o motivo e registra a entrada. */
async function enter(reason = 'A coordenadora pediu ajuda com as crianças.') {
  const field = document.querySelector('#inst-motivo') as HTMLTextAreaElement | null
  if (!field) throw new Error('campo do motivo não encontrado')
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
      field,
      reason,
    )
    field.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const form = document.querySelector('form[aria-label="Entrar no espaço"]')
  if (!form) throw new Error('formulário não encontrado')
  await act(async () => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })
  await flush()
  await flush()
}

const text = () => document.body.textContent ?? ''
const spaceLink = () =>
  [...document.querySelectorAll('a')].find(
    (a) => a.textContent?.trim() === 'Abrir o espaço na comunidade',
  ) ?? null

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('lote 19: o endereço do espaço', () => {
  test('clínica e projeto com a URL; sem barra dupla', () => {
    expect(
      institutionSpaceHref({ communityUrl: `${COMMUNITY}/`, kind: 'clinica', institutionId: ID }),
    ).toBe(`${COMMUNITY}/instituicao/${ID}`)
    expect(
      institutionSpaceHref({ communityUrl: COMMUNITY, kind: 'parceira', institutionId: ID }),
    ).toBe(`${COMMUNITY}/instituicao/${ID}`)
  })
  test('escola, sem o tipo ou sem a URL: nada', () => {
    expect(
      institutionSpaceHref({ communityUrl: COMMUNITY, kind: 'escola', institutionId: ID }),
    ).toBeNull()
    expect(
      institutionSpaceHref({ communityUrl: COMMUNITY, kind: undefined, institutionId: ID }),
    ).toBeNull()
    expect(
      institutionSpaceHref({ communityUrl: null, kind: 'clinica', institutionId: ID }),
    ).toBeNull()
    expect(
      institutionSpaceHref({ communityUrl: '  ', kind: 'clinica', institutionId: ID }),
    ).toBeNull()
  })
})

describe('lote 19: depois de registrar a entrada', () => {
  test('clínica com o COMMUNITY_URL: o link para o espaço, em nova aba, e a nota das 2 horas', async () => {
    mockFetch()
    const { root } = await mount(
      <InstitutionEntries
        institutionId={ID}
        kind="clinica"
        communityUrl={COMMUNITY}
        entries={[]}
        onChanged={() => {}}
      />,
    )
    try {
      expect(spaceLink() === null).toBe(true)
      await enter()
      expect(calls).toEqual([
        {
          url: `/api/admin/institutions/${ID}/entries`,
          method: 'POST',
          body: { reason: 'A coordenadora pediu ajuda com as crianças.' },
        },
      ])
      expect(text()).toContain('Entrada registrada.')
      const link = spaceLink()
      expect(link?.getAttribute('href')).toBe(`${COMMUNITY}/instituicao/${ID}`)
      expect(link?.getAttribute('target')).toBe('_blank')
      expect(link?.getAttribute('rel')).toBe('noopener noreferrer')
      expect(text()).toContain(
        'Abre na comunidade com a sua conta da equipe, só para olhar, por 2 horas.',
      )
      expect(text().includes('ainda está sendo preparada')).toBe(false)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('projeto também abre o espaço', async () => {
    mockFetch()
    const { root } = await mount(
      <InstitutionEntries
        institutionId={ID}
        kind="parceira"
        communityUrl={COMMUNITY}
        entries={[]}
        onChanged={() => {}}
      />,
    )
    try {
      await enter()
      expect(spaceLink()?.getAttribute('href')).toBe(`${COMMUNITY}/instituicao/${ID}`)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('escola: só "Entrada registrada.", sem link nem nota', async () => {
    mockFetch()
    const { root } = await mount(
      <InstitutionEntries
        institutionId={ID}
        kind="escola"
        communityUrl={COMMUNITY}
        entries={[]}
        onChanged={() => {}}
      />,
    )
    try {
      await enter()
      expect(text()).toContain('Entrada registrada.')
      expect(spaceLink() === null).toBe(true)
      expect(text().includes('só para olhar')).toBe(false)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('sem o COMMUNITY_URL: só "Entrada registrada."', async () => {
    mockFetch()
    const { root } = await mount(
      <InstitutionEntries
        institutionId={ID}
        kind="clinica"
        communityUrl={null}
        entries={[]}
        onChanged={() => {}}
      />,
    )
    try {
      await enter()
      expect(text()).toContain('Entrada registrada.')
      expect(spaceLink() === null).toBe(true)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('o registro que falha não mostra o link', async () => {
    mockFetch(409)
    const { root } = await mount(
      <InstitutionEntries
        institutionId={ID}
        kind="clinica"
        communityUrl={COMMUNITY}
        entries={[]}
        onChanged={() => {}}
      />,
    )
    try {
      await enter()
      expect(text().includes('Entrada registrada.')).toBe(false)
      expect(spaceLink() === null).toBe(true)
    } finally {
      await act(async () => root.unmount())
    }
  })
})
