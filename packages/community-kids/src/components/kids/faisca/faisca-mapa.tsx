'use client'

import {
  type ActivityAttemptCard,
  ActivityAttemptCardSchema,
  type ActivityPlayerView,
  LearnerLibraryPageSchema,
  RECENT_ACTIVITY_ATTEMPTS_LIMIT,
} from '@sistemazero/core/activity-attempts'
import { cataloguePageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft, Star } from 'lucide-react'
import Link from 'next/link'
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { z } from 'zod'
import { cn } from '@/lib/cn'
import { type FaiscaParada, faiscaTrilhaDasParadas, type Item } from '@/lib/faisca-biblioteca'
import { KidsMascot } from '../mascot'
import { COR_DA_ILHA, type CorDeIlha, faiscaIlhaVisual, type IlhaVisual } from './faisca-cores'
import {
  type DesenhoDoMapa,
  desenhoDoMapa,
  type FaiscaMateria,
  FUNDO_DO_MAPA,
  fundoDoMapa,
  iconeDaParada,
  ilhaCurta,
  ilhasDaLegenda,
  materiaDoNivel,
  NOME_CURTO,
  NOME_DA_EXPEDICAO,
  nomeDoMapa,
  nomeParaCrianca,
  type QualMapa,
  tituloDaBiblioteca,
} from './faisca-mapa-dados'
import { ExpedicaoAdulto, ExpedicaoMapa, ExpedicaoMapaBarra } from './faisca-mapa-expedicao'
import { MapaDosPlanos } from './mapa-dos-planos'

/**
 * O mapa das bibliotecas da Faísca (canvas "Biblioteca", Básico, Intermediário e Avançado, 15/12/2026):
 * a barra (voltar, Matemática, o nível, o total de estrelas e o Ouvir), uma trilha só, contínua,
 * pelas três ilhas e o Desafio 3D, cada parada com o ícone do jogo, o número e 0 a 3 estrelas, e o
 * Zappy voando na parada de agora. Toda parada abre (a trilha não tranca). A Educação financeira
 * (16/12/2026) usa o mesmo mapa com quatro ilhas e o Desafio da Faísca.
 *
 * O Explorador tem o mapa da expedição (`faisca-mapa-expedicao.tsx`): o mesmo andamento (situações,
 * estrelas, a parada de agora), com o desenho, a barra e as falas próprios.
 */

export type Situacao = 'feita' | 'jogando' | 'agora' | 'depois'

/** Feita, jogando (há tentativa aberta), a de agora (a primeira que falta) ou depois. */
export function situacoesDaTrilha(
  paradas: readonly FaiscaParada[],
  attempts: readonly ActivityAttemptCard[],
): Situacao[] {
  const feitas = new Set<string>(),
    abertas = new Set<string>()
  for (const attempt of attempts) {
    if (attempt.sharedSessionId) continue
    if (attempt.state === 'completed' || attempt.state === 'closed_pending_validation')
      feitas.add(attempt.activityId)
    else if (ABERTA.has(attempt.state)) abertas.add(attempt.activityId)
  }
  // Uma criança pode começar por qualquer parada. O Zappy aponta para a jogada em curso,
  // mesmo se houver uma parada anterior que ainda não foi iniciada.
  let agora = paradas.some(
    ({ item }) => !item.done && !feitas.has(item.activityId) && abertas.has(item.activityId),
  )
  return paradas.map((parada) => {
    if (parada.item.done || feitas.has(parada.item.activityId)) return 'feita'
    if (abertas.has(parada.item.activityId)) return 'jogando'
    if (agora) return 'depois'
    agora = true
    return 'agora'
  })
}
const ABERTA = new Set<string>(['created', 'in_progress', 'paused', 'ready_for_review'])

/**
 * As estrelas de cada parada: 3 quando o jogo foi feito; na que está sendo jogada, as rodadas já
 * acertadas (`rodadas`, pela tentativa aberta); nas outras, nenhuma.
 */
export function estrelasDasParadas(
  paradas: readonly FaiscaParada[],
  situacoes: readonly Situacao[],
  rodadas: ReadonlyMap<string, number> = new Map(),
): number[] {
  return paradas.map((parada, index) => {
    const situacao = situacoes[index]
    if (situacao === 'feita') return 3
    if (situacao === 'jogando') return Math.min(3, rodadas.get(parada.item.activityId) ?? 0)
    return 0
  })
}

/** A parada de agora (onde o Zappy fica): a que está sendo jogada ou a primeira que falta. */
export function paradaDeAgora(situacoes: readonly Situacao[]): number | null {
  const index = situacoes.findIndex((each) => each === 'jogando' || each === 'agora')
  return index < 0 ? null : index
}

