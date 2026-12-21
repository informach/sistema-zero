'use client'

import {
  conDuracaoHora,
  conDuracaoPasso,
  conDuracaoTrechos,
} from '@sistemazero/core/activity-games/explorador/k1'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useTemporizadores } from './a1-pecas'
import {
  BotaoK1,
  indiceDoAlvo,
  K1_BRILHA,
  K1Estilos,
  lacunaAberta,
  RotuloK1,
  TecladoK1,
  TextoK1,
  useAbreLacuna,
} from './k1-comum'
import { LacunaAula, QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Construtor · Aula 2 · Quanto dura? (protótipo `C02-Duracao`, nova). A linha do tempo com marcas
 * a cada 10 min e as horas cheias grandes; o marcador no começo e a bandeira no fim. “+10 min” e
 * “+1 hora” andam (a tela recusa o “+1 hora” fora da hora cheia e passar da bandeira, com a fala
 * do protótipo); cada trecho andado vira um arco, com o número embaixo no momento 1. Na bandeira,
 * o registro (“40 + 60 + 10 = ☐☐☐” ou “total: ☐☐☐”) pelo teclado; o número errado acende o trecho
 * da hora (`hora`), o começo (`inicio`) ou os trechos (`trechos`).
 */

const X0 = 66
const PX = 7
const LY = 164
const X = (m: number) => X0 + m * PX
const BANDEIRA = (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 3v18" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M6 4h12l-3 4 3 4H6z" fill="#ffffff" />
  </svg>
)

export function ConDuracaoGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_duracao'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const { inicio, fim, ate } = config
  const pos = play.chegou
  const hora = (m: number) => conDuracaoHora(config, m)
  const cheia = (Math.floor(inicio / 60) + 1) * 60
  const ultima = Math.floor(fim / 60) * 60
  const chegou = pos === fim
  const timers = useTemporizadores()
  /** O pulo recusado (passou da bandeira) e o “+1 hora” fora da hora cheia, por um instante. */
  const [ruim, setRuim] = useState<number | null>(null)
  const [horaCheia, setHoraCheia] = useState<number | null>(null)
  const [treme, setTreme] = useState<10 | 60 | null>(null)
  const recusa = (botao: 10 | 60, fala: string, marca: () => void) => {
    timers.limpar()
    setTreme(botao)
    marca()
    onSay(fala)
    timers.depois(() => {
      setTreme(null)
      setRuim(null)
      setHoraCheia(null)
    }, 1600)
  }

  const quantas = config.lacunas.length
  const aberta = chegou ? lacunaAberta(play.registro, quantas, marks, parado) : null
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) =>
      decide({ ...play, registro: registroCom(play.registro, indiceDoAlvo(alvo), valor, quantas) }),
  })
  useAbreLacuna(teclado, aberta, config.lacunas[aberta ?? 0] ?? 3)

  function anda(m: 10 | 60) {
    if (parado) return
    if (chegou) return onSay('Você já chegou à bandeira. Agora complete o registro.')
    if (m === 60 && pos % 60 !== 0) {
      const proxima = (Math.floor(pos / 60) + 1) * 60
      return recusa(
        60,
        `Primeiro chegue à hora cheia. O +1 hora anda de ${hora(proxima)} para ${hora(proxima + 60)}.`,
        () => setHoraCheia(proxima),
      )
    }
    if (pos + m > fim)
      return recusa(m, `Passou das ${hora(fim)}. Volte a andar de 10 em 10.`, () =>
        setRuim(pos + m),
      )
    const agora = pos + m
    setRuim(null)
    if (agora === fim) return decide({ ...play, chegou: agora })
    onPlay({ ...play, chegou: agora })
    if (agora === cheia)
      onSay(
        config.trechos
          ? `Chegou à hora cheia: ${hora(agora)}. Foram ${agora - inicio} minutos. Agora as horas inteiras.`
          : `Chegou à hora cheia: ${hora(agora)}. Agora as horas inteiras.`,
      )
    else if (agora === ultima)
      onSay(`${hora(agora)}! Uma hora inteira: 60 minutos. Faltam só alguns minutos.`)
    else if (agora > cheia && agora < ultima && m === 10)
      onSay('Na hora cheia, o +1 hora chega lá com menos toques.')
    else onSay(`Agora são ${hora(agora)}.`)
  }

  const trechos = conDuracaoTrechos(inicio, pos)
  const realceHora = marks.has('hora')
  const realceTrechos = marks.has('trechos')
  const B = LY - 6
  const arcos = trechos.map(([a, b]) => {
    const xa = X(a)
    const xb = X(b)
    const h = b - a >= 30 ? 40 : 26
    const daHora = b - a === 60
    const quer = realceTrechos || (realceHora && daHora)
    const numero = config.trechos || (realceHora && daHora) || parado
    return { a, b, xa, xb, xm: (xa + xb) / 2, h, quer, numero }
  })
  const nums = trechos.filter(([, b]) => b % 60 === 0 || b === fim).map(([a, b]) => b - a)
  const linha = config.trechos
    ? chegou
      ? `${nums.join(' + ')} =`
      : nums.length
        ? `${nums.join(' + ')} + …`
        : '__ + __ + __'
    : 'total:'
  const horas = Array.from({ length: Math.floor(ate / 60) + 1 }, (_, k) => k * 60)
  const riscos = Array.from({ length: ate / 10 + 1 }, (_, k) => k * 10)
    .map((m) => {
      const t = m % 60 === 0 ? 16 : 9
      return `M${X(m)} ${LY - t} V${LY + t}`
    })
    .join(' ')
  const lacunaX = config.trechos ? 348 : 172

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={chegou ? 2 : conDuracaoPasso(config, pos)}
      onPlay={onPlay}
      onDecide={decide}
    >
      <K1Estilos />
      <svg
        aria-hidden="true"
        width="1152"
        height="552"
        style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 3 }}
      >
        <path
          d={`M${X0 - 24} ${LY} H${X(ate) + 20}`}
          stroke={COR.tinta}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d={riscos} stroke={COR.tinta} strokeWidth="3" strokeLinecap="round" />
        {arcos.map((arco) => (
          <path
            key={arco.a}
            d={`M${arco.xa} ${B} Q${arco.xm} ${B - 2 * arco.h} ${arco.xb} ${B}`}
            stroke={arco.quer ? '#e8a317' : tema.main}
            strokeWidth={arco.quer ? 7 : 5}
            fill="none"
            strokeLinecap="round"
          />
        ))}
        {ruim !== null ? (
          <path
            d={`M${X(pos)} ${B} Q${(X(pos) + X(ruim)) / 2} ${B - 70} ${X(ruim)} ${B}`}
            stroke={COR.vermelho}
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
            strokeDasharray="10 9"
          />
        ) : null}
      </svg>
      {horas.map((m) => (
        <TextoK1
          key={m}
          left={X(m) - 40}
          top={212}
          largura={80}
          altura={40}
          tamanho={36}
          cor={tema.deep}
          style={{ textAlign: 'center', zIndex: 4 }}
        >
          {`${config.hora + m / 60}h`}
        </TextoK1>
      ))}
      <span
        aria-hidden="true"
        style={{
          ...em(X(inicio) - 2, 74, 5, LY - 74),
          background: COR.verdeEscuro,
          borderRadius: 3,
          zIndex: 5,
        }}
      />
      <span
        role="img"
        aria-label={`Começa às ${hora(inicio)}`}
        className={cn('grid place-items-center', marks.has('inicio') && 'fg-wrong')}
        style={{
          ...em(X(inicio) - 98, 74, 96, 42),
          ...BALOO,
          borderRadius: '12px 0 0 12px',
          background: COR.verde,
          color: '#fff',
          fontSize: 26,
          zIndex: 5,
        }}
      >
        {hora(inicio)}
      </span>
      <span
        aria-hidden="true"
        style={{
          ...em(X(fim) - 2, 74, 5, LY - 74),
          background: COR.vermelhoEscuro,
          borderRadius: 3,
          zIndex: 5,
        }}
      />
      <span
        role="img"
        aria-label={`Termina às ${hora(fim)}`}
        className={cn('flex items-center justify-center', ruim !== null && 'fg-wrong')}
        style={{
          ...em(X(fim) + 2, 74, 116, 42),
          ...BALOO,
          gap: 4,
          borderRadius: '0 12px 12px 0',
          background: COR.vermelho,
          color: '#fff',
          fontSize: 26,
          zIndex: 5,
        }}
      >
        {BANDEIRA}
        {hora(fim)}
      </span>
      {arcos
        .filter((arco) => arco.numero)
        .map((arco) => (
          <span
            key={arco.a}
            aria-label={`Trecho de ${arco.b - arco.a} minutos`}
            role="img"
            className={arco.quer ? 'fg-wrong' : 'fg-pop'}
            style={{
              ...em(arco.xm - 30, B - arco.h - 40, 60, 36),
              ...BALOO,
              borderRadius: 12,
              background: arco.quer ? COR.amarelo : '#ffffff',
              color: COR.tinta,
              textAlign: 'center',
              fontSize: 27,
              lineHeight: '36px',
              zIndex: 6,
            }}
          >
            {arco.b - arco.a}
          </span>
        ))}
      {ruim !== null ? (
        <span
          aria-hidden="true"
          className="fg-wrong rounded-full"
          style={{
            ...em(X(Math.min(ruim, ate)) - 12, LY - 12, 24, 24),
            background: COR.vermelhoClaro,
            boxShadow: `0 0 0 4px ${COR.vermelho}`,
            zIndex: 6,
          }}
        />
      ) : null}
      {horaCheia !== null ? (
        <span
          aria-hidden="true"
          className="rounded-full"
          style={{
            ...em(X(horaCheia) - 26, LY - 26, 52, 52),
            boxShadow: `0 0 0 5px ${COR.amarelo}`,
            animation: K1_BRILHA,
            zIndex: 6,
          }}
        />
      ) : null}
      <span
        aria-hidden="true"
        className="rounded-full"
        style={{
          ...em(X(pos) - 13, LY - 13, 26, 26),
          background: COR.amarelo,
          boxShadow: `0 0 0 4px ${COR.tinta}`,
          transition: 'left .25s ease',
          zIndex: 7,
        }}
      />
      <span
        role="status"
        aria-label={`Agora: ${hora(pos)}`}
        style={{
          ...em(X(pos) - 43, LY + 18, 86, 34),
          ...BALOO,
          borderRadius: 10,
          background: COR.tinta,
          color: COR.amarelo,
          textAlign: 'center',
          fontSize: 24,
          lineHeight: '34px',
          transition: 'left .25s ease',
          zIndex: 7,
        }}
      >
        {hora(pos)}
      </span>
      <BotaoK1
        rotulo="Andar mais 10 minutos"
        onClick={() => anda(10)}
        left={36}
        top={288}
        largura={196}
        tema={tema}
        disabled={parado}
        treme={treme === 10}
      >
        +10 min
      </BotaoK1>
      <BotaoK1
        rotulo="Andar mais 1 hora"
        onClick={() => anda(60)}
        left={252}
        top={288}
        largura={196}
        cheio={false}
        tema={tema}
        disabled={parado}
        treme={treme === 60}
      >
        +1 hora
      </BotaoK1>
      <RotuloK1 left={470} top={292} largura={340} tamanho={19}>
        cada marca é 10 minutos;
        <br />
        uma hora tem 60 minutos
      </RotuloK1>
      <RotuloK1 left={36} top={404} cor={tema.deep}>
        {config.trechos ? 'Registro' : `Quanto dura, de ${hora(inicio)} até ${hora(fim)}?`}
      </RotuloK1>
      <TextoK1 left={36} top={434} tamanho={42} altura={70}>
        {linha}
      </TextoK1>
      {chegou ? (
        <>
          <LacunaAula
            teclado={teclado}
            alvo="lacuna-0"
            max={config.lacunas[0] ?? 3}
            valor={play.registro[0]}
            errada={marks.has('lacuna-0')}
            certa={aberta === 0 && !parado ? false : undefined}
            tema={tema}
            left={lacunaX}
            top={438}
            disabled={parado}
            rotulo="Os minutos"
          />
          <TextoK1 left={lacunaX + 192} top={450} tamanho={34} cor={COR.cinzaTexto}>
            minutos
          </TextoK1>
        </>
      ) : null}
      <TecladoK1 teclado={teclado} tema={tema} disabled={parado} left={844} top={250} />
    </QuadroAula>
  )
}
