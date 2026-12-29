/**
 * As partes do VISIONÁRIO (15–17) no pixel (18/12/2026, plano §3 de
 * `implemmente-a-proposta-transient-spindle.md`): o Testar com as abas Contextos (o do Arquiteto no
 * pixel, com o critério novo indo para a Proposta), Pessoas (a tela para mostrar com o quadro
 * achatado, no tamanho do jogo) e Custo (quadradinhos pintados, cores usadas, quadros e o peso do
 * `.pinta.json`, ao lado da meta da Proposta).
 *
 * As partes que só leem e trocam o trabalho (`arquiteto`/`visionario`) são as do vetor, por import:
 * `SubabasDoTestar`, `ColunaPessoas` (`VisionarioTarefas.tsx`) e os painéis Proposta, Entrega e
 * Apoios (`VisionarioPaineis.tsx`). Aqui mora só o que depende do desenho de pixel.
 *
 * ⚠️ Rótulos, respostas e intenções são texto da pessoa: a fala que os leva vai com `fixa: false`
 * (nunca para a voz da plataforma). Nada sobre a pessoa é guardado: o consentimento é só da tela.
 */

import { PainelDaFerramenta } from '@sistemazero/ui/kids'
import { type JSX, useMemo } from 'react'
import type { PintaBitmap, PixelLayeredAsset } from '../../../../core/project'
import {
  ColunaPessoas,
  type EstadoDoMostrar,
  SubabasDoTestar,
  type SubDoTestar,
} from '../VisionarioTarefas'
import { kbEmTexto } from '../visionario'
import { VISIONARIO_COPY as V } from '../visionarioCopy'
import { CorpoDosContextos } from './PixelArquiteto'
import { PixelImagem } from './PixelImagem'
import { custoDoPixel, pesoDoPixel } from './pixelFaixa'
import { PIXEL_FAIXA_COPY as P } from './pixelFaixaCopy'

type Fala = (texto: string, fixa: boolean) => void

/**
 * A tela para mostrar à pessoa (a do vetor, com o quadro de pixel): o desenho no tamanho do jogo
 * (1 quadradinho = 1 ponto), SEM o nome, sem dica e sem a intenção. Escondida, só o aviso. Com menos
 * movimento, nada anima.
 */
export function PalcoMostrarPixel({
  estado,
  bitmap,
  colors,
  menosMovimento,
}: {
  estado: EstadoDoMostrar
  bitmap: PintaBitmap | null
  colors: readonly string[]
  menosMovimento: boolean
}): JSX.Element {
  return (
    <section
      className="pin-visionario-mostrar"
      data-estado={estado}
      data-anima={menosMovimento ? undefined : ''}
      aria-label={V.telaParaMostrar}
    >
      <div className="pin-construtor-linha">
        <b>{V.telaParaMostrar}</b>
        <span className="pin-faisca-espaco" />
        <span
          className="pin-inventor-chip"
          data-estado={estado === 'mostrando' ? 'hipotese' : undefined}
        >
          {V.seloMostrar[estado]}
        </span>
      </div>
      <div className="pin-visionario-mostrar__tela">
        {estado === 'escondido' ? (
          <p className="pin-visionario-mostrar__escondido">{V.escondidoTexto}</p>
        ) : (
          <div
            className="pin-visionario-mostrar__desenho"
            style={{ width: bitmap?.width ?? 1, height: bitmap?.height ?? 1 }}
          >
            <PixelImagem bitmap={bitmap} colors={colors} rotulo={V.desenhoParaMostrar} />
          </div>
        )}
      </div>
      <p className="pin-construtor-dica">{V.mostrarNota}</p>
    </section>
  )
}

/**
 * Custo no pixel: o que o arquivo carrega, medido SÓ com a aba aberta (este componente só monta
 * nela), ao lado da meta da Proposta. Sem "Simplificar": o pixel não tem estudo numa cópia.
 */