function nomeDaParada(parada: FaiscaParada) {
  if (parada.mechanic === 'cubos3d') return 'no Desafio 3D'
  if (parada.desafio) return 'no Desafio da Faísca'
  return `na ${parada.number}`
}

/** O que o Zappy diz no mapa (as falas dos canvas), com a parada de agora. */
export function falaDoMapa(paradas: readonly FaiscaParada[], situacoes: readonly Situacao[]) {
  const agora = paradaDeAgora(situacoes)
  const parada = agora === null ? null : paradas[agora]
  const explorador = paradas[0]?.perfil === 'explorador'
  if (!parada)
    return explorador
      ? 'Você fez a expedição inteira! Pode jogar de novo quando quiser.'
      : 'Você fez a trilha inteira! Pode jogar de novo quando quiser.'
  if (explorador) {
    // Na expedição quem anda pela trilha é o Dedé; o Zappy fala de baixo do mapa.
    const nenhuma = situacoes.every((situacao) => situacao === 'agora' || situacao === 'depois')
    if (nenhuma && parada.number === paradas[0]?.number)
      return parada.level === 'intermediario'
        ? `Segunda expedição! Agora cada parada junta duas pistas. Comece pela ${parada.number}.`
        : parada.level === 'avancado'
          ? `Terceira expedição! Agora cada pista vale sempre: prove, derrube e invente. Comece pela ${parada.number}.`
          : `Bem-vindo à expedição! Cada parada é um jogo de três rodadas. Comece pela ${parada.number}.`
    return `Toque numa parada para jogar. O Dedé está na ${parada.number}!`
  }
  const onde = `Eu estou ${nomeDaParada(parada)}!`
  if (parada.level === 'financas-intermediario' || parada.level === 'financas-avancado')
    return 'Escolha uma parada. Há dois jogos em cada uma!'
  if (parada.level === 'financas-basico')
    return `Toque numa parada para brincar com as moedinhas. ${onde}`
  if (parada.level === 'avancado')
    return `Esta é a Ilha dos Mistérios! Aqui você inventa, acha todos e descobre quando eu erro. ${onde}`
  return parada.level === 'intermediario'
    ? `Esta é a Ilha das Surpresas! Agora cada jogo junta duas ideias. ${onde}`
    : `Toque numa parada para brincar. ${onde}`
}

/** A cor da ilha no mapa; o desafio (3D ou da Faísca) é a ilha azul-marinho. */
function corDaIlha(numero: IlhaVisual): CorDeIlha {
  return COR_DA_ILHA[numero]
}
/** O fundo de cada ilha (o claro e a borda mais escura embaixo); a do desafio é escura, como no canvas. */
function chaoDaIlha(numero: IlhaVisual) {
  if (numero === 'desafio') return { claro: '#2b3a63', borda: '#7f8cab' }
  const cor = COR_DA_ILHA[numero]
  return { claro: cor.clara, borda: cor.linha }
}

/** A largura do mapa, medida (o desenho largo ou o alto depende dela). */
function useLargura() {
  const caixa = useRef<HTMLDivElement>(null)
  const [largura, setLargura] = useState(0)
  useLayoutEffect(() => {
    const medir = () => setLargura(caixa.current?.clientWidth ?? 0)
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    if (caixa.current) observador.observe(caixa.current)
    return () => observador.disconnect()
  }, [])
  return { caixa, largura }
}

