'use client'

import type { BandCelebrationView, TrackRewardView } from '@sistemazero/core/age-bands'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import { badgeInfo } from '@sistemazero/member-shell/lib/badge-info'
import type { BadgeSlug } from '@sistemazero/member-shell/lib/types'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import {
  ArrowRight,
  Award,
  Blocks,
  Check,
  Coins,
  Compass,
  Gift,
  type LucideIcon,
  MessagesSquare,
  Route,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { CONQUISTA_EXPLORADOR } from '@/lib/conquistas-explorador'
import {
  type ToolsGain,
  toolsGainDrawers,
  toolsGainHeadline,
  toolsGainSubline,
} from '@/lib/tools-gain'
import { corDa, type FaiscaParte } from '../faisca/faisca-parts'
import { KidsConfetti } from '../kids-confetti'
import { KidsMascot } from '../mascot'
import { KidsMascotAnimated } from '../mascot-animated'
import { Ladrilho, OuvirRedondo } from './pagina'

/**
 * As festas do Explorador (7–8 anos, proposta de 24/12/2026): a tela inteira na cor da festa, uma
 * figura grande, o título, uma frase e um só botão amarelo. As regras (quando aparece, uma vez por
 * aparelho, o prêmio) são as de sempre: `CelebrationWatcher` e a conclusão da aula. ⚠️ O Ouvir lê
 * só frases da plataforma: o nome da criança fica na tela.
 */

const PAPEL = Array.from({ length: 26 }, (_, i) => {
  const daEsquerda = i % 2 === 0
  return {
    id: i,
    style: {
      left: `${daEsquerda ? (i * 37) % 21 : 79 + ((i * 29) % 20)}%`,
      top: `${(i * 137) % 97}%`,
      width: `${10 + (i % 3) * 6}px`,
      height: `${10 + (i % 3) * 6}px`,
      borderRadius: i % 3 ? '99px' : '4px',
      transform: `rotate(${i * 31}deg)`,
      background: ['#ffc02e', '#fff', '#6e9bff', '#ff9bc4'][i % 4],
    } satisfies CSSProperties,
  }
})

function FestaDoExplorador({
  rotulo,
  cor,
  arte,
  titulo,
  texto,
  ouvir,
  som = true,
  children,
  acoes,
  onClose,
}: {
  /** O nome da janela para o leitor de tela. */
  rotulo: string
  cor: string
  arte: ReactNode
  titulo: string
  texto?: string | null
  ouvir: readonly string[]
  som?: boolean
  children?: ReactNode
  acoes: ReactNode
  onClose: () => void
}) {
  const ref = useModalA11y<HTMLDivElement>({ open: true, onClose })
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={rotulo}
      data-festa-explorador=""
      style={{ background: cor }}
      className="fixed inset-0 z-[85] overflow-y-auto text-white outline-none"
    >
      <span aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden max-md:hidden">
        {PAPEL.map(({ id, style }) => (
          <span key={id} className="absolute opacity-75" style={style} />
        ))}
      </span>
      <KidsConfetti sound={som} />
      <button
        type="button"
        aria-label="Fechar"
        onClick={onClose}
        className="fixed top-4 right-4 z-10 grid size-13 place-items-center rounded-2xl bg-black/20 text-white focus-visible:outline-3 focus-visible:outline-white focus-visible:outline-offset-2 md:top-6 md:right-6"
      >
        <X className="size-7" strokeWidth={3} aria-hidden />
      </button>
      <div className="relative mx-auto flex min-h-full w-full max-w-[56rem] flex-col items-center justify-center gap-5 px-5 py-20 text-center md:gap-[1.375rem] md:py-12">
        {arte}
        <h2 className="sz-display m-0 text-[2.5rem] leading-[1.05] [overflow-wrap:anywhere] md:text-[3.875rem]">
          {titulo}
        </h2>
        {texto ? (
          <p className="m-0 max-w-[44rem] font-extrabold text-xl leading-snug md:text-[1.5625rem]">
            {texto}
          </p>
        ) : null}
        {children}
        <div className="flex w-full flex-wrap items-center justify-center gap-4 max-sm:[&>a]:w-full max-sm:[&>button:not(.fx-ouvir)]:w-full">
          {acoes}
          <OuvirRedondo textos={ouvir} />
        </div>
      </div>
    </div>
  )
}

/** Um botão da festa: o amarelo é o próximo passo; o branco, a outra saída. */
function BotaoDaFesta({
  href,
  icone: Icone,
  branco = false,
  onClick,
  children,
}: {
  href?: string
  icone: LucideIcon
  branco?: boolean
  onClick?: () => void
  children: ReactNode
}) {
  const classe = cn(
    'fx-botao fx-botao--g fx-botao--ex',
    branco ? 'fx-botao--branco text-(--sz-ink)!' : 'fx-botao--amarelo',
  )
  const dentro = (
    <>
      <Icone className="size-7 shrink-0" strokeWidth={2.6} aria-hidden />
      <span className="min-w-0">{children}</span>
    </>
  )
  return href ? (
    <Link href={href} prefetch={false} onClick={onClick} className={classe}>
      {dentro}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={classe}>
      {dentro}
    </button>
  )
}

