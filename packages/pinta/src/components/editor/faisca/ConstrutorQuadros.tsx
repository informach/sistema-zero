/**
 * Os QUADROS do Pinta do Construtor (17/12/2026, a faixa embaixo da folha no canvas). Só no
 * personagem (`vector-sprite`); o cenário não tem a faixa.
 *
 * - A animação escolhida (o botão com o nome abre a lista: trocar, dar nome, "Nova animação").
 * - "O que muda": a criança combina o que muda de um quadro para o outro (as camadas, o lugar, o
 *   tamanho ou "nada: é uma pose"). Fica NESTE APARELHO, por animação (sem formato novo).
 * - Até oito quadros; o novo COPIA O ÚLTIMO (`duplicateFrame`).
 * - Papel de seda (o `onion` da sessão), Velocidade em palavras (o `fps` da animação: 4, 8, 12) e
 *   Ver mexer (com "menos movimento", cada toque mostra o quadro seguinte).
 */
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { type JSX, useState } from 'react'
import {
  addAnimation,
  duplicateFrame,
  renameAnimation,
  setAnimationFps,
} from '../../../animation/frames'
import { activeAnimationOf } from '../../../core/assetEdit'
import { COPY } from '../../../core/copy'
import { PINTA_LIMITS, type VectorFrame, type VectorSpriteAsset } from '../../../core/project'
import { VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import { useEditor, useEditorStores, useSession } from '../editorContext'
import { CHAVES, gravarLocal, lerLocal } from './construtor'
import { IconeMais, IconePapelDeSeda, IconeQuadros, IconeTocar } from './icones'

/** O teto do canvas: oito quadros por animação. */
export const CONSTRUTOR_QUADROS_MAX = 8

/** A velocidade em palavras: Devagar, Normal e Rápido (quadros por segundo). */
export const VELOCIDADES = [
  { nome: COPY.construtor.vel.devagar, fps: 4 },
  { nome: COPY.construtor.vel.normal, fps: 8 },
  { nome: COPY.construtor.vel.rapido, fps: 12 },
] as const

/** A velocidade mais perto do `fps` gravado (um desenho de outra faixa pode ter 6 ou 24). */
export function velocidadeDe(fps: number): number {
  let melhor = 0
  VELOCIDADES.forEach((item, index) => {
    if (Math.abs(item.fps - fps) < Math.abs((VELOCIDADES[melhor]?.fps ?? 8) - fps)) melhor = index
  })
  return melhor
}

function ehMapaDeTexto(valor: unknown): valor is Record<string, string> {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    !Array.isArray(valor) &&
    Object.values(valor).every((item) => typeof item === 'string')
  )
}

