'use client'

import { FaiscaAdultDrawer } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-chrome'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft, ArrowRight, Calculator, Star, Users } from 'lucide-react'
import Link from 'next/link'
import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import type { FaiscaParada, Item } from '@/lib/faisca-biblioteca'
import { KidsMascot } from '../mascot'
import { COR_DO_ACAMPAMENTO } from './faisca-cores'
import type { Situacao } from './faisca-mapa'
import {
  ACAMPAMENTO_CURTO,
  type Acampamento,
  type DesenhoDaExpedicao,
  desenhoDaExpedicao,
  fundoDoMapa,
  LARGURA_DA_EXPEDICAO_LARGA,
} from './faisca-mapa-dados'

/**
 * O mapa da expedição do Explorador (canvas “Biblioteca” do Explorador Básico, 16/12/2026): a
 * estrada em serpentina pelas 32 paradas, o fundo colorido de cada acampamento com o rótulo dele,
 * cada parada com o número e o nome embaixo, o Dedé na parada de agora, o Zappy com a fala e, no mapa
 * da biblioteca, o botão que abre a parada de agora (proposta de 24/12/2026). As estrelas ganhas aparecem na borda da parada. Toda
 * parada abre (a trilha não tranca).
 */

/** O Dedé, a criança da expedição (recorte com alfa, 192 × 640). */
const DEDE = { src: '/ilustra/dede-flat.webp', largura: 192, altura: 640 }

function acampamentoDe(parada: FaiscaParada): Acampamento {
  return parada.island
}

