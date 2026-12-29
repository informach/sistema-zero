import { afterEach, expect, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import {
  emptyPensaBoard,
  type PensaBoardDocument,
  type PensaBoardNode,
  type PensaBoardSave,
  type PensaBoardView,
  pensaBoardNode,
} from '@sistemazero/core/pensa'
import { ExploradorHostProvider } from '@sistemazero/ui/kids/galeria/host'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { PensaHostAdapter } from '../core/types'
import { PensaBoardApp } from './PensaBoardApp'

afterEach(cleanup)
const boardId = '00000000-0000-4000-8000-000000000001'
const ideia = (text: string, resto: Partial<PensaBoardNode> = {}): PensaBoardNode => ({
  ...pensaBoardNode('text'),
  text,
  ...resto,
})

/** Um quadro aberto, com um servidor de mentira que guarda o que chega. */
async function abrir(faixa: AgeBand, nodes: PensaBoardNode[], voz?: (texto: string) => void) {
  let head: PensaBoardView = {
    id: boardId,
    document: { ...emptyPensaBoard(), title: 'Plano do jogo', nodes },
    revision: 1,
    updatedAt: '2026-12-11T12:00:00.000Z',
  }
  let prende: Promise<void> | null = null
  const adapter: PensaHostAdapter = {
    viewerId: 'aluno',
    mode: 'kids',
    onOpenGame() {},
    onOpenMission() {},
    transport: {
      async request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
        if (path === '/boards') return [] as T
        if (path !== `/boards/${boardId}`) throw Error('fora')
        if (init?.method === 'PUT') {
          await prende
          const { document } = init.body as PensaBoardSave
          head = { ...head, revision: head.revision + 1, document }
          return { board: head, conflict: false } as T
        }
        return head as T
      },
    },
  }
  render(
    <ExploradorHostProvider
      value={{
        falar: ({ rotulo, onTexto }) => (
          <button
            type="button"
            onClick={() => {
              voz?.(rotulo)
              onTexto('na praia')
            }}
          >
            Falar
          </button>
        ),
      }}
    >
      <PensaBoardApp
        adapter={adapter}
        presentation={creatorPedagogicalPresentation('pensa', faixa)}
        aiAllowed
        initialBoardId={boardId}
        onOpenPlanner={() => {}}
      />
    </ExploradorHostProvider>,
  )
  await screen.findByRole('navigation', { name: 'Ferramentas do quadro' })
  return {
    guardado: (): PensaBoardDocument => head.document,
    prender: () => {
      let solta = () => {}
      prende = new Promise((resolve) => {
        solta = resolve
      })
      return () => solta()
    },
  }
}
const campo = () => screen.getByLabelText('O que você está pensando?') as HTMLTextAreaElement
const parado = (name: string) =>
  (screen.getByRole('button', { name }) as HTMLButtonElement).disabled
/** O cartão da ideia, e não a linha da lista. */
const cartao = (name: string) =>
  within(screen.getByRole('group', { name: /^Quadro de ideias/ })).getByRole('button', { name })

test('escolher outra ideia guarda o que estava escrito na primeira', async () => {
  const quadro = await abrir('construtor', [ideia('Floresta'), ideia('Castelo')])
  fireEvent.click(cartao('Floresta'))
  fireEvent.change(campo(), { target: { value: 'Floresta escura' } })
  // Copiar ou tirar agora perderia o que está escrito.
  expect(parado('Duplicar')).toBe(true)
  expect(parado('Remover')).toBe(true)
  fireEvent.click(cartao('Castelo'))
  expect(campo().value).toBe('Castelo')
  await waitFor(() =>
    expect(quadro.guardado().nodes.map(({ text }) => text)).toEqual(['Floresta escura', 'Castelo']),
  )
})

