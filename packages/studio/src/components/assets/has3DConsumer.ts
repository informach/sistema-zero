import type { EditableStudioProject as Project } from '../../core/editableProject'
import { projectUsesRaylib, projectUsesRaylib3D } from '../../core/raylibMediaPaths'
import type { LearningConfig } from '../../studio/config'
import { isJavaScriptExtensionOffered } from '../../studio/extension-presentation'

/**
 * Quem CONSOME `.glb`/`.hdr` no projeto. Sem nenhum consumidor, um binário 3D seria
 * peso morto na cota — por isso o upload 3D e o "Adicionar" de modelo/céu do
 * "Trazer do Molda" ficam atrás desta régua (a SEÇÃO de modelos no painel continua
 * sem gate: gerenciar/excluir um órfão nunca depende disso).
 *
 * - As extensões **Jogo 3D** (o kit iniciante, desde os blocos "Criar o objeto … com o
 *   modelo" e "Usar o céu 360°" do lote 7 do Molda, 09/2026), **Jogo 3D Avançado** e
 *   **Mundo 3D**.
 * - A **Cena Viva na mesa 3D** (`szCenaViva.palco === '3d'` no estado dos blocos, 16/12/2026):
 *   as peças do Molda viram personagens da mesa ("Trazer do Molda" no painel de arrumação).
 *   No palco 2D a peça não tem uso (vira um cubo), então o 2D continua sem a porta.
 * - A categoria de núcleo **Canvas 3D**, que carrega o modelo por
 *   `loader.load('modelo.glb')`: o sinal é o import do three no código gerado, ou um
 *   bloco `sz_t3d_` no blocksState (projeto novo em Blocos, antes da geração).
 */
export const THREE_D_CONSUMER_EXTENSIONS: ReadonlySet<string> = new Set([
  'game-3d',
  'game-3d-advanced',
  'world-3d',
])

export type ThreeDConsumerProjectLike = Pick<
  Project,
  'installedExtensions' | 'files' | 'blocksState' | 'kind' | 'programmingLanguage'
>

/**
 * ⚠️⚠️ O `JSON.stringify` do estado dos blocos é CARO e esta função passou a rodar no
 * caminho quente: desde 18/09/2026 a Topbar a consulta para decidir a porta "Modelos
 * 3D", e a Topbar nunca desmonta — o seletor do zustand reexecuta a cada `set()` da
 * store de projeto, ou seja, a cada TECLA na Ponte e a cada lote de 120 ms do Blockly.
 * Medido no Reino Zero (blocksState de 216 KB): 1,15 ms por chamada, +66% no tempo de
 * cada atualização de um projeto SEM 3D (onde as duas guardas baratas falham e o
 * stringify roda inteiro). Falha MUDA: nada quebra, o editor só fica pesado.
 *
 * O cache é por IDENTIDADE do `blocksState`, e é o que mata o caso pior: digitar no
 * Monaco troca `files`, nunca o `blocksState`, então a resposta vem do WeakMap.
 */
const canvas3DByBlocksState = new WeakMap<object, boolean>()

function blocksStateUsesCanvas3D(blocksState: Project['blocksState']): boolean {
  if (!blocksState || typeof blocksState !== 'object') return false
  const cached = canvas3DByBlocksState.get(blocksState)
  if (cached !== undefined) return cached
  const usa = hasBlockTypeWithPrefix(blocksState, 'sz_t3d_')
  canvas3DByBlocksState.set(blocksState, usa)
  return usa
}

/**
 * Algum bloco do estado tem o tipo com este prefixo? Anda o estado com pilha explícita (numa
 * sequência única de 10 mil blocos o `JSON.stringify` nativo estourava a pilha, lote 3, conserto
 * B) e para no primeiro achado. Cada edição traz um `blocksState` novo e o cache acima não ajuda:
 * medido com 10 mil blocos (lote 3, 21/11/2026), serializar o estado inteiro só para procurar o
 * texto custava 13 ms de cada gesto. Só o TIPO conta: um campo de texto com "sz_t3d_" não é um
 * bloco de Canvas 3D.
 */
function hasBlockTypeWithPrefix(state: object, prefix: string): boolean {
  const pending: unknown[] = [state]
  const seen = new WeakSet<object>()
  while (pending.length > 0) {
    const node = pending.pop()
    if (!node || typeof node !== 'object' || seen.has(node)) continue
    seen.add(node)
    if (Array.isArray(node)) {
      for (const item of node) pending.push(item)
      continue
    }
    const record = node as Record<string, unknown>
    if (typeof record.type === 'string' && record.type.startsWith(prefix)) return true
    for (const key in record) {
      const value = record[key]
      if (value && typeof value === 'object') pending.push(value)
    }
  }
  return false
}

