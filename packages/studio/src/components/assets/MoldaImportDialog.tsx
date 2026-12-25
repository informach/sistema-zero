import { type JSX, useEffect, useState } from 'react'
import { Button, Modal, NotaDaJanela } from '#ui'
import { normalizeSearchText } from '../../core/searchText'
import { useStudioConfig } from '../../studio/config'
import { useT } from '../../studio/i18n'
import type { StudioMoldaCreationSummary } from '../../studio/molda-library'
import {
  FAISCA_MODELO_NAO_ENTROU,
  FAISCA_MODELOS_NAO_VIERAM,
  FaiscaImportFailure,
} from './FaiscaImportFailure'
import { creation3DNoteKey, creationBlockedFor3D } from './has3DConsumer'
import { useMoldaImporter } from './importers/useMoldaImporter'
import { MoldaScenesPanel } from './MoldaScenesPanel'
import {
  CartaoDaGaleria,
  EstadoDaGaleria,
  ProcurarNaGaleria,
  RevisaoDaCriacao,
  textosDaGaleria,
} from './pecasDaGaleria'
import { GradeDosMateriais } from './tabs/common'
import type { TrazerTipo } from './trazer/trazerModel'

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

export const TIPO_DA_CRIACAO: Record<StudioMoldaCreationSummary['kind'], TrazerTipo> = {
  model: 'modelo',
  texture: 'textura',
  sky: 'ceu',
}

const KIND_LABEL_KEY: Record<StudioMoldaCreationSummary['kind'], string> = {
  model: 'moldaImport.kind.model',
  texture: 'moldaImport.kind.texture',
  sky: 'moldaImport.kind.sky',
}

export function MoldaImportDialog({ onClose, onImported }: MoldaImportDialogProps): JSX.Element {
  const t = useT()
  // Faísca: a falha vira o cartão grande com "Tentar de novo" e "Voltar ao jogo" (canvas parte 2).
  const faisca = useStudioConfig().faisca === true
  const [query, setQuery] = useState('')
  const [modo, setModo] = useState<'criacoes' | 'cenarios'>('criacoes')
  const { adapter, has3D, gate, load, reload, busyId, error, review, setReview, inProject, add } =
    useMoldaImporter({ onImported, enabled: modo === 'criacoes' })
  const [cenariosDisponiveis, setCenariosDisponiveis] = useState(false)
  const [erroDeAcesso, setErroDeAcesso] = useState<string | null>(null)
  const [tentativaDeAcesso, setTentativaDeAcesso] = useState(0)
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

  const handleAdd = async (
    creation: StudioMoldaCreationSummary,
    acceptedReview?: string,
  ): Promise<void> => {
    await add(creation, acceptedReview)
  }

  const visible = load.phase === 'ready' ? filterMoldaCreations(load.creations, query) : []
  const someoneNeeds3D = visible.some((c) => creationBlockedFor3D(c.kind, gate))

  return (
    <Modal
      open
      onClose={onClose}
      title={t('moldaImport.title')}
      className="w-[680px] max-w-[92vw]"
      closeLabel={t('moldaImport.close')}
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

            <ProcurarNaGaleria
              nome="molda-creation-search"
              rotulo={t('moldaImport.search.label')}
              dica={t('moldaImport.search.placeholder')}
              busca={query}
              onBusca={setQuery}
            />

            {error && faisca ? (
              <FaiscaImportFailure
                titulo={FAISCA_MODELO_NAO_ENTROU}
                tecnico={error}
                onBack={onClose}
              />
            ) : error ? (
              <NotaDaJanela tom="falha">{error}</NotaDaJanela>
            ) : null}

            {review && (
              <RevisaoDaCriacao
                nome={review.creation.name}
                perdas={review.losses}
                ocupado={busyId !== null}
                onAceitar={() => void handleAdd(review.creation, review.token)}
                onDesistir={() => setReview(null)}
              />
            )}

            {someoneNeeds3D ? (
              <p role="note" className="text-xs text-sz-fg-soft">
                {t(creation3DNoteKey(gate))}
              </p>
            ) : null}

            {load.phase === 'error' && faisca ? (
              <FaiscaImportFailure
                titulo={FAISCA_MODELOS_NAO_VIERAM}
                onRetry={reload}
                onBack={onClose}
              />
            ) : (
              <EstadoDaGaleria
                fase={load.phase}
                quantos={load.phase === 'ready' ? load.creations.length : 0}
                visiveis={visible.length}
                textos={textosDaGaleria(t, 'moldaImport')}
                onRetry={reload}
              />
            )}

            {visible.length > 0 ? (
              <GradeDosMateriais>
                {visible.map((creation) => {
                  const added = inProject.has(creation.id)
                  const blocked = creationBlockedFor3D(creation.kind, gate)
                  return (
                    <CartaoDaGaleria
                      key={creation.id}
                      nome={creation.name}
                      miniatura={creation.thumbDataUrl}
                      pixelado={creation.kind === 'texture'}
                      tipo={TIPO_DA_CRIACAO[creation.kind]}
                      detalhes={[t(KIND_LABEL_KEY[creation.kind])]}
                      noProjeto={added && t('moldaImport.inProject')}
                    >
                      {/* Já no projeto: só o selo (mesma decisão do Pinta, sem "Adicionar de
                          novo"). */}
                      {added ? null : (
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={busyId !== null || blocked}
                          title={blocked ? t(creation3DNoteKey(gate)) : undefined}
                          onClick={() => void handleAdd(creation)}
                        >
                          {busyId === creation.id ? t('moldaImport.adding') : t('moldaImport.add')}
                        </Button>
                      )}
                    </CartaoDaGaleria>
                  )
                })}
              </GradeDosMateriais>
            ) : null}
          </>
        )}
      </div>
    </Modal>
  )
}