/** O mapa: as ilhas, a trilha, as paradas com as estrelas e o Zappy na parada de agora. */
export function FaiscaMapa({
  paradas,
  situacoes,
  estrelas,
  href,
  fala,
  comecar,
}: {
  paradas: readonly FaiscaParada[]
  situacoes: readonly Situacao[]
  estrelas: readonly number[]
  href: (item: Item) => string
  fala: string
  /** Explorador: o botão que abre a parada de agora, embaixo do mapa. */
  comecar?: boolean
}) {
  if (paradas[0]?.level === 'financas-intermediario' || paradas[0]?.level === 'financas-avancado')
    return <MapaDosPlanos {...{ paradas, situacoes, estrelas, href, fala }} />
  return <MapaDasIlhas {...{ paradas, situacoes, estrelas, href, fala, comecar }} />
}
function MapaDasIlhas({
  paradas,
  situacoes,
  estrelas,
  href,
  fala,
  comecar,
}: Parameters<typeof FaiscaMapa>[0]) {
  const { caixa, largura } = useLargura()
  const nivel = paradas[0]?.level ?? 'basico'
  const desenho = desenhoDoMapa(largura, nivel)
  const agora = paradaDeAgora(situacoes)
  const largo = desenho.forma === 'elipse'
  if (paradas[0]?.perfil === 'explorador')
    return (
      <ExpedicaoMapa
        paradas={paradas}
        situacoes={situacoes}
        estrelas={estrelas}
        agora={agora}
        href={href}
        fala={fala}
        comecar={comecar}
      />
    )
  return (
    <div className="flex flex-col gap-4">
      {largo ? null : <BalaoDoMapa fala={fala} />}
      <div ref={caixa} className="w-full" style={{ containerType: 'inline-size' }}>
        <div
          className="relative w-full overflow-hidden rounded-[2rem]"
          style={{
            aspectRatio: `${desenho.largura} / ${desenho.altura}`,
            background: FUNDO_DO_MAPA[nivel],
          }}
        >
          <FundoDoMapa desenho={desenho} nivel={nivel} />
          {largo ? (
            <div
              className="absolute"
              style={{
                left: medida(desenho, 24),
                top: medida(desenho, 18),
                maxWidth: medida(desenho, 400),
              }}
            >
              <BalaoDoMapa fala={fala} escala={(px) => medida(desenho, px)} />
            </div>
          ) : null}
          <ol className="m-0 list-none p-0" aria-label="Paradas da trilha">
            {paradas.map((parada, index) => (
              <ParadaDoMapa
                key={parada.item.activityId}
                parada={parada}
                desenho={desenho}
                ponto={desenho.paradas[index] ?? { x: 0, y: 0 }}
                situacao={situacoes[index] ?? 'depois'}
                estrelas={estrelas[index] ?? 0}
                atual={index === agora}
                href={href(parada.item)}
              />
            ))}
          </ol>
          <ZappyNoMapa
            desenho={desenho}
            ponto={desenho.paradas[agora ?? paradas.length - 1]?.zappy ?? null}
            festa={agora === null}
          />
        </div>
      </div>
      {largo ? <LegendaDasIlhas nivel={nivel} /> : null}
    </div>
  )
}

/** Uma medida do desenho, na largura de agora (o mapa é um container de largura). */
function medida(desenho: DesenhoDoMapa, px: number) {
  return `calc(${px} * 100cqw / ${desenho.largura})`
}
function porcento(valor: number, total: number) {
  return `${(valor / total) * 100}%`
}

