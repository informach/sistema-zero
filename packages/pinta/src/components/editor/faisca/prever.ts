/**
 * O PREVER do Pinta do Construtor (proposta de 17/12/2026, prancha 2 do canvas): antes de girar
 * ⅛, espelhar ou crescer, um cartão na folha pergunta o que a criança espera ver, com duas ou três
 * respostas e "Não sei, mostra". Depois de aplicar, o Zappy compara com a resposta.
 *
 * O desenho não sabe onde fica a "cabeça" (no canvas era um herói conhecido). A régua aqui é a do
 * próprio escolhido: a PARTE DE CIMA (a seta que aponta para o alto quando ele foi escolhido) e a
 * FRENTE (a seta que aponta para a direita). Cada giro e cada espelho mexe nessas duas setas
 * (`Orientacao`), então a pergunta seguinte já conta os giros de antes, como no canvas.
 *
 * Tudo puro (sem React): a tela guarda a orientação do escolhido e chama `preverAcao` e `falaDepois`.
 */
import { COPY } from '../../../core/copy'

export type AcaoPrevista = 'girarEsq' | 'girarDir' | 'espelhar' | 'maior'

export interface Vetor {
  x: number
  y: number
}

/** Para onde apontam a parte de cima e a frente do escolhido (coordenadas da folha: y desce). */
export interface Orientacao {
  cima: Vetor
  frente: Vetor
}

export const ORIENTACAO_INICIAL: Orientacao = { cima: { x: 0, y: -1 }, frente: { x: 1, y: 0 } }

/** O passo do Maior e do Menor (o "Tamanho" do canvas). */
export const PASSO_DE_TAMANHO = 1.25

function girar(v: Vetor, graus: number): Vetor {
  // Na folha o y desce, então o ângulo positivo gira no sentido do relógio (como o `rotate` do SVG).
  const rad = (graus * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  return { x: v.x * cos - v.y * sin, y: v.x * sin + v.y * cos }
}

/** ⅛ de volta: `girarDir` é o sentido do relógio (+45°), `girarEsq` o contrário. */
export function grausDoGiro(acao: 'girarEsq' | 'girarDir'): number {
  return acao === 'girarDir' ? 45 : -45
}

export function girarOrientacao(o: Orientacao, graus: number): Orientacao {
  return { cima: girar(o.cima, graus), frente: girar(o.frente, graus) }
}

/** Espelhar (`h`, para o lado) ou "De ponta" (`v`, de cabeça para baixo). */
export function espelharOrientacao(o: Orientacao, eixo: 'h' | 'v'): Orientacao {
  const vira = (v: Vetor): Vetor => (eixo === 'h' ? { x: -v.x, y: v.y } : { x: v.x, y: -v.y })
  return { cima: vira(o.cima), frente: vira(o.frente) }
}

export type Lado = 'direita' | 'esquerda' | 'meio'

export function ladoDe(v: Vetor): Lado {
  if (Math.abs(v.x) < 0.01) return 'meio'
  return v.x > 0 ? 'direita' : 'esquerda'
}

export interface Caixa {
  x: number
  y: number
  width: number
  height: number
}

export interface ContextoDoPrever {
  /** O que está escolhido: o desenho todo ou só uma camada (com o nome dela). */
  alvo: { tipo: 'tudo' } | { tipo: 'camada'; nome: string }
  orientacao: Orientacao
  /** A caixa do escolhido agora, em unidades do desenho. */
  caixa: Caixa
  folha: { width: number; height: number }
}

export interface Previsao {
  acao: AcaoPrevista
  pergunta: string
  opcoes: ReadonlyArray<{ id: string; nome: string }>
  certo: string
  /** O que aconteceu de verdade (o Zappy diz depois de aplicar). */
  explica: string
}

/** Cabe na folha depois de crescer um passo em volta do próprio centro? */
export function cabeDepoisDeCrescer(
  caixa: Caixa,
  folha: { width: number; height: number },
): boolean {
  const cx = caixa.x + caixa.width / 2
  const cy = caixa.y + caixa.height / 2
  const meiaL = (caixa.width * PASSO_DE_TAMANHO) / 2
  const meiaA = (caixa.height * PASSO_DE_TAMANHO) / 2
  const folga = 0.5
  return (
    cx - meiaL >= -folga &&
    cy - meiaA >= -folga &&
    cx + meiaL <= folha.width + folga &&
    cy + meiaA <= folha.height + folga
  )
}

/**
 * A pergunta antes de mudar, ou `null` quando a ação não tem pergunta (Menor, Mover, De ponta, ou
 * a frente apontando para cima ou para baixo, em que espelhar não troca de lado).
 */
export function preverAcao(acao: AcaoPrevista, ctx: ContextoDoPrever): Previsao | null {
  const P = COPY.construtor.prever
  const camada = ctx.alvo.tipo === 'camada' ? ctx.alvo.nome : null
  if (acao === 'girarEsq' || acao === 'girarDir') {
    const depois = girarOrientacao(ctx.orientacao, grausDoGiro(acao))
    const certo = ladoDe(depois.cima)
    return {
      acao,
      pergunta: P.perguntaGirar(camada),
      opcoes: [
        { id: 'direita', nome: P.lado.direita },
        { id: 'esquerda', nome: P.lado.esquerda },
        { id: 'meio', nome: P.lado.meio },
      ],
      certo,
      explica: P.explicaGirar(certo),
    }
  }
  if (acao === 'espelhar') {
    if (camada !== null)
      return {
        acao,
        pergunta: P.perguntaEspelharCamada(camada),
        opcoes: [
          { id: 'mesmo', nome: P.camadaVira.mesmo },
          { id: 'outro', nome: P.camadaVira.outro },
        ],
        certo: 'mesmo',
        explica: P.explicaEspelharCamada,
      }
    const agora = ladoDe(ctx.orientacao.frente)
    if (agora === 'meio') return null
    const certo = agora === 'direita' ? 'esquerda' : 'direita'
    return {
      acao,
      pergunta: P.perguntaEspelhar(agora),
      opcoes: [
        { id: 'direita', nome: P.para.direita },
        { id: 'esquerda', nome: P.para.esquerda },
      ],
      certo,
      explica: P.explicaEspelhar(certo),
    }
  }
  const cabe = cabeDepoisDeCrescer(ctx.caixa, ctx.folha)
  return {
    acao,
    pergunta: P.perguntaMaior(camada),
    opcoes: [
      { id: 'cabe', nome: P.cabe.cabe },
      { id: 'passa', nome: P.cabe.passa },
    ],
    certo: cabe ? 'cabe' : 'passa',
    explica: cabe ? P.explicaCabe : P.explicaPassa,
  }
}

/**
 * O que o Zappy diz depois de aplicar: acertou, errou (com a resposta dela e o "Por que será?") ou
 * pulou ("Não sei, mostra", `null`).
 */
export function falaDepois(previsao: Previsao, resposta: string | null): string {
  const P = COPY.construtor.prever
  if (resposta === null) return `${previsao.explica} ${P.proximaVez}`
  if (resposta === previsao.certo) return `${P.previuCerto} ${previsao.explica}`
  const nome = previsao.opcoes.find((opcao) => opcao.id === resposta)?.nome ?? resposta
  return `${P.voceDisse(nome.toLowerCase())} ${previsao.explica} ${P.porQue}`
}
