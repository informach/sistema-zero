'use client'

import {
  bandTrackUnitLine,
  type LearnerTrackChestView,
  type LearnerTrackItemView,
  type LearnerTrackUnitView,
} from '@sistemazero/core/band-tracks'
import { Botao } from '@sistemazero/member-shell/components/kids'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import {
  chestClaimPath,
  chestLabels,
  type FaltaParaOBau,
  faltaNaUnidade,
  type TrackChestTarget,
  unitChestTargets,
} from '@/lib/track-chest'
import { ChestIcon } from '../chest-icon'
import { useFaixa } from '../moldura/faixa'
import {
  BauAberto,
  BauAbrindo,
  BauFechado,
  BauNaoAbriu,
  BauPronto,
  type PremioDoBau,
} from '../moldura/janelas-do-bau'
import { UnitAnimationThumb } from './unit-animation'
import { useAbrirBau } from './use-abrir-bau'

/** O baú como nó do caminho da trilha: o diâmetro do nó e de que lado fica o nome. */
export interface BauNoCaminho {
  readonly tamanho: number
  /** O nó está à direita do caminho: o nome fica à esquerda dele. */
  readonly nomeAEsquerda: boolean
  /** A largura que cabe para o nome até a borda do caminho (medida no navegador). */
  readonly larguraDoNome?: number
}

const NO_NO_CAMINHO =
  'kids-node-link relative flex items-center rounded-full border-0 bg-transparent p-0 text-left focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4 disabled:cursor-wait'

/**
 * O baú no fim de cada unidade da trilha (Marco B, B5), todos do mesmo tamanho, como os módulos dos
 * cursos. Fechado, conta o que falta; pronto, abre; aberto, só mostra o que tinha. Abrir junta os
 * baús dos módulos dos cursos da unidade.
 */
export function TrackChest({
  target,
  chest,
  readOnly = false,
  falta = null,
  no,
}: {
  target: TrackChestTarget
  chest: LearnerTrackChestView
  readOnly?: boolean
  /** O que falta para abrir, para o baú fechado responder ao toque. */
  falta?: FaltaParaOBau | null
  /**
   * No caminho da trilha, o baú é o último nó da unidade, desenhado como o baú do módulo na página
   * do curso (`kids-node--chest`), com o nome e a linha ao lado como os nomes das etapas.
   */
  no?: BauNoCaminho
}) {
  const router = useRouter()
  const faixa = useFaixa()
  const recompensa = faixa === 'realizador'
  const raiz = useRef<HTMLDivElement>(null)
  const [abertoAgora, setAbertoAgora] = useState(false)
  const [janela, setJanela] = useState<'falta' | 'pronto' | null>(null)
  const [premio, setPremio] = useState<PremioDoBau | null>(null)
  const bau = useAbrirBau(chestClaimPath(target), (recebido) => {
    setAbertoAgora(true)
    if (recebido.xp > 0 || recebido.coins > 0) setPremio(recebido)
    router.refresh()
  })
  const estado = abertoAgora ? 'aberto' : chest.state
  const { title, line } = chestLabels({ ...chest, state: estado }, recompensa)
  const abrindo = bau.estado === 'pedindo' || bau.estado === 'demorando'
  const podeAbrir = estado === 'pronto' && !readOnly
  const contaOQueFalta = estado === 'fechado' && falta !== null

  const abrir = () => {
    setJanela(null)
    void bau.abrir()
  }
  const tocarNoPronto = () => (faixa === 'faisca' ? setJanela('pronto') : abrir())

  const janelas =
    premio !== null ? (
      <BauAberto
        premio={premio}
        de={target.last ? 'trilha' : 'unidade'}
        nome={target.last ? target.trackName : target.unitTitle}
        terminou={`Você terminou ${target.unitTitle}${target.last ? ` e a trilha ${target.trackName}` : ''}.`}
        onFechar={() => {
          setPremio(null)
          // O botão de abrir sumiu junto com o baú fechado.
          raiz.current?.focus()
        }}
      />
    ) : bau.estado === 'demorando' ? (
      <BauAbrindo />
    ) : bau.estado === 'falhou' ? (
      <BauNaoAbriu onTentar={abrir} onFechar={bau.esquecerFalha} />
    ) : janela === 'pronto' ? (
      <BauPronto onAbrir={abrir} onFechar={() => setJanela(null)} />
    ) : janela === 'falta' && falta ? (
      <BauFechado falta={falta} onFechar={() => setJanela(null)} />
    ) : null

  if (no) {
    const miolo = (
      <>
        <span
          aria-hidden
          data-centro-do-no
          className={cn(
            'kids-node kids-node--chest relative',
            estado === 'fechado'
              ? 'kids-node--chest-closed'
              : estado === 'aberto'
                ? 'kids-node--chest-open'
                : 'kids-node--chest-ready',
          )}
          style={{ ['--trail-node' as string]: `${no.tamanho}px` }}
        >
          <span className={cn('kids-chest-artwork', !abrindo && 'kid-float')}>
            <ChestIcon open={estado === 'aberto'} className="size-full" />
          </span>
        </span>
        <span
          data-trail-obstacle
          className={cn(
            'absolute top-1/2 flex w-max max-w-52 -translate-y-1/2 flex-col gap-0.5 leading-tight',
            no.nomeAEsquerda
              ? 'right-[calc(100%+1rem)] items-end text-right'
              : 'left-[calc(100%+1rem)] items-start text-left',
          )}
          style={no.larguraDoNome ? { maxWidth: no.larguraDoNome } : undefined}
        >
          <span className="font-black text-(--sz-ink-muted) text-base sm:text-lg">{title}</span>
          <span className="font-bold text-(--sz-ink-muted) text-sm">{line}</span>
          {podeAbrir ? (
            <span className="kz-botao kz-botao--seguir kz-bau-abrir">
              {abrindo ? 'Abrindo…' : 'Abrir'}
            </span>
          ) : null}
        </span>
      </>
    )
    return (
      <>
        <div
          ref={raiz}
          tabIndex={-1}
          data-chest-state={estado}
          className="relative flex items-center rounded-full outline-none"
        >
          {podeAbrir ? (
            <button
              type="button"
              onClick={tocarNoPronto}
              disabled={abrindo}
              aria-label={`Abrir: ${title}, ${line}`}
              className={NO_NO_CAMINHO}
            >
              {miolo}
            </button>
          ) : contaOQueFalta ? (
            <button
              type="button"
              onClick={() => setJanela('falta')}
              aria-haspopup="dialog"
              aria-label={`${title}: ver o que falta`}
              className={NO_NO_CAMINHO}
            >
              {miolo}
            </button>
          ) : (
            miolo
          )}
        </div>
        {janelas}
      </>
    )
  }

  return (
    <>
      <div ref={raiz} tabIndex={-1} data-chest-state={estado} className="kz-bau-linha">
        <span aria-hidden className="kz-bau-linha__arte">
          <ChestIcon open={estado === 'aberto'} className="size-full" />
        </span>
        <span className="kz-bau-linha__texto">
          <span className="kz-nome">{title}</span>
          <span className="kz-apoio">{line}</span>
        </span>
        {contaOQueFalta ? (
          <Botao papel="outro" aria-haspopup="dialog" onClick={() => setJanela('falta')}>
            Ver o que falta
          </Botao>
        ) : podeAbrir ? (
          <Botao
            papel="seguir"
            onClick={tocarNoPronto}
            ocupado={abrindo && 'Abrindo'}
            aria-label={`Abrir: ${title}, ${line}`}
          >
            Abrir
          </Botao>
        ) : null}
      </div>
      {janelas}
    </>
  )
}

