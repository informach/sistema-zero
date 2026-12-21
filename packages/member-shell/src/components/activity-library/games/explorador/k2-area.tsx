'use client'

import {
  areaBorda,
  areaContas,
  areaContorno,
  areaFalaAntes,
  areaFalaTirou,
  areaMedidas,
} from '@sistemazero/core/activity-games/explorador/k2'
import { cn } from '../../../../lib/cn'
import {
  K2_APAGADO,
  K2_TINTA,
  K2Estilos,
  LacunaK2,
  RotuloK2,
  TextoK2,
  useRegistroK2,
} from './k2-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula } from './kit-aulas'
import { COR, em } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { useX3Arrasto } from './x3-comum'

/**
 * Aula 8 · Tirar um pedaço (protótipo `C08-Area`; base E11, momento 2).
 * O retângulo em malha, com o pedaço (laranja) num canto. As lacunas seguem as `contas` da config:
 * a área toda (“5 × 7 = ☐☐”), antes de tirar; o que sobra (“35 − 6 = ☐☐”, ou só “sobram ☐☐” no
 * momento 2), depois de tirar. Tirar o pedaço: arrastar para fora, tocar nele ou tocar na bandeja
 * “fora”; fica o buraco tracejado. O porquê acende no material: o número de cada linha (`linhas`),
 * o buraco que treme (`buraco`), a borda vermelha (`contorno`).
 *
 * No Inventor (`contorno: true`, aula 12): a borda da figura pintada e o contador “contorno: 24”
 * embaixo da malha. Tirar o pedaço redesenha a borda em volta do buraco (ela pisca) e o contador
 * mostra o contorno de agora (num canto, o mesmo); no erro do contorno, os dois ficam vermelhos.
 *
 * No Realizador (`mede: 'contorno'`, aula 17): o registro é do contorno, em cm (“6 + 4 + 6 + 4 =
 * ☐☐” antes de tirar o canto, “sem o canto = ☐☐” depois); o contador mostra “?” até a lacuna do
 * momento estar certa, e a borda nova pisca de novo no erro dela (`borda-nova`).
 */

/** O canto da malha (coordenadas do quadro) e a bandeja “fora”. */
const OX = 72
const OY = 124
const TRAY = { x: 576, y: 328, w: 250, h: 180 } as const
const LARANJA = '#ff8a3d'
const LARANJA_ESCURO = '#c95f17'

