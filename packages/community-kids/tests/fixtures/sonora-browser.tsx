import { novoArranjo, SONORA } from '@sistemazero/core/activity-games/sonora'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { Zappy } from '@sistemazero/member-shell/components/kids'
import SonoraNaAtividade from '@sistemazero/member-shell/components/sonora'
import { SonoraLivre } from '@sistemazero/member-shell/components/sonora/livre'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { type ReactNode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { chaveSonora, type Musica } from '../../../member-shell/src/components/sonora/galeria'
import { criar } from '../../../member-shell/src/components/sonora/motor'
import { musicasProntas } from '../../../member-shell/src/components/sonora/prontas'
import { ChamarAdulto } from '../../src/components/kids/moldura/chamar-adulto'
import { PlatformSupports } from '../../src/components/kids/platform-supports'

/**
 * O Sonora inteiro nas sete faixas, com a conta imitada:
 * `?faixa=<faisca|…>&cena=<cheia|vazia|aqui|falha|mesa|aula|guarda>`.
 * `guarda` começa sem nada e fica com o que a prova gravar: é a do comportamento.
 */
const params = new URLSearchParams(location.search)
const cena = params.get('cena') ?? 'cheia'
const faixa = (params.get('faixa') ?? 'realizador') as AgeBand
const VIEWER = '11111111-1111-4111-8111-111111111111'
const chave = chaveSonora(VIEWER, faixa)
const DIA = 86_400_000

const NOMES = ['Festa na lua', 'Banda da praia', 'Ninar do gato', 'Voo do besouro', 'Fase da lava']
function musicas(): Musica[] {
  if (SONORA[faixa].sequencia) {
    const prontas = musicasProntas(faixa)
    return NOMES.map((nome, i) => {
      const pronta = prontas.find((p) => p.nome === nome) ?? prontas[1]
      return { ...criar(faixa, nome), ...pronta, id: `musica-${i}`, nome }
    })
  }
  return NOMES.map((nome, i) => {
    const nova = { ...criar(faixa, nome, true), id: `musica-${i}`, som: (3 + i) % 4 }
    const [a] = nova.partes
    // As partes que a faixa deixa, para a tela mostrar as letras.
    if (a && SONORA[faixa].partes > 1) nova.partes = [a, structuredClone(a)]
    return nova
  })
}

if (cena === 'cheia' || cena === 'mesa' || cena === 'aqui') {
  const lista = musicas()
  localStorage.setItem(
    chave,
    JSON.stringify({
      lista,
      versoes: {
        'musica-0': [
          { data: Date.now() - DIA, p: { ...lista[0], som: 1 } },
          { data: Date.now() - 4 * DIA, p: { ...lista[0], som: 2 } },
        ],
      },
      nuvem: Object.fromEntries(
        lista.map(({ id }, i) => [
          id,
          { revisao: 1, pendente: cena === 'aqui', em: Date.now() - i * 2 * DIA },
        ]),
      ),
    }),
  )
} else if (cena !== 'guarda') localStorage.clear()

const resposta = (corpo: unknown, status = 200) => Response.json(corpo, { status })
window.fetch = (async (entrada: RequestInfo | URL) => {
  const { pathname } = new URL(
    String(entrada instanceof Request ? entrada.url : entrada),
    location.href,
  )
  if (pathname === '/api/criacoes/musicas-do-sonora')
    return resposta({ checkedAt: new Date().toISOString(), removed: [], renames: [] })
  if (pathname === '/api/ajuda/assuntos') return resposta({ tutorials: [] })
  if (pathname === '/api/criacoes/livres/sonora' && cena !== 'falha' && cena !== 'aqui') {
    if (params.has('segurarLista')) {
      document.documentElement.dataset.buscando = 'sim'
      await new Promise<void>((resolve) => {
        window.addEventListener('liberar-lista', () => resolve(), { once: true })
      })
      delete document.documentElement.dataset.buscando
    }
    const lista = cena === 'cheia' || cena === 'mesa' ? musicas() : []
    return resposta({
      items: lista.map(({ id, nome }, i) => ({
        itemId: id,
        name: nome,
        kind: `sonora-${faixa}`,
        revision: 1,
        bytes: 900,
        itemUpdatedAt: new Date(Date.now() - i * 2 * DIA).toISOString(),
        thumb: 'data:image/svg+xml,x',
      })),
      nextCursor: null,
    })
  }
  return resposta({ error: { code: 'NOT_USED' } }, 404)
}) as typeof fetch

/** Um bloco da aula, na largura que ele tem. */
function NaAula() {
  const config = { type: 'sonora', band: faixa } as never
  const [play, onPlay] = useState(
    () => ({ id: 'missao', arranjo: { ...novoArranjo(faixa), ...musicas()[0] } }) as never,
  )
  return (
    <div className="mx-auto w-full max-w-[69rem] p-4">
      <h1 className="kz-secao">A minha música</h1>
      <SonoraNaAtividade
        {...({ config, play, onPlay, disabled: false, mode: 'play' } as unknown as Parameters<
          typeof SonoraNaAtividade
        >[0])}
      />
    </div>
  )
}

const router = {
  bfcacheId: 'sonora-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}
const conteudo: ReactNode =
  cena === 'aula' ? (
    <NaAula />
  ) : (
    <SonoraLivre
      faixa={faixa}
      conta={{ viewerId: VIEWER, audience: 'kids', source: 'canonical_subject' as never }}
      musica={params.get('musica') ?? (cena === 'mesa' ? 'musica-0' : undefined)}
    />
  )

const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
document.documentElement.dataset.szFaixaPlataforma = faixa
createRoot(root).render(
  <PecasDoKids
    zappy={(pose) => <Zappy pose={pose} />}
    chamarAdulto={(props) => <ChamarAdulto {...props} />}
  >
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value="/sonora">
        <SearchParamsContext.Provider value={new URLSearchParams()}>
          <PlatformSupports band={faixa} viewerId={VIEWER} readOnly={false}>
            <main
              data-sz-pagina
              data-tela={cena}
              className={`flex flex-col bg-background ${cena === 'aula' ? '' : 'h-dvh'} ${
                cena === 'mesa' || cena === 'aula' ? '' : 'lg:pl-(--fx-menu)'
              }`}
            >
              {conteudo}
            </main>
          </PlatformSupports>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)
