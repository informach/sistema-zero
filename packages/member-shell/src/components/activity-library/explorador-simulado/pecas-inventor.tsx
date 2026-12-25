'use client'

import type { CSSProperties, ReactNode } from 'react'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { OuvirQueConta } from './pecas'
import { C, IconeBandeira, IconeSair, SOMBRA_BRANCA, ZappyComFala } from './pecas-construtor'

/**
 * As peças da casca do Inventor (canvas do simulado do Inventor, 18/12/2026): a barra com
 * "Mostrar o tempo", o plano da prova com o ritmo de cada trecho, o visto verde ("conferi") e a
 * bolinha amarela ("vou verificar"), e os botões "Conferi" e "Vou verificar". O resto (cores,
 * carta, botões, figura com rabisco, teclado) vem do Construtor.
 */

/** O estado de cada questão como a criança conta (a questão em itens é uma só). */
export type EstadoDaUnidade = Readonly<{
  numero: number
  estado: 'respondida' | 'em parte' | 'pulada' | 'sem resposta' | 'certa' | 'errada' | 'adulto'
  conferi: boolean
  verificar: boolean
  atual: boolean
  /** O nome que o leitor de tela diz. */
  aria: string
}>

const icone = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round' } as const
export function IconeVisto({ tamanho = 22 }: Readonly<{ tamanho?: number }>) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...icone}
      strokeWidth="3"
      strokeLinejoin="round"
    >
      <path d="M5 12.5l4.5 4.5L19 7" />
    </svg>
  )
}
export function IconeRelogio() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...icone} strokeWidth="2.6">
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l3 2M9 2h6" />
    </svg>
  )
}
function IconeMenu() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" {...icone} strokeWidth="3">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

/** O visto verde ("conferi") ou a bolinha amarela ("vou verificar") no canto de uma questão. */
export function Selo({
  conferi,
  verificar,
  lugar,
}: Readonly<{ conferi: boolean; verificar: boolean; lugar: CSSProperties }>) {
  if (!conferi && !verificar) return null
  return (
    <span
      aria-hidden="true"
      data-selo={conferi ? 'conferi' : 'verificar'}
      className="grid place-items-center"
      style={{
        position: 'absolute',
        width: 18,
        height: 18,
        borderRadius: '50%',
        background: conferi ? C.verde : C.sol,
        color: '#fff',
        boxShadow: conferi ? 'none' : `0 2px 0 ${C.solEscuro}`,
        ...lugar,
      }}
    >
      {conferi ? <IconeVisto tamanho={12} /> : null}
    </span>
  )
}

const OUVIR_LARGO =
  'min-h-[50px] shrink-0 gap-2 !rounded-2xl !border-0 !bg-white px-[16px] font-black !text-[#1b5cf3] text-[17px] shadow-[0_0_0_2px_#d6deea,0_4px_0_2px_#b9c6d9] hover:!bg-[#f7f9fc] [&>svg]:size-6'
const OUVIR_REDONDO =
  '!size-[46px] shrink-0 !border-0 !bg-white !p-0 !text-[#1b5cf3] shadow-[0_0_0_2px_#d6deea,0_4px_0_2px_#b9c6d9] hover:!bg-[#f7f9fc] [&>svg]:size-6'

/** "Mostrar o tempo" / "12 min de 150": liga e desliga o relógio. */
export function BotaoDoTempo({
  aVista,
  texto,
  onAlternar,
  altura = 50,
  fonte = 17,
}: Readonly<{
  aVista: boolean
  texto: string
  onAlternar: () => void
  altura?: number
  fonte?: number
}>) {
  return (
    <button
      type="button"
      aria-pressed={aVista}
      onClick={onAlternar}
      className="inline-flex shrink-0 cursor-pointer items-center active:translate-y-[3px]"
      style={{
        minHeight: altura,
        border: 0,
        borderRadius: 16,
        padding: '0 14px',
        gap: 8,
        fontWeight: 900,
        fontSize: fonte,
        whiteSpace: 'nowrap',
        background: aVista ? C.sobre : '#fff',
        color: aVista ? C.acaoEscura : C.cinza,
        boxShadow: aVista ? `inset 0 0 0 2px ${C.acao}` : SOMBRA_BRANCA,
      }}
    >
      <IconeRelogio />
      {texto}
    </button>
  )
}