function FundoDoMapa({ desenho, nivel }: { desenho: DesenhoDoMapa; nivel: FaiscaParada['level'] }) {
  const pontos = desenho.paradas.map(({ x, y }) => `${x},${y}`).join(' ')
  const traco = desenho.forma === 'elipse' ? 10 : 8
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${desenho.largura} ${desenho.altura}`}
      className="absolute inset-0 size-full"
    >
      {desenho.enfeites ? (
        <>
          <path
            d="M820 648 Q 880 638 940 648 T 1060 648 T 1180 648"
            stroke="#ffffff"
            strokeOpacity={0.6}
            strokeWidth={4}
            fill="none"
          />
          <rect
            x={330}
            y={498}
            width={34}
            height={34}
            rx={7}
            fill="#ffc02e"
            transform="rotate(12 347 515)"
          />
          <polygon points="718,90 736,122 700,122" fill="#f368a6" />
          <circle cx={790} cy={600} r={16} fill="#6e9bff" />
        </>
      ) : null}
      {desenho.ilhas.map((ilha) => {
        const chao = chaoDaIlha(ilha.numero)
        return desenho.forma === 'elipse' ? (
          <g key={ilha.numero}>
            <ellipse
              cx={ilha.x}
              cy={ilha.y}
              rx={ilha.rx + 10}
              ry={ilha.ry + 10}
              fill={chao.borda}
            />
            <ellipse cx={ilha.x} cy={ilha.y - 10} rx={ilha.rx} ry={ilha.ry} fill={chao.claro} />
          </g>
        ) : (
          <g key={ilha.numero}>
            <rect
              x={ilha.x - ilha.rx}
              y={ilha.y - ilha.ry + 6}
              width={ilha.rx * 2}
              height={ilha.ry * 2}
              rx={36}
              fill={chao.borda}
            />
            <rect
              x={ilha.x - ilha.rx}
              y={ilha.y - ilha.ry}
              width={ilha.rx * 2}
              height={ilha.ry * 2}
              rx={36}
              fill={chao.claro}
            />
          </g>
        )
      })}
      <polyline
        points={pontos}
        stroke="#ffffff"
        strokeWidth={traco}
        strokeDasharray={`2 ${traco * 1.8}`}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {desenho.rotulos.map((rotulo) => (
        <RotuloDaIlha
          key={rotulo.numero}
          x={rotulo.x}
          y={rotulo.y}
          numero={rotulo.numero}
          texto={ilhaCurta(nivel, rotulo.numero)}
        />
      ))}
    </svg>
  )
}

/** No celular, o nome curto de cada ilha no alto do cartão dela. */
function RotuloDaIlha({
  x,
  y,
  numero,
  texto,
}: {
  x: number
  y: number
  numero: IlhaVisual
  texto: string
}) {
  const largura = texto.length * 8.4 + 28
  return (
    <g>
      <rect x={x} y={y - 15} width={largura} height={30} rx={15} fill={corDaIlha(numero).cor} />
      <text
        x={x + largura / 2}
        y={y + 5}
        textAnchor="middle"
        fill="#ffffff"
        fontSize={14}
        fontWeight={900}
        fontFamily="Nunito, sans-serif"
      >
        {texto}
      </text>
    </g>
  )
}

function ParadaDoMapa({
  parada,
  desenho,
  ponto,
  situacao,
  estrelas,
  atual,
  href,
}: {
  parada: FaiscaParada
  desenho: DesenhoDoMapa
  ponto: { x: number; y: number }
  situacao: Situacao
  estrelas: number
  atual: boolean
  href: string
}) {
  const cor = corDaIlha(faiscaIlhaVisual(parada))
  const lado = atual ? desenho.paradaAtual : desenho.parada
  const icone = atual ? desenho.icone * 1.28 : desenho.icone
  const m = (px: number) => medida(desenho, px)
  const estado =
    situacao === 'feita'
      ? 'feita'
      : situacao === 'jogando'
        ? 'começada'
        : situacao === 'agora'
          ? 'a próxima'
          : 'para jogar'
  const rotulo = `Parada ${parada.number}: ${parada.item.title}, ${estado}, ${estrelas} de 3 estrelas`
  return (
    <li
      className="absolute"
      style={{
        left: porcento(ponto.x, desenho.largura),
        top: porcento(ponto.y, desenho.altura),
        width: m(lado),
        height: m(lado),
        transform: 'translate(-50%, -50%)',
      }}
    >
      {atual ? (
        <span
          aria-hidden="true"
          className="fg-pulso pointer-events-none absolute inset-0 rounded-full"
          style={{ border: `${m(6)} solid #ffc02e` }}
        />
      ) : null}
      <Link
        href={href}
        prefetch={false}
        aria-label={rotulo}
        title={parada.item.title}
        aria-current={atual ? 'step' : undefined}
        className="fg-parada relative grid size-full place-items-center rounded-full focus-visible:outline-4 focus-visible:outline-[#0f1a33] focus-visible:outline-offset-4"
        style={
          {
            background: cor.cor,
            boxShadow: `0 ${m(8)} 0 ${cor.degrau}, 0 0 0 ${m(6)} #ffffff`,
          } as CSSProperties
        }
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" style={{ width: m(icone), height: m(icone) }}>
          <path
            d={iconeDaParada(parada, parada.number) ?? ''}
            stroke="#ffffff"
            strokeWidth={2.4}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span
          aria-hidden="true"
          className="sz-display absolute grid place-items-center rounded-full bg-white text-[#0f1a33] leading-none"
          style={{
            top: m(-10),
            right: m(-10),
            minWidth: m(34),
            height: m(34),
            padding: `0 ${m(6)}`,
            fontSize: m(18),
            boxShadow: `0 ${m(3)} 0 #b9c6d9`,
          }}
        >
          {parada.mechanic === 'cubos3d' ? '3D' : parada.number}
        </span>
        <span
          aria-hidden="true"
          className="absolute left-1/2 flex -translate-x-1/2"
          style={{ bottom: m(-36), gap: m(2) }}
        >
          {[0, 1, 2].map((k) => (
            <Star
              key={k}
              strokeWidth={1.6}
              style={{
                width: m(22),
                height: m(22),
                fill: k < estrelas ? '#ffc02e' : '#ffffff',
                color: k < estrelas ? '#b98100' : '#9fb3c8',
              }}
            />
          ))}
        </span>
      </Link>
    </li>
  )
}

/** O Zappy voando ao lado da parada de agora (no fim da trilha, comemorando na última). */
function ZappyNoMapa({
  desenho,
  ponto,
  festa,
}: {
  desenho: DesenhoDoMapa
  ponto: { x: number; y: number } | null
  festa: boolean
}) {
  if (!ponto) return null
  const { x, y } = ponto
  const tamanho = desenho.tamanhoZappy
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{
        left: porcento(x, desenho.largura),
        top: porcento(y, desenho.altura),
        width: medida(desenho, tamanho),
        height: medida(desenho, tamanho),
        transform: 'translate(-50%, -50%)',
      }}
    >
      <KidsMascot expression={festa ? 'celebrating' : 'happy'} className="fg-float size-full" />
    </div>
  )
}

