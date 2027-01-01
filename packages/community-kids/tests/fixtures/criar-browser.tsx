import { AGE_BANDS, type AgeBand, isAgeBand } from '@sistemazero/core/age-bands'
import { kidsPageCopy } from '@sistemazero/core/kids-platform'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { capaEmDados } from '../../../member-shell/src/components/sonora/capa'
import { musicasProntas } from '../../../member-shell/src/components/sonora/prontas'
import { Criar } from '../../src/components/kids/criar/criar'
import { type Escolha, ORDEM } from '../../src/components/kids/criar/ferramentas'
import { CriacoesDasOficinas } from '../../src/components/kids/criar/oficinas'
import { PorFerramenta } from '../../src/components/kids/criar/por-ferramenta'
import { SecaoPorFerramenta } from '../../src/components/kids/criar/secao-por-ferramenta'
import { TodasAsCriacoes } from '../../src/components/kids/criar/todas'
import {
  EstudioSemBlocos,
  FerramentaDeOutraFaixa,
  FerramentaForaDoAcesso,
} from '../../src/components/kids/ferramenta-fechada'
import { KidsBand } from '../../src/components/kids/kids-band'
import { AltoDaPagina } from '../../src/components/kids/moldura/alto-da-pagina'
import { Numeros } from '../../src/components/kids/moldura/numeros'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import type { CriacoesPorFerramenta } from '../../src/lib/criacoes-por-ferramenta'
import type { AcervoItem } from '../../src/lib/home-data-read'
import { PaginaComMenu } from './pagina-com-menu'

/**
 * Criar, Minhas criações e as portas das ferramentas: `?faixa=<faixa>&tela=<criar|todas|ferramentas|
 * porta>&cena=<nome>`. As telas são as do app; as criações e a conta são de mentira.
 */
const params = new URLSearchParams(location.search)
const tela = params.get('tela') ?? 'criar'
const cena = params.get('cena') ?? 'cheia'
const pedida = params.get('faixa')
const faixa: AgeBand = pedida && isAgeBand(pedida) ? pedida : 'explorador'
const lugar = AGE_BANDS.indexOf(faixa)
const EU = '00000000-0000-4000-8000-0000000000aa'
const MUSICAS = musicasProntas('explorador')
const arte = (nome: string | null) => {
  const musica = MUSICAS.find((item) => item.nome === nome)
  return musica ? capaEmDados(musica) : nome && `/ilustra/explorador/${nome}.svg`
}

const DIA = 86_400_000
const CRIACOES = (
  [
    ['pinta', 'dragao-verde', 'd-dragao', '/pinta?desenho=1'],
    ['estudio-completo', 'O gato na praia', 'v-palco', '/estudio?projeto=2'],
    ['molda', 'casinha', 'm-casa', '/molda?criacao=3'],
    ['pensa', 'O sapo e o robô', 'p-sapo', '/pensa?quadro=4'],
    ['sonora', 'Festa na lua', 'Festa na lua', '/sonora?musica=5'],
    ['pinta', 'fantasminha', 'd-fantasma', '/pinta?desenho=6'],
    ['molda', 'foguete-vermelho', 'm-foguete', '/molda?criacao=7'],
    ['pensa', 'Festa dos peixes que moram no fundo do mar', null, '/pensa?quadro=8'],
    ['molda', 'castelo', 'm-castelo', '/criar#acervo'],
  ] as const
).map(
  ([tool, title, capa, href], i): AcervoItem => ({
    kind: 'creation',
    tool,
    title,
    href,
    description: '',
    itemId: `item-${i}`,
    coverImageUrl: arte(capa),
    updatedAt: new Date(Date.now() - i * 1.4 * DIA).toISOString(),
    ...(tool === 'pensa' ? {} : { bytes: 120_000 * (i + 1) }),
    ...(i === 1 ? { publicado: { href: '/mural-dos-criadores' } } : {}),
    ...(i === 5
      ? { imagem: { formato: 'png' as const, exportadoEm: new Date().toISOString() } }
      : {}),
  }),
)

const FECHADAS: Partial<Record<Escolha['id'], Escolha['estado']>> = {
  'estudio-completo': 'cursos',
  molda: 'acesso',
  pensa: 'falhou',
}
const naOrdem =
  faixa === 'faisca'
    ? (['pinta', 'molda', 'estudio-completo', 'pensa', 'sonora', 'meu-computador'] as const)
    : ORDEM
const escolhas = naOrdem
  .map((id): Escolha => ({ id, estado: (cena === 'fechada' && FECHADAS[id]) || 'abre' }))
  .filter(({ estado }) => estado !== 'acesso' || !(faixa === 'construtor' || faixa === 'inventor'))

const curtas = (nomes: readonly (readonly [string, string | null])[]) =>
  nomes.map(([nome, capa]) => ({ id: nome, nome, capa: arte(capa) }))