test('o que ela escreve enquanto o quadro é guardado continua no campo', async () => {
  const quadro = await abrir('construtor', [ideia('Floresta')])
  fireEvent.click(cartao('Floresta'))
  const soltar = quadro.prender()
  fireEvent.click(screen.getByRole('button', { name: 'Direita' }))
  fireEvent.change(campo(), { target: { value: 'Floresta à noite' } })
  await act(async () => soltar())
  expect(campo().disabled).toBe(false)
  expect(campo().value).toBe('Floresta à noite')
  fireEvent.click(screen.getByRole('button', { name: 'Guardar a ideia' }))
  await waitFor(() => expect(quadro.guardado().nodes[0]?.text).toBe('Floresta à noite'))
})

test('no Explorador ela pode falar a ideia, e o tipo fica em "Mais opções"', async () => {
  const rotulos: string[] = []
  await abrir('explorador', [ideia('O gato acorda')], (rotulo) => rotulos.push(rotulo))
  fireEvent.click(cartao('O gato acorda'))
  fireEvent.click(screen.getByRole('button', { name: 'Falar' }))
  expect(campo().value).toBe('O gato acorda na praia')
  // O que ela escreveu nunca vai no rótulo.
  expect(rotulos).toEqual(['Falar a minha ideia'])
  expect(screen.getByRole('button', { name: 'Possibilidade' }).closest('details')?.open).toBe(false)
})

test('"Dúvida resolvida" só existe no Arquiteto, e só numa dúvida', async () => {
  const duvida = ideia('Sobe?', { role: 'question' })
  const quadro = await abrir('arquiteto', [duvida, ideia('Escada')])
  fireEvent.click(cartao('Ideia: Escada'))
  expect(screen.queryByLabelText('Dúvida resolvida') === null).toBe(true)
  fireEvent.click(cartao('Dúvida: Sobe?'))
  fireEvent.click(screen.getByLabelText('Dúvida resolvida'))
  await waitFor(() => expect(quadro.guardado().nodes[0]?.resolved).toBe(true))
  cleanup()
  await abrir('inventor', [duvida])
  fireEvent.click(cartao('Dúvida: Sobe?'))
  expect(screen.queryByLabelText('Dúvida resolvida') === null).toBe(true)
})

test('ligar duas ideias com uma palavra, e desligar depois', async () => {
  const [gato, praia] = [ideia('Gato'), ideia('Praia')]
  const quadro = await abrir('construtor', [gato, praia])
  fireEvent.click(cartao('Gato'))
  fireEvent.click(screen.getByRole('button', { name: 'Ligar' }))
  expect(parado('Ligar ideias')).toBe(true)
  fireEvent.click(
    within(screen.getByRole('group', { name: 'Escolha uma ideia' })).getByText('Praia'),
  )
  fireEvent.change(screen.getByLabelText('O que liga as duas?'), { target: { value: 'mora na' } })
  fireEvent.click(screen.getByRole('button', { name: 'Ligar ideias' }))
  await waitFor(() =>
    expect(quadro.guardado().links).toMatchObject([
      { from: gato.id, to: praia.id, label: 'mora na' },
    ]),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Ligar' }))
  fireEvent.click(screen.getByRole('button', { name: 'Desligar de Praia' }))
  await waitFor(() => expect(quadro.guardado().links).toEqual([]))
})

test('"Ver lista" e "Encontrar" chegam à mesma ideia', async () => {
  await abrir('realizador', [ideia('Gato', { labels: ['praia'] }), ideia('Foguete')])
  fireEvent.click(screen.getByRole('button', { name: 'Ver lista' }))
  const lista = screen.getByRole('region', { name: 'Ideias em lista' })
  fireEvent.change(within(lista).getByLabelText('Encontrar'), { target: { value: 'PRAIA' } })
  expect(within(lista).queryByRole('button', { name: /Foguete/ }) === null).toBe(true)
  fireEvent.click(within(lista).getByRole('button', { name: /Gato/ }))
  expect(campo().value).toBe('Gato')
  fireEvent.click(within(lista).getByRole('button', { name: 'Ver quadro' }))
  expect(cartao('Foguete')).toBeTruthy()
})
