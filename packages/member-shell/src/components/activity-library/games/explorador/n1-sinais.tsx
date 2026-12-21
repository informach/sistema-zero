'use client'

import {
  invSinaisEncontro,
  invSinaisFase,
  invSinaisMmc,
  invSinaisToques,
} from '@sistemazero/core/activity-games/explorador/n1'
import type { ReactNode } from 'react'
import { QuadroAula, registroCom, type TemaAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import {
  acertouN1,
  confirmadaN1,
  indiceN1,
  LacunaN1,
  N1_BRILHA,
  N1_PULA,
  N1_TREME,
  N1Estilos,
  TecladoN1,
  useLacunaN1,
} from './n1-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Treme } from './x2-comum'

/**
 * Inventor · Aula 7 · Os sinais que coincidem (protótipo `I07-Sinais`). Duas trilhas de 0 a `ate`
 * segundos; “+12 s” marca o próximo toque do sino A e “+18 s” o do apito B (primeiro A, como o
 * plano). No momento 1 o registro pede o 3º toque de A (“A: 12, 24, ☐☐”) e os encontros brilham;
 * por fim, “primeiro encontro: ☐☐ s”.
 */

const X0 = 242
const X1 = 1100
const YA = 128
const YB = 218
const COR_A = '#e8a317'
const COR_B = '#2a9fd8'

const SINO = (
  <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6z"
      fill="#ffc02e"
      stroke="#0f1a33"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M10 18.5a2 2 0 0 0 4 0" fill="none" stroke="#0f1a33" strokeWidth="1.8" />
  </svg>
)
const APITO = (
  <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M3 10h9l7-3v4.5a5.5 5.5 0 1 1-11 1.5H3z"
      fill="#7fd1ff"
      stroke="#0f1a33"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="13.5" cy="13" r="2" fill="#0f1a33" />
    <path d="M5 7.5V10" stroke="#0f1a33" strokeWidth="1.8" />
  </svg>
)

export function InvSinaisGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_inv_sinais'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const { a, b, ate } = config
  const mmc = invSinaisMmc(config)
  const iEnc = invSinaisEncontro(config)
  const passou = disabled && play.registro[iEnc] != null
  const acertou = acertouN1(marks, play, passou)
  const fase = invSinaisFase(config, play)
  const [treme, tremer] = useX2Treme()
  const xDe = (t: number) => X0 + (t * (X1 - X0)) / ate

  const toques = invSinaisToques(config, play)
  // Com o encontro certo, as duas trilhas mostram os toques até ele, e os encontros brilham.
  const A = acertou
    ? Array.from({ length: Math.max(toques.A.length, mmc / a) }, (_, i) => (i + 1) * a)
    : toques.A
  const B = acertou
    ? Array.from({ length: Math.max(toques.B.length, mmc / b) }, (_, i) => (i + 1) * b)
    : toques.B
  const brilho = config.brilho || acertou
  const juntos = A.filter((t) => B.includes(t))

  const aberta = parado || acertou ? null : fase === 'a3' ? 0 : fase === 'enc' ? iEnc : null
  const maximos = config.multiplos ? [2, 3] : [3]
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 3)

  function maisA() {
    if (parado || acertou) return
    if (fase === 'a3') return onSay(`Primeiro complete: depois de ${2 * a}, quando A toca?`)
    const n = toques.A.length + 1
    if (n * a > ate) {
      tremer('A')
      return onSay(`A trilha vai só até ${ate} s.`)
    }
    const jogada = { ...play, A: n }
    if (invSinaisFase(config, jogada) !== fase) return decide(jogada)
    onPlay(jogada)
    onSay(`A toca aos ${n * a} s.`)
  }
  function maisB() {
    if (parado || acertou) return
    if (fase === 'A' || fase === 'a3') {
      tremer('B')
      return onSay('Siga o plano: primeiro os toques de A.')
    }
    const n = play.B + 1
    if (n * b > ate) {
      tremer('B')
      return onSay(`A trilha vai só até ${ate} s.`)
    }
    const jogada = { ...play, B: n }
    if (invSinaisFase(config, jogada) !== fase) return decide(jogada)
    onPlay(jogada)
    onSay(`B toca aos ${n * b} s.`)
  }

  const marcas = Array.from({ length: ate / config.marca + 1 }, (_, i) => i * config.marca)
  const tremeA = treme === 'A' || marks.has('trilha-a')
  const tremeB = treme === 'B' || marks.has('trilha-b')
  const okA3 = config.multiplos && confirmadaN1(play.registro, 0, marks)
  const vezEnc = fase === 'enc' || acertou
  const passo = acertou ? 2 : fase === 'enc' ? 2 : fase === 'B' ? 1 : 0
  /** Quantas caixas a lacuna mostra (crescem se a criança digitar mais algarismos). */
  const caixas = (i: number, valor: number | null | undefined) =>
    Math.max(
      2,
      teclado.alvo === `lacuna-${i}` && teclado.digitos !== ''
        ? teclado.digitos.length
        : String(valor ?? '').length,
    )
  const valorA3 = acertou ? 3 * a : play.registro[0]
  const valorEnc = acertou ? mmc : play.registro[iEnc]
  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={decide}
    >
      <N1Estilos />
      {brilho
        ? juntos.map((t) => (
            <span
              key={`j${t}`}
              aria-hidden="true"
              style={{
                ...em(xDe(t) - 32, YA - 40, 64, YB - YA + 80),
                borderRadius: 22,
                background: COR.amareloClaro,
                boxShadow: '0 0 0 3px #ffc02e',
                animation: N1_BRILHA,
                zIndex: 4,
              }}
            />
          ))
        : null}
      <Trilha
        nome="A"
        y={YA}
        cor={COR_A}
        fundo="#ffe08a"
        icone={SINO}
        rotulo={`Sino A: mais ${a} segundos`}
        texto={`+${a} s`}
        onClick={maisA}
        treme={tremeA}
        tema={tema}
        disabled={parado}
        marcas={marcas}
        toques={A}
        outros={B}
        brilho={brilho}
        xDe={xDe}
      />
      <Trilha
        nome="B"
        y={YB}
        cor={COR_B}
        fundo="#bfe6ff"
        icone={APITO}
        rotulo={`Apito B: mais ${b} segundos`}
        texto={`+${b} s`}
        onClick={maisB}
        treme={tremeB}
        tema={tema}
        disabled={parado}
        marcas={marcas}
        toques={B}
        outros={A}
        brilho={brilho}
        xDe={xDe}
      />
      {marcas.map((t) => (
        <span
          key={`n${t}`}
          aria-hidden="true"
          style={{
            ...NUNITO,
            ...em(xDe(t) - 30, YB + 30, 60),
            textAlign: 'center',
            fontSize: 16,
            color: '#5b6880',
            zIndex: 6,
          }}
        >
          {t === ate ? `${t} s` : t}
        </span>
      ))}
      <span role="status" className="sr-only">
        {`A: ${A.join(', ') || 'nenhum toque'}. B: ${B.join(', ') || 'nenhum toque'}.`}
      </span>

      {config.multiplos ? (
        <LinhaSinais top={306} texto={`A: ${a}, ${2 * a},`} caixas={caixas(0, valorA3)}>
          <LacunaN1
            teclado={teclado}
            alvo="lacuna-0"
            caixas={2}
            max={2}
            valor={valorA3}
            errada={marks.has('lacuna-0')}
            certa={acertou || okA3}
            tema={tema}
            left={0}
            top={0}
            disabled={parado || aberta !== 0}
            rotulo="Terceiro toque de A"
          />
        </LinhaSinais>
      ) : null}
      <LinhaSinais
        top={config.multiplos ? 392 : 306}
        texto="primeiro encontro:"
        cor={vezEnc ? COR.tinta : '#9aa6bb'}
        fim="s"
        caixas={caixas(iEnc, valorEnc)}
      >
        <LacunaN1
          teclado={teclado}
          alvo={`lacuna-${iEnc}`}
          caixas={2}
          max={3}
          valor={valorEnc}
          errada={marks.has(`lacuna-${iEnc}`)}
          certa={acertou}
          tema={tema}
          left={0}
          top={0}
          disabled={parado || aberta !== iEnc}
          rotulo="Primeiro encontro"
        />
      </LinhaSinais>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={280}
        escala={0.88}
      />
    </QuadroAula>
  )
}