/** O progresso por questão (amarelo = vou verificar, azul = respondida, verde = certa). */
function Segmentos({
  estados,
  inicios,
  retrato,
}: Readonly<{
  estados: readonly EstadoDaUnidade[]
  inicios: ReadonlySet<number>
  retrato: boolean
}>) {
  return (
    <>
      {estados.map((e, i) => (
        <span
          key={e.numero}
          data-segmento={e.verificar ? 'verificar' : e.estado}
          style={{
            flex: 1,
            height: retrato ? 10 : 14,
            borderRadius: 999,
            marginLeft: i > 0 && inicios.has(i) ? (retrato ? 4 : 9) : 0,
            background:
              e.estado === 'certa'
                ? C.verde
                : e.verificar
                  ? C.sol
                  : e.estado === 'respondida'
                    ? C.acao
                    : e.estado === 'em parte'
                      ? C.sobre
                      : C.vazio,
            boxShadow: e.atual ? `0 0 0 3px ${C.tinta}` : 'none',
          }}
        />
      ))}
    </>
  )
}

/**
 * A barra branca de cima: sair, "Simulado do Inventor" e a prova, o progresso por trecho,
 * "Questão N de M", "Mostrar o tempo" e o Ouvir. No celular: sair, a prova (ou o tempo, se à
 * vista), o contador que abre o plano e o Ouvir redondo, com os segmentos embaixo.
 */