/** A largura do mapa, medida (o desenho largo, médio ou alto depende dela). */
function useLarguraDoMapa() {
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

/** Uma medida do desenho, na largura de agora (o mapa é um container de largura). */
function medida(desenho: DesenhoDaExpedicao, px: number) {
  return `calc(${px} * 100cqw / ${desenho.largura})`
}
function porcento(valor: number, total: number) {
  return `${(valor / total) * 100}%`
}

export function ExpedicaoMapa({
  paradas,
  situacoes,
  estrelas,
  agora,
  href,
  fala,
  comecar = false,
}: {
  paradas: readonly FaiscaParada[]
  situacoes: readonly Situacao[]
  estrelas: readonly number[]
  /** A parada de agora (o Dedé fica nela); `null` quando a trilha inteira foi feita. */
  agora: number | null
  href: (item: Item) => string
  fala: string
  /** O botão que abre a parada de agora (no mapa da biblioteca; a prévia da trilha não tem). */
  comecar?: boolean
}) {
  const { caixa, largura } = useLarguraDoMapa()
  const m = (px: number) => medida(desenho, px)
  const primeira = paradas[0]
  const desenho = desenhoDaExpedicao(
    largura,
    paradas.map(acampamentoDe),
    primeira?.level ?? 'basico',
  )
  const fundo = fundoDoMapa({ perfil: 'explorador', level: primeira?.level ?? 'basico' })
  const dede = desenho.paradas[agora ?? paradas.length - 1]?.dede ?? null
  const largo = largura >= LARGURA_DA_EXPEDICAO_LARGA
  const zappy = (
    <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
      <KidsMascot
        expression={agora === null ? 'celebrating' : 'happy'}
        className="fg-float size-16 shrink-0 sm:size-20"
      />
      <BalaoDaExpedicao fala={fala} />
    </div>
  )
  return (
    <div
      className="flex flex-col rounded-[2rem]"
      style={{ background: fundo, boxShadow: '0 0 0 2px #cdd7e6, 0 8px 0 1px #b9c7dc' }}
    >
      {largo ? null : <div className="px-4 pt-4">{zappy}</div>}
      <div ref={caixa} className="w-full" style={{ containerType: 'inline-size' }}>
        <div
          className="relative w-full overflow-hidden rounded-[2rem]"
          style={{ aspectRatio: `${desenho.largura} / ${desenho.altura}` }}
        >
          <FundoDaExpedicao desenho={desenho} />
          {desenho.rotulos.map((rotulo) => {
            const cor = COR_DO_ACAMPAMENTO[rotulo.acampamento].cor
            return (
              <span
                key={rotulo.acampamento}
                className="absolute flex items-center whitespace-nowrap rounded-full bg-white font-black leading-none"
                style={{
                  left: porcento(rotulo.x, desenho.largura),
                  top: porcento(rotulo.y, desenho.altura),
                  gap: m(6),
                  padding: `${m(4)} ${m(12)} ${m(4)} ${m(6)}`,
                  fontSize: m(desenho.rotulo),
                  color: cor,
                  boxShadow: `0 0 0 ${m(2)} ${cor}`,
                }}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  style={{ width: m(desenho.rotulo + 8), height: m(desenho.rotulo + 8) }}
                >
                  <path d="M12 3L2 20h20z" fill={cor} />
                  <path d="M12 11l-3 9h6z" fill="#ffffff" />
                </svg>
                {ACAMPAMENTO_CURTO[rotulo.acampamento]}
              </span>
            )
          })}
          <ol className="m-0 list-none p-0" aria-label="Paradas da trilha">
            {paradas.map((parada, index) => (
              <ParadaDaExpedicao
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
          {dede ? (
            <img
              src={DEDE.src}
              alt=""
              aria-hidden="true"
              width={DEDE.largura}
              height={DEDE.altura}
              draggable={false}
              data-dede
              className="fg-float pointer-events-none absolute select-none"
              style={{
                left: porcento(dede.x, desenho.largura),
                top: porcento(dede.y, desenho.altura),
                height: m(desenho.dede),
                width: 'auto',
                transform: 'translate(-50%, -50%)',
              }}
            />
          ) : null}
        </div>
      </div>
      {largo || comecar ? (
        <div
          className={cn(
            'z-10 flex items-center justify-end gap-6 rounded-b-[2rem] px-4 pt-1 pb-5 lg:px-9',
            // O botão acompanha a rolagem quando o mapa é maior que a tela (acima da barra de abas).
            comecar && 'sticky bottom-24 md:bottom-0',
            // Sem o fundo, a faixa não pode tapar o toque nas paradas de trás.
            !largo && 'pointer-events-none',
          )}
          style={largo ? { background: fundo } : undefined}
        >
          {largo ? zappy : null}
          {comecar ? (
            <ComecarDaExpedicao paradas={paradas} situacoes={situacoes} agora={agora} href={href} />
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

/** O botão do mapa: abre a parada de agora (a primeira, quando a expedição já foi toda feita). */
function ComecarDaExpedicao({
  paradas,
  situacoes,
  agora,
  href,
}: {
  paradas: readonly FaiscaParada[]
  situacoes: readonly Situacao[]
  agora: number | null
  href: (item: Item) => string
}) {
  const parada = paradas[agora ?? 0]
  if (!parada) return null
  const rotulo =
    agora === null
      ? 'Jogar de novo'
      : situacoes[agora] === 'jogando'
        ? 'Continuar'
        : situacoes.includes('feita')
          ? 'Próxima parada'
          : 'Começar'
  return (
    <Link
      href={href(parada.item)}
      prefetch={false}
      aria-label={`${rotulo}: ${parada.item.title}`}
      className="sz-display flex min-h-16 shrink-0 items-center justify-center gap-4 rounded-[1.4rem] bg-[#0c7a55] px-7 text-2xl text-white shadow-[0_6px_0_#005639] hover:bg-[#0a6d4c] focus-visible:outline-4 focus-visible:outline-[#0f1a33] focus-visible:outline-offset-4 active:translate-y-1 active:shadow-[0_2px_0_#005639] pointer-events-auto lg:min-h-[4.5rem]"
    >
      {rotulo}
      <ArrowRight className="size-7" strokeWidth={3} aria-hidden />
    </Link>
  )
}

function FundoDaExpedicao({ desenho }: { desenho: DesenhoDaExpedicao }) {
  // A estrada acompanha o tamanho da parada (22 de 72 no canvas).
  const estrada = (desenho.parada * 22) / 72
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${desenho.largura} ${desenho.altura}`}
      className="absolute inset-0 size-full"
    >
      {desenho.zonas.map((zona) => (
        <rect
          key={`${zona.acampamento}-${zona.y}`}
          x={zona.x}
          y={zona.y}
          width={zona.largura}
          height={zona.altura}
          rx={44}
          fill={COR_DO_ACAMPAMENTO[zona.acampamento].clara}
        />
      ))}
      <path
        d={desenho.caminho}
        stroke="#c9a978"
        strokeWidth={estrada}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={desenho.caminho}
        stroke="#ffffff"
        strokeWidth={estrada / 4.4}
        strokeDasharray={`2 ${(estrada * 16) / 22}`}
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

function ParadaDaExpedicao({
  parada,
  desenho,
  ponto,
  situacao,
  estrelas,
  atual,
  href,
}: {
  parada: FaiscaParada
  desenho: DesenhoDaExpedicao
  ponto: { x: number; y: number }
  situacao: Situacao
  estrelas: number
  atual: boolean
  href: string
}) {
  const cor = COR_DO_ACAMPAMENTO[acampamentoDe(parada)]
  const lado = desenho.parada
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
          className="fg-pulso pointer-events-none absolute rounded-full"
          style={{ inset: m(-11), border: `${m(5)} solid #ffc02e` }}
        />
      ) : null}
      <Link
        href={href}
        prefetch={false}
        aria-label={rotulo}
        title={parada.item.title}
        aria-current={atual ? 'step' : undefined}
        className="fg-parada sz-display relative grid size-full place-items-center rounded-full text-white leading-none focus-visible:outline-4 focus-visible:outline-[#0f1a33] focus-visible:outline-offset-4"
        style={
          {
            background: cor.cor,
            fontSize: m((lado * 30) / 72),
            // A de agora tem o anel amarelo (parado também para quem pede menos movimento).
            boxShadow: `0 0 0 ${m(5)} ${atual ? '#ffc02e' : '#ffffff'}, 0 ${m(9)} 0 ${m(5)} rgba(15,26,51,.18)`,
          } as CSSProperties
        }
      >
        <span aria-hidden="true">{String(parada.number).padStart(2, '0')}</span>
        {estrelas > 0 ? (
          <span
            aria-hidden="true"
            className="absolute left-1/2 flex -translate-x-1/2 rounded-full bg-white"
            style={{
              bottom: m(-12),
              gap: m(1),
              padding: `${m(2)} ${m(5)}`,
              boxShadow: `0 0 0 ${m(2)} ${cor.linha}`,
            }}
          >
            {[0, 1, 2].map((k) => (
              <Star
                key={k}
                strokeWidth={1.6}
                style={{
                  width: m(15),
                  height: m(15),
                  fill: k < estrelas ? '#ffc02e' : '#ffffff',
                  color: k < estrelas ? '#b98100' : '#9fb3c8',
                }}
              />
            ))}
          </span>
        ) : null}
      </Link>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-center font-extrabold text-[#0f1a33]"
        style={{
          top: `calc(100% + ${m(14)})`,
          width: m(desenho.nome),
          fontSize: m(desenho.letra),
          lineHeight: 1.15,
          // Um contorno claro: o nome continua legível quando a estrada passa por baixo.
          textShadow: '0 0 3px #ffffff, 0 0 3px #ffffff, 0 0 2px #ffffff',
        }}
      >
        {parada.item.title}
      </span>
    </li>
  )
}

function BalaoDaExpedicao({ fala }: { fala: string }) {
  return (
    <p
      className="sz-display m-0 min-w-0 max-w-[36rem] rounded-3xl bg-white px-5 py-3 text-[#0f1a33] text-xl leading-[1.12]"
      style={{ boxShadow: '0 0 0 2px #d6deea, 0 5px 0 2px #b9c6d9' }}
    >
      {fala}
    </p>
  )
}

/**
 * O alto do mapa da expedição, igual ao da Vila das Moedas (proposta de 24/12/2026): voltar, o
 * cartão verde com o nome do lugar, as estrelas de todas as paradas, "Para o adulto" e o Ouvir. Com
 * mais de um nível, o seletor fica na linha de baixo.
 */
export function ExpedicaoMapaBarra({
  voltar,
  titulo,
  subtitulo,
  niveis,
  estrelas,
  total,
  fala,
  onAdulto,
}: {
  voltar: Readonly<{ href: string; label: string }>
  /** O nome do lugar (“Expedição dos Números”). */
  titulo: string
  /** O nome da biblioteca (“Matemática · Explorador · Básico”). */
  subtitulo: string
  niveis: ReactNode
  estrelas: number
  total: number
  fala: string
  onAdulto: () => void
}) {
  const contagem = `${estrelas} de ${total} ${total === 1 ? 'estrela' : 'estrelas'}`
  return (
    <div className="flex flex-wrap items-center gap-3 text-[#0f1a33] sm:gap-4">
      <Link
        href={voltar.href}
        prefetch={false}
        aria-label={voltar.label}
        className="grid size-14 shrink-0 place-items-center rounded-[1.1rem] bg-white sm:size-[4.25rem] sm:rounded-[1.4rem]"
        style={SOMBRA}
      >
        <ArrowLeft className="size-7" strokeWidth={3} aria-hidden />
      </Link>
      <div
        className="flex min-w-0 items-center gap-3 rounded-[1.3rem] py-2 pr-6 pl-2.5 text-white max-lg:flex-1"
        style={{ background: '#0c7a55', boxShadow: '0 6px 0 #005639' }}
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-[#0c7a55] sm:size-[3.6rem]">
          <Calculator className="size-7 sm:size-10" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <h1 className="sz-display m-0 text-[1.35rem] text-white leading-none sm:text-[1.85rem]">
            {titulo}
          </h1>
          <span className="font-extrabold text-[0.8125rem] leading-tight sm:text-[1.0625rem]">
            {subtitulo}
          </span>
        </span>
      </div>
      {/* Até o tablet, o voltar e o nome ficam numa linha e o resto na de baixo. */}
      <span aria-hidden="true" className="-mb-3 h-0 basis-full sm:-mb-4 lg:hidden" />
      <span aria-hidden="true" className="flex-1 max-lg:hidden" />
      <span
        role="status"
        aria-label={contagem}
        className="flex h-14 shrink-0 items-center gap-2.5 rounded-[1.1rem] bg-white px-4 font-black text-xl sm:h-[4.25rem] sm:rounded-[1.4rem] sm:px-5"
        style={SOMBRA}
      >
        <Star className="size-7 fill-[#ffc02e] text-[#b98100]" strokeWidth={1.4} aria-hidden />
        <span aria-hidden="true">
          {estrelas} <span className="text-[#45526c] text-base">/ {total}</span>
        </span>
      </span>
      <button
        type="button"
        onClick={onAdulto}
        aria-label="Para o adulto"
        className="flex h-14 shrink-0 cursor-pointer items-center gap-2.5 rounded-[1.1rem] bg-white px-4 font-black text-lg active:translate-y-1 sm:h-[4.25rem] sm:rounded-[1.4rem] sm:px-5"
        style={SOMBRA}
      >
        <Users className="size-7" strokeWidth={2.2} aria-hidden />
        <span className="max-[1359px]:hidden">Para o adulto</span>
      </button>
      <ZappyOuvirButton
        textos={[fala]}
        rotulo="Ouvir"
        className="min-h-14 shrink-0 gap-2 !rounded-[1.1rem] !border-0 !bg-[#ffc02e] px-5 font-black !text-[#0f1a33] text-lg shadow-[0_6px_0_#b98100] hover:!bg-[#ffcb52] max-lg:ml-auto sm:min-h-[4.25rem] sm:!rounded-[1.4rem] [&>svg]:size-6"
      />
      {niveis}
    </div>
  )
}

const SOMBRA = { boxShadow: '0 6px 0 #b9c7dc' }

/** O que o adulto lê no mapa: como funciona, como acompanhar e o que cada parada treina. */
export function ExpedicaoAdulto({
  subtitulo,
  paradas,
  onClose,
}: {
  subtitulo: string
  paradas: readonly FaiscaParada[]
  onClose: () => void
}) {
  return (
    <FaiscaAdultDrawer onClose={onClose}>
      <div className="flex flex-col gap-4 text-[#33405c] text-base leading-relaxed">
        <p className="m-0 rounded-2xl bg-[#e2f4ea] p-4 text-[#0f1a33]">
          <strong>{subtitulo}.</strong> Para 7 e 8 anos. São {paradas.length} paradas, com três
          rodadas em cada uma.
        </p>
        <section aria-labelledby="expedicao-acompanhar" className="flex flex-col gap-1.5">
          <h3 id="expedicao-acompanhar" className="m-0 font-black text-[#0f1a33]">
            Como acompanhar
          </h3>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            <li>• Peça à criança que mostre o que mudou e conte como pensou.</li>
            <li>• Ela pode escolher qualquer parada. O caminho é uma sugestão de ordem.</li>
            <li>• A Dica ajuda sem dar a resposta.</li>
          </ul>
        </section>
        <section aria-labelledby="expedicao-treina" className="flex flex-col gap-2">
          <h3 id="expedicao-treina" className="m-0 font-black text-[#0f1a33]">
            O que cada parada treina
          </h3>
          {paradas.map((parada) => (
            <details
              key={parada.item.activityId}
              className="rounded-2xl bg-[#f1f5fb] px-4 py-3 open:bg-white open:shadow-[0_0_0_2px_#cdd7e6]"
            >
              <summary className="min-h-8 cursor-pointer font-extrabold text-[#0f1a33]">
                {parada.number}. {parada.item.title}
              </summary>
              {parada.skill ? <p className="m-0 mt-2 font-extrabold">{parada.skill}</p> : null}
              {parada.home ? <p className="m-0 mt-1">{parada.home}</p> : null}
            </details>
          ))}
        </section>
        <p className="m-0">
          As estrelas ficam na conta. Ao sair no meio de um jogo, ele volta na mesma rodada.
        </p>
      </div>
    </FaiscaAdultDrawer>
  )
}
