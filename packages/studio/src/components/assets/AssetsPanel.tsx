import { STUDIO_PYTHON_MATERIAL_DATA_LIMITS } from '@sistemazero/core/studio/python-material-policy'
import {
  type JSX,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useShallow } from 'zustand/react/shallow'
import { PROJECT_ASSET_LIMITS, type ProjectAsset } from '#core'
import { Button, ConfirmDialog, Modal, NotaDaJanela } from '#ui'
import type { LibraryAsset } from '../../asset-library/catalog'
import { exampleDrawingDocumentId, exampleDrawingRefOf } from '../../asset-library/exampleDrawings'
import {
  getPersonalAsset,
  getPersonalAssetsNamespace,
  listPersonalAssets,
  type PersonalAsset,
  removePersonalAsset,
  savePersonalAsset,
} from '../../asset-library/personal'
import {
  personalIdOf,
  syncDrawingsIntoProjects,
  takeDrawingSyncFailures,
} from '../../asset-library/personalSync'
import { isPythonProject, type EditableStudioProject as Project } from '../../core/editableProject'
import {
  type PgzeroAudioRole,
  pgzeroCodeName,
  projectUsesPgzero,
} from '../../core/pgzeroMediaPaths'
import { projectUsesRaylib, raylibCodePath } from '../../core/raylibMediaPaths'
import { captureAndStoreProjectThumb } from '../../cover/thumbCapture'
import { hasPygameExtension } from '../../runtime/python/pygame/contract'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { retryProApplication } from '../../state/proRevision'
import {
  applyPreparedProWorkspaceOperation,
  type ProWorkspaceOperation,
  prepareProWorkspaceOperation,
} from '../../state/proWorkspaceOperations'
import { useStudioRuntimeCapture } from '../../state/studioStores'
import type { AssetsTab } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'
import { useStudioEditCreation } from '../../studio/edit-creation'
import { useStudioEditDrawing } from '../../studio/edit-drawing'
import { useT } from '../../studio/i18n'
import { useStudioMoldaLibrary } from '../../studio/molda-library'
import { useStudioPintaLibrary } from '../../studio/pinta-library'
import { useStudioRuntimeEnvironment } from '../../studio/runtime-environment'
import { useStudioSonoraLibrary } from '../../studio/sonora-library'
import { useStudioTeamLibrary } from '../../studio/team-library'
import { uniqueAssetName } from './assetNames'
import {
  type CreationOrigin,
  creationOriginOf,
  type EditTarget,
  evidencedOriginOf,
  personalKindOf,
} from './creationOrigin'
import { linkExampleDrawing } from './exampleDrawingLink'
import { projectHas3DConsumer, projectHas3DMaterials } from './has3DConsumer'
import {
  fileTo3DAssetDataUrl,
  fileToAssetDataUrl,
  fileToAudioAssetDataUrl,
  fileToFontAssetDataUrl,
} from './imageProcessing'
import { MoldaImportDialog } from './MoldaImportDialog'
import { PintaImportDialog } from './PintaImportDialog'
import { TeamImportDialog } from './TeamImportDialog'
import type { TrazerFonte } from './trazer/trazerModel'

// As janelas por faixa (16/12/2026): só baixam quando a faixa as usa.
const TrazerPagina = lazy(() => import('./trazer/TrazerPagina'))
const SonoraImport = lazy(() => import('./SonoraImport'))
const SonoraItems = lazy(() => import('./SonoraImport').then((m) => ({ default: m.SonoraItems })))
const TrazerMateriais = lazy(() => import('./trazer/TrazerMateriais'))

import { TileConfigDialog, type TileConfigDialogProps } from './TileConfigDialog'
import { type AssetsTabItem, AssetsTabStrip } from './tabs/common'
import { FontsTab } from './tabs/FontsTab'
import { ImagesTab } from './tabs/ImagesTab'
import { Models3DTab } from './tabs/Models3DTab'
import { SoundsTab } from './tabs/SoundsTab'

/**
 * "Materiais do jogo": a janela das imagens, dos sons e dos modelos 3D do projeto.
 * Overlay (espelho do ExtensionsPanel) aberto pelas três portas do menu ⋯ —
 * funciona igual nos dois layouts (wide/narrow), sem comer a largura do editor.
 *
 * ⭐ Esta é a CASCA: a tira de abas, a cota do projeto, o recado de erro, os
 * inputs de arquivo e as modais aninhadas. Cada aba (`tabs/`) desenha o que é
 * dela. O estado caro — a biblioteca pessoal, os catálogos do Pinta e do Molda —
 * fica AQUI e desce por props: carregá-lo por aba refaria a varredura de desenhos
 * a cada troca.
 *
 * Até 18/09/2026 era uma rolagem só, com os três tipos empilhados e o som numa
 * seção que só existia quando já havia som. Todas as ações passam pelo
 * `projectStore` (os assets vivem no Project → autosave/onChange como as demais
 * edições).
 */
export interface AssetsPanelProps {
  open: boolean
  onClose: () => void
  /** Permite desabilitar o envio do computador (ex.: numa aula). Default true. */
  allowUpload?: boolean
  /**
   * A aba pedida pela porta do menu que abriu a janela. A janela ESPELHA isto em
   * estado próprio: clicar numa aba aqui dentro funciona mesmo que o host não
   * passe `onTabChange` (senão as abas ficariam inertes fora do Shell), e uma
   * porta NOVA do menu manda na janela já aberta.
   */
  tab?: AssetsTab
  /** Avisa o host da troca, para a porta do menu marcar a aba certa. */
  onTabChange?: (tab: AssetsTab) => void
  /**
   * Quem regrava a miniatura do card ao escolher a capa (`true` = gravou). Default:
   * `captureAndStoreProjectThumb`; injetável só para os testes (o happy-dom não tem canvas).
   */
  captureThumb?: (project: Project) => Promise<boolean>
  /**
   * Alguém de fora pediu para trazer do Pinta ou do Molda (o + do palco da Cena Viva): a janela
   * abre o diálogo da biblioteca e avisa que atendeu (`onLibraryImportHandled`).
   */
  libraryImportPending?: 'pinta' | 'pinta-cenario' | 'molda' | null
  onLibraryImportHandled?: () => void
}

const EMPTY_ASSETS: ProjectAsset[] = []

type PendingDeletion =
  | { scope: 'project'; id: string; name: string; operation?: ProWorkspaceOperation }
  | {
      scope: 'personal'
      namespace: string
      id: string
      name: string
      regional?: { sha256: string; updatedAt: number }
    }

/**
 * Uma aba em branco com "Preparando o desenho…", aberta no gesto do clique. Sem `noopener`
 * (com ele o navegador devolve `null` e não haveria como levá-la ao Pinta depois); o
 * `opener` é cortado logo em seguida. Bloqueada ou indisponível → `null` (o host abre como
 * sempre).
 */
