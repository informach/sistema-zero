import { afterAll, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

// ⚠️ A suíte do member-shell roda num processo só: quem liga o happy-dom, desliga no fim
// (ver `prediction-quiz-explorador.test.tsx`).
const ligouOHappyDom = typeof document === 'undefined'
if (ligouOHappyDom) GlobalRegistrator.register()
afterAll(async () => {
  if (ligouOHappyDom) await GlobalRegistrator.unregister()
})
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { CustomerHelpdeskPortal } = await import('../src/components/customer-helpdesk-portal')

type PortalProps = Parameters<typeof CustomerHelpdeskPortal>[0]

async function mount(props: PortalProps) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(<CustomerHelpdeskPortal {...props} />)
  })
  await act(async () => {})
  const select = (id: string) => container.querySelector(`#${id}`) as HTMLSelectElement | null
  return {
    container,
    select,
    close: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

/**
 * Lote 6 (Família, 16/12/2026): o cartão "Falar com a equipe" abre o portal com a fila
 * escolhida. O Kids não passa `initialQueue` e continua abrindo na lista.
 */
describe('CustomerHelpdeskPortal com initialQueue', () => {
  test('sem initialQueue abre na lista, como antes', async () => {
    const f = await mount({ headingLevel: 'h2' })
    expect(f.select('support-purpose') === null).toBe(true)
    await f.close()
  })

  test('acesso, conta e compra abre o formulário em Atendimento > Acesso a curso', async () => {
    const f = await mount({ initialQueue: 'acesso_conta_compra' })
    expect(f.select('support-purpose')?.value).toBe('support')
    expect(f.select('support-category')?.value).toBe('curso_acesso')
    await f.close()
  })

  test('incidente técnico marca Problema técnico', async () => {
    const f = await mount({ initialQueue: 'incidente_tecnico' })
    expect(f.select('support-purpose')?.value).toBe('support')
    expect(f.select('support-category')?.value).toBe('problema_tecnico')
    await f.close()
  })

  test('denúncia marca o canal protegido e esconde a categoria', async () => {
    const f = await mount({ initialQueue: 'denuncia_comunidade', initialPurpose: 'support' })
    expect(f.select('support-purpose')?.value).toBe('safety')
    expect(f.select('support-category') === null).toBe(true)
    await f.close()
  })
})
