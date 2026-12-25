import type { LearnerChallengeItemView } from '@sistemazero/core/band-tracks'
import { Check, LifeBuoy, type LucideIcon, RotateCcw, Swords, Zap } from 'lucide-react'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { itemHref, itemStatus } from '@/lib/band-tracks'
import { FROM_CHALLENGES } from '@/lib/course-return'
import { TrailItemLink } from '../band-tracks/trail-step'
import { cenaComposta } from '../faisca/cena-art'
import type { FaiscaParte } from '../faisca/faisca-parts'
import { ZappyFala } from '../faisca/faisca-parts'
import { ExploradorSecao, Ladrilho, OuvirRedondo } from './pagina'

const COMO_FUNCIONA: readonly { icone: LucideIcon; cor: FaiscaParte; texto: string }[] = [
  { icone: Zap, cor: 'inicio', texto: 'Vale XP em dobro.' },
  { icone: RotateCcw, cor: 'criar', texto: 'Errou? Tente de outro jeito.' },
  { icone: LifeBuoy, cor: 'ajuda', texto: 'Travou? Toque em Me ajuda.' },
]

/**
 * Os Desafios do Explorador (proposta de 24/12/2026): todos numa página, em cartões com capa. O
 * botão abre a mesma janela da trilha, que diz de qual faixa o desafio vem antes de entrar.
 */
export function DesafiosDoExplorador({
  grupos,
  faixa,
}: {
  grupos: readonly {
    id: string
    titulo: string
    itens: readonly LearnerChallengeItemView[]
  }[]
  /** O nome da faixa de onde os desafios vêm ("Construtor"). */
  faixa: string | null
}) {
  const fala = `Estes são da faixa ${faixa ?? 'seguinte'}. Pode parar quando quiser e voltar depois!`
  return (
    <>
      <AltoDaPagina titulo="Desafios" fala={['Desafios.', fala]} voltar={voltarPara('/trilhas')} />
      <ZappyFala texto={fala} pose="celebrating" className="max-w-[52rem]" />
      {grupos.map((grupo) => (
        <ExploradorSecao key={grupo.id} id={`desafios-${grupo.id}`} titulo={grupo.titulo}>
          <ul className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {grupo.itens.map((item) => (
              <DesafioCartao key={`${item.kind}:${item.id}`} item={item} faixa={faixa} />
            ))}
          </ul>
        </ExploradorSecao>
      ))}
      <section
        aria-labelledby="desafio-como"
        className="fx-carta flex flex-col gap-4 px-6 py-5 md:px-7"
      >
        <div className="flex items-center gap-4">
          <h2 id="desafio-como" className="sz-display m-0 text-[1.6875rem]">
            Como funciona
          </h2>
          <OuvirRedondo
            rotulo="Ouvir como funciona"
            textos={COMO_FUNCIONA.map(({ texto }) => texto)}
          />
        </div>
        <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-3">
          {COMO_FUNCIONA.map(({ icone, cor, texto }) => (
            <li key={texto} className="flex items-center gap-3.5 font-extrabold text-lg">
              <Ladrilho icone={icone} cor={cor} />
              {texto}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

function DesafioCartao({ item, faixa }: { item: LearnerChallengeItemView; faixa: string | null }) {
  const href = itemHref(item, FROM_CHALLENGES)
  const comecou = itemStatus(item).action === 'Continuar'
  const capa =
    item.coverImageUrl ??
    cenaComposta({
      fundo: 'noite',
      pecas: [{ id: 'estrela', x: 590, y: 320, escala: 2.4 }],
    })
  return (
    <li className="fx-carta flex flex-col p-2.5">
      <span className="relative block aspect-[16/10] overflow-hidden rounded-[1.25rem] bg-(--sz-ground-alt)">
        <img src={capa} alt="" className="size-full object-cover" />
        {item.done ? (
          <span className="absolute top-2.5 left-2.5 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#dcf0e4] px-3 font-black text-[#005639]">
            <Check className="size-5" strokeWidth={3} aria-hidden />
            Feito
          </span>
        ) : null}
      </span>
      <div className="flex flex-1 flex-col gap-2.5 px-2 pt-3.5 pb-2.5">
        <h3 className="sz-display m-0 text-2xl leading-tight [overflow-wrap:anywhere]">
          {item.title}
        </h3>
        {item.subtitle ? (
          <p className="m-0 font-bold text-(--sz-ink-muted) text-lg leading-snug">
            {item.subtitle}
          </p>
        ) : null}
        <div className="mt-auto flex items-center gap-2.5 pt-1">
          {href ? (
            <TrailItemLink
              item={item}
              href={href}
              desafioDa={faixa}
              prefetch={false}
              aria-label={`Tentar: ${item.title}`}
              className="fx-botao fx-botao--ex fx-botao--branco flex-1 text-(--sz-ink)"
            >
              <Swords className="size-6" strokeWidth={2.4} aria-hidden />
              {item.done ? 'Fazer de novo' : comecou ? 'Continuar' : 'Tentar'}
            </TrailItemLink>
          ) : null}
          <OuvirRedondo
            rotulo={`Ouvir: ${item.title}`}
            textos={[item.title, item.subtitle ?? '']}
          />
        </div>
      </div>
    </li>
  )
}
