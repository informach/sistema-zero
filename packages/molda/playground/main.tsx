/**
 * Playground de DEV do Molda (QA em browser real sem subir o kids inteiro):
 * monta o <MoldaApp> com um adapter de demonstração. `window.__molda` expõe a
 * persistência, um contador de gravações, o palco e as prévias 3D abertas,
 * para o QA (Playwright, console).
 *
 * `?host=1` liga um chrome de HOST de mentira (11/09/2026, o mesmo dos playgrounds do Pinta, do
 * Estúdio e do Pensa): o botão de esconder o menu (alterna o estado local), a seta "Voltar para
 * Criar" da galeria (loga no console em vez de navegar), a conta ligada e o selo da nuvem
 * percorrendo os estados a cada 4 s, começando pelo REPOUSO. `?tema=escuro` monta no tema
 * escuro. Sem os parâmetros nada muda.
 *
 * `?familia=1` (17/12/2026) veste a moldura do Família: o chrome do host leva `frame` com as
 * quatro ferramentas (a mesma fonte de `familia/src/lib/criar.ts`), a seta "Voltar para Criar" e
 * a conta ligada, e o `<html>` ganha `data-sz-system="familia"`. `&modelo=1` abre direto a
 * oficina num modelo de demonstração ("casa-da-familia", o modelo pronto da casa, criado na
 * primeira vez).
 */

import { AgeBandSchema } from '@sistemazero/core/age-bands'
import {
  getDefaultMoldaPersistence,
  MoldaApp,
  type MoldaHostChrome,
  MoldaHostChromeProvider,
  type MoldaHostChromeStatus,
  type MoldaInitialModel,
  type MoldaPersistence,
  setMoldaStorageNamespace,
} from '@sistemazero/molda'
import type { EditorFrameInfo } from '@sistemazero/ui/editor-frame'
import { type JSX, StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { usePlaygroundCreatorPresentation } from '../../ui/playground/creator-presentation'
import { findTemplate } from '../src/templates/catalog'
import type { SkyPreviewLike } from '../src/viewport/SkyPreview'
import type { TexturePreviewLike } from '../src/viewport/TexturePreview'
import type { MoldaViewportLike } from '../src/viewport/types'
import './styles.css'
import { playgroundToolAccess } from './toolAccess'

setMoldaStorageNamespace('playground')

const root = document.getElementById('root')
if (!root) throw new Error('#root não encontrado')

const params = new URLSearchParams(window.location.search)
const initialAssetId = params.get('criacao')
// `?nivel=explorer|architect|god`: o portão por nível de jornada, como o kids calcula.
const toolAccess = playgroundToolAccess(params.get('nivel'))

const DEMO_STATUSES: Array<MoldaHostChromeStatus | null> = [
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
const DEMO_BACK: MoldaHostChrome['back'] = {
  label: 'Voltar para Criar',
  href: '#criar',
  onNavigate: () => console.log('[playground] voltar para Criar'),
}
const DEMO_ACCOUNT: MoldaHostChrome['account'] = { label: 'Guardado na sua conta' }

function DemoHostChrome({ children }: { children: JSX.Element }): JSX.Element {
  const [hidden, setHidden] = useState(false)
  const [step, setStep] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % DEMO_STATUSES.length), 4000)
    return () => window.clearInterval(id)
  }, [])
  const chrome: MoldaHostChrome = {
    menu: {
      hidden,
      label: hidden ? 'Mostrar menu' : 'Esconder menu',
      onToggle: () => setHidden((h) => !h),
    },
    status: DEMO_STATUSES[step] ?? null,
    back: DEMO_BACK,
    account: DEMO_ACCOUNT,
  }
  return <MoldaHostChromeProvider value={chrome}>{children}</MoldaHostChromeProvider>
}

