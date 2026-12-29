import type { ProjectTree } from '../../../core/proProject'

/** A vista do painel lateral do Pro (o trilho da esquerda escolhe; redesenho de 11/2026). */
export type ProWorkspacePanel = 'files' | 'search' | 'materials' | 'guides'

/** A gaveta de baixo do Pro: `repl` é o "Experimentar comandos" do Python (11/2026). */
export type ProWorkspaceBottom =
  | 'closed'
  | 'problems'
  | 'console'
  | 'terminal'
  | 'repl'
  /** As abas Investigar e Desempenho do Pro em JavaScript (proposta aprovada em 20/11/2026). */
  | 'investigate'
  | 'performance'
  /** Meus testes no Pro, quando o host entrega o executor do servidor. */
  | 'tests'
  /** As quatro telas e a sala online do Multiplayer (MP-50), no JavaScript com o Multiplayer. */
  | 'multiplayer'

/** Presentation only. Never serialized into the game document or its export. */
export interface ProWorkspacePreferences {
  openFiles: string[]
  activeFile: string
  temporaryFile: string | null
  collapsed: string[]
  layout: 'split' | 'code' | 'game'
  /**
   * `[código, palco]`, em porcentagem (redesenho de 11/2026). Antes eram três números
   * `[arquivos, código, jogo]`: o painel de arquivos saiu do grupo redimensionável (hoje é a
   * coluna fixa ao lado do trilho), e `parseWorkspace` migra as preferências antigas.
   */
  sizes: number[]
  bottom: ProWorkspaceBottom
  panel: ProWorkspacePanel
}

export const PRO_WORKSPACE_PANELS: readonly ProWorkspacePanel[] = [
  'files',
  'search',
  'materials',
  'guides',
]
const BOTTOMS: readonly ProWorkspaceBottom[] = [
  'closed',
  'problems',
  'console',
  'terminal',
  'repl',
  'investigate',
  'performance',
  'tests',
  'multiplayer',
]

export function emptyWorkspace(): ProWorkspacePreferences {
  return {
    openFiles: [],
    activeFile: '',
    temporaryFile: null,
    collapsed: [],
    layout: 'split',
    sizes: [60, 40],
    bottom: 'closed',
    panel: 'files',
  }
}

export function initialWorkspace(tree: ProjectTree, entrypoint?: string): ProWorkspacePreferences {
  const paths = Object.keys(tree).filter((path) => tree[path]?.kind === 'file')
  const path =
    [entrypoint, 'src/main.tsx', 'src/main.ts', 'src/main.js', 'src/App.tsx', 'index.html'].find(
      (candidate): candidate is string =>
        typeof candidate === 'string' && paths.includes(candidate),
    ) ?? paths[0]
  return path ? openWorkspaceFile(emptyWorkspace(), path) : emptyWorkspace()
}

export function openWorkspaceFile(
  state: ProWorkspacePreferences,
  path: string,
  pinned = false,
): ProWorkspacePreferences {
  if (state.openFiles.includes(path))
    return {
      ...state,
      activeFile: path,
      temporaryFile: pinned && state.temporaryFile === path ? null : state.temporaryFile,
    }
  const openFiles = state.openFiles.filter((file) => pinned || file !== state.temporaryFile)
  return {
    ...state,
    openFiles: [...openFiles, path],
    activeFile: path,
    temporaryFile: pinned ? state.temporaryFile : path,
  }
}

export function pinWorkspaceFile(
  state: ProWorkspacePreferences,
  path: string,
): ProWorkspacePreferences {
  return state.temporaryFile === path ? { ...state, temporaryFile: null } : state
}

export function closeWorkspaceFile(
  state: ProWorkspacePreferences,
  path: string,
): ProWorkspacePreferences {
  const index = state.openFiles.indexOf(path)
  const openFiles = state.openFiles.filter((file) => file !== path)
  return {
    ...state,
    openFiles,
    activeFile:
      state.activeFile === path
        ? (openFiles[index] ?? openFiles[index - 1] ?? '')
        : state.activeFile,
    temporaryFile: state.temporaryFile === path ? null : state.temporaryFile,
  }
}

