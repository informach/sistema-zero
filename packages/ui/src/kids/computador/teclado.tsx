'use client'

import { clsx } from 'clsx'
import { ArrowBigUp, CornerDownLeft, Delete } from 'lucide-react'
import type { CSSProperties, KeyboardEvent } from 'react'
import { Desenho } from '../icone'
import type { Icone } from '../tipos'
import { type Alvo, corDoDedo, maoDoShift, symbols, type TeclaDaRodada } from './teclas'

const FIGURA: Record<string, Icone> = { Apagar: Delete, Enter: CornerDownLeft }
const NOME: Record<string, string> = {
  ' ': 'Espaço',
  '´': 'Tecla do acento agudo',
  '~': 'Tecla do til',
}

/** Uma única parada de Tab no teclado. As setas percorrem só as teclas à vista. */
function navegarTeclas(e: KeyboardEvent<HTMLButtonElement>) {
  if (e.altKey || e.metaKey || e.ctrlKey || !e.key.startsWith('Arrow')) return
  const atual = e.currentTarget
  const linha = atual.parentElement
  if (!linha) return
  const teclas = (el: Element | null) =>
    Array.from(el?.querySelectorAll<HTMLButtonElement>('button') ?? []).filter((b) => b.offsetWidth)
  e.preventDefault()
  let destino: HTMLButtonElement | undefined
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const visiveis = teclas(linha).filter((b) => b.offsetTop === atual.offsetTop)
    destino = visiveis[visiveis.indexOf(atual) + (e.key === 'ArrowLeft' ? -1 : 1)]
  } else {
    // No celular uma fileira do teclado pode ocupar duas linhas visuais.
    const sentido = e.key === 'ArrowUp' ? -1 : 1
    const centro = atual.offsetLeft + atual.offsetWidth / 2
    let vertical = Infinity
    let lateral = Infinity
    for (const b of teclas(linha.parentElement)) {
      const dy = sentido * (b.offsetTop - atual.offsetTop)
      if (dy <= 0 || dy > vertical) continue
      const dx = Math.abs(b.offsetLeft + b.offsetWidth / 2 - centro)
      if (dy === vertical && dx >= lateral) continue
      destino = b
      vertical = dy
      lateral = dx
    }
  }
  destino?.focus()
}

/**
 * O teclado da rodada, só com o que a frase pede. A tecla de agora é a amarela; quando ela pede
 * Shift, as duas acendem. Tab, Caps, Enter, Ctrl e Alt são desenho: não fazem nada aqui.
 */
export function TecladoDoPc({
  fileiras,
  duasMaos,
  alvo,
  acesa,
  errada,
  tocada,
  shift = false,
  caps = false,
  acento = '',
  parado = false,
  onTecla,
}: {
  fileiras: readonly (readonly TeclaDaRodada[])[]
  /** Uma cor por mão, e não por dedo. */
  duasMaos?: boolean
  /** `null`: a frase acabou. */
  alvo: Alvo | null
  /** A tecla de agora aparece em amarelo. */
  acesa: boolean
  /** A última tecla trocada, até o próximo toque. */
  errada?: string | null
  /** A que acabou de ser tocada. */
  tocada?: string
  shift?: boolean
  caps?: boolean
  acento?: string
  parado?: boolean
  onTecla: (tecla: string) => void
}) {
  const visiveis = fileiras.flat().filter(([k]) => k.length === 1)
  const parada =
    alvo && acesa
      ? alvo.shift && !shift
        ? 'Shift'
        : alvo.tecla
      : visiveis.some(([k]) => k === 'f')
        ? 'f'
        : visiveis[0]?.[0]
  return (
    <div
      className="kz-dig-teclado"
      role="group"
      aria-label="Teclado"
      aria-description="Use as setas para andar e Enter para tocar na tecla."
      inert={parado}
    >
      {fileiras.map((fileira, n) => (
        <div
          key={fileira[0]?.[0]}
          className="kz-dig-fileira"
          data-recuo={fileiras.length - n}
          data-so-espaco={fileira.length === 1 || undefined}
        >
          {fileira.map(([k, dedo, largura, soNoComputador]) => {
            const estilo = {
              '--dedo': corDoDedo(dedo, duasMaos),
              '--largura': largura,
            } as CSSProperties
            const extra = soNoComputador || undefined
            if (k.length > 1 && k !== 'Shift')
              return (
                <span
                  key={k + dedo}
                  className="kz-dig-tecla kz-dig-tecla--quieta"
                  data-extra={extra}
                  data-ligada={(k === 'Caps' && caps) || undefined}
                  style={estilo}
                  aria-hidden
                >
                  {FIGURA[k] ? <Desenho icone={FIGURA[k]} /> : k}
                </span>
              )
            const deShift = k === 'Shift'
            const daVez =
              !!alvo &&
              acesa &&
              (deShift ? alvo.shift && dedo === maoDoShift(alvo.dedo) : k === alvo.tecla)
            const cima = deShift ? undefined : symbols[k]
            const principal = shift && cima ? cima : k
            const nome = deShift
              ? `Shift ${dedo ? 'direito' : 'esquerdo'}`
              : (NOME[principal] ?? `Tecla ${principal.toUpperCase()}`)
            return (
              <button
                key={k + dedo}
                type="button"
                className={clsx('kz-dig-tecla', k === ' ' && 'kz-dig-tecla--espaco')}
                data-tecla={k}
                data-extra={extra}
                data-da-vez={daVez || undefined}
                data-errada={(errada === k && !daVez) || undefined}
                data-tocada={tocada === k || undefined}
                data-ligada={
                  (deShift && shift) || (!!acento && (k === acento || cima === acento)) || undefined
                }
                data-pede-shift={(daVez && !deShift && alvo.shift) || undefined}
                aria-label={nome}
                aria-pressed={deShift ? shift : undefined}
                tabIndex={
                  k === parada && (!deShift || dedo === maoDoShift(alvo?.dedo ?? 0)) ? 0 : -1
                }
                style={estilo}
                onKeyDown={navegarTeclas}
                onClick={() => onTecla(k)}
              >
                {deShift ? (
                  <>
                    <Desenho icone={ArrowBigUp} />
                    <span className="kz-dig-tecla__nome">Shift</span>
                  </>
                ) : (
                  <>
                    {cima ? (
                      <small className="kz-dig-tecla__cima" aria-hidden>
                        {shift ? k : cima}
                      </small>
                    ) : null}
                    {k === ' ' ? 'Espaço' : principal.toUpperCase()}
                    {k === 'f' || k === 'j' ? <i className="kz-dig-tecla__relevo" /> : null}
                  </>
                )}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
