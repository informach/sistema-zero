import { ChevronDown, ChevronUp, Square, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { memoria } from './local'
export function Ponte({ chave, p, audio, play, compacto, pag, canal, destacar }) {
  const pref = `preferencias:${chave}:ponte`
  const [aberta, abrir] = useState(() => !chave || memoria.getItem(pref) !== 'fechada')
  const [passo, marcar] = useState(-1)
  const frame = useRef()
  function parar() {
    if (frame.current) {
      cancelAnimationFrame(frame.current)
      frame.current = null
      audio.sessao()
    }
    marcar(-1)
    destacar(null)
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: uma troca de pista ou de andamento encerra a demonstração.
  useEffect(() => {
    marcar(-1)
    return () => {
      if (frame.current) {
        cancelAnimationFrame(frame.current)
        frame.current = null
        audio.sessao()
      }
      destacar(null)
    }
  }, [canal, p.bpm, audio, destacar])
  useEffect(() => {
    if (play.tocando && frame.current) {
      cancelAnimationFrame(frame.current)
      frame.current = null
      marcar(-1)
      destacar(null)
    }
  }, [play.tocando, destacar])
  function ouvir() {
    if (frame.current) {
      parar()
      return
    }
    play.parar()
    const ctx = audio.iniciar(),
      t = ctx.currentTime + 0.06,
      tempo = 60 / p.bpm
    audio.mix(p)
    pag(0)
    for (let i = 0; i < 4; i++) audio.nota(p, 1, i === 0 ? 0 : 1, t + i * tempo)
    let ultimo = -1
    const animar = () => {
      const n = Math.floor(((ctx.currentTime - t) * 4) / tempo)
      if (n >= 16) {
        parar()
        pag(0)
        abrir(false)
        if (chave) memoria.setItem(pref, 'fechada')
        return
      }
      if (n >= 0 && n !== ultimo) {
        ultimo = n
        marcar(n)
        destacar(n)
        if (compacto) pag(n < 8 ? 0 : 1)
      }
      frame.current = requestAnimationFrame(animar)
    }
    frame.current = requestAnimationFrame(animar)
  }
  return (
    <div className="ponte">
      <div className="ponte-top">
        <button
          type="button"
          aria-expanded={aberta}
          onClick={() => {
            parar()
            abrir(!aberta)
            if (chave) memoria.setItem(pref, aberta ? 'fechada' : 'aberta')
          }}
        >
          {aberta ? <ChevronUp size={17} /> : <ChevronDown size={17} />}1 casa = 4 passos
        </button>
        {aberta && (
          <button type="button" onClick={ouvir}>
            {passo < 0 ? <Volume2 size={18} /> : <Square size={16} />}
            {passo < 0 ? 'Ouvir o pulso' : 'Parar exemplo'}
          </button>
        )}
      </div>
      {aberta && (
        <>
          <div className="quatro">
            {[0, 1, 2, 3].map((k) => (
              <div key={k} data-beat={Math.floor(passo / 4) === k || undefined}>
                <b>Casa {k + 1}</b>
                <div>
                  {[0, 1, 2, 3].map((j) => (
                    <span key={j} data-beat={passo === k * 4 + j || undefined}>
                      {k * 4 + j + 1}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="indicacoes">
            <b>↓ Qual som?</b>
            <span>Quando vai tocar? →</span>
          </div>
        </>
      )}
    </div>
  )
}
