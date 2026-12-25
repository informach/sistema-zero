import {
  AGE_BAND_DEFINITIONS,
  type AgeBand,
  AgeBandSchema,
  type BandCelebrationView,
  type TrackRewardView,
} from '@sistemazero/core/age-bands'
import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import type { LessonHelpFormView } from '@sistemazero/member-shell/components/lesson-player-context'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { type ReactNode, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { ExploradorEsqueleto } from '../../src/components/kids/explorador/esqueleto'
import { AjudaDaAula } from '../../src/components/kids/moldura/ajuda-da-aula'
import {
  PaginaNaoAbriu,
  PaginaNaoExiste,
  SemInternet,
  VersaoNova,
} from '../../src/components/kids/moldura/estados-do-app'
import {
  FestaDaFaixaNova,
  FestaDaFerramenta,
  FestaDaTrilha,
  FestaDoCurso,
  FestaDoDesafio,
  JanelaDaConquista,
} from '../../src/components/kids/moldura/festas'
import { EntrarDeNovo, PerfilMudou } from '../../src/components/kids/moldura/janelas-da-sessao'
import {
  BauAberto,
  BauAbrindo,
  BauFechado,
  BauNaoAbriu,
  BauPronto,
} from '../../src/components/kids/moldura/janelas-do-bau'
import { Novidades } from '../../src/components/kids/moldura/novidades'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { UsageGuard } from '../../src/components/kids/usage-guard'

/**
 * Festas, janelas e avisos, um de cada vez, na faixa de `?faixa=`. A tela é a do `#`, para trocar
 * sem recarregar a página. Dados de exemplo.
 */
const faixa = AgeBandSchema.parse(new URLSearchParams(location.search).get('faixa'))
const VIEWER = '11111111-1111-4111-8111-111111111111'
const nada = () => {}
const router = {
  bfcacheId: 'avisos-qa',
  back: nada,
  forward: nada,
  refresh: nada,
  hmrRefresh: nada,
  push: nada,
  replace: nada,
  prefetch: nada,
}
const agora = new Date().toISOString()
const premio = (extra: Partial<TrackRewardView> = {}): TrackRewardView => ({
  kind: 'track_complete',
  id: 'trilha-1',
  xp: 100,
  coins: 60,
  at: agora,
  ...extra,
})
const chegada = (source: BandCelebrationView['source']): BandCelebrationView => ({
  band: faixa,
  source,
  coins: source === 'age' ? 100 : 0,
  at: agora,
})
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
const etapa = (
  n: number,
  title: string,
  trailBadge: string,
  done = false,
): LearnerTrackItemView => ({
  id: `c${n}`,
  slug: `curso-${n}`,
  title,
  subtitle: null,
  coverImageUrl: null,
  kind: 'course',
  ageBand: faixa,
  done,
  lessons: { done: done ? 3 : 0, total: 3 },
  activity: null,
  trailBadge,
})
const falta = {
  quantos: 3,
  soCursos: true,
  proximo: { titulo: 'O robô explorador', href: '/cursos/curso-3' },
  etapas: [
    etapa(1, 'O pássaro voador', 'games', true),
    etapa(2, 'Guarda-estrelas', 'rocket', true),
    etapa(3, 'O robô explorador', 'code'),
    etapa(4, 'A corrida', 'games'),
    etapa(5, 'O labirinto', 'blocks'),
  ],
}
const gavetas = (quantas: number) => ({
  novas: ['Sprites', 'Colisões', 'Placar', 'Som', 'Fases', 'Câmera', 'Luz']
    .slice(0, quantas)
    .map((label) => ({ key: `Jogo 2D › ${label}`, family: 'Jogo 2D', label })),
  cresceram: [],
})
const ajuda = (extra: Partial<LessonHelpFormView> = {}): LessonHelpFormView => ({
  text: '',
  setText: nada,
  markSpoken: nada,
  send: nada,
  close: nada,
  sending: false,
  failed: false,
  result: null,
  part: 3,
  parts: 5,
  voice: false,
  viewerId: VIEWER,
  context: 'O placar',
  ...extra,
})

/** O endereço que a tela finge ter. */
const CAMINHOS: Record<string, string> = {
  'nao-abriu': '/mural-dos-criadores',
  'chegando-criar': '/criar',
  'chegando-mural': '/mural-dos-criadores',
  'chegando-aula': '/cursos/robo/aulas/1',
  'chegando-outra': '/recados',
}
const TELAS: Record<string, () => ReactNode> = {
  vazia: () => null,
  novidades: () => <Novidades faixa={faixa} onFechar={nada} />,
  aniversario: () => (
    <FestaDaFaixaNova chegada={chegada('age')} nome="Debinha" mostraLiga onFechar={nada} />
  ),
  faixa: () => (
    <FestaDaFaixaNova
      chegada={chegada('class')}
      nome="Debinha"
      trilha={{ nome: 'Criação de Jogos', feitas: 2 }}
      mostraLiga
      onFechar={nada}
    />
  ),
  trilha: () => (
    <FestaDaTrilha
      premio={premio()}
      trilha={null}
      trofeu
      desafios={{ quantos: 3, ensino: 'Matemática' }}
      onFechar={nada}
    />
  ),
  alem: () => (
    <FestaDoDesafio
      premio={premio({ kind: 'challenge', xp: 80, coins: 20 })}
      titulo="Missão Aurora"
      faixaDoDesafio="Construtor"
      conquista="first-showcase"
      onFechar={nada}
    />
  ),
  ferramenta: () => <FestaDaFerramenta ganho={gavetas(3)} onFechar={nada} />,
  ferramentas: () => <FestaDaFerramenta ganho={gavetas(7)} onFechar={nada} />,
  curso: () => (
    <FestaDoCurso
      curso={{
        titulo: 'O robô explorador',
        entrega: 'Seu robô anda sozinho até a estrela.',
        capa: '/ilustra/explorador/h-robo.svg',
        certificado: true,
      }}
      onFechar={nada}
    />
  ),
  conquista: () => <JanelaDaConquista slug="first-showcase" onFechar={nada} />,
  'bau-fechado': () => <BauFechado falta={falta} onFechar={nada} />,
  'bau-pronto': () => <BauPronto onAbrir={nada} onFechar={nada} />,
  'bau-abrindo': () => <BauAbrindo />,
  'bau-aberto': () => (
    <BauAberto
      premio={{ xp: 175, coins: 105 }}
      de="trilha"
      nome="Criação de Jogos"
      terminou="Você terminou Regras de jogo e a trilha Criação de Jogos."
      onFechar={nada}
    />
  ),
  'bau-nao-abriu': () => <BauNaoAbriu onTentar={nada} onFechar={nada} />,
  ajuda: () => <AjudaDaAula form={ajuda()} temBlocos />,
  'ajuda-escrita': () => <AjudaDaAula form={ajuda({ text: 'O placar não muda.' })} temBlocos />,
  'ajuda-foi': () => (
    <AjudaDaAula form={ajuda({ result: { pending: false, href: '/recados/1' } })} />
  ),
  'ajuda-guardada': () => <AjudaDaAula form={ajuda({ result: { pending: true, href: null } })} />,
  'ajuda-nao-foi': () => <AjudaDaAula form={ajuda({ text: 'O placar', failed: true })} />,
  'tempo-aviso': () => (
    <UsageGuard
      initial={{ ...TEMPO, blocked: false, warn: true, remainingSeconds: 290 }}
      profileId={VIEWER}
      faixa={faixa}
      continua={continua}
    />
  ),
  'tempo-fim': () => (
    <UsageGuard initial={TEMPO} profileId={VIEWER} faixa={faixa} continua={continua} />
  ),
  'nao-abriu': () => <PaginaNaoAbriu tentarDeNovo={nada} />,
  'nao-existe': () => <PaginaNaoExiste />,
  'versao-nova': () => <VersaoNova />,
  'entrar-de-novo': () => <EntrarDeNovo />,
  'perfil-mudou': () => <PerfilMudou />,
  'sem-internet': () => (
    <SemInternet>
      <h1 className="sz-display p-8 text-3xl">Página de exemplo</h1>
    </SemInternet>
  ),
  'chegando-criar': () => <ExploradorEsqueleto />,
  'chegando-mural': () => <ExploradorEsqueleto />,
  'chegando-aula': () => <ExploradorEsqueleto />,
  'chegando-outra': () => <ExploradorEsqueleto />,
}

const assinar = (avisar: () => void) => {
  window.addEventListener('hashchange', avisar)
  return () => window.removeEventListener('hashchange', avisar)
}
function Prova({ band }: { band: AgeBand }) {
  const tela = useSyncExternalStore(assinar, () => location.hash.slice(1) || 'vazia')
  return (
    <PathnameContext.Provider value={CAMINHOS[tela] ?? '/'}>
      <PlatformSupports band={band} viewerId={VIEWER} readOnly={false}>
        <main
          key={tela}
          data-tela={tela}
          data-nome-da-faixa={AGE_BAND_DEFINITIONS[band].defaultName}
          className="flex min-h-dvh flex-col bg-(--sz-ground)"
        >
          {TELAS[tela]?.()}
        </main>
      </PlatformSupports>
    </PathnameContext.Provider>
  )
}

const raiz = document.getElementById('root')
if (raiz)
  createRoot(raiz).render(
    <PecasDoKids>
      <AppRouterContext.Provider value={router as never}>
        <Prova band={faixa} />
      </AppRouterContext.Provider>
    </PecasDoKids>,
  )