function BalaoDoMapa({ fala, escala }: { fala: string; escala?: (px: number) => string }) {
  return (
    <p
      className={cn(
        'sz-display m-0 rounded-3xl bg-white leading-[1.15]',
        escala ? null : 'px-5 py-3 text-xl',
      )}
      style={{
        boxShadow: '0 0 0 2px #d6deea, 0 5px 0 2px #b9c6d9',
        ...(escala ? { padding: `${escala(14)} ${escala(22)}`, fontSize: escala(24) } : null),
      }}
    >
      {fala}
    </p>
  )
}

function LegendaDasIlhas({ nivel }: { nivel: FaiscaParada['level'] }) {
  return (
    <ul className="m-0 flex list-none flex-wrap justify-center gap-2 p-0" aria-label="As ilhas">
      {ilhasDaLegenda(nivel).map(([numero, texto]) => (
        <li
          key={numero}
          className="rounded-full px-4 py-1.5 font-black text-sm text-white"
          style={{ background: corDaIlha(numero).cor }}
        >
          {texto}
        </li>
      ))}
    </ul>
  )
}

// ── A barra do mapa e a página da biblioteca ─────────────────────────────────────────────────

/** A saída do mapa: o endereço e o nome para quem lê a tela. */
type Voltar = Readonly<{ href: string; label: string }>

export type FaiscaNivel = Readonly<{
  nome: string
  pontos: 1 | 2 | 3
  href: string
  atual: boolean
}>

/**
 * Os níveis da Matemática de um perfil (Faísca ou Explorador) pela lista de bibliotecas da criança
 * (só os que ela tem), reconhecidos pelo endereço fixo (`matematica-explorador-basico`): o nome que
 * a criança lê é outro ("A Floresta dos Números"). O nome interno só vale sem o endereço.
 */
const NIVEIS = [
  { level: 'basico', pontos: 1 },
  { level: 'intermediario', pontos: 2 },
  { level: 'avancado', pontos: 3 },
] as const
export function faiscaNiveis(
  bibliotecas: DadosDoMapa['bibliotecas'],
  atual: string,
  perfil: QualMapa['perfil'] = 'faisca',
): FaiscaNivel[] {
  const ehDoNivel = (b: DadosDoMapa['bibliotecas'][number], level: QualMapa['level']) =>
    b.slug
      ? b.slug === `matematica-${perfil}-${level}`
      : b.title.trim() === tituloDaBiblioteca({ perfil, level })
  // Fora de uma biblioteca da Matemática (a Educação financeira), não há troca de nível.
  const daMatematica = bibliotecas.some(
    (each) => each.libraryId === atual && NIVEIS.some(({ level }) => ehDoNivel(each, level)),
  )
  if (!daMatematica) return []
  return NIVEIS.flatMap(({ level, pontos }) => {
    const biblioteca = bibliotecas.find((each) => ehDoNivel(each, level))
    return biblioteca
      ? [
          {
            nome: NOME_CURTO[perfil][level],
            pontos,
            href: `/bibliotecas/${biblioteca.libraryId}`,
            atual: biblioteca.libraryId === atual,
          },
        ]
      : []
  })
}

/** Os pontinhos de cada nível (1 no Básico, 2 no Intermediário, 3 no Avançado). */
const PONTOS = ['um', 'dois', 'tres'] as const

