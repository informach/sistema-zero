'use client'

import {
  bandTrackUnitLine,
  type LearnerTrackChestView,
  type LearnerTrackUnitView,
} from '@sistemazero/core/band-tracks'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { Archive, Play, RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { bandVisual } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import { ChestClosedFallback, ChestIcon } from '../chest-icon'
import { ChestReward } from '../chest-reward'
import { JanelaDoExplorador } from '../explorador/janela'
import { corDa, FaiscaBotao } from '../faisca/faisca-parts'
import { KidsMascot } from '../mascot'
import { usePlatformBand } from '../platform-supports'
import { UnitAnimationThumb } from './unit-animation'

/**
 * O baú no fim de uma unidade da trilha (Marco B, B5). O da última também é "da
 * unidade" (decisão da dona, 12/12). `unitId` é o da unidade ou, na "Unidade 1" implícita, o da trilha.
 */
export interface TrackChestTarget {
  readonly trackId: string
  readonly trackName: string
  readonly unitId: string
  readonly unitTitle: string
  /** A última unidade: ao abrir, a festa é de "Trilha concluída" (o baú segue sendo o da unidade). */
  readonly last: boolean
}

type ChestClaim = { xpAwarded?: number; coinsAwarded?: number }

/** O que falta para o baú abrir, para a janela do baú fechado no Explorador. */
export interface FaltaParaOBau {
  readonly quantos: number
  /** Tudo o que falta é curso ("Faltam 3 cursos"); senão, "etapas". */
  readonly soCursos: boolean
  readonly proximo: { readonly titulo: string; readonly href: string | null } | null
}

/** "Faltam 3 cursos. O próximo é “Guarda-estrelas”." */
export function frasesDoQueFalta({ quantos, soCursos, proximo }: FaltaParaOBau): string[] {
  const nome = soCursos ? 'curso' : 'etapa'
  return [
    quantos === 1 ? `Falta 1 ${nome}.` : `Faltam ${quantos} ${nome}s.`,
    ...(proximo ? [`O próximo é “${proximo.titulo}”.`] : []),
  ]
}

/** O baú como nó do caminho da trilha: o diâmetro do nó e de que lado fica o nome. */
export interface BauNoCaminho {
  readonly tamanho: number
  /** O nó está à direita do caminho: o nome fica à esquerda dele. */
  readonly nomeAEsquerda: boolean
  /** A largura que cabe para o nome até a borda do caminho (medida no navegador). */
  readonly larguraDoNome?: number
}

/** "+80 XP e 15 moedas". */
export function chestPrizeLine(chest: Pick<LearnerTrackChestView, 'xp' | 'coins'>): string {
  const moedas = chest.coins === 1 ? '1 moeda' : `${chest.coins} moedas`
  return chest.coins > 0 ? `+${chest.xp} XP e ${moedas}` : `+${chest.xp} XP`
}

/** O aviso de sempre quando o baú não abre (as outras faixas). */
export const BAU_NAO_ABRIU_AVISO = 'Não consegui abrir o baú agora. Tente de novo!'
/**
 * O recado da Faísca quando o baú não abre (parte 2 dos estados, 16/12/2026): fica parado ao lado
 * do baú até ela tocar de novo, no lugar do aviso no canto da tela que some sozinho. O servidor só
 * dá um prêmio por baú, então tentar de novo é seguro, e a segunda frase responde o medo dela.
 */
export const BAU_NAO_ABRIU = 'O baú não abriu'
export const BAU_PREMIO_CONTINUA = 'O prêmio continua lá dentro.'

/** O endereço do BFF que abre o baú da unidade. */
export function chestClaimPath(target: TrackChestTarget): string {
  return `/api/members/band-tracks/${encodeURIComponent(target.trackId)}/units/${encodeURIComponent(target.unitId)}/chest/claim`
}

/** O nome e a linha do baú em cada estado (no Realizador, sóbrio: "Recompensa"). */
export function chestLabels(
  target: TrackChestTarget,
  chest: LearnerTrackChestView,
  sober: boolean,
): { title: string; line: string } {
  // Um baú por unidade, igual aos módulos dos cursos (decisão da dona, 12/12): o da última unidade
  // também é "da unidade", do mesmo tamanho.
  const nome = `${sober ? 'Recompensa' : 'Baú'} da unidade`
  if (chest.state === 'aberto')
    return { title: sober ? `${nome}: recebida` : 'Baú aberto', line: chestPrizeLine(chest) }
  if (chest.state === 'pronto') return { title: nome, line: chestPrizeLine(chest) }
  return {
    title: nome,
    line: sober ? 'Disponível ao concluir a unidade' : 'Abre quando a unidade terminar',
  }
}

/**
 * O baú no fim de cada unidade da trilha (Marco B, B5, pranchas XX-3 e XX-7), todos do mesmo
 * tamanho, como os módulos dos cursos. Fechado, pronto (com o botão "Abrir") ou aberto. Abrir chama o servidor, que confere
 * tudo de novo e abre junto os baús dos módulos dos cursos da unidade; o ledger garante um prêmio
 * só (abrir de novo em outra aba devolve zero e não faz festa). No Realizador o diálogo é sóbrio:
 * "Unidade concluída" com XP e moedas, sem mascote nem festa.
 */
export function TrackChest({
  target,
  chest,
  sober = false,
  big = false,
  readOnly = false,
  faisca = false,
  falta = null,
  no,
}: {
  target: TrackChestTarget
  chest: LearnerTrackChestView
  /** O Realizador: sem mascote, sem festa. */
  sober?: boolean
  /** O baú do fim da trilha, maior. */
  big?: boolean
  readOnly?: boolean
  /** A Faísca: a falha vira o recado parado ao lado do baú (com o Ouvir), não o aviso do canto. */
  faisca?: boolean
  /** O que falta para abrir. No Explorador, tocar no baú fechado conta isso (24/12/2026). */
  falta?: FaltaParaOBau | null
  /**
   * No caminho da trilha, o baú é o último nó da unidade, desenhado como o baú do módulo na página
   * do curso (`kids-node--chest`), com o nome e a linha ao lado como os nomes das etapas.
   */
  no?: BauNoCaminho
}) {
  const router = useRouter()
  const [abrindo, setAbrindo] = useState(false)
  const [abertoAgora, setAbertoAgora] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const explorador = bandVisual(usePlatformBand()) === 'explorador' && !sober
  const [contando, setContando] = useState(false)
  const contaOQueFalta = explorador && estadoDoBau(abertoAgora, chest) === 'fechado' && falta
  const [premio, setPremio] = useState<{ xp: number; coins: number } | null>(null)
  const raiz = useRef<HTMLDivElement>(null)
  const estado = estadoDoBau(abertoAgora, chest)
  const { title, line } = chestLabels(target, { ...chest, state: estado }, sober)

  async function abrir() {
    if (abrindo || estado !== 'pronto' || readOnly) return
    setAbrindo(true)
    setFalhou(false)
    const naoAbriu = () => (faisca ? setFalhou(true) : toast.error(BAU_NAO_ABRIU_AVISO))
    try {
      const res = await fetch(chestClaimPath(target), { method: 'POST' })
      const body = res.ok ? ((await res.json().catch(() => null)) as ChestClaim | null) : null
      if (!body) {
        naoAbriu()
        return
      }
      setAbertoAgora(true)
      if ((body.xpAwarded ?? 0) > 0 || (body.coinsAwarded ?? 0) > 0)
        setPremio({ xp: body.xpAwarded ?? 0, coins: body.coinsAwarded ?? 0 })
      router.refresh()
    } catch {
      naoAbriu()
    } finally {
      setAbrindo(false)
    }
  }

  const fechar = () => {
    setPremio(null)
    raiz.current?.focus()
  }

  const festa =
    premio && sober ? (
      <SoberReward target={target} xp={premio.xp} coins={premio.coins} onClose={fechar} />
    ) : premio ? (
      <ChestReward
        unitNumber={0}
        xp={premio.xp}
        coins={premio.coins}
        onClose={fechar}
        label="Baú da unidade aberto"
        message={
          target.last
            ? `Você terminou ${target.unitTitle} e a trilha ${target.trackName}. Olha o que estava lá dentro:`
            : `Você terminou ${target.unitTitle}. Olha o que estava lá dentro:`
        }
      />
    ) : null

  const janelas = (
    <>
      {contando && falta ? (
        <JanelaDoExplorador
          titulo="O baú abre quando a unidade terminar."
          texto={frasesDoQueFalta(falta).join(' ')}
          arte={<ChestClosedFallback className="size-32" />}
          onClose={() => setContando(false)}
          acoes={(fecharJanela) =>
            falta.proximo?.href ? (
              <FaiscaBotao
                href={falta.proximo.href}
                className="fx-botao--ex flex-1"
                icone={<Play className="size-6" fill="currentColor" aria-hidden />}
              >
                {falta.soCursos ? 'Continuar o curso' : 'Continuar'}
              </FaiscaBotao>
            ) : (
              <button
                type="button"
                onClick={fecharJanela}
                className="fx-botao fx-botao--ex flex-1"
                style={corDa('aprender')}
              >
                Voltar à trilha
              </button>
            )
          }
        />
      ) : null}
      {explorador && falhou && estado === 'pronto' ? (
        <JanelaDoExplorador
          alerta
          titulo={`${BAU_NAO_ABRIU}.`}
          texto={BAU_PREMIO_CONTINUA}
          arte={<ChestClosedFallback className="size-32" />}
          onClose={() => setFalhou(false)}
          acoes={
            <button
              type="button"
              data-bau-nao-abriu
              onClick={() => void abrir()}
              disabled={abrindo}
              className="fx-botao fx-botao--ex flex-1"
              style={corDa('aprender')}
            >
              <RefreshCw className="size-6" strokeWidth={2.75} aria-hidden />
              {abrindo ? 'Abrindo…' : 'Tentar de novo'}
            </button>
          }
        />
      ) : null}
    </>
  )

  if (no) {
    const podeAbrir = estado === 'pronto' && !readOnly
    const disco = (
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
          {sober ? (
            <Archive className="size-3/5 text-[#0e7c86]" />
          ) : estado === 'aberto' ? (
            <ChestIcon open className="size-full" />
          ) : (
            <ChestClosedFallback className="size-full" />
          )}
        </span>
      </span>
    )
    const nome = (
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
        <span className="font-black text-[#5f6d89] text-base sm:text-lg">{title}</span>
        <span className="font-bold text-(--sz-ink-muted) text-sm">{line}</span>
        {podeAbrir ? (
          <span className="mt-1.5 inline-flex min-h-10 items-center rounded-2xl bg-(--sz-yellow) px-4 font-black text-(--sz-ink) shadow-[0_5px_0_#b98100]">
            {abrindo ? 'Abrindo…' : 'Abrir'}
          </span>
        ) : null}
      </span>
    )
    const recado =
      falhou && podeAbrir && !explorador ? (
        <div
          role="alert"
          data-trail-obstacle
          data-bau-nao-abriu
          className={cn(
            'absolute top-1/2 flex w-max max-w-60 -translate-y-1/2 flex-col gap-2 leading-tight',
            no.nomeAEsquerda
              ? 'right-[calc(100%+1rem)] items-end text-right'
              : 'left-[calc(100%+1rem)] items-start text-left',
          )}
          style={no.larguraDoNome ? { maxWidth: no.larguraDoNome } : undefined}
        >
          <BauNaoAbriuFala />
          <BauTentarDeNovo abrindo={abrindo} onClick={() => void abrir()} />
        </div>
      ) : null
    return (
      <>
        <div
          ref={raiz}
          tabIndex={-1}
          data-chest-state={estado}
          className="relative flex items-center rounded-full outline-none"
        >
          {recado ? (
            <>
              {disco}
              {recado}
            </>
          ) : podeAbrir ? (
            <button
              type="button"
              onClick={() => void abrir()}
              disabled={abrindo}
              aria-label={`Abrir: ${title}, ${line}`}
              className="kids-node-link relative flex items-center rounded-full border-0 bg-transparent p-0 text-left focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4 disabled:cursor-wait"
            >
              {disco}
              {nome}
            </button>
          ) : contaOQueFalta ? (
            <button
              type="button"
              onClick={() => setContando(true)}
              aria-haspopup="dialog"
              aria-label={`${title}: ver o que falta`}
              className="kids-node-link relative flex items-center rounded-full border-0 bg-transparent p-0 text-left focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4"
            >
              {disco}
              {nome}
            </button>
          ) : (
            <>
              {disco}
              {nome}
            </>
          )}
        </div>
        {festa}
        {janelas}
      </>
    )
  }

  return (
    <>
      <div
        ref={raiz}
        tabIndex={-1}
        data-chest-state={estado}
        className={cn('flex items-center gap-3 outline-none', big && 'gap-4')}
      >
        <span
          aria-hidden
          className={cn(
            'grid shrink-0 place-items-center rounded-full bg-white shadow-[0_0_0_2px_var(--sz-line)]',
            big ? 'size-24' : 'size-14',
            estado === 'fechado' && 'opacity-60 [border:2px_dashed_#aebbd0] shadow-none',
            estado === 'pronto' && 'shadow-[0_0_0_6px_rgb(255_192_46/0.35)]',
          )}
        >
          {sober ? (
            <Archive className={big ? 'size-10 text-[#0e7c86]' : 'size-6 text-[#0e7c86]'} />
          ) : estado === 'aberto' ? (
            <ChestIcon open className={big ? 'size-16' : 'size-10'} />
          ) : (
            <ChestClosedFallback className={big ? 'size-16' : 'size-10'} />
          )}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className={cn('font-black leading-tight', big ? 'text-lg' : 'text-base')}>
            {title}
          </span>
          <span className="font-bold text-(--sz-ink-muted) text-sm">{line}</span>
        </span>
        {contaOQueFalta ? (
          <button
            type="button"
            onClick={() => setContando(true)}
            aria-haspopup="dialog"
            className="fx-botao fx-botao--ex fx-botao--branco ml-auto text-(--sz-ink)"
          >
            Ver o que falta
          </button>
        ) : null}
        {falhou && estado === 'pronto' && !readOnly && !explorador ? (
          <div role="alert" data-bau-nao-abriu className="flex flex-wrap items-center gap-3">
            <BauNaoAbriuFala />
            <BauTentarDeNovo abrindo={abrindo} onClick={() => void abrir()} />
          </div>
        ) : estado === 'pronto' && !readOnly ? (
          <button
            type="button"
            onClick={() => void abrir()}
            disabled={abrindo}
            aria-label={`Abrir: ${title}, ${line}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-(--sz-yellow) px-4 font-black text-(--sz-ink) shadow-[0_5px_0_#b98100] disabled:cursor-wait"
          >
            {abrindo ? 'Abrindo…' : 'Abrir'}
          </button>
        ) : null}
      </div>
      {festa}
      {janelas}
    </>
  )
}

function estadoDoBau(abertoAgora: boolean, chest: LearnerTrackChestView) {
  return abertoAgora ? 'aberto' : chest.state
}

/** O Zappy pensando e as duas frases do baú que não abriu, com o Ouvir. */
function BauNaoAbriuFala() {
  return (
    <span className="flex items-center gap-2">
      <KidsMascot expression="thinking" className="size-14 shrink-0" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="sz-display text-(--sz-ink) text-xl leading-tight">{BAU_NAO_ABRIU}</span>
        <span className="font-extrabold text-(--sz-ink-muted) text-base">
          {BAU_PREMIO_CONTINUA}
        </span>
      </span>
      <ZappyOuvirButton
        textos={[BAU_NAO_ABRIU, BAU_PREMIO_CONTINUA]}
        compacto
        className="fx-ouvir shrink-0"
      />
    </span>
  )
}

/** O "Tentar de novo" do baú: o amarelo do "Abrir", grande, com a seta de recomeçar. */
function BauTentarDeNovo({ abrindo, onClick }: { abrindo: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={abrindo}
      className="inline-flex min-h-14 items-center gap-2 rounded-2xl bg-(--sz-yellow) px-5 font-black text-(--sz-ink) text-xl shadow-[0_5px_0_#b98100] disabled:cursor-wait"
    >
      <RefreshCw className="size-6" strokeWidth={2.75} aria-hidden />
      {abrindo ? 'Abrindo…' : 'Tentar de novo'}
    </button>
  )
}

/** O baú aberto no Realizador (prancha RE-7): "Etapa concluída", XP e moedas, sem festa. */
function SoberReward({
  target,
  xp,
  coins,
  onClose,
}: {
  target: TrackChestTarget
  xp: number
  coins: number
  onClose: () => void
}) {
  const cardRef = useModalA11y<HTMLDivElement>({ open: true, onClose })
  const titulo = target.last ? 'Trilha concluída' : 'Unidade concluída'
  const nome = target.last ? target.trackName : target.unitTitle
  return (
    <div
      className="sz-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div
        ref={cardRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl bg-card p-6 shadow-xl outline-none"
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="grid size-11 place-items-center rounded-xl bg-[#e6f4f5] text-[#0e7c86]"
          >
            <Archive className="size-6" />
          </span>
          <div>
            <h2 className="font-black text-xl">{titulo}</h2>
            <p className="text-(--sz-ink-muted) text-sm">{nome}</p>
          </div>
        </div>
        <p className="mt-4">Você recebeu a recompensa desta unidade.</p>
        <dl className="mt-3 divide-y divide-border rounded-xl border border-border">
          <div className="flex justify-between px-4 py-3">
            <dt>XP</dt>
            <dd className="font-black">+{xp}</dd>
          </div>
          <div className="flex justify-between px-4 py-3">
            <dt>Moedas</dt>
            <dd className="font-black">+{coins}</dd>
          </div>
        </dl>
        <p className="mt-3 text-(--sz-ink-muted) text-sm">
          Inclui as recompensas dos módulos dos cursos desta unidade.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#0e7c86] font-black text-white"
        >
          Continuar a trilha
        </button>
      </div>
    </div>
  )
}

/** Os baús das unidades de uma trilha (Marco B, B5): o alvo de cada um. */
export function unitChestTargets(track: {
  id: string
  name: string
  units?: readonly { id: string; title: string }[]
}): TrackChestTarget[] {
  const units = track.units ?? []
  return units.map((unit, index) => ({
    trackId: track.id,
    trackName: track.name,
    unitId: unit.id,
    unitTitle: unit.title,
    last: index === units.length - 1,
  }))
}

/**
 * As unidades de uma trilha numa lista (Marco B, B5): o título, "Unidade 2 de 4", o andamento e o
 * baú no fim de cada uma. Usada onde o caminho não tem paradas para elas (o mapa do Arquiteto e a
 * lista do Visionário e do Realizador). Sem unidades na leitura (o adulto), não aparece.
 */
export function TrackChestList({
  track,
  sober = false,
  readOnly = false,
  className,
}: {
  track: {
    id: string
    name: string
    units?: readonly LearnerTrackUnitView[]
  }
  sober?: boolean
  readOnly?: boolean
  className?: string
}) {
  const units = track.units ?? []
  if (units.length === 0) return null
  const targets = unitChestTargets(track)
  return (
    <section aria-labelledby={`baus-${track.id}`} className={cn('flex flex-col gap-3', className)}>
      <h2 id={`baus-${track.id}`} className="sz-display text-xl">
        {sober ? 'Unidades e recompensas' : 'Unidades e baús'}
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
                <TrackChest target={target} chest={unit.chest} sober={sober} readOnly={readOnly} />
              ) : null}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
