'use client'

import {
  invRestosConta,
  invRestosFala,
  invRestosMaquina,
} from '@sistemazero/core/activity-games/explorador/n1'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, type TemaAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em } from './m1-pecas'
import {
  acertouN1,
  BotaoN1,
  confirmadaN1,
  indiceN1,
  LacunaN1,
  N1_PULA,
  N1_TREME,
  N1Estilos,
  RotuloN1,
  TecladoN1,
  TextoN1,
  useLacunaN1,
} from './n1-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Treme } from './x2-comum'

/**
 * Inventor · Aula 5 · O que sobra (protótipo `I05-Restos`). Momento 1: as peças soltas, as
 * bandejas e o botão “+1 grupo de 3” (tocar numa peça solta ou na próxima bandeja também faz um
 * grupo); com menos de 3 peças, o botão mostra a sobra e abre “16 = 3 × ☐ + ☐”. Momento 2: os
 * cartões, a máquina “× 3 + 1” e o relógio de restos: as peças dão voltas e o ponteiro para no
 * resto; dois testes e a conclusão “O resto é sempre ☐”.
 */

const GX = 40
const GY = 118
const GP = 66
const PS = 56
const TX = 328
const TY = 84
const TW = 150
const TH = 100
const TG = 10
const CX = 626
const CY = 218
const CR = 112

export function InvRestosGame(props: ExploradorGameProps<'aula_inv_restos'>) {
  return props.config.momento === 1 ? <Grupos {...props} /> : <Relogio {...props} />
}

// ── Momento 1: peças, bandejas, registro ─────────────────────────────────────────────────────