// A moldura do Família: dados estáveis fora do componente, como os do host de verdade.
const FAMILIA_FRAME: EditorFrameInfo = {
  tool: 'molda',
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
  onNavigate: (href) => console.log('[playground] ir para', href),
}
const FAMILIA_CHROME: MoldaHostChrome = {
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

const familiaDemo = params.get('familia') === '1'
if (familiaDemo) document.documentElement.dataset.szSystem = 'familia'
const hostDemo = params.get('host') === '1'
const theme = params.get('tema') === 'escuro' ? 'dark' : 'light'

const persistence = getDefaultMoldaPersistence()
const debug = { saves: 0, lastSaved: null as string | null, errors: [] as string[] }
let skyPreview: SkyPreviewLike | null = null
let texturePreview: TexturePreviewLike | null = null

function property(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined
}
const tracked: MoldaPersistence = {
  ...persistence,
  async save(asset) {
    debug.saves += 1
    try {
      await persistence.save(asset)
      debug.lastSaved = asset.name
    } catch (error) {
      debug.errors.push(String(error))
      throw error
    }
  },
}

declare global {
  interface Window {
    __molda?: {
      persistence: MoldaPersistence
      debug: typeof debug
      viewport: MoldaViewportLike | null
      skyEnvironmentId(): string | null
      textureWrapping(): { wrapS: number; wrapT: number; repeatX: number; repeatY: number } | null
      inspectGlb(bytes: number[]): Promise<{ meshes: number; materials: number; mapped: number }>
    }
  }
}
window.__molda = {
  persistence: tracked,
  debug,
  viewport: null,
  skyEnvironmentId() {
    const environment = property(skyPreview, 'environment')
    const uuid = property(property(environment, 'texture'), 'uuid')
    return typeof uuid === 'string' ? uuid : null
  },
  textureWrapping() {
    const texture = property(texturePreview, 'texture')
    const wrapS = property(texture, 'wrapS')
    const wrapT = property(texture, 'wrapT')
    const repeatX = property(property(texture, 'repeat'), 'x')
    const repeatY = property(property(texture, 'repeat'), 'y')
    if (
      typeof wrapS !== 'number' ||
      typeof wrapT !== 'number' ||
      typeof repeatX !== 'number' ||
      typeof repeatY !== 'number'
    ) {
      return null
    }
    return { wrapS, wrapT, repeatX, repeatY }
  },
  async inspectGlb(bytes) {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
    return new Promise((resolve, reject) => {
      new GLTFLoader().parse(
        Uint8Array.from(bytes).buffer,
        '',
        (gltf) => {
          let meshes = 0
          let materials = 0
          let mapped = 0
          gltf.scene.traverse((object) => {
            if (!('isMesh' in object) || object.isMesh !== true || !('material' in object)) return
            meshes += 1
            const list = Array.isArray(object.material) ? object.material : [object.material]
            materials += list.length
            mapped += list.filter(
              (material) => material && 'map' in material && material.map,
            ).length
          })
          resolve({ meshes, materials, mapped })
        },
        reject,
      )
    })
  },
}

async function installPreviewTracking(): Promise<void> {
  // QA instrumentation must not pull every 3D workshop into the production entry chunk.
  if (!import.meta.env.DEV && import.meta.env.MODE !== 'e2e') return
  const [viewportModule, skyModule, textureModule] = await Promise.all([
    import('../src/viewport/factory'),
    import('../src/viewport/skyPreviewFactory'),
    import('../src/viewport/texturePreviewFactory'),
  ])
  viewportModule.setMoldaViewportFactory((canvas, callbacks, options) => {
    const viewport = viewportModule.defaultViewportFactory(canvas, callbacks, options)
    if (window.__molda) window.__molda.viewport = viewport
    return viewport
  })

  skyModule.setMoldaSkyPreviewFactory((canvas, options) => {
    try {
      skyPreview = skyModule.defaultSkyPreviewFactory(canvas, options)
    } catch (error) {
      debug.errors.push(String(error))
      throw error
    }
    return skyPreview
  })

  textureModule.setMoldaTexturePreviewFactory((canvas, options) => {
    try {
      texturePreview = textureModule.defaultTexturePreviewFactory(canvas, options)
    } catch (error) {
      debug.errors.push(String(error))
      throw error
    }
    return texturePreview
  })
}

/** `?familia=1&modelo=1`: o modelo de demonstração (a casa pronta), criado só na primeira vez. */
async function familiaModelId(): Promise<string | null> {
  if (!familiaDemo || params.get('modelo') !== '1') return null
  const name = 'casa-da-familia'
  const existing = (await tracked.loadAll()).find(
    (asset) => asset.kind === 'model' && asset.name === name,
  )
  if (existing) return existing.id
  const template = findTemplate('casa')
  if (!template) return null
  const stamp = Date.now()
  const asset = { ...template.build(), name, createdAt: stamp, updatedAt: stamp }
  await tracked.save(asset)
  return asset.id
}

function MoldaDemo({ openId }: { openId: string | null }) {
  const openTarget = openId ?? initialAssetId
  const { presentation, controls } = usePlaygroundCreatorPresentation(
    'molda',
    AgeBandSchema.catch('faisca').parse(params.get('faixa')),
  )
  return (
    <MoldaApp
      persistence={tracked}
      adapter={{
        ...(params.has('faixa')
          ? {
              presentation,
              presentationControls: controls,
            }
          : {}),
        theme,
        studioOwned: true,
        onOpenStudio: () => console.log('[playground] onOpenStudio'),
        // Deep link de teste: `?criacao=<id>` abre direto uma criação.
        ...(openTarget ? { initialAssetId: openTarget } : {}),
        // Molde do Arquipélago: `?caixa=<JSON>` com o `MoldaInitialModel` que o host manda.
        ...(params.get('caixa')
          ? { initialModel: JSON.parse(params.get('caixa') ?? '{}') as MoldaInitialModel }
          : {}),
        ...(toolAccess ? { toolAccess } : {}),
      }}
    />
  )
}
void Promise.all([installPreviewTracking(), familiaModelId()]).then(([, openId]) => {
  const app = <MoldaDemo openId={openId} />
  createRoot(root).render(
    <StrictMode>
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        {familiaDemo ? (
          <MoldaHostChromeProvider value={FAMILIA_CHROME}>{app}</MoldaHostChromeProvider>
        ) : hostDemo ? (
          <DemoHostChrome>{app}</DemoHostChrome>
        ) : (
          app
        )}
      </div>
    </StrictMode>,
  )
})
