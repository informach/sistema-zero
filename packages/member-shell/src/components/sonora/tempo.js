import { useCallback, useEffect, useRef, useState } from 'react'
import { AudioSonora, eventos, hora, segundos, tamanho } from './motor.js'
import { abrirPiano, transport } from './musica'

/** O volume de quem ainda não escolheu. */
export const VOLUME = 0.54

/** O som de uma tela do Sonora, com o volume dela. */
export function useSom() {
  const [audio] = useState(() => new AudioSonora())
  const [volume, nivel] = useState(audio.volume)
  const ajustar = useCallback(
    (v) => {
      audio.nivel(v)
      nivel(v)
    },
    [audio],
  )
  useEffect(
    () => () => {
      audio.ctx?.close().catch(() => {})
    },
    [audio],
  )
  return { audio, volume, ajustar }
}

/** Toca uma música inteira, passo a passo, no relógio do áudio. */
export function useControleDeTempo(audio, p, repetir, aoPasso) {
  const [tocando, tocar] = useState(false)
  const [pos, set] = useState(-1)
  const id = useRef(null)
  const piano = useRef(null)
  const marca = useRef(0)
  const live = useRef(p)
  const loop = useRef(repetir)
  live.current = p
  loop.current = repetir
  const parar = useCallback(
    (pausa = false) => {
      piano.current?.()
      piano.current = null
      clearInterval(id.current)
      id.current = null
      audio.sessao()
      tocar(false)
      if (!pausa) {
        set(-1)
        marca.current = 0
      }
    },
    [audio],
  )
  /** `outra` = a música que vai tocar, quando ela ainda não é a da tela. */
  function comecar(desde = 0, outra = live.current) {
    const ctx = audio.iniciar()
    parar()
    live.current = outra
    audio.mix(outra)
    tocar(true)
    if (outra.partes[0]?.piano) {
      piano.current = transport(
        audio,
        abrirPiano(outra),
        0,
        false,
        () => {},
        () => parar(),
      )
      return
    }
    let s = desde
    let next = ctx.currentTime + 0.038
    let fila = []
    function tick() {
      const obj = live.current
      const now = ctx.currentTime
      if (now - next > 0.15) {
        next = now + 0.02
        fila = []
      }
      if (!tamanho(obj)) {
        parar()
        return
      }
      while (next <= now + 0.085) {
        if (s >= tamanho(obj)) {
          if (!loop.current) {
            if (now >= next) {
              clearInterval(id.current)
              id.current = null
              tocar(false)
              marca.current = 0
              set(-1)
            }
            break
          }
          s = 0
        }
        const part = Math.floor(s / 16)
        for (const [c, n] of eventos(obj, s % 16, part))
          audio.nota(obj, c, n, next, segundos(obj, obj.partes[part], c, (s % 16) * 8 + n))
        fila.push([s, next])
        next += hora(obj, s + 1) - hora(obj, s)
        s++
      }
      while (fila.length && fila[0][1] <= now + 0.012) {
        const [i] = fila.shift()
        marca.current = i + 1
        set(i)
        aoPasso?.(i)
      }
    }
    tick()
    id.current = setInterval(tick, 18)
  }
  function alternar() {
    if (tocando) parar(true)
    else comecar(marca.current < tamanho(p) ? marca.current : 0)
  }
  useEffect(() => {
    audio.mix(p)
  }, [p, audio])
  useEffect(() => {
    const off = () => {
      if (document.hidden) parar()
    }
    document.addEventListener('visibilitychange', off)
    return () => {
      document.removeEventListener('visibilitychange', off)
      piano.current?.()
      clearInterval(id.current)
      audio.sessao()
    }
  }, [audio, parar])
  return { pos, tocando, parar, alternar, comecar }
}