/** A barra do mapa (canvas): voltar, a matéria, o nível, o total de estrelas e o Ouvir. */
export function FaiscaMapaBarra({
  voltar,
  niveis,
  estrelas,
  fala,
  titulo,
  materia = 'matematica',
}: {
  voltar: Readonly<{ href: string; label: string }>
  niveis: readonly FaiscaNivel[]
  estrelas: number
  fala: string
  /** O nome que a criança lê (“A Ilha dos Bichinhos”). */
  titulo: string
  materia?: FaiscaMateria
}) {
  const financas = materia === 'financas'
  const sombra = { boxShadow: '0 6px 0 #8fb6cf' }
  return (
    <div className="flex flex-wrap items-center gap-3 sm:gap-4">
      <Link
        href={voltar.href}
        prefetch={false}
        aria-label={voltar.label}
        className="grid size-14 shrink-0 place-items-center rounded-[1.1rem] bg-white text-[#0f1a33] sm:size-[4.25rem] sm:rounded-[1.4rem]"
        style={sombra}
      >
        <ArrowLeft className="size-7 sm:size-8" strokeWidth={3} aria-hidden />
      </Link>
      <h1
        className="sz-display m-0 flex min-w-[10rem] flex-1 items-center gap-3 rounded-[1.4rem] py-1.5 pr-5 pl-1.5 text-2xl text-white sm:flex-none sm:rounded-[1.6rem] sm:py-2 sm:pl-2.5 sm:text-[2.125rem]"
        style={
          financas
            ? { background: '#0d874b', boxShadow: '0 6px 0 #0a6e3c' }
            : { background: '#1b5cf3', boxShadow: '0 6px 0 #1343b8' }
        }
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white sm:size-[3.25rem]">
          {financas ? (
            <svg viewBox="0 0 34 34" className="size-7 sm:size-[2.1rem]" aria-hidden="true">
              <circle cx="17" cy="17" r="14" fill="#ffc02e" />
              <circle cx="17" cy="17" r="10" fill="none" stroke="#b98100" strokeWidth="2.5" />
              <path d="M17 11v12M13.5 14.5h7M13.5 19.5h7" stroke="#b98100" strokeWidth="2.5" />
            </svg>
          ) : (
            <svg viewBox="0 0 34 34" className="size-7 sm:size-[2.1rem]" aria-hidden="true">
              <rect x="3" y="3" width="13" height="13" rx="3" fill="#1b5cf3" />
              <circle cx="25" cy="10" r="7" fill="#ffc02e" />
              <polygon points="10,19 17,31 3,31" fill="#f368a6" />
              <rect x="19" y="19" width="12" height="12" rx="3" fill="#0f9a55" />
            </svg>
          )}
        </span>
        <span className="truncate">{titulo}</span>
      </h1>
      <NiveisDoMapa niveis={niveis} />
      <span className="hidden flex-1 md:block" />
      <span
        role="status"
        aria-label={`${estrelas} ${estrelas === 1 ? 'estrela' : 'estrelas'}`}
        className="sz-display flex h-14 items-center gap-2 rounded-[1.4rem] bg-white px-4 text-2xl text-[#0f1a33] max-md:order-last sm:h-[3.75rem] sm:text-[1.75rem]"
        style={sombra}
      >
        <Star className="size-7 fill-[#ffc02e] text-[#b98100]" strokeWidth={1.4} aria-hidden />
        {estrelas}
      </span>
      <ZappyOuvirButton
        textos={[fala]}
        rotulo="Ouvir o Zappy"
        className="min-h-14 shrink-0 gap-2 !rounded-[1.1rem] !border-0 !bg-[#ffc02e] px-5 font-black !text-[#0f1a33] text-xl shadow-[0_6px_0_#b98100] hover:!bg-[#ffcb52] max-sm:w-14 max-sm:px-0 sm:min-h-[4.25rem] sm:!rounded-[1.4rem] [&>svg]:size-6 max-sm:[&>span]:sr-only"
      />
    </div>
  )
}

/** O seletor de nível (só quando a criança tem mais de um nível do mesmo perfil). */
function NiveisDoMapa({
  niveis,
  expedicao = false,
}: {
  niveis: readonly FaiscaNivel[]
  /** No mapa da expedição os níveis ficam numa linha só deles, embaixo do alto. */
  expedicao?: boolean
}) {
  return niveis.length > 1 ? (
    <nav
      aria-label="Nível"
      className={cn(
        'order-last flex gap-1 sm:gap-1.5',
        expedicao
          ? 'basis-full sm:gap-3'
          : 'min-w-[14rem] flex-1 rounded-[1.4rem] bg-white/55 p-1.5 md:order-none md:flex-none',
      )}
    >
      {niveis.map((nivel) => (
        <Link
          key={nivel.href}
          href={nivel.href}
          prefetch={false}
          aria-current={nivel.atual ? 'page' : undefined}
          className={cn(
            'flex min-h-12 min-w-12 flex-auto items-center justify-center gap-1.5 rounded-[1.05rem] px-2 font-black text-[0.9375rem] sm:min-h-14 sm:px-4 sm:text-[1.0625rem] md:flex-none',
            nivel.atual ? 'bg-[#0f1a33] text-white shadow-[0_4px_0_#000]' : 'text-[#0f1a33]',
            expedicao && !nivel.atual && 'bg-white shadow-[0_4px_0_#b9c7dc]',
          )}
        >
          <span aria-hidden="true" className="flex gap-0.5">
            {PONTOS.slice(0, nivel.pontos).map((ponto) => (
              <span key={ponto} className="size-2 rounded-full bg-current" />
            ))}
          </span>
          {/* Com os três níveis, no celular só o de agora mostra o nome (os outros, os pontinhos). */}
          <span className={nivel.atual || niveis.length < 3 ? undefined : 'max-sm:sr-only'}>
            {nivel.nome}
          </span>
        </Link>
      ))}
    </nav>
  ) : null
}

const CasaSchema = z.object({
  libraries: LearnerLibraryPageSchema,
  attempts: ActivityAttemptCardSchema.array(),
})