export function reconcileWorkspace(
  state: ProWorkspacePreferences,
  tree: ProjectTree,
): ProWorkspacePreferences {
  let next = state
  for (const path of state.openFiles)
    if (tree[path]?.kind !== 'file') next = closeWorkspaceFile(next, path)
  const collapsed = next.collapsed.filter((path) => tree[path]?.kind === 'dir')
  if (collapsed.length !== next.collapsed.length) next = { ...next, collapsed }
  return next
}

export function remapWorkspace(
  state: ProWorkspacePreferences,
  paths: Readonly<Record<string, string>>,
): ProWorkspacePreferences {
  const remap = (path: string) => paths[path] ?? path
  return {
    ...state,
    openFiles: [...new Set(state.openFiles.map(remap))],
    activeFile: remap(state.activeFile),
    temporaryFile: state.temporaryFile ? remap(state.temporaryFile) : null,
    collapsed: [...new Set(state.collapsed.map(remap))],
  }
}

function paths(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 512 &&
    value.every((path) => typeof path === 'string' && path.length <= 240)
  )
}

export function parseWorkspace(value: unknown, tree: ProjectTree): ProWorkspacePreferences | null {
  if (
    !value ||
    typeof value !== 'object' ||
    !('openFiles' in value) ||
    !paths(value.openFiles) ||
    !('activeFile' in value) ||
    typeof value.activeFile !== 'string' ||
    !('temporaryFile' in value) ||
    (value.temporaryFile !== null && typeof value.temporaryFile !== 'string') ||
    !('collapsed' in value) ||
    !paths(value.collapsed) ||
    !('layout' in value) ||
    !['split', 'code', 'game'].includes(String(value.layout)) ||
    !('sizes' in value) ||
    !Array.isArray(value.sizes) ||
    (value.sizes.length !== 2 && value.sizes.length !== 3) ||
    !value.sizes.every(
      (size) => typeof size === 'number' && Number.isFinite(size) && size >= 10 && size <= 90,
    )
  )
    return null
  const layout = value.layout === 'code' ? 'code' : value.layout === 'game' ? 'game' : 'split'
  const openFiles = [...new Set(value.openFiles)]
  const state = reconcileWorkspace(
    {
      openFiles,
      activeFile: openFiles.includes(value.activeFile) ? value.activeFile : (openFiles[0] ?? ''),
      temporaryFile:
        value.temporaryFile && openFiles.includes(value.temporaryFile) ? value.temporaryFile : null,
      collapsed: [...new Set(value.collapsed)],
      layout,
      sizes: migrateWorkspaceSizes(value.sizes as number[]),
      bottom:
        'bottom' in value && BOTTOMS.includes(value.bottom as ProWorkspaceBottom)
          ? (value.bottom as ProWorkspaceBottom)
          : 'closed',
      panel:
        'panel' in value && PRO_WORKSPACE_PANELS.includes(value.panel as ProWorkspacePanel)
          ? (value.panel as ProWorkspacePanel)
          : 'files',
    },
    tree,
  )
  return state
}

/**
 * `[código, palco]` sempre somando 100 e com cada um entre 20 e 80, que é o que o grupo de
 * painéis aceita (o `setLayout` recusa um layout que não soma 100). Três tamanhos antigos
 * `[arquivos, código, jogo]` mantêm a MESMA proporção entre código e jogo (o painel de arquivos
 * deixou de ser redimensionável); dois tamanhos que não somam 100 (gravados à mão, ou por um
 * adapter do host) também são renormalizados, em vez de passarem como vieram.
 */
export function migrateWorkspaceSizes(sizes: readonly number[]): number[] {
  const [code = 60, game = 40] = sizes.length === 3 ? sizes.slice(1) : sizes
  const total = code + game
  const codeShare = total > 0 ? (code / total) * 100 : 60
  const clamped = Math.round(Math.min(80, Math.max(20, codeShare)) * 10) / 10
  return [clamped, Math.round((100 - clamped) * 10) / 10]
}
