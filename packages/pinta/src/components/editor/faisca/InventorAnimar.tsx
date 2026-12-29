/**
 * O ANIMAR do Pinta do Inventor (17/12/2026): na coluna, "Quadro N · o que muda" (calculado do
 * desenho, `animation/frameChanges.ts`), Tirar o quadro, o ritmo em NÚMEROS ("8 por segundo",
 * "Cada quadro fica 0,125 s…"), Ver mexer, Papel de seda e a régua "volta ao começo" do
 * Construtor (`animacaoVoltaAoComeco`). A faixa de quadros embaixo da folha é a do Construtor
 * (`ConstrutorQuadros` com `max` 12 e `soQuadros`). "Menos movimento" (o apoio da tela, o da
 * apresentação ou o do aparelho) troca o Ver mexer por "Próximo quadro".
 */

import { Ajuste, Botao } from '@sistemazero/ui/kids'
import { Minus, Plus } from 'lucide-react'
import type { JSX } from 'react'
import { mudancaDoQuadroVetorial } from '../../../animation/frameChanges'
import { removeFrame, setAnimationFps } from '../../../animation/frames'
import { activeAnimationOf } from '../../../core/assetEdit'
import { COPY } from '../../../core/copy'
import type { VectorFrame, VectorSpriteAsset } from '../../../core/project'
import { useEditor, useEditorStores, useSession } from '../editorContext'
import { numeroEmTexto, proximoRitmo, voltaAoComeco } from './inventor'
import { useVerMexer } from './verMexer'

export function PainelAnimar({
  tocando,
  onTocando,
  menosMovimento,
  onFala,
}: {
  tocando: boolean
  onTocando: (tocando: boolean) => void
  /** O apoio "Menos movimento" da tela. */
  menosMovimento: boolean
  onFala: (texto: string, fixa: boolean) => void
}): JSX.Element {
  const { editor, session } = useEditorStores()
  const desenho = useEditor((state) => state.asset)
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  const onion = useSession((state) => state.onion)
  const verMexer = useVerMexer({ tocando, onTocando, menosMovimento, onFala })
  const C = COPY.inventor
  if (desenho.kind !== 'vector-sprite')
    return <p className="pin-construtor-dica">{C.cenarioSemQuadros}</p>
  const asset: VectorSpriteAsset = desenho
  const animation = activeAnimationOf(asset, { animationId, frameIndex })
  if (!animation) return <p className="pin-construtor-dica">{C.cenarioSemQuadros}</p>
  const total = animation.frames.length
  const atual = Math.min(Math.max(frameIndex, 0), total - 1)
  const muda = mudancaDoQuadroVetorial(animation.frames as VectorFrame[], atual)
  const fps = animation.fps
  const volta = voltaAoComeco(asset, animation.id)

  function ritmo(passo: 1 | -1): void {
    const proximo = proximoRitmo(fps, passo)
    onTocando(false)
    if (proximo === fps) return
    if (editor.getState().commit(setAnimationFps(asset, animation?.id ?? '', proximo)))
      onFala(C.ritmoFala(proximo), true)
  }

  function tirar(): void {
    if (!animation) return
    if (total <= 1) {
      onFala(C.precisaUm, true)
      return
    }
    onTocando(false)
    if (!editor.getState().commit(removeFrame(asset, animation.id, atual))) return
    session.getState().selectFrame(Math.min(atual, total - 2))
    onFala(C.quadroSaiu(atual + 1, total - 1), true)
  }

  return (
    <>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{C.animacao}</p>
        <p className="pin-inventor-escolhido">{C.animacaoComTotal(animation.name, total)}</p>
      </div>
      <section className="pin-inventor-comparar" aria-label={C.quadroMuda(atual + 1)}>
        <p className="pin-faisca-rotulo">{C.quadroMuda(atual + 1)}</p>
        <p className="pin-inventor-comparar__texto" role="status">
          {muda?.frase ?? ''}
        </p>
        <Ajuste tirar aria-label={C.tirarQuadroAria(atual + 1)} onClick={tirar}>
          {C.tirarQuadro}
        </Ajuste>
      </section>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{C.ritmo}</p>
        <div className="pin-construtor-linha">
          <Ajuste
            jeito="so-desenho"
            desenho={<Minus aria-hidden="true" />}
            nome={C.maisDevagar}
            onClick={() => ritmo(-1)}
          />
          <span className="pin-inventor-ritmo">{C.porSegundo(fps)}</span>
          <Ajuste
            jeito="so-desenho"
            desenho={<Plus aria-hidden="true" />}
            nome={C.maisRapido}
            onClick={() => ritmo(1)}
          />
        </div>
        <p className="pin-construtor-dica">
          {C.ritmoNota(numeroEmTexto(1 / fps, 3), total, numeroEmTexto(total / fps, 2))}
        </p>
      </div>
      <div className="pin-construtor-linha pin-inventor-quebra">
        <Botao
          papel="projeto"
          className="pin-inventor-tocar"
          onClick={() => verMexer.mexer({ atual, total, fps })}
        >
          {verMexer.nome}
        </Botao>
        <Ajuste escolhido={onion} onClick={() => session.getState().toggleOnion()}>
          {C.papelDeSeda}
        </Ajuste>
      </div>
      <p
        className="pin-inventor-volta"
        data-volta={volta === null ? 'pose' : volta ? 'sim' : 'nao'}
      >
        <span aria-hidden="true">{volta === null ? '•' : volta ? '✓' : '!'}</span>
        {volta === null ? C.umaPose : volta ? C.voltaSim : C.voltaNao}
      </p>
    </>
  )
}