export function ColunaCustoDoPixel({
  asset,
  meta,
}: {
  asset: PixelLayeredAsset
  /** A meta de peso da Proposta, em bytes, ou `null`. */
  meta: number | null
}): JSX.Element {
  const custo = useMemo(() => custoDoPixel(asset), [asset])
  const peso = useMemo(() => pesoDoPixel(asset), [asset])
  const naMeta = meta !== null && peso !== null ? peso <= meta : null
  return (
    <>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{V.custoTitulo}</p>
        <dl className="pin-inventor-ficha pin-visionario-numeros">
          <div className="pin-inventor-ficha__linha">
            <dt>{P.custoPintados}</dt>
            <dd data-custo="pintados">{custo.pintados}</dd>
          </div>
          <div className="pin-inventor-ficha__linha">
            <dt>{P.custoCores}</dt>
            <dd data-custo="cores">{custo.cores}</dd>
          </div>
          <div className="pin-inventor-ficha__linha">
            <dt>{P.custoQuadros}</dt>
            <dd data-custo="quadros">{custo.quadros}</dd>
          </div>
          <div className="pin-inventor-ficha__linha">
            <dt>{V.peso}</dt>
            <dd data-custo="peso">{peso === null ? '?' : kbEmTexto(peso)}</dd>
          </div>
        </dl>
        <p className="pin-construtor-dica">{P.custoPesoNota}</p>
      </div>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{V.metaDaProposta}</p>
        {meta === null ? (
          <p className="pin-construtor-dica">{V.semMeta}</p>
        ) : (
          <p className="pin-construtor-linha">
            <span>{V.metaTexto(kbEmTexto(meta))}</span>
            {naMeta !== null ? (
              <span className="pin-inventor-chip" data-estado={naMeta ? 'conferido' : 'mudou'}>
                {naMeta ? V.naMeta : V.acimaDaMeta}
              </span>
            ) : null}
          </p>
        )}
        <p className="pin-construtor-dica">{P.custoMedido}</p>
      </div>
    </>
  )
}

export interface PessoasDoPixel {
  intencao: string
  preparo: { topou: boolean; parar: boolean }
  mostrar: EstadoDoMostrar
  menosMovimento: boolean
  onPreparo: (id: 'topou' | 'parar') => void
  onMostrar: () => void
  onIntencao: (texto: string) => void
  onVirarDecisao: () => void
  /**
   * O documento que o Pessoas grava (na aula, com os critérios da parte: `comCriteriosDaParte`).
   * Ausente, o do painel.
   */
  asset?: PixelLayeredAsset
}

/**
 * O Testar do Visionário no pixel: um cartão por cima da tela (como os outros painéis), com as
 * abas Contextos, Pessoas (na aula, só com `pedirTeste`) e Custo. O estado de Pessoas (as duas
 * confirmações e o "Mostrar por 5 s") é da casca: nunca vai ao documento.
 */
export function PainelTestarDoPixel({
  asset,
  bitmap,
  colors,
  tritanopia,
  sub,
  subs,
  onSub,
  pessoas,
  meta,
  onCommit,
  onFala,
  onFechar,
}: {
  asset: PixelLayeredAsset
  bitmap: PintaBitmap | null
  colors: readonly string[]
  tritanopia: boolean
  sub: SubDoTestar
  subs: readonly SubDoTestar[]
  onSub: (sub: SubDoTestar) => void
  pessoas: PessoasDoPixel
  meta: number | null
  onCommit: (next: PixelLayeredAsset) => boolean
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const visivel: SubDoTestar = subs.includes(sub) ? sub : 'contextos'
  return (
    <PainelDaFerramenta titulo={P.testar} onFechar={onFechar}>
      <SubabasDoTestar sub={visivel} subs={subs} onSub={onSub} />
      {visivel === 'contextos' ? (
        <>
          <p className="pin-construtor-dica pin-visionario-nota">{V.contextosNota}</p>
          <CorpoDosContextos
            asset={asset}
            bitmap={bitmap}
            colors={colors}
            tritanopia={tritanopia}
            naProposta
            onFala={(texto) => onFala(texto, true)}
          />
        </>
      ) : visivel === 'pessoas' ? (
        <>
          <PalcoMostrarPixel
            estado={pessoas.mostrar}
            bitmap={bitmap}
            colors={colors}
            menosMovimento={pessoas.menosMovimento}
          />
          <ColunaPessoas
            asset={pessoas.asset ?? asset}
            intencao={pessoas.intencao}
            preparo={pessoas.preparo}
            mostrar={pessoas.mostrar}
            onPreparo={pessoas.onPreparo}
            onMostrar={pessoas.onMostrar}
            onIntencao={pessoas.onIntencao}
            onCommit={onCommit}
            onFala={onFala}
            onVirarDecisao={pessoas.onVirarDecisao}
          />
        </>
      ) : (
        <ColunaCustoDoPixel asset={asset} meta={meta} />
      )}
    </PainelDaFerramenta>
  )
}
