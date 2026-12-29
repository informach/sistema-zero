'use client'

import { colunaDoGrafico, dataNoCalendario } from '@sistemazero/core/activity-games'
import { type MouseEvent, useContext, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { FormatoDoPalco } from '../formato-do-palco'
import {
  BotaoCon,
  CAIXA,
  CON_LARGURA,
  Contador,
  contar,
  ERRO,
  Numero,
  type PropsDoCon,
  Rotulo,
  troca,
} from './con-pecas'
import { BALOO, COR } from './m1-pecas'

const SERIES = ['#2563eb', '#ea580c'] as const

/** O gráfico que sai da tabela: colunas (uma ou duas séries), figuras que valem o passo, ou linha. */
export function QuadroGrafico(props: PropsDoCon<'grafico'>) {
  const { q, v, travado, parado, marks, mudar } = props
  const [ativa, escolher] = useState(0)
  const fixo = travado || parado
  // No palco da biblioteca, os botões ficam ao lado da tabela, e o gráfico é mais baixo.
  const naBiblioteca = useContext(FormatoDoPalco) !== 'aula'
  const marcas = q.max / q.passo
  const poe = (i: number, valor: number) => {
    escolher(i)
    mudar(troca(v, i, Math.max(0, Math.min(marcas, valor))))
  }
  const nome = (i: number) => colunaDoGrafico(q, i)
  return (
    <div
      className={cn(
        'flex items-center gap-3',
        naBiblioteca ? 'flex-wrap justify-center' : 'flex-col',
      )}
    >
      <TabelaDoGrafico {...props} />
      {q.desenho === 'figuras' ? (
        <div className="flex w-full flex-col gap-2 px-4 py-3" style={CAIXA}>
          <Numero tamanho={22} style={{ textAlign: 'center' }}>
            {q.titulo}
          </Numero>
          {q.categorias.map((c, i) => {
            const quantas = v[i] ?? 0
            const errado = marks.has(`barra-${i}`)
            return (
              <div
                key={c}
                role="group"
                aria-label={`${c}: ${quantas} figuras`}
                className={cn('flex items-center gap-3 px-2', errado && 'fg-wrong')}
                style={{
                  minHeight: 58,
                  borderRadius: 14,
                  background: COR.fundo3,
                  boxShadow: errado ? ERRO : undefined,
                }}
              >
                <Numero tamanho={21} style={{ width: 84 }}>
                  {c}
                </Numero>
                <span className="flex flex-1 items-center gap-1" style={{ minHeight: 44 }}>
                  {contar(quantas).map((k) => (
                    <Figura key={k} lado={42} />
                  ))}
                </span>
                {parado ? null : (
                  <Contador
                    nome={`figuras de ${c}`}
                    disabled={travado}
                    menos={quantas > 0 ? () => poe(i, quantas - 1) : null}
                    mais={quantas < marcas ? () => poe(i, quantas + 1) : null}
                    lado={48}
                  >
                    {null}
                  </Contador>
                )}
              </div>
            )
          })}
          <span className="flex items-center justify-center gap-2">
            <Figura lado={32} />
            <Rotulo tamanho={19} cor={COR.tinta}>
              = {q.passo} {q.unidade}
            </Rotulo>
          </span>
        </div>
      ) : (
        <Eixos {...props} ativa={ativa} poe={poe} nome={nome} baixo={naBiblioteca} />
      )}
      {parado || q.desenho === 'figuras' ? null : (
        <div
          className={cn('flex items-center px-4 py-1.5', naBiblioteca ? 'flex-col gap-1' : 'gap-4')}
          style={CAIXA}
        >
          <Numero tamanho={22}>{nome(ativa)}</Numero>
          <Contador
            nome={`altura de ${nome(ativa)}`}
            disabled={fixo}
            menos={(v[ativa] ?? 0) > 0 ? () => poe(ativa, (v[ativa] ?? 0) - 1) : null}
            mais={(v[ativa] ?? 0) < marcas ? () => poe(ativa, (v[ativa] ?? 0) + 1) : null}
            lado={48}
          >
            <Numero tamanho={26} style={{ width: 96, textAlign: 'center' }}>
              {(v[ativa] ?? 0) * q.passo} {q.unidade === '°C' ? '°C' : ''}
            </Numero>
          </Contador>
        </div>
      )}
    </div>
  )
}
/** A figura do gráfico de figuras: uma só para todas as linhas, com o valor escrito na legenda. */
function Figura({ lado }: Readonly<{ lado: number }>) {
  return (
    <svg width={lado} height={lado} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="42" fill="#fde047" stroke={COR.tinta} strokeWidth="6" />
      <circle cx="35" cy="42" r="6" fill={COR.tinta} />
      <circle cx="65" cy="42" r="6" fill={COR.tinta} />
      <path
        d="M30 60q20 20 40 0"
        fill="none"
        stroke={COR.tinta}
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  )
}
function TabelaDoGrafico({ q }: PropsDoCon<'grafico'>) {
  const celula = { padding: '5px 10px', textAlign: 'center' } as const
  return (
    <table
      style={{ ...BALOO, ...CAIXA, borderCollapse: 'collapse', fontSize: 20, color: COR.tinta }}
    >
      <tbody>
        <tr>
          <th scope="row" style={celula}>
            <Rotulo tamanho={17}>{q.series.length > 1 ? 'dia' : ''}</Rotulo>
          </th>
          {q.categorias.map((c) => (
            <th key={c} scope="col" style={celula}>
              {c}
            </th>
          ))}
        </tr>
        {q.series.map((s, k) => (
          <tr key={s.nome} style={{ borderTop: `2px solid ${COR.borda}` }}>
            <th scope="row" style={{ ...celula, textAlign: 'left' }}>
              <span className="inline-flex items-center gap-2">
                {q.series.length > 1 ? (
                  <span
                    aria-hidden="true"
                    style={{ width: 16, height: 16, borderRadius: 4, background: SERIES[k] }}
                  />
                ) : null}
                {s.nome}
              </span>
            </th>
            {s.valores.map((x, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: as colunas da tabela são fixas
              <td key={i} style={celula}>
                {x}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
function Eixos({
  q,
  v,
  travado,
  parado,
  marks,
  ativa,
  poe,
  nome,
  baixo,
}: PropsDoCon<'grafico'> &
  Readonly<{
    ativa: number
    poe: (i: number, valor: number) => void
    nome: (i: number) => string
    baixo: boolean
  }>) {
  const fixo = travado || parado
  const n = q.categorias.length
  const marcas = q.max / q.passo
  const largura = CON_LARGURA - 74
  const altura = (parado ? 300 : 244) - (baixo ? 50 : 0)
  const vao = largura / n
  const cada = Math.min(74, (vao - 18) / q.series.length)
  const y = (x: number) => altura - (x / marcas) * altura
  const centro = (i: number) =>
    (i % n) * vao + vao / 2 + (Math.floor(i / n) - (q.series.length - 1) / 2) * cada
  return (
    <div
      className={cn('relative', baixo && 'order-1')}
      style={{ ...CAIXA, width: CON_LARGURA, height: altura + 84 }}
    >
      <svg
        width={CON_LARGURA}
        height={altura + 84}
        viewBox={`-58 -42 ${CON_LARGURA} ${altura + 84}`}
        role="img"
        aria-label={q.titulo}
      >
        <text
          x={largura / 2}
          y={-18}
          textAnchor="middle"
          style={{ ...BALOO, fontSize: 21 }}
          fill={COR.tinta}
        >
          {q.titulo}
          {q.unidade ? ` (${q.unidade})` : ''}
        </text>
        {contar(marcas + 1).map((m) => (
          <g key={m}>
            <line
              x1={0}
              x2={largura}
              y1={y(m)}
              y2={y(m)}
              stroke={m ? '#cbd5e1' : COR.tinta}
              strokeWidth={m ? 2 : 4}
            />
            <text
              x={-10}
              y={y(m) + 6}
              textAnchor="end"
              style={{ ...BALOO, fontSize: marcas > 9 ? 16 : 18 }}
              fill={COR.tinta}
            >
              {m * q.passo}
            </text>
          </g>
        ))}
        {q.categorias.map((c, i) => (
          <text
            key={c}
            x={i * vao + vao / 2}
            y={altura + 28}
            textAnchor="middle"
            style={{ ...BALOO, fontSize: 20 }}
            fill={COR.tinta}
          >
            {c}
          </text>
        ))}
        {q.desenho === 'colunas' ? (
          v.map((x, i) => (
            <rect
              // biome-ignore lint/suspicious/noArrayIndexKey: as colunas do gráfico são fixas
              key={i}
              x={centro(i) - cada / 2 + 2}
              y={y(x)}
              width={cada - 4}
              height={altura - y(x)}
              rx={x ? 4 : 0}
              fill={SERIES[Math.floor(i / n)]}
              style={{ transition: 'y .15s, height .15s' }}
            />
          ))
        ) : (
          <>
            <polyline
              points={v.map((x, i) => `${centro(i)},${y(x)}`).join(' ')}
              fill="none"
              stroke={SERIES[0]}
              strokeWidth={5}
              strokeLinejoin="round"
            />
            {q.categorias.map((c, i) => (
              <circle
                key={c}
                cx={centro(i)}
                cy={y(v[i] ?? 0)}
                r={9}
                fill={SERIES[0]}
                stroke="#fff"
                strokeWidth={3}
              />
            ))}
          </>
        )}
      </svg>
      {v.map((x, i) => {
        const errado = marks.has(`barra-${i}`)
        const largo = q.series.length > 1 ? cada : vao - 10
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as colunas do gráfico são fixas
            key={i}
            type="button"
            aria-label={`${nome(i)}: ${x * q.passo}`}
            aria-pressed={!fixo && ativa === i}
            disabled={fixo}
            onClick={(e: MouseEvent<HTMLButtonElement>) => {
              const caixa = e.currentTarget.getBoundingClientRect()
              // Pelo teclado não há altura: só escolhe a coluna, e quem mexe são os botões de baixo.
              const daqui =
                e.detail && caixa.height ? (caixa.bottom - e.clientY) / caixa.height : null
              poe(i, daqui === null ? x : Math.round(daqui * marcas))
            }}
            className={cn('absolute border-0 bg-transparent p-0', errado && 'fg-wrong')}
            style={{
              left: 58 + centro(i) - largo / 2,
              top: 42,
              width: largo,
              height: altura,
              borderRadius: 8,
              cursor: fixo ? 'default' : 'pointer',
              boxShadow: errado
                ? ERRO
                : !fixo && ativa === i
                  ? `inset 0 0 0 3px ${COR.amareloEscuro}`
                  : undefined,
            }}
          />
        )
      })}
    </div>
  )
}

/** Andar no calendário por semanas e dias. */
export function QuadroCalendario({ q, v, parado, mudar }: PropsDoCon<'calendario'>) {
  const andou = v.reduce((t, x) => t + x, 0)
  const pisados = new Set(v.map((_, i) => v.slice(0, i + 1).reduce((t, x) => t + x, 0)))
  const primeiro = q.meses[0]?.dias ?? 31
  const ultimo = q.meses.reduce((t, m) => t + m.dias, 0) - q.dia
  const alvo = dataNoCalendario(q, q.anda)
  const lado = q.meses.length > 1 ? 45 : 60
  const pode = (n: number) => andou + n <= Math.min(ultimo, q.anda + 7) && v.length < 45
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-start justify-center gap-3">
        {q.meses.map((mes, m) => {
          const antes = m ? primeiro : 0
          return (
            <div key={mes.nome} className="flex flex-col items-center gap-1.5 p-2.5" style={CAIXA}>
              <Numero tamanho={24} cor={COR.ilhaEscura}>
                {mes.nome}
              </Numero>
              <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(7, ${lado}px)` }}>
                {['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map((d) => (
                  <Rotulo key={d} tamanho={15} style={{ textAlign: 'center' }}>
                    {d}
                  </Rotulo>
                ))}
                {contar((q.comeca + antes) % 7).map((k) => (
                  <span key={`vazio-${k}`} />
                ))}
                {contar(mes.dias).map((k) => {
                  const passo = antes + k + 1 - q.dia
                  const aqui = passo === andou
                  const saida = passo === 0
                  const chegada = !q.conta && passo === q.anda
                  return (
                    <span
                      key={k}
                      role="img"
                      aria-label={
                        aqui
                          ? `Você está no dia ${k + 1} de ${mes.nome}`
                          : saida
                            ? `Saída: dia ${k + 1} de ${mes.nome}`
                            : chegada
                              ? `Chegada: dia ${k + 1} de ${mes.nome}`
                              : `Dia ${k + 1}`
                      }
                      className="relative grid place-items-center"
                      style={{
                        ...BALOO,
                        height: q.meses.length > 1 ? 40 : 46,
                        borderRadius: 12,
                        fontSize: q.meses.length > 1 ? 20 : 23,
                        color: aqui ? '#fff' : COR.tinta,
                        background: aqui
                          ? '#c2410c'
                          : pisados.has(passo)
                            ? '#fdba74'
                            : passo > 0 && passo < andou
                              ? '#ffedd5'
                              : COR.fundo3,
                        boxShadow: saida
                          ? 'inset 0 0 0 4px #c2410c'
                          : chegada
                            ? `inset 0 0 0 4px ${COR.verde}`
                            : undefined,
                      }}
                    >
                      {k + 1}
                      {chegada ? (
                        <svg
                          width={18}
                          height={20}
                          viewBox="0 0 18 20"
                          aria-hidden="true"
                          className="absolute"
                          style={{ top: -11, right: -5 }}
                        >
                          <path
                            d="M3 1v18"
                            stroke={COR.tinta}
                            strokeWidth={3}
                            strokeLinecap="round"
                          />
                          <path d="M4 2l13 4.500-13 4.500z" fill={COR.verde} />
                        </svg>
                      ) : null}
                    </span>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <div className="flex items-center gap-3">
        {q.conta ? (
          <Numero tamanho={25}>
            {andou === 0 ? `Ande ${q.anda} dias` : `Andou ${andou} de ${q.anda}`}
          </Numero>
        ) : (
          <Rotulo tamanho={19} style={{ whiteSpace: 'nowrap' }}>
            até {alvo.dia} de {q.meses[alvo.mes]?.nome}
          </Rotulo>
        )}
        {parado ? null : (
          <>
            <BotaoCon rotulo="Andar 1 semana" disabled={!pode(7)} onClick={() => mudar([...v, 7])}>
              + 1 semana
            </BotaoCon>
            <BotaoCon rotulo="Andar 1 dia" disabled={!pode(1)} onClick={() => mudar([...v, 1])}>
              + 1 dia
            </BotaoCon>
            <BotaoCon
              claro
              rotulo="Desfazer o último salto"
              disabled={!v.length}
              onClick={() => mudar(v.slice(0, -1))}
            >
              Desfazer
            </BotaoCon>
          </>
        )}
      </div>
    </div>
  )
}

/** Mudar a cor dos balões até a frase deixar de ser verdadeira. */
export function QuadroContraexemplo({ q, v, travado, parado, mudar }: PropsDoCon<'contraexemplo'>) {
  const fixo = travado || parado
  return (
    <div className="flex flex-col items-center gap-10">
      <span
        className="px-8 py-4"
        style={{
          borderRadius: 24,
          background: COR.amareloClaro,
          boxShadow: 'inset 0 0 0 3px #e8a317',
        }}
      >
        <Numero tamanho={34}>{q.frase}</Numero>
      </span>
      <div
        className="flex flex-wrap items-center justify-center gap-4"
        role="group"
        aria-label="Balões"
      >
        {contar(q.quantos).map((i) => {
          const azul = v.includes(i)
          return (
            <button
              key={i}
              type="button"
              aria-label={`Balão ${i + 1}, ${azul ? 'azul' : 'vermelho'}`}
              aria-pressed={azul}
              disabled={fixo}
              onClick={() => mudar(azul ? v.filter((x) => x !== i) : [...v, i])}
              className="border-0 bg-transparent p-0 transition active:translate-y-1"
              style={{ cursor: fixo ? 'default' : 'pointer' }}
            >
              <svg width={94} height={144} viewBox="0 0 94 144" aria-hidden="true">
                <path d="M47 100q-10 16 0 42" fill="none" stroke={COR.cinzaTexto} strokeWidth={3} />
                <path
                  d="M47 98l-9 8h18zM47 98C20 82 8 64 8 44a39 39 0 0 1 78 0c0 20-12 38-39 54z"
                  fill={azul ? '#3b82f6' : '#ef4444'}
                  stroke={COR.tinta}
                  strokeWidth={4}
                  strokeLinejoin="round"
                />
                <ellipse
                  cx={32}
                  cy={32}
                  rx={8}
                  ry={13}
                  fill="#ffffff8c"
                  transform="rotate(24 32 32)"
                />
              </svg>
            </button>
          )
        })}
      </div>
    </div>
  )
}