/** O que entrou junto da festa: pílulas brancas com ícone. */
function Premios({ itens }: { itens: readonly { icone: LucideIcon; texto: string }[] }) {
  if (!itens.length) return null
  return (
    <ul className="m-0 flex list-none flex-wrap justify-center gap-3 p-0">
      {itens.map(({ icone: Icone, texto }) => (
        <li
          key={texto}
          className="inline-flex min-h-13 items-center gap-2.5 rounded-full bg-white px-6 font-black text-(--sz-action-step) text-xl md:min-h-15 md:text-2xl"
        >
          <Icone className="size-7" strokeWidth={2.6} aria-hidden />
          {texto}
        </li>
      ))}
    </ul>
  )
}

const REDONDA =
  'size-52 rounded-full object-cover shadow-[0_0_0_10px_var(--sz-yellow)] md:size-[18.75rem]'

/**
 * Quem chegou da Faísca: no aniversário, primeiro os parabéns com o presente; depois (ou direto,
 * quando a faixa vem da turma) as três novidades da faixa.
 */
export function ChegouAoExplorador({
  faixa,
  nome,
  mostraLiga,
  onClose,
}: {
  faixa: BandCelebrationView
  nome: string | null
  mostraLiga: boolean
  onClose: () => void
}) {
  const [parabens, setParabens] = useState(faixa.source === 'age')
  if (parabens)
    return (
      <FestaDoExplorador
        key="aniversario"
        rotulo="Parabéns!"
        cor="#c8246f"
        arte={<img src="/ilustra/vitoria.webp" alt="" className={cn(REDONDA, 'bg-white/15')} />}
        titulo={nome ? `Parabéns, ${nome}!` : 'Parabéns!'}
        texto="Você fez aniversário. Tem um presente esperando por você."
        ouvir={['Parabéns!', 'Você fez aniversário. Tem um presente esperando por você.']}
        acoes={
          <BotaoDaFesta icone={Gift} onClick={() => setParabens(false)}>
            Abrir o presente
          </BotaoDaFesta>
        }
        // Fechar aqui não perde o presente: ele já está na conta, e a festa da faixa vem depois.
        onClose={() => setParabens(false)}
      />
    )
  const novidades: { icone: LucideIcon; cor: FaiscaParte | `#${string}`; texto: string }[] = [
    { icone: MessagesSquare, cor: 'rosa', texto: 'Mural' },
    ...(mostraLiga ? [{ icone: Trophy, cor: '#8a5a34' as const, texto: 'Liga' }] : []),
    { icone: Blocks, cor: 'inicio', texto: 'Blocos novos' },
  ]
  return (
    <FestaDoExplorador
      key="faixa"
      rotulo="Sua faixa nova: Explorador"
      cor="#6d3bf5"
      arte={<img src="/ilustra/explorador/explorador.webp" alt="" className={REDONDA} />}
      titulo="Agora você é Explorador!"
      texto="Tudo o que você fez na Faísca veio junto."
      ouvir={[
        'Agora você é Explorador!',
        'Tudo o que você fez na Faísca veio junto.',
        ...(faixa.coins > 0 ? [`Seu presente: ${faixa.coins} moedas.`] : []),
        `Tem novidade: ${novidades.map((n) => n.texto).join(', ')}.`,
      ]}
      som={faixa.source !== 'age'}
      acoes={
        <BotaoDaFesta href="/trilhas" icone={Compass} onClick={onClose}>
          Ver o que tem de novo
        </BotaoDaFesta>
      }
      onClose={onClose}
    >
      {faixa.coins > 0 ? (
        <Premios itens={[{ icone: Coins, texto: `+${faixa.coins} moedas de presente` }]} />
      ) : null}
      <ul
        aria-label="O que chegou"
        className="m-0 flex list-none flex-wrap justify-center gap-3.5 p-0"
      >
        {novidades.map((novidade) => (
          <li
            key={novidade.texto}
            className="flex items-center gap-3 rounded-[1.25rem] bg-white py-3 pr-5 pl-3 font-black text-(--sz-ink) text-xl"
          >
            <Ladrilho icone={novidade.icone} cor={novidade.cor} />
            {novidade.texto}
          </li>
        ))}
      </ul>
    </FestaDoExplorador>
  )
}