/**
 * As unidades de uma trilha numa lista (Marco B, B5): o título, "Unidade 2 de 4", o andamento e o
 * baú no fim de cada uma. Usada onde o caminho não tem paradas para elas (o mapa do Arquiteto e a
 * lista do Visionário e do Realizador). Sem unidades na leitura (o adulto), não aparece.
 */
export function TrackChestList({
  track,
  readOnly = false,
  className,
}: {
  track: {
    id: string
    name: string
    items: readonly LearnerTrackItemView[]
    units?: readonly LearnerTrackUnitView[]
  }
  readOnly?: boolean
  className?: string
}) {
  const recompensa = useFaixa() === 'realizador'
  const units = track.units ?? []
  if (units.length === 0) return null
  const targets = unitChestTargets(track)
  return (
    <section aria-labelledby={`baus-${track.id}`} className={cn('flex flex-col gap-3', className)}>
      <h2 id={`baus-${track.id}`} className="sz-display text-xl">
        {recompensa ? 'Unidades e recompensas' : 'Unidades e baús'}
      </h2>
      <ol className="m-0 flex list-none flex-col gap-4 p-0">
        {units.map((unit, index) => {
          const target = targets[index]
          return (
            <li key={unit.id} className="flex flex-col gap-2">
              <span className="font-black text-(--sz-ink-muted) text-xs uppercase tracking-[0.06em]">
                {bandTrackUnitLine(index, units.length)} · {unit.done} de {unit.count} feitos
              </span>
              <span className="flex items-center gap-3">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-black text-lg leading-tight">{unit.title}</span>
                  {unit.summary ? (
                    <span className="font-bold text-(--sz-ink-muted) text-sm">{unit.summary}</span>
                  ) : null}
                </span>
                <UnitAnimationThumb animation={unit.animation} className="size-16" />
              </span>
              {target ? (
                <TrackChest
                  target={target}
                  chest={unit.chest}
                  readOnly={readOnly}
                  falta={faltaNaUnidade({ id: track.id, items: [...track.items] }, unit)}
                />
              ) : null}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
