import { AGE_BAND_DEFAULT_CAPABILITIES } from '@sistemazero/core/age-bands'
import type {
  IDEMode,
  StudioMoldaLibraryAdapter,
  StudioPintaDrawingSummary,
  StudioPintaLibraryAdapter,
  StudioShareAdapter,
  StudioTaskSession,
  StudioTutorAdapter,
  StudioTutorHistoryMessage,
} from '@sistemazero/studio'
import { createLocalPersistenceAdapter } from '@sistemazero/studio/local-persistence'
import { savePersonalAsset, setPersonalAssetsNamespace } from '@sistemazero/studio/personal-assets'
import { createEmptyProject } from '@sistemazero/studio/project'
import { ProjectList } from '@sistemazero/studio/project-list'
import { PecasDoKids } from '@sistemazero/ui/kids'
import type { JSX } from 'react'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { usePlaygroundCreatorPresentation } from '../../ui/playground/creator-presentation'
import type { EditableStudioProject as Project } from '../src/core/editableProject'
import { studioEssentialPackage } from '../src/core/essentialPackages'
import { DemoFamiliaChrome, ensureFamiliaDemoProject, FAMILIA_DEMO } from './familiaFrameDemo'
import { DemoHostChrome, HOST_DEMO } from './hostChromeDemo'
import {
  E2E_AUTOSAVE_MS,
  PLAYGROUND_ALL_BLOCKS,
  PLAYGROUND_MULTIPLAYER_LAB,
  PLAYGROUND_MULTIPLAYER_ONLINE,
  PLAYGROUND_PEDAGOGICAL_BAND,
  PLAYGROUND_PREVIEW_SHELL_URL,
  PLAYGROUND_PRO_LOCAL,
} from './initialQuery'
import { DemoModalDialog, MODAL_DEMO } from './modalHarness'
import moldaDemoAssets from './moldaDemoAssets.json'
import { createPlaygroundMultiplayerOnline } from './multiplayerOnline'

/** Sem compilador do servidor: o que o navegador não monta recusa com o motivo. */
const PLAYGROUND_LOCAL_PRO_RUNTIME = {
  async build(): Promise<never> {
    throw new Error('Este playground não tem o compilador do servidor.')
  },
}

/** Sem a Ponte na faixa, o editor só tem os Blocos. */
const MODOS_DA_FAIXA: IDEMode[] | undefined =
  PLAYGROUND_PEDAGOGICAL_BAND &&
  !AGE_BAND_DEFAULT_CAPABILITIES[PLAYGROUND_PEDAGOGICAL_BAND].includes('bridge')
    ? ['blocks']
    : undefined

/** A sala online do ensaio no navegador (`?multiplayer-online`), só com o laboratório ligado. */
const PLAYGROUND_ONLINE = PLAYGROUND_MULTIPLAYER_ONLINE
  ? createPlaygroundMultiplayerOnline(PLAYGROUND_MULTIPLAYER_ONLINE)
  : undefined

// Só para os e2e da gravação de SAÍDA (`?autosave-ms=600000`): segura o autosave do editor
// (o debounce e o teto), para o spec provar a gravação de quando a página vai embora ou a aba
// fica escondida, e não a do debounce, que no WebKit chegava antes do reload em metade das
// rodadas. Lido uma vez, na carga, como o `?host=1`: a navegação da lista para o editor é por
// `pushState` e o parâmetro some da URL, mas não daqui. Sem o parâmetro, nada muda.
const StudioEditor = lazy(async () => {
  if (E2E_AUTOSAVE_MS > 0) {
    // Pelo caminho RELATIVO, como o `hostChromeDemo.tsx`: é o mesmo módulo que o editor usa.
    const { setAutosaveDelayForTests, setAutosaveMaxWaitForTests } = await import(
      '../src/persistence/service'
    )
    setAutosaveDelayForTests(E2E_AUTOSAVE_MS)
    setAutosaveMaxWaitForTests(E2E_AUTOSAVE_MS)
  }
  const module = await import('@sistemazero/studio/editor')
  return { default: module.StudioEditor }
})

// App do PLAYGROUND: simula o host que embarca o <Studio>, consumindo SOMENTE
// a API pública do package — prova de que a superfície é suficiente. A
// navegação lista ⇄ editor usa history.pushState direto (o package não tem
// router — quem roteia é o app consumidor); manter /editor/:id na URL preserva
// o comportamento de reload e os specs e2e.
//
// O host NÃO seta data-sz-theme no <html>: o tema é escopado pelo root do
// <Studio> — o toggle da Topbar muda SÓ a área do editor, provando o isolamento.
type View = { name: 'list' } | { name: 'editor'; projectId: string } | { name: 'dual' }

