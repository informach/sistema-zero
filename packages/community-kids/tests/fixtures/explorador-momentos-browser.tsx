import type { BandCelebrationView, TrackRewardView } from '@sistemazero/core/age-bands'
import type { StudyProfile } from '@sistemazero/member-shell/lib/study-access'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { AjudaParaEntrar } from '../../src/components/kids/entrada/ajuda'
import { PortaDoKids } from '../../src/components/kids/entrada/porta'
import { ExploradorEsqueleto } from '../../src/components/kids/explorador/esqueleto'
import {
  PaginaNaoAbriu,
  PaginaNaoExisteDoExplorador,
  PerfilMudouDoExplorador,
  SemInternetDoExplorador,
  VersaoNovaDoExplorador,
} from '../../src/components/kids/explorador/estados'
import {
  ChegouAoExplorador,
  ConquistaDoExplorador,
  CursoFeitoDoExplorador,
  FerramentaNovaDoExplorador,
  FoiAlemDoExplorador,
  TrilhaCompletaDoExplorador,
} from '../../src/components/kids/explorador/momentos'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { StudentEntry } from '../../src/components/kids/student-entry'
import { UsageGuard } from '../../src/components/kids/usage-guard'

/** Os momentos do Explorador, um de cada vez: `?tela=<nome>`. Dados de exemplo. */
const busca = new URLSearchParams(location.search)
const tela = busca.get('tela') ?? 'quem'
const VIEWER = '11111111-1111-4111-8111-111111111111'
const nada = () => {}
const router = {
  bfcacheId: 'explorador-momentos-qa',
  back: nada,
  forward: nada,
  refresh: nada,
  hmrRefresh: nada,
  push: nada,
  replace: nada,
  prefetch: nada,
}
const perfil = (n: number, name: string, extra: Partial<StudyProfile> = {}): StudyProfile => ({
  id: `${n}1111111-1111-4111-8111-111111111111`,
  name,
  available: true,
  expiresAt: null,
  revoked: false,
  ...extra,
})
const CRIANCAS = [
  perfil(1, 'Lia', { pinRequired: true, photoUrl: '/ilustra/explorador/helena-rosto.webp' }),
  perfil(2, 'Theo'),
  perfil(3, 'Maria Antonieta', { available: false }),
]
const agora = new Date().toISOString()
const premio = (extra: Partial<TrackRewardView> = {}): TrackRewardView => ({
  kind: 'track_complete',
  id: 'trilha-1',
  xp: 100,
  coins: 60,
  at: agora,
  ...extra,
})
const faixa = (source: BandCelebrationView['source']) =>
  ({ band: 'explorador', source, coins: 100, at: agora }) as BandCelebrationView
const TEMPO = {
  todaySeconds: 3600,
  limitMinutes: 60,
  remainingSeconds: 0,
  warn: false,
  blocked: true,
  counted: true,
}
const continua = {
  titulo: 'O robô explorador',
  detalhe: 'Aula 2 de 3',
  capa: '/ilustra/explorador/h-robo.svg',
}

/** O endereço que cada tela finge ter. */
const CAMINHOS: Record<string, string> = {
  'nao-abriu': '/mural-dos-criadores',
  'chegando-inicio': '/',
  'chegando-criar': '/criar',
  'chegando-mural': '/mural-dos-criadores',
  'chegando-aula': '/cursos/robo/aulas/1',
  'chegando-outra': '/recados',
}
const TELAS: Record<string, () => ReactNode> = {
  quem: () => <StudentEntry profiles={CRIANCAS} />,
  codigo: () => <StudentEntry profiles={[]} />,
  ajuda: () => (
    <AjudaParaEntrar
      familia="https://familia.example/login"
      forgot="https://familia.example/esqueci-senha"
    />
  ),
  aniversario: () => (
    <ChegouAoExplorador faixa={faixa('age')} nome="Lia" mostraLiga onClose={nada} />
  ),
  faixa: () => (
    <ChegouAoExplorador
      faixa={faixa('class' as BandCelebrationView['source'])}
      nome="Lia"
      mostraLiga
      onClose={nada}
    />
  ),
  trilha: () => (
    <TrilhaCompletaDoExplorador reward={premio()} trilha={null} trofeu onClose={nada} />
  ),
  alem: () => (
    <FoiAlemDoExplorador
      reward={premio({ xp: 80, coins: 20 })}
      faixaDoDesafio="Construtor"
      conquista={null}
      onClose={nada}
    />
  ),
  ferramenta: () => (
    <FerramentaNovaDoExplorador
      gain={{
        novas: ['Sprites', 'Colisões', 'Placar'].map((label) => ({
          key: `Jogo 2D › ${label}`,
          family: 'Jogo 2D',
          label,
        })),
        cresceram: [],
      }}
      onClose={nada}
    />
  ),
  curso: () => (
    <CursoFeitoDoExplorador
      titulo="O robô explorador"
      entrega="Seu robô anda sozinho até a estrela."
      capa="/ilustra/explorador/h-robo.svg"
      certificado
      onClose={nada}
    />
  ),
  conquista: () => <ConquistaDoExplorador slug="first-showcase" onClose={nada} />,
  'tempo-aviso': () => (
    <UsageGuard
      initial={{ ...TEMPO, blocked: false, warn: true, remainingSeconds: 290 }}
      profileId={VIEWER}
      explorador={{ continua }}
    />
  ),
  'tempo-fim': () => <UsageGuard initial={TEMPO} profileId={VIEWER} explorador={{ continua }} />,
  'nao-abriu': () => <PaginaNaoAbriu tentarDeNovo={nada} />,
  'nao-existe': () => <PaginaNaoExisteDoExplorador />,
  'versao-nova': () => <VersaoNovaDoExplorador />,
  'sem-internet': () => <SemInternetDoExplorador />,
  'outra-crianca': () => <PerfilMudouDoExplorador />,
  'chegando-inicio': () => <ExploradorEsqueleto />,
  'chegando-criar': () => <ExploradorEsqueleto />,
  'chegando-mural': () => <ExploradorEsqueleto />,
  'chegando-aula': () => <ExploradorEsqueleto />,
  'chegando-outra': () => <ExploradorEsqueleto />,
}
const DA_PORTA = new Set(['quem', 'codigo', 'ajuda'])
const conteudo = TELAS[tela]?.()

// A faixa na raiz, como o menu faz no app: o CSS comum das faixas depende dela.
document.documentElement.dataset.szFaixaPlataforma = 'explorador'

const raiz = document.getElementById('root')
if (raiz)
  createRoot(raiz).render(
    <PecasDoKids>
      <AppRouterContext.Provider value={router as never}>
        <PathnameContext.Provider value={CAMINHOS[tela] ?? '/'}>
          <SearchParamsContext.Provider value={busca}>
            <div data-tela={tela}>
              {DA_PORTA.has(tela) ? (
                <PortaDoKids>{conteudo}</PortaDoKids>
              ) : (
                <PlatformSupports band="explorador" viewerId={VIEWER} readOnly={false}>
                  <main className="flex min-h-dvh flex-col bg-(--sz-ground)">{conteudo}</main>
                </PlatformSupports>
              )}
            </div>
          </SearchParamsContext.Provider>
        </PathnameContext.Provider>
      </AppRouterContext.Provider>
    </PecasDoKids>,
  )
