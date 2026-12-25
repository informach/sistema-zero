'use client'
import { BUILTIN_ART } from '@sistemazero/edisvg/builtins'
import { FaiscaFinArt } from '@sistemazero/member-shell/components/activity-library/games/faisca-fin-art'
import {
  FAISCA_OUVIR_BARRA,
  FaiscaAdultDrawer,
} from '@sistemazero/member-shell/components/activity-library/games/faisca-game-chrome'
import { FiguraPlano } from '@sistemazero/member-shell/components/activity-library/games/plano-pecas'
import { ZappyStill } from '@sistemazero/member-shell/components/lesson-ui/mascot'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft, ArrowRight, Star, Users } from 'lucide-react'
import Link from 'next/link'
import { type ComponentProps, useId, useRef, useState } from 'react'
import type { FaiscaMapa } from './faisca-mapa'
import { nomeParaCrianca } from './faisca-mapa-dados'

const stops = [
  ['Mercadinho', 'cesta', 115, 565],
  ['No parque', 'capa', 333, 565],
  ['Duas barracas', 'suco', 540, 565],
  ['Cofrinho', 'cofrinho', 733, 453],
  ['Dois destinos', 'pote', 600, 325],
  ['Combinados', 'dia', 375, 325],
  ['Novas trocas', 'governo', 137, 243],
  ['Na bolsa', 'acao', 336, 113],
  ['Baú da Faísca', 'bau', 610, 113],
] as const
const games = [
  'cesta',
  'carrinho',
  'cartao',
  'capa',
  'suco',
  'maca',
  'bola',
  'pipa',
  'carteira',
  'dia',
  'relogio',
  'emprestimo',
  'governo',
  'acao',
  'bolsa',
  'emprestimo',
  'bau',
] as const
const zones = [
  ['Pagar', 'moeda', 2, 65],
  ['Escolher', 'maca', 82, 91],
  ['Guardar', 'cofrinho', 82, 32],
  ['Planejar', 'dia', 2, 2],
] as const
function Art({
  icon,
  open = false,
}: {
  icon: (typeof stops)[number][1] | (typeof games)[number]
  open?: boolean
}) {
  if (icon === 'bau')
    return (
      <img
        draggable={false}
        src={(open ? BUILTIN_ART.chestOpen : BUILTIN_ART.chest).poster.url}
        alt=""
      />
    )
  if (icon === 'pote') return <FaiscaFinArt name="pote" className="size-full" />
  return <FiguraPlano icon={icon} size={80} />
}
function Estrela({ done }: { done: boolean }) {
  return (
    <Star
      aria-hidden
      size={24}
      fill={done ? '#ffc02e' : 'white'}
      color={done ? '#b98100' : '#58c88c'}
      strokeWidth={2.2}
    />
  )
}
type Props = ComponentProps<typeof FaiscaMapa> & { header?: boolean }
export function MapaDosPlanos({ paradas, situacoes, estrelas, href, fala, header }: Props) {
  const advanced = paradas[0]?.level === 'financas-avancado'
  const titleMap = advanced ? 'Moedinhas e planos' : 'Moedinhas e escolhas'
  const short = (title: string) => (advanced ? title.replace(/ · Moedinhas e planos$/, '') : title)
  const nome = nomeParaCrianca({
    perfil: 'faisca',
    level: advanced ? 'financas-avancado' : 'financas-intermediario',
  })
  const [chosen, choose] = useState<number | null>(null)
  const [adult, showAdult] = useState(false)
  const side = useRef<HTMLElement>(null)
  const groups = stops.map(([title, icon, x, y], i) => {
    const items = paradas.flatMap((p, j) =>
      Math.ceil(p.number / 2) === i + 1
        ? [{ p, stars: estrelas[j] ?? 0, status: situacoes[j] }]
        : [],
    )
    return { items, title, icon, x, y, total: items.reduce((a, b) => a + b.stars, 0) }
  })
  const missing = groups.slice(0, 8).flatMap((g, i) => (g.total === 0 ? [i + 1] : []))
  const unlocked = !missing.length || Boolean(groups[8]?.total)
  const current = groups.findIndex((g) => g.items.some((x) => x.status === 'jogando'))
  const suggested =
    current >= 0
      ? current
      : unlocked && !groups[8]?.total
        ? 8
        : groups.findIndex((g) => g.items.some((x) => x.stars < 3))
  const index = chosen ?? Math.max(0, suggested)
  const group = groups[index]
  if (!group) return null
  const game =
    group.items.find((x) => x.status === 'jogando') ??
    group.items.find((x) => x.stars < 3) ??
    group.items[0]
  const locked = index === 8 && !unlocked
  const total = groups.slice(0, 8).reduce((sum, g) => sum + g.total, 0)
  const msg = locked
    ? 'Complete uma rodada em cada parada para abrir o baú.'
    : chosen !== null
      ? 'Escolha uma atividade para brincar.'
      : unlocked
        ? 'Uma estrela em cada parada! Vamos abrir o baú?'
        : fala
  const select = (i: number) => {
    choose(i)
    if (window.matchMedia?.('(max-width: 850px)').matches)
      side.current?.scrollIntoView?.({ block: 'nearest' })
  }
  return (
    <div className="fp-map-shell">
      {header && (
        <div className="fp-map-head">
          <Link prefetch={false} href="/bibliotecas" aria-label="Voltar às bibliotecas">
            <ArrowLeft size={30} />
          </Link>
          <h1>
            <span>
              <FiguraPlano icon="moeda" size={44} />
            </span>
            <span>
              {nome.title}
              <small>{nome.label}</small>
            </span>
          </h1>
          <span>
            <Estrela done />
            {total} de 48
          </span>
          <button type="button" aria-label="Para o adulto" onClick={() => showAdult(true)}>
            <Users />
            <span>Para o adulto</span>
          </button>
          <ZappyOuvirButton textos={[msg, group.title]} className={FAISCA_OUVIR_BARRA} />
        </div>
      )}
      <div className="fp-route">
        <div className="fp-land">
          <Caminho />
          {zones.map(([title, icon, x, y]) => (
            <span className="fp-zone" key={title} style={{ left: `${x}%`, top: `${y}%` }}>
              <FiguraPlano icon={icon} size={26} />
              {title}
            </span>
          ))}
          <ol aria-label="Paradas da trilha">
            {groups.map(
              ({ items, title, icon, x, y, total }, i) =>
                items.length > 0 && (
                  <li
                    key={title}
                    style={{ left: `${x / 8.4}%`, top: `${y / 6.92}%` }}
                    data-active={i === index}
                    data-chest={i === 8}
                  >
                    <button
                      type="button"
                      onClick={() => select(i)}
                      aria-label={`Parada ${i + 1}, ${title}, ${total} estrelas`}
                      aria-pressed={chosen === i}
                      aria-current={i === index ? 'step' : undefined}
                    >
                      <span className="fp-stop-icon">
                        <Art icon={icon} open={unlocked} />
                      </span>
                      {i !== 8 && <b>{i + 1}</b>}
                      <span className="fp-stop-title">{title}</span>
                      {i !== 8 && (
                        <span className="fp-stars">
                          {items.map(({ p, stars }) => (
                            <Estrela key={p.item.activityId} done={stars === 3} />
                          ))}
                        </span>
                      )}
                    </button>
                    {i === index && (
                      <ZappyStill
                        expression="happy"
                        className="fg-float absolute -top-[23%] -right-[42%] h-auto w-[56%] pointer-events-none"
                      />
                    )}
                  </li>
                ),
            )}
          </ol>
        </div>
        <section ref={side} className="fp-side" aria-label="Escolha um jogo" aria-live="polite">
          {chosen === null ? (
            <ZappyStill expression="happy" className="size-24" />
          ) : (
            <span className="fp-side-art">
              <Art icon={group.icon} open={unlocked} />
            </span>
          )}
          {chosen !== null && <h2>{group.title}</h2>}
          <p className="fp-bubble">{msg}</p>
          {locked ? (
            <div className="fp-missing">
              <small>Faltam estas paradas</small>
              {missing.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => select(n - 1)}
                  disabled={!groups[n - 1]?.items.length}
                >
                  {n}
                </button>
              ))}
            </div>
          ) : chosen === null ? (
            <>
              <small>Seu caminho</small>
              <div className="fp-dots">
                {groups.slice(0, 8).map((g) => (
                  <i
                    key={g.title}
                    style={{
                      background: `linear-gradient(90deg,#ffc02e ${(g.total / 6) * 100}%,white 0)`,
                    }}
                  />
                ))}
              </div>
              {game && (
                <div className="fp-next-game">
                  <small>
                    {index === 8
                      ? 'Desafio final'
                      : `Parada ${index + 1} · Rodada ${Math.min(3, 1 + game.stars)}`}
                  </small>
                  <span className="fp-side-art">
                    <Art icon={games[game.p.number - 1] ?? group.icon} open={unlocked} />
                  </span>
                  <h2>{short(game.p.title)}</h2>
                </div>
              )}
            </>
          ) : (
            <div className="fp-pair">
              {group.items.map((item) => (
                <Link
                  prefetch={false}
                  key={item.p.item.activityId}
                  href={href(item.p.item)}
                  className={item === game ? 'fp-chosen' : ''}
                >
                  <span className="fp-side-art">
                    <Art icon={games[item.p.number - 1] ?? group.icon} open={unlocked} />
                  </span>
                  <span>
                    {short(item.p.title)}
                    <small>
                      {item.stars} de 3 ·{' '}
                      {item.stars === 3 ? 'Concluído' : `Rodada ${item.stars + 1}`}
                    </small>
                  </span>
                  <Estrela done={item.stars === 3} />
                </Link>
              ))}
            </div>
          )}
          {!locked && game && (
            <Link prefetch={false} href={href(game.p.item)} className="fp-next">
              {game.stars === 3
                ? 'Jogar de novo'
                : index === 8
                  ? 'Abrir o baú'
                  : game.stars || game.status === 'jogando'
                    ? 'Continuar'
                    : 'Vamos!'}
              <ArrowRight size={32} />
            </Link>
          )}
          {chosen !== null && (
            <button type="button" onClick={() => choose(null)}>
              Ver o caminho
            </button>
          )}
        </section>
      </div>
      {adult && (
        <FaiscaAdultDrawer onClose={() => showAdult(false)}>
          <div className="flex flex-col gap-4 text-lg leading-normal">
            <h2 className="sz-display text-3xl">{titleMap}</h2>
            <p>
              São oito paradas com dois jogos em cada uma. Primeiro a criança experimenta, depois
              compara o que mudou e resolve um desafio com cinco opções.{' '}
              {advanced &&
                'No desafio, ela pode prever o resultado antes de testar e rever a escolha.'}
            </p>
            <p>
              Uma estrela em cada parada abre o baú. O contador acompanha as 48 rodadas do caminho.
              O baú tem mais três.
            </p>
            <p>
              Deixe a criança testar antes de ajudar. Pergunte “O que sobrou?” e “O que mudaria se
              você trocasse uma coisa?”
            </p>
          </div>
        </FaiscaAdultDrawer>
      )}
    </div>
  )
}

