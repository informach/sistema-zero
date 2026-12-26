import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type { ASSESSMENT_PLAN_GOALS } from '@sistemazero/core/activity-learning'
import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import type { MidiaDaExplicacao } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/midia-da-explicacao'
import {
  AberturaDoSimulado,
  SimuladoDoExplorador,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/simulado-do-explorador'
import { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  FaiscaJogoAbertura,
  FaiscaTelaDeJogo,
  faiscaGameMechanic,
  faiscaJogoNaTrilha,
  faiscaTelaDoJogo,
  faiscaTrilhaDaBiblioteca,
} from '../../src/components/kids/faisca/faisca-jogos'
import { FaiscaBibliotecaMapaTela } from '../../src/components/kids/faisca/faisca-mapa'

const MAPA = { href: '#mapa', label: 'Voltar ao mapa da trilha' }

const api = createActivityPlayerApi('/__preview')
const unused = () => null

const BASICO = '9d000000-0000-4000-8000-000000000001'
const INTERMEDIARIO = '9d000000-0000-4000-8000-000000000002'
const FINANCAS_BASICO = '9d000000-0000-4000-8000-000000000004'
const FINANCAS_AVANCADO = '9d000000-0000-4000-8000-000000000006'
const FINANCAS_INTERMEDIARIO = '9d000000-0000-4000-8000-000000000005'
const AVANCADO = '9d000000-0000-4000-8000-000000000003'
const EXPLORADOR = '9d000000-0000-4000-8000-000000000004'
const EXPLORADOR_INTERMEDIARIO = '9d000000-0000-4000-8000-000000000007'
const EXPLORADOR_AVANCADO = '9d000000-0000-4000-8000-000000000008'

/**
 * A abertura de um jogo (`?tela=abertura&jogo=N`) e a página do mapa da biblioteca
 * (`?tela=trilha[&nivel=intermediario|avancado][&feitas=N]`): N paradas feitas e a seguinte com 1 rodada.
 * O Explorador: `&perfil=explorador` (Básico) ou `&perfil=explorador&nivel=intermediario` (sem
 * `feitas`, a expedição começa do zero, como nos canvas).
 */
function FaiscaTela({ tela }: { tela: string }) {
  const [data, setData] = useState<{
    content: Parameters<typeof faiscaGameMechanic>[0] | null
    items: Parameters<typeof faiscaTrilhaDaBiblioteca>[0]
  } | null>(null)
  useEffect(() => {
    fetch(`/__preview/faisca${location.search}`)
      .then((response) => response.json())
      .then(setData)
  }, [])
  if (!data) return <p>Preparando…</p>
  if (tela === 'trilha') {
    const paradas = faiscaTrilhaDaBiblioteca(data.items)
    if (!paradas) return <p role="alert">Trilha não reconhecida.</p>
    const params = new URLSearchParams(location.search)
    const explorador = params.get('perfil') === 'explorador'
    const quantas = Number(params.get('feitas') ?? (explorador ? 0 : 2))
    const nivel = params.get('nivel')
    const libraryId = explorador
      ? nivel === 'intermediario'
        ? EXPLORADOR_INTERMEDIARIO
        : nivel === 'avancado'
          ? EXPLORADOR_AVANCADO
          : EXPLORADOR
      : nivel === 'financas-basico'
        ? FINANCAS_BASICO
        : nivel === 'financas-avancado'
          ? FINANCAS_AVANCADO
          : nivel === 'financas-intermediario'
            ? FINANCAS_INTERMEDIARIO
            : nivel === 'avancado'
              ? AVANCADO
              : nivel === 'intermediario'
                ? INTERMEDIARIO
                : BASICO
    // Sem nenhuma feita, nada começado (a fala de boas-vindas); senão a seguinte com 1 rodada.
    const feitas = paradas.slice(0, quantas ? quantas + 1 : 0).map((parada, index) => ({
      attemptId: `9c000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      activityId: parada.item.activityId,
      libraryId,
      activityTitle: parada.item.title,
      state: index < quantas ? ('completed' as const) : ('in_progress' as const),
      sharedSessionId: null,
      updatedAt: new Date().toISOString(),
    }))
    const agora = paradas[quantas]
    return (
      <FaiscaBibliotecaMapaTela
        paradas={paradas}
        libraryId={libraryId}
        href={() => '#'}
        dados={{
          bibliotecas: [
            { libraryId: BASICO, title: 'Matemática · Faísca · Básico' },
            { libraryId: INTERMEDIARIO, title: 'Matemática · Faísca · Intermediário' },
            { libraryId: AVANCADO, title: 'Matemática · Faísca · Avançado' },
            { libraryId: EXPLORADOR, title: 'Matemática · Explorador · Básico' },
            { libraryId: FINANCAS_BASICO, title: 'Educação financeira · Faísca · Básico' },
            {
              libraryId: FINANCAS_INTERMEDIARIO,
              title: 'Educação financeira · Faísca · Intermediário',
            },
            {
              libraryId: EXPLORADOR_INTERMEDIARIO,
              title: 'Matemática · Explorador · Intermediário',
            },
            { libraryId: EXPLORADOR_AVANCADO, title: 'Matemática · Explorador · Avançado' },
          ],
          attempts: feitas,
          rodadas: new Map(agora && quantas ? [[agora.item.activityId, 1]] : []),
        }}
      />
    )
  }
  if (!data.content) return <p role="alert">Jogo inexistente.</p>
  const mechanic = faiscaGameMechanic(data.content)
  if (!mechanic) return <p role="alert">Não é um jogo.</p>
  return (
    <FaiscaTelaDeJogo cores={faiscaJogoNaTrilha(data.content.title, mechanic).cores}>
      <FaiscaJogoAbertura
        content={data.content}
        mechanic={mechanic}
        withdrawn={false}
        message={null}
        acao={{ kind: 'start', busy: false, onStart: () => {} }}
        back={{ label: MAPA.label, onExit: () => (location.hash = 'saiu') }}
      />
    </FaiscaTelaDeJogo>
  )
}

const CORES_DO_SIMULADO = {
  '--fg-ilha': '#1b5cf3',
  '--fg-ilha-escura': '#1343b8',
  '--fg-ilha-clara': '#dde7fb',
  '--fg-ilha-linha': '#a9c0f0',
} as CSSProperties
const JOGOS_DO_EXPLORADOR = Object.fromEntries(
  Array.from({ length: 32 }, (_, i) => [i + 1, `#jogo-${String(i + 1).padStart(2, '0')}`]),
)
const JOGOS_DO_CONSTRUTOR = Object.fromEntries(
  Array.from({ length: 25 }, (_, i) => [i + 1, `#jogo-${String(i + 1).padStart(2, '0')}`]),
)

/**
 * O desenho e a fala do item c na prévia: ficam no navegador (um link `blob:`), com a chave que a
 * rota do Kids daria.
 */
function midiaDaPrevia(view: ActivityPlayerView): MidiaDaExplicacao {
  const pasta = (stepId: string) =>
    `creations/${view.attempt.profileId}/simulado/${view.attempt.id}/${stepId}`
  const links = new Map<string, string>()
  const guardar = (chave: string, blob: Blob) => {
    const url = URL.createObjectURL(blob)
    links.set(chave, url)
    return url
  }
  return {
    enviarDesenho: async (stepId, png) => ({
      ref: { key: `${pasta(stepId)}/desenho.png`, width: 640, height: 400, bytes: png.size || 1 },
      url: guardar(`${stepId}:desenho`, png),
    }),
    enviarFala: async (stepId, audio, segundos) => ({
      ref: {
        key: `${pasta(stepId)}/fala.webm`,
        seconds: Math.min(60, Math.max(0.8, segundos)),
        bytes: audio.size || 1,
      },
      url: guardar(`${stepId}:fala`, audio),
    }),
    linkDoDesenho: async (stepId) => links.get(`${stepId}:desenho`) ?? '',
    linkDaFala: async (stepId) => links.get(`${stepId}:fala`) ?? '',
  }
}

/** O plano da prova do Arquiteto e do Visionário na prévia: só na memória da página. */
function planoDaPrevia(attemptId: string) {
  let atual = {
    attemptId,
    strategy: 'two_passes' as 'order' | 'two_passes',
    goalMinutes: 38 as (typeof ASSESSMENT_PLAN_GOALS)[number],
    shareProcess: false,
    shareLevel: null as 'done' | 'scores' | 'process' | null,
    todaySections: null as 1 | 2 | null,
    calculator: null as 'on' | 'off' | null,
    updatedAt: new Date().toISOString(),
  }
  return {
    ler: async () => atual,
    gravar: async (input: Partial<Omit<typeof atual, 'attemptId' | 'updatedAt'>>) => {
      atual = { ...atual, ...input, updatedAt: new Date().toISOString() }
      return atual
    },
  }
}

/**
 * O Simulado do Explorador (`?simulado=mirim-1-fase-1`) e o do Construtor
 * (`?simulado=construtor/mirim-2-fase-1`, `construtor/exemplo`, …, na casca do Construtor): a
 * tentativa em memória do servidor da prévia. `&entregue=1` abre no resultado; `&tela=ficha`
 * mostra a ficha; `&pular=1` abre já na questão (como vindo da ficha). O do Inventor:
 * `?simulado=inventor/obmep-1-fase-1`, `inventor/exemplo`, …; `&fala=1` liga o Falar do item c. O
 * do Arquiteto: `?simulado=arquiteto/exemplo`, `arquiteto/exemplo-canguru`, `arquiteto/obmep-2-fase-1`,
 * …, com o plano da prova guardado só na memória da página. O do Visionário:
 * `?simulado=visionario/exemplo` (com a 2ª fase em itens), `visionario/exemplo-objetiva` (com o
 * plano do dia), `visionario/obmep-3-fase-1`, …, na casca do Arquiteto no modo Visionário. O do
 * Realizador: `?simulado=realizador/exemplo` (e `realizador/exemplo-olimpica`, `realizador/intermediaria`
 * …), com o plano na memória da página e sem os links do resumo (só a frase de "Só você"). O
 * "Treinar" vai a
 * `#jogo-NN` e o "Sair" a `#saiu`.
 */
function SimuladoPreview() {
  const params = new URLSearchParams(location.search)
  const [view, setView] = useState<ActivityPlayerView | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  useEffect(() => {
    fetch(`/__preview/simulado${location.search}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(await response.text())
        return response.json()
      })
      .then(setView)
      .catch((failure) => setErro(String(failure)))
  }, [])
  const midia = useMemo(() => (view ? midiaDaPrevia(view) : undefined), [view])
  const plano = useMemo(() => (view ? planoDaPrevia(view.attempt.id) : undefined), [view])
  if (erro) return <p role="alert">{erro}</p>
  if (!view) return <p>Preparando o simulado…</p>
  const sair = () => {
    location.hash = 'saiu'
  }
  const prova = params.get('simulado') ?? ''
  const faixa = prova.startsWith('construtor/')
    ? 'construtor'
    : prova.startsWith('inventor/')
      ? 'inventor'
      : prova.startsWith('arquiteto/')
        ? 'arquiteto'
        : prova.startsWith('visionario/')
          ? 'visionario'
          : prova.startsWith('realizador/')
            ? 'realizador'
            : 'explorador'
  const tela =
    params.get('tela') === 'ficha' ? (
      <AberturaDoSimulado
        faixa={faixa}
        content={view.content}
        acao={{
          rotulo: 'Começar',
          onClick: () => {
            params.delete('tela')
            params.set('pular', '1')
            location.search = params.toString()
          },
        }}
        onSair={sair}
      />
    ) : (
      <SimuladoDoExplorador
        faixa={faixa}
        initial={view}
        api={api}
        onSair={sair}
        pularAbertura={params.has('pular')}
        treinos={async () => (faixa === 'explorador' ? JOGOS_DO_EXPLORADOR : JOGOS_DO_CONSTRUTOR)}
        midia={
          faixa === 'inventor' ||
          faixa === 'arquiteto' ||
          faixa === 'visionario' ||
          faixa === 'realizador'
            ? midia
            : undefined
        }
        plano={
          faixa === 'arquiteto' || faixa === 'visionario' || faixa === 'realizador'
            ? plano
            : undefined
        }
        enderecoDoResumo={faixa === 'realizador' ? '#resumo' : undefined}
        gravarFala={params.has('fala')}
        abrirTreino={(href) => {
          location.hash = href
        }}
      />
    )
  // O Construtor e o Inventor desenham o chão e a barra de borda a borda (como a tela do Kids).
  if (faixa !== 'explorador')
    return (
      <div className="flex min-h-dvh w-full" style={{ background: '#e9eef6' }}>
        {tela}
      </div>
    )
  return <FaiscaTelaDeJogo cores={CORES_DO_SIMULADO}>{tela}</FaiscaTelaDeJogo>
}

/** Ensaio local: usa o player e o CSS reais. Nenhuma chamada ao ambiente publicado. */
function Preview() {
  if (new URLSearchParams(location.search).has('simulado')) return <SimuladoPreview />
  const tela = new URLSearchParams(location.search).get('tela')
  if (tela === 'abertura' || tela === 'trilha') return <FaiscaTela tela={tela} />
  if (tela)
    return (
      <Frame>
        <FaiscaTela tela={tela} />
      </Frame>
    )
  return <PlayerPreview />
}

function Frame({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4 sm:p-8">{children}</main>
}

function PlayerPreview() {
  const [initial, setInitial] = useState<ActivityPlayerView | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    fetch(`/__preview/initial${location.search}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Não deu para abrir o modelo.')
        return response.json()
      })
      .then(setInitial)
      .catch((failure) => setError(String(failure)))
  }, [])
  if (!initial && !error) return <p>Preparando a atividade…</p>
  // Os jogos da Faísca abrem na tela de jogo, como na tentativa do Kids.
  const mechanic = initial ? faiscaGameMechanic(initial.content) : null
  if (initial && mechanic) {
    const tela = faiscaTelaDoJogo(initial, mechanic, {
      back: MAPA,
      onExit: () => {
        location.hash = 'saiu'
      },
    })
    return (
      <FaiscaTelaDeJogo cores={tela.cores}>
        <ActivityPlayer
          key={initial.attempt.id}
          initial={initial}
          api={api}
          workspace={unused}
          playStage={unused}
          onRestarted={() => location.reload()}
          game={tela.game}
        />
      </FaiscaTelaDeJogo>
    )
  }
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-4 sm:p-8">
      <header className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <img
          src="/marca/sistema-zero-kids-horizontal-fundo-claro.svg"
          alt="Sistema Zero Kids"
          width={156}
          height={50}
        />
        <span className="text-sm font-semibold text-muted-foreground">Atividades</span>
      </header>
      {error ? (
        <p role="alert">{error}</p>
      ) : initial ? (
        <ActivityPlayer
          key={initial.attempt.id}
          initial={initial}
          api={api}
          workspace={unused}
          playStage={unused}
          onRestarted={() => location.reload()}
        />
      ) : (
        <p>Preparando a atividade…</p>
      )}
    </main>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('A raiz da prévia não foi encontrada.')
createRoot(root).render(<Preview />)