const premiosDaTrilha = (reward: TrackRewardView, xp: string) => [
  { icone: Zap, texto: xp },
  // As moedas passam pelo teto diário: vale o número que entrou.
  ...(reward.coins > 0 ? [{ icone: Coins, texto: `+${reward.coins} moedas` }] : []),
]

export function TrilhaCompletaDoExplorador({
  reward,
  trilha,
  trofeu,
  onClose,
}: {
  reward: TrackRewardView
  trilha: LearnerTrackView | null
  /** A primeira trilha completa traz o troféu do quarto. */
  trofeu: boolean
  onClose: () => void
}) {
  const feitas =
    trilha && trilha.done > 1
      ? `${trilha.done} etapas feitas, uma diferente da outra.`
      : 'Você fez todas as etapas.'
  const texto = trofeu ? `${feitas} O troféu já está no seu quarto.` : feitas
  return (
    <FestaDoExplorador
      rotulo="Você completou a trilha!"
      cor="#0b7a54"
      arte={
        <img src="/ilustra/vitoria.webp" alt="" className="h-56 w-auto object-contain md:h-80" />
      }
      titulo="Você completou a trilha!"
      texto={texto}
      ouvir={['Você completou a trilha!', texto]}
      acoes={
        <>
          {trofeu ? (
            <BotaoDaFesta href="/quarto" icone={Trophy} onClick={onClose}>
              Ver no quarto
            </BotaoDaFesta>
          ) : null}
          <BotaoDaFesta href="/trilhas" icone={Route} branco={trofeu} onClick={onClose}>
            Escolher outra trilha
          </BotaoDaFesta>
        </>
      }
      onClose={onClose}
    >
      <Premios itens={premiosDaTrilha(reward, `+${reward.xp} XP`)} />
    </FestaDoExplorador>
  )
}

export function FoiAlemDoExplorador({
  reward,
  faixaDoDesafio,
  conquista,
  onClose,
}: {
  reward: TrackRewardView
  /** "Construtor"; `null` quando não dá para saber. */
  faixaDoDesafio: string | null
  /** A conquista que nasceu junto. */
  conquista: string | null
  onClose: () => void
}) {
  const texto = faixaDoDesafio
    ? `Este desafio é da faixa ${faixaDoDesafio}, e você fez.`
    : 'Este desafio é de uma faixa à frente, e você fez.'
  const info = conquista ? badgeInfo(conquista) : null
  return (
    <FestaDoExplorador
      rotulo="Você foi além!"
      cor="#6d3bf5"
      arte={<KidsMascot expression="celebrating" className="size-52 md:size-72" />}
      titulo="Você foi além!"
      texto={texto}
      ouvir={['Você foi além!', texto]}
      acoes={
        <BotaoDaFesta href="/trilhas/desafio" icone={Swords} onClick={onClose}>
          Ver outro desafio
        </BotaoDaFesta>
      }
      onClose={onClose}
    >
      <Premios
        itens={[
          ...premiosDaTrilha(reward, `+${reward.xp} XP, em dobro`),
          ...(info ? [{ icone: info.icon as LucideIcon, texto: info.title }] : []),
        ]}
      />
    </FestaDoExplorador>
  )
}

/** Os blocos que um curso liberou no Estúdio. O Zappy animado é o de sempre, sem som. */
export function FerramentaNovaDoExplorador({
  gain,
  onClose,
}: {
  gain: ToolsGain
  onClose: () => void
}) {
  const titulo = toolsGainHeadline(gain)
  const gavetas = toolsGainDrawers(gain)
  // Com uma gaveta a mais que o teto, o "+1" ocuparia o mesmo lugar do nome dela.
  const chips = gavetas.slice(0, gavetas.length === 5 ? 5 : 4)
  const resto = gavetas.length - chips.length
  const mais = toolsGainSubline(gain)
  const onde = gavetas.length > 1 ? 'Já estão no seu Estúdio.' : 'Já está no seu Estúdio.'
  return (
    <FestaDoExplorador
      rotulo={titulo}
      cor="#0c7285"
      som={false}
      arte={
        <KidsMascotAnimated
          expression="celebrating"
          className="size-52 md:size-72"
          stillClassName="kid-wiggle"
        />
      }
      titulo="Ferramenta nova!"
      texto={`${titulo} ${mais ? `${mais} ` : ''}${onde}`}
      ouvir={['Ferramenta nova!', onde]}
      acoes={
        <BotaoDaFesta href="/estudio" icone={Blocks} onClick={onClose}>
          Abrir o Estúdio
        </BotaoDaFesta>
      }
      onClose={onClose}
    >
      {gavetas.length > 1 ? (
        <ul className="m-0 flex list-none flex-wrap justify-center gap-3 p-0">
          {chips.map((gaveta) => (
            <li
              key={gaveta.key}
              className="rounded-full bg-white px-5 py-2.5 font-black text-(--sz-ink) text-lg"
            >
              {gaveta.label}
            </li>
          ))}
          {resto > 0 ? (
            <li
              aria-label={`e mais ${resto} ${resto === 1 ? 'ferramenta' : 'ferramentas'}`}
              className="rounded-full bg-white/25 px-5 py-2.5 font-black text-lg"
            >
              +{resto}
            </li>
          ) : null}
        </ul>
      ) : null}
    </FestaDoExplorador>
  )
}