// A biblioteca "Meus desenhos" (alimentada pelo Pinta) só aparece com namespace
// de perfil. O playground liga um fixo para dar como testar aqui a ponte
// Pinta↔Estúdio (botão "Editar" + a sincronia do desenho salvo).
setPersonalAssetsNamespace('playground')

function parseViewFromLocation(): View {
  if (window.location.pathname === '/dual') return { name: 'dual' }
  const match = window.location.pathname.match(/^\/editor\/(.+)$/)
  return match?.[1] ? { name: 'editor', projectId: decodeURIComponent(match[1]) } : { name: 'list' }
}

type EditorState =
  | { status: 'loading' }
  | { status: 'ready'; project: Project }
  | { status: 'not-found' }

const tutorHistory = new Map<string, StudioTutorHistoryMessage[]>()

// "Trazer do Pinta" de DEMONSTRAÇÃO: uma galeria fixa (sem o Pinta real) para
// exercitar a modal (busca, selo "no projeto", erro de apagado). O `import`
// grava DE VERDADE na biblioteca pessoal — igual ao host real — para provar a
// mão-dupla: o desenho importado ganha o "✏️ editar desenho" em "No projeto".
const PINTA_DEMO_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
const PINTA_DEMO_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="4" fill="#38bdf8"/><circle cx="12" cy="12" r="6" fill="#fbbf24"/></svg>',
)}`
const pintaDrawingsDemo: StudioPintaDrawingSummary[] = [
  {
    id: 'pg-dragao',
    name: 'dragao-do-pinta',
    role: 'sprite',
    style: 'pixel',
    updatedAt: Date.now(),
    thumbDataUrl: PINTA_DEMO_PNG,
  },
  {
    id: 'pg-ceu',
    name: 'ceu-do-pinta',
    role: 'background',
    style: 'vector',
    updatedAt: Date.now() - 60_000,
    thumbDataUrl: PINTA_DEMO_SVG,
    projectName: 'jogo-demo',
  },
  // Personagens e um cenário a mais para a gaveta da Cena Viva parecer a do canvas.
  ...(
    [
      [
        'pg-gato',
        'gato-laranja',
        'sprite',
        '<circle cx="32" cy="36" r="20" fill="#f59e0b"/><path d="M14 22l6-14 8 10zM50 22l-6-14-8 10z" fill="#f59e0b"/><circle cx="25" cy="34" r="3" fill="#1b2547"/><circle cx="39" cy="34" r="3" fill="#1b2547"/>',
      ],
      [
        'pg-robo',
        'robo-do-leo',
        'sprite',
        '<rect x="14" y="18" width="36" height="34" rx="8" fill="#94a3b8"/><rect x="29" y="6" width="6" height="12" fill="#64748b"/><circle cx="25" cy="33" r="5" fill="#22d3ee"/><circle cx="39" cy="33" r="5" fill="#22d3ee"/>',
      ],
      [
        'pg-estrela',
        'estrela-azul',
        'sprite',
        '<path d="M32 6l7 16 17 2-13 11 4 17-15-9-15 9 4-17-13-11 17-2z" fill="#3b82f6"/>',
      ],
      [
        'pg-neve',
        'noite-de-neve',
        'background',
        '<rect width="64" height="64" fill="#1e3a8a"/><rect y="44" width="64" height="20" fill="#e0f2fe"/><circle cx="12" cy="12" r="2" fill="#fff"/><circle cx="40" cy="20" r="2" fill="#fff"/><circle cx="52" cy="8" r="2" fill="#fff"/>',
      ],
    ] as const
  ).map(([id, name, role, body], i) => ({
    id,
    name,
    role,
    updatedAt: Date.now() - (i + 3) * 60_000,
    thumbDataUrl: `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${body}</svg>`,
    )}`,
  })),
  {
    id: 'pg-mapa',
    name: 'mapa-sem-miniatura',
    role: 'tilemap',
    updatedAt: Date.now() - 120_000,
    thumbDataUrl: null,
  },
]
/**
 * "Trazer do Molda" com galeria fake: os três tipos (modelo .glb, textura .png, céu
 * .hdr), codificados de VERDADE pelo Molda (`moldaDemoAssets.json`, gerado das
 * fixtures dele) — é o que deixa provar no navegador o parse do GLTFLoader/HDRLoader
 * dentro do preview, sob a CSP. O import grava na biblioteca pessoal, como o host.
 */
