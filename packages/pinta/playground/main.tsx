import { AgeBandSchema } from '@sistemazero/core/age-bands'
import { usePlaygroundCreatorPresentation } from '../../ui/playground/creator-presentation'
/**
 * Playground de DEV do Pinta (QA em browser real sem subir o kids inteiro):
 * monta o <PintaApp> com um adapter de demonstração — a ponte "Usar no
 * Estúdio" loga o payload no console e devolve sucesso.
 *
 * `?host=1` liga um chrome de HOST de mentira (07/09/2026): o botão de esconder
 * o menu (alterna o estado local) e o selo "Guardado na sua conta" percorrendo
 * os estados a cada 4 s, começando pelo REPOUSO (selo nulo: a galeria mostra a
 * pílula da conta). Desde 11/09 também a seta "← Criar" da galeria (loga no
 * console em vez de navegar) e a conta ligada. É como se vê, sem o kids, o que
 * o Pinta desenha na barra do editor e no cabeçalho da galeria. Sem o parâmetro
 * nada muda.
 */

import {
  createPintaPersistence,
  PintaApp,
  type PintaHostChrome,
  PintaHostChromeProvider,
  type PintaHostChromeStatus,
  type PintaInitialCanvas,
  type PintaTaskSession,
  setPintaStorageNamespace,
} from '@sistemazero/pinta'
import type { EditorFrameInfo } from '@sistemazero/ui/editor-frame'
import { type JSX, StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createVectorBackgroundAsset } from '../src/core/projectConfig'
import { makeEllipse, makeRect, makeStar } from '../src/vector/shapes'
import './styles.css'

// Banco isolado para a homologação, sem misturar seus desenhos com o playground habitual.
setPintaStorageNamespace(
  new URLSearchParams(window.location.search).get('namespace')?.trim() || 'playground',
)

const root = document.getElementById('root')
if (!root) throw new Error('#root não encontrado')

const DEMO_STATUSES: Array<PintaHostChromeStatus | null> = [
  null,
  { tone: 'muted', icon: 'upload', label: 'Guardando…', text: 'Guardando na sua conta…' },
  { tone: 'ok', icon: 'cloud', label: 'Guardado na sua conta', text: 'Guardado na sua conta' },
  {
    tone: 'warn',
    icon: 'offline',
    label: 'Sem internet agora',
    text: 'Sem internet agora. Vou guardar na sua conta quando voltar.',
  },
  {
    tone: 'danger',
    icon: 'alert',
    label: 'Não consegui guardar',
    text: 'Não consegui guardar na sua conta.',
  },
]

// Fora do componente: identidade estável, como a do host de verdade (`useHostChrome`).
const DEMO_BACK: PintaHostChrome['back'] = {
  label: 'Voltar para Criar',
  href: '#criar',
  onNavigate: () => console.log('[playground] voltar para Criar'),
}
const DEMO_ACCOUNT: PintaHostChrome['account'] = { label: 'Guardado na sua conta' }

function DemoHostChrome({ children }: { children: JSX.Element }): JSX.Element {
  const [hidden, setHidden] = useState(false)
  const [step, setStep] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % DEMO_STATUSES.length), 4000)
    return () => window.clearInterval(id)
  }, [])
  const chrome: PintaHostChrome = {
    menu: {
      hidden,
      label: hidden ? 'Mostrar menu' : 'Esconder menu',
      onToggle: () => setHidden((h) => !h),
    },
    status: DEMO_STATUSES[step] ?? null,
    back: DEMO_BACK,
    account: DEMO_ACCOUNT,
  }
  return <PintaHostChromeProvider value={chrome}>{children}</PintaHostChromeProvider>
}

const hostDemo = new URLSearchParams(window.location.search).get('host') === '1'

/**
 * `?familia=1` (17/12/2026): a MOLDURA do Família, como a conta adulta a vê. Embrulha o app num
 * chrome com `frame` (as quatro ferramentas de `familia/src/lib/criar.ts`), a seta "Voltar para
 * Criar" (loga em vez de navegar), a conta ligada, e marca `data-sz-system="familia"` no `<html>`
 * (os papéis `--sz-familia-*` do `system-familia.css`). Sem `?desenho=`, semeia o desenho
 * `FAMILIA_DEMO_ID` (um cenário vetorial com três formas) e abre o EDITOR direto nele.
 */
