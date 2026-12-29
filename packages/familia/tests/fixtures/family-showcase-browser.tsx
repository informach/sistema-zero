import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { ComunidadeTabs } from '../../src/components/familia/comunidade-tabs'
import {
  AvisoDoMural,
  FamilyShowcase,
  MuralAudienceSwitch,
} from '../../src/components/familia/criar/family-showcase'
import type { FamilyShowcaseState } from '../../src/lib/family-showcase'

const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const NOW = new Date('2026-12-04T12:00:00.000Z')

const items = [
  {
    threadId: '11111111-aaaa-4111-8111-111111111111',
    playId: '21111111-aaaa-4111-8111-111111111111',
    title: 'Fuga da Lava',
    coverImageUrl: null,
    createdAt: '2026-12-03T15:00:00.000Z',
    authorKind: 'child' as const,
    authorId: '44444444-aaaa-4444-8444-444444444444',
    displayName: 'Theo',
    isViewer: false,
  },
  {
    threadId: '12222222-aaaa-4222-8222-222222222222',
    playId: '22222222-aaaa-4222-8222-222222222222',
    title: 'Labirinto do Robô com um nome bem comprido para ver a quebra de linha no cartão',
    coverImageUrl: null,
    createdAt: '2026-11-28T15:00:00.000Z',
    authorKind: 'adult' as const,
    authorId: '66666666-aaaa-4666-8666-666666666666',
    displayName: 'Mariana',
    isViewer: true,
  },
  {
    threadId: '13333333-aaaa-4333-8333-333333333333',
    playId: '23333333-aaaa-4333-8333-333333333333',
    title: 'Corrida das Estrelas',
    coverImageUrl: null,
    createdAt: '2025-10-02T15:00:00.000Z',
    authorKind: 'adult' as const,
    authorId: '77777777-aaaa-4777-8777-777777777777',
    displayName: 'Paulo',
    isViewer: false,
  },
]

/**
 * A aba "Da minha família" do Mural nos estados que a página entrega (desenho da Mesa da família,
 * lote 5: cartões com "Jogar no Kids"/"Jogar", filtro por pessoa e o aviso das autorizações).
 */
function Fixture() {
  const params = new URLSearchParams(window.location.search)
  const mode = params.get('estado') ?? 'pronto'
  const state: FamilyShowcaseState =
    mode === 'recusa'
      ? { kind: 'refused' }
      : mode === 'fora'
        ? { kind: 'unavailable' }
        : {
            kind: 'ready',
            view: { items: mode === 'vazio' ? [] : items, hasMore: false, nextCursor: null },
          }
  return (
    <AppRouterContext.Provider value={router as never}>
      <header className="sz-band">
        <div className="sz-page flex flex-col gap-4 pt-8 pb-6">
          <h1 className="sz-h1 m-0">Comunidade</h1>
          <ComunidadeTabs current="mural" />
          <MuralAudienceSwitch current="familia" />
        </div>
      </header>
      <main className="sz-page flex flex-col gap-8 pt-9 pb-16">
        <FamilyShowcase
          state={state}
          kidsBase={params.get('kids') === 'nao' ? null : 'https://kids.example.com/'}
          now={NOW}
          rodape={<AvisoDoMural pedidos={{ state: 'ok', value: [] }} />}
        />
      </main>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
