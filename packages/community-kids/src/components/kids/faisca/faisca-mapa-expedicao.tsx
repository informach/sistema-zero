'use client'

import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft, Star } from 'lucide-react'
import Link from 'next/link'
import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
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
} from './faisca-mapa-dados'

/**
 * O mapa da expedição do Explorador (canvas “Biblioteca” do Explorador Básico, 16/12/2026): a
 * estrada em serpentina pelas 32 paradas, o fundo colorido de cada acampamento com o rótulo dele,
 * cada parada com o número e o nome embaixo, o Dedé na parada de agora e o Zappy com a fala (no
 * largo, embaixo do mapa, como no canvas). As estrelas ganhas aparecem na borda da parada. Toda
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
}: {
  paradas: readonly FaiscaParada[]
  situacoes: readonly Situacao[]
  estrelas: readonly number[]
  /** A parada de agora (o Dedé fica nela); `null` quando a trilha inteira foi feita. */
  agora: number | null
  href: (item: Item) => string
  fala: string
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
  return (
    <div className="flex flex-col gap-4">
      {desenho.zappy ? null : (
        <div className="flex items-center gap-3">
          <KidsMascot expression="happy" className="fg-float size-16 shrink-0 sm:size-20" />
          <BalaoDaExpedicao fala={fala} />
        </div>
      )}
      <div ref={caixa} className="w-full" style={{ containerType: 'inline-size' }}>
        <div
          className="relative w-full overflow-hidden rounded-[2rem]"
          style={{ aspectRatio: `${desenho.largura} / ${desenho.altura}`, background: fundo }}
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
          {desenho.zappy ? (
            <div
              className="absolute flex items-center"
              style={{
                left: porcento(desenho.zappy.x - desenho.zappy.tamanho / 2, desenho.largura),
                top: porcento(desenho.zappy.y - desenho.zappy.tamanho / 2, desenho.altura),
                gap: m(18),
              }}
            >
              <span
                className="shrink-0"
                style={{ width: m(desenho.zappy.tamanho), height: m(desenho.zappy.tamanho) }}
              >
                <KidsMascot
                  expression={agora === null ? 'celebrating' : 'happy'}
                  className="fg-float size-full"
                />
              </span>
              <BalaoDaExpedicao
                fala={fala}
                escala={(px) => m(px)}
                largura={m(desenho.zappy.balao.largura)}
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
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
      {desenho.zappy ? (
        <g fill="#7fb77e">
          <circle cx={desenho.largura - 50} cy={desenho.altura - 110} r={22} />
          <circle cx={desenho.largura - 32} cy={desenho.altura - 88} r={16} />
          <circle cx={52} cy={204} r={20} />
          <circle cx={70} cy={222} r={14} />
        </g>
      ) : null}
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

function BalaoDaExpedicao({
  fala,
  escala,
  largura,
}: {
  fala: string
  escala?: (px: number) => string
  largura?: string
}) {
  return (
    <p
      className={
        escala
          ? 'sz-display m-0 rounded-3xl bg-white leading-[1.1]'
          : 'sz-display m-0 min-w-0 flex-1 rounded-3xl bg-white px-5 py-3 text-xl leading-[1.12]'
      }
      style={{
        boxShadow: '0 0 0 2px #d6deea, 0 5px 0 2px #b9c6d9',
        ...(escala
          ? { padding: `${escala(12)} ${escala(22)}`, fontSize: escala(23), width: largura }
          : null),
      }}
    >
      {fala}
    </p>
  )
}

/**
 * A barra do mapa da expedição (canvas): voltar, “Matemática · Básico” e o nome do curso, o nível
 * (quando a criança tem mais de um), as estrelas de todas as paradas e o Ouvir.
 */
export function ExpedicaoMapaBarra({
  voltar,
  rotulo,
  titulo,
  niveis,
  estrelas,
  total,
  fala,
}: {
  voltar: Readonly<{ href: string; label: string }>
  /** O rótulo pequeno de cima (“Matemática · Básico”). */
  rotulo: string
  /** O nome do curso (“Detetives dos números e das formas”). */
  titulo: string
  niveis: ReactNode
  estrelas: number
  total: number
  fala: string
}) {
  const sombra = { boxShadow: '0 6px 0 #9cd1b5' }
  const contagem = `${estrelas} de ${total} ${total === 1 ? 'estrela' : 'estrelas'}`
  return (
    <div className="flex flex-wrap items-center gap-3 sm:gap-4 lg:flex-nowrap">
      <Link
        href={voltar.href}
        prefetch={false}
        aria-label={voltar.label}
        className="grid size-14 shrink-0 place-items-center rounded-[1.1rem] bg-white text-[#0f1a33] sm:size-[4.25rem] sm:rounded-[1.4rem]"
        style={sombra}
      >
        <ArrowLeft className="size-7 sm:size-8" strokeWidth={3} aria-hidden />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="font-black text-[#075c3f] text-[0.8125rem] uppercase tracking-[0.06em] sm:text-[0.9375rem]">
          {rotulo}
        </span>
        <h1 className="sz-display m-0 text-[#0f1a33] text-[1.3rem] leading-none sm:text-[1.5rem] xl:text-[2rem]">
          {titulo}
        </h1>
      </div>
      {/* No celular e no tablet em pé: voltar, título e Ouvir numa linha; os níveis e as estrelas embaixo. */}
      <span aria-hidden="true" className="hidden basis-full max-lg:order-last max-lg:block" />
      {niveis}
      <span
        role="status"
        aria-label={contagem}
        className="flex h-14 shrink-0 items-center gap-2.5 rounded-[1.4rem] bg-white px-4 font-black text-[#0f1a33] text-lg max-lg:order-last sm:h-[3.75rem] sm:px-5 sm:text-[1.1875rem]"
        style={{ boxShadow: '0 0 0 2px #9cd1b5' }}
      >
        <Star className="size-7 fill-[#ffc02e] text-[#b98100]" strokeWidth={1.4} aria-hidden />
        <span aria-hidden="true">
          {estrelas} de {total}
          {/* No tablet a barra tem uma linha só: “estrelas” sai (quem lê a tela ouve tudo). */}
          <span className="lg:max-xl:hidden"> {total === 1 ? 'estrela' : 'estrelas'}</span>
        </span>
      </span>
      <ZappyOuvirButton
        textos={[fala]}
        rotulo="Ouvir o Zappy"
        className="min-h-14 shrink-0 gap-2 !rounded-[1.1rem] !border-0 !bg-[#ffc02e] px-5 font-black !text-[#0f1a33] text-xl shadow-[0_6px_0_#b98100] hover:!bg-[#ffcb52] max-xl:w-14 max-xl:px-0 sm:min-h-[4.25rem] sm:!rounded-[1.4rem] sm:max-xl:w-[4.25rem] [&>svg]:size-6 max-xl:[&>span]:sr-only"
      />
    </div>
  )
}
