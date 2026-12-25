'use client'

import { Check, X } from 'lucide-react'
import { cn } from '../../../../lib/cn'

/** Quem dá a resposta na placa (as crianças ilustradas do Explorador). */
export type QuemConfere = 'dede' | 'debinha'

/**
 * Em tela baixa o palco (`--fg-escala`) e o quadro de dentro (`--fg-quadro`) encolhem: os botões
 * crescem na mesma medida e ficam com 48 px no dedo.
 */
const ALVO =
  '[--fg-alvo-placa:max(3.5rem,calc(48px/(var(--fg-escala,1)*var(--fg-quadro,1))))] sm:[--fg-alvo-placa:max(4rem,calc(48px/(var(--fg-escala,1)*var(--fg-quadro,1))))]'

const FOTO: Readonly<Record<QuemConfere, { src: string; nome: string; diz: string }>> = {
  dede: { src: '/ilustra/dede-flat.webp', nome: 'Dedé', diz: 'O Dedé diz:' },
  debinha: { src: '/ilustra/debinha-flat.webp', nome: 'Debinha', diz: 'A Debinha diz:' },
}

/**
 * A placa “conferir” do Explorador Intermediário (canvas “Matemática · Explorador · Intermediário”):
 * o Dedé ou a Debinha dá uma resposta (`config.placa`, pública) e a criança diz “Está certo” ou
 * “Não está”. O veredito vai na jogada (`play.veredito`): “Está certo” decide e o avaliador devolve
 * o porquê (o erro típico); “Não está” libera o material para mostrar onde está o erro.
 *
 * Uso: `{aberta ? <PlacaConferir placa={config.placa} disabled={disabled} onResponder={(v) => …} /> : null}`.
 * Em telas estreitas (o retrato do celular), os botões vão para a linha de baixo, cada um com metade.
 *
 * Avançado: a placa traz uma frase GERAL e os rótulos próprios (`placa.sim` / `placa.nao`: “Vale
 * sempre” / “Não vale”). “Vale sempre” responde `certo`; “Não vale”, `errado`.
 */
export function PlacaConferir({
  placa,
  onResponder,
  disabled,
  className,
}: Readonly<{
  placa: Readonly<{ quem: QuemConfere; texto: string; sim?: string; nao?: string }>
  onResponder: (veredito: 'certo' | 'errado') => void
  disabled?: boolean
  className?: string
}>) {
  const foto = FOTO[placa.quem]
  return (
    <div
      role="group"
      aria-label={`${foto.diz} ${placa.texto}`}
      className={cn(
        'fg-placa flex flex-wrap items-center gap-3 rounded-[1.4rem] bg-white p-3',
        className,
      )}
      style={{
        boxShadow:
          '0 0 0 3px var(--fg-ilha-linha, #a9c0f0), 0 6px 0 3px var(--fg-ilha-linha, #a9c0f0)',
      }}
    >
      <span
        className="block size-14 shrink-0 overflow-hidden rounded-[1.1rem]"
        style={{ background: 'var(--fg-ilha-clara, #c4d5fb)' }}
      >
        <img
          src={foto.src}
          alt={foto.nome}
          width={56}
          height={106}
          draggable={false}
          className="h-[106px] w-14 select-none object-cover object-top"
        />
      </span>
      <p className="sz-display min-w-0 flex-1 text-lg leading-tight sm:text-2xl">
        <b style={{ color: 'var(--fg-ilha-escura, #0a2a7a)' }}>{foto.diz}</b> {placa.texto}
      </p>
      <div className={cn('flex w-full gap-2 sm:w-auto sm:shrink-0', ALVO)}>
        <button
          type="button"
          disabled={disabled}
          aria-label={placa.sim ?? 'Está certo'}
          onClick={() => onResponder('certo')}
          className="sz-display flex min-h-[var(--fg-alvo-placa)] flex-1 items-center justify-center gap-2 rounded-[1.25rem] bg-white px-4 text-xl text-slate-900 sm:whitespace-nowrap shadow-[0_0_0_3px_#d6deea,0_5px_0_3px_#b9c6d9] transition active:translate-y-1 disabled:opacity-50"
        >
          <Check className="size-6 shrink-0" strokeWidth={3} aria-hidden="true" />
          {placa.sim ?? 'Está certo'}
        </button>
        <button
          type="button"
          disabled={disabled}
          aria-label={placa.nao ?? 'Não está'}
          onClick={() => onResponder('errado')}
          className="sz-display flex min-h-[var(--fg-alvo-placa)] flex-1 items-center justify-center gap-2 rounded-[1.25rem] bg-white px-4 text-xl text-slate-900 sm:whitespace-nowrap shadow-[0_0_0_3px_#d6deea,0_5px_0_3px_#b9c6d9] transition active:translate-y-1 disabled:opacity-50"
        >
          <X className="size-6 shrink-0" strokeWidth={3} aria-hidden="true" />
          {placa.nao ?? 'Não está'}
        </button>
      </div>
    </div>
  )
}
