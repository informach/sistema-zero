'use client'

import type { FaiscaGamePlayOf } from '@sistemazero/core/activity-games'
import {
  aulaConPorcentoPassos,
  aulaConPorcentoPlano,
  k3PassoAtual,
} from '@sistemazero/core/activity-games/explorador/k3'
import type { ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import {
  K3_COR,
  K3Estilos,
  K3Lacuna,
  K3Linha,
  K3Rotulo,
  K3Texto,
  k3Limpo,
  useK3Teclado,
} from './k3-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula } from './kit-aulas'
import { BALOO, em } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { useX3Aviso } from './x3-comum'

/**
 * Aula 13 · Por cento de quê? (protótipo `C13-Porcento`). A barra de 100 partes (10 colunas de
 * 10%) com “100% = 200” e três lugares de coluna nova à direita. Tocar nas colunas novas aumenta
 * (tocar de novo tira); com o aumento todo, no momento 1 o teclado abre “20% de 200 = ☐☐” e
 * “200 + 40 = ☐☐☐”. “Nova barra”: a barra se redesenha inteira como os 100% do novo valor, em
 * quartos; tocar num quarto o tira. No momento 1, “25% de 240 = ☐☐” e “240 − 60 = ☐☐☐”; no 2, só
 * “o resultado = ☐☐☐”.
 */

type Props = ExploradorGameProps<'aula_con_porcento'>
type Play = FaiscaGamePlayOf<'aula_con_porcento'>

/** O canto da barra, a coluna (largura, vão, passo, altura) e a largura de um quarto (px). */
const BX = 40
const BY = 128
const CW = 52
const GAP = 6
const PIT = CW + GAP
const CH = 200
const QW = (10 * PIT - GAP) / 4
const X = (i: number) => BX + i * PIT
const COR_BASE = '#8f6ae0'
const COR_NOVA = '#2a8fd8'
const grade = (cor: string) =>
  `repeating-linear-gradient(to bottom, ${cor} 0 18px, rgba(255,255,255,.95) 18px 20px)`

export function PorcentoGame({
  config,
  play,
  disabled,
  marks,
  mode,
  onPlay,
  onDecide,
  onSay,
}: Props) {
  const tema = temaAula(config.tema)
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const base: Play = { ...play, registro: k3Limpo(play.registro, marks) }
  const passos = aulaConPorcentoPassos(config, base)
  const atual = k3PassoAtual(passos, base.registro)
  const passoAtual = passos[atual]
  const aberta = !parado && passoAtual?.tipo === 'lacuna' ? passoAtual.indice : null
  const plano = aulaConPorcentoPlano(config, atual)
  const completo = config.lacunas.length === 4
  const aumentando = atual === 0 && !parado
  const pedeNova = plano === 1 && !parado
  /** O passo “tirar um quarto” (o 5º do momento 1, o 3º do momento 2). */
  const tirando = !parado && atual === (completo ? 4 : 2)
  const n = config.aumento / 10
  const [tremeBase, acenderBase] = useX3Aviso<boolean>()
  const teclado = useK3Teclado({
    aberta,
    max: config.lacunas[aberta ?? 0] ?? 3,
    onSay,
    onPronto: (indice, valor) =>
      decide({ ...base, registro: registroCom(base.registro, indice, valor) }),
  })

  function tocarBase() {
    if (parado) return
    if (aumentando) {
      acenderBase(true)
      onSay('Essas 10 colunas já são os 100%. Aumente com as colunas novas, à direita.')
      return
    }
    if (tirando) onSay('Toque num quarto da barra para tirar.')
  }
  function tocarNova(i: number) {
    if (!aumentando) return
    const novas = i < base.novas ? i : Math.min(base.novas + 1, 3)
    const next: Play = { ...base, novas }
    if (novas >= n) {
      decide(next)
      return
    }
    onPlay(next)
    onSay(
      novas === 1 && n > 1
        ? `Uma coluna nova é 10%. E para ${config.aumento}%?`
        : 'Toque nas colunas novas, à direita da barra.',
    )
  }
  function novaBarra() {
    if (pedeNova) decide({ ...base, nova: true })
  }
  function tocarQuarto(q: number) {
    if (parado) return
    if (tirando) {
      decide({ ...base, tirado: q })
      return
    }
    if (base.tirado !== null && q !== base.tirado) onSay('25% é um quarto só. Já foi.')
  }

  const reg = base.registro
  const chaves: { x: number; w: number; txt: string; cor: string }[] = base.nova
    ? [
        {
          x: X(0),
          w: 10 * PIT - GAP,
          txt: completo ? `100% = ${reg[1] ?? ''}` : `100% = ${config.base} + ${config.aumento}%`,
          cor: '#1a6aa6',
        },
      ]
    : [
        { x: X(0), w: 10 * PIT - GAP, txt: `100% = ${config.base}`, cor: tema.deep },
        ...(base.novas
          ? [
              {
                x: X(10),
                w: base.novas * PIT - GAP,
                txt: `+${base.novas * 10}%`,
                cor: K3_COR.laranjaEscuro,
              },
            ]
          : []),
      ]

  /** As linhas do registro que aparecem agora (as contas do aumento, ou as do quarto). */
  const linha = (indice: number, ...texto: ReactNode[]) => (
    <K3Linha key={indice} left={BX} top={BY + CH + 40 + (indice % 2) * 82}>
      {texto.map((pedaco, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: os pedaços da linha são fixos
        <K3Texto key={i} cor={K3_COR.tinta}>
          {pedaco}
        </K3Texto>
      ))}
      <K3Lacuna
        teclado={teclado}
        indice={indice}
        max={config.lacunas[indice] ?? 3}
        valor={play.registro[indice]}
        marks={marks}
        aberta={aberta === indice}
        tema={tema}
      />
    </K3Linha>
  )
  const visivel = (indice: number) =>
    atual >= passos.findIndex((p) => p.tipo === 'lacuna' && p.indice === indice)
  let linhas: ReactNode[] = []
  let titulo = 'Registro'
  if (completo) {
    const depois = base.tirado !== null
    const [a, b] = depois ? [2, 3] : [0, 1]
    const textos: Record<number, string> = {
      0: `${config.aumento}% de ${config.base} =`,
      1: `${config.base} + ${reg[0] ?? ''} =`,
      2: `${config.desconto}% de ${reg[1] ?? ''} =`,
      3: `${reg[1] ?? ''} − ${reg[2] ?? ''} =`,
    }
    if (atual >= 1) linhas = [a, b].filter(visivel).map((i) => linha(i, textos[i]))
  } else if (visivel(0)) {
    titulo = 'A resposta'
    linhas = [linha(0, 'o resultado =')]
  }

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={plano}
      onPlay={onPlay}
      onDecide={onDecide}
    >
      <K3Estilos />
      {chaves.map((chave) => (
        <div
          key={chave.txt}
          aria-hidden="true"
          className="fg-k3-chega"
          style={{ ...em(chave.x, 74, chave.w, 48), zIndex: 5 }}
        >
          <span
            style={{
              ...em(0, 0, chave.w),
              ...BALOO,
              textAlign: 'center',
              whiteSpace: 'nowrap',
              fontSize: 28,
              color: chave.cor,
            }}
          >
            {chave.txt}
          </span>
          <span
            style={{
              ...em(2, 34),
              right: 2,
              height: 10,
              border: `4px solid ${chave.cor}`,
              borderBottom: 0,
              borderRadius: '8px 8px 0 0',
            }}
          />
        </div>
      ))}

      {base.nova
        ? Array.from({ length: 10 }, (_, i) => (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: as colunas são fixas
              key={`n${i}`}
              type="button"
              aria-label="Coluna da barra nova, 10%"
              disabled={parado}
              onClick={tocarBase}
              className="fg-k3-cresce border-0 p-0"
              style={{
                ...em(X(i), BY, CW, CH),
                borderRadius: 8,
                background: grade(COR_NOVA),
                boxShadow: '0 0 0 2px #1a6aa6',
                zIndex: 6,
              }}
            />
          ))
        : Array.from({ length: 13 }, (_, i) => {
            if (i < 10)
              return (
                <button
                  // biome-ignore lint/suspicious/noArrayIndexKey: as colunas são fixas
                  key={`b${i}`}
                  type="button"
                  aria-label="Coluna da barra, 10%"
                  disabled={parado}
                  onClick={tocarBase}
                  className={cn('border-0 p-0', tremeBase && 'fg-wrong')}
                  style={{
                    ...em(X(i), BY, CW, CH),
                    borderRadius: 8,
                    background: grade(COR_BASE),
                    boxShadow: `0 0 0 2px ${tema.step}`,
                    zIndex: 6,
                  }}
                />
              )
            const k = i - 10
            const on = k < base.novas
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: as colunas são fixas
                key={`x${i}`}
                type="button"
                aria-label={on ? 'Coluna nova, 10%' : 'Lugar de coluna nova'}
                disabled={parado}
                onClick={() => tocarNova(k)}
                className={cn('border-0 p-0', on && 'fg-k3-cresce')}
                style={{
                  ...em(X(i), BY, CW, CH),
                  ...BALOO,
                  borderRadius: 8,
                  fontSize: 40,
                  color: tema.edge,
                  background: on ? grade(K3_COR.laranja) : '#ffffff',
                  boxShadow: on
                    ? `0 0 0 2px ${K3_COR.laranjaEscuro}`
                    : aumentando
                      ? `inset 0 0 0 3px ${tema.edge}, 0 0 0 3px ${tema.light}`
                      : `inset 0 0 0 2px ${tema.light}`,
                  cursor: aumentando ? 'pointer' : 'default',
                  zIndex: 6,
                }}
              >
                {on || !aumentando ? '' : '+'}
              </button>
            )
          })}

      {base.nova
        ? [0, 1, 2, 3].map((q) => {
            const fora = base.tirado === q
            return (
              <button
                key={q}
                type="button"
                aria-label={fora ? 'Quarto tirado' : 'Um quarto da barra'}
                disabled={parado}
                onClick={() => tocarQuarto(q)}
                className={cn('grid place-items-center border-0 p-0', fora && 'fg-k3-chega')}
                style={{
                  ...em(Math.round(BX + q * QW + 3), BY - 6, Math.round(QW - 6), CH + 12),
                  ...BALOO,
                  borderRadius: 12,
                  fontSize: 34,
                  color: K3_COR.tinta,
                  background: fora
                    ? 'repeating-linear-gradient(45deg, rgba(238,242,247,.96) 0 10px, rgba(201,211,227,.96) 10px 20px)'
                    : tirando
                      ? 'rgba(255,255,255,.45)'
                      : 'transparent',
                  boxShadow: fora
                    ? '0 0 0 4px #5b6880'
                    : tirando
                      ? `0 0 0 4px ${K3_COR.tinta}`
                      : 'none',
                  cursor: tirando ? 'pointer' : 'default',
                  zIndex: 8,
                }}
              >
                {fora ? `−${config.desconto}%` : tirando ? `${config.desconto}%` : ''}
              </button>
            )
          })
        : null}

      <K3Rotulo
        left={X(10) - GAP - 300}
        top={BY + CH + 8}
        cor={K3_COR.cinza}
        style={{ width: 300, textAlign: 'right' }}
      >
        cada coluna: 10%
      </K3Rotulo>

      {pedeNova ? (
        <div className="fg-pop flex flex-col" style={{ ...em(856, 124, 270), gap: 12, zIndex: 7 }}>
          <span style={{ ...BALOO, fontSize: 26, lineHeight: 1.05, color: tema.deep }}>
            A base mudou.
            <br />
            Os 100% agora são o novo valor.
          </span>
          <button
            type="button"
            aria-label="Nova barra"
            onClick={novaBarra}
            className="fg-k3-brilha border-0 active:translate-y-1"
            style={{
              ...BALOO,
              height: 80,
              borderRadius: 26,
              background: tema.main,
              color: '#ffffff',
              boxShadow: `0 8px 0 ${tema.step}`,
              fontSize: 30,
              cursor: 'pointer',
            }}
          >
            Nova barra
          </button>
        </div>
      ) : null}

      {linhas.length ? (
        <>
          <K3Rotulo left={BX} top={BY + CH + 8} cor={tema.deep}>
            {titulo}
          </K3Rotulo>
          {linhas}
        </>
      ) : (
        <span
          aria-hidden="true"
          style={{
            ...em(BX, BY + CH + 52, 760),
            ...BALOO,
            fontSize: 30,
            lineHeight: 1.15,
            color: tema.deep,
            zIndex: 5,
          }}
        >
          {config.base} aumenta {config.aumento}%. Depois diminui {config.desconto}% do novo valor.
          Qual é o resultado?
        </span>
      )}
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} />
    </QuadroAula>
  )
}