export function AreaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_area'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const { colunas, linhas, pedaco } = config
  const contas = areaContas(config)
  const medidas = areaMedidas(config)
  const comTotal = contas.includes('total')
  const medeContorno = config.mede === 'contorno'
  /** O quadradinho: maior no retângulo menor (como no protótipo, 60 e 52). */
  const C = linhas <= 5 ? 60 : 52
  const registro = play.registro
  const tirou = play.tirou

  const reg = useRegistroK2({
    marks,
    registro,
    algarismos: config.registro,
    disabled: parado,
    onSay,
    onDigitou: (i, valor) =>
      decide({ ...play, registro: registroCom(registro, i, valor, config.registro.length) }),
    aberta: (feita) => {
      for (const [i, conta] of contas.entries()) {
        if (conta === 'sobra' && !tirou) return null
        if (!feita(i)) return i
      }
      return null
    },
  })
  const fim = contas.indexOf('sobra')
  const antesDeTirar = fim < 0 ? contas : contas.slice(0, fim)
  const prontoTirar = antesDeTirar.every((_, i) => reg.feita(i))
  const passo = tirou ? 2 : comTotal && prontoTirar ? 1 : 0
  /** Medindo o contorno, o contador só mostra o número depois da lacuna do momento certa. */
  const contornoVisivel =
    !medeContorno || (tirou ? fim >= 0 && reg.feita(fim) : prontoTirar && antesDeTirar.length > 0)
  const contornoTexto = contornoVisivel ? String(areaContorno(config, tirou)) : '?'

  function tirar() {
    if (parado || tirou) return
    if (!prontoTirar) {
      onSay(areaFalaAntes(config))
      return
    }
    onPlay({ ...play, tirou: true })
    onSay(
      config.contorno
        ? areaFalaTirou(config)
        : comTotal
          ? `O pedaço saiu: ficou o buraco. Agora ${medidas.total} − ${medidas.pedaco}: quantos sobram?`
          : 'O pedaço saiu. Quantos quadradinhos sobram?',
    )
  }
  function tocaFora() {
    if (parado) return
    if (tirou) {
      onSay('O pedaço já está fora.')
      return
    }
    tirar()
  }

  const dentro = { x: OX + pedaco.x * C, y: OY + pedaco.y * C }
  const fora = {
    x: TRAY.x + (TRAY.w - pedaco.w * C) / 2,
    y: TRAY.y + (TRAY.h - pedaco.h * C) / 2 - 12,
  }
  const lugar = tirou ? fora : dentro
  const drag = useX3Arrasto((_item, dx, dy) => {
    if (parado || tirou) return
    const cx = lugar.x + dx + (pedaco.w * C) / 2
    const cy = lugar.y + dy + (pedaco.h * C) / 2
    if (cx > OX && cx < OX + colunas * C && cy > OY && cy < OY + linhas * C) {
      if (prontoTirar) onSay('Leve o pedaço para fora do retângulo.')
      else tirar()
      return
    }
    tirar()
  })
  const arrastando = drag.arrasto?.item === 'pedaco'
  const brilha = !tirou && !parado && prontoTirar && !arrastando

  const linhasMarcadas = marks.has('linhas')
  const contorno = marks.has('contorno')
  const buraco = marks.has('buraco')
  const bordaNova = marks.has('borda-nova')
  const w = colunas * C
  const h = linhas * C
  const texto = (conta: (typeof contas)[number]) =>
    medeContorno
      ? conta === 'total'
        ? `${colunas} + ${linhas} + ${colunas} + ${linhas} =`
        : 'sem o canto ='
      : conta === 'total'
        ? `${linhas} × ${colunas} =`
        : comTotal
          ? `${medidas.total} − ${medidas.pedaco} =`
          : 'sobram'
  /** A coluna do registro (medindo o contorno, mais à esquerda: a conta é mais longa). */
  const regX = medeContorno ? 476 : 552
  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={onDecide}
    >
      <K2Estilos />
      <svg
        aria-hidden="true"
        width="1152"
        height="552"
        viewBox="0 0 1152 552"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <rect x={OX} y={OY} width={w} height={h} fill={tema.light} />
        {Array.from({ length: colunas - 1 }, (_, i) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da malha, fixas
            key={`c${i}`}
            d={`M${OX + (i + 1) * C} ${OY}V${OY + h}`}
            stroke={tema.main}
            strokeOpacity=".45"
            strokeWidth="2"
          />
        ))}
        {Array.from({ length: linhas - 1 }, (_, j) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da malha, fixas
            key={`l${j}`}
            d={`M${OX} ${OY + (j + 1) * C}H${OX + w}`}
            stroke={tema.main}
            strokeOpacity=".45"
            strokeWidth="2"
          />
        ))}
        <text
          x={OX + w / 2}
          y={OY - 14}
          textAnchor="middle"
          fontFamily="var(--font-baloo, 'Baloo 2'), sans-serif"
          fontWeight="800"
          fontSize="34"
          fill={tema.deep}
        >
          {colunas}
        </text>
        <text
          x={OX - 30}
          y={OY + h / 2 + 12}
          textAnchor="middle"
          fontFamily="var(--font-baloo, 'Baloo 2'), sans-serif"
          fontWeight="800"
          fontSize="34"
          fill={tema.deep}
        >
          {linhas}
        </text>
      </svg>
      {config.contorno ? (
        <>
          <svg
            key={bordaNova ? 'borda-nova' : 'borda'}
            aria-hidden="true"
            width="1152"
            height="552"
            viewBox="0 0 1152 552"
            className={cn(contorno && 'fg-wrong')}
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 9,
              animation:
                (tirou && !contorno) || bordaNova ? 'k2-brilha .6s ease-in-out 3' : undefined,
            }}
          >
            <path
              d={areaBorda(config, tirou)
                .map(
                  ([x1, y1, x2, y2]) =>
                    `M${OX + x1 * C} ${OY + y1 * C}L${OX + x2 * C} ${OY + y2 * C}`,
                )
                .join('')}
              fill="none"
              stroke={contorno ? COR.vermelho : tema.main}
              strokeWidth="6"
              strokeLinecap="square"
            />
          </svg>
          <div
            role="status"
            aria-label={`Contorno: ${contornoTexto}`}
            className={cn('flex items-center', contorno && 'fg-wrong')}
            style={{
              ...em(OX, 472, undefined, 60),
              boxSizing: 'border-box',
              padding: '0 20px 0 14px',
              gap: 12,
              borderRadius: 20,
              background: '#ffffff',
              boxShadow: `0 0 0 3px ${contorno ? COR.vermelho : tema.main}`,
              zIndex: 6,
            }}
          >
            <svg width="40" height="30" viewBox="0 0 40 30" aria-hidden="true">
              <path
                d="M3 3H37V27H3Z"
                fill={tema.light}
                stroke={tema.main}
                strokeWidth="4"
                strokeLinejoin="round"
              />
            </svg>
            <span style={{ fontWeight: 900, fontSize: 20, color: tema.deep }}>contorno:</span>
            <span
              style={{
                fontFamily: "var(--font-baloo, 'Baloo 2'), sans-serif",
                fontWeight: 800,
                fontSize: 36,
                lineHeight: 1,
                color: tema.main,
              }}
            >
              {contornoTexto}
            </span>
          </div>
        </>
      ) : (
        <span
          aria-hidden="true"
          className={cn(contorno && 'fg-wrong')}
          style={{
            ...em(OX - 3, OY - 3, w + 6, h + 6),
            boxSizing: 'border-box',
            border: `6px solid ${contorno ? COR.vermelho : tema.main}`,
            borderRadius: 4,
            pointerEvents: 'none',
            zIndex: 7,
          }}
        />
      )}
      {tirou ? (
        <span
          aria-hidden="true"
          className={cn(buraco && 'fg-wrong')}
          style={{
            ...em(dentro.x, dentro.y, pedaco.w * C, pedaco.h * C),
            boxSizing: 'border-box',
            background: tema.board,
            border: `4px dashed ${COR.vermelho}`,
            zIndex: 8,
          }}
        />
      ) : null}
      <button
        type="button"
        aria-label="Fora do retângulo"
        disabled={parado}
        onClick={tocaFora}
        className="border-0 p-0"
        style={{
          ...em(TRAY.x, TRAY.y, TRAY.w, TRAY.h),
          borderRadius: 24,
          background: tema.bg,
          boxShadow: `inset 0 0 0 3px ${brilha ? '#e8a317' : tema.edge}`,
          cursor: parado ? 'default' : 'pointer',
          zIndex: 5,
        }}
      >
        <span
          className="absolute right-0 left-0 text-center"
          style={{ bottom: 8, fontWeight: 900, fontSize: 18, color: tema.deep }}
        >
          fora
        </span>
      </button>
      <button
        type="button"
        aria-label={`O pedaço de ${pedaco.w} por ${pedaco.h}. Arraste para fora ou toque nele.`}
        disabled={parado}
        {...drag.bind('pedaco', parado || tirou)}
        onClick={drag.toque(tirar)}
        className="border-0 bg-transparent p-0"
        style={{
          ...em(
            lugar.x + (arrastando ? (drag.arrasto?.dx ?? 0) : 0),
            lugar.y + (arrastando ? (drag.arrasto?.dy ?? 0) : 0),
            pedaco.w * C,
            pedaco.h * C,
          ),
          cursor: parado ? 'default' : 'grab',
          touchAction: 'none',
          transform: arrastando ? 'scale(1.06)' : undefined,
          animation: brilha ? 'k2-brilha 1.2s ease-in-out infinite' : undefined,
          zIndex: 20,
        }}
      >
        <svg
          width={pedaco.w * C}
          height={pedaco.h * C}
          viewBox={`0 0 ${pedaco.w * C} ${pedaco.h * C}`}
          aria-hidden="true"
        >
          <rect
            x="2"
            y="2"
            width={pedaco.w * C - 4}
            height={pedaco.h * C - 4}
            fill={LARANJA}
            stroke={LARANJA_ESCURO}
            strokeWidth="4"
          />
          {Array.from({ length: pedaco.w - 1 }, (_, i) => (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: as linhas do pedaço, fixas
              key={`c${i}`}
              d={`M${(i + 1) * C} 2V${pedaco.h * C - 2}`}
              stroke={LARANJA_ESCURO}
              strokeWidth="2.5"
            />
          ))}
          {Array.from({ length: pedaco.h - 1 }, (_, j) => (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: as linhas do pedaço, fixas
              key={`l${j}`}
              d={`M2 ${(j + 1) * C}H${pedaco.w * C - 2}`}
              stroke={LARANJA_ESCURO}
              strokeWidth="2.5"
            />
          ))}
        </svg>
      </button>
      {linhasMarcadas
        ? Array.from({ length: linhas }, (_, j) => (
            <TextoK2
              // biome-ignore lint/suspicious/noArrayIndexKey: o número de cada linha
              key={j}
              left={OX + w + 6}
              top={OY + j * C}
              largura={40}
              altura={C}
              alinhar="center"
              tamanho={26}
              cor={COR.amareloEscuro}
            >
              {colunas}
            </TextoK2>
          ))
        : null}

      {comTotal ? (
        <RotuloK2 left={regX} top={84} cor={tema.deep}>
          {medeContorno ? 'Registro do contorno, em cm' : 'Registro'}
        </RotuloK2>
      ) : (
        <RotuloK2 left={552} top={80} largura={280} cor={tema.deep} tamanho={20}>
          {linhas} por {colunas}, tirando um pedaço de {pedaco.w} por {pedaco.h}
        </RotuloK2>
      )}
      {contas.map((conta, i) => {
        const top = (comTotal ? 124 : 160) + i * 94
        const liberada = conta !== 'sobra' || tirou
        return (
          <div key={conta}>
            <TextoK2
              left={regX}
              top={top}
              altura={70}
              tamanho={medeContorno ? 36 : 40}
              cor={i > 0 && !reg.feita(i - 1) ? K2_APAGADO : K2_TINTA}
            >
              {texto(conta)}
            </TextoK2>
            <LacunaK2
              i={i}
              teclado={reg.teclado}
              registro={registro}
              algarismos={config.registro}
              errada={reg.errada}
              marks={marks}
              tema={tema}
              left={730}
              top={top}
              disabled={parado || !liberada}
              rotulo={`${
                medeContorno
                  ? conta === 'total'
                    ? 'O contorno'
                    : 'O contorno sem o canto'
                  : conta === 'total'
                    ? 'A área toda'
                    : 'O que sobra'
              }: ${registro[i] ?? 'vazia'}`}
            />
          </div>
        )
      })}
      <TecladoAula teclado={reg.teclado} tema={tema} disabled={parado} left={856} top={150} />
    </QuadroAula>
  )
}