function Grupos({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_inv_restos'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const d = config.divisor
  const pecas = config.pecas ?? 0
  const conta = invRestosConta(config)
  const passou = disabled && play.registro[1] != null
  const acertou = acertouN1(marks, play, passou)
  const viuSobra = play.viuSobra || acertou
  const grupos = acertou ? conta.grupos : play.grupos
  const [treme, tremer] = useX2Treme()
  const soltas = pecas - d * grupos

  const okQ = confirmadaN1(play.registro, 0, marks)
  const aberta = parado || acertou || !play.viuSobra ? null : okQ ? 1 : 0
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({ ...play, registro: registroCom(play.registro, indiceN1(alvo), numero, 2) }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, 2)

  function grupo() {
    if (parado || acertou) return
    if (play.viuSobra) return onSay('Os grupos estão prontos. Complete o registro.')
    if (soltas < d) {
      tremer('sobra')
      return decide({ ...play, viuSobra: true })
    }
    const g = play.grupos + 1
    onPlay({ ...play, grupos: g })
    onSay(invRestosFala.grupo(config, g))
  }
  function tocaPeca(i: number) {
    if (parado) return
    if (i < d * grupos) return onSay('Essa já está num grupo.')
    grupo()
  }

  const sobraTreme = treme === 'sobra' || marks.has('sobra')
  const ultima = pecas - 1
  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={viuSobra ? 2 : grupos >= conta.grupos ? 1 : 0}
      onPlay={onPlay}
      onDecide={decide}
    >
      <N1Estilos />
      <RotuloN1 left={GX} top={80} tamanho={19} cor={tema.deep}>
        {pecas} peças
      </RotuloN1>
      {Array.from({ length: conta.grupos }, (_, b) => {
        const cheia = b < grupos
        const prox = b === grupos && !viuSobra
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as bandejas são fixas
            key={b}
            type="button"
            aria-label={`Bandeja ${b + 1}, ${cheia ? `com ${d} peças` : 'vazia'}`}
            disabled={parado}
            onClick={grupo}
            className="border-0 p-0"
            style={{
              ...em(TX + b * (TW + TG), TY, TW, TH),
              borderRadius: 20,
              background: cheia ? '#ffffff' : prox ? '#fffbe9' : '#f4f7fb',
              boxShadow: cheia
                ? `0 0 0 3px ${tema.main}`
                : prox
                  ? `0 0 0 3px ${COR.amarelo}`
                  : `0 0 0 3px ${tema.edge}`,
              cursor: parado ? 'default' : 'pointer',
              zIndex: 5,
            }}
          >
            <span
              aria-hidden="true"
              className="grid place-items-center"
              style={{
                ...BALOO,
                ...em(10, 6, 30, 30),
                borderRadius: '50%',
                background: cheia ? tema.main : tema.edge,
                color: '#fff',
                fontSize: 18,
              }}
            >
              {b + 1}
            </span>
          </button>
        )
      })}
      {Array.from({ length: pecas }, (_, i) => {
        const g = Math.floor(i / d)
        const noGrupo = g < grupos
        const sobra = viuSobra && !noGrupo
        const x = noGrupo ? TX + g * (TW + TG) + 8 + (i % d) * 46 : GX + (i % 4) * GP
        const y = noGrupo ? TY + 48 : GY + Math.floor(i / 4) * GP
        const s = noGrupo ? 42 : PS
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as peças são fixas
            key={i}
            type="button"
            aria-label={noGrupo ? `Peça no grupo ${g + 1}` : sobra ? 'Peça da sobra' : 'Peça solta'}
            disabled={parado}
            onClick={() => tocaPeca(i)}
            className="n1-anima border-0 p-0"
            style={{
              ...em(x, y, s, s),
              borderRadius: '50%',
              background: sobra ? COR.amarelo : tema.main,
              boxShadow: sobra ? '0 0 0 4px #c2410c' : `0 0 0 3px ${tema.step}`,
              cursor: parado ? 'default' : 'pointer',
              transition: 'left .35s ease, top .35s ease, width .35s ease, height .35s ease',
              animation: sobra && sobraTreme ? N1_TREME : undefined,
              zIndex: 7,
            }}
          />
        )
      })}
      {viuSobra ? (
        <TextoN1
          left={GX + (ultima % 4) * GP + PS / 2 - 60}
          top={GY + Math.floor(ultima / 4) * GP + PS + 2}
          largura={120}
          tamanho={22}
          cor="#c2410c"
          style={{ textAlign: 'center', animation: N1_PULA }}
        >
          sobra
        </TextoN1>
      ) : null}
      <RotuloN1 left={GX} top={380} tamanho={20}>
        soltas: {soltas}
      </RotuloN1>
      <BotaoN1
        rotulo={`Mais um grupo de ${d}`}
        onClick={grupo}
        left={GX - 8}
        top={418}
        largura={262}
        tema={tema}
        disabled={parado}
        treme={treme === 'sobra'}
      >
        +1 grupo de {d}
      </BotaoN1>

      <RotuloN1 left={TX} top={218} cor={tema.deep}>
        Registro
      </RotuloN1>
      <TextoN1 left={TX} top={250} altura={70} tamanho={42}>
        {`${pecas} = ${d} ×`}
      </TextoN1>
      <LacunaN1
        teclado={teclado}
        alvo="lacuna-0"
        caixas={1}
        max={2}
        valor={acertou ? conta.grupos : play.registro[0]}
        errada={marks.has('lacuna-0')}
        certa={acertou || okQ}
        tema={tema}
        left={TX + 188}
        top={250}
        disabled={parado || aberta !== 0}
        rotulo="Grupos"
      />
      <TextoN1 left={TX + 254} top={250} altura={70} tamanho={42}>
        +
      </TextoN1>
      <LacunaN1
        teclado={teclado}
        alvo="lacuna-1"
        caixas={1}
        max={2}
        valor={acertou ? conta.sobra : play.registro[1]}
        errada={marks.has('lacuna-1')}
        certa={acertou}
        tema={tema}
        left={TX + 290}
        top={250}
        disabled={parado || aberta !== 1}
        rotulo="Sobra"
      />
      <RotuloN1 left={TX + 170} top={328} largura={90} tamanho={17} style={{ textAlign: 'center' }}>
        grupos
      </RotuloN1>
      <RotuloN1 left={TX + 272} top={328} largura={90} tamanho={17} style={{ textAlign: 'center' }}>
        sobra
      </RotuloN1>
      {acertou ? (
        <TextoN1
          left={TX}
          top={380}
          tamanho={30}
          cor={COR.verdeEscuro}
          style={{ animation: N1_PULA }}
        >
          {`${conta.sobra} é menor que ${d}`}
        </TextoN1>
      ) : null}
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={206}
      />
    </QuadroAula>
  )
}