function openPreparingTab(): Window | null {
  try {
    const tab = window.open('', '_blank')
    if (!tab) return null
    try {
      tab.opener = null
      tab.document.title = 'Preparando o desenho…'
      tab.document.body.textContent = 'Preparando o desenho no Pinta…'
    } catch {
      // A aba é nossa (about:blank); se o navegador não deixar escrever, ela só fica em branco.
    }
    return tab
  } catch {
    return null
  }
}

export function AssetsPanel({
  open,
  onClose,
  allowUpload = true,
  tab = 'images',
  onTabChange = () => {},
  captureThumb,
  libraryImportPending = null,
  onLibraryImportHandled,
}: AssetsPanelProps): JSX.Element {
  const runtimeCapture = useStudioRuntimeCapture()
  const environment = useStudioRuntimeEnvironment()
  const runtimeCatalog = useCallback(() => environment?.catalog ?? null, [environment])
  const t = useT()
  const isPro = useProjectStore((s) => s.project?.kind === 'pro')
  const isPython = useProjectStore((s) => !!s.project && isPythonProject(s.project))
  // Pygame Zero reads images/, sounds/ and music/ by name: the store places each upload.
  const usesPgzero = useProjectStore(
    (s) => !!s.project && isPythonProject(s.project) && projectUsesPgzero(s.project),
  )
  // Raylib opens a material by its PATH (`images/nave.png`): fonts, and the two sound doors.
  const usesRaylib = useProjectStore(
    (s) => !!s.project && isPythonProject(s.project) && projectUsesRaylib(s.project),
  )
  // Pygame Zero opens a material by its FILE name and Raylib by its path: every card shows it.
  const codeEntrypoint = useProjectStore((s) =>
    s.project &&
    isPythonProject(s.project) &&
    (projectUsesPgzero(s.project) || projectUsesRaylib(s.project))
      ? s.project.python.entrypoint
      : undefined,
  )
  const usesPygame = useProjectStore(
    (s) =>
      !!s.project &&
      isPythonProject(s.project) &&
      hasPygameExtension(s.project.installedExtensions),
  )
  const codeNameOf = useMemo(
    () =>
      codeEntrypoint !== undefined
        ? usesRaylib
          ? (asset: ProjectAsset) => raylibCodePath(asset, codeEntrypoint)
          : (asset: ProjectAsset) => pgzeroCodeName(asset, codeEntrypoint)
        : usesPygame
          ? (asset: ProjectAsset) => asset.proPath
          : undefined,
    [codeEntrypoint, usesRaylib, usesPygame],
  )
  const { hasProject, assets, has3DExtension, has3DMaterials, coverAssetName } = useProjectStore(
    useShallow((s) => ({
      hasProject: Boolean(s.project),
      assets: s.project?.assets ?? EMPTY_ASSETS,
      // A régua da ABA, na fonte única compartilhada com a porta do menu ⋯. O
      // "Trazer do Molda" entra fora do seletor (é contexto, não projeto).
      has3DMaterials: projectHas3DMaterials(s.project, false),
      // Quem CONSOME .glb/.hdr (Jogo 3D, Jogo 3D Avançado, Mundo 3D ou Canvas 3D —
      // ver `has3DConsumer.ts`). Sem nenhum deles o upload seria peso morto na cota
      // (a SEÇÃO de modelos continua sem gate: gerenciar/excluir um órfão nunca
      // depende disso). A modal do Molda usa a MESMA régua.
      has3DExtension: projectHas3DConsumer(s.project),
      coverAssetName: s.project?.coverAssetName,
    })),
  )
  const addAsset = useProjectStore((s) => s.addAsset)
  const removeAsset = useProjectStore((s) => s.removeAsset)
  const renameAsset = useProjectStore((s) => s.renameAsset)
  const setAssetLibraryOrigin = useProjectStore((s) => s.setAssetLibraryOrigin)
  const setCoverAsset = useProjectStore((s) => s.setCoverAsset)

  const fileInputId = useId()
  const tabsBaseId = useId()
  // Espelho da prop: o padrão do React para "ajustar estado quando a prop muda",
  // sem efeito (o efeito renderizaria a aba velha por um quadro).
  const [selectedTab, setSelectedTab] = useState<AssetsTab>(tab)
  const [lastRequestedTab, setLastRequestedTab] = useState<AssetsTab>(tab)
  if (tab !== lastRequestedTab) {
    setLastRequestedTab(tab)
    setSelectedTab(tab)
  }
  const selectTab = (next: AssetsTab) => {
    setSelectedTab(next)
    onTabChange(next)
  }
  const fileRef = useRef<HTMLInputElement>(null)
  const soundRef = useRef<HTMLInputElement>(null)
  // Which Pygame Zero door opened the sound picker (a short sound or a song).
  const audioRoleRef = useRef<PgzeroAudioRole | undefined>(undefined)
  const modelRef = useRef<HTMLInputElement>(null)
  const fontRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [materialNotice, setMaterialNotice] = useState('')
  const [pendingMaterialSave, setPendingMaterialSave] = useState<{
    projectId: string
    id: string
  } | null>(null)
  // Imagens (desenhos/sprites), sons (áudio importado) e binários 3D (modelo
  // .glb / céu .hdr) vivem na mesma lista de assets; separamos só para exibir
  // em seções distintas (um .glb na grade de imagens viraria <img> quebrado).
  const images = assets.filter((a) => a.kind === 'image')
  const fonts = assets.filter((a) => a.kind === 'font')
  const sounds = assets.filter((a) => a.kind === 'audio')
  const models3d = assets.filter(
    (a) => a.kind === 'model3d' || a.kind === 'environment3d' || a.kind === 'scene3d',
  )
  const dadosDeCenario = assets.filter((a) => a.kind === 'scene3d-data')
  // "Usar como peças" / "Usar como mapa (fatiar)" — upload vira tileset/mapa sem Pinta.
  const [tileConfig, setTileConfig] = useState<Pick<
    TileConfigDialogProps,
    'asset' | 'mode'
  > | null>(null)

  // "Meus desenhos" (biblioteca pessoal, alimentada pelo Pinta): só existe com
  // namespace de perfil setado — some na aula e no adulto (deliberado). Carrega
  // ao ABRIR o painel (a criança pode ter desenhado no Pinta em outra aba).
  const personalNamespace = getPersonalAssetsNamespace()
  const [personal, setPersonal] = useState<PersonalAsset[]>([])
  const [personalReady, setPersonalReady] = useState(!personalNamespace)
  const [catalogOrigins, setCatalogOrigins] = useState<Map<string, CreationOrigin | null>>(
    () => new Map(),
  )
  // Só vira `true` com os DOIS adapters presentes E as duas listas resolvidas: "não
  // consultei" (aula, admin, `list()` rejeitado) e "consultei e ninguém conhece" são
  // respostas diferentes, e só a segunda pode pedir reimportação à criança.
  const [catalogsComplete, setCatalogsComplete] = useState(false)
  const storeApi = useProjectStoreApi()
  const onEditDrawing = useStudioEditDrawing()
  // "Trazer do Pinta" (fluxo pull): com o adapter presente, o botão abre a
  // modal com a galeria inteira do Pinta e a seção "Meus desenhos" SOME
  // (substituída pela modal — decisão da dona, 08/2026). O tick força a
  // re-listagem da biblioteca pessoal após um import (alimenta o botão
  // "✏️ editar desenho" de "No projeto" sem esperar o próximo focus).
  const pintaLibrary = useStudioPintaLibrary()
  const [pintaOpen, setPintaOpen] = useState(false)
  const [pintaTarget, setPintaTarget] = useState<ProjectAsset | undefined>()
  const [pintaCenario, setPintaCenario] = useState(false)
  // "Trazer do Molda" (modelos .glb, texturas .png, céus .hdr): mesma mecânica, outra
  // galeria. O import também grava na biblioteca pessoal (com `kind`), então a
  // re-listagem abaixo serve aos dois.
  const moldaLibrary = useStudioMoldaLibrary()
  const sonoraLibrary = useStudioSonoraLibrary()
  const [sonoraOpen, showSonora] = useState(false)
  const author = useProjectStore((s) => s.editingAccess === 'author')
  const [moldaOpen, setMoldaOpen] = useState(false)
  // O pedido de fora (o + do palco) abre o diálogo uma vez e é limpo. Sem a biblioteca ligada
  // (aula, admin), a janela fica na aba e o pedido também é limpo.
  // biome-ignore lint/correctness/useExhaustiveDependencies: as portas leem a faixa de agora; o pedido é que dispara.
  useEffect(() => {
    if (!open || !libraryImportPending) return
    if (libraryImportPending === 'pinta' && pintaLibrary) abrirPinta(false)
    if (libraryImportPending === 'pinta-cenario' && pintaLibrary) abrirPinta(true)
    if (libraryImportPending === 'molda' && moldaLibrary) abrirMolda()
    onLibraryImportHandled?.()
  }, [open, libraryImportPending, pintaLibrary, moldaLibrary, onLibraryImportHandled])
  // "Trazer da equipe" (Pensa em equipe): as artes que as colegas entregaram nas missões
  // do plano. Sem o adapter (jogo fora do Pensa, plano solo, aula, admin) nem o botão existe.
  const teamLibrary = useStudioTeamLibrary()
  const [teamOpen, setTeamOpen] = useState(false)
  // As janelas por faixa (canvas "Trazer do Pinta e do Molda: janelas por faixa", 16/12/2026):
  // o Construtor e o Inventor ganham a PÁGINA dentro desta janela; do Arquiteto em diante, a
  // janela única "Trazer materiais" (que também é a porta da equipe). Só JavaScript: o Python
  // precisa da escolha de imagem das janelas de sempre.
  const studioConfig = useStudioConfig()
  const usaPagina = studioConfig.construtor && !isPython
  const usaJanelaUnica = studioConfig.arquiteto && !isPython
  const [trazerPagina, setTrazerPagina] = useState<{
    fonte: 'pinta' | 'molda'
    cenario: boolean
  } | null>(null)
  const [materiaisDe, setMateriaisDe] = useState<TrazerFonte | 'sonora' | null>(null)
  const [trouxe, setTrouxe] = useState<string | null>(null)
  const abrirPinta = (cenario: boolean) => {
    setTrouxe(null)
    if (usaJanelaUnica && !cenario) return setMateriaisDe('pinta')
    if (usaPagina) return setTrazerPagina({ fonte: 'pinta', cenario })
    setPintaTarget(undefined)
    setPintaCenario(cenario)
    setPintaOpen(true)
  }
  const abrirMolda = () => {
    setTrouxe(null)
    if (usaJanelaUnica) return setMateriaisDe('molda')
    if (usaPagina) return setTrazerPagina({ fonte: 'molda', cenario: false })
    setMoldaOpen(true)
  }
  const abrirEquipe = () => {
    setTrouxe(null)
    if (usaJanelaUnica) return setMateriaisDe('equipe')
    setTeamOpen(true)
  }
  // "Editar a criação no Molda" (o gêmeo do `onEditDrawing`).
  const onEditCreation = useStudioEditCreation()
  const [personalTick, setPersonalTick] = useState(0)
  useEffect(() => {
    if (!open) return
    if (!personalNamespace) {
      setPersonal([])
      setPersonalReady(true)
      return
    }
    setPersonalReady(false)
    // `personalTick` re-dispara a listagem após um import da modal do Pinta.
    void personalTick
    let cancelled = false
    const syncLifetime = new AbortController()
    // Reconcilia ANTES de listar: abrir o painel é o momento em que a criança
    // olha para as duas listas lado a lado, então elas têm que concordar. O
    // portão da sincronia deixa isso barato quando nada mudou.
    const refresh = () => {
      void syncDrawingsIntoProjects(storeApi, {
        pintaLibrary,
        signal: syncLifetime.signal,
        runtimeCatalog,
      })
        .then(() => listPersonalAssets({ namespace: personalNamespace }))
        .then((assets) => {
          if (cancelled) return
          setPersonal(assets)
          setPersonalReady(true)
          // A troca é silenciosa; a RECUSA não pode ser (o jogo ficaria com a
          // arte velha sem ninguém saber). Inclui as falhas da sincronia em
          // segundo plano, que aconteceram com o painel fechado.
          const failures = takeDrawingSyncFailures()
          if (failures.length > 0) setError(failures.join(' '))
        })
        .catch((cause: unknown) => {
          // Biblioteca indisponível (IndexedDB bloqueado, quota): mantém a lista que
          // tinha e loga. Sem isto a rejeição ficava muda e `personal` vazio parecia
          // "nenhum desenho".
          if (cancelled) return
          setPersonalReady(true)
          console.warn('[estudio] biblioteca pessoal indisponível', cause)
        })
    }
    refresh()
    // Voltar do Pinta com o painel ABERTO: sem isto, a imagem no jogo se
    // atualizava (o watcher do Shell cuida disso) mas a miniatura em "Meus
    // desenhos" ficava com o desenho velho até fechar e reabrir — duas listas
    // lado a lado discordando.
    window.addEventListener('focus', refresh)
    return () => {
      cancelled = true
      syncLifetime.abort()
      window.removeEventListener('focus', refresh)
    }
  }, [open, personalNamespace, storeApi, personalTick, pintaLibrary, runtimeCatalog])

  // Só as IMAGENS do PINTA na biblioteca pessoal são "desenhos" (a lista e o "editar no
  // Pinta"): um .glb/.hdr trazido do Molda vive lá com o `kind` dele e cairia no
  // `addFromPersonal` como imagem, ou abriria o Pinta num modelo; e a TEXTURA do Molda é
  // imagem, mas não é desenho do Pinta (`origin: 'molda'`). A modal do Molda é o caminho delas.
  const personalImages = useMemo(
    () => personal.filter((d) => d.kind === 'image' && d.origin !== 'molda'),
    [personal],
  )
  const personalById = useMemo(() => new Map(personal.map((d) => [d.id, d])), [personal])

  // Migração preguiçosa dos projetos anteriores a `libOrigin`: consulta as duas
  // galerias autoritativas. Exatamente um catálogo reconhecer o id resolve a
  // origem; nenhum ou ambos reconhecê-lo mantém a imagem ambígua.
  useEffect(() => {
    if (!open || !personalReady) return
    const unresolved = assets
      .filter(
        (asset) =>
          asset.kind === 'image' &&
          asset.libOrigin === undefined &&
          personalIdOf(asset) !== null &&
          !personalById.has(personalIdOf(asset) ?? ''),
      )
      .map((asset) => personalIdOf(asset))
      .filter((id): id is string => id !== null)
    const ids = [...new Set(unresolved)]
    if (ids.length === 0) {
      setCatalogOrigins((current) => (current.size === 0 ? current : new Map()))
      return
    }

    let cancelled = false
    // `null` = catálogo não consultado (sem adapter) ou indisponível (rejeitou). A
    // rejeição é logada em vez de engolida: antes ela era indistinguível de "lista vazia".
    const listCatalog = (library: { list: () => Promise<{ id: string }[]> } | null) =>
      library
        ? library.list().catch((cause: unknown) => {
            console.warn('[estudio] catálogo indisponível', cause)
            return null
          })
        : Promise.resolve(null)
    void Promise.all([listCatalog(pintaLibrary), listCatalog(moldaLibrary)]).then(
      ([pintaItems, moldaItems]) => {
        if (cancelled) return
        const pintaIds = new Set(pintaItems?.map((item) => item.id) ?? [])
        const moldaIds = new Set(moldaItems?.map((item) => item.id) ?? [])
        setCatalogOrigins(
          new Map(
            ids.map((id) => {
              const inPinta = pintaIds.has(id)
              const inMolda = moldaIds.has(id)
              const origin: CreationOrigin | null =
                inPinta === inMolda ? null : inPinta ? 'pinta' : 'molda'
              return [id, origin]
            }),
          ),
        )
        setCatalogsComplete(pintaItems !== null && moldaItems !== null)
      },
    )
    return () => {
      cancelled = true
    }
  }, [assets, moldaLibrary, open, personalById, personalReady, pintaLibrary])

  // Assim que uma EVIDÊNCIA (registro pessoal ou catálogo) resolve o legado, grava no
  // próprio projeto: a próxima abertura (inclusive em outro aparelho) já não depende da
  // biblioteca local. Nunca pelo palpite do `kind`, e nunca num embed sem namespace
  // pessoal (aula, admin): ali não há biblioteca, e gravar sujaria o projeto (autosave +
  // subida para a nuvem) só de abrir o painel.
  useEffect(() => {
    if (!open || !personalReady || !personalNamespace) return
    for (const asset of assets) {
      if (asset.libOrigin !== undefined) continue
      const id = personalIdOf(asset)
      if (!id) continue
      const origin = evidencedOriginOf(asset, personalById.get(id), catalogOrigins.get(id))
      if (!origin) continue
      const originError = setAssetLibraryOrigin(asset.id, origin)
      if (originError) setError(originError)
    }
  }, [
    assets,
    catalogOrigins,
    open,
    personalById,
    personalNamespace,
    personalReady,
    setAssetLibraryOrigin,
  ])

  /**
   * O "✏️ Editar" de um asset do projeto. NÃO exige o registro na biblioteca pessoal:
   * ela é LOCAL por aparelho e o projeto pode ter descido da nuvem só com o `libId`
   * (o clique repara, ver `openInOriginApp`). Só exige o callback do host para a
   * origem certa: a textura do Molda abre o Molda, nunca o Pinta.
   */
  const editTargetOf = (asset: ProjectAsset): EditTarget | null => {
    const id = personalIdOf(asset)
    if (!id) {
      // Desenho de um jogo de exemplo: o Pinta só o recebe quando a criança pede.
      const example = isPython ? exampleDrawingRefOf(asset) : null
      return example && onEditDrawing && pintaLibrary?.importDrawings
        ? {
            id: exampleDrawingDocumentId(example),
            origin: 'pinta',
            open: onEditDrawing,
            example: true,
          }
        : null
    }
    const origin = creationOriginOf(asset, personalById.get(id), catalogOrigins.get(id))
    if (!origin) return null
    const open = origin === 'pinta' ? onEditDrawing : onEditCreation
    return open ? { id, origin, open } : null
  }

  /**
   * Abre o app de origem PRIMEIRO, de forma síncrona dentro do clique: o host faz
   * `window.open`, e o WebKit (iPad) bloqueia um popup aberto depois de um `await`; com
   * o IndexedDB na frente, o botão ficava morto. O reparo da biblioteca roda em segundo
   * plano e nunca segura a abertura.
   */
  const openInOriginApp = (asset: ProjectAsset, target: EditTarget) => {
    setError(null)
    if (target.example) {
      void editExampleDrawing(asset, target)
      return
    }
    target.open(target.id)
    void repairPersonalRecord(asset, target)
  }

  /**
   * Primeira edição de um desenho de jogo de exemplo: copia para a galeria do Pinta, prepara a
   * imagem e liga o material (mesmo nome, mesmo arquivo); só então abre o Pinta no desenho
   * novo. Daí em diante o material é um desenho do Pinta comum e o clique abre direto.
   */
  const preparingExamples = useRef(
    new Map<string, { tab: Window | null; controller: AbortController }>(),
  )
  const [preparingExample, setPreparingExample] = useState<string | null>(null)
  // O painel que sai no meio da preparação cancela o que está em voo e fecha a aba
  // "Preparando o desenho…" (sem isto ela ficava órfã, em branco, para sempre).
  useEffect(() => {
    const preparing = preparingExamples.current
    return () => {
      for (const { tab, controller } of preparing.values()) {
        controller.abort()
        tab?.close()
      }
      preparing.clear()
    }
  }, [])
  const editExampleDrawing = async (asset: ProjectAsset, target: EditTarget) => {
    if (!pintaLibrary || preparingExamples.current.has(asset.id)) return
    const controller = new AbortController()
    // A aba nasce AQUI, ainda dentro do clique (antes de qualquer `await`): o Safari do iPad
    // bloqueia a aberta depois. O host só a leva ao Pinta quando o desenho estiver pronto.
    const tab = openPreparingTab()
    preparingExamples.current.set(asset.id, { tab, controller })
    setPreparingExample(asset.name)
    try {
      const result = await linkExampleDrawing(asset.id, {
        adapter: pintaLibrary,
        store: storeApi,
        signal: controller.signal,
      })
      if (controller.signal.aborted) return
      if (!result.ok) {
        tab?.close()
        setError(result.error)
        return
      }
      setPersonalTick((tick) => tick + 1)
      if (tab?.closed) {
        // A criança fechou a aba enquanto esperava. Abrir outra agora, longe do clique, o Safari
        // bloqueia sem avisar; o material já está ligado, então o próximo "Editar" abre direto.
        setError('A aba do Pinta foi fechada. O desenho está pronto: toque em Editar de novo.')
        return
      }
      target.open(result.drawingId, tab)
    } catch {
      if (controller.signal.aborted) return
      tab?.close()
      setError('Não deu para abrir o Pinta agora. Tente de novo.')
    } finally {
      if (preparingExamples.current.get(asset.id)?.controller === controller)
        preparingExamples.current.delete(asset.id)
      if (!controller.signal.aborted) setPreparingExample(null)
    }
  }

  /**
   * Reparo: sem o registro pessoal, a VOLTA (salvar no app regrava a biblioteca)
   * esbarraria na guarda `getPersonalAsset` do host e o jogo nunca se atualizaria.
   * Regrava a partir dos bytes que o projeto tem. A falha não impede a edição (o app já
   * abriu), mas precisa aparecer: sem o elo local, o que ela salvar lá não volta ao jogo.
   * `getPersonalAsset`/`savePersonalAsset` são fail-soft (nunca lançam).
   */
  const repairPersonalRecord = async (asset: ProjectAsset, target: EditTarget) => {
    if (await getPersonalAsset(target.id, { namespace: personalNamespace })) return
    // A selected PNG is not the canonical drawing/spritesheet. Recreating that record
    // from this frame would send the derivative into JavaScript projects on the next sync.
    if (asset.pintaImage) {
      setError('A imagem foi mantida. Para atualizar, recupere o desenho original no Pinta.')
      return
    }
    const result = await savePersonalAsset(
      {
        id: target.id,
        name: asset.name,
        kind: personalKindOf(asset),
        origin: target.origin,
        dataUrl: asset.dataUrl,
        originalFileName: asset.originalFileName,
        width: asset.width,
        height: asset.height,
        sprite: asset.sprite,
        tileset: asset.tileset,
        tilemap: asset.tilemap,
        scene: asset.scene,
        tilemapFront: asset.tilemapFront,
        updatedAt: asset.libRevision,
      },
      { namespace: personalNamespace },
    )
    if (result.ok) {
      setPersonalTick((tick) => tick + 1)
      return
    }
    const app = target.origin === 'pinta' ? 'Pinta' : 'Molda'
    setError(
      `${result.error ?? 'Não deu para guardar esta criação na biblioteca.'} Até isso dar certo, o jogo não vai se atualizar sozinho quando você salvar no ${app}.`,
    )
  }

  const addFromPersonal = async (drawing: PersonalAsset) => {
    setError(null)
    if (drawing.regional) {
      const issue = await storeApi.getState().importRegionalPintaMaterial({
        id: drawing.id,
        name: drawing.name,
        dataUrl: drawing.dataUrl,
        width: drawing.width ?? 0,
        height: drawing.height ?? 0,
        libRevision: drawing.updatedAt,
        regional: drawing.regional,
      })
      if (issue) setError(issue)
      return
    }
    const taken = new Set(assets.map((a) => a.name))
    const err = addAsset({
      name: uniqueAssetName(drawing.name, taken),
      dataUrl: drawing.dataUrl,
      width: drawing.width,
      height: drawing.height,
      source: 'library',
      libId: `personal:${drawing.id}`,
      libOrigin: drawing.origin ?? 'pinta',
      libRevision: drawing.updatedAt,
      // Leva as animações/tiles/mapa do Pinta ao projeto → seletor por nome e
      // o bloco "Criar mapa do meu desenho" funcionam.
      sprite: drawing.sprite,
      tileset: drawing.tileset,
      tilemap: drawing.tilemap,
      scene: drawing.scene,
      tilemapFront: drawing.tilemapFront,
    })
    if (err) setError(err)
  }

  const confirmDeletion = async () => {
    if (!pendingDeletion || deleting) return
    if (pendingDeletion.scope === 'project') {
      setDeleting(true)
      try {
        if (pendingDeletion.operation) {
          const receipt = await applyPreparedProWorkspaceOperation(
            storeApi,
            pendingDeletion.operation,
          )
          setMaterialNotice(
            receipt.status === 'pending'
              ? 'Material removido; falta guardar neste aparelho. A recuperação continua disponível nesta sessão.'
              : 'Material removido. Para desfazer, abra o Histórico do projeto (menu Mais do editor).',
          )
          setPendingMaterialSave(
            receipt.status === 'pending'
              ? { projectId: pendingDeletion.operation.projectId, id: receipt.operationId }
              : null,
          )
        } else {
          const issue = removeAsset(pendingDeletion.id)
          if (issue) {
            setError(issue)
            return
          }
        }
        setPendingDeletion(null)
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Não foi possível remover o material.')
      } finally {
        setDeleting(false)
      }
      return
    }

    if (pendingDeletion.namespace !== personalNamespace) {
      setPendingDeletion(null)
      return
    }
    setDeleting(true)
    // The confirmation owns the profile and revision that were shown when it opened.
    const result = await removePersonalAsset(pendingDeletion.id, {
      namespace: pendingDeletion.namespace,
      regional: pendingDeletion.regional,
    })
    if (result.ok) {
      setPersonal((current) => current.filter((asset) => asset.id !== pendingDeletion.id))
    } else {
      setError(result.error)
    }
    setDeleting(false)
    setPendingDeletion(null)
  }

  const usedChars = assets.reduce((sum, a) => sum + a.dataUrl.length, 0)
  const budgetPct = Math.min(
    100,
    Math.round((usedChars / PROJECT_ASSET_LIMITS.maxAssetsTotalChars) * 100),
  )

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setError(null)
    setBusy(true)
    // Acompanha os nomes já usados DENTRO do lote (o store só atualiza ao fim de
    // cada add; sem isso, dois arquivos com o mesmo nome sugerido colidiriam).
    const taken = new Set(assets.map((a) => a.name))
    try {
      for (const file of Array.from(files)) {
        const { dataUrl, width, height } = await fileToAssetDataUrl(
          file,
          undefined,
          // O raylib do computador não abre WebP: no Pygame Zero e no Raylib a imagem fica PNG.
          usesPgzero || usesRaylib ? 'png' : 'compact',
          isPython ? { limits: STUDIO_PYTHON_MATERIAL_DATA_LIMITS } : undefined,
        )
        const base = file.name.replace(/\.[^.]+$/, '')
        const name = uniqueAssetName(base, taken)
        const err = addAsset({ name, dataUrl, width, height, source: 'upload' })
        if (err) {
          setError(err)
          break
        }
        // The store may keep another name (in Pygame Zero, the name the code uses): reserve
        // every name the project really has now.
        for (const asset of storeApi.getState().project?.assets ?? []) taken.add(asset.name)
        taken.add(name)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao processar a imagem.')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleAudioFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setError(null)
    setBusy(true)
    const taken = new Set(assets.map((a) => a.name))
    try {
      for (const file of Array.from(files)) {
        const { dataUrl } = await fileToAudioAssetDataUrl(
          file,
          isPython ? STUDIO_PYTHON_MATERIAL_DATA_LIMITS : undefined,
        )
        const base = file.name.replace(/\.[^.]+$/, '')
        const name = uniqueAssetName(base, taken)
        const err = addAsset({
          name,
          dataUrl,
          kind: 'audio',
          source: 'upload',
          ...((usesPgzero || usesRaylib) && audioRoleRef.current
            ? { pgzeroAudio: audioRoleRef.current }
            : {}),
        })
        if (err) {
          setError(err)
          break
        }
        // The store may keep another name (in Pygame Zero, the name the code uses): reserve
        // every name the project really has now.
        for (const asset of storeApi.getState().project?.assets ?? []) taken.add(asset.name)
        taken.add(name)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao processar o som.')
    } finally {
      setBusy(false)
      if (soundRef.current) soundRef.current.value = ''
    }
  }

  const handle3DFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setError(null)
    setBusy(true)
    const taken = new Set(assets.map((a) => a.name))
    try {
      for (const file of Array.from(files)) {
        const { dataUrl, kind, fileName } = await fileTo3DAssetDataUrl(file)
        const base = file.name.replace(/\.[^.]+$/, '')
        const name = uniqueAssetName(base, taken)
        // O nome do arquivo vai junto: a validação do store cruza a extensão
        // com o MIME e a assinatura binária (um .glb renomeado é recusado).
        const err = addAsset({ name, dataUrl, kind, originalFileName: fileName, source: 'upload' })
        if (err) {
          setError(err)
          break
        }
        // The store may keep another name (in Pygame Zero, the name the code uses): reserve
        // every name the project really has now.
        for (const asset of storeApi.getState().project?.assets ?? []) taken.add(asset.name)
        taken.add(name)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao processar o arquivo 3D.')
    } finally {
      setBusy(false)
      if (modelRef.current) modelRef.current.value = ''
    }
  }

  const handleFontFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setError(null)
    setBusy(true)
    const taken = new Set(assets.map((a) => a.name))
    try {
      for (const file of Array.from(files)) {
        const { dataUrl, fileName } = await fileToFontAssetDataUrl(file)
        const name = uniqueAssetName(file.name.replace(/\.[^.]+$/, ''), taken)
        // O nome do arquivo vai junto: o store cruza a extensão com o MIME e os bytes.
        const err = addAsset({
          name,
          dataUrl,
          kind: 'font',
          originalFileName: fileName,
          source: 'upload',
        })
        if (err) {
          setError(err)
          break
        }
        for (const asset of storeApi.getState().project?.assets ?? []) taken.add(asset.name)
        taken.add(name)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao processar a fonte.')
    } finally {
      setBusy(false)
      if (fontRef.current) fontRef.current.value = ''
    }
  }

  const addFromLibrary = (lib: LibraryAsset) => {
    setError(null)
    const taken = new Set(assets.map((a) => a.name))
    const name = uniqueAssetName(lib.name, taken)
    const err = addAsset({
      name,
      dataUrl: lib.dataUrl,
      width: lib.width,
      height: lib.height,
      source: 'library',
      libId: lib.id,
    })
    if (err) setError(err)
  }

  /**
   * Só pede reimportação quando os DOIS catálogos responderam e nenhum conhece o
   * id: catálogo ausente (aula, admin) ou indisponível não é ambiguidade — "não
   * consultei" e "consultei e ninguém conhece" são respostas diferentes.
   */
  const isOriginUnknown = (asset: ProjectAsset): boolean => {
    const id = personalIdOf(asset)
    return (
      asset.libOrigin === undefined &&
      id !== null &&
      !personalById.has(id) &&
      catalogsComplete &&
      catalogOrigins.has(id) &&
      catalogOrigins.get(id) === null
    )
  }

  const deleteFromProject = (asset: ProjectAsset) => {
    const project = storeApi.getState().project
    if (!project || deleting) return
    if (project.kind !== 'pro') {
      setPendingDeletion({ scope: 'project', id: asset.id, name: asset.name })
      return
    }
    setDeleting(true)
    void prepareProWorkspaceOperation(storeApi, project.id, null, {
      kind: 'material-delete',
      id: asset.id,
    })
      .then((operation) => {
        if (storeApi.getState().project === operation.context.project)
          setPendingDeletion({ scope: 'project', id: asset.id, name: asset.name, operation })
      })
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : 'Não foi possível conferir o material.'),
      )
      .finally(() => setDeleting(false))
  }

  const handleRename = (asset: ProjectAsset, value: string) => {
    if (value === asset.name) return
    const err = renameAsset(asset.id, value)
    if (err) setError(err)
    else setError(null)
  }

  // A capa do card: grava o nome no projeto e regrava a miniatura NA HORA (a escolhida é
  // derivada da imagem; voltar à automática usa a foto do preview ou a reserva). Escolher uma
  // imagem que NÃO dá miniatura (não decodifica, ou maior que o teto mesmo reduzida) DESFAZ a
  // escolha e avisa: sem isso a aba dizia "Capa do jogo" e o card seguia com a foto antiga.
  // Voltar à automática nunca é desfeito (a foto do preview pode simplesmente ainda não existir).
  const handleSetCover = (asset: ProjectAsset | null) => {
    const err = setCoverAsset(asset ? asset.id : null)
    if (err) {
      setError(err)
      return
    }
    setError(null)
    const project = storeApi.getState().project
    if (!project) return
    void (
      captureThumb ? captureThumb(project) : captureAndStoreProjectThumb(project, runtimeCapture)
    ).then((stored) => {
      if (stored || !asset) return
      // Só desfaz a escolha que ainda é a vigente (a criança pode ter escolhido outra no meio).
      const current = storeApi.getState().project
      if (current?.id !== project.id || current.coverAssetName !== asset.name) return
      setCoverAsset(null)
      setError(t('assets.cover.failed'))
    })
  }

  // Quais abas existem. ⚠️ A de modelos 3D aparece por TRÊS motivos independentes,
  // e cada um já custou caro em algum lugar desta base:
  // 1. há quem consuma 3D instalado — o caso normal;
  // 2. o projeto TEM arquivo 3D — um órfão precisa continuar gerenciável (era a
  //    régua da seção antiga, que aparecia por conteúdo, não por extensão);
  // 3. o host deu o "Trazer do Molda" — a aba é o ENDEREÇO dele, e sem ela o
  //    botão sumiria justamente para quem ainda não instalou nada de 3D (inclusive
  //    para trazer TEXTURA, que é imagem e sempre entra).
  const has3DTab = has3DMaterials || Boolean(moldaLibrary)
  const tabs: AssetsTabItem[] = [
    { id: 'images', label: t('assets.tab.images'), icon: '🖼️' },
    { id: 'sounds', label: t('assets.tab.sounds'), icon: '🔊' },
    ...(has3DTab ? [{ id: 'models3d' as const, label: t('assets.tab.models3d'), icon: '🧊' }] : []),
    // Só o Raylib abre fonte própria; uma fonte que sobrou (extensão trocada) segue gerenciável.
    ...(usesRaylib || fonts.length > 0
      ? [{ id: 'fonts' as const, label: t('assets.tab.fonts'), icon: '🔤' }]
      : []),
  ]
  // A aba pedida pode ter deixado de existir (a criança removeu a extensão 3D e
  // apagou os modelos com a janela aberta): cai para a primeira, nunca em branco.
  const activeTab: AssetsTab = tabs.some((item) => item.id === selectedTab) ? selectedTab : 'images'

  // ⚠️ O fallback acima não pode ficar só na janela: a aba pode sumir COM a janela
  // aberta (excluir o último .glb de um projeto sem extensão 3D, que é o caminho do
  // próprio teste do órfão). Sem avisar o host, a store continuava em 'models3d' e
  // NENHUMA porta do menu aparecia ligada — e a porta "Imagens" precisava de dois
  // cliques para fechar a janela, contrariando a regra da própria store.
  useEffect(() => {
    if (activeTab !== selectedTab) {
      setSelectedTab(activeTab)
      onTabChange(activeTab)
    }
  }, [activeTab, selectedTab, onTabChange])

  return (
    <Modal
      open={open}
      // Com a página "Trazer" aberta, o Esc e o fundo voltam aos materiais (não fecham tudo).
      onClose={
        sonoraOpen && usaPagina
          ? () => showSonora(false)
          : trazerPagina
            ? () => setTrazerPagina(null)
            : onClose
      }
      title={t('assets.title')}
      // O `!` vence o `max-w-[640px]` da base do Modal (o `cn` só junta as classes).
      className={trazerPagina ? 'w-[1180px] max-w-[96vw]!' : 'w-[680px] max-w-[92vw]'}
      closeLabel="Fechar"
      kids={{ largura: trazerPagina ? 'inteira' : 'larga' }}
    >
      {!hasProject ? (
        <p className="text-sm text-sz-fg-soft">Abra um projeto para gerenciar os materiais.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Os inputs de arquivo moram na CASCA (e não na aba que os usa) porque
              o `value` precisa sobreviver à troca de aba enquanto o navegador ainda
              está lendo os arquivos escolhidos. */}
          {allowUpload ? (
            <>
              <input
                ref={fileRef}
                id={fileInputId}
                type="file"
                name="project-image-files"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => void handleFiles(e.target.files)}
              />
              <input
                ref={soundRef}
                type="file"
                name="project-audio-files"
                accept="audio/*"
                multiple
                className="hidden"
                onChange={(e) => void handleAudioFiles(e.target.files)}
              />
              {usesRaylib ? (
                <input
                  ref={fontRef}
                  type="file"
                  name="project-font-files"
                  accept=".ttf,.otf"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleFontFiles(e.target.files)}
                />
              ) : null}
              {has3DExtension ? (
                <input
                  ref={modelRef}
                  type="file"
                  name="project-3d-files"
                  accept={usesRaylib ? '.glb' : '.glb,.hdr'}
                  multiple
                  className="hidden"
                  onChange={(e) => void handle3DFiles(e.target.files)}
                />
              ) : null}
            </>
          ) : null}

          {sonoraOpen && usaPagina && sonoraLibrary && author ? (
            <Suspense fallback={null}>
              <SonoraItems
                back={() => showSonora(false)}
                onBrought={(nome) => {
                  showSonora(false)
                  selectTab('sounds')
                  setTrouxe(t('trazer.trouxe', { nome }))
                }}
              />
            </Suspense>
          ) : trazerPagina ? (
            <Suspense fallback={<p role="status">{t('pintaImport.loading')}</p>}>
              <TrazerPagina
                fonte={trazerPagina.fonte}
                cenario={trazerPagina.cenario}
                inventor={studioConfig.inventor}
                onBack={() => setTrazerPagina(null)}
                onImported={() => setPersonalTick((tick) => tick + 1)}
                onBrought={(nome) => {
                  const fonte = trazerPagina.fonte
                  const cenario = trazerPagina.cenario
                  setTrazerPagina(null)
                  // O cenário veio do painel da Cena Viva: a janela dos materiais era só o caminho.
                  if (cenario) return onClose()
                  selectTab(fonte === 'molda' ? 'models3d' : 'images')
                  setTrouxe(t('trazer.trouxe', { nome }))
                }}
              />
            </Suspense>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <AssetsTabStrip
                  items={tabs}
                  active={activeTab}
                  onSelect={selectTab}
                  baseId={tabsBaseId}
                />
                {/* A cota é do PROJETO inteiro, não de um tipo: fica fora das abas. */}
                <span className="sz-materiais__conta text-xs text-sz-fg-soft">
                  {assets.length}/{PROJECT_ASSET_LIMITS.maxAssetsCount} arquivos · {budgetPct}% do
                  espaço
                </span>
              </div>

              {/* No Pro os caminhos para usar no código moram no painel Materiais do trilho
              (redesenho de 11/2026): um lugar só, em vez desta cópia recolhida. */}
              {isPro && materialNotice && (
                <p role="status" className="text-sm">
                  {materialNotice}
                </p>
              )}
              {isPro && pendingMaterialSave && (
                <Button
                  size="sm"
                  disabled={deleting}
                  onClick={() => {
                    setDeleting(true)
                    void retryProApplication(
                      storeApi,
                      pendingMaterialSave.projectId,
                      pendingMaterialSave.id,
                    )
                      .then((receipt) => {
                        if (receipt.status === 'saved') {
                          setPendingMaterialSave(null)
                          setMaterialNotice(
                            'Material removido e recuperação guardada neste aparelho.',
                          )
                        } else setError(receipt.error ?? 'A gravação ainda está pendente.')
                      })
                      .catch((cause: unknown) =>
                        setError(cause instanceof Error ? cause.message : 'A gravação falhou.'),
                      )
                      .finally(() => setDeleting(false))
                  }}
                >
                  Tentar guardar de novo
                </Button>
              )}
              {trouxe ? (
                <p role="status" className="text-sm font-semibold text-sz-fg">
                  {trouxe}
                </p>
              ) : null}
              <p aria-live="polite" className="text-xs text-sz-fg-soft">
                {preparingExample
                  ? `Copiando o desenho "${preparingExample}" para a sua galeria do Pinta…`
                  : ''}
              </p>
              {error && <NotaDaJanela tom="falha">{error}</NotaDaJanela>}

              <div
                role="tabpanel"
                id={`${tabsBaseId}-panel-${activeTab}`}
                aria-labelledby={`${tabsBaseId}-tab-${activeTab}`}
              >
                {activeTab === 'images' ? (
                  <ImagesTab
                    images={images}
                    allowUpload={allowUpload}
                    busy={busy}
                    onUpload={() => fileRef.current?.click()}
                    onOpenPinta={pintaLibrary ? () => abrirPinta(false) : null}
                    onReviewPintaImage={
                      pintaLibrary && isPython
                        ? (asset) => {
                            setPintaTarget(structuredClone(asset))
                            setPintaCenario(false)
                            setPintaOpen(true)
                          }
                        : undefined
                    }
                    onOpenTeam={teamLibrary ? abrirEquipe : null}
                    onConfigureTiles={(asset, mode) => setTileConfig({ asset, mode })}
                    onRename={handleRename}
                    onDelete={deleteFromProject}
                    codeNameOf={codeNameOf}
                    editTargetOf={editTargetOf}
                    onOpenInOrigin={openInOriginApp}
                    isOriginUnknown={isOriginUnknown}
                    personalImages={personalNamespace && !pintaLibrary ? personalImages : null}
                    onAddFromPersonal={addFromPersonal}
                    onEditDrawing={onEditDrawing}
                    coverAssetName={coverAssetName}
                    onSetCover={handleSetCover}
                    onDeletePersonal={(drawing) =>
                      setPendingDeletion({
                        scope: 'personal',
                        namespace: personalNamespace,
                        id: drawing.id,
                        name: drawing.name,
                        regional: drawing.regional && {
                          sha256: drawing.regional.sha256,
                          updatedAt: drawing.updatedAt,
                        },
                      })
                    }
                    // The library pictures are SVG, which the desktop raylib does not open.
                    onAddFromLibrary={usesRaylib ? null : addFromLibrary}
                  />
                ) : null}
                {activeTab === 'sounds' ? (
                  <SoundsTab
                    sounds={sounds}
                    onOpenSonora={
                      sonoraLibrary && author
                        ? () => {
                            setTrouxe(null)
                            if (usaJanelaUnica) setMateriaisDe('sonora')
                            else showSonora(true)
                          }
                        : undefined
                    }
                    allowUpload={allowUpload}
                    busy={busy}
                    pgzero={usesPgzero}
                    raylib={usesRaylib}
                    onUpload={(role) => {
                      audioRoleRef.current = role
                      soundRef.current?.click()
                    }}
                    onRename={handleRename}
                    onDelete={deleteFromProject}
                    codeNameOf={codeNameOf}
                  />
                ) : null}
                {activeTab === 'fonts' ? (
                  <FontsTab
                    fonts={fonts}
                    allowUpload={allowUpload && usesRaylib}
                    busy={busy}
                    onUpload={() => fontRef.current?.click()}
                    onRename={handleRename}
                    onDelete={deleteFromProject}
                    codeNameOf={codeNameOf}
                  />
                ) : null}
                {activeTab === 'models3d' ? (
                  <Models3DTab
                    dadosDeCenario={dadosDeCenario}
                    models3d={models3d}
                    allowUpload={allowUpload}
                    busy={busy}
                    has3DExtension={has3DExtension}
                    onUpload={() => modelRef.current?.click()}
                    onOpenMolda={moldaLibrary ? abrirMolda : null}
                    onOpenTeam={teamLibrary ? abrirEquipe : null}
                    onRename={handleRename}
                    onDelete={deleteFromProject}
                    editTargetOf={editTargetOf}
                    onOpenInOrigin={openInOriginApp}
                    raylib={usesRaylib}
                    codeNameOf={codeNameOf}
                  />
                ) : null}
              </div>
            </>
          )}
        </div>
      )}
      {tileConfig ? (
        <TileConfigDialog
          asset={tileConfig.asset}
          mode={tileConfig.mode}
          onClose={() => setTileConfig(null)}
        />
      ) : null}
      {pintaOpen && pintaLibrary ? (
        <PintaImportDialog
          initialTarget={pintaTarget}
          {...(pintaCenario ? { purpose: 'cenario' as const } : {})}
          onClose={() => {
            setPintaOpen(false)
            // O cenário veio do painel da Cena Viva: a janela dos materiais era só o caminho.
            if (pintaCenario) {
              setPintaCenario(false)
              onClose()
            }
          }}
          onImported={() => setPersonalTick((tick) => tick + 1)}
        />
      ) : null}
      {moldaOpen && moldaLibrary ? (
        <MoldaImportDialog
          onClose={() => setMoldaOpen(false)}
          onImported={() => setPersonalTick((tick) => tick + 1)}
        />
      ) : null}
      {sonoraOpen && !usaPagina && sonoraLibrary && author ? (
        <Suspense fallback={null}>
          <SonoraImport onClose={() => showSonora(false)} />
        </Suspense>
      ) : null}
      {materiaisDe ? (
        <Suspense fallback={null}>
          <TrazerMateriais
            fonteInicial={materiaisDe}
            onClose={() => setMateriaisDe(null)}
            onImported={() => setPersonalTick((tick) => tick + 1)}
          />
        </Suspense>
      ) : null}
      {teamOpen && teamLibrary ? (
        <TeamImportDialog
          onClose={() => setTeamOpen(false)}
          onImported={() => setPersonalTick((tick) => tick + 1)}
        />
      ) : null}
      <ConfirmDialog
        open={pendingDeletion !== null}
        title={
          pendingDeletion?.scope === 'personal'
            ? 'Excluir dos seus desenhos?'
            : 'Excluir do projeto?'
        }
        confirmLabel="Excluir"
        danger
        busy={deleting}
        onCancel={() => setPendingDeletion(null)}
        onConfirm={confirmDeletion}
      >
        {pendingDeletion?.scope === 'personal' ? (
          <p>
            O desenho <strong>{pendingDeletion.name}</strong> será apagado da sua biblioteca. Essa
            ação não pode ser desfeita.
          </p>
        ) : (
          <p>
            O asset <strong>{pendingDeletion?.name}</strong> será removido deste projeto. Blocos ou
            código que usam esse nome podem deixar de funcionar.
          </p>
        )}
        {pendingDeletion?.scope === 'project' &&
          pendingDeletion.operation?.warnings.map((warning) => (
            <p key={warning} className="mt-2 text-sm">
              {warning}
            </p>
          ))}
        {error && (
          <p role="alert" className="mt-2 text-sz-error">
            {error}
          </p>
        )}
      </ConfirmDialog>
    </Modal>
  )
}