const moldaLibraryDemo: StudioMoldaLibraryAdapter = {
  // O + da gaveta da Cena Viva: o host abriria o Molda numa aba nova.
  openEditor: () => console.info('[playground] abrir o Molda'),
  async list() {
    await new Promise((r) => setTimeout(r, 200))
    return [
      {
        id: 'md-model',
        name: moldaDemoAssets.model.name,
        kind: 'model',
        updatedAt: 3,
        thumbDataUrl: null,
      },
      {
        id: 'md-texture',
        name: moldaDemoAssets.texture.name,
        kind: 'texture',
        updatedAt: 2,
        thumbDataUrl: null,
      },
      {
        id: 'md-sky',
        name: moldaDemoAssets.sky.name,
        kind: 'sky',
        updatedAt: 1,
        thumbDataUrl: null,
      },
    ]
  },
  async import(creationId) {
    const entry =
      creationId === 'md-model'
        ? { ...moldaDemoAssets.model, kind: 'model3d' as const }
        : creationId === 'md-sky'
          ? { ...moldaDemoAssets.sky, kind: 'environment3d' as const }
          : creationId === 'md-texture'
            ? { ...moldaDemoAssets.texture, kind: 'image' as const }
            : null
    if (!entry) {
      return {
        ok: false,
        error: 'Essa criação não está mais na galeria do Molda.',
        code: 'not-found',
      }
    }
    const saved = await savePersonalAsset({
      id: creationId,
      name: entry.name,
      kind: entry.kind,
      origin: 'molda',
      dataUrl: entry.dataUrl,
      originalFileName: entry.fileName,
      ...('width' in entry ? { width: entry.width, height: entry.height } : {}),
    })
    if (!saved.ok) {
      return { ok: false, error: saved.error ?? 'Não consegui trazer essa criação agora.' }
    }
    return {
      ok: true,
      asset: {
        id: creationId,
        name: saved.name ?? entry.name,
        kind: entry.kind,
        dataUrl: entry.dataUrl,
        originalFileName: entry.fileName,
        ...('width' in entry ? { width: entry.width, height: entry.height } : {}),
        ...(saved.updatedAt !== undefined ? { libRevision: saved.updatedAt } : {}),
      },
    }
  },
}

const pintaLibraryDemo: StudioPintaLibraryAdapter = {
  // O + da gaveta da Cena Viva: o host abriria o Pinta numa aba nova.
  openEditor: () => console.info('[playground] abrir o Pinta'),
  async list() {
    await new Promise((r) => setTimeout(r, 300))
    return pintaDrawingsDemo
  },
  async import(drawingId) {
    const drawing = pintaDrawingsDemo.find((d) => d.id === drawingId)
    if (!drawing) {
      return {
        ok: false,
        error: 'Esse desenho não está mais na galeria do Pinta.',
        code: 'not-found',
      }
    }
    const dataUrl = drawing.thumbDataUrl ?? PINTA_DEMO_PNG
    const saved = await savePersonalAsset({ id: drawing.id, name: drawing.name, dataUrl })
    if (!saved.ok) {
      return { ok: false, error: saved.error ?? 'Não consegui trazer esse desenho agora.' }
    }
    return {
      ok: true,
      asset: { id: drawing.id, name: saved.name ?? drawing.name, dataUrl, width: 24, height: 24 },
    }
  },
}

/**
 * Adapter local do playground. Ele exercita a API pública completa do tutor sem
 * rede nem credenciais; autorização, quota e persistência real pertencem ao host.
 */
const tutorDemo: StudioTutorAdapter = {
  async loadHistory(projectId) {
    return { messages: tutorHistory.get(projectId) ?? [], nextCursor: null }
  },
  async deleteHistory(projectId) {
    tutorHistory.delete(projectId)
  },
  async ask(input) {
    const createdAt = new Date().toISOString()
    const response = {
      id: `zappy-demo-${input.clientMessageId}`,
      text: 'Abra a categoria HTML e procure o bloco de texto. Eu só mostro o caminho: seu projeto continua do jeitinho que está.',
      scope: 'block' as const,
      blockReferences: [
        {
          blockType: 'sz_html_text',
          name: 'texto',
          category: 'HTML',
          area: 'structure',
        },
      ],
      createdAt,
    }
    const current = tutorHistory.get(input.projectId) ?? []
    tutorHistory.set(input.projectId, [
      ...current,
      {
        id: input.clientMessageId,
        role: 'user',
        text: input.question,
        createdAt,
      },
      {
        id: response.id,
        role: 'assistant',
        text: response.text,
        response,
        createdAt,
      },
    ])
    // O playground não tem quota: sem saldo, o medidor simplesmente não aparece.
    return { response }
  },
  async feedback() {},
}

