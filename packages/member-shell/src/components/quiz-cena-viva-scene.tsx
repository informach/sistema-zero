import {
  type CenaVivaPredictionStage,
  type CenaVivaPrevisaoCenario,
  type CenaVivaPrevisaoPersonagem,
  isCenaVivaPredictionStage,
} from '@sistemazero/core/learning'
import { cenaReadyArt, svgDataUrl } from '@sistemazero/studio/cena-viva-arte'
import { Star } from 'lucide-react'
import { escurecer, LAMPADA_APAGADA } from '../lib/luz-apagada'

/**
 * ⭐ A Cena Viva no bloco de previsão (Explorador, 11/12/2026, prancha P5 "Aula · prever"): o palco
 * da Cena Viva PARADO no momento antes da previsão, montado pelo autor (`predictionStage`, régua no
 * core `scene/cena-viva-previsao.ts`). É o mesmo desenho do palco 2D do Estúdio (as artes prontas de
 * `@sistemazero/studio/cena-viva-arte` e as medidas de `runtimeView2D.ts`: 1180 × 600, 6 × 4 casas
 * de 176 × 130 a partir de (60, 40), figuras de 110 px), numa imagem só, sem carregar o motor.
 *
 * Depois de "Ver o que acontece", a figura da resposta certa aparece RODANDO no lugar do palco
 * parado (`depois`, 23/12/2026), quando ela é uma figura nossa (`resultadoEmMovimento`). Sem essa
 * figura, o palco fica o mesmo antes e depois, e a criança roda o programa no Estúdio.
 */
const LARGURA = 1180
const ALTURA = 600
const ESQUERDA = 60
const TOPO = 40
const CASA_L = 176
const CASA_A = 130
const COLUNAS = 6
const LINHAS = 4
const FIGURA = 110

const NOME_DO_CENARIO: Record<CenaVivaPrevisaoCenario, string> = {
  praia: 'na praia',
  floresta: 'na floresta',
  noite: 'na noite',
  lagoa: 'na lagoa',
}

function arte(id: string): { svg: string; label: string } {
  const achada = cenaReadyArt(`pronta:${id}`)
  if (!achada) throw new Error(`Arte pronta da Cena Viva inexistente: ${id}`)
  return achada
}

/** O miolo de um `<svg>` (para compor várias artes numa imagem só). */
function miolo(svg: string): string {
  return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
}

function grade(): string {
  let linhas = ''
  for (let c = 0; c <= COLUNAS; c++) {
    const x = ESQUERDA + CASA_L * c
    linhas += `M${x} ${TOPO}V${TOPO + CASA_A * LINHAS}`
  }
  for (let r = 0; r <= LINHAS; r++) {
    const y = TOPO + CASA_A * r
    linhas += `M${ESQUERDA} ${y}H${ESQUERDA + CASA_L * COLUNAS}`
  }
  return `<path d="${linhas}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-dasharray="6 8"/>`
}

/** A imagem do palco parado, como `data:` URL para um `<img>`. */
export function palcoDaPrevisaoDataUrl(stage: CenaVivaPredictionStage): string {
  const escala = FIGURA / 80
  const figuras = stage.elenco
    .map(({ quem, coluna, linha }) => {
      const x = ESQUERDA + CASA_L * coluna + CASA_L / 2
      const y = TOPO + CASA_A * linha + CASA_A / 2
      // A arte pronta da lâmpada é acesa: no escuro a criança leria "luz acesa".
      const apagada = stage.escuro && quem === 'lampada' ? ` style="${LAMPADA_APAGADA}"` : ''
      return `<g${apagada} transform="translate(${x} ${y}) scale(${escala})">${miolo(arte(quem).svg)}</g>`
    })
    .join('')
  return svgDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}" viewBox="0 0 ${LARGURA} ${ALTURA}">${miolo(arte(stage.cenario).svg)}${grade()}${stage.escuro ? escurecer(LARGURA, ALTURA) : ''}${figuras}</svg>`,
  )
}

function nomeDe(quem: CenaVivaPrevisaoPersonagem): string {
  const nome = arte(quem).label
  return quem === 'estrela' || quem === 'lampada' ? `a ${nome}` : `o ${nome}`
}

/** O que o palco mostra, em palavras (o texto alternativo da imagem). Casas contadas a partir de 1. */
export function descricaoDoPalco(stage: CenaVivaPredictionStage): string {
  const quem = stage.elenco
    .map((ator) => `${nomeDe(ator.quem)} na coluna ${ator.coluna + 1}, linha ${ator.linha + 1}`)
    .join('; ')
  const estrelas =
    stage.estrelas === undefined
      ? ''
      : ` Estrelas: ${stage.estrelas === 0 ? 'nenhuma' : stage.estrelas}.`
  const luz = stage.escuro ? ' A luz está apagada.' : ''
  return `O palco da Cena Viva parado ${NOME_DO_CENARIO[stage.cenario]}: ${quem}.${luz}${estrelas}`
}

export function CenaVivaQuizScene({
  stage,
  result,
  depois = null,
  onSemFigura,
}: {
  stage: CenaVivaPredictionStage | undefined
  result: boolean
  /** O que aconteceu, em movimento: a figura da resposta certa. */
  depois?: { src: string; alt: string } | null
  /** A figura não veio: quem chama tira o `depois`, e o palco parado volta com o rótulo dele. */
  onSemFigura?: () => void
}) {
  // O members recusa a cena sem palco; um conteúdo antigo ou torto não pode derrubar a aula.
  if (!isCenaVivaPredictionStage(stage))
    return <p className="p-5 text-base">Observe a situação antes de escolher a resposta.</p>
  if (result && depois)
    return (
      <figure className="sz-cena-viva-previsao m-0" data-sz-cena-viva-previsao data-result>
        <img
          src={depois.src}
          alt={`Depois de rodar: ${depois.alt}`}
          width={960}
          height={540}
          className="block h-auto w-full rounded-2xl"
          data-sz-cena-viva-depois
          onError={onSemFigura}
          draggable={false}
        />
      </figure>
    )
  return (
    <figure
      className="sz-cena-viva-previsao m-0 flex flex-col gap-2"
      data-sz-cena-viva-previsao
      data-result={result}
    >
      <img
        src={palcoDaPrevisaoDataUrl(stage)}
        alt={descricaoDoPalco(stage)}
        width={LARGURA}
        height={ALTURA}
        className="block h-auto w-full rounded-2xl"
        draggable={false}
      />
      {stage.estrelas !== undefined ? (
        <figcaption
          className="flex items-center gap-2 self-start rounded-full bg-[#121a30] px-3 py-1.5 font-black text-white"
          data-sz-cena-viva-estrelas={stage.estrelas}
        >
          <Star className="size-5 fill-[#ffd34d] text-[#e0a800]" aria-hidden />
          Estrelas {stage.estrelas}
        </figcaption>
      ) : null}
    </figure>
  )
}