/** A Cena Viva com o palco na mesa 3D (lido direto da chave do palco: sem andar o estado). */
function cenaVivaOnTable(project: ThreeDConsumerProjectLike): boolean {
  if (!(project.installedExtensions ?? []).some((e) => e.id === 'cena-viva')) return false
  const blocksState = project.blocksState as { szCenaViva?: { palco?: unknown } } | null | undefined
  return blocksState?.szCenaViva?.palco === '3d'
}

export function projectHas3DConsumer(
  project: ThreeDConsumerProjectLike | null | undefined,
): boolean {
  if (!project) return false
  // In Python only the Raylib 3D extension opens a model (`load_model('models/nave.glb')`).
  if (project.programmingLanguage === 'python') return projectUsesRaylib3D(project)
  // Pro imports engines through npm; block-extension installation is not its capability gate.
  if (project.kind === 'pro') return true
  if ((project.installedExtensions ?? []).some((e) => THREE_D_CONSUMER_EXTENSIONS.has(e.id))) {
    return true
  }
  if (cenaVivaOnTable(project)) return true
  const files = project.files as unknown as Record<string, string | undefined> | undefined
  if (/from\s+['"]three(['"]|\/)/.test(files?.['script.js'] ?? '')) return true
  return blocksStateUsesCanvas3D(project.blocksState)
}

/**
 * A régua da aba "Modelos 3D" e da porta dela no menu ⋯ — FONTE ÚNICA de propósito.
 * A janela e o menu tinham a mesma conta escrita duas vezes, e divergir produz falha
 * muda nas duas direções: porta sem aba (a janela abriria em "Imagens" pelo fallback)
 * ou aba sem porta. Derivar mata a classe; duplicar deixa caminho esquecido.
 *
 * Três motivos independentes: há quem consuma 3D; o projeto TEM arquivo 3D (um órfão
 * precisa continuar gerenciável); ou o host deu o "Trazer do Molda" — sem o terceiro,
 * a porta do Molda sumiria justo para quem ainda não instalou nada de 3D, inclusive
 * para trazer TEXTURA, que é imagem e entra em qualquer projeto.
 */
export function projectHas3DMaterials(
  project: (ThreeDConsumerProjectLike & Pick<Project, 'assets'>) | null | undefined,
  hasMoldaLibrary: boolean,
): boolean {
  const has3DFile = (project?.assets ?? []).some(
    (asset) =>
      asset.kind === 'model3d' ||
      asset.kind === 'environment3d' ||
      asset.kind === 'scene3d' ||
      asset.kind === 'scene3d-data',
  )
  // Python: only Raylib reaches the Molda (its texture is an image in Raylib 2D too). Without
  // Raylib, the tab stays only to manage a 3D file left behind (removing Raylib 3D keeps it).
  if (project?.programmingLanguage === 'python' && !projectUsesRaylib(project)) return has3DFile
  if (hasMoldaLibrary) return true
  if (projectHas3DConsumer(project)) return true
  return has3DFile
}

/**
 * Whether a model, a sky, a texture or a drawing may enter the project from the Molda and the
 * Team windows. Raylib has its own rule: a texture is an image in Raylib 2D, and a model or a
 * sky needs Raylib 3D (the sky enters as a panorama PNG: the desktop raylib does not open .hdr).
 */
export function creationBlockedFor3D(
  kind: 'model' | 'sky' | 'texture' | 'drawing',
  gate: { has3D: boolean; raylib: boolean },
): boolean {
  return (kind === 'model' || kind === 'sky') && !gate.has3D
}

/** The note that explains the blocked creations in that project. */
export function creation3DNoteKey(gate: { raylib: boolean; full3DOffer?: boolean }): string {
  if (gate.raylib) return 'moldaImport.needs3dRaylib'
  return gate.full3DOffer === false ? 'moldaImport.imagesOnly' : 'moldaImport.needs3d'
}

/** Só citar as três extensões quando o menu oferece todas elas. Não altera o acesso. */
export function full3DOffer(
  learning: Pick<LearningConfig, 'allowExtensions' | 'extensionPresentation'>,
): boolean {
  return [...THREE_D_CONSUMER_EXTENSIONS].every((id) =>
    isJavaScriptExtensionOffered(id, learning.allowExtensions, learning.extensionPresentation),
  )
}
