import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  FaiscaJogoAbertura,
  FaiscaTrilhaBiblioteca,
  faiscaGameMechanic,
  faiscaJogoNaTrilha,
  faiscaTelaDoJogo,
  faiscaTrilhaDaBiblioteca,
} from '../../src/components/kids/faisca/faisca-jogos'

const MAPA = { href: '#mapa', label: 'Voltar ao mapa da trilha' }

/** A tela de jogo como a página da Faísca pinta: a cor clara da ilha de ponta a ponta. */
function TelaDeJogo({ cores, children }: { cores: CSSProperties; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-(--fg-ilha-clara)" style={cores}>
      <main className="mx-auto flex max-w-[73.25rem] flex-col gap-6 px-5 py-5 md:px-10 md:py-8 lg:px-16">
        {children}
      </main>
    </div>
  )
}

const api = createActivityPlayerApi('/__preview')
const unused = () => null

/** A abertura de um jogo (`?tela=abertura&jogo=N`) e a trilha da biblioteca (`?tela=trilha`). */
function FaiscaTela({ tela }: { tela: string }) {
  const [data, setData] = useState<{
    content: Parameters<typeof faiscaGameMechanic>[0]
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
    const feitas = paradas.slice(0, 3).map((parada, index) => ({
      attemptId: `9c000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      activityId: parada.item.activityId,
      libraryId: '9d000000-0000-4000-8000-000000000001',
      activityTitle: parada.item.title,
      state: index < 2 ? ('completed' as const) : ('paused' as const),
      sharedSessionId: null,
      updatedAt: new Date().toISOString(),
    }))
    return <FaiscaTrilhaBiblioteca paradas={paradas} attempts={feitas} href={() => '#'} />
  }
  const mechanic = faiscaGameMechanic(data.content)
  if (!mechanic) return <p role="alert">Não é um jogo.</p>
  return (
    <TelaDeJogo cores={faiscaJogoNaTrilha(data.content.title, mechanic).cores}>
      <FaiscaJogoAbertura
        content={data.content}
        mechanic={mechanic}
        withdrawn={false}
        message={null}
        acao={{ kind: 'start', busy: false, onStart: () => {} }}
        back={{ label: MAPA.label, onExit: () => (location.hash = 'saiu') }}
      />
    </TelaDeJogo>
  )
}

/** Ensaio local: usa o player e o CSS reais. Nenhuma chamada ao ambiente publicado. */
function Preview() {
  const tela = new URLSearchParams(location.search).get('tela')
  if (tela === 'abertura') return <FaiscaTela tela={tela} />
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
      <TelaDeJogo cores={tela.cores}>
        <ActivityPlayer
          key={initial.attempt.id}
          initial={initial}
          api={api}
          workspace={unused}
          playStage={unused}
          onRestarted={() => location.reload()}
          game={tela.game}
        />
      </TelaDeJogo>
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
