import type {
  StudioJavaScriptClassicDocument,
  StudioJavaScriptProDocument,
} from '@sistemazero/core/studio/project-document'
import type { StudioStudentTest } from '@sistemazero/core/studio/student-tests'
import type { SZIRInput } from '#ir'
import { createBlankProjectSnapshot } from './blankProject'
import type { IDEMode } from './modes'
import type { ProjectAsset } from './projectAssets'

export * from './projectAssets'

import type { ProjectKind, ProjectTree, ProProjectMeta } from './proProject'

export interface ProjectFiles {
  'index.html': string
  'style.css': string
  'script.js': string
}

export type ExtraFileLanguage = 'html' | 'css' | 'javascript' | 'typescript'

export interface ExtraFile {
  /** Nome do arquivo com extensão (ex.: `utils.js`, `cores.css`). Único no projeto. */
  name: string
  language: ExtraFileLanguage
  content: string
}

export interface InstalledExtension {
  id: string
  version: string
  installedAt: number
}

export interface Project {
  /** Legacy JavaScript may omit its environment; Python is a separate document variant. */
  programmingLanguage?: 'javascript'
  runtime?: import('@sistemazero/core/studio/project-environment').StudioRuntimeSelection
  /** Ausente somente em documentos anteriores à conversão. */
  formatVersion?: number
  /** Ferramentas validadas para editar este projeto; não concede modos ou extensões. */
  projectTools?: string[]
  id: string
  name: string
  createdAt: number
  updatedAt: number
  mode: IDEMode
  files: ProjectFiles
  /** Arquivos extras criados pelo aluno (Fase 3). Os 3 canônicos seguem em `files`. */
  extraFiles?: ExtraFile[]
  /** Assets embutidos (imagens/sprites) — opcional/retrocompatível. */
  assets?: ProjectAsset[]
  /**
   * A capa ESCOLHIDA do card "Meus Jogos": o NOME de um asset de imagem do projeto (a tela de
   * abertura, por exemplo). Ausente = a foto automática do preview. Só o nome, no idioma dos
   * blocos; a resolução para o asset é na hora de usar (`cover/coverAsset.ts`), e um nome
   * pendurado cai na foto automática. Chave OMITIDA quando não há capa (projetos antigos
   * seguem byte-idênticos).
   */
  coverAssetName?: string
  /**
   * "Meus testes" (aba da gaveta, painéis aprovados em 20/11/2026): os testes que a criança
   * escreveu, no formato dos objetivos das aulas (`@sistemazero/core/studio/student-tests`). Só
   * no projeto clássico em JavaScript, e a chave é OMITIDA sem testes (os projetos de antes
   * seguem byte a byte iguais). Viaja no meta, para a conta e para o arquivo baixado.
   */
  studentTests?: StudioStudentTest[]
  /**
   * As versões nomeadas dos blocos ("Guardar esta versão", `@sistemazero/core/studio/block-versions`):
   * só no clássico em JavaScript, e a chave é OMITIDA sem versões (os projetos de antes seguem
   * iguais). Viaja no meta, para a conta e para o arquivo baixado; a publicação não leva.
   */
  blockVersions?: import('@sistemazero/core/studio/block-versions').StudioBlockVersion[]
  /**
   * A configuração e a cópia da última compilação do Multiplayer (`core/multiplayerProject.ts`).
   * Só no formato 3, e a chave é OMITIDA sem registro.
   */
  multiplayer?: import('@sistemazero/core/studio/project-multiplayer').StudioProjectMultiplayer
  ir: SZIRInput | null
  blocksState: unknown | null
  /**
   * O texto da Ponte é mais novo que IR/blocos. Enquanto `true`, arquivos são a
   * fonte durável da verdade e snapshots externos omitem os derivados antigos.
   * Some assim que o reverse-parse alcançar a última edição de código.
   */
  bridgeCodeAhead?: true
  installedExtensions: InstalledExtension[]
  /** Discriminante do modo. Ausente/undefined = 'classic'. */
  kind?: ProjectKind
  /** Só quando `kind: 'pro'`: árvore de arquivos real (path-keyed). */
  tree?: ProjectTree
  /** Só quando `kind: 'pro'`: metadados do dev-server. */
  proMeta?: ProProjectMeta
}

/** Version 3 after the JavaScript adapter validates IR, blocks and asset payloads. */
export type JavaScriptProjectDocument = (
  | StudioJavaScriptClassicDocument
  | StudioJavaScriptProDocument
) & { ir: SZIRInput | null; assets?: ProjectAsset[] }

export const FILE_NAMES = ['index.html', 'style.css', 'script.js'] as const
export type FileName = (typeof FILE_NAMES)[number]

/** Conjunto de nomes protegidos (canônicos) — não podem ser renomeados nem deletados. */
export const CANONICAL_FILES: ReadonlySet<string> = new Set(FILE_NAMES)

const EXTRA_FILE_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(?:html|css|mjs|js|tsx|ts|jsx)$/i

export function inferExtraLanguage(fileName: string): ExtraFileLanguage | null {
  if (/\.html?$/i.test(fileName)) return 'html'
  if (/\.css$/i.test(fileName)) return 'css'
  // .ts/.tsx → typescript (transpilado por Sucrase no preview do modo Código).
  if (/\.tsx?$/i.test(fileName)) return 'typescript'
  if (/\.(?:m?js|jsx)$/i.test(fileName)) return 'javascript'
  return null
}

export function normalizeExtraFileName(input: string): string | null {
  const trimmed = input
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
  if (!trimmed || trimmed.includes('/')) return null
  if (trimmed === '.' || trimmed === '..' || trimmed.includes('..')) return null
  if (!EXTRA_FILE_NAME_PATTERN.test(trimmed)) return null
  return trimmed
}

export function isReservedProjectFileName(fileName: string): boolean {
  return FILE_NAMES.some((name) => name.toLowerCase() === fileName.toLowerCase())
}

export function createEmptyProject(id: string, name: string): Project {
  return createBlankProjectSnapshot(id, name)
}