function EditorScreen({
  projectId,
  onExit,
  demoMission,
}: {
  projectId: string
  onExit: () => void
  demoMission: string | null
}): JSX.Element {
  const { presentation, controls } = usePlaygroundCreatorPresentation(
    'studio',
    PLAYGROUND_PEDAGOGICAL_BAND,
  )
  const adapter = useMemo(() => createLocalPersistenceAdapter(), [])
  const [state, setState] = useState<EditorState>({ status: 'loading' })
  const [guideCollapsed, setGuideCollapsed] = useState(false)
  const [guideVisible, setGuideVisible] = useState(Boolean(demoMission && demoMission !== 'adiada'))

  // Adapter de COMPARTILHAR de DEMONSTRAÇÃO: liga o botão "Compartilhar" na Topbar
  // e simula o servidor (a IA e o publish são mockados; o PRINT é capturado de
  // verdade no browser via captureCoverFromProject). No app real (community-kids),
  // o adapter chama /api/studio/describe e /api/studio/publish.
  const shareDemo = useMemo<StudioShareAdapter>(
    () => ({
      async generateDescription({ title }) {
        await new Promise((r) => setTimeout(r, 600))
        return `Um joguinho chamado "${title}", feito no Sistema Zero Studio. (Descrição de demonstração do playground.)`
      },
      async publish({ title, description, coverDataUrl }) {
        await new Promise((r) => setTimeout(r, 800))
        console.debug('[host] publish (demo)', {
          title,
          description,
          hasCover: Boolean(coverDataUrl),
        })
        return { muralUrl: '#mural-demo', playUrl: '#jogar-demo' }
      },
    }),
    [],
  )

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    // `?familia=1`: o projeto de demonstração da moldura nasce na primeira visita.
    ensureFamiliaDemoProject(adapter, projectId)
      .then(() => adapter.load(projectId))
      .then((project) => {
        if (cancelled) return
        setState(project ? { status: 'ready', project } : { status: 'not-found' })
      })
      .catch((err) => {
        // Sem o catch, uma falha no load deixava a tela "Carregando projeto…" presa
        // para sempre (a Promise rejeitada nunca chamava setState).
        if (cancelled) return
        console.error('[host] falha ao carregar projeto', err)
        setState({ status: 'not-found' })
      })
    return () => {
      cancelled = true
    }
  }, [adapter, projectId])

  useEffect(() => {
    if (state.status !== 'not-found') return
    const timer = setTimeout(() => onExit(), 1500)
    return () => clearTimeout(timer)
  }, [state.status, onExit])

  if (state.status === 'loading') {
    return (
      <div className="flex h-full items-center justify-center bg-sz-bg text-sm text-sz-fg-soft">
        Carregando projeto…
      </div>
    )
  }
  if (state.status === 'not-found') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 bg-sz-bg text-sz-fg-soft">
        <p className="text-sm">Projeto não encontrado. Voltando à lista…</p>
      </div>
    )
  }
  const isPro = state.project.kind === 'pro'
  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="flex h-full items-center justify-center bg-sz-bg text-sm text-sz-fg-soft"
        >
          Carregando editor…
        </div>
      }
    >
      <StudioEditor
        pedagogicalPresentation={PLAYGROUND_PEDAGOGICAL_BAND ? presentation : undefined}
        presentationControls={PLAYGROUND_PEDAGOGICAL_BAND ? controls : undefined}
        grantedBlockIds={
          PLAYGROUND_ALL_BLOCKS
            ? undefined
            : studioEssentialPackage(PLAYGROUND_PEDAGOGICAL_BAND)?.blocks
        }
        allowExtensions={
          PLAYGROUND_PEDAGOGICAL_BAND
            ? [studioEssentialPackage(PLAYGROUND_PEDAGOGICAL_BAND)!.extensionId]
            : undefined
        }
        initialProject={state.project}
        // Só os modos que a faixa libera, como o host (`studio-tier.ts`).
        allowedModes={MODOS_DA_FAIXA}
        onExit={onExit}
        previewShellUrl={PLAYGROUND_PREVIEW_SHELL_URL}
        // Liga o botão "Compartilhar" (publicar no Mural) com um adapter de demo.
        share={shareDemo}
        // O tutor é opt-in e só existe no editor completo; aulas não recebem esta prop.
        tutor={{ adapter: tutorDemo, cooldownMs: 0 }}
        // Playground = superfície do admin: mostra os EXEMPLOS prontos (escondidos
        // para clientes, pois podem estar desatualizados). Ver examples-visibility.ts.
        showExamples
        multiplayerLab={PLAYGROUND_MULTIPLAYER_LAB}
        proRuntime={PLAYGROUND_PRO_LOCAL ? PLAYGROUND_LOCAL_PRO_RUNTIME : undefined}
        multiplayerOnline={PLAYGROUND_ONLINE}
        // Experiência completa no playground (defaults embarcados: terminal/IA OFF).
        // Projeto profissional força terminal + allowedModes:['code'] via a flag.
        features={
          PLAYGROUND_PEDAGOGICAL_BAND
            ? {
                firstStepsTour: true,
                blockWords: true,
                faisca:
                  PLAYGROUND_PEDAGOGICAL_BAND === 'faisca' &&
                  state.project.installedExtensions.some(
                    (extension) => extension.id === 'cena-viva',
                  ),
                // Como o host (`member-shell/lib/cena-viva-band.ts`): o jeito do Explorador só num
                // projeto da Cena Viva.
                explorador:
                  PLAYGROUND_PEDAGOGICAL_BAND === 'explorador' &&
                  state.project.installedExtensions.some(
                    (extension) => extension.id === 'cena-viva',
                  ),
                // As janelas "Trazer do Pinta/Molda" por faixa, como o host liga.
                construtor:
                  PLAYGROUND_PEDAGOGICAL_BAND === 'construtor' ||
                  PLAYGROUND_PEDAGOGICAL_BAND === 'inventor',
                inventor: PLAYGROUND_PEDAGOGICAL_BAND === 'inventor',
                arquiteto:
                  PLAYGROUND_PEDAGOGICAL_BAND === 'arquiteto' ||
                  PLAYGROUND_PEDAGOGICAL_BAND === 'visionario' ||
                  PLAYGROUND_PEDAGOGICAL_BAND === 'realizador',
              }
            : isPro
              ? { professional: true }
              : { terminal: true }
        }
        // Host fake: loga o fluxo híbrido p/ validação manual (DevTools).
        onChange={(project) => console.debug('[host] onChange', project.id, project.updatedAt)}
        onSave={(project) => console.debug('[host] onSave', project.id)}
        onError={(error) => console.warn('[host] onError', error)}
        onModeChange={(mode) => console.debug('[host] onModeChange', mode)}
        onReady={() => console.debug('[host] onReady')}
        // Botão "Editar" nos desenhos do Pinta. No app de verdade abre
        // `/pinta?desenho=<id>` numa aba nova; aqui só loga (não há Pinta).
        onEditDrawing={(drawingId, tab) => {
          tab?.close()
          console.debug('[host] onEditDrawing', drawingId)
        }}
        // "Trazer do Pinta" com galeria fake (ver pintaLibraryDemo).
        pintaLibrary={pintaLibraryDemo}
        // "Trazer do Molda" com os três tipos codificados de verdade (ver moldaLibraryDemo).
        moldaLibrary={moldaLibraryDemo}
        // `?missao=1` liga o guia do Pensa; `?missao=falha` faz a conferência rejeitar, que é como
        // se vê o recado sobrevivendo ao guia recolhido.
        {...(guideVisible
          ? {
              taskSession: {
                ...taskSessionDemo,
                onComplete: async () => {
                  if (demoMission === 'falha') throw new Error('Falha de demonstração.')
                },
                collapsed: guideCollapsed,
                onCollapsedChange: setGuideCollapsed,
              },
            }
          : {})}
      />
      {demoMission === 'adiada' ? (
        <button
          type="button"
          className="fixed bottom-2 left-2 z-[2000] rounded bg-sz-bg p-2 text-sz-fg"
          onClick={() => setGuideVisible((visible) => !visible)}
        >
          {guideVisible ? 'Remover missão de demonstração' : 'Mostrar missão de demonstração'}
        </button>
      ) : null}
    </Suspense>
  )
}

