import { AgeBandSchema } from '@sistemazero/core/age-bands'
import {
  PensaAdultApp,
  PensaApp,
  PensaBoardApp,
  type PensaHostAdapter,
  PensaHostChromeProvider,
} from '@sistemazero/pensa'
import {
  CreatorPresentationActionsProvider,
  CreatorPresentationProvider,
} from '@sistemazero/ui/creator-presentation'
import { StrictMode, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { usePlaygroundCreatorPresentation } from '../../ui/playground/creator-presentation'
import { createBoardPlaygroundTransport } from './board-server'
import { createProjectServer, type PlaygroundScene } from './project-server'
import './styles.css'

const params = new URLSearchParams(location.search)
const scene = (params.get('cena') ?? (params.has('vazio') ? 'vazio' : 'projeto')) as PlaygroundScene
const adult = params.has('adulto') || params.has('familia')
/** `?familia=1`: o quadro do Pensa do Família (`PensaAdultApp`, 17/12/2026), guardado no localStorage. */
const familia = params.has('familia')
const PROJECT_SCENES: PlaygroundScene[] = [
  'organizando',
  'pergunta',
  'proposta',
  'projeto',
  'mudanca',
  'pronto',
  'esperando',
  'tropeco',
  'ideias',
  'pausado',
  'suporte',
]

/**
 * "Meus desenhos" no playground (`?faixa=faisca`): dois desenhos do Pinta de mentira, pintados num
 * canvas na hora (PNG, como a miniatura que o host manda). `?desenhos=0` mostra a lista vazia.
 */
const PLAYGROUND_DRAWINGS = [
  { id: 'pg-sol', name: 'Sol sorridente', color: '#f5b700' },
  { id: 'pg-barco', name: 'Meu barco', color: '#2f80ed' },
]
function playgroundDrawing(color: string): string {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(64, 64, 40, 0, Math.PI * 2)
  ctx.fill()
  return canvas.toDataURL('image/png')
}
const playgroundPintaDrawings: NonNullable<PensaHostAdapter['pintaDrawings']> = {
  list: async () =>
    params.get('desenhos') === '0'
      ? []
      : PLAYGROUND_DRAWINGS.map((drawing) => ({
          id: drawing.id,
          name: drawing.name,
          thumb: playgroundDrawing(drawing.color),
        })),
  image: async (id) => {
    const drawing = PLAYGROUND_DRAWINGS.find((item) => item.id === id)
    if (!drawing) throw new Error('Desenho não encontrado')
    return playgroundDrawing(drawing.color)
  },
}

/**
 * O playground do Pensa: o `<PensaApp>` com um servidor em memória e, no computador, uma barra
 * lateral do tamanho da do host (250px) para a largura bater com a do app de verdade.
 * `?cena=` escolhe o quadro do Canvas; `?adulto=1` liga a audiência adulta; `?shell=0` tira a
 * barra lateral. As imagens do Zappy vêm de `community-kids/public` (o `publicDir` do Vite).
 */
function FakeIcon({ d }: { d: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}

function Playground() {
  const [notice, setNotice] = useState('')
  const band = AgeBandSchema.safeParse(params.get('faixa'))
  const { presentation, controls } = usePlaygroundCreatorPresentation(
    'pensa',
    band.success ? band.data : null,
  )
  const transport = useMemo(
    () =>
      familia
        ? createBoardPlaygroundTransport('familia')
        : params.has('faixa')
          ? createBoardPlaygroundTransport(params.get('faixa') ?? 'unknown')
          : createProjectServer({ scene }),
    [],
  )
  const adapter = useMemo<PensaHostAdapter>(
    () => ({
      transport,
      viewerId: 'playground',
      mode: adult ? 'adult' : 'kids',
      theme: params.get('theme') === 'dark' ? 'dark' : 'light',
      readOnly: scene === 'suporte',
      // O "Falar" e o "Ouvir" são do host (member-shell); aqui só a forma deles, com a mesma
      // estrutura (`div[data-sz-voice-input] > div > button` e o botão com o alto-falante).
      renderVoiceInput: adult
        ? undefined
        : ({ disabled }) => (
            <div data-sz-voice-input="">
              <div className="playground-fake-voice">
                <button type="button" aria-label="Falar em vez de escrever" disabled={disabled}>
                  <FakeIcon d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />
                  Falar
                </button>
              </div>
              <p aria-live="polite" />
            </div>
          ),
      renderPlatformListen: adult
        ? undefined
        : ({ textos, rotulo }) => (
            <button
              type="button"
              className="sz-zappy-ouvir"
              aria-label={rotulo}
              onClick={() => {
                speechSynthesis.cancel()
                speechSynthesis.speak(new SpeechSynthesisUtterance(textos.join(' ')))
              }}
            >
              <FakeIcon d="M11 5 6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
              Ouvir
            </button>
          ),
      onOpenStudio: async () => {
        setNotice('A ideia abre no Estúdio no aplicativo completo.')
      },
      // `?estudio=1`: todas as ideias já viraram projeto (o selo "No Estúdio").
      ideasInStudio: params.get('estudio') === '1' ? async (ids) => ids : undefined,
      mascotImages: adult
        ? undefined
        : {
            happy: '/zappy/happy.webp',
            thinking: '/zappy/thinking.webp',
            celebrating: '/zappy/celebrating.webp',
            sleeping: '/zappy/sleeping.webp',
            speaking: '/zappy/speaking.webp',
          },
      onOpenMission: (mission) =>
        setNotice(
          `A missão abre no ${mission.destination === 'studio' ? 'Estúdio' : mission.destination === 'pinta' ? 'Pinta' : 'Molda'} no aplicativo completo.`,
        ),
      onOpenGame: () => setNotice('O jogo abre no Estúdio no aplicativo completo.'),
      pintaDrawings: adult ? undefined : playgroundPintaDrawings,
    }),
    [transport],
  )
  const initialProjectId = PROJECT_SCENES.includes(scene)
    ? ['organizando', 'pergunta', 'proposta', 'tropeco'].includes(scene)
      ? '20000000-0000-4000-8000-000000000001'
      : '10000000-0000-4000-8000-000000000001'
    : params.get('plano')
  return (
    <PensaHostChromeProvider
      value={{
        menu: null,
        back: {
          href: '#',
          label: 'Voltar para Criar',
          onNavigate: () => setNotice('Você está no playground do Pensa.'),
        },
      }}
    >
      <div className={params.get('shell') === '0' ? 'pg-frame' : 'pg-frame has-shell'}>
        <aside className="pg-shell" aria-label="Menu do host (simulado)">
          <strong>Sistema Zero Kids</strong>
          <span>Início</span>
          <span>Explorar</span>
          <span>Criar</span>
          <span className="pg-shell__sub">Meus jogos</span>
          <span className="pg-shell__sub">Estúdio</span>
          <span className="pg-shell__sub">Pinta</span>
          <span className="pg-shell__sub is-on">Pensa</span>
          <span className="pg-shell__sub">Molda</span>
          <span>Comunidade</span>
          <span>Meu espaço</span>
        </aside>
        <div className="pg-app">
          {familia ? (
            <PensaAdultApp adapter={adapter} />
          ) : params.has('faixa') ? (
            <CreatorPresentationProvider value={presentation}>
              <CreatorPresentationActionsProvider value={controls}>
                <PensaBoardApp
                  adapter={adapter}
                  presentation={presentation}
                  aiAllowed={band.success && !['faisca', 'explorador'].includes(band.data)}
                />
              </CreatorPresentationActionsProvider>
            </CreatorPresentationProvider>
          ) : (
            <PensaApp adapter={adapter} initialProjectId={initialProjectId} />
          )}
        </div>
      </div>
      <p role="status" className="pensa-playground-notice">
        {notice}
      </p>
    </PensaHostChromeProvider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Missing playground root')
createRoot(root).render(
  <StrictMode>
    <Playground />
  </StrictMode>,
)
