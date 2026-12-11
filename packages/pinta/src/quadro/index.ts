/**
 * `@sistemazero/pinta/quadro` — o quadro pequeno de desenho (11/12/2026): o desenho curto da
 * criança como resposta na aula. Não carrega o editor do Pinta (nem armazenamento, nem stores).
 */
export {
  QuadroDeDesenho,
  type QuadroDeDesenhoHandle,
  type QuadroDeDesenhoProps,
} from './QuadroDeDesenho'
export {
  CORES_DO_QUADRO,
  type ContextoDoQuadro,
  desenharQuadro,
  desenharTraco,
  ESPESSURA_DA_BORRACHA,
  ESPESSURA_DO_PINCEL,
  estenderTraco,
  FUNDO_DO_QUADRO,
  guardarTraco,
  MAX_PONTOS_POR_TRACO,
  MAX_TRACOS_DO_QUADRO,
  type PontoDoQuadro,
  pontoNoQuadro,
  type TracoDoQuadro,
} from './quadro'