/** Uma linha do registro: o texto, a lacuna e o fim (“s”). */
function LinhaSinais({
  top,
  texto,
  cor = COR.tinta,
  fim,
  caixas,
  children,
}: Readonly<{
  top: number
  texto: string
  cor?: string
  fim?: string
  caixas: number
  children: ReactNode
}>) {
  return (
    <div className="flex items-center" style={{ ...em(24, top), height: 72, gap: 12, zIndex: 12 }}>
      <span style={{ ...BALOO, fontSize: 36, color: cor, whiteSpace: 'nowrap' }}>{texto}</span>
      <span style={{ position: 'relative', display: 'block', height: 70, width: caixas * 60 - 6 }}>
        {children}
      </span>
      {fim ? <span style={{ ...BALOO, fontSize: 36, color: cor }}>{fim}</span> : null}
    </div>
  )
}

/** Uma trilha: o botão “+a s”, a linha, as marcas e os toques marcados. */
function Trilha({
  nome,
  y,
  cor,
  fundo,
  icone,
  rotulo,
  texto,
  onClick,
  treme,
  tema,
  disabled,
  marcas,
  toques,
  outros,
  brilho,
  xDe,
}: Readonly<{
  nome: string
  y: number
  cor: string
  fundo: string
  icone: ReactNode
  rotulo: string
  texto: string
  onClick: () => void
  treme: boolean
  tema: TemaAula
  disabled: boolean
  marcas: readonly number[]
  toques: readonly number[]
  outros: readonly number[]
  brilho: boolean
  xDe: (t: number) => number
}>) {
  return (
    <>
      <button
        type="button"
        aria-label={rotulo}
        disabled={disabled}
        onClick={onClick}
        className="flex items-center border-0 active:translate-y-1"
        style={{
          ...em(20, y - 34, 164, 68),
          ...BALOO,
          gap: 8,
          padding: '0 12px',
          borderRadius: 22,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${cor}, 0 7px 0 3px ${cor}`,
          color: tema.deep,
          fontSize: 28,
          cursor: disabled ? 'default' : 'pointer',
          animation: treme ? N1_TREME : undefined,
          zIndex: 8,
        }}
      >
        {icone}
        <span style={{ whiteSpace: 'nowrap' }}>{texto}</span>
      </button>
      <span
        aria-hidden="true"
        style={{ ...em(X0, y - 3, X1 - X0, 6), borderRadius: 3, background: cor, zIndex: 5 }}
      />
      <span
        aria-hidden="true"
        style={{
          ...BALOO,
          ...em(X0 - 50, y - 20, 30),
          textAlign: 'center',
          fontSize: 30,
          lineHeight: '40px',
          color: tema.deep,
          zIndex: 6,
        }}
      >
        {nome}
      </span>
      {marcas.map((t) => (
        <span
          key={t}
          aria-hidden="true"
          style={{ ...em(xDe(t) - 2, y - 10, 4, 20), borderRadius: 2, background: cor, zIndex: 5 }}
        />
      ))}
      {toques.map((t) => {
        const junto = brilho && outros.includes(t)
        return (
          <span
            key={t}
            aria-hidden="true"
            className="n1-anima grid place-items-center"
            style={{
              ...BALOO,
              ...em(xDe(t) - 25, y - 25, 50, 50),
              borderRadius: '50%',
              background: junto ? '#ffc02e' : fundo,
              boxShadow: junto ? '0 0 0 4px #b98100' : '0 0 0 3px #0f1a33',
              fontSize: 21,
              color: COR.tinta,
              animation: N1_PULA,
              zIndex: 7,
            }}
          >
            {t}
          </span>
        )
      })}
    </>
  )
}