function menosMovimento(apoio: boolean): boolean {
  if (apoio) return true
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function ConstrutorQuadros({
  tocando,
  onTocando,
  onFala,
  opcoesDeMuda,
  max = CONSTRUTOR_QUADROS_MAX,
  soQuadros = false,
}: {
  tocando: boolean
  onTocando: (tocando: boolean) => void
  onFala: (texto: string) => void
  /** As escolhas do "O que muda" (as camadas do desenho, o lugar, o tamanho, a pose). */
  opcoesDeMuda: readonly string[]
  /** O teto de quadros da faixa (8 no Construtor, 12 no Inventor). */
  max?: number
  /**
   * Inventor (17/12/2026): só a animação e os quadros. O "O que muda", o Papel de seda, a
   * Velocidade e o Ver mexer moram no painel do Animar dele, com o ritmo em números.
   */
  soQuadros?: boolean
}): JSX.Element | null {
  const { editor, session } = useEditorStores()
  const desenho = useEditor((state) => state.asset)
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  const onion = useSession((state) => state.onion)
  const apoioMenosMovimento = useCreatorPresentation()?.supports.reducedMotion === true
  const [listaAberta, setListaAberta] = useState(false)
  const [nomeAnimacao, setNomeAnimacao] = useState<string | null>(null)
  const [mudas, setMudas] = useState<Record<string, string>>(() =>
    lerLocal(CHAVES.oQueMuda(desenho.id), ehMapaDeTexto, {}),
  )
  if (desenho.kind !== 'vector-sprite') return null
  // Fora do estreitamento: as funções abaixo leem estes dois já com o tipo certo.
  const asset: VectorSpriteAsset = desenho
  const ativa = activeAnimationOf(asset, { animationId, frameIndex })
  if (!ativa) return null
  const animation = ativa
  const total = animation.frames.length
  const atual = Math.min(Math.max(frameIndex, 0), total - 1)
  const muda = mudas[animation.id] ?? opcoesDeMuda[0] ?? COPY.construtor.muda.pose
  const velocidade = velocidadeDe(animation.fps)

  function commit(next: VectorSpriteAsset): boolean {
    if (next === asset) return false
    return editor.getState().commit(next)
  }

  function escolherQuadro(index: number): void {
    onTocando(false)
    session.getState().selectFrame(index)
    onFala(
      soQuadros
        ? COPY.inventor.quadroEscolhido(index + 1, total)
        : COPY.construtor.falaQuadro(index + 1),
    )
  }

  function novoQuadro(): void {
    if (!animation) return
    if (total >= max) {
      onFala(soQuadros ? COPY.inventor.quadrosCheios : COPY.construtor.quadrosCheios)
      return
    }
    onTocando(false)
    // O quadro novo copia o ÚLTIMO e entra no fim.
    if (!commit(duplicateFrame(asset, animation.id, total - 1))) return
    session.getState().selectFrame(total)
    onFala(
      soQuadros
        ? COPY.inventor.quadroNovo(total + 1)
        : COPY.construtor.falaNovoQuadro(total + 1, muda),
    )
  }

  function trocarMuda(): void {
    if (!animation || opcoesDeMuda.length === 0) return
    const index = opcoesDeMuda.indexOf(muda)
    const proxima = opcoesDeMuda[(index + 1) % opcoesDeMuda.length] as string
    const next = { ...mudas, [animation.id]: proxima }
    setMudas(next)
    gravarLocal(CHAVES.oQueMuda(asset.id), next)
    onFala(COPY.construtor.combinado(proxima))
  }

  function trocarVelocidade(): void {
    if (!animation) return
    const proxima = VELOCIDADES[(velocidade + 1) % VELOCIDADES.length]
    if (proxima) commit(setAnimationFps(asset, animation.id, proxima.fps))
  }

  function escolherAnimacao(id: string, nome: string): void {
    onTocando(false)
    session.getState().selectAnimation(id)
    setListaAberta(false)
    onFala(COPY.construtor.animacaoEscolhida(nome))
  }

  function novaAnimacao(): void {
    const { asset: next, animationId: id } = addAnimation(asset)
    if (!id || !commit(next)) return
    onTocando(false)
    session.getState().selectAnimation(id)
    const nome = next.animations.find((item) => item.id === id)?.name ?? ''
    setNomeAnimacao(nome)
    onFala(COPY.construtor.animacaoNova(nome))
  }

  function renomear(): void {
    if (!animation || nomeAnimacao === null) return
    commit(renameAnimation(asset, animation.id, nomeAnimacao))
    setNomeAnimacao(null)
  }

  function verMexer(): void {
    if (tocando) {
      onTocando(false)
      onFala(COPY.construtor.falaParou)
      return
    }
    if (total < 2) {
      onFala(COPY.construtor.falaUmQuadro)
      return
    }
    if (menosMovimento(apoioMenosMovimento)) {
      const seguinte = (atual + 1) % total
      session.getState().selectFrame(seguinte)
      onFala(COPY.construtor.falaProximo(seguinte + 1))
      return
    }
    onTocando(true)
    onFala(COPY.construtor.falaMexendo(muda))
  }

  const vel = VELOCIDADES[velocidade] ?? VELOCIDADES[1]
  return (
    <section
      className="pin-faisca-quadros pin-construtor-quadros"
      aria-label={COPY.construtor.quadros}
    >
      <div className="pin-construtor-quadros__anim">
        <button
          type="button"
          className="pin-construtor-mini"
          aria-label={COPY.construtor.animacao(animation.name)}
          aria-expanded={listaAberta}
          onClick={() => {
            setListaAberta((aberta) => !aberta)
            setNomeAnimacao(null)
          }}
        >
          <IconeQuadros />
          <span className="pin-construtor-quadros__nome">{animation.name}</span>
        </button>
        {soQuadros ? null : (
          <button type="button" className="pin-construtor-muda" onClick={trocarMuda}>
            {COPY.construtor.oQueMuda} <b>{muda}</b>
          </button>
        )}
      </div>
      {listaAberta ? (
        <fieldset className="pin-construtor-animacoes" aria-label={COPY.construtor.animacoes}>
          {asset.animations.map((item) => (
            <button
              key={item.id}
              type="button"
              className="pin-construtor-mini"
              aria-pressed={item.id === animation.id}
              onClick={() => escolherAnimacao(item.id, item.name)}
            >
              {item.name}
            </button>
          ))}
          <label className="pin-construtor-campo">
            <span className="sr-only">{COPY.construtor.nomeDaAnimacao}</span>
            <input
              type="text"
              value={nomeAnimacao ?? animation.name}
              maxLength={PINTA_LIMITS.maxAnimationNameChars}
              onChange={(event) => setNomeAnimacao(event.target.value)}
              onBlur={renomear}
              onKeyDown={(event) => {
                if (event.key === 'Enter') renomear()
              }}
            />
          </label>
          <button
            type="button"
            className="pin-construtor-mini"
            disabled={asset.animations.length >= PINTA_LIMITS.maxAnimations}
            onClick={novaAnimacao}
          >
            <IconeMais size={16} />
            {COPY.construtor.novaAnimacao}
          </button>
        </fieldset>
      ) : null}
      <div className="pin-construtor-quadros__lista">
        {animation.frames.map((frame, index) => (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: o quadro é a posição dele
            key={index}
            type="button"
            className="pin-faisca-quadro"
            aria-label={COPY.construtor.quadro(index + 1)}
            aria-pressed={index === atual}
            onClick={() => escolherQuadro(index)}
          >
            <VectorFrameSvg
              width={asset.frameWidth}
              face={asset.carinha}
              height={asset.frameHeight}
              shapes={frame as VectorFrame}
              className="pin-faisca-quadro__svg"
            />
            <span className="pin-faisca-quadro__numero" aria-hidden="true">
              {index + 1}
            </span>
          </button>
        ))}
        {total < max ? (
          <button
            type="button"
            className="pin-faisca-quadro pin-faisca-quadro--novo"
            aria-label={COPY.construtor.novoQuadro}
            onClick={novoQuadro}
          >
            <IconeMais size={20} />
          </button>
        ) : null}
      </div>
      {soQuadros ? null : (
        <>
          <span className="pin-faisca-espaco" />
          <button
            type="button"
            className="pin-faisca-seda"
            aria-pressed={onion}
            onClick={() => session.getState().toggleOnion()}
          >
            <IconePapelDeSeda />
            {COPY.construtor.papelDeSeda}
          </button>
          <button
            type="button"
            className="pin-faisca-seda pin-construtor-vel"
            aria-label={COPY.construtor.velocidadeAria(vel.nome)}
            onClick={trocarVelocidade}
          >
            <span className="pin-construtor-vel__nome">{vel.nome}</span>
            {COPY.construtor.velocidade}
          </button>
          <button type="button" className="pin-faisca-mexer" onClick={verMexer}>
            <IconeTocar tocando={tocando} />
            {tocando ? COPY.construtor.parar : COPY.construtor.verMexer}
          </button>
        </>
      )}
    </section>
  )
}
