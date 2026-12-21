'use client'

import {
  conCicloBlocos,
  conCicloFigura,
  conCicloMesmo,
  conCicloMesmoPosicoes,
  conCicloRegua,
} from '@sistemazero/core/activity-games/explorador/k1'
import { SALTOS_NOMES, type SaltosFigura } from '@sistemazero/core/activity-games/explorador/x1'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useTemporizadores } from './a1-pecas'
import {
  BotaoK1,
  indiceDoAlvo,
  K1_BRILHA,
  K1Estilos,
  RotuloK1,
  TecladoK1,
  TextoK1,
  useAbreLacuna,
} from './k1-comum'
import { LacunaAula, QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Construtor · Aula 3 · A posição no ciclo (protótipo `C03-Ciclo`, base E02 momento 2). A fila das
 * posições com o bloco que se repete, o cartão da posição perguntada coberto ao longe e a régua de
 * posições. 1º: tocar no bloco (o cartão de fora volta, `fila-i`). 2º: “+1 bloco” pula um bloco na
 * régua (a tela recusa passar da posição) e “Parar aqui” para no último que cabe. 3º: o registro
 * da sobra (momento 1) e a escolha da figura, desenhada. O porquê acende o que conta: as posições
 * que sobram (`sobra`), o bloco a mais (`outro`), o último bloco (`ultimo`), o meio (`meio`).
 *
 * Opções do Realizador (desligadas por padrão): com `sobraZero` (R12), a posição fecha um bloco e
 * o registro aceita 0; com `mesmo` (R26), depois da figura certa vem o 4º passo, “Mesmo símbolo”:
 * os botões das posições de `de` a `ate` (protótipo `R26-Ciclo`); a errada treme (`mesmo-<p>`) e a
 * certa abre a figura nela também.
 */

const FIGURAS: Readonly<Record<SaltosFigura, readonly [string, string]>> = {
  estrela: [
    '#ffc02e',
    'M30 5l7.4 15 16.6 2.3-12 11.6 2.9 16.4L30 42.5l-14.9 7.8 2.9-16.4-12-11.6 16.6-2.3z',
  ],
  circulo: ['#f368a6', 'M30 8a22 22 0 1 0 0.01 0z'],
  quadrado: ['#0f9a55', 'M10 10h40v40H10z'],
}
function Figura({ figura, tamanho }: Readonly<{ figura: SaltosFigura; tamanho: number }>) {
  const [cor, d] = FIGURAS[figura]
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 60 60" aria-hidden="true">
      <path d={d} fill={cor} stroke={COR.tinta} strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}

const CW = 84
const CH = 96
const CY = 72
const RX0 = 36
const RX1 = 1116
const RY = 226
const cx = (i: number) => 46 + i * 98

export function ConCicloGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_ciclo'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const k = config.bloco.length
  const pos = config.posicao
  const N = conCicloRegua(config)
  const U = (RX1 - RX0) / N
  const RX = (p: number) => RX0 + (p - 1) * U
  const timers = useTemporizadores()
  const [ruim, setRuim] = useState(false)
  const [tremeBotao, setTremeBotao] = useState(false)

  /** O bloco marcado de onde a criança continua: o cartão de fora (errado) já saiu. */
  const base = play.marcados.filter((i) => i < k)
  const blocoPronto = config.marcado || base.length === k
  const fimB = play.blocos * k
  const quantas = config.lacunas?.length ?? 0
  const sobraCerta = play.registro[0] != null && !marks.has('lacuna-0')
  const figuraAlvo = conCicloFigura(config, pos) ?? 'estrela'
  const posMesmo = conCicloMesmo(config)
  /** O passo “Mesmo símbolo” (R26): aberto depois da figura certa. */
  const noMesmo =
    Boolean(config.mesmo) &&
    play.parou &&
    (quantas === 0 || sobraCerta) &&
    play.figura === figuraAlvo
  const achouMesmo = noMesmo && play.mesmo === posMesmo
  const escolhendo = play.parou && (quantas === 0 || sobraCerta) && !noMesmo
  const aberta = play.parou && quantas > 0 && !sobraCerta && !parado ? 0 : null
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) =>
      decide({ ...play, registro: registroCom(play.registro, indiceDoAlvo(alvo), valor, quantas) }),
  })
  useAbreLacuna(teclado, aberta, config.lacunas?.[0] ?? 1)

  function toca(i: number) {
    if (parado) return
    if (blocoPronto)
      return onSay(
        noMesmo && config.mesmo
          ? `Agora toque nos números de ${config.mesmo.de} a ${config.mesmo.ate}.`
          : play.parou
            ? 'Siga o plano: agora a sobra.'
            : 'O bloco já está marcado. Agora pule blocos.',
      )
    if (i >= k) return decide({ ...play, marcados: [...base, i] })
    if (base.includes(i)) return onSay('Esse já está no bloco.')
    const marcados = [...base, i]
    if (marcados.length === k) return decide({ ...play, marcados })
    onPlay({ ...play, marcados })
    onSay('Isso. E o que mais faz parte do bloco?')
  }
  function maisBloco() {
    if (parado) return
    if (!blocoPronto) return onSay('Primeiro toque no bloco que se repete.')
    if (play.parou) return onSay('Os blocos já estão contados. Agora a sobra.')
    const fim = (play.blocos + 1) * k
    if (fim > pos) {
      timers.limpar()
      setRuim(true)
      timers.depois(() => setRuim(false), 1800)
      return onSay(`Passou da posição ${pos}. Esse bloco não cabe inteiro.`)
    }
    const blocos = play.blocos + 1
    setRuim(false)
    if (fim === pos) return decide({ ...play, marcados: base, blocos, parou: true })
    onPlay({ ...play, marcados: base, blocos })
    onSay(`${blocos} ${blocos === 1 ? 'bloco: chega ao' : 'blocos: chegam ao'} ${fim}.`)
  }
  function parar() {
    if (parado) return
    if (!blocoPronto) return onSay('Primeiro toque no bloco que se repete.')
    if (play.parou) return
    if ((play.blocos + 1) * k <= pos) {
      timers.limpar()
      setTremeBotao(true)
      timers.depois(() => setTremeBotao(false), 600)
      return onSay(
        config.sobraZero
          ? `Ainda cabe mais um bloco inteiro até o ${pos}.`
          : `Ainda cabe mais um bloco antes do ${pos}.`,
      )
    }
    decide({ ...play, marcados: base, parou: true })
  }
  function escolher(figura: SaltosFigura) {
    if (parado) return
    if (!escolhendo)
      return onSay(
        !blocoPronto
          ? 'Primeiro toque no bloco que se repete.'
          : !play.parou
            ? 'Primeiro pule os blocos.'
            : 'Primeiro complete o registro.',
      )
    decide({ ...play, figura })
  }
  function mesmo(p: number) {
    if (parado || achouMesmo) return
    decide({ ...play, mesmo: p })
  }

  const realceSobra = marks.has('sobra')
  const realceOutro = marks.has('outro')
  const realceUltimo = marks.has('ultimo')
  const realceMeio = marks.has('meio')
  const passou = disabled && play.figura !== null
  /** A figura da posição aparece no fim, ou já no passo “Mesmo símbolo”. */
  const aberto = passou || noMesmo
  const mostraSobra = play.parou && (realceSobra || sobraCerta)
  const blocoAMais = ruim || realceOutro
  const passo = !blocoPronto ? 0 : !play.parou ? 1 : noMesmo ? 3 : 2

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
      <K1Estilos />
      {blocoPronto
        ? Array.from({ length: config.mostra / k }, (_, g) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: uma moldura por bloco da fila
              key={g}
              aria-hidden="true"
              style={{
                ...em(cx(g * k) - 6, CY - 8, k * CW + (k - 1) * 14 + 12, CH + 16),
                boxSizing: 'border-box',
                border: '5px dashed #e8a317',
                borderRadius: 24,
                background: 'rgba(255,192,46,.12)',
                animation: !config.marcado && play.blocos === 0 ? K1_BRILHA : undefined,
              }}
            />
          ))
        : null}
      {Array.from({ length: config.mostra }, (_, i) => {
        const figura = config.bloco[i % k] ?? 'estrela'
        const marcado = config.marcado ? i < k : base.includes(i)
        const meio = realceMeio && figura === 'circulo'
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as posições da fila, fixas
            key={i}
            type="button"
            aria-label={`Posição ${i + 1}: ${SALTOS_NOMES[figura]}`}
            aria-pressed={marcado}
            disabled={parado}
            onClick={() => toca(i)}
            className={cn(
              'flex flex-col items-center border-0',
              (marks.has(`fila-${i}`) || meio) && 'fg-wrong',
            )}
            style={{
              ...em(cx(i), CY, CW, CH),
              padding: '6px 0 0',
              gap: 2,
              borderRadius: 20,
              background: '#fff',
              cursor: parado ? 'default' : 'pointer',
              boxShadow: meio
                ? `0 0 0 5px ${COR.vermelho}`
                : marcado
                  ? `0 0 0 5px ${COR.amarelo}, 0 6px 0 5px #e8a317`
                  : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
              zIndex: 6,
            }}
          >
            <span style={{ ...BALOO, fontSize: 26, color: COR.cinzaTexto }}>{i + 1}</span>
            <Figura figura={figura} tamanho={58} />
          </button>
        )
      })}
      <TextoK1 left={926} top={102} largura={76} tamanho={44} cor={COR.cinzaTexto}>
        <span style={{ display: 'block', textAlign: 'center' }}>…</span>
      </TextoK1>
      <span
        role="img"
        aria-label={`Posição ${pos}: ${aberto ? SALTOS_NOMES[figuraAlvo] : 'escondida'}`}
        className="flex flex-col items-center"
        style={{
          ...em(1012, CY, CW + 8, CH),
          paddingTop: 6,
          boxSizing: 'border-box',
          gap: 2,
          borderRadius: 20,
          background: aberto ? '#fff' : tema.main,
          boxShadow: aberto
            ? `0 0 0 5px ${COR.verde}`
            : `0 0 0 4px ${COR.amarelo}, 0 6px 0 4px ${tema.step}`,
          zIndex: 6,
        }}
      >
        <span style={{ ...BALOO, fontSize: 26, color: aberto ? '#c2410c' : '#fff' }}>{pos}</span>
        {aberto ? (
          <Figura figura={figuraAlvo} tamanho={58} />
        ) : (
          <span style={{ ...BALOO, fontSize: 52, color: '#fff' }}>?</span>
        )}
      </span>
      {Array.from({ length: play.blocos }, (_, b) => {
        const x = RX(b * k + 1) + 4
        const w = k * U - 8
        const ultimo = realceUltimo && b === play.blocos - 1
        const cor = ultimo ? COR.vermelho : tema.main
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: um colchete por bloco pulado
          <span key={b} aria-hidden="true" className={ultimo ? 'fg-wrong' : undefined}>
            <span
              style={{
                ...em(x, RY - 20, w, 14),
                boxSizing: 'border-box',
                borderStyle: 'solid',
                borderWidth: '4px 4px 0',
                borderColor: cor,
                borderRadius: '8px 8px 0 0',
                zIndex: 5,
              }}
            />
            <span
              className="rounded-full"
              style={{
                ...em(x + w / 2 - 14, RY - 47, 28, 28),
                ...BALOO,
                background: cor,
                color: '#fff',
                textAlign: 'center',
                fontSize: 18,
                lineHeight: '28px',
                zIndex: 5,
              }}
            >
              {b + 1}
            </span>
          </span>
        )
      })}
      {blocoAMais ? (
        <span aria-hidden="true" className="fg-wrong">
          <span
            style={{
              ...em(RX(fimB + 1) + 4, RY - 20, Math.min(k, N - fimB) * U - 8, 14),
              boxSizing: 'border-box',
              borderStyle: 'solid',
              borderWidth: '4px 4px 0',
              borderColor: COR.vermelho,
              borderRadius: '8px 8px 0 0',
              zIndex: 5,
            }}
          />
          <span
            className="rounded-full"
            style={{
              ...em(RX(fimB + 1) + (Math.min(k, N - fimB) * U) / 2 - 14, RY - 47, 28, 28),
              ...BALOO,
              background: COR.vermelho,
              color: '#fff',
              textAlign: 'center',
              fontSize: 18,
              lineHeight: '28px',
              zIndex: 5,
            }}
          >
            !
          </span>
        </span>
      ) : null}
      {Array.from({ length: N }, (_, j) => {
        const p = j + 1
        const alvo = p === pos || (achouMesmo && p === posMesmo)
        const fecha = p <= fimB && p % k === 0
        const dentro = p <= fimB
        const sobra = mostraSobra && p > fimB && p <= pos
        const outro = realceOutro && p > fimB && p <= fimB + k
        return (
          <span
            key={p}
            aria-hidden="true"
            className={sobra && realceSobra ? 'fg-wrong' : outro ? 'fg-wrong' : undefined}
            style={{
              ...em(RX(p) + 2, RY, U - 4, 44),
              ...BALOO,
              borderRadius: 10,
              textAlign: 'center',
              fontSize: U > 40 ? 22 : 18,
              lineHeight: '44px',
              background: alvo
                ? COR.amarelo
                : sobra
                  ? '#ffe2cf'
                  : fecha
                    ? tema.main
                    : dentro
                      ? tema.light
                      : '#ffffff',
              color: alvo ? COR.tinta : fecha ? '#ffffff' : sobra ? '#c2410c' : COR.cinzaTexto,
              boxShadow: alvo
                ? '0 0 0 3px #b98100'
                : sobra
                  ? '0 0 0 3px #c2410c'
                  : outro
                    ? `0 0 0 3px ${COR.vermelho}`
                    : `0 0 0 2px ${tema.edge}`,
              zIndex: 4,
            }}
          >
            {p}
          </span>
        )
      })}
      {mostraSobra
        ? [fimB + 1, fimB + 2]
            .filter((p) => p <= pos)
            .map((p, i) => (
              <TextoK1
                key={p}
                left={RX(p) + U / 2 - 25}
                top={RY - 46}
                largura={50}
                tamanho={20}
                cor="#c2410c"
                style={{ textAlign: 'center', zIndex: 4 }}
              >
                {`${i + 1}º`}
              </TextoK1>
            ))
        : null}
      <BotaoK1
        rotulo="Pular mais 1 bloco"
        onClick={maisBloco}
        left={36}
        top={288}
        largura={210}
        altura={76}
        tamanho={34}
        tema={tema}
        disabled={parado}
        treme={tremeBotao}
      >
        +1 bloco
      </BotaoK1>
      <BotaoK1
        rotulo="Parar aqui"
        onClick={parar}
        left={266}
        top={288}
        largura={210}
        altura={76}
        tamanho={34}
        cheio={false}
        tema={tema}
        disabled={parado}
      >
        Parar aqui
      </BotaoK1>
      <span
        aria-live="polite"
        style={{ ...em(500, 300, 320), ...BALOO, fontSize: 34, color: tema.deep, zIndex: 6 }}
      >
        {blocoPronto ? `blocos: ${play.blocos}` : ''}
      </span>
      {quantas > 0 && play.parou ? (
        <>
          <RotuloK1 left={36} top={386} cor={tema.deep}>
            Registro
          </RotuloK1>
          <TextoK1 left={36} top={412} tamanho={40} altura={70}>
            {`${pos} = ${play.blocos || conCicloBlocos(config)} blocos de ${k} +`}
          </TextoK1>
          <LacunaAula
            teclado={teclado}
            alvo="lacuna-0"
            max={config.lacunas?.[0] ?? 1}
            valor={play.registro[0]}
            errada={marks.has('lacuna-0')}
            tema={tema}
            left={404}
            top={412}
            disabled={parado}
            rotulo="A sobra"
          />
        </>
      ) : null}
      {escolhendo ? (
        <>
          <TextoK1 left={616} top={388} largura={120} tamanho={30} cor={tema.deep}>
            {`na ${pos}:`}
          </TextoK1>
          {config.bloco.map((figura, j) => {
            const on = play.figura === figura
            const errada = on && marks.has(`figura-${figura}`)
            const certa = on && passou
            return (
              <button
                key={figura}
                type="button"
                aria-label={SALTOS_NOMES[figura]}
                aria-pressed={on}
                disabled={parado}
                onClick={() => escolher(figura)}
                className={cn(
                  'grid place-items-center border-0 p-0 active:translate-y-1',
                  errada && 'fg-wrong',
                )}
                style={{
                  ...em(746 + j * 132, 384, 120, 120),
                  borderRadius: 28,
                  background: certa ? COR.verdeClaro : errada ? COR.vermelhoClaro : '#fff',
                  boxShadow: certa
                    ? `0 0 0 5px ${COR.verde}, 0 8px 0 5px ${COR.verdeEscuro}`
                    : errada
                      ? `0 0 0 5px ${COR.vermelho}, 0 8px 0 5px ${COR.vermelhoEscuro}`
                      : `0 0 0 3px ${tema.edge}, 0 8px 0 3px ${tema.edge}`,
                  cursor: parado ? 'default' : 'pointer',
                  zIndex: 8,
                }}
              >
                <Figura figura={figura} tamanho={84} />
              </button>
            )
          })}
        </>
      ) : null}
      {noMesmo && config.mesmo ? (
        <>
          <TextoK1
            left={502}
            top={388}
            largura={164}
            tamanho={24}
            cor={tema.deep}
            style={{ whiteSpace: 'normal' }}
          >
            {`De ${config.mesmo.de} a ${config.mesmo.ate}, onde há ${SALTOS_NOMES[figuraAlvo]}?`}
          </TextoK1>
          {conCicloMesmoPosicoes(config).map((p, i) => {
            const certa = achouMesmo && p === posMesmo
            const errada = play.mesmo === p && marks.has(`mesmo-${p}`)
            return (
              <button
                key={p}
                type="button"
                aria-label={`Posição ${p}${certa ? `: ${SALTOS_NOMES[figuraAlvo]}` : ''}`}
                aria-pressed={play.mesmo === p}
                disabled={parado}
                onClick={() => mesmo(p)}
                className={cn(
                  'flex flex-col items-center justify-center border-0 p-0 active:translate-y-1',
                  errada && 'fg-wrong',
                )}
                style={{
                  ...em(672 + i * 96, 388, 84, 96),
                  gap: 2,
                  borderRadius: 22,
                  background: certa ? COR.verdeClaro : errada ? COR.vermelhoClaro : '#fff',
                  boxShadow: certa
                    ? `0 0 0 5px ${COR.verde}, 0 8px 0 5px ${COR.verdeEscuro}`
                    : errada
                      ? `0 0 0 5px ${COR.vermelho}, 0 8px 0 5px ${COR.vermelhoEscuro}`
                      : `0 0 0 3px ${tema.edge}, 0 8px 0 3px ${tema.edge}`,
                  cursor: parado ? 'default' : 'pointer',
                  zIndex: 8,
                }}
              >
                <span style={{ ...BALOO, fontSize: 34, lineHeight: 1, color: tema.deep }}>{p}</span>
                {certa ? <Figura figura={figuraAlvo} tamanho={40} /> : null}
              </button>
            )
          })}
        </>
      ) : null}
      <TecladoK1
        teclado={teclado}
        tema={tema}
        disabled={parado}
        left={844}
        top={276}
        escala={0.9}
      />
    </QuadroAula>
  )
}
