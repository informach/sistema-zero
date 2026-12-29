'use client'

import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { clsx } from 'clsx'
import { LayoutGrid, Maximize2, Minimize2, Monitor, Wifi, WifiOff } from 'lucide-react'
import { type ReactNode, useLayoutEffect, useRef } from 'react'
import { Placa } from '../biblioteca'
import { Desenho } from '../icone'
import { fundoDoPalco, type LugarDoPalco } from '../jogo/fundos'
import { Ladrilho } from '../ladrilho'
import type { CorDeFuncao } from '../regua'
import type { Icone } from '../tipos'

export interface ProgramaDoComputador<T extends string = string> {
  id: T
  nome: string
  icone: Icone
  cor: CorDeFuncao
}

/** O papel de parede: o lugar da biblioteca de cada faixa. */
const PAREDE: Record<AgeBand, LugarDoPalco> = {
  faisca: 'feira',
  explorador: 'praca',
  construtor: 'horta',
  inventor: 'lab',
  arquiteto: 'festival',
  visionario: 'festival',
  realizador: 'sala',
}

/**
 * O alto da página do Meu Computador, com as peças do alto das outras ferramentas: a volta, a
 * plaquinha com o nome, o Ouvir e os Apoios. O `recado` é o que acabou de acontecer.
 */
export function AltoDoComputador({
  nome,
  frase,
  recado,
  fica,
  voltar,
  ouvir,
  apoios,
}: {
  nome: string
  /** O que fazer agora. Com um programa aberto não há frase: quem fala é a janela dele. */
  frase?: string
  recado?: string
  /** Um aviso que vale até ser resolvido. Onde o recado some sozinho, este continua. */
  fica?: boolean
  voltar?: ReactNode
  ouvir?: ReactNode
  apoios?: ReactNode
}) {
  return (
    <header className="kz-galeria__alto kz-alto-do-pc">
      <div className="kz-linha">
        {voltar}
        <Placa nome={nome} lugar={frase} cor="verde" icone={Monitor} />
        {ouvir}
      </div>
      <p role="status" className="kz-alto-do-pc__recado" data-fica={fica ? '' : undefined}>
        {recado ? <span key={recado}>{recado}</span> : null}
      </p>
      <div className="kz-galeria__lado">{apoios}</div>
    </header>
  )
}

/**
 * O computador das atividades: a moldura, o papel de parede e, embaixo, a barra. A borda grossa e o
 * pé são dos menores; do Arquiteto em diante o computador ocupa o palco inteiro. A faixa vai no
 * próprio computador porque o Admin e o Família o mostram fora do Kids.
 */
export function Computador({
  faixa,
  rotulo = 'Computador da atividade',
  barra,
  ampliado = false,
  onReduzir,
  pedido,
  embaixo,
  children,
  className,
}: {
  faixa: AgeBand
  rotulo?: string
  barra: ReactNode
  /** Por cima de tudo, na tela inteira, com o pedido em cima. */
  ampliado?: boolean
  onReduzir?: () => void
  pedido?: ReactNode
  /** As perguntas da missão: continuam à mão com o computador ampliado. */
  embaixo?: ReactNode
  children: ReactNode
  className?: string
}) {
  const caixa = useRef<HTMLElement>(null)
  // O `popover` põe o computador por cima de tudo sem tirá-lo do lugar: nada recomeça. Entra e sai
  // antes de a tela ser pintada: depois, a volta mostrava por um instante a largura da tela inteira.
  useLayoutEffect(() => {
    const el = caixa.current
    if (!el || !ampliado) return
    if (typeof el.showPopover === 'function') {
      el.setAttribute('popover', 'manual')
      el.showPopover()
    }
    const sair = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onReduzir?.()
    }
    document.addEventListener('keydown', sair)
    return () => {
      document.removeEventListener('keydown', sair)
      if (el.hasAttribute('popover')) {
        if (el.matches(':popover-open')) el.hidePopover()
        el.removeAttribute('popover')
      }
    }
  }, [ampliado, onReduzir])
  return (
    <section
      ref={caixa}
      className={clsx('kz-computador', className)}
      data-band={faixa}
      data-ampliado={ampliado || undefined}
      aria-label={rotulo}
    >
      {ampliado && pedido ? <div className="kz-computador__pedido">{pedido}</div> : null}
      <div className="kz-computador__moldura">
        <div className="kz-computador__tela">
          <div
            className="kz-computador__parede"
            aria-hidden
            // biome-ignore lint/security/noDangerouslySetInnerHtml: desenho fixo de `jogo/fundos`.
            dangerouslySetInnerHTML={{ __html: fundoDoPalco(PAREDE[faixa], true) }}
          />
          <div className="kz-computador__area">{children}</div>
          {barra}
        </div>
      </div>
      <span className="kz-computador__pe" aria-hidden />
      {embaixo}
    </section>
  )
}