export function BarraDoInventor({
  retrato,
  titulo,
  estados,
  inicios,
  contador,
  contadorLongo,
  onPlano,
  tempo,
  ouvir,
  ouvirChave,
  onOuvir,
  onSair,
  saindo,
  faixa = 'Simulado do Inventor',
  extra,
  estreita = false,
  semPlano = false,
}: Readonly<{
  retrato: boolean
  titulo: string
  estados: readonly EstadoDaUnidade[]
  /** O nome em cima da prova (o Arquiteto usa a mesma barra). */
  faixa?: string
  /** As questões que começam um trecho (o espaço entre os segmentos). */
  inicios: ReadonlySet<number>
  contador: string | null
  contadorLongo: string
  onPlano?: () => void
  /** O relógio (null na ficha e depois de entregar). */
  tempo: Readonly<{
    aVista: boolean
    texto: string
    minutos: string | null
    onAlternar: () => void
  }> | null
  ouvir: readonly string[]
  ouvirChave: string
  onOuvir?: () => void
  onSair: () => void
  saindo: boolean
  /** Visionário: o botão da folha de consulta (antes do tempo e do Ouvir). */
  extra?: ReactNode
  /** Do Arquiteto ao Realizador, no computador estreito: só "21 de 30", sem a barra de progresso. */
  estreita?: boolean
  /** O plano ao lado está recolhido: o contador abre o plano, como no celular. */
  semPlano?: boolean
}>) {
  const botaoDoPlano = (texto: string) => (
    <button
      type="button"
      onClick={onPlano}
      disabled={!onPlano}
      aria-label={`${contadorLongo}. Ver o plano da prova`}
      className="inline-flex shrink-0 cursor-pointer items-center active:translate-y-[3px]"
      style={{
        minHeight: 44,
        border: 0,
        borderRadius: 999,
        padding: '0 12px',
        gap: 6,
        fontWeight: 900,
        fontSize: 15,
        color: C.acaoEscura,
        background: C.sobre,
      }}
    >
      {texto}
      <IconeMenu />
    </button>
  )
  const sair = (
    <button
      type="button"
      aria-label="Sair e continuar depois"
      onClick={onSair}
      disabled={saindo}
      className="grid shrink-0 cursor-pointer place-items-center disabled:opacity-60"
      style={{
        width: retrato ? 44 : 46,
        height: retrato ? 44 : 46,
        border: 0,
        borderRadius: 14,
        background: 'transparent',
        color: C.cinza,
      }}
    >
      <IconeSair />
    </button>
  )
  const botaoOuvir = (
    <OuvirQueConta key={ouvirChave} onOuvir={onOuvir}>
      <ZappyOuvirButton
        textos={ouvir}
        compacto={retrato}
        className={retrato ? OUVIR_REDONDO : OUVIR_LARGO}
      />
    </OuvirQueConta>
  )
  if (retrato)
    return (
      <div className="sticky top-0 z-10" style={{ background: C.chao }}>
        <div
          className="flex items-center"
          style={{
            height: 60,
            gap: 6,
            padding: '0 10px',
            background: '#fff',
            boxShadow: `0 2px 0 ${C.linha}`,
          }}
        >
          {sair}
          <b
            className="min-w-0 truncate"
            data-tempo-na-barra={tempo?.minutos ? '' : undefined}
            style={{ fontSize: 15, color: tempo?.minutos ? C.acaoEscura : C.tinta }}
          >
            {tempo?.minutos ?? titulo}
          </b>
          <div className="flex-1" />
          {contador ? botaoDoPlano(contador) : null}
          {extra}
          {botaoOuvir}
        </div>
        <div aria-hidden="true" className="flex" style={{ gap: 2, padding: '10px 12px 6px' }}>
          <Segmentos estados={estados} inicios={inicios} retrato />
        </div>
      </div>
    )
  return (
    <div
      className="flex items-center"
      style={{
        height: 72,
        gap: 14,
        padding: '0 20px',
        background: '#fff',
        boxShadow: `0 2px 0 ${C.linha}`,
        position: 'relative',
        zIndex: 5,
      }}
    >
      {sair}
      <div className="flex min-w-0 flex-col" style={{ gap: 1, whiteSpace: 'nowrap' }}>
        <span
          style={{
            fontWeight: 900,
            fontSize: 12,
            letterSpacing: '.08em',
            textTransform: 'uppercase',
            color: C.cinza,
          }}
        >
          {faixa}
        </span>
        <b className="truncate" style={{ fontSize: 18 }}>
          {titulo}
        </b>
      </div>
      {estreita ? (
        <div className="flex-1" />
      ) : (
        <div
          role="img"
          aria-label={contadorLongo}
          className="flex min-w-0 flex-1 items-center"
          style={{ gap: 3, padding: '0 6px' }}
        >
          <Segmentos estados={estados} inicios={inicios} retrato={false} />
        </div>
      )}
      {estreita && semPlano ? (
        botaoDoPlano(contadorLongo.replace('Questão ', ''))
      ) : (
        <span
          aria-hidden={estreita ? undefined : 'true'}
          style={{ fontWeight: 900, fontSize: 16, color: C.cinza, whiteSpace: 'nowrap' }}
        >
          {estreita ? contadorLongo.replace('Questão ', '') : contadorLongo}
        </span>
      )}
      {extra}
      {tempo ? (
        <BotaoDoTempo aVista={tempo.aVista} texto={tempo.texto} onAlternar={tempo.onAlternar} />
      ) : null}
      {botaoOuvir}
    </div>
  )
}

/** A pulada do Visionário no plano: laranja. */
const PULADA = { fundo: '#fff1dc', texto: '#8a4b00', linha: '#e08a00' } as const

/** Um trecho do plano: o nome, o ritmo (ou as questões) e as questões dele. */
export type TrechoDoPlano = Readonly<{
  nome: string
  /** "até uns 38 min" com o tempo à vista; senão "questões 1 a 5". */
  lado: string
  atual: boolean
  /** Índices em `estados`. */
  unidades: readonly number[]
}>

/**
 * O plano da prova, sempre ao lado no computador: os trechos com o ritmo, um chip por questão
 * (respondida, sem resposta, a atual, o visto verde e a bolinha amarela), a legenda e o Zappy com
 * a fala. Tocar num chip abre a questão (depois de entregar, a correção dela).
 */