/**
 * Os dados do mapa da biblioteca: as bibliotecas da criança (para o nível), as tentativas (para as
 * paradas feitas e a de agora) e, na que está sendo jogada, as rodadas já acertadas (as estrelas).
 * Sem eles, o mapa abre igual (nenhuma estrela, a primeira parada como a de agora).
 */
export type DadosDoMapa = Readonly<{
  bibliotecas: readonly { libraryId: string; slug?: string; title: string }[]
  attempts: readonly ActivityAttemptCard[]
  rodadas: ReadonlyMap<string, number>
}>

export function useMapaDaBiblioteca(
  paradas: readonly FaiscaParada[] | null,
  libraryId: string,
  comNiveis = true,
) {
  const primeira = paradas?.[0]
  const perfil =
    comNiveis && primeira && materiaDoNivel(primeira.level) === 'matematica'
      ? primeira.perfil
      : undefined
  const [dados, setDados] = useState<DadosDoMapa>({
    bibliotecas: [],
    attempts: [],
    rodadas: new Map(),
  })
  const ids =
    paradas
      ?.filter(({ item }) => !item.done)
      .map((parada) => parada.item.activityId)
      .join(',') ?? ''
  useEffect(() => {
    if (!ids && !perfil) return
    const daTrilha = new Set(ids.split(','))
    const pedido = new AbortController()
    void (async () => {
      const resposta = await fetch('/api/bibliotecas', { cache: 'no-store', signal: pedido.signal })
      if (!resposta.ok) return
      const casa = CasaSchema.parse(await resposta.json())
      // Uma janela cheia de recentes pode omitir conquistas mais antigas desta biblioteca.
      let attempts = casa.attempts.filter((a) => a.libraryId === libraryId)
      if (casa.attempts.length >= RECENT_ACTIVITY_ATTEMPTS_LIMIT) {
        const historico = await fetch(
          `/api/bibliotecas/tentativas?libraryId=${encodeURIComponent(libraryId)}`,
          { cache: 'no-store', signal: pedido.signal },
        ).catch(() => null)
        if (historico?.ok) {
          const progresso = ActivityAttemptCardSchema.array().safeParse(
            await historico.json().catch(() => null),
          )
          if (progresso.success) attempts = progresso.data
        }
      }
      for (const attempt of attempts) {
        if (
          !attempt.sharedSessionId &&
          (attempt.state === 'completed' || attempt.state === 'closed_pending_validation')
        )
          daTrilha.delete(attempt.activityId)
      }
      const abertas = attempts.filter(
        (attempt) =>
          daTrilha.has(attempt.activityId) && !attempt.sharedSessionId && ABERTA.has(attempt.state),
      )
      const rodadas = new Map<string, number>()
      // Uma resposta incompleta não apaga as demais paradas, as conclusões ou os níveis.
      await Promise.allSettled(
        abertas.map(async (attempt) => {
          const visto = await fetch(`/api/bibliotecas/tentativas/${attempt.attemptId}`, {
            cache: 'no-store',
            signal: pedido.signal,
          }).catch(() => null)
          if (!visto?.ok) return
          const view = (await visto.json()) as Pick<ActivityPlayerView, 'interactions'>
          const certas = new Set(
            (view.interactions ?? [])
              .filter((interaction) => interaction.result === 'passed')
              .map((interaction) => interaction.stepId),
          )
          rodadas.set(
            attempt.activityId,
            Math.max(rodadas.get(attempt.activityId) ?? 0, certas.size),
          )
        }),
      )
      if (pedido.signal.aborted) return
      let pagina = casa.libraries
      let bibliotecas = pagina.items
      setDados({ bibliotecas, attempts, rodadas })

      // Só o mapa de Matemática troca de nível. A paginação do catálogo não muda o progresso.
      if (!perfil) return
      const cursores = new Set<string>()
      while (
        pagina.nextCursor &&
        faiscaNiveis(bibliotecas, libraryId, perfil).length < NIVEIS.length
      ) {
        const query = cataloguePageQuery(pagina.nextCursor).toString()
        if (cursores.has(query)) break
        cursores.add(query)
        const proxima = await fetch(`/api/bibliotecas?${query}`, {
          cache: 'no-store',
          signal: pedido.signal,
        })
        if (!proxima.ok) break
        pagina = CasaSchema.parse(await proxima.json()).libraries
        if (pedido.signal.aborted) return
        bibliotecas = [...bibliotecas, ...pagina.items]
        setDados({ bibliotecas, attempts, rodadas })
      }
    })().catch(() => undefined)
    return () => pedido.abort()
  }, [ids, libraryId, perfil])
  return dados
}

