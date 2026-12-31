import { useEffect, useRef } from 'react'
import { useStore } from 'zustand'
import { useEstado, useJogo } from '../estado/contexto'
import { casaMoradaStore } from '../estado/morada'
import { useToque } from '../estado/preferencias'
import { BALAO } from '../sistemas/balao'
import { PAINEL_DA_FOTO, podeEntrarNaFoto } from '../sistemas/modo-foto'
import { Icone } from './icones'
/** O botão do modo foto (a tecla F continua valendo, pelo `AtalhoDaFoto`). */
export function BotaoDaFoto() {
  const { loja, plataforma } = useJogo()
  const casa = casaMoradaStore(loja, plataforma)
  const editando = useStore(casa, (s) => s.editing)
  const pode = useEstado((s) => podeEntrarNaFoto(s, editando))
  return (
    <button
      type="button"
      className="arq-botao-icone arq-vidro"
      aria-label="Modo foto"
      title="Modo foto (F)"
      disabled={!pode}
      onClick={() => {
        if (podeEntrarNaFoto(loja.getState(), casa.getState().editing))
          loja.getState().abrirPainel(PAINEL_DA_FOTO)
      }}
    >
      <Icone nome="foto" tamanho={22} />
    </button>
  )
}

/** A altura do balão no voo, de 0 ao teto (`BALAO.teto`), e o fogo aceso. */
export function AlturaDoBalao() {
  const { movimento } = useJogo()
  const voando = useEstado((s) => s.modo === 'balao')
  const barra = useRef<HTMLElement>(null)
  const fogo = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!voando) return
    let quadro = 0
    const mostrar = () => {
      const v = movimento.balao
      if (v && barra.current) {
        const f = Math.min(1, Math.max(0, (v.pe.y - v.tampo) / BALAO.teto))
        barra.current.style.height = `${f * 100}%`
        fogo.current?.toggleAttribute('data-aceso', v.fogo)
      }
      quadro = requestAnimationFrame(mostrar)
    }
    mostrar()
    return () => cancelAnimationFrame(quadro)
  }, [voando, movimento])
  if (!voando) return null
  return (
    <div className="arq-altura arq-vidro" aria-hidden="true">
      <small>Altura</small>
      <span className="arq-altura-trilho">
        <i ref={barra} />
      </span>
      <span ref={fogo} className="arq-altura-fogo">
        <Icone nome="energia" tamanho={18} />
      </span>
    </div>
  )
}

/**
 * Deitada na cama (fase2-13): a tela escurece um pouco em volta e uma barrinha mostra a energia
 * voltando. Não pega toque nem clique (é só um véu por cima do jogo).
 */
export function Soneca() {
  const deitada = useEstado((s) => s.descanso === 'deitar')
  const energia = useEstado((s) => Math.round(s.salvamento.necessidades.energia))
  if (!deitada) return null
  return (
    <div className="arq-soneca">
      <div className="arq-soneca-cartao arq-cartao">
        <b>Soneca</b>
        <div
          className="arq-soneca-barra"
          role="progressbar"
          aria-label="Energia"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={energia}
        >
          <i style={{ width: `${energia}%` }} />
        </div>
      </div>
    </div>
  )
}

/**
 * Cochilando no lugar com a energia no zero (lacunas, 01/11/2026): a tela escurece ali mesmo, com o
 * Zzz, e ela acorda em casa. Não pega toque nem clique.
 */
export function Cochilo() {
  const cochilando = useEstado((s) => s.cochilando)
  if (!cochilando) return null
  return (
    <div className="arq-soneca arq-cochilo" role="status">
      <div className="arq-soneca-cartao arq-cartao">
        <b>Cochilando</b>
        <span aria-hidden="true">Zzz</span>
      </div>
    </div>
  )
}

/** A tecla (ou, no toque, o botão) da ação perto, e o que fazer no cipó e no tronco. */
export function Acao() {
  const alvo = useEstado((s) => s.alvo)
  const modo = useEstado((s) => s.modo)
  const toque = useToque()
  if (modo === 'cipo') {
    return (
      <div className="arq-acao">
        <span className="arq-tecla">{toque ? 'Soltar' : 'Espaço'}</span>
        Soltar do cipó
        <span className="arq-tecla">{toque ? '◎' : 'W S'}</span>
        Balançar
      </div>
    )
  }
  if (modo === 'descanso') {
    return (
      <div className="arq-acao">
        <span className="arq-tecla">{toque ? '◎' : 'W A S D'}</span>
        ou
        <span className="arq-tecla">{toque ? 'Usar' : 'E'}</span>
        para levantar
      </div>
    )
  }
  if (modo === 'montar') {
    return (
      <div className="arq-acao">
        <span className="arq-tecla">{toque ? '◎' : 'W A S D'}</span>
        Andar
        <span className="arq-tecla">{toque ? 'Pular' : 'Espaço'}</span>
        Pular
        <span className="arq-tecla">{toque ? 'Usar' : 'E'}</span>
        Descer do dino
      </div>
    )
  }
  if (modo === 'planar') {
    return (
      <div className="arq-acao">
        <span className="arq-tecla">{toque ? '◎' : 'W A S D'}</span>
        Guiar
        <span className="arq-tecla">{toque ? 'Fechar' : 'Espaço'}</span>
        Fechar o planador
        {/* O baú no alto do vento (N12) se abre planando. */}
        {alvo ? (
          <>
            <span className="arq-tecla">{toque ? 'Usar' : 'E'}</span>
            {alvo.rotulo}
          </>
        ) : null}
      </div>
    )
  }
  if (modo === 'escalada') {
    return (
      <div className="arq-acao">
        <span className="arq-tecla">{toque ? '◎' : 'W S'}</span>
        Subir e descer
        <span className="arq-tecla">{toque ? 'Pular' : 'Espaço'}</span>
        Pular do tronco
      </div>
    )
  }
  if (modo === 'balao') {
    return (
      <div className="arq-acao">
        <span className="arq-tecla">{toque ? 'Subir' : 'Espaço'}</span>
        Segure para subir
        {/* No toque o joystick já mostra o lado; a dica fica curta para não cobrir o polegar. */}
        {toque ? null : (
          <>
            <span className="arq-tecla">W A S D</span>
            Para os lados
          </>
        )}
        {alvo ? (
          <>
            <span className="arq-tecla">{toque ? 'Usar' : 'E'}</span>
            {alvo.rotulo}
          </>
        ) : null}
      </div>
    )
  }
  if (!alvo) return null
  return (
    <div className="arq-acao">
      <span className="arq-tecla">{toque ? 'Usar' : 'E'}</span>
      {alvo.rotulo}
    </div>
  )
}
