'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { MORADA_CATALOG } from '@sistemazero/core/morada'
import { ACABAMENTOS } from '@sistemazero/ui/kids'
import { faixaDaMesa } from '../kids/faixa'
import { CenaDoQuarto } from './cena-do-quarto'
import { controlesDoQuarto } from './controles-do-quarto'
import { moradaDropHint } from './morada-editor-model'
import { QuartoDoKids } from './quarto-kids'
import { type MoradaRoomEditor, useMoradaRoom } from './use-morada-room'

/** O quarto em 3D. A grade do chão, até o Explorador, só aparece com uma peça na mão. */
function CenaDoKids({ quarto, grade }: { quarto: MoradaRoomEditor; grade: boolean }) {
  const { draft, placing, placement, target } = quarto
  if (!draft) return null
  return (
    <div ref={quarto.stageRef} className="absolute inset-0">
      <CenaDoQuarto
        house={draft}
        fundoDiurno={ACABAMENTOS['quarto-fundo']}
        selectedId={placing ? null : quarto.selectedId}
        onSelect={placing ? undefined : quarto.select}
        onGrab={placing ? undefined : quarto.grab}
        placement={placement}
        placingPieceId={placing?.pieceId}
        placingExclude={placing?.moving ? placing.base.id : undefined}
        target={target}
        onTarget={placing ? quarto.setTarget : undefined}
        // O toque de pôr; no arraste quem põe é o soltar (a janela escuta).
        onTap={placing && !placing.drag ? (at) => quarto.confirmPlacement(at) : undefined}
        hint={
          placing
            ? moradaDropHint(placement, target, Boolean(placing.drag), MORADA_CATALOG, draft)
            : null
        }
        bounce={quarto.bounce}
        onHeightDrag={quarto.dragHeight}
        wallsMode={quarto.wallsMode}
        showGrid={grade || Boolean(placing)}
        zoomable
        zoom={quarto.zoomRequest}
        onZoomChange={quarto.setZoomFactor}
        photo={quarto.photoRef}
        className="absolute inset-0 size-full"
      />
    </div>
  )
}

/**
 * "Meu quarto" do Kids: um recorte da casa Morada, igual na plataforma e por cima do Arquipélago. A
 * comunidade adulta entra por `room-builder-adult`.
 */
export function RoomBuilder({
  faixa: faixaDaPagina,
  voltar = 'Voltar para Meu espaço',
  onSair,
  onAula,
  trophyHints,
}: {
  faixa?: AgeBand | null
  voltar?: string
  onSair: () => void
  /** Vai para as aulas quando faltam moedas. Dentro do jogo não há para onde ir. */
  onAula?: () => void
  /** Como conquistar cada troféu, na voz do app. */
  trophyHints?: Readonly<Record<string, string>>
}) {
  const faixa = faixaDaMesa(faixaDaPagina)
  const quarto = useMoradaRoom()
  const comGrade = faixa !== 'faisca' && faixa !== 'explorador'
  return (
    <QuartoDoKids
      c={controlesDoQuarto(quarto, trophyHints)}
      faixa={faixa}
      cena={<CenaDoKids quarto={quarto} grade={comGrade && quarto.showGrid} />}
      voltar={voltar}
      onSair={onSair}
      onAula={onAula}
      onKeyDown={quarto.keyDown}
    />
  )
}
