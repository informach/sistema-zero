'use client'

import type { QuadroDoAno } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import { ZappyOuvirButton } from '../../../zappy-ouvir-button'
import { ControleDoJogo } from '../faisca-game-kit'
import { FiguraDoAno } from './ano-figuras'
import {
  CenaDoCartao,
  type PropsDoQuadro,
  QuadroBlocos,
  QuadroContas,
  QuadroGrupos,
  QuadroLatino,
  QuadroMalha,
  QuadroMedidas,
  QuadroMostra,
  QuadroOrdenar,
  QuadroPares,
  QuadroPartes,
  QuadroPesquisa,
  QuadroPintar,
  QuadroPlanta,
  QuadroProblema,
  QuadroRelogio,
  QuadroReta,
  QuadroSaco,
  QuadroSeparar,
  QuadroSobrepor,
  QuadroTabela,
} from './ano-quadros'
import { BALOO, COR, SOMBRA_BOTAO, SOMBRA_CERTO, SOMBRA_ERRADO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

export const QUADROS_DO_ANO: Readonly<{
  [T in QuadroDoAno['tipo']]: (props: PropsDoQuadro<T>) => ReactNode
}> = {
  relogio: QuadroRelogio,
  medidas: QuadroMedidas,
  blocos: QuadroBlocos,
  reta: QuadroReta,
  grupos: QuadroGrupos,
  partes: QuadroPartes,
  pintar: QuadroPintar,
  separar: QuadroSeparar,
  malha: QuadroMalha,
  ordenar: QuadroOrdenar,
  sobrepor: QuadroSobrepor,
  saco: QuadroSaco,
  pesquisa: QuadroPesquisa,
  tabela: QuadroTabela,
  pares: QuadroPares,
  latino: QuadroLatino,
  planta: QuadroPlanta,
  contas: QuadroContas,
  problema: QuadroProblema,
  mostra: QuadroMostra,
}

/**
 * O conteúdo do ano (`aula_exp_ano`): o quadro que a criança mexe e, com ele certo, as cartas da
 * pergunta. As cartas só aparecem quando o servidor diz `etapa-2` (ou de saída, na figura parada).
 */
export function AulaExpAno({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_ano'>) {
  const { quadro, cartas } = config
  const precos =
    quadro.tipo === 'separar' && cartas?.length === 3 && cartas.every((c) => /^\d+ reais$/.test(c))
  const direcoes =
    quadro.tipo === 'malha' &&
    quadro.modo === 'espelho' &&
    cartas?.length === 2 &&
    cartas.includes('para a esquerda') &&
    cartas.includes('para a direita')
  const feito = marks.has('concluida')
  const segunda =
    Boolean(cartas) &&
    mode === 'play' &&
    (quadro.tipo === 'mostra' || feito || marks.has('etapa-2') || play.resposta !== null)
  const Quadro = QUADROS_DO_ANO[quadro.tipo] as (
    props: PropsDoQuadro<QuadroDoAno['tipo']>,
  ) => ReactNode
  // No cartão parado, a figura traz os dados da pergunta; o quadro vazio diria “zero”.
  const cena = mode === 'still' ? config.cena : undefined
  if (cena && 'fileiras' in cena) return <CenaDoCartao cena={cena} />
  return (
    <div className="flex flex-col items-center gap-5" data-ano={quadro.tipo}>
      {direcoes && segunda ? (
        <div
          className="flex items-center justify-center gap-2"
          role="img"
          aria-label="Seta para a esquerda ao lado do espelho em pé"
        >
          <SetaDoEspelho />
          <span className="h-16 w-1.5 rounded-full" style={{ background: COR.rosa }} />
          <span
            aria-hidden="true"
            className="w-16 text-center"
            style={{ ...BALOO, color: COR.tinta, fontSize: 38 }}
          >
            ?
          </span>
        </div>
      ) : null}
      <Quadro
        q={quadro}
        v={cena?.valores ?? play.valores}
        travado={disabled || segunda || mode === 'still'}
        parado={segunda || mode === 'still'}
        marks={marks}
        mudar={(valores) => onPlay({ ...play, valores, resposta: null })}
        dizer={onSay}
      />
      {segunda && cartas ? (
        <div
          className="flex w-full flex-wrap items-stretch justify-center gap-3"
          role="group"
          aria-label="Respostas"
        >
          {cartas.map((texto, i) => {
            const figura =
              texto === 'trapézio'
                ? 'trapezio'
                : texto === 'paralelogramo'
                  ? 'paralelogramo'
                  : texto === 'retângulo'
                    ? 'retangulo'
                    : null
            const on = play.resposta === i
            const ruim = on && marks.has(`carta-${i}`)
            const boa = on && feito
            return (
              <ControleDoJogo
                errado={ruim}
                certo={boa}
                key={texto}
                type="button"
                aria-label={texto}
                aria-pressed={on}
                disabled={disabled}
                onClick={() => (onDecide ?? onPlay)({ ...play, resposta: i })}
                className={cn('fg-card transition active:translate-y-1', ruim && 'fg-wrong')}
                style={{
                  ...BALOO,
                  lineHeight: 1.1,
                  minWidth: precos ? 76 : 130,
                  minHeight: precos ? 67 : 84,
                  maxWidth: 280,
                  padding: precos ? '7px' : '10px 20px',
                  border: 0,
                  borderRadius: 24,
                  fontSize: figura || direcoes ? 21 : precos ? 20 : texto.length > 14 ? 24 : 34,
                  cursor: 'pointer',
                  color: COR.tinta,
                  background: boa
                    ? COR.verdeClaro
                    : ruim
                      ? COR.vermelhoClaro
                      : on
                        ? COR.amareloClaro
                        : '#fff',
                  boxShadow: boa ? SOMBRA_CERTO : ruim ? SOMBRA_ERRADO : SOMBRA_BOTAO,
                }}
              >
                {direcoes ? (
                  <span className="flex flex-col items-center">
                    <SetaDoEspelho direita={texto === 'para a direita'} />
                    {texto}
                  </span>
                ) : figura ? (
                  <span className="flex items-center justify-center gap-2 sm:flex-col">
                    <FiguraDoAno nome={figura} lado={48} />
                    {texto}
                  </span>
                ) : (
                  texto
                )}
              </ControleDoJogo>
            )
          })}
          <ZappyOuvirButton
            textos={[`${cartas.join('. ')}.`]}
            rotulo="Ouvir as respostas"
            className="min-h-14 min-w-14 self-center"
          />
        </div>
      ) : null}
    </div>
  )
}
function SetaDoEspelho({ direita = false }: Readonly<{ direita?: boolean }>) {
  return (
    <svg width="64" height="48" viewBox="0 0 64 48" aria-hidden="true">
      <path
        transform={direita ? 'translate(64 0) scale(-1 1)' : undefined}
        d="M3 24L27 3V15H60V33H27V45Z"
        fill={COR.ilha}
        stroke={COR.tinta}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </svg>
  )
}