const familiaDemo = new URLSearchParams(window.location.search).get('familia') === '1'
const FAMILIA_DEMO_ID = '0f4a1e2c-5b7d-4c8e-9a10-f00d00000001'
const FAMILIA_FRAME: EditorFrameInfo = {
  tool: 'pinta',
  tools: [
    {
      key: 'pensa',
      nome: 'Pensa',
      descricao: 'Ideias e planos',
      href: '/pensa',
      colecao: 'Meus planos',
      acao: { nome: 'Montar plano de jogo', icone: 'plano' },
    },
    {
      key: 'pinta',
      nome: 'Pinta',
      descricao: 'Desenhos',
      href: '/pinta',
      colecao: 'Meus desenhos',
      acao: { nome: 'Ver desenho', icone: 'olho' },
    },
    {
      key: 'molda',
      nome: 'Molda',
      descricao: 'Modelos 3D',
      href: '/molda',
      colecao: 'Meus modelos',
      acao: { nome: 'Ver modelo', icone: 'olho' },
    },
    {
      key: 'estudio',
      nome: 'Estúdio',
      descricao: 'Jogos',
      href: '/estudio',
      colecao: 'Meus jogos',
      acao: { nome: 'Testar jogo', icone: 'jogar' },
    },
  ],
  onNavigate: (href) => console.log('[playground] trocar de ferramenta →', href),
}
const FAMILIA_CHROME: PintaHostChrome = {
  menu: null,
  status: null,
  back: {
    label: 'Voltar para Criar',
    href: '/criar',
    onNavigate: () => console.log('[playground] voltar para Criar'),
  },
  account: DEMO_ACCOUNT,
  frame: FAMILIA_FRAME,
}

/** O desenho de demonstração da moldura: semeado uma vez no banco do playground. */
async function seedFamiliaDemo(): Promise<void> {
  const persistence = createPintaPersistence()
  if (await persistence.loadAssetById(FAMILIA_DEMO_ID)) return
  const style = (fill: string) => ({
    fill,
    stroke: { color: '#1d2b53', width: 3 },
    opacity: 1,
  })
  const asset = {
    ...createVectorBackgroundAsset({ name: 'quarto-da-ana', width: 480, height: 360 }),
    id: FAMILIA_DEMO_ID,
    shapes: [
      makeRect({ x: 0, y: 250 }, { x: 480, y: 360 }, style('#ffccaa'), 0),
      makeEllipse({ x: 300, y: 40 }, { x: 400, y: 140 }, style('#ffec27')),
      makeStar({ x: 80, y: 120 }, { x: 200, y: 240 }, 5, style('#ff77a8')),
    ],
  }
  await persistence.persistAsset(asset)
}

/**
 * `?missao=1` monta uma missão de demonstração (o que o Kids recebe no handoff do
 * Pensa), para ver o painel — e o "Voltar ao plano" — no navegador sem banco.
 * `onReturnToPlan` só loga: aqui não há para onde navegar.
 *
 * `?missao=falha` faz a volta rejeitar, para conferir que nada navega e o recado
 * aparece no painel.
 */
const taskDemo = new URLSearchParams(window.location.search).get('missao')
const DEMO_TASK: PintaTaskSession = {
  project: { id: '10000000-0000-4000-8000-000000000001', name: 'Bosque encantado' },
  mission: {
    id: '10000000-0000-4000-8000-000000000002',
    contentRevision: 1,
    stageId: '10000000-0000-4000-8000-000000000003',
    position: 0,
    title: 'Desenhe a heroína',
    objective: 'Crie a personagem que o jogador controla.',
    kind: 'asset',
    destination: 'pinta',
    requirementIds: ['10000000-0000-4000-8000-000000000004'],
    dependencyIds: [],
    assetSlotIds: ['10000000-0000-4000-8000-000000000005'],
    rules: [{ id: 'appearance', text: 'Ela é pequena, ágil e tem uma capa roxa.' }],
    checks: [
      {
        id: 'silhouette',
        action: 'Veja a personagem no tamanho do jogo.',
        expected: 'Dá para reconhecer sua silhueta.',
      },
    ],
  },
  progress: {
    missionId: '10000000-0000-4000-8000-000000000002',
    progressRevision: 0,
    status: 'in_progress',
    validity: 'current',
    assigneeProfileId: null,
    completedByProfileId: null,
    deliveries: [],
    verification: null,
    resumeNote: null,
    startedAt: null,
    completedAt: null,
  },
  assetSlots: [
    {
      id: '10000000-0000-4000-8000-000000000005',
      name: 'Heroína',
      kind: 'sprite',
      description: 'A personagem de capa roxa.',
      source: 'create',
      existing: null,
    },
  ],
  references: [],
  blockedReason: null,
  collapsed: false,
  onCollapsedChange() {},
  async onComplete() {
    console.log('[playground] conferir missão')
  },
  async onReopen() {
    console.log('[playground] reabrir missão')
  },
  async onNextMission() {
    console.log('[playground] continuar caminho')
  },
  nextMissionLabel: 'Voltar ao plano',
  onNeedHelp() {
    console.log('[playground] abrir ajuda')
  },
  async onBindCreation(input) {
    console.log('[playground] ligar criação', input)
  },
  async onSaveNote(note) {
    console.log('[playground] guardar nota', note)
  },
  onReturnToPlan: () => {
    if (taskDemo === 'falha') throw new Error('Falha de mentira do playground.')
    console.log('[playground] onReturnToPlan → /pensa?plano=plano-demo')
  },
}

