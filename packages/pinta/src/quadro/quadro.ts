import { getPalette } from '../core/palette'

/**
 * O QUADRO pequeno do Pinta (11/12/2026): o desenho curto que a criança faz como resposta na aula
 * (o "Conte o que você mudou" do Explorador). Não é o editor: pincel, poucas cores, apagar,
 * desfazer e limpar, num quadro de tamanho fixo que vira um PNG. A arte da criança continua saindo
 * do Pinta; aqui fica a parte sem React (os traços, a régua do ponteiro e o desenho num contexto
 * 2D), que o `QuadroDeDesenho` usa e o teste confere sem canvas.
 */

export interface PontoDoQuadro {
  x: number
  y: number
}

export interface TracoDoQuadro {
  cor: string
  espessura: number
  pontos: readonly PontoDoQuadro[]
}

/** O fundo do quadro; a borracha pinta com ele. */
export const FUNDO_DO_QUADRO = '#ffffff'

const arcade = getPalette('arcade').colors
const cor = (indice: number) => arcade[indice] ?? '#000000'

/** As cores do pincel: as da paleta Arcade do Pinta que aparecem bem no fundo branco. */
export const CORES_DO_QUADRO: readonly { nome: string; cor: string }[] = [
  { nome: 'Preto', cor: cor(15) },
  { nome: 'Vermelho', cor: cor(2) },
  { nome: 'Laranja', cor: cor(4) },
  { nome: 'Verde', cor: cor(7) },
  { nome: 'Azul', cor: cor(8) },
  { nome: 'Roxo', cor: cor(10) },
]

export const ESPESSURA_DO_PINCEL = 8
export const ESPESSURA_DA_BORRACHA = 28
/** Tetos para o quadro não crescer sem fim (um desenho curto, não uma obra). */
export const MAX_TRACOS_DO_QUADRO = 300
export const MAX_PONTOS_POR_TRACO = 2000

/** O ponto do ponteiro na escala do quadro (o quadro na tela pode estar maior ou menor). */
export function pontoNoQuadro(
  clientX: number,
  clientY: number,
  caixa: { left: number; top: number; width: number; height: number },
  largura: number,
  altura: number,
): PontoDoQuadro {
  const x = caixa.width > 0 ? ((clientX - caixa.left) / caixa.width) * largura : 0
  const y = caixa.height > 0 ? ((clientY - caixa.top) / caixa.height) * altura : 0
  const dentro = (valor: number, maximo: number) =>
    Math.round(Math.min(Math.max(valor, 0), maximo) * 10) / 10
  return { x: dentro(x, largura), y: dentro(y, altura) }
}

/** Junta um ponto ao traço, sem repetir o mesmo ponto e sem passar do teto. */
export function estenderTraco(traco: TracoDoQuadro, ponto: PontoDoQuadro): TracoDoQuadro {
  const ultimo = traco.pontos[traco.pontos.length - 1]
  if (ultimo && ultimo.x === ponto.x && ultimo.y === ponto.y) return traco
  if (traco.pontos.length >= MAX_PONTOS_POR_TRACO) return traco
  return { ...traco, pontos: [...traco.pontos, ponto] }
}

/** Põe um traço terminado na lista (acima do teto, o mais antigo some do desfazer, não do quadro). */
export function guardarTraco(
  tracos: readonly TracoDoQuadro[],
  traco: TracoDoQuadro,
): readonly TracoDoQuadro[] {
  if (traco.pontos.length === 0) return tracos
  return tracos.length >= MAX_TRACOS_DO_QUADRO ? tracos : [...tracos, traco]
}

/** O mínimo do contexto 2D que o quadro usa (o teste passa um que só anota). */
export interface ContextoDoQuadro {
  fillStyle: string | CanvasGradient | CanvasPattern
  strokeStyle: string | CanvasGradient | CanvasPattern
  lineWidth: number
  lineCap: CanvasLineCap
  lineJoin: CanvasLineJoin
  fillRect(x: number, y: number, w: number, h: number): void
  beginPath(): void
  moveTo(x: number, y: number): void
  lineTo(x: number, y: number): void
  arc(x: number, y: number, r: number, inicio: number, fim: number): void
  fill(): void
  stroke(): void
}

/** Desenha um traço (um ponto só vira uma bolinha). */
export function desenharTraco(contexto: ContextoDoQuadro, traco: TracoDoQuadro) {
  const [primeiro, ...resto] = traco.pontos
  if (!primeiro) return
  contexto.lineCap = 'round'
  contexto.lineJoin = 'round'
  contexto.lineWidth = traco.espessura
  contexto.strokeStyle = traco.cor
  contexto.fillStyle = traco.cor
  contexto.beginPath()
  if (resto.length === 0) {
    contexto.arc(primeiro.x, primeiro.y, traco.espessura / 2, 0, Math.PI * 2)
    contexto.fill()
    return
  }
  contexto.moveTo(primeiro.x, primeiro.y)
  for (const ponto of resto) contexto.lineTo(ponto.x, ponto.y)
  contexto.stroke()
}

/** O quadro inteiro: o fundo branco e os traços na ordem. */
export function desenharQuadro(
  contexto: ContextoDoQuadro,
  tracos: readonly TracoDoQuadro[],
  largura: number,
  altura: number,
) {
  contexto.fillStyle = FUNDO_DO_QUADRO
  contexto.fillRect(0, 0, largura, altura)
  for (const traco of tracos) desenharTraco(contexto, traco)
}
