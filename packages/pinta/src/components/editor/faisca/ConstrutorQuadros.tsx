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
import { Ajuste, Ajustes } from '@sistemazero/ui/kids'
import { Film, Gauge, Plus } from 'lucide-react'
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
import { FilaDeQuadros } from '../FilaDeQuadros'
import { menosMovimento } from '../menosMovimento'
import { CHAVES, gravarLocal, lerLocal } from './construtor'
import type { useVerMexer } from './verMexer'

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

export function ConstrutorQuadros({
  tocando,
  onTocando,
  onFala,
  opcoesDeMuda,
  max = CONSTRUTOR_QUADROS_MAX,
  soQuadros = false,
  mexer = null,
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
  /** Arquiteto e Visionário, que não têm o painel do Animar: Ver mexer e Papel de seda na fila. */
  mexer?: ReturnType<typeof useVerMexer> | null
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
    <FilaDeQuadros
      nome={COPY.construtor.quadros}
      antes={
        <div className="pin-construtor-anim">
          <Ajuste
            nome={animation.name}
            aria-label={COPY.construtor.animacao(animation.name)}
            desenho={<Film />}
            aria-expanded={listaAberta}
            onClick={() => {
              setListaAberta((aberta) => !aberta)
              setNomeAnimacao(null)
            }}
          />
          {soQuadros ? null : (
            <Ajuste nome={`${COPY.construtor.oQueMuda} ${muda}`} onClick={trocarMuda} />
          )}
          {listaAberta ? (
            <Ajustes nome={COPY.construtor.animacoes} className="pin-construtor-animacoes">
              {asset.animations.map((item) => (
                <Ajuste
                  key={item.id}
                  nome={item.name}
                  escolhido={item.id === animation.id}
                  onClick={() => escolherAnimacao(item.id, item.name)}
                />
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
              <Ajuste
                nome={COPY.construtor.novaAnimacao}
                desenho={<Plus />}
                disabled={asset.animations.length >= PINTA_LIMITS.maxAnimations}
                onClick={novaAnimacao}
              />
            </Ajustes>
          ) : null}
        </div>
      }
      quadros={animation.frames.map((frame, index) => ({
        nome: COPY.construtor.quadro(index + 1),
        miniatura: (
          <VectorFrameSvg
            width={asset.frameWidth}
            face={asset.carinha}
            height={asset.frameHeight}
            shapes={frame as VectorFrame}
            className="pin-faisca-quadro__svg"
          />
        ),
      }))}
      atual={atual}
      onQuadro={escolherQuadro}
      novo={total < max ? { nome: COPY.construtor.novoQuadro, onClick: novoQuadro } : null}
      seda={
        soQuadros && !mexer
          ? null
          : {
              nome: COPY.construtor.papelDeSeda,
              ligada: onion,
              onClick: () => session.getState().toggleOnion(),
            }
      }
      depois={
        soQuadros ? null : (
          <Ajuste
            nome={`${COPY.construtor.velocidade}: ${vel.nome}`}
            aria-label={COPY.construtor.velocidadeAria(vel.nome)}
            desenho={<Gauge />}
            onClick={trocarVelocidade}
          />
        )
      }
      mexer={
        mexer
          ? {
              nome: mexer.nome,
              tocando,
              onClick: () => mexer.mexer({ atual, total, fps: animation.fps }),
            }
          : soQuadros
            ? undefined
            : {
                nome: tocando ? COPY.construtor.parar : COPY.construtor.verMexer,
                tocando,
                onClick: verMexer,
              }
      }
    />
  )
}
