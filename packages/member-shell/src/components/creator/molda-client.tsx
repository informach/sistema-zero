'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { PINTA_MAX_READ_FORMAT_VERSION } from '@sistemazero/core/creations'
// O CSS do Molda (tokens + @theme que GERA as utilitárias mld-*) é carregado pelo
// `@import` em `app/globals.css`, DENTRO do pipeline Tailwind — mesmo gotcha do
// Estúdio/Pensa/Pinta: um JS-import aqui só traria os tokens, sem gerar as utilitárias.
import type {
  MoldaCompletionControl,
  MoldaHostAdapter,
  MoldaInitialModel,
} from '@sistemazero/molda'
import { MOLDA_MAX_READ_VERSION } from '@sistemazero/molda/assets'
import type { MoldaToolAccess } from '@sistemazero/molda/tools'
import { PensaMissionLayout } from '@sistemazero/ui/pensa-mission-panel'
import { RefreshCw } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { concluirMolda } from '../../lib/arquipelago-molda'
import {
  creationSourceFromServer,
  creationsCloudFor,
  type ServerCreationSource,
} from '../../lib/canonical-creations-cloud'
import type { CreationsCloud } from '../../lib/creations-cloud'
import { creatorStorageNamespace } from '../../lib/creator-storage-namespace'
import type { EmbeddedCreationControl } from '../../lib/embedded-creation-control'
import type { HostEditorFrameData } from '../../lib/host-chrome'
import { createInventorPintaSketches } from '../../lib/inventor-pinta-sketches'
import {
  createCloudMirroredMoldaPersistence,
  type MoldaPersistenceLike,
} from '../../lib/molda-cloud-persistence'
import { createCloudMirroredPintaPersistence } from '../../lib/pinta-cloud-persistence'
import { pintaHiddenDrawings } from '../../lib/pinta-hidden-drawings'
import { createStudioGameMarks, MOLDA_MODEL_MARKS_API } from '../../lib/studio-game-marks'
import { EsperaDaFaixa, NaoAbriuDaFaixa } from '../estados/estados-da-faixa'
import { ComAjudaAoLado, useAjudaAoLado } from './ajuda-ao-lado'
import { EMBEDDED_APP_FRAME, EmbeddedAppLoadingBody } from './embedded-app-loading'
import { ExploradorHostDaFerramenta } from './explorador-host'
import { quietGuardianInbox } from './faisca-tool-host'
import { useFocusMode } from './focus-mode'
import { inventorVoiceInput } from './inventor-host'
import { type MoldaGuidePersistence, MoldaMissionGuide } from './molda-mission-guide'
import { PensaMissionBlocked } from './pensa-mission-blocked'
import { usePintaAccount } from './pinta-account-scope'
import { useCreatorPresentationState } from './use-creator-presentation-state'
import { HostChromeAnnouncer, useHostChrome } from './use-host-chrome'
import {
  canOpenPensaMission,
  usePensaMissionHandoff,
  usePensaMissionOutline,
  usePensaMissionSession,
} from './use-pensa-mission-session'
import { renderZappyPlatformListen } from './zappy-platform-listen'

// O pacote é client-only (zustand/WebGL/IndexedDB); carregamos DENTRO de um
// effect (igual ao pinta-client) e o server renderiza só o placeholder.
type MoldaModule = typeof import('@sistemazero/molda')

/**
 * Folga entre o autosave e a subida: um modelo pintado chega a alguns MB de JSON
 * (as peles em base64), e cada pincelada dispara o autosave. Entre o Pinta (2 s) e
 * o Estúdio (10 s).
 */
const MOLDA_CLOUD_IDLE_MS = 5_000

/**
 * Molda embarcado na comunidade kids (produto vendável). O pacote traz a UI inteira
 * (galeria + editores); este host injeta o tema da comunidade, o namespace do
 * PERFIL, o atalho para o Estúdio (o Estúdio PUXA as criações pelo "Trazer do
 * Molda"; não há botão de envio aqui) e a nuvem ("Guardado na sua conta": a fila
 * de subida + o armazenamento local embrulhado no espelho; o pacote segue sem backend).
 */