export function PlanoDoInventor({
  trechos,
  estados,
  encerrada,
  fala,
  onAbrir,
  legendaConferi = 'conferi',
  comPulada = false,
}: Readonly<{
  trechos: readonly TrechoDoPlano[]
  estados: readonly EstadoDaUnidade[]
  encerrada: boolean
  fala: string
  onAbrir?: (unidade: number) => void
  /** O nome do visto verde na legenda ("conferida" no Arquiteto). */
  legendaConferi?: string
  /** Visionário: a pulada em laranja (e na legenda). */
  comPulada?: boolean
}>) {
  return (
    <aside
      aria-label="Plano da prova"
      className="flex shrink-0 flex-col"
      style={{
        width: 290,
        background: '#fff',
        boxShadow: `2px 0 0 ${C.linha}`,
        padding: 16,
        gap: 9,
      }}
    >
      <span
        style={{
          fontSize: 13,
          fontWeight: 900,
          color: C.cinza,
          textTransform: 'uppercase',
          letterSpacing: '.08em',
        }}
      >
        Plano da prova
      </span>
      {trechos.map((trecho) => (
        <div
          key={trecho.nome}
          className="flex flex-col"
          style={{
            gap: 7,
            padding: '9px 11px',
            borderRadius: 16,
            background: trecho.atual ? C.sobre : C.trechoFundo,
            boxShadow: trecho.atual ? `inset 0 0 0 2px ${C.acao}` : 'none',
          }}
        >
          <div className="flex items-baseline" style={{ gap: 8 }}>
            <span
              style={{
                fontSize: 13,
                fontWeight: 900,
                color: trecho.atual ? C.acaoEscura : C.cinza,
                textTransform: 'uppercase',
                letterSpacing: '.05em',
              }}
            >
              {trecho.nome}
            </span>
            <span className="flex-1" />
            <span data-ritmo="" style={{ fontSize: 12, fontWeight: 800, color: C.cinza }}>
              {trecho.lado}
            </span>
          </div>
          <div className="flex flex-wrap" style={{ gap: 7 }}>
            {trecho.unidades.map((u) => {
              const e = estados[u]
              if (!e) return null
              const feita = e.estado === 'respondida' || e.estado === 'em parte'
              const certa = e.estado === 'certa'
              const pulada = comPulada && e.estado === 'pulada'
              return (
                <button
                  key={e.numero}
                  type="button"
                  aria-label={e.aria}
                  aria-current={e.atual ? 'step' : undefined}
                  disabled={!onAbrir}
                  onClick={() => onAbrir?.(u)}
                  className="relative cursor-pointer active:translate-y-[3px] disabled:cursor-default"
                  style={{
                    width: 40,
                    height: 40,
                    border: 0,
                    borderRadius: 12,
                    padding: 0,
                    fontWeight: 900,
                    fontSize: 16,
                    background: certa ? C.verde : feita ? C.sobre : pulada ? PULADA.fundo : '#fff',
                    color: certa ? '#fff' : feita ? C.acaoEscura : pulada ? PULADA.texto : C.tinta,
                    boxShadow: e.atual
                      ? `0 0 0 3px ${C.tinta}`
                      : certa
                        ? `0 3px 0 ${C.verdeEscuro}`
                        : feita
                          ? `inset 0 0 0 2px ${C.acao}`
                          : pulada
                            ? `inset 0 0 0 2px ${PULADA.linha}`
                            : `inset 0 0 0 2px ${C.linha}`,
                  }}
                >
                  {e.numero}
                  {encerrada ? null : (
                    <Selo
                      conferi={e.conferi}
                      verificar={e.verificar}
                      lugar={{ right: -5, top: -6 }}
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ))}
      <div
        className="flex flex-wrap"
        style={{ gap: '5px 12px', fontSize: 13, fontWeight: 800, color: C.cinza }}
      >
        {encerrada ? (
          <>
            <Legenda cor={{ background: C.verde }} texto="acertou" />
            {estados.some((e) => e?.estado === 'em parte') ? (
              <Legenda
                cor={{ background: C.sobre, boxShadow: `inset 0 0 0 2px ${C.acao}` }}
                texto="falta a sua nota"
              />
            ) : null}
            <Legenda
              cor={{ background: '#fff', boxShadow: `inset 0 0 0 2px ${C.linha}` }}
              texto="vale treinar"
            />
          </>
        ) : (
          <>
            <Legenda
              cor={{ background: C.sobre, boxShadow: `inset 0 0 0 2px ${C.acao}` }}
              texto="respondida"
            />
            <Legenda cor={{ background: C.verde }} redonda texto={legendaConferi} />
            <Legenda cor={{ background: C.sol }} redonda texto="vou verificar" />
            {comPulada ? (
              <Legenda
                cor={{ background: PULADA.fundo, boxShadow: `inset 0 0 0 2px ${PULADA.linha}` }}
                texto="pulada"
              />
            ) : null}
            <Legenda
              cor={{ background: '#fff', boxShadow: `inset 0 0 0 2px ${C.linha}` }}
              texto="sem resposta"
            />
          </>
        )}
      </div>
      <div className="flex-1" />
      <ZappyComFala fala={fala} />
    </aside>
  )
}

function Legenda({
  cor,
  redonda,
  texto,
}: Readonly<{ cor: CSSProperties; redonda?: boolean; texto: string }>) {
  return (
    <span className="inline-flex items-center" style={{ gap: 6 }}>
      <i
        style={{
          width: 14,
          height: 14,
          borderRadius: redonda ? '50%' : 4,
          display: 'inline-block',
          ...cor,
        }}
      />
      {texto}
    </span>
  )
}

/** "Conferi" e "Vou verificar" (no celular, "Conferi" e "Verificar"), exclusivos. */
export function BotoesDeConfianca({
  retrato,
  conferi,
  verificar,
  disabled,
  onConferi,
  onVerificar,
  altura = 56,
}: Readonly<{
  retrato: boolean
  conferi: boolean
  verificar: boolean
  disabled?: boolean
  onConferi: () => void
  onVerificar: () => void
  altura?: number
}>) {
  const base: CSSProperties = {
    minHeight: altura,
    border: 0,
    borderRadius: 16,
    padding: '0 14px',
    gap: 6,
    fontWeight: 900,
    fontSize: retrato ? 15 : 17,
    whiteSpace: 'nowrap',
  }
  const botao = (
    rotulo: ReactNode,
    aria: string,
    ligado: boolean,
    onClick: () => void,
    estilo: CSSProperties,
  ) => (
    <button
      type="button"
      aria-label={aria}
      aria-pressed={ligado}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex shrink-0 cursor-pointer items-center justify-center active:translate-y-[3px] disabled:opacity-60"
      style={{ ...base, ...estilo }}
    >
      {rotulo}
    </button>
  )
  return (
    <>
      {botao(
        <>
          <IconeVisto />
          Conferi
        </>,
        'Conferi esta resposta',
        conferi,
        onConferi,
        {
          width: retrato ? 104 : undefined,
          background: conferi ? C.verde : '#fff',
          color: conferi ? '#fff' : C.verde,
          boxShadow: conferi ? `0 5px 0 ${C.verdeEscuro}` : SOMBRA_BRANCA,
        },
      )}
      {botao(
        <>
          <IconeBandeira />
          {retrato ? 'Verificar' : 'Vou verificar'}
        </>,
        'Vou verificar depois',
        verificar,
        onVerificar,
        {
          width: retrato ? 118 : undefined,
          background: verificar ? C.sol : '#fff',
          color: C.tinta,
          boxShadow: verificar ? `0 5px 0 ${C.solEscuro}` : SOMBRA_BRANCA,
        },
      )}
    </>
  )
}

const TAMANHOS_DO_ZAPPY = { 110: 'size-[110px]', 170: 'size-[170px]', 190: 'size-[190px]' } as const
/** O Zappy grande (abertura e pausa do Inventor: sem Dedé e Debinha). */
export function ZappyGrande({ tamanho }: Readonly<{ tamanho: keyof typeof TAMANHOS_DO_ZAPPY }>) {
  return <ZappyStill className={TAMANHOS_DO_ZAPPY[tamanho]} expression="happy" />
}