// ── Momento 2: cartões, máquina, relógio de restos ──────────────────────────────────────────

const ENGRENAGEM = (
  <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.2"
    />
    <path
      d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"
      stroke="#ffffff"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
)

function Relogio({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_inv_restos'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const d = config.divisor
  const cartoes = config.cartoes ?? []
  const passou = disabled && play.registro[2] != null
  const acertou = acertouN1(marks, play, passou)
  const [treme, tremer] = useX2Treme()
  /** A volta do ponteiro, só da tela: as peças que já passaram (`conta`) até o total. */
  const [giro, setGiro] = useState<{ total: number; conta: number } | null>(null)
  const girando = giro !== null && giro.conta < giro.total

  /** A fala de quando o ponteiro para (o `onSay` mais novo, sem reiniciar a volta). */
  const dizer = useRef(onSay)
  dizer.current = onSay
  useEffect(() => {
    if (!giro) return
    if (giro.conta >= giro.total) {
      setGiro(null)
      dizer.current(invRestosFala.parou(giro.total))
      return
    }
    const passo = Math.max(45, Math.round(2400 / giro.total))
    const timer = setTimeout(
      () => setGiro((agora) => (agora ? { ...agora, conta: agora.conta + 1 } : agora)),
      giro.conta === 0 ? 400 : passo,
    )
    return () => clearTimeout(timer)
  }, [giro])

  const confirmados = play.testes.filter((_, k) => confirmadaN1(play.registro, k, marks)).length
  const pendente = play.testes.findIndex((_, k) => !confirmadaN1(play.registro, k, marks))
  const atualIdx = pendente >= 0 ? pendente : play.testes.length - 1
  const atual = atualIdx >= 0 ? (cartoes[play.testes[atualIdx] ?? 0] ?? null) : null
  const total = atual === null ? 0 : invRestosMaquina(config, atual)
  const conta = giro ? giro.conta : total
  const aberta =
    parado || acertou || girando
      ? null
      : pendente >= 0
        ? pendente
        : play.testes.length === 2
          ? 2
          : null
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({ ...play, registro: registroCom(play.registro, indiceN1(alvo), numero, 3) }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, 2)

  function cartao(i: number) {
    if (parado || acertou) return
    if (girando) return onSay('Espere o ponteiro parar.')
    const n = cartoes[i] ?? 0
    const k = play.testes.indexOf(i)
    if (k >= 0 && confirmadaN1(play.registro, k, marks)) {
      tremer(`c${i}`)
      return onSay('Esse você já testou. Escolha outro.')
    }
    if (pendente >= 0) return onSay(`Primeiro complete: ${total} deixa resto quanto?`)
    if (play.testes.length >= 2)
      return onSay('Já testou dois. Agora conclua: o resto é sempre quanto?')
    setGiro({ total: invRestosMaquina(config, n), conta: 0 })
    decide({ ...play, testes: [...play.testes, i] })
  }

  const casa = conta % d
  const parou = !girando && atual !== null
  const completas = Math.floor(conta / d)
  const resto = conta % d
  const testes = play.testes
    .map((i, k) => ({ n: cartoes[i] ?? 0, k }))
    .filter(({ k }) => acertou || confirmadaN1(play.registro, k, marks))
  const restoCerto = invRestosMaquina(config, cartoes[0] ?? 0) % d
  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={acertou ? 2 : Math.min(confirmados, 2)}
      onPlay={onPlay}
      onDecide={decide}
    >
      <N1Estilos />
      <RotuloN1 left={28} top={76} tamanho={19} cor={tema.deep}>
        {`Resto ${(cartoes[0] ?? 0) % d} por ${d}:`}
      </RotuloN1>
      {cartoes.map((n, i) => {
        const feito =
          play.testes.includes(i) &&
          (acertou || confirmadaN1(play.registro, play.testes.indexOf(i), marks))
        const agora = atual === n && !feito
        return (
          <button
            key={n}
            type="button"
            aria-label={`Cartão ${n}${feito ? ', já testado' : ''}`}
            disabled={parado}
            onClick={() => cartao(i)}
            className={cn('border-0 p-0 active:translate-y-1', treme === `c${i}` && 'fg-wrong')}
            style={{
              ...em(28 + i * 128, 106, 112, 92),
              ...BALOO,
              borderRadius: 24,
              fontSize: 50,
              background: feito ? '#eef2f7' : agora ? COR.amareloClaro : '#ffffff',
              color: feito ? '#9aa6bb' : tema.deep,
              boxShadow: agora
                ? '0 0 0 4px #ffc02e, 0 7px 0 4px #e8a317'
                : feito
                  ? '0 0 0 3px #d6deea'
                  : `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
              cursor: parado ? 'default' : 'pointer',
              zIndex: 8,
            }}
          >
            {n}
          </button>
        )
      })}
      <div
        style={{
          ...em(24, 222, 384, 118),
          borderRadius: 24,
          background: tema.main,
          boxShadow: `0 7px 0 ${tema.step}`,
          zIndex: 6,
        }}
      >
        <span
          className="flex items-center"
          style={{ ...BALOO, ...em(14, 10), gap: 8, color: '#fff', fontSize: 24 }}
        >
          {ENGRENAGEM}
          {`máquina × ${config.vezes} + ${config.mais}`}
        </span>
        <span
          role="status"
          className="grid place-items-center"
          style={{
            ...BALOO,
            position: 'absolute',
            left: 12,
            right: 12,
            bottom: 12,
            height: 54,
            borderRadius: 14,
            background: '#fff',
            fontSize: atual === null ? 24 : 34,
            color: atual === null ? '#5b6880' : COR.tinta,
          }}
        >
          {atual === null
            ? 'toque num cartão'
            : `${atual} × ${config.vezes} + ${config.mais} = ${total}`}
        </span>
      </div>
      <RotuloN1 left={28} top={360} cor={tema.deep}>
        Testes
      </RotuloN1>
      {testes.map(({ n, k }) => {
        const t = invRestosMaquina(config, n)
        return (
          <TextoN1 key={n} left={28} top={388 + k * 40} tamanho={28} style={{ animation: N1_PULA }}>
            {`${n} → ${t}: resto ${t % d}`}
          </TextoN1>
        )
      })}

      <RelogioDeRestos
        tema={tema}
        divisor={d}
        casa={atual === null ? null : casa}
        parou={parou}
        realce={parou && marks.has('ponteiro')}
        angulo={conta * (360 / d)}
      />
      <RotuloN1
        left={CX - 200}
        top={CY + 162}
        largura={400}
        tamanho={19}
        style={{ textAlign: 'center' }}
      >
        {atual === null
          ? `relógio de ${d} casas`
          : `peças: ${conta} · voltas completas: ${completas}`}
      </RotuloN1>
      <div
        aria-hidden="true"
        className="flex flex-wrap justify-center"
        style={{ ...em(CX - 200, CY + 190, 400), gap: '6px 8px', zIndex: 6 }}
      >
        {Array.from({ length: completas }, (_, v) => (
          <Volta
            // biome-ignore lint/suspicious/noArrayIndexKey: as voltas são fixas
            key={v}
            n={d}
            fundo={tema.light}
            cor={tema.main}
          />
        ))}
        {resto ? <Volta n={resto} fundo={COR.amareloClaro} cor="#c2410c" anel /> : null}
      </div>

      {aberta === 0 || aberta === 1 ? (
        <LinhaN1
          texto={`${total} deixa resto`}
          teclado={teclado}
          alvo={`lacuna-${aberta}`}
          valor={play.registro[aberta]}
          errada={marks.has(`lacuna-${aberta}`)}
          tema={tema}
          disabled={parado}
          rotulo="Resto"
        />
      ) : aberta === 2 || acertou ? (
        <LinhaN1
          texto="O resto é sempre"
          teclado={teclado}
          alvo="lacuna-2"
          valor={acertou ? restoCerto : play.registro[2]}
          errada={marks.has('lacuna-2')}
          certa={acertou}
          tema={tema}
          disabled={parado || acertou}
          rotulo="O resto é sempre"
        />
      ) : null}
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={206}
      />
    </QuadroAula>
  )
}

function LinhaN1({
  texto,
  teclado,
  alvo,
  valor,
  errada,
  certa = false,
  tema,
  disabled,
  rotulo,
}: Readonly<{
  texto: string
  teclado: ReturnType<typeof useTeclado>
  alvo: string
  valor: number | null | undefined
  errada: boolean
  certa?: boolean
  tema: TemaAula
  disabled: boolean
  rotulo: string
}>) {
  return (
    <>
      <TextoN1 left={442} top={460} altura={72} tamanho={36}>
        {texto}
      </TextoN1>
      <LacunaN1
        teclado={teclado}
        alvo={alvo}
        caixas={1}
        max={2}
        valor={valor}
        errada={errada}
        certa={certa}
        tema={tema}
        left={442 + Math.round(texto.length * 18) + 14}
        top={461}
        disabled={disabled}
        rotulo={rotulo}
      />
    </>
  )
}

function Volta({
  n,
  fundo,
  cor,
  anel = false,
}: Readonly<{ n: number; fundo: string; cor: string; anel?: boolean }>) {
  return (
    <span
      className="flex items-center"
      style={{
        height: 20,
        padding: '0 5px',
        gap: 3,
        borderRadius: 10,
        background: fundo,
        boxShadow: anel ? '0 0 0 2px #e8a317' : undefined,
      }}
    >
      {Array.from({ length: n }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: as peças de uma volta são fixas
          key={i}
          style={{ width: 9, height: 9, borderRadius: '50%', background: cor }}
        />
      ))}
    </span>
  )
}

/** O relógio de restos: as casas 0…divisor−1 em volta, o ponteiro e a casa onde ele parou. */
function RelogioDeRestos({
  tema,
  divisor,
  casa,
  parou,
  realce,
  angulo,
}: Readonly<{
  tema: TemaAula
  divisor: number
  casa: number | null
  parou: boolean
  realce: boolean
  angulo: number
}>) {
  return (
    <>
      <span
        aria-hidden="true"
        style={{
          ...em(CX - 154, CY - 154, 308, 308),
          borderRadius: '50%',
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
          zIndex: 5,
        }}
      />
      <span
        aria-hidden="true"
        style={{
          ...em(CX - 4, CY - 76, 8, 82),
          borderRadius: 4,
          background: COR.tinta,
          transformOrigin: '4px 76px',
          transform: `rotate(${angulo}deg)`,
          transition: 'transform .1s linear',
          zIndex: 6,
        }}
      />
      <span
        aria-hidden="true"
        style={{
          ...em(CX - 13, CY - 13, 26, 26),
          borderRadius: '50%',
          background: COR.tinta,
          zIndex: 6,
        }}
      />
      {Array.from({ length: divisor }, (_, i) => {
        const aqui = casa === i
        const a = (i * 2 * Math.PI) / divisor
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as casas do relógio são fixas
            key={i}
            role="img"
            aria-label={`Casa ${i}${aqui && parou ? ', o ponteiro parou aqui' : ''}`}
            className={cn('grid place-items-center', aqui && realce && 'fg-wrong')}
            style={{
              ...BALOO,
              ...em(
                Math.round(CX + CR * Math.sin(a) - 34),
                Math.round(CY - CR * Math.cos(a) - 34),
                68,
                68,
              ),
              borderRadius: '50%',
              fontSize: 38,
              background: aqui ? (parou ? COR.amarelo : COR.amareloClaro) : '#ffffff',
              color: aqui ? COR.tinta : tema.deep,
              boxShadow:
                aqui && realce
                  ? '0 0 0 6px #c2410c'
                  : aqui
                    ? '0 0 0 4px #e8a317'
                    : `0 0 0 3px ${tema.edge}`,
              zIndex: 7,
            }}
          >
            {i}
          </span>
        )
      })}
    </>
  )
}