/** A página da biblioteca da Faísca: a barra e o mapa, na cor do nível. */
export function FaiscaBibliotecaMapa({
  paradas,
  libraryId,
  href,
  depois,
  voltar,
}: {
  paradas: readonly FaiscaParada[]
  libraryId: string
  href: (item: Item) => string
  /** O que vem embaixo do mapa (as avaliações da biblioteca). */
  depois?: ReactNode
  /** A saída do mapa, quando não é a página Bibliotecas (o mapa aberto por dentro da trilha). */
  voltar?: Voltar
}) {
  const dados = useMapaDaBiblioteca(paradas, libraryId)
  return (
    <FaiscaBibliotecaMapaTela
      paradas={paradas}
      libraryId={libraryId}
      href={href}
      depois={depois}
      dados={dados}
      voltar={voltar}
    />
  )
}

/** O desenho da página do mapa com os dados já em mãos (a página e a prévia). */
export function FaiscaBibliotecaMapaTela({
  paradas,
  libraryId,
  href,
  depois,
  dados,
  voltar = { href: '/bibliotecas', label: 'Voltar às bibliotecas' },
}: {
  paradas: readonly FaiscaParada[]
  libraryId: string
  href: (item: Item) => string
  depois?: ReactNode
  dados: DadosDoMapa
  voltar?: Voltar
}) {
  const [adulto, setAdulto] = useState(false)
  const situacoes = situacoesDaTrilha(paradas, dados.attempts)
  const estrelas = estrelasDasParadas(paradas, situacoes, dados.rodadas)
  const fala = falaDoMapa(paradas, situacoes)
  const trilha = faiscaTrilhaDasParadas(paradas)
  const nivel = trilha.level
  if (nivel === 'financas-intermediario' || nivel === 'financas-avancado')
    return (
      <section
        aria-label={nomeDoMapa({ perfil: trilha.perfil, level: nivel })}
        className="w-full flex-1 bg-[#e9eef5]"
      >
        <MapaDosPlanos header {...{ paradas, situacoes, estrelas, href, fala }} />
        {depois}
      </section>
    )
  const qual: QualMapa = { perfil: trilha.perfil, level: nivel }
  const explorador = qual.perfil === 'explorador'
  const nome = nomeParaCrianca(qual)
  const niveis = faiscaNiveis(dados.bibliotecas, libraryId, qual.perfil)
  const ganhas = estrelas.reduce((soma, each) => soma + each, 0)
  return (
    <section
      aria-label={nomeDoMapa(qual)}
      className="flex w-full flex-1 flex-col"
      // No Explorador o verde é só do mapa: o chão é o da plataforma.
      style={{ background: explorador ? '#e9eef6' : fundoDoMapa(qual) }}
    >
      <div
        className={cn(
          'mx-auto flex w-full flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6',
          explorador ? 'max-w-[88rem]' : 'max-w-[80rem]',
        )}
      >
        {explorador ? (
          <ExpedicaoMapaBarra
            voltar={voltar}
            titulo={nome.title}
            subtitulo={`${NOME_DA_EXPEDICAO} · ${nome.label.split(' · ')[1]}`}
            niveis={<NiveisDoMapa niveis={niveis} expedicao />}
            estrelas={ganhas}
            total={paradas.length * 3}
            fala={fala}
            onAdulto={() => setAdulto(true)}
          />
        ) : (
          <FaiscaMapaBarra
            voltar={voltar}
            niveis={niveis}
            estrelas={ganhas}
            fala={fala}
            titulo={nome.title}
            materia={materiaDoNivel(nivel)}
          />
        )}
        <FaiscaMapa
          paradas={paradas}
          situacoes={situacoes}
          estrelas={estrelas}
          href={href}
          fala={fala}
          comecar
        />
        {depois}
      </div>
      {adulto ? (
        <ExpedicaoAdulto
          subtitulo={tituloDaBiblioteca(qual)}
          paradas={paradas}
          onClose={() => setAdulto(false)}
        />
      ) : null}
    </section>
  )
}

/**
 * A trilha sem a barra (a etapa biblioteca de uma trilha da faixa, a prévia): o mapa com as
 * paradas feitas pelas tentativas dadas (cada feita com 3 estrelas).
 */
export function FaiscaTrilhaBiblioteca({
  paradas,
  attempts,
  rodadas,
  href,
}: {
  paradas: readonly FaiscaParada[]
  attempts: readonly ActivityAttemptCard[]
  rodadas?: ReadonlyMap<string, number>
  href: (item: Item) => string
}) {
  const situacoes = situacoesDaTrilha(paradas, attempts)
  return (
    <FaiscaMapa
      paradas={paradas}
      situacoes={situacoes}
      estrelas={estrelasDasParadas(paradas, situacoes, rodadas)}
      href={href}
      fala={falaDoMapa(paradas, situacoes)}
    />
  )
}