export function MoldaClient({
  viewerId,
  audience = 'kids',
  frame = null,
  hostBack = true,
  band,
  creationSource,
  studioAvailable,
  cenariosAvailable = false,
  toolAccess = null,
  narrationEnabled = false,
  onCompletionControlChange,
  initialModel,
  voiceInputEnabled = false,
  pintaAvailable = false,
  authorNickname = null,
}: {
  viewerId: string | null
  /** Virada, lote V6: onde as criações moram, pela leitura de acesso da página (o servidor decide). */
  creationSource?: ServerCreationSource
  audience?: 'adult' | 'kids'
  /** A moldura do Família (`familia/src/lib/criar.ts`); só a página adulta manda. */
  frame?: HostEditorFrameData | null
  /** `false` quando o host já mostra a seta de voltar por cima (o cabeçalho do Família). */
  hostBack?: boolean
  band?: AgeBand | null
  studioAvailable: boolean
  /** A oficina de cenários abre para esta pessoa (o members decide): a galeria ganha o atalho. */
  cenariosAvailable?: boolean
  /** O molde de um objeto do Arquipélago: o Molda abre (ou reabre) o modelo com a caixa dele. */
  initialModel?: MoldaInitialModel
  /** As ferramentas do posto (`moldaToolAccessFor`); `null` = tudo liberado. */
  toolAccess?: MoldaToolAccess | null
  narrationEnabled?: boolean
  onCompletionControlChange?: (control: EmbeddedCreationControl | null) => void
  /**
   * O "Falar" do Registro da tela do Inventor: a página do Kids liga com a mesma régua dos outros
   * usos (a fala ligada pelos pais no próprio perfil, fora da sessão de suporte). Padrão desligado.
   */
  voiceInputEnabled?: boolean
  /** O Pinta abre para esta pessoa: a saída do Explorador quando o 3D não abre no aparelho. */
  pintaAvailable?: boolean
  /** O apelido público da sessão de perfil (autoria no Arquivo do Inventor); nunca o nome completo. */
  authorNickname?: string | null
}) {
  const paletteAccount = usePintaAccount(viewerId, audience)
  const { presentation, controls: presentationControls } = useCreatorPresentationState({
    viewerId: viewerId ?? null,
    tool: 'molda',
    band: band ?? (audience === 'adult' ? 'realizador' : null),
  })
  const localNamespace = creatorStorageNamespace(viewerId, audience)
  const [mod, setMod] = useState<MoldaModule | null>(null)
  const [loadError, setLoadError] = useState(false)
  // "Guardado na sua conta": a fila da nuvem (uma por montagem, por perfil) e o
  // armazenamento local EMBRULHADO no espelho — o pacote continua sem backend.
  const [cloud, setCloud] = useState<CreationsCloud | null>(null)
  const moldaControl = useRef<MoldaCompletionControl | null>(null)
  const registerControl = useCallback((value: MoldaCompletionControl | null) => {
    moldaControl.current = value
  }, [])
  useEffect(() => {
    if (!onCompletionControlChange) return
    onCompletionControlChange({
      async concluir() {
        if (!moldaControl.current || !cloud) throw new Error('O Molda ainda não está pronto')
        return concluirMolda(moldaControl.current, cloud)
      },
    })
    return () => onCompletionControlChange(null)
  }, [cloud, onCompletionControlChange])
  // A DESCIDA está em andamento (o wrapper avisa `sync-start`/`sync-end`): selo "buscando…".
  const [syncing, setSyncing] = useState(false)
  const [persistence, setPersistence] = useState<MoldaPersistenceLike | null>(null)
  const [paletteLibrary, setPaletteLibrary] = useState<MoldaHostAdapter['paletteLibrary'] | null>(
    null,
  )
  const paletteBridgeCleanup = useRef<(() => void) | null>(null)
  const selectedPalette = useRef(paletteAccount)
  const renewPalettes = useRef<((account: string | null) => void) | null>(null)
  useEffect(() => {
    selectedPalette.current = paletteAccount
    renewPalettes.current?.(paletteAccount)
  }, [paletteAccount])
  const loadRevision = useRef(0)
  const router = useRouter()
  const { setWorkspaceActive } = useFocusMode()
  // A tela da Faísca: o "Me ajuda" na barra e, com a oficina aberta, sem o menu do Kids.
  const [workspaceOpen, setWorkspaceOpen] = useState(false)
  const { askHelp, ajuda } = useAjudaAoLado('molda', presentation?.band, workspaceOpen, viewerId)
  // Os arquivos que o responsável mandou pela aba "Criações" do Família: a galeria importa como
  // dona e confirma. Só a criança na própria sessão (o BFF recusa o resto).
  const guardianInbox = useMemo(
    () => (audience === 'kids' && viewerId ? quietGuardianInbox('molda', viewerId) : undefined),
    [audience, viewerId],
  )
  // As marcas dos modelos (galeria "Meus modelos" da Faísca, 19/12/2026): o "Tirar daqui" esconde
  // por 30 dias e o nome novo do responsável é aplicado aqui. Só o perfil da criança no Kids.
  const modelMarks = useMemo(
    () =>
      audience === 'kids' && viewerId
        ? createStudioGameMarks({ viewerId, basePath: MOLDA_MODEL_MARKS_API })
        : undefined,
    [audience, viewerId],
  )
  const onWorkspaceChange = useCallback(
    (active: boolean) => {
      setWorkspaceActive(active)
      setWorkspaceOpen(active)
    },
    [setWorkspaceActive],
  )
  // O Molda SEGUE a plataforma (hoje só claro) — sem toggle próprio.
  // ⚠️ O tema escuro não existe nesta plataforma desde 11/09/2026: este valor era uma
  // CONSTANTE calculada por um hook. Trocar por literal é apagar código morto, não mudar
  // comportamento. Se o eixo claro/escuro voltar, ele volta com atributo e hook próprios.
  const theme: 'light' | 'dark' = 'light'
  // Deep link `/molda?criacao=<id>` (o Estúdio abre numa aba nova, com `noopener`,
  // então é query string). Lido no 1º render e limpo da URL logo depois.
  const searchParams = useSearchParams()
  // O guia do Pensa recolhido, lembrado por CRIANÇA e valendo para as três oficinas. Vive AQUI,
  // e não dentro do guia, porque o hook lê a preferência num efeito pós-mount: no guia, que só
  // monta depois do módulo e do handoff, isso pintava o painel aberto por um quadro.
  const [openRequest, setOpenRequest] = useState(() => ({
    assetId: searchParams.get('criacao'),
    revision: 0,
  }))
  const initialAssetId = openRequest.assetId
  const taskId = searchParams.get('missao')
  // A prévia da equipe (`?nivel=`) sobrevive à limpeza: sem ela, a URL nova voltaria a
  // resolver tudo liberado no servidor e a oficina trocaria de ferramentas no meio.
  const [previewLevel] = useState(() => searchParams.get('nivel'))
  const handoff = usePensaMissionHandoff(taskId, 'molda', viewerId)
  // "Continuar no Estúdio" quando a próxima missão é em outra oficina.
  const navigate = useCallback((path: string) => router.push(path), [router])
  const outline = usePensaMissionOutline(handoff.data, viewerId)
  const missionSession = usePensaMissionSession({
    handoff: handoff.data,
    viewerId,
    cloud,
    update: handoff.update,
    retry: handoff.retry,
    navigate,
    narrationEnabled,
    outline,
  })
  useEffect(() => {
    if (!initialAssetId) return
    const keep = new URLSearchParams()
    if (taskId) keep.set('missao', taskId)
    if (previewLevel) keep.set('nivel', previewLevel)
    const query = keep.toString()
    router.replace(query ? `/molda?${query}` : '/molda')
  }, [initialAssetId, router, taskId, previewLevel])
  // O servidor manda um objeto novo a cada render (um `router.refresh`, a limpeza da URL):
  // pelo CONTEÚDO, o adapter só muda quando as ferramentas mudam de fato.
  const accessKey = toolAccess ? JSON.stringify(toolAccess) : null
  const stableAccess = useMemo<MoldaToolAccess | null>(
    () => (accessKey ? (JSON.parse(accessKey) as MoldaToolAccess) : null),
    [accessKey],
  )

  const source = creationSourceFromServer(creationSource)
  const loadMolda = useCallback(async () => {
    const revision = ++loadRevision.current
    const resetPaletteBridge = () => {
      paletteBridgeCleanup.current?.()
      paletteBridgeCleanup.current = null
      renewPalettes.current = null
    }
    resetPaletteBridge()
    setMod(null)
    setLoadError(false)
    setCloud(null)
    setPersistence(null)
    setPaletteLibrary(null)
    setSyncing(false)
    try {
      const [m, p] = await Promise.all([import('@sistemazero/molda'), import('@sistemazero/pinta')])
      if (revision !== loadRevision.current) return
      // Namespace por PERFIL ANTES de montar (mesmo contrato do /estudio e do
      // /pinta): irmãos no mesmo navegador não compartilham a galeria.
      m.setMoldaStorageNamespace(localNamespace)
      // A lista "Minhas paletas" pertence ao perfil do Pinta. O Molda usa a MESMA store
      // e o mesmo espelho de nuvem, inclusive quando o Pinta não está montado nesta rota.
      const connectPalettes = (account: string | null) => {
        paletteBridgeCleanup.current?.()
        const pintaLocal = p.createPintaPersistence({ namespace: localNamespace })
        // An absent account scope means local use, never a downgrade to the legacy palette API.
        const pintaCloud =
          viewerId && account
            ? creationsCloudFor(source, {
                tool: 'pinta',
                pintaPaletteWriteEnabled: true,
                audience,
                maxFormatVersion: PINTA_MAX_READ_FORMAT_VERSION,
                viewerId,
              })
            : null
        const mirroredPinta =
          pintaCloud && viewerId
            ? createCloudMirroredPintaPersistence({
                local: pintaLocal,
                cloud: pintaCloud,
                viewerId,
                localNamespace,
                isAssetOpen: p.isPintaAssetOpen,
                subscribeAssetOpenState: p.subscribePintaAssetOpenState,
              })
            : null
        const pintaPersistence = mirroredPinta ?? pintaLocal
        const sharedPalettes = p.createPaletteLibraryStore(pintaPersistence)
        const detachPalettes = sharedPalettes.getState().attachPersistence()
        void sharedPalettes.getState().load()
        // Busca só a biblioteca do perfil; abrir o Molda não baixa desenhos do Pinta.
        if (mirroredPinta) void mirroredPinta.syncPaletteLibrary?.().catch(() => {})
        paletteBridgeCleanup.current = () => {
          detachPalettes()
          mirroredPinta?.dispose?.()
          if (pintaCloud)
            void pintaCloud.flush({ timeoutMs: 5000 }).finally(() => pintaCloud.dispose())
        }
        setPaletteLibrary(sharedPalettes)
      }
      renewPalettes.current = connectPalettes
      connectPalettes(selectedPalette.current)
      const local = m.createMoldaPersistence({ namespace: localNamespace })
      // Só com PERFIL: sem sessão de perfil não há dono na nuvem, e o Molda abre
      // como sempre (só local).
      if (viewerId) {
        // `viewerId` vai em toda chamada (`x-sz-viewer`): o BFF recusa se a sessão já
        // trocou de perfil (irmão que entrou no meio de um upload em voo).
        const nextCloud = creationsCloudFor(source, {
          tool: 'molda',
          maxFormatVersion: MOLDA_MAX_READ_VERSION,
          viewerId,
          idleMs: MOLDA_CLOUD_IDLE_MS,
        })
        // O desligar da fila ANTERIOR é o cleanup do efeito `[cloud]` (nunca dentro do
        // updater: efeito colateral em updater roda duas vezes no StrictMode).
        setCloud(nextCloud)
        setPersistence(
          createCloudMirroredMoldaPersistence({
            local,
            // A geração seguinte entra no MESMO espelho. Sem ela, uma criação promovida
            // sairia do inventário v1 e a reconciliação a leria como ausente.
            sceneSource: m.createMoldaSceneCloudSource(),
            cloud: nextCloud,
            viewerId,
            localNamespace,
            // A descida não grava por baixo de uma criação ABERTA no editor — e, ao fechar
            // uma que ficou pulada, traz a versão da nuvem na hora.
            isAssetOpen: m.isMoldaAssetOpen,
            subscribeAssetOpenState: m.subscribeMoldaAssetOpenState,
          }),
        )
      } else {
        setPersistence(local)
      }
      setMod(m)
    } catch {
      if (revision !== loadRevision.current) return
      resetPaletteBridge()
      setLoadError(true)
    }
  }, [viewerId, localNamespace, audience, source])

  useEffect(() => {
    void loadMolda()
    return () => {
      loadRevision.current += 1
      paletteBridgeCleanup.current?.()
      paletteBridgeCleanup.current = null
      renewPalettes.current = null
    }
  }, [loadMolda])

  // Ao sair da página (ou trocar de fila), o que estiver pendente sobe INTEIRO e só
  // então a fila fecha: `dispose()` antes do fim do `flush` deixava só um item subir.
  // A troca de perfil no meio é barrada pelo BFF (`x-sz-viewer` ≠ sessão → 409).
  useEffect(() => {
    if (!cloud) return
    return () => {
      // Com teto: sem internet a fila espera o backoff e a antiga nunca fecharia (idas e
      // vindas na SPA acumulavam filas vivas). O que ficar sobe na próxima carga (reconcilia).
      void cloud.flush({ timeoutMs: 5000 }).finally(() => cloud.dispose())
    }
  }, [cloud])

  // O selo acompanha a descida (a galeria já abriu com o local; as criações de outro
  // aparelho vão chegando). Ao trocar de persistência (perfil), a antiga desliga o que
  // escutava por fora.
  useEffect(() => {
    if (!persistence) return
    const unsubscribe = persistence.subscribe?.((event) => {
      if (event.type === 'sync-start') setSyncing(true)
      else if (event.type === 'sync-end') setSyncing(false)
    })
    return () => {
      unsubscribe?.()
      persistence.dispose?.()
    }
  }, [persistence])

  const planParts = useMemo(
    () =>
      (missionSession?.assetSlots ?? [])
        .filter((item) => item.kind === 'model')
        .map((item) => ({ id: item.id, name: item.name })),
    [missionSession],
  )
  // A tela do Inventor (17/12/2026): o "Falar" do Registro (texto da criança, nunca a voz da
  // plataforma) e o "Esboço do Pinta" (a galeria do Pinta do mesmo perfil). Só no Kids.
  const renderVoiceInput = useMemo(
    () =>
      inventorVoiceInput(
        viewerId,
        audience === 'kids' && voiceInputEnabled,
        'Molda: registro do meu modelo',
      ),
    [viewerId, audience, voiceInputEnabled],
  )
  const pintaSketches = useMemo(
    () =>
      audience === 'kids'
        ? createInventorPintaSketches(localNamespace, {
            // Os desenhos tirados da galeria do Pinta não aparecem (19/12/2026).
            ...(viewerId ? { hidden: pintaHiddenDrawings(viewerId) } : {}),
          })
        : undefined,
    [audience, localNamespace, viewerId],
  )
  const adapter = useMemo<MoldaHostAdapter>(
    () => ({
      theme,
      presentation,
      presentationControls,
      // O "Ouvir" da tela da Faísca: a voz do Zappy (ElevenLabs) nas frases fixas da oficina.
      renderPlatformListen: renderZappyPlatformListen,
      ...(paletteLibrary ? { paletteLibrary } : {}),
      ...(guardianInbox ? { guardianInbox } : {}),
      ...(modelMarks ? { modelMarks } : {}),
      // O Plano do Construtor (proposta de 17/12/2026): os modelos que a missão do Pensa pediu ao
      // Molda. Fora de uma missão, a criança cria a lista na própria tela.
      ...(planParts.length ? { planParts } : {}),
      ...(renderVoiceInput ? { renderVoiceInput } : {}),
      ...(authorNickname ? { authorNickname } : {}),
      ...(pintaSketches ? { pintaSketches } : {}),
      studioOwned: studioAvailable,
      onOpenStudio: () => router.push('/estudio'),
      ...(cenariosAvailable ? { onOpenCenarios: () => router.push('/molda/cenarios') } : {}),
      ...(initialAssetId ? { initialAssetId } : {}),
      ...(initialModel ? { initialModel } : {}),
      // As ferramentas de profissional abrem por posto; trancar tira a autoria, nunca a leitura.
      ...(stableAccess ? { toolAccess: stableAccess } : {}),
      // A volta da ponte: salvar aqui atualiza a criação que JÁ está no Estúdio, e de lá
      // ela entra sozinha nos jogos (a sincronia é do Studio). ⚠️ A guarda do
      // `getPersonalAsset` é a regra do recurso (igual ao Pinta): sem ela, TODA criação
      // cairia na biblioteca do Estúdio sozinha e o "Trazer do Molda" deixaria de ser a
      // decisão explícita que é hoje.
      canResyncToStudio: async (id) => {
        const namespace = localNamespace
        const bridge = await import('@sistemazero/studio/personal-assets')
        return Boolean(await bridge.getPersonalAsset(id, { namespace }))
      },
      resyncToStudio: async (asset) => {
        const namespace = localNamespace
        const bridge = await import('@sistemazero/studio/personal-assets')
        if (!(await bridge.getPersonalAsset(asset.id, { namespace }))) {
          return { updated: false, reason: 'not-linked' }
        }
        const result = await bridge.savePersonalAsset(
          {
            id: asset.id,
            name: asset.name,
            kind: asset.kind,
            origin: 'molda',
            dataUrl: asset.dataUrl,
            originalFileName: asset.originalFileName,
            ...(asset.width !== undefined ? { width: asset.width } : {}),
            ...(asset.height !== undefined ? { height: asset.height } : {}),
          },
          { namespace },
        )
        if (!result.ok) {
          return {
            updated: false,
            reason: 'failed',
            error: result.error ?? 'Não consegui atualizar esta criação no Estúdio.',
          }
        }
        return { updated: true }
      },
    }),
    // ⚠️ `theme` saiu do dep array: ele virou constante quando o tema escuro deixou de existir
    // nesta plataforma (o hook que o calculava era código morto).
    [
      guardianInbox,
      modelMarks,
      planParts,
      studioAvailable,
      presentation,
      presentationControls,
      cenariosAvailable,
      router,
      initialAssetId,
      initialModel,
      stableAccess,
      localNamespace,
      paletteLibrary,
      renderVoiceInput,
      authorNickname,
      pintaSketches,
    ],
  )

  // O selo "Guardado na sua conta", a seta da galeria e o sinal da conta ficam na
  // barra do Molda. O menu lateral é da alça do shell Kids (`hostChrome.menu` é null).
  const { chrome: hostChrome, announcement } = useHostChrome({
    cloud,
    syncing,
    askHelp,
    frame,
    hostBack,
  })

  return (
    // ⚠️ A moldura é COMPARTILHADA com o `loading.tsx` da rota (ver
    // `embedded-app-loading.tsx`): sem card, porque o Molda é uma SEÇÃO da
    // comunidade, e idêntica à da espera anterior — é o que faz a troca ser
    // invisível em vez de um piscar.
    <div className={EMBEDDED_APP_FRAME}>
      {loadError ? (
        <NaoAbriuDaFaixa
          ferramenta="molda"
          tentarDeNovo={() => void loadMolda()}
          padrao={
            <div className="grid flex-1 place-items-center p-6 text-center">
              <div className="flex max-w-sm flex-col items-center gap-3">
                <p className="font-semibold">Não consegui carregar o Molda.</p>
                <button
                  type="button"
                  onClick={() => void loadMolda()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 font-bold text-primary-foreground"
                >
                  <RefreshCw className="size-4" /> Tentar de novo
                </button>
              </div>
            </div>
          }
        />
      ) : mod === null ? (
        <EmbeddedAppLoadingBody label="Carregando o Molda…" ferramenta="molda" />
      ) : taskId && handoff.status !== 'success' ? (
        <div className="grid flex-1 place-content-center gap-4 p-6">
          {handoff.error ? (
            <p role="status">{handoff.error}</p>
          ) : (
            <EsperaDaFaixa ferramenta="pensa" frase="Buscando o Guia do Pensa" />
          )}
          {handoff.status === 'error' ? (
            <button
              type="button"
              onClick={handoff.retry}
              className="min-h-11 rounded-xl border px-4 font-bold"
            >
              Tentar novamente
            </button>
          ) : null}
        </div>
      ) : handoff.data && !canOpenPensaMission(handoff.data) ? (
        // A missão é de quem programa (ou de outra artista que já começou): sem o guia e sem
        // concluir, com o caminho de volta ao plano.
        <PensaMissionBlocked
          reason={handoff.data.availability.message}
          onBackToPlan={() =>
            router.push(`/pensa?plano=${encodeURIComponent(handoff.data!.project.id)}`)
          }
        />
      ) : (
        <>
          {/* A região viva do selo fica no HOST (sempre montada; só offline/erro falam). */}
          <HostChromeAnnouncer text={announcement} />
          {/* A missão do Pensa é uma coluna PRÓPRIA à direita (ou uma faixa embaixo, na tela
              estreita): nunca cobre as ferramentas, o palco nem Peças e propriedades, que
              encolhem juntos no espaço que sobra. */}
          <PensaMissionLayout
            panel={
              missionSession && persistence ? (
                <MoldaMissionGuide
                  session={missionSession}
                  persistence={persistence}
                  onOpenAsset={(assetId) =>
                    setOpenRequest((current) => ({ assetId, revision: current.revision + 1 }))
                  }
                  hasOpenCreation={async () => {
                    const gallery: MoldaGuidePersistence = persistence
                    const all = gallery.listSummaries
                      ? await gallery.listSummaries()
                      : await gallery.loadAll()
                    return all.some((asset) => mod.isMoldaAssetOpen(asset.id))
                  }}
                />
              ) : null
            }
          >
            {/* O wrapper dá ao `h-full` do Molda uma altura definida. ⚠️ O Provider vem do MESMO
                módulo do `import()` que montou o app: dois módulos seriam dois contextos. */}
            <div className="flex min-h-0 flex-1 flex-col">
              <ExploradorHostDaFerramenta
                viewerId={viewerId}
                enabled={audience === 'kids'}
                voice={voiceInputEnabled}
                context="Molda: o nome do meu modelo"
                pinta={pintaAvailable}
              >
                <ComAjudaAoLado ajuda={ajuda}>
                  <mod.MoldaHostChromeProvider value={hostChrome}>
                    <mod.MoldaApp
                      onCompletionControlChange={registerControl}
                      key={openRequest.revision}
                      adapter={adapter}
                      onWorkspaceChange={onWorkspaceChange}
                      {...(persistence ? { persistence } : {})}
                    />
                  </mod.MoldaHostChromeProvider>
                </ComAjudaAoLado>
              </ExploradorHostDaFerramenta>
            </div>
          </PensaMissionLayout>
        </>
      )}
    </div>
  )
}