function Caminho() {
  const uid = useId()
  return (
    <svg className="fp-scenery" viewBox="0 0 840 692" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <g
          id={`${uid}leaf`}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
        >
          <path d="M0 0l-6-6M6-2l2-10M14 1l7-6" />
        </g>
        <g id={`${uid}flower`}>
          <circle r="11" fill="white" />
          <circle r="5" fill="#ffc02e" />
        </g>
        <g id={`${uid}tree`}>
          <ellipse cy="33" rx="33" ry="8" fill="#51885e" opacity=".15" />
          <path d="M0 32V8" stroke="#9e6942" strokeWidth="9" strokeLinecap="round" />
          <path
            d="M-24 6Q-35-4-25-22Q-24-47 0-50Q19-50 25-22Q40 13 12 18Q-18 21-24 6"
            fill="currentColor"
          />
          <path
            d="M-15-14q0-16 12-20"
            stroke="white"
            strokeOpacity=".5"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </defs>
      <path fill="#ebe4ff" d="M0 0H840V216Q671 184 530 217T0 189Z" />
      <path fill="#fff3c4" d="M238 209Q350 228 560 206T840 205V451Q590 425 465 436T238 395Z" />
      <path fill="#dcf0e4" d="M0 445Q176 410 440 454V692H0Z" />
      <path fill="#fde3ee" d="M439 447Q615 394 840 437V692H439Z" />
      <path
        d="M115 565 C220 565 285 565 333 565 S470 565 540 565 C733 565 746 511 733 453 S685 325 600 325 S455 325 375 325 S174 340 137 243 S202 113 336 113 S500 113 610 113"
        fill="none"
        stroke="#f8ead6"
        strokeWidth="46"
        strokeLinecap="round"
      />
      <path
        d="M115 565 C220 565 285 565 333 565 S470 565 540 565 C733 565 746 511 733 453 S685 325 600 325 S455 325 375 325 S174 340 137 243 S202 113 336 113 S500 113 610 113"
        fill="none"
        stroke="#e6bf8a"
        strokeWidth="5"
        strokeDasharray="2 15"
        strokeLinecap="round"
      />
      <use href={`#${uid}tree`} transform="translate(64 368) scale(0.85)" color="#78c9a1" />
      <use href={`#${uid}tree`} transform="translate(746 115) scale(1)" color="#b5a0eb" />
      <use href={`#${uid}tree`} transform="translate(785 143) scale(0.7)" color="#c6b0f8" />
      <use href={`#${uid}tree`} transform="translate(674 601) scale(0.95)" color="#f1a8c9" />
      <use href={`#${uid}tree`} transform="translate(717 625) scale(0.66)" color="#f6b1cc" />
      <use href={`#${uid}tree`} transform="translate(264 460) scale(0.68)" color="#8dd5ae" />
      <use href={`#${uid}tree`} transform="translate(497 239) scale(0.6)" color="#f1bd56" />
      <use
        href={`#${uid}flower`}
        transform="translate(50 115) scale(.75)"
        color="#729387"
        opacity="0.86"
      />
      <use
        href={`#${uid}leaf`}
        transform="translate(202 64) scale(.75)"
        color="#729387"
        opacity="0.33"
      />
      <use
        href={`#${uid}leaf`}
        transform="translate(481 164) scale(.75)"
        color="#729387"
        opacity="0.33"
      />
      <use
        href={`#${uid}flower`}
        transform="translate(699 67) scale(.75)"
        color="#729387"
        opacity="0.86"
      />
      <use
        href={`#${uid}leaf`}
        transform="translate(262 263) scale(.75)"
        color="#729387"
        opacity="0.33"
      />
      <use
        href={`#${uid}leaf`}
        transform="translate(517 382) scale(.75)"
        color="#729387"
        opacity="0.33"
      />
      <use
        href={`#${uid}flower`}
        transform="translate(776 341) scale(.75)"
        color="#729387"
        opacity="0.86"
      />
      <use
        href={`#${uid}leaf`}
        transform="translate(177 385) scale(.75)"
        color="#729387"
        opacity="0.33"
      />
      <use
        href={`#${uid}leaf`}
        transform="translate(38 635) scale(.75)"
        color="#729387"
        opacity="0.33"
      />
      <use
        href={`#${uid}flower`}
        transform="translate(250 612) scale(.75)"
        color="#729387"
        opacity="0.86"
      />
      <use
        href={`#${uid}leaf`}
        transform="translate(395 503) scale(.75)"
        color="#729387"
        opacity="0.33"
      />
      <use
        href={`#${uid}leaf`}
        transform="translate(611 497) scale(.75)"
        color="#729387"
        opacity="0.33"
      />
      <use
        href={`#${uid}flower`}
        transform="translate(772 562) scale(.75)"
        color="#729387"
        opacity="0.86"
      />
      <use
        href={`#${uid}leaf`}
        transform="translate(456 655) scale(.75)"
        color="#729387"
        opacity="0.33"
      />
      <use
        href={`#${uid}leaf`}
        transform="translate(537 64) scale(.75)"
        color="#729387"
        opacity="0.33"
      />
      <use
        href={`#${uid}flower`}
        transform="translate(58 271) scale(.75)"
        color="#729387"
        opacity="0.86"
      />
    </svg>
  )
}