/** A última aula do curso: a capa, o que a criança terminou e o certificado. */
export function CursoFeitoDoExplorador({
  titulo,
  entrega,
  capa,
  certificado,
  onClose,
}: {
  titulo: string
  /** "Você vai entregar" do curso, quando a autora escreveu. */
  entrega?: string | null
  capa: string | null
  certificado: boolean
  onClose: () => void
}) {
  const texto = entrega?.trim() || 'Tudo o que você fez está guardado.'
  return (
    <FestaDoExplorador
      rotulo="Curso feito!"
      cor="#1b5cf3"
      arte={
        capa ? (
          <img
            src={capa}
            alt=""
            className="aspect-[7/5] w-full max-w-72 rounded-[2rem] object-cover shadow-[0_0_0_8px_#fff] md:max-w-[26rem]"
          />
        ) : (
          <KidsMascot expression="celebrating" className="size-52 md:size-72" />
        )
      }
      titulo="Curso feito!"
      texto={`Você terminou “${titulo}”. ${texto}`}
      ouvir={['Curso feito!', `Você terminou ${titulo}.`, texto]}
      acoes={
        <>
          <BotaoDaFesta href="/trilhas" icone={ArrowRight} onClick={onClose}>
            Próximo curso
          </BotaoDaFesta>
          {certificado ? (
            <BotaoDaFesta href="/certificados" icone={Award} branco onClick={onClose}>
              Pegar o certificado
            </BotaoDaFesta>
          ) : null}
        </>
      }
      onClose={onClose}
    />
  )
}

/** Uma janela com tudo no meio: a figura, o título, a frase e um botão com o Ouvir ao lado. */
export function JanelaNoMeio({
  arte,
  acima,
  titulo,
  texto,
  ouvir,
  acao,
  alerta = false,
  onClose,
}: {
  arte: ReactNode
  acima?: string
  titulo: string
  texto: string
  ouvir: readonly string[]
  acao: (fechar: () => void) => ReactNode
  alerta?: boolean
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const janela = ref.current
    janela?.showModal()
    return () => janela?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      role={alerta ? 'alertdialog' : undefined}
      aria-labelledby={id}
      aria-describedby={`${id}-texto`}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
      className="m-auto max-h-[92dvh] w-[min(38rem,calc(100vw-1.5rem))] overflow-auto rounded-[1.75rem] bg-white p-6 text-center text-(--sz-ink) shadow-[0_6px_0_#16213d] backdrop:bg-[rgb(15_26_51/0.66)] md:p-8"
    >
      <div className="flex flex-col items-center gap-5">
        {arte}
        {acima ? <p className="m-0 font-black text-[#005639] text-lg">{acima}</p> : null}
        <h2
          id={id}
          className={cn(
            'sz-display m-0 text-4xl leading-tight md:text-[2.75rem]',
            acima && '-mt-4',
          )}
        >
          {titulo}
        </h2>
        <p id={`${id}-texto`} className="m-0 font-extrabold text-xl leading-snug">
          {texto}
        </p>
        <div className="flex w-full items-center gap-3.5 [&>.fx-botao]:flex-1">
          {acao(() => ref.current?.close())}
          <OuvirRedondo textos={ouvir} />
        </div>
      </div>
    </dialog>
  )
}

/** Uma conquista nova, com as palavras da faixa. */
export function ConquistaDoExplorador({ slug, onClose }: { slug: string; onClose: () => void }) {
  const info = badgeInfo(slug)
  if (!info) return null
  const texto = CONQUISTA_EXPLORADOR[slug as BadgeSlug]?.ganhou ?? info.description
  return (
    <JanelaNoMeio
      key={slug}
      arte={
        <Ladrilho
          icone={info.icon as LucideIcon}
          cor="aprender"
          className="size-32 rounded-[2.25rem] md:size-36"
        />
      }
      acima="Conquista nova"
      titulo={info.title}
      texto={`${texto.replace(/\.$/, '')}.`}
      ouvir={['Conquista nova!', info.title, texto]}
      acao={(fechar) => (
        <button
          type="button"
          onClick={fechar}
          className="fx-botao fx-botao--ex fx-botao--g"
          style={corDa('aprender')}
        >
          <Check className="size-7" strokeWidth={3} aria-hidden />
          Legal!
        </button>
      )}
      onClose={onClose}
    />
  )
}
