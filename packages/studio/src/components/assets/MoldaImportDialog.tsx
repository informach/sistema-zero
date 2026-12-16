import { type JSX, useEffect, useMemo, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { ProjectAsset } from '#core'
import { Button, Modal } from '#ui'
import { personalIdOf } from '../../asset-library/personalSync'
import { isPythonProject } from '../../core/editableProject'
import { projectUsesRaylib } from '../../core/raylibMediaPaths'
import { normalizeSearchText } from '../../core/searchText'
import { captureProjectStorageScope } from '../../state/projectStorageRuntime'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { useStudioConfig } from '../../studio/config'
import { useT } from '../../studio/i18n'
import { type StudioMoldaCreationSummary, useStudioMoldaLibrary } from '../../studio/molda-library'
import { addMoldaCreationToProject, raylibReadyCreation } from './addCreationToProject'
import {
  FAISCA_MODELO_NAO_ENTROU,
  FAISCA_MODELOS_NAO_VIERAM,
  FaiscaImportFailure,
} from './FaiscaImportFailure'
import { creation3DNoteKey, creationBlockedFor3D, projectHas3DConsumer } from './has3DConsumer'
import { MoldaScenesPanel } from './MoldaScenesPanel'

/**
 * Modal "Trazer do Molda" — o fluxo PULL das criações 3D: lista TODAS as criações da
 * galeria do Molda (via o adapter do host), com busca por nome e selo do tipo, e
 * importa a escolhida direto para o projeto. Clone do `PintaImportDialog`, chaveado
 * pelo TIPO: a textura vira imagem (`image`) e entra sempre; modelo (`.glb`) e céu
 * (`.hdr`) só entram quando o projeto tem quem os consuma (Jogo 3D, Jogo 3D Avançado,
 * Mundo 3D ou Canvas 3D) — senão o botão fica desabilitado com a dica de instalar.
 *
 * Fica ABERTA após adicionar (dá para trazer vários); o selo "✓ no projeto" (derivado
 * do `libId personal:<id>` dos assets do projeto) atualiza na hora.
 */
export interface MoldaImportDialogProps {
  onClose: () => void
  /** Chamado após um import bem-sucedido (o painel re-lista a biblioteca pessoal). */
  onImported?: () => void
}

/** Filtro puro da busca (nome, sem acento/caixa). */
export function filterMoldaCreations(
  creations: readonly StudioMoldaCreationSummary[],
  query: string,
): StudioMoldaCreationSummary[] {
  const q = normalizeSearchText(query.trim())
  if (!q) return [...creations]
  return creations.filter((c) => normalizeSearchText(c.name).includes(q))
}

/** Modelo e céu precisam de um consumidor 3D no projeto; a textura é uma imagem comum. */
export function moldaCreationNeeds3D(kind: StudioMoldaCreationSummary['kind']): boolean {
  return kind !== 'texture'
}

const KIND_LABEL_KEY: Record<StudioMoldaCreationSummary['kind'], string> = {
  model: 'moldaImport.kind.model',
  texture: 'moldaImport.kind.texture',
  sky: 'moldaImport.kind.sky',
}

/** Emoji do tipo — fallback visual quando a criação não tem miniatura. */
const KIND_EMOJI: Record<StudioMoldaCreationSummary['kind'], string> = {
  model: '🧊',
  texture: '🧱',
  sky: '🌤️',
}

const EMPTY_ASSETS: ProjectAsset[] = []

type LoadState =
  | { phase: 'loading' }
  | { phase: 'error' }
  | { phase: 'ready'; creations: StudioMoldaCreationSummary[] }

export function MoldaImportDialog({ onClose, onImported }: MoldaImportDialogProps): JSX.Element {
  const t = useT()
  // Faísca: a falha vira o cartão grande com "Tentar de novo" e "Voltar ao jogo" (canvas parte 2).
  const faisca = useStudioConfig().faisca === true
  const adapter = useStudioMoldaLibrary()
  const storeApi = useProjectStoreApi()
  const { assets, has3D, raylib, projectId } = useProjectStore(
    useShallow((s) => ({
      assets: s.project?.assets ?? EMPTY_ASSETS,
      projectId: s.project?.id,
      has3D: projectHas3DConsumer(s.project),
      raylib: !!s.project && isPythonProject(s.project) && projectUsesRaylib(s.project),
    })),
  )
  const gate = { has3D, raylib }

  const [load, setLoad] = useState<LoadState>({ phase: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [review, setReview] = useState<{
    creation: StudioMoldaCreationSummary
    token: string
    losses: string[]
  } | null>(null)
  const [modo, setModo] = useState<'criacoes' | 'cenarios'>('criacoes')
  const [cenariosDisponiveis, setCenariosDisponiveis] = useState(false)
  const [erroDeAcesso, setErroDeAcesso] = useState<string | null>(null)
  const [tentativaDeAcesso, setTentativaDeAcesso] = useState(0)
  const owner = useMemo(
    () => ({
      adapter,
      projectId,
      storeApi,
      active: true,
      busy: false,
      controller: new AbortController(),
    }),
    [adapter, projectId, storeApi],
  )
  useEffect(() => {
    owner.active = true
    if (owner.controller.signal.aborted) owner.controller = new AbortController()
    owner.busy = false
    setBusyId(null)
    setReview(null)
    setError(null)
    return () => {
      owner.active = false
      owner.controller.abort()
    }
  }, [owner])
  useEffect(() => {
    void tentativaDeAcesso
    const controller = new AbortController()
    setCenariosDisponiveis(false)
    setErroDeAcesso(null)
    setModo('criacoes')
    adapter?.cenarios?.disponivel({ signal: controller.signal }).then(
      (aberto) => {
        if (!controller.signal.aborted) setCenariosDisponiveis(aberto)
      },
      (e: unknown) => {
        if (!controller.signal.aborted)
          setErroDeAcesso(e instanceof Error ? e.message : t('moldaScenes.accessError'))
      },
    )
    return () => controller.abort()
  }, [adapter, tentativaDeAcesso, t])

  useEffect(() => {
    if (!adapter || modo !== 'criacoes') return
    // `reloadKey` re-dispara a listagem no "Tentar de novo".
    void reloadKey
    // StrictMode monta→limpa→monta: a flag descarta a resposta da montagem morta.
    let cancelled = false
    const controller = new AbortController(),
      signal = AbortSignal.any([controller.signal, owner.controller.signal])
    setLoad({ phase: 'loading' })
    adapter
      .list({ signal })
      .then((creations) => {
        if (!cancelled) setLoad({ phase: 'ready', creations })
      })
      .catch(() => {
        if (!cancelled) setLoad({ phase: 'error' })
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [adapter, reloadKey, modo, owner])

  // Quais criações já estão NESTE projeto (o elo é o libId `personal:<id>`).
  const inProject = new Set(assets.map((a) => personalIdOf(a)).filter(Boolean))

  const handleAdd = async (
    creation: StudioMoldaCreationSummary,
    acceptedReview?: string,
  ): Promise<void> => {
    if (!adapter || owner.busy || !owner.active) return
    owner.busy = true
    const lifetime = owner.controller.signal,
      scope = captureProjectStorageScope(),
      signal = AbortSignal.any([lifetime, ...(scope.signal ? [scope.signal] : [])])
    const current = () =>
      owner.active &&
      !signal.aborted &&
      scope === captureProjectStorageScope() &&
      owner.storeApi.getState().project?.id === owner.projectId
    setBusyId(creation.id)
    setError(null)
    setReview(null)
    try {
      const result = await adapter.import(creation.id, {
        signal,
        ...(acceptedReview ? { acceptedReview } : {}),
      })
      if (!current()) return
      if (!result.ok) {
        if (result.code === 'needs-review' && result.review) {
          setReview({ creation, ...result.review })
          return
        }
        setError(result.error)
        if (result.code === 'not-found' && load.phase === 'ready') {
          // Apagada no Molda entre listar e importar → o card sai da lista.
          setLoad({
            phase: 'ready',
            creations: load.creations.filter((c) => c.id !== creation.id),
          })
        }
        return
      }
      // O MESMO "adicionar ao projeto" do Pinta e da equipe (o elo `personal:<id>` + a origem
      // Molda, e a validação do store cruzando extensão × MIME × assinatura).
      const ready = await raylibReadyCreation(result.asset, raylib)
      if (!current()) return
      const err = addMoldaCreationToProject(owner.storeApi.getState(), ready)
      if (err) {
        setError(err)
        return
      }
      onImported?.()
    } catch {
      if (current()) setError(t('moldaImport.importError'))
    } finally {
      if (owner.controller.signal === lifetime) {
        owner.busy = false
        if (owner.active) setBusyId(null)
      }
    }
  }

  const visible = load.phase === 'ready' ? filterMoldaCreations(load.creations, query) : []
  const someoneNeeds3D = visible.some((c) => creationBlockedFor3D(c.kind, gate))

  return (
    <Modal
      open
      onClose={onClose}
      title={t('moldaImport.title')}
      className="w-[680px] max-w-[92vw]"
      footer={
        <Button variant="ghost" size="sm" onClick={onClose}>
          {t('moldaImport.close')}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        {erroDeAcesso && (
          <div role="alert" className="text-sm text-sz-fg-soft">
            <p>{erroDeAcesso}</p>
            <Button size="sm" variant="ghost" onClick={() => setTentativaDeAcesso((v) => v + 1)}>
              {t('moldaImport.retry')}
            </Button>
          </div>
        )}
        {cenariosDisponiveis && adapter?.cenarios && (
          <fieldset
            aria-label={t('moldaScenes.source')}
            className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0"
          >
            <Button
              variant={modo === 'criacoes' ? 'primary' : 'subtle'}
              aria-pressed={modo === 'criacoes'}
              onClick={() => setModo('criacoes')}
            >
              {t('moldaScenes.creations')}
            </Button>
            <Button
              variant={modo === 'cenarios' ? 'primary' : 'subtle'}
              aria-pressed={modo === 'cenarios'}
              onClick={() => setModo('cenarios')}
            >
              {t('moldaScenes.title')}
            </Button>
          </fieldset>
        )}
        {modo === 'cenarios' && adapter?.cenarios ? (
          <MoldaScenesPanel fonte={adapter.cenarios} has3D={has3D} onImported={onImported} />
        ) : (
          <>
            <p className="text-sm text-sz-fg-soft">{t('moldaImport.subtitle')}</p>

            <input
              type="search"
              name="molda-creation-search"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              aria-label={t('moldaImport.search.label')}
              placeholder={t('moldaImport.search.placeholder')}
              className="h-9 min-w-0 rounded-md border border-sz-border bg-sz-bg px-3 text-sm font-normal text-sz-fg outline-none focus:border-sz-accent"
            />

            {error && faisca ? (
              <FaiscaImportFailure
                titulo={FAISCA_MODELO_NAO_ENTROU}
                tecnico={error}
                onBack={onClose}
              />
            ) : error ? (
              <p
                role="alert"
                className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400"
              >
                {error}
              </p>
            ) : null}

            {review && (
              <section
                aria-label={t('moldaImport.review.title')}
                className="rounded-md border border-sz-border p-3"
              >
                <p className="text-sm font-semibold">
                  {t('moldaImport.review.title')}: {review.creation.name}
                </p>
                <p className="text-sm">{t('moldaImport.review.hint')}</p>
                <ul className="list-disc pl-5 text-sm">
                  {review.losses.map((loss) => (
                    <li key={loss}>{loss}</li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    disabled={busyId !== null}
                    onClick={() => void handleAdd(review.creation, review.token)}
                  >
                    {t('moldaImport.review.accept')}
                  </Button>
                  <Button variant="ghost" onClick={() => setReview(null)}>
                    {t('moldaImport.review.cancel')}
                  </Button>
                </div>
              </section>
            )}

            {someoneNeeds3D ? (
              <p role="note" className="text-xs text-sz-fg-soft">
                {t(creation3DNoteKey(gate))}
              </p>
            ) : null}

            {load.phase === 'loading' ? (
              <p role="status" className="text-sm text-sz-fg-soft">
                {t('moldaImport.loading')}
              </p>
            ) : null}

            {load.phase === 'error' && faisca ? (
              <FaiscaImportFailure
                titulo={FAISCA_MODELOS_NAO_VIERAM}
                onRetry={() => setReloadKey((k) => k + 1)}
                onBack={onClose}
              />
            ) : load.phase === 'error' ? (
              <div role="alert" className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-sz-fg-soft">{t('moldaImport.loadError')}</p>
                <Button variant="subtle" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
                  {t('moldaImport.retry')}
                </Button>
              </div>
            ) : null}

            {load.phase === 'ready' && load.creations.length === 0 ? (
              <p className="text-sm text-sz-fg-soft">{t('moldaImport.empty')}</p>
            ) : null}

            {load.phase === 'ready' && load.creations.length > 0 && visible.length === 0 ? (
              <p className="text-sm text-sz-fg-soft">{t('moldaImport.noResults')}</p>
            ) : null}

            {visible.length > 0 ? (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {visible.map((creation) => {
                  const added = inProject.has(creation.id)
                  const blocked = creationBlockedFor3D(creation.kind, gate)
                  return (
                    <li
                      key={creation.id}
                      className="flex flex-col gap-2 rounded-md border border-sz-border bg-sz-panel-soft p-2"
                    >
                      <div className="flex items-center gap-2">
                        {creation.thumbDataUrl ? (
                          <img
                            src={creation.thumbDataUrl}
                            alt=""
                            width={48}
                            height={48}
                            loading="lazy"
                            className="h-12 w-12 shrink-0 rounded bg-sz-bg object-contain"
                            style={
                              creation.kind === 'texture'
                                ? { imageRendering: 'pixelated' }
                                : undefined
                            }
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-sz-bg text-2xl"
                          >
                            {KIND_EMOJI[creation.kind]}
                          </span>
                        )}
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span
                            className="truncate font-mono text-xs text-sz-fg"
                            title={creation.name}
                          >
                            {creation.name}
                          </span>
                          <span className="text-[10px] text-sz-fg-soft">
                            {t(KIND_LABEL_KEY[creation.kind])}
                          </span>
                        </div>
                      </div>
                      <div className="flex min-h-8 items-center justify-end gap-2">
                        {/* Já no projeto → SÓ o selinho (mesma decisão do Pinta: sem
                        "Adicionar de novo"). */}
                        {added ? (
                          <span className="inline-flex items-center text-xs font-semibold text-emerald-500">
                            {t('moldaImport.inProject')}
                          </span>
                        ) : (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={busyId !== null || blocked}
                            title={blocked ? t(creation3DNoteKey(gate)) : undefined}
                            onClick={() => void handleAdd(creation)}
                          >
                            {busyId === creation.id
                              ? t('moldaImport.adding')
                              : t('moldaImport.add')}
                          </Button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : null}
          </>
        )}
      </div>
    </Modal>
  )
}
