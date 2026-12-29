'use client'

import { Botao, Zappy } from '@sistemazero/member-shell/components/kids'
import type { GravacaoEmCurso } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { RefreshCw, Square } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useFaixa } from './faixa'

const INTERVALO_MS = 90
const ATRASOS = Array.from({ length: 24 }, (_, i) => (23 - i) * INTERVALO_MS)

/** Amostras do volume do microfone. Nenhum áudio é armazenado no medidor. */
function Ondas({ nivel }: { nivel: number }) {
  const atual = useRef(nivel)
  atual.current = nivel
  const faixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const barras = faixa.current?.querySelectorAll('span')
    if (!barras) return
    const timer = setInterval(() => {
      barras.forEach((barra, i) => {
        const seguinte = barras[i + 1]
        const volume = seguinte ? Number(seguinte.dataset.nivel ?? 0) : atual.current
        barra.dataset.nivel = String(volume)
        barra.style.height = `${12 + volume * 88}%`
      })
    }, INTERVALO_MS)
    return () => clearInterval(timer)
  }, [])
  return (
    <div ref={faixa} className="kz-ondas" data-sz-voice-meter aria-hidden>
      {ATRASOS.map((atraso) => (
        <span key={atraso} />
      ))}
    </div>
  )
}

export function GravandoNaAula({ nivel, aviso, parar }: GravacaoEmCurso) {
  return (
    <>
      <div className="kz-gravando-aula">
        <div>
          <strong role="status">{aviso}</strong>
          <Ondas nivel={nivel} />
        </div>
        <Botao papel="tirar" icone={Square} onClick={parar}>
          Parar
        </Botao>
      </div>
      <p className="kz-apoio">Depois, o que você falou aparece escrito para conferir.</p>
    </>
  )
}

export function GravandoPedido({ nivel, aviso, parar, repetir }: GravacaoEmCurso) {
  const faisca = useFaixa() === 'faisca'
  return (
    <div className="kz-gravando-pedido">
      <div className="kz-ajuda__rosto">
        <Zappy pose="speaking" />
      </div>
      <h2 className="kz-secao">Estou escutando você</h2>
      {!faisca && <p>O que você falar vira texto, e você pode mudar antes de enviar.</p>}
      <span role="status" className={aviso === 'Pode falar.' ? 'sr-only' : 'kz-apoio'}>
        {aviso}
      </span>
      <Ondas nivel={nivel} />
      <div className="kz-acoes">
        <Botao grande papel="terminar" onClick={parar}>
          Já falei
        </Botao>
        <Botao grande papel="outro" icone={RefreshCw} onClick={repetir}>
          Falar de novo
        </Botao>
      </div>
    </div>
  )
}
