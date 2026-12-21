import { useEffect, useRef, useState } from 'react'
import { COPY } from '../../../core/copy'
import { useEditorStores } from '../editorContext'
import { useVectorEditor } from '../vector/VectorEditorScope'
import type { ArquitetoTool } from './arquiteto'
import { camadasDoDesenho, type DesenhoComCamadas } from './camadas'
import type { AlvoDoInventor } from './InventorCamadas'
import type { InventorTool } from './inventor'

/** A seleção acompanha o documento, inclusive ao desfazer ou voltar a uma versão. */
export function useCamadasVetoriais(
  asset: DesenhoComCamadas,
  tool: InventorTool | ArquitetoTool,
  setDica: (dica: { texto: string; fixa: boolean }) => void,
  setCor: (cor: string) => void,
) {
  const { session } = useEditorStores()
  const {
    doc,
    tool: vectorTool,
    selectedIds,
    setSelectedIds,
    setNewShapesGroupId,
    style,
  } = useVectorEditor()
  const camadas = camadasDoDesenho(asset)
  const [camadaAtiva, setCamadaAtiva] = useState<string | null>(() => camadas.at(-1)?.id ?? null)
  const [alvo, setAlvo] = useState<AlvoDoInventor>('camada')

  // Abre com a camada de cima escolhida e o papel de seda ligado no personagem.
  const abriu = useRef(false)
  useEffect(() => {
    if (abriu.current || vectorTool !== 'select') return
    abriu.current = true
    if (camadaAtiva && selectedIds.length === 0)
      setSelectedIds(
        doc.shapes
          .filter((shape) => shape.groupId === camadaAtiva && shape.hidden !== true)
          .map((shape) => shape.id),
      )
    if (asset.kind === 'vector-sprite' && !session.getState().onion)
      session.getState().toggleOnion()
  }, [vectorTool, camadaAtiva, selectedIds.length, setSelectedIds, doc.shapes, asset.kind, session])

  // As formas novas nascem na camada escolhida.
  useEffect(() => {
    setNewShapesGroupId(camadaAtiva)
    return () => setNewShapesGroupId(null)
  }, [camadaAtiva, setNewShapesGroupId])

  // A camada escolhida sumiu (desfazer, voltar a uma versão): escolhe a de cima.
  const idsDasCamadas = camadas.map((camada) => camada.id).join(',')
  useEffect(() => {
    const ids = idsDasCamadas ? idsDasCamadas.split(',') : []
    if (camadaAtiva !== null && ids.includes(camadaAtiva)) return
    setCamadaAtiva(ids.at(-1) ?? null)
  }, [idsDasCamadas, camadaAtiva])

  // Um toque numa parte da folha (o Escolher do palco) escolhe a camada dela.
  const selecaoChave = selectedIds.join(',')
  useEffect(() => {
    if (tool !== 'escolher' || !selecaoChave) return
    const ids = new Set(selecaoChave.split(','))
    const grupos = new Set(
      doc.shapes.filter((shape) => ids.has(shape.id)).map((shape) => shape.groupId ?? ''),
    )
    if (grupos.size !== 1) return
    const [grupo] = [...grupos]
    if (!grupo || grupo === camadaAtiva) return
    const camada = camadasDoDesenho(asset).find((item) => item.id === grupo)
    if (!camada) return
    setCamadaAtiva(grupo)
    setAlvo('camada')
    setDica({ texto: COPY.inventor.camadaEscolhida(camada.name, null), fixa: false })
  }, [selecaoChave, tool, doc.shapes, camadaAtiva, asset, setDica])

  // Pegar cor: a cor que o conta-gotas pegou vira a cor da tela.
  const corPega =
    typeof style.fill === 'string' && style.fill !== 'none'
      ? style.fill
      : (style.stroke?.color ?? null)
  useEffect(() => {
    if (tool !== 'pegar' || !corPega) return
    setCor(corPega)
  }, [tool, corPega, setCor])

  return { camadaAtiva, setCamadaAtiva, alvo, setAlvo }
}
