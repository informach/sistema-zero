/**
 * Mais duas partes do ARQUITETO no pixel (18/12/2026), cartões da barra como os outros painéis:
 * - **Comparar**: "Fazer uma alternativa" guarda o desenho de agora como a A (neste aparelho:
 *   `guardarAlternativa`, o pixel não tem versões no formato) e abre a comparação no documento; a B
 *   é o desenho. Votos A/Empate/B por critério, o placar e "Ficar com" (a A traz a arte guardada; a
 *   decisão vai para o diário). Cada ação é UM commit.
 * - **Arquivo**: baixar o PNG do quadro de agora e o `.pinta.json` (os mesmos caminhos do Inventor).
 *   Só aparece com `podeExportar` (quem decide é a casca).
 *
 * ⚠️ Os nomes dos critérios são da criança: as falas que os levam nunca vão à voz da plataforma.
 */
import type { ArquitetoNota } from '@sistemazero/core/creations/arquiteto-work'
import type { JSX } from 'react'
import type { ActiveFrameRef } from '../../../../core/assetEdit'
import { COPY } from '../../../../core/copy'
import {
  type PintaBitmap,
  type PixelLayeredAsset,
  resolveAssetPalette,
} from '../../../../core/project'
import { useEditorStores } from '../../editorContext'
import { placarDaComparacao, trabalhoDe, votar } from '../arquiteto'
import { ARQUITETO_COPY as C } from '../arquitetoCopy'
import { Painel } from '../ConstrutorPaineis'
import {
  abrirComparacao,
  ficarComNoPixel,
  guardarAlternativa,
  lerAlternativa,
} from './contasDoArquiteto'
import { PixelImagem } from './PixelImagem'
import { comArquiteto, desenhoDoQuadro, novoIdDoTrabalho } from './pixelFaixa'
import { PIXEL_FAIXA_COPY as P } from './pixelFaixaCopy'

type Fala = (texto: string) => void

const NOTAS: readonly ArquitetoNota[] = ['A', 'E', 'B']