/**
 * A missão funcional do Pensa (`?missao=1`) usa o mesmo painel das oficinas.
 * `?missao=adiada` permite anexar/remover a sessão no mesmo editor já aberto.
 * O host demonstra estado local; não envia progresso ao servidor.
 */
const taskSessionDemo: StudioTaskSession = {
  mission: {
    id: 'demo-mission',
    contentRevision: 1,
    stageId: 'demo-stage',
    position: 0,
    title: 'Fazer o herói pular',
    objective: 'O herói sobe quando o jogador aperta espaço e volta ao chão.',
    kind: 'feature',
    destination: 'studio',
    requirementIds: ['demo-rule'],
    dependencyIds: [],
    rules: [],
    checks: [
      {
        id: 'jump',
        action: 'Aperte espaço com o herói no chão.',
        expected: 'Ele sobe e volta ao chão sozinho.',
      },
    ],
  },
  progress: {
    missionId: 'demo-mission',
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
  project: { id: 'demo-plan', name: 'Corrida do Bolt' },
  assetSlots: [],
  references: [],
  blockedReason: null,
  collapsed: false,
  onCollapsedChange() {},
  nextMissionLabel: 'Continuar meu caminho',
  async onComplete() {},
  async onReopen() {},
  async onNextMission() {},
  onNeedHelp() {},
  onReturnToPlan() {},
  async onBindCreation() {},
  async onSaveNote() {},
}

/**
 * Prova do isolamento por instância: duas cópias do <Studio> lado a lado, com
 * temas diferentes, sem cross-talk de projeto/console/preview. Em /dual.
 */
function DualView(): JSX.Element {
  const [a] = useState(() => createEmptyProject('dual-a', 'Instância A'))
  const [b] = useState(() => createEmptyProject('dual-b', 'Instância B'))
  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="flex h-full items-center justify-center bg-sz-bg text-sm text-sz-fg-soft"
        >
          Carregando editores…
        </div>
      }
    >
      <div className="grid h-full grid-cols-2 gap-2 p-2" style={{ background: '#333' }}>
        <div className="h-full min-h-0 overflow-hidden rounded">
          <StudioEditor initialProject={a} theme="dark" />
        </div>
        <div className="h-full min-h-0 overflow-hidden rounded">
          <StudioEditor initialProject={b} theme="light" />
        </div>
      </div>
    </Suspense>
  )
}

