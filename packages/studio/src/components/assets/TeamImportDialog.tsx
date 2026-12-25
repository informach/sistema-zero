import { type JSX, useState } from 'react'
import { Button, Modal, NotaDaJanela } from '#ui'
import { normalizeSearchText } from '../../core/searchText'
import { useT } from '../../studio/i18n'
import type { StudioTeamArtKind, StudioTeamArtSummary } from '../../studio/team-library'
import { creation3DNoteKey, creationBlockedFor3D } from './has3DConsumer'
import { useTeamImporter } from './importers/useTeamImporter'
import {
  CartaoDaGaleria,
  EstadoDaGaleria,
  ProcurarNaGaleria,
  RevisaoDaCriacao,
  textosDaGaleria,
} from './pecasDaGaleria'
import type { TrazerTipo } from './trazer/trazerModel'

/**
 * Janela "Trazer da equipe" (Pensa em equipe, 14/10/2026): as artes que as colegas
 * ENTREGARAM nas missões do plano (Pinta e Molda), para quem programa trazer ao jogo.
 *
 * Irmã do `PintaImportDialog` e do `MoldaImportDialog`, e entra pelo MESMO caminho de
 * "adicionar ao projeto" das duas (`addCreationToProject.ts`): o desenho vira imagem com as
 * animações/peças, a criação 3D vira modelo/textura/céu com a validação do arquivo, e as
 * duas ganham o elo `personal:<id>`. Diferenças, todas pelo assunto:
 * - a criação continua sendo da COLEGA: trazer de novo pega a versão de agora (o botão
 *   "Trazer de novo" no cartão que já está no jogo atualiza no lugar, sem trocar o nome);
 * - modelo e céu pedem um consumidor 3D no projeto (a mesma régua do Molda); desenho e
 *   textura entram sempre;
 * - o consentimento do `needs-review` do Molda vale aqui também (a cena que perde algo).
 *
 * Fica ABERTA depois de trazer (dá para trazer várias). Modal aninhada sobre o painel, como
 * as irmãs (o `<dialog>` empilha no top-layer; Esc fecha só a de cima).
 */
export interface TeamImportDialogProps {
  onClose: () => void
  /** Chamado após trazer (o painel re-lista a biblioteca pessoal e sincroniza os jogos). */
  onImported?: () => void
}

/** Filtro puro da busca: nome da arte, da missão e de quem fez, sem acento nem caixa. */
export function filterTeamArt(
  items: readonly StudioTeamArtSummary[],
  query: string,
): StudioTeamArtSummary[] {
  const q = normalizeSearchText(query.trim())
  if (!q) return [...items]
  return items.filter((item) =>
    normalizeSearchText(`${item.name} ${item.missionTitle} ${item.byName}`).includes(q),
  )
}

/** Modelo e céu precisam de quem os consuma no projeto; desenho e textura são imagens. */
export function teamArtNeeds3D(kind: StudioTeamArtKind): boolean {
  return kind === 'model' || kind === 'sky'
}

const TIPO_DA_ARTE: Record<StudioTeamArtKind, TrazerTipo> = {
  drawing: 'desenho',
  model: 'modelo',
  texture: 'textura',
  sky: 'ceu',
}

const KIND_LABEL_KEY: Record<StudioTeamArtKind, string> = {
  drawing: 'teamImport.kind.drawing',
  model: 'teamImport.kind.model',
  texture: 'teamImport.kind.texture',
  sky: 'teamImport.kind.sky',
}

export function TeamImportDialog({ onClose, onImported }: TeamImportDialogProps): JSX.Element {
  const t = useT()
  const [query, setQuery] = useState('')
  const { gate, load, reload, busyId, error, notice, review, setReview, inProject, add } =
    useTeamImporter({ onImported })
  const handleAdd = async (item: StudioTeamArtSummary, acceptedReview?: string): Promise<void> => {
    await add(item, acceptedReview)
  }

  const visible = load.phase === 'ready' ? filterTeamArt(load.items, query) : []
  const someoneNeeds3D = visible.some((item) => creationBlockedFor3D(item.kind, gate))

  return (
    <Modal
      open
      onClose={onClose}
      title={t('teamImport.title')}
      className="w-[680px] max-w-[92vw]"
      closeLabel={t('teamImport.close')}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-sz-fg-soft">{t('teamImport.subtitle')}</p>
          {/* Sempre montada: a região viva nasce VAZIA e recebe o texto depois (é assim que o
              leitor de tela anuncia "trouxe de novo"). Vazia, não ocupa altura. */}
          <p role="status" className="text-xs font-semibold text-emerald-500">
            {notice ?? ''}
          </p>
        </div>

        <ProcurarNaGaleria
          nome="team-art-search"
          rotulo={t('teamImport.search.label')}
          dica={t('teamImport.search.placeholder')}
          busca={query}
          onBusca={setQuery}
        />

        {error ? <NotaDaJanela tom="falha">{error}</NotaDaJanela> : null}

        {review ? (
          <RevisaoDaCriacao
            nome={review.item.name}
            perdas={review.losses}
            ocupado={busyId !== null}
            onAceitar={() => void handleAdd(review.item, review.token)}
            onDesistir={() => setReview(null)}
          />
        ) : null}

        {someoneNeeds3D ? (
          <p role="note" className="text-xs text-sz-fg-soft">
            {t(creation3DNoteKey(gate))}
          </p>
        ) : null}

        <EstadoDaGaleria
          fase={load.phase}
          quantos={load.phase === 'ready' ? load.items.length : 0}
          visiveis={visible.length}
          textos={textosDaGaleria(t, 'teamImport')}
          onRetry={reload}
        />

        {visible.length > 0 ? (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {visible.map((item) => {
              const added = Boolean(item.assetId && inProject.has(item.assetId))
              const blocked = creationBlockedFor3D(item.kind, gate)
              return (
                <CartaoDaGaleria
                  key={item.id}
                  nome={item.name}
                  miniatura={item.thumbDataUrl}
                  pixelado
                  tipo={TIPO_DA_ARTE[item.kind]}
                  detalhes={[
                    `${t(KIND_LABEL_KEY[item.kind])} · ${t('teamImport.by', { name: item.byName })}`,
                    t('teamImport.mission', { title: item.missionTitle }),
                  ]}
                  noProjeto={added && t('teamImport.inProject')}
                >
                  {added ? (
                    <Button
                      variant="subtle"
                      size="sm"
                      className="min-h-11"
                      disabled={busyId !== null}
                      onClick={() => void handleAdd(item)}
                    >
                      {busyId === item.id ? t('teamImport.adding') : t('teamImport.again')}
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      className="min-h-11"
                      disabled={busyId !== null || blocked}
                      title={blocked ? t(creation3DNoteKey(gate)) : undefined}
                      onClick={() => void handleAdd(item)}
                    >
                      {busyId === item.id ? t('teamImport.adding') : t('teamImport.add')}
                    </Button>
                  )}
                </CartaoDaGaleria>
              )
            })}
          </ul>
        ) : null}
      </div>
    </Modal>
  )
}