function PintaDemo() {
  const { presentation, controls } = usePlaygroundCreatorPresentation(
    'pinta',
    AgeBandSchema.catch(familiaDemo ? 'realizador' : 'faisca').parse(
      new URLSearchParams(location.search).get('faixa'),
    ),
  )
  const [collapsed, setCollapsed] = useState(false)
  return (
    <PintaApp
      adapter={{
        presentation,
        presentationControls: controls,
        theme:
          new URLSearchParams(window.location.search).get('theme') === 'dark' ? 'dark' : 'light',
        sendToStudio: async (asset) => {
          console.log('[playground] sendToStudio', {
            id: asset.id,
            name: asset.name,
            width: asset.width,
            height: asset.height,
            dataUrlChars: asset.dataUrl.length,
            // Mapa: a grade DEVE trazer as camadas da frente (nada some por aqui).
            grid: asset.tilemap?.grid,
          })
          return { ok: true }
        },
        sendGameToStudio: async (asset) => {
          console.log('[playground] sendGameToStudio', {
            name: asset.name,
            hasTilemap: Boolean(asset.tilemap),
            hasFront: Boolean(asset.tilemapFront),
            grid: asset.tilemap?.grid,
            frontGrid: asset.tilemapFront?.grid,
          })
          return { ok: true }
        },
        // Reenvio automático ao salvar: no app de verdade o host só atualiza o
        // que JÁ está na biblioteca do Estúdio; aqui devolve sempre "atualizei"
        // para dar como ver o aviso no cabeçalho.
        resyncToStudio: async (asset) => {
          console.log('[playground] resyncToStudio', {
            id: asset.id,
            name: asset.name,
            dataUrlChars: asset.dataUrl.length,
          })
          return { updated: true }
        },
        // Tela com molde (o Arquipélago): `?tela=<JSON>` com o `PintaInitialCanvas` que o host manda.
        ...(new URLSearchParams(window.location.search).get('tela')
          ? {
              initialCanvas: JSON.parse(
                new URLSearchParams(window.location.search).get('tela') ?? '{}',
              ) as PintaInitialCanvas,
            }
          : {}),
        // Deep link do botão "Editar" do Estúdio: `?desenho=<id>`. Com `?familia=1` e sem ele,
        // abre o desenho de demonstração da moldura.
        ...(new URLSearchParams(window.location.search).get('desenho')
          ? { initialAssetId: new URLSearchParams(window.location.search).get('desenho') ?? '' }
          : familiaDemo
            ? { initialAssetId: FAMILIA_DEMO_ID }
            : {}),
        onOpenStudio: () => console.log('[playground] onOpenStudio'),
        ...(taskDemo
          ? { taskSession: { ...DEMO_TASK, collapsed, onCollapsedChange: setCollapsed } }
          : {}),
      }}
    />
  )
}

const app = <PintaDemo />

function mount(): void {
  if (!root) return
  createRoot(root).render(
    <StrictMode>
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        {familiaDemo ? (
          <PintaHostChromeProvider value={FAMILIA_CHROME}>{app}</PintaHostChromeProvider>
        ) : hostDemo ? (
          <DemoHostChrome>{app}</DemoHostChrome>
        ) : (
          app
        )}
      </div>
    </StrictMode>,
  )
}

if (familiaDemo) {
  document.documentElement.dataset.szSystem = 'familia'
  seedFamiliaDemo()
    .catch((error) => console.warn('[playground] desenho da moldura não semeado', error))
    .finally(mount)
} else {
  mount()
}