export function PainelComparar({
  asset,
  bitmap,
  colors,
  quadro,
  onFala,
  onFechar,
}: {
  asset: PixelLayeredAsset
  /** O quadro de agora (a B), com as camadas visíveis achatadas. */
  bitmap: PintaBitmap | null
  colors: readonly string[]
  /** O quadro escolhido (a A mostra o mesmo quadro, ou o primeiro). */
  quadro: ActiveFrameRef
  onFala: Fala
  onFechar: () => void
}): JSX.Element {
  const { editor } = useEditorStores()
  const work = trabalhoDe(asset)
  const comparacao = work.comparacao ?? null
  const versaoA = comparacao ? lerAlternativa(asset.id, comparacao.a) : null
  const placar = placarDaComparacao(work)
  const escolhida = comparacao?.escolhida ?? null
  const criterios = work.criterios ?? []

  function atual(): PixelLayeredAsset | null {
    const agora = editor.getState().asset
    return agora.kind === 'pixel-sprite' || agora.kind === 'pixel-background' ? agora : null
  }

  function commit(next: PixelLayeredAsset | null, antes: PixelLayeredAsset): boolean {
    return next !== null && next !== antes && editor.getState().commit(next)
  }

  function alternativa(): void {
    const antes = atual()
    if (!antes) return
    const id = novoIdDoTrabalho()
    const next = abrirComparacao(antes, id)
    if (next === antes) return
    guardarAlternativa(antes, id)
    if (commit(next, antes)) onFala(C.alternativaFeita)
  }

  function votarNoCriterio(criterioId: string, nota: ArquitetoNota): void {
    const antes = atual()
    if (!antes) return
    const next = comArquiteto(antes, {
      comparacao: votar(trabalhoDe(antes), criterioId, nota).comparacao,
    })
    // Sem o nome do critério (texto da criança): a fala vai ao Ouvir.
    if (commit(next, antes)) onFala(P.falaVoto)
  }

  function ficar(): void {
    if (placar.faltam > 0) {
      onFala(C.faltaJulgar(placar.faltam))
      return
    }
    const vencedora = placar.vencedora
    if (!vencedora || vencedora === (escolhida ?? 'B')) {
      onFala(C.nadaATrocar)
      return
    }
    const antes = atual()
    if (!antes) return
    const next = ficarComNoPixel(antes, vencedora, { now: Date.now(), a: versaoA })
    if (!commit(next, antes)) {
      onFala(vencedora === 'A' && !versaoA ? P.alternativaNoutroAparelho : C.nadaATrocar)
      return
    }
    onFala(P.ficouFala(vencedora))
  }

  const desenhoA = versaoA ? desenhoDoQuadro(versaoA, quadro) : null
  const coresA = versaoA ? resolveAssetPalette(versaoA) : colors
  const vencedora = placar.vencedora
  const podeA = vencedora !== 'A' || versaoA !== null

  return (
    <Painel rotulo={P.comparar} titulo={P.comparar} lado="direita" onFechar={onFechar}>
      {!comparacao ? (
        <p className="pin-construtor-dica">{C.semAlternativa}</p>
      ) : (
        <>
          <p className="pin-construtor-dica">{P.compararIntro}</p>
          <div className="pin-pixel-ab">
            <figure className="pin-pixel-ab__lado" data-letra="A">
              {versaoA ? (
                <PixelImagem
                  bitmap={desenhoA}
                  colors={coresA}
                  rotulo={C.alternativaAria('A')}
                  className="pin-pixel-previa"
                />
              ) : (
                <p className="pin-construtor-dica">{P.alternativaNoutroAparelho}</p>
              )}
              <figcaption>
                <b>A</b> {C.alternativa}
              </figcaption>
            </figure>
            <figure className="pin-pixel-ab__lado" data-letra="B">
              <PixelImagem
                bitmap={bitmap}
                colors={colors}
                rotulo={C.alternativaAria('B')}
                className="pin-pixel-previa"
              />
              <figcaption>
                <b>B</b> {C.desenhoDeAgora}
              </figcaption>
            </figure>
          </div>
          {versaoA ? <p className="pin-construtor-dica">{P.alternativaNesteAparelho}</p> : null}
          <section className="pin-pixel-secao" aria-label={C.criteriosDaComparacao}>
            <p className="pin-faisca-rotulo">{C.criteriosDaComparacao}</p>
            {criterios.length === 0 ? (
              <p className="pin-construtor-dica">{C.semCriterios}</p>
            ) : null}
            {criterios.map((criterio) => {
              const nota = comparacao.notas[criterio.id] ?? null
              return (
                <fieldset
                  key={criterio.id}
                  className="pin-pixel-segmentos pin-pixel-voto"
                  aria-label={P.votosDe(criterio.nome)}
                >
                  <legend className="pin-pixel-voto__nome">{criterio.nome}</legend>
                  {NOTAS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="pin-construtor-mini"
                      aria-pressed={nota === item}
                      onClick={() => votarNoCriterio(criterio.id, item)}
                    >
                      {C.opcoes[item]}
                    </button>
                  ))}
                </fieldset>
              )
            })}
            {criterios.length > 0 ? (
              <p className="pin-construtor-dica" data-pin-placar="">
                {C.placar(placar.a, placar.b, placar.e, placar.faltam)}{' '}
                {placar.faltam > 0
                  ? C.placarFaltam
                  : !vencedora
                    ? C.placarEmpate
                    : vencedora === (escolhida ?? 'B')
                      ? C.placarJaE
                      : vencedora === 'A'
                        ? P.placarTroca
                        : C.placarFica(vencedora)}
              </p>
            ) : null}
          </section>
          <button type="button" className="pin-construtor-botao" disabled={!podeA} onClick={ficar}>
            {vencedora ? C.ficarCom(vencedora) : C.ficarComUma}
          </button>
        </>
      )}
      <button type="button" className="pin-construtor-mini" onClick={alternativa}>
        {C.fazerAlternativa}
      </button>
    </Painel>
  )
}

export function PainelArquivoDoPixel({
  asset,
  dimensao,
  ocupado,
  onBaixar,
  onImagem,
  onFechar,
}: {
  asset: PixelLayeredAsset
  /** O tamanho da imagem ("32 × 32"). */
  dimensao: string
  ocupado: boolean
  /** O `.pinta.json`. */
  onBaixar: () => void
  /** O PNG do quadro de agora. */
  onImagem: () => void
  onFechar: () => void
}): JSX.Element {
  const I = COPY.inventor
  return (
    <Painel rotulo={P.arquivo} titulo={P.arquivo} lado="direita" onFechar={onFechar}>
      <p className="pin-construtor-dica">{P.arquivoIntro}</p>
      <button
        type="button"
        className="pin-construtor-mini pin-inventor-arquivo"
        disabled={ocupado}
        onClick={onBaixar}
      >
        {I.baixarEditavel} <span>{asset.name}.pinta.json</span>
      </button>
      <button
        type="button"
        className="pin-construtor-mini pin-inventor-arquivo"
        disabled={ocupado}
        onClick={onImagem}
      >
        {I.exportarImagem} <span>PNG · {dimensao}</span>
      </button>
      <p className="pin-construtor-dica">{I.imagemNota}</p>
    </Painel>
  )
}
