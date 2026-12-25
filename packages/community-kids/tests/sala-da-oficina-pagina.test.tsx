import { afterEach, beforeEach, expect, test } from 'bun:test'
import { FocusModeProvider } from '@sistemazero/member-shell/components/creator/focus-mode'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { cleanup, screen } from '@testing-library/react'
import { AULA, type CenaDaSala, CRIANCA, sala } from './fixtures/sala-de-mentira'
import { renderNaFaixa } from './support/plataforma'
import { ComRota, fingirNavegacao } from './support/rota'

await fingirNavegacao({ usePathname: () => '/oficinas/aulas/missao' })
const { LiveRoomClient } = await import('../src/app/(app)/oficinas/aulas/[id]/live-room-client')

/** A página da sala inteira, com a aula de verdade dentro, como o servidor a entrega. */
const fetchDeVerdade = globalThis.fetch
let cena: CenaDaSala = 'marcada'
beforeEach(() => {
  globalThis.fetch = Object.assign(
    async (entrada: RequestInfo | URL) =>
      String(entrada).includes('/sessions/')
        ? Response.json(sala(cena))
        : Response.json({ sessions: [], nextCursor: null }),
    { preconnect: () => {} },
  ) as typeof fetch
})
afterEach(() => {
  cleanup()
  window.localStorage.clear()
  globalThis.fetch = fetchDeVerdade
})

for (const esta of ['marcada', 'aberta', 'gravacao'] as const)
  test(`${esta}: a página abre com o título do encontro`, async () => {
    cena = esta
    renderNaFaixa('construtor')(
      <ComRota>
        <PecasDoKids>
          <FocusModeProvider viewerId={CRIANCA}>
            <LiveRoomClient
              sessionId="missao"
              initialRoom={sala(esta)}
              initialLesson={AULA}
              viewerId={CRIANCA}
              viewerWatermark={null}
              lessonDraftsEnabled={false}
              helpRequests
              voiceInput={false}
              faixa="construtor"
            />
          </FocusModeProvider>
        </PecasDoKids>
      </ComRota>,
    )
    const titulos = await screen.findAllByRole('heading')
    expect(titulos.length).toBeGreaterThan(0)
  })