const porFerramenta: CriacoesPorFerramenta = {
  viewerId: EU,
  partes: [
    {
      id: 'estudio-completo',
      abre: true,
      cursor: 'mais',
      itens: curtas([
        ['O gato na praia', 'v-palco'],
        ['O sapo e o robô', 'c-sapo'],
        ['Foguete à noite', 'c-decola'],
        ['Dança dos sinos', 'c-sinos'],
      ]),
    },
    {
      id: 'pinta',
      abre: true,
      cursor: null,
      itens:
        cena === 'falha'
          ? null
          : curtas([
              ['dragao-verde', 'd-dragao'],
              ['gato-laranja', 'd-gato'],
              ['o-castelo-que-fica-bem-longe-daqui', 'd-castelo'],
              ['heroi', 'd-heroi'],
              ['flor', 'd-flor'],
            ]),
    },
    {
      id: 'molda',
      abre: cena !== 'falha',
      cursor: null,
      itens: curtas([
        ['casinha', 'm-casa'],
        ['meu-robo', 'm-robo3d'],
      ]),
    },
    {
      id: 'pensa',
      abre: true,
      cursor: null,
      itens:
        cena === 'falha'
          ? []
          : curtas([
              ['O sapo', 'p-sapo'],
              ['Sem figura', null],
            ]),
    },
    {
      id: 'sonora',
      abre: true,
      cursor: null,
      itens: curtas(MUSICAS.slice(0, 4).map(({ nome }) => [nome, nome] as const)),
    },
  ],
  planos:
    cena === 'falha'
      ? null
      : [
          { id: 'a', nome: 'Gato na praia', feitas: 2, total: 5 },
          { id: 'b', nome: 'Festa dos peixes', feitas: 4, total: 5 },
        ],
}

const PROXIMA: Partial<Record<AgeBand, { faixa: AgeBand; titulo: string; frase: string }>> = {
  construtor: {
    faixa: 'inventor',
    titulo: 'Na faixa Inventor chegam mais coisas',
    frase: 'A Ponte, que leva os blocos para o código.',
  },
  inventor: {
    faixa: 'arquiteto',
    titulo: 'Na faixa Arquiteto chegam mais coisas',
    frase: 'O Estúdio Pro, com código, e o Molda profissional.',
  },
}
const originalFetch = window.fetch.bind(window)
window.fetch = Object.assign(
  async (pedido: RequestInfo | URL, init?: RequestInit) =>
    String(pedido).includes('/api/ajuda-acesso')
      ? originalFetch(pedido, init)
      : String(pedido).includes('/api/live/workspaces')
        ? Response.json({
            workspaces: [
              {
                id: 'a',
                title: 'Chuva de estrelas',
                updatedAt: CRIACOES[2]?.updatedAt,
                canEdit: true,
              },
              {
                id: 'b',
                title: 'Voo do passarinho',
                updatedAt: '2026-12-02T12:00:00Z',
                canEdit: false,
              },
            ],
          })
        : new Response('{}', { status: 404 }),
  { preconnect() {} },
) as typeof fetch

const falhou = cena === 'falha'
const vazia = cena === 'vazia'
const PORTAS: Record<string, ReactNode> = {
  acesso: <FerramentaForaDoAcesso ferramenta="molda" />,
  guardada: <FerramentaForaDoAcesso ferramenta="pinta" earned />,
  faixa: <FerramentaDeOutraFaixa ferramenta="molda" opensAt={AGE_BANDS[lugar + 1] ?? null} />,
  semblocos: <EstudioSemBlocos />,
}
const TELAS: Record<string, () => ReactNode> = {
  porta: () => PORTAS[cena],
  criar: () => (
    <Criar
      frase={kidsPageCopy(faixa).create}
      escolhas={escolhas}
      criacoes={falhou ? null : vazia ? [] : CRIACOES}
      completo={!falhou && cena !== 'algumas'}
      etiquetas={faixa === 'arquiteto' ? { '/pensa?quadro=4': '3 dúvidas abertas' } : undefined}
      comZappy
      comPonte={faixa === 'inventor'}
      proximaFaixa={PROXIMA[faixa]}
      numeros={
        lugar > 0 && lugar < 4 ? (
          <Numeros
            no="pagina"
            dados={{ coins: 120, xp: 340, streak: { current: 3, activeToday: true } } as never}
          />
        ) : null
      }
      porFerramenta={
        lugar > 4 ? (
          <SecaoPorFerramenta vazia={vazia}>
            <PorFerramenta {...porFerramenta} />
          </SecaoPorFerramenta>
        ) : undefined
      }
    >
      {lugar > 1 ? <CriacoesDasOficinas /> : null}
    </Criar>
  ),
  todas: () => (
    <>
      <AltoDaPagina
        titulo="Minhas criações"
        fala={['Minhas criações']}
        voltar={{ href: '/criar', label: 'Voltar para Criar' }}
      />
      <TodasAsCriacoes
        viewerId={EU}
        inicial={{
          falhou,
          cursores: {},
          itens:
            vazia || falhou
              ? []
              : CRIACOES.map((item, i) => ({
                  chave: `c${i}`,
                  ferramenta: item.tool ?? 'pinta',
                  titulo: item.title,
                  capa: item.coverImageUrl,
                  href: i === 8 ? null : item.href,
                  quando: item.updatedAt,
                })),
        }}
      />
    </>
  ),
  ferramentas: () => (
    <>
      <AltoDaPagina
        titulo="Por ferramenta"
        frase="O que está guardado na conta, em cada ferramenta."
        fala={['Por ferramenta']}
        voltar={{ href: '/criar', label: 'Voltar para Criar' }}
      />
      <PorFerramenta {...porFerramenta} />
    </>
  ),
}
const montar = TELAS[tela]
if (!montar) throw Error(`Tela desconhecida: ${tela}`)

const router = {
  bfcacheId: 'criar-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}
const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
// A faixa na raiz, como o menu faz no app: o CSS comum das faixas depende dela.
document.documentElement.dataset.szFaixaPlataforma = faixa

createRoot(root).render(
  <PecasDoKids>
    <AppRouterContext.Provider value={router}>
      <PlatformSupports band={faixa} viewerId={EU} readOnly={false}>
        <PaginaComMenu tela={tela} faixa={faixa} viewerId={EU} caminho="/criar">
          {tela === 'porta' ? (
            montar()
          ) : (
            <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
              {montar()}
            </KidsBand>
          )}
        </PaginaComMenu>
      </PlatformSupports>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)