export function App({
  demoMission,
  onExitBand,
}: {
  demoMission: string | null
  onExitBand?: () => void
}): JSX.Element {
  const [view, setView] = useState<View>(() => parseViewFromLocation())

  const navigate = (next: View) => {
    const url = next.name === 'editor' ? `/editor/${encodeURIComponent(next.projectId)}` : '/'
    window.history.pushState(null, '', url)
    setView(next)
  }

  useEffect(() => {
    const onPopState = () => setView(parseViewFromLocation())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  if (view.name === 'dual') {
    return <DualView />
  }
  // professional habilita o seletor de template profissional no "Novo projeto"
  // (o dev server do Vite já envia COOP/COEP, exigidos pelo WebContainer).
  const screen =
    view.name === 'editor' ? (
      <EditorScreen
        projectId={view.projectId}
        onExit={onExitBand ?? (() => navigate({ name: 'list' }))}
        demoMission={demoMission}
      />
    ) : (
      <ProjectList
        professional
        showExamples
        onOpenProject={(id) => navigate({ name: 'editor', projectId: id })}
      />
    )
  // `?host=1` liga o chrome de HOST de mentira (ver hostChromeDemo.tsx): UM Provider cobre
  // lista e editor, como o kids faz.
  // `?familia=1` liga a moldura do Família (ver familiaFrameDemo.tsx), com o chrome do host dela.
  const comHost = FAMILIA_DEMO ? (
    <DemoFamiliaChrome>{screen}</DemoFamiliaChrome>
  ) : HOST_DEMO ? (
    <DemoHostChrome>{screen}</DemoHostChrome>
  ) : (
    screen
  )
  // Com `?faixa=`, as peças do design system, como o community-kids liga.
  const daFaixa = PLAYGROUND_PEDAGOGICAL_BAND ? <PecasDoKids>{comHost}</PecasDoKids> : comHost
  return MODAL_DEMO && view.name === 'editor' ? (
    <DemoModalDialog>{daFaixa}</DemoModalDialog>
  ) : (
    daFaixa
  )
}