/** A barra de baixo: os programas abertos, a internet, a hora e o botão de ampliar. */
export function BarraDoComputador<T extends string>({
  programas,
  abertos,
  atual,
  sugerido,
  onAbrir,
  menuAberto,
  onMenu,
  internet,
  hora,
  ampliado,
  onAmpliar,
}: {
  /** Todos os da missão: aparecem ao tocar em Programas. */
  programas: readonly ProgramaDoComputador<T>[]
  abertos: readonly T[]
  atual: T | null
  /** O programa do passo de agora, quando outro está na frente: fechado, quem chama é Programas. */
  sugerido?: T
  onAbrir: (id: T) => void
  menuAberto: boolean
  onMenu: () => void
  /** Sem valor, a internet ainda não é assunto (Faísca). */
  internet?: boolean
  hora?: string
  ampliado: boolean
  onAmpliar?: () => void
}) {
  return (
    <div
      role="toolbar"
      aria-label="Barra do computador"
      className="kz-barra-do-pc"
      data-cheia={abertos.length > 4 || undefined}
    >
      <button
        type="button"
        aria-expanded={menuAberto}
        aria-label="Programas"
        data-destaque={(!menuAberto && sugerido && !abertos.includes(sugerido)) || undefined}
        onClick={onMenu}
      >
        <Desenho icone={LayoutGrid} traco={2.8} />
        <span>Programas</span>
      </button>
      {abertos.length ? <i aria-hidden /> : null}
      {abertos.map((id) => {
        const p = programas.find((x) => x.id === id)
        return p ? (
          <button
            key={id}
            type="button"
            aria-label={p.nome}
            aria-current={id === atual || undefined}
            data-destaque={id === sugerido || undefined}
            onClick={() => onAbrir(id)}
          >
            <Ladrilho icone={p.icone} cor={p.cor} />
            <span>{p.nome}</span>
          </button>
        ) : null
      })}
      <span className="kz-barra-do-pc__fim">
        {internet === undefined ? null : (
          <span className="kz-barra-do-pc__rede" data-ligada={internet}>
            <Desenho icone={internet ? Wifi : WifiOff} />
            <span>{internet ? 'Internet ligada' : 'Sem internet'}</span>
          </span>
        )}
        {hora ? <time>{hora}</time> : null}
        {onAmpliar && (
          <button
            type="button"
            aria-label={ampliado ? 'Voltar ao tamanho normal' : 'Ampliar o computador'}
            aria-pressed={ampliado}
            onClick={onAmpliar}
          >
            <Desenho icone={ampliado ? Minimize2 : Maximize2} />
          </button>
        )}
      </span>
    </div>
  )
}

/** Os programas na mesa, para abrir: figuras grandes com o nome embaixo. */
export function ProgramasDaMesa<T extends string>({
  programas,
  onAbrir,
  rotulo = 'Programas do computador',
  sugerido,
  naJanela = false,
}: {
  programas: readonly ProgramaDoComputador<T>[]
  onAbrir: (id: T) => void
  rotulo?: string
  /** O programa do passo de agora. */
  sugerido?: T
  /** O menu Programas, por cima das janelas. */
  naJanela?: boolean
}) {
  return (
    <ul
      className={clsx('kz-programas', naJanela && 'kz-programas--menu')}
      aria-label={rotulo}
      data-quantos={programas.length}
    >
      {programas.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            data-destaque={p.id === sugerido || undefined}
            onClick={() => onAbrir(p.id)}
          >
            <Ladrilho icone={p.icone} cor={p.cor} />
            <b>{p.nome}</b>
          </button>
        </li>
      ))}
    </ul>
  )
}
