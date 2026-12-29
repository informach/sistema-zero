'use client'

import {
  algarismoNaCasa,
  CASAS_DO_CON,
  casasDoQuadro,
  numeroDoCon,
  OPS_DO_CON,
  type PALITOS,
} from '@sistemazero/core/activity-games'
import { Fragment, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { semQuebra } from './con-etapa'
import {
  BotaoCon,
  CAIXA,
  CON_LARGURA,
  Contador,
  contar,
  ERRO,
  Fracao,
  HEX_DO_BLOCO,
  Numero,
  type PropsDoCon,
  Quadradinho,
  Rotulo,
  troca,
} from './con-pecas'
import { BALOO, COR } from './m1-pecas'

/** O sinal que fica depois da casa: o ponto do milhar ou a vírgula. */
function SinalDaCasa({ expoente, menor }: Readonly<{ expoente: number; menor: number }>) {
  const sinal = expoente === 3 ? '.' : expoente === 0 && menor < 0 ? ',' : ''
  return sinal ? (
    <Numero tamanho={46} style={{ alignSelf: 'flex-end', paddingBottom: 12, width: 10 }}>
      {sinal}
    </Numero>
  ) : null
}

/** Os algarismos nas casas: com cartões (formar o maior ou o menor) ou com o teclado de algarismos. */
export function QuadroCasas({ q, v, travado, parado, marks, mudar }: PropsDoCon<'casas'>) {
  const [casa, escolher] = useState<number | null>(null)
  const exps = casasDoQuadro(q)
  const fixo = travado || parado
  const alvo = casa ?? v.indexOf(-1)
  const largura = Math.min(104, Math.floor((CON_LARGURA - 20) / exps.length) - 10)
  const levar = (cartao: number, lugar: number) => {
    if (fixo || (lugar >= 0 && !(lugar in v))) return
    if (q.repete) mudar(troca(v, lugar, cartao))
    else {
      const antes = v.indexOf(cartao)
      const quem = lugar >= 0 ? (v[lugar] ?? -1) : -1
      mudar(v.map((x, i) => (i === lugar ? cartao : i === antes ? quem : x)))
    }
    escolher(null)
  }
  const drag = useFaiscaDrag((id, destino) => levar(Number(id), Number(destino)))
  const face = (cartao: number, solto: boolean) => (
    <span
      className="grid size-full place-items-center"
      style={{
        ...BALOO,
        fontSize: 46,
        borderRadius: 16,
        color: COR.tinta,
        background: solto ? '#fff' : COR.amareloClaro,
        boxShadow: `inset 0 0 0 3px ${solto ? COR.ilhaLinha : '#e8a317'}, 0 5px 0 ${solto ? COR.ilhaLinha : '#e8a317'}`,
      }}
    >
      {q.algarismos[cartao]}
    </span>
  )
  const livres = q.algarismos.map((_, i) => i).filter((i) => q.repete || !v.includes(i))
  return (
    <div className="flex flex-col items-center gap-9">
      <div className="flex items-stretch justify-center gap-2">
        {exps.map((e, i) => {
          const cartao = v[i] ?? -1
          const daqui = !fixo && alvo === i
          return (
            <Fragment key={e}>
              <div
                className="flex flex-col items-center justify-end gap-2"
                style={{ width: largura }}
              >
                <Rotulo
                  tamanho={largura < 96 ? 15 : 17}
                  cor={COR.ilhaEscura}
                  style={{ textAlign: 'center' }}
                >
                  {CASAS_DO_CON[5 - e]}
                </Rotulo>
                <button
                  type="button"
                  data-fg-drop={i}
                  aria-label={`Casa: ${CASAS_DO_CON[5 - e]}, ${cartao < 0 ? 'vazia' : `algarismo ${q.algarismos[cartao]}`}`}
                  aria-pressed={daqui}
                  disabled={fixo}
                  {...(cartao >= 0 && !q.repete ? drag.bind(String(cartao), fixo) : {})}
                  onClick={drag.tap(() => {
                    if (cartao >= 0 && !q.repete) mudar(troca(v, i, -1))
                    escolher(i)
                  })}
                  className={cn('border-0 p-0', marks.has(`casa-${i}`) && 'fg-wrong')}
                  style={{
                    width: Math.min(88, largura),
                    height: 104,
                    borderRadius: 18,
                    cursor: fixo ? 'default' : 'pointer',
                    background: daqui ? '#fffbe9' : COR.fundo3,
                    boxShadow: marks.has(`casa-${i}`)
                      ? ERRO
                      : daqui
                        ? `0 0 0 4px ${COR.amarelo}`
                        : `inset 0 0 0 3px ${COR.ilhaLinha}`,
                    ...(cartao >= 0 && !q.repete
                      ? { ...drag.bind(String(cartao), fixo).style, touchAction: 'none' }
                      : {}),
                  }}
                >
                  {cartao < 0 ? null : face(cartao, false)}
                </button>
              </div>
              <SinalDaCasa expoente={e} menor={q.menor} />
            </Fragment>
          )
        })}
      </div>
      {parado ? (
        // O lugar dos cartões fica: o número montado não pula quando o registro abre.
        <span aria-hidden="true" style={{ height: 92 }} />
      ) : (
        <div
          role="group"
          aria-label={q.repete ? 'Algarismos' : 'Cartões'}
          data-fg-drop={q.repete ? undefined : '-1'}
          className="flex flex-wrap items-center justify-center gap-3"
          style={{ minHeight: 92 }}
        >
          {livres.map((cartao) => (
            <button
              key={cartao}
              type="button"
              aria-label={`Algarismo ${q.algarismos[cartao]}`}
              disabled={fixo}
              {...drag.bind(String(cartao), fixo)}
              onClick={drag.tap(() => {
                if (alvo >= 0) levar(cartao, alvo)
              })}
              className="cursor-pointer border-0 bg-transparent p-0 active:translate-y-1"
              style={{
                width: q.repete ? 56 : 76,
                height: q.repete ? 72 : 88,
                touchAction: 'none',
                ...drag.bind(String(cartao), fixo).style,
              }}
            >
              {face(cartao, true)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** A cor da ficha de cada casa, a mesma da aula de tirar com troca (k4-trocas): mil roxa, cem azul, dez verde, um amarela. */
const COR_DA_FICHA: Record<number, string> = {
  3: '#8f5cf0',
  2: '#1b5cf3',
  1: '#0f9a55',
  0: '#ffc02e',
  [-1]: '#f472b6',
  [-2]: '#fb923c',
}

/** Somar com fichas: dez de uma casa viram uma da casa da esquerda. */
export function QuadroFichas({ q, v, travado, parado, marks, mudar }: PropsDoCon<'fichas'>) {
  const exps = casasDoQuadro(q)
  const largura = Math.min(156, Math.floor((CON_LARGURA - 20) / exps.length) - 10)
  const ficha = Math.min(26, Math.floor((largura - 20) / 5) - 3)
  const [nova, acender] = useState<number | null>(null)
  const trocar = (i: number) => {
    acender(i - 1)
    mudar(v.map((n, j) => (j === i ? n - 10 : j === i - 1 ? n + 1 : n)))
  }
  const linha = (n: number) => (
    <div className="flex justify-center gap-2" aria-hidden="true">
      {exps.map((e) => (
        <Fragment key={e}>
          <Numero tamanho={30} cor={COR.ilhaEscura} style={{ width: largura, textAlign: 'center' }}>
            {n < 10 ** Math.max(0, e - q.menor) && e > 0 ? '' : algarismoNaCasa(n, e, q.menor)}
          </Numero>
          <span style={{ width: e === 0 && q.menor < 0 ? 10 : 0 }}>
            {e === 0 && q.menor < 0 ? <Numero tamanho={30}>,</Numero> : null}
          </span>
        </Fragment>
      ))}
    </div>
  )
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex justify-center gap-2">
        {exps.map((e) => (
          <Fragment key={e}>
            <Rotulo
              tamanho={17}
              cor={COR.ilhaEscura}
              style={{ width: largura, textAlign: 'center' }}
            >
              {CASAS_DO_CON[5 - e]}
            </Rotulo>
            <span style={{ width: e === 0 && q.menor < 0 ? 10 : 0 }} />
          </Fragment>
        ))}
      </div>
      {linha(q.a)}
      {linha(q.b)}
      <div className="flex items-stretch justify-center gap-2 pt-1">
        {exps.map((e, i) => {
          const n = v[i] ?? 0
          const cheia = n >= 10
          return (
            <Fragment key={e}>
              <div
                className={cn(
                  'flex flex-col items-center justify-between gap-2 p-2.5',
                  marks.has(`casa-${i}`) && 'fg-wrong',
                )}
                style={{
                  width: largura,
                  minHeight: 236,
                  borderRadius: 20,
                  background: cheia ? COR.amareloClaro : '#fff',
                  boxShadow: marks.has(`casa-${i}`)
                    ? ERRO
                    : `inset 0 0 0 3px ${cheia ? '#e8a317' : COR.ilhaLinha}`,
                }}
              >
                <div
                  role="img"
                  aria-label={`${n} fichas na casa: ${CASAS_DO_CON[5 - e]}`}
                  className="grid content-start justify-center"
                  style={{ gridTemplateColumns: `repeat(5, ${ficha}px)`, gap: 3 }}
                >
                  {contar(n).map((k) => (
                    <span
                      key={k}
                      className={nova === i && k === n - 1 ? 'fg-pop' : undefined}
                      style={{
                        width: ficha,
                        height: ficha,
                        marginTop: k >= 10 && k < 15 ? 6 : 0,
                        borderRadius: 99,
                        background: COR_DA_FICHA[e] ?? COR.ilha,
                        boxShadow: 'inset 0 0 0 2px #0f1a33',
                        // As dez que vão virar uma: o anel mostra o grupo, sem trocar a cor da casa.
                        outline: k < 10 && cheia ? '2px solid #e8a317' : undefined,
                      }}
                    />
                  ))}
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  {cheia && !parado ? (
                    <BotaoCon
                      rotulo={`Trocar dez fichas da casa ${CASAS_DO_CON[5 - e]} por uma da esquerda`}
                      disabled={i === 0}
                      onClick={() => trocar(i)}
                      style={{ fontSize: 19, padding: '4px 10px' }}
                    >
                      Trocar 10
                    </BotaoCon>
                  ) : null}
                  <Numero tamanho={26} cor={cheia ? COR.madeiraTexto : COR.tinta}>
                    {n}
                  </Numero>
                </div>
              </div>
              <span style={{ width: e === 0 && q.menor < 0 ? 10 : 0 }} />
            </Fragment>
          )
        })}
      </div>
    </div>
  )
}

/** Tocar na ordem pedida: cada cartão vai para o próximo lugar da fila. */
export function QuadroFila({ q, v, travado, parado, marks, mudar }: PropsDoCon<'fila'>) {
  const fixo = travado || parado
  const n = q.itens.length
  const largura = Math.min(160, Math.floor((CON_LARGURA - (n - 1) * 10) / n))
  const cartao = (i: number, naFila: boolean) => {
    const item = q.itens[i]
    if (!item) return null
    const errado = marks.has(`item-${i}`)
    return (
      <button
        key={i}
        type="button"
        aria-label={`${item.nome ? `${item.nome}, ` : ''}${item.rotulo}${naFila ? ', tirar da fila' : ''}`}
        disabled={fixo}
        onClick={() => mudar(naFila ? v.filter((x) => x !== i) : [...v, i])}
        className={cn(
          'flex flex-col items-center justify-center gap-2 border-0 active:translate-y-1',
          errado && 'fg-wrong',
        )}
        style={{
          width: largura,
          minHeight: 104,
          padding: '10px 6px',
          borderRadius: 20,
          cursor: fixo ? 'default' : 'pointer',
          background: naFila ? COR.amareloClaro : '#fff',
          boxShadow: errado
            ? ERRO
            : `inset 0 0 0 3px ${naFila ? '#e8a317' : COR.ilhaLinha}, 0 5px 0 ${naFila ? '#e8a317' : COR.ilhaLinha}`,
        }}
      >
        <Fracao texto={item.rotulo} tamanho={item.rotulo.length > 6 ? 29 : 33} />
        {item.barra ? (
          <BarraDaFracao n={item.barra[0]} d={item.barra[1]} largura={largura - 28} />
        ) : null}
        {item.nome ? <Rotulo tamanho={17}>{item.nome}</Rotulo> : null}
      </button>
    )
  }
  return (
    <div className="flex flex-col items-center gap-8">
      <div
        className="flex min-h-28 flex-wrap items-center justify-center gap-2.5"
        role="group"
        aria-label="Para pôr na fila"
      >
        {q.itens.map((_, i) => (v.includes(i) ? null : cartao(i, false)))}
      </div>
      <div className="flex items-start justify-center gap-2.5" role="group" aria-label="A fila">
        {q.itens.map((_, lugar) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: os lugares da fila são fixos
            key={lugar}
            className="flex flex-col items-center gap-2"
          >
            {lugar < v.length ? (
              cartao(v[lugar] ?? 0, true)
            ) : (
              <span
                style={{
                  width: largura,
                  height: 104,
                  borderRadius: 20,
                  background: COR.fundo3,
                  border: `3px dashed ${COR.ilhaLinha}`,
                }}
              />
            )}
            <Rotulo tamanho={18}>
              {lugar === 0
                ? q.sentido === 'crescente'
                  ? 'o menor'
                  : 'o maior'
                : lugar === n - 1
                  ? q.sentido === 'crescente'
                    ? 'o maior'
                    : 'o menor'
                  : `${lugar + 1}º`}
            </Rotulo>
          </div>
        ))}
      </div>
    </div>
  )
}
/** Uma barra cortada em `d` partes iguais, com `n` pintadas. */
export function BarraDaFracao({
  n,
  d,
  largura,
  altura = 26,
}: Readonly<{ n: number; d: number; largura: number; altura?: number }>) {
  return (
    <span
      aria-hidden="true"
      className="flex overflow-hidden"
      style={{
        width: largura,
        height: altura,
        borderRadius: 7,
        boxShadow: `0 0 0 2.5px ${COR.tinta}`,
      }}
    >
      {contar(d).map((i) => (
        <span
          key={i}
          style={{
            flex: 1,
            background: i < n ? COR.ilha : '#fff',
            borderLeft: i ? `2px solid ${COR.tinta}` : undefined,
          }}
        />
      ))}
    </span>
  )
}

/** Escolher os dois números que se juntam primeiro. */
export function QuadroJuntar({ q, v, travado, parado, marks, mudar }: PropsDoCon<'juntar'>) {
  const fixo = travado || parado
  const resto = q.numeros.map((_, i) => i).filter((i) => !v.includes(i))
  const errado = marks.has('ajustar') && v.length === 2
  const numero = (i: number, junto: boolean) => (
    <button
      key={i}
      type="button"
      aria-label={`${q.numeros[i]}${junto ? ', separar' : ''}`}
      aria-pressed={junto}
      disabled={fixo}
      onClick={() =>
        mudar(junto ? v.filter((x) => x !== i) : v.length < 2 ? [...v, i] : [v[1] ?? 0, i])
      }
      className="border-0 active:translate-y-1"
      style={{
        ...BALOO,
        minWidth: 104,
        height: 104,
        padding: '0 14px',
        borderRadius: 24,
        fontSize: 48,
        color: COR.tinta,
        cursor: fixo ? 'default' : 'pointer',
        background: junto ? COR.amareloClaro : '#fff',
        boxShadow: `inset 0 0 0 3px ${junto ? '#e8a317' : COR.ilhaLinha}, 0 6px 0 ${junto ? '#e8a317' : COR.ilhaLinha}`,
      }}
    >
      {q.numeros[i]}
    </button>
  )
  const fileira = (indices: readonly number[], junto: boolean) =>
    indices.map((i, k) => (
      <Fragment key={i}>
        {k ? <Numero tamanho={44}>{q.op}</Numero> : null}
        {numero(i, junto)}
      </Fragment>
    ))
  return (
    <div className="flex flex-col items-center gap-9">
      <div className="flex min-h-28 items-center justify-center gap-4">{fileira(resto, false)}</div>
      <div
        className={cn('flex flex-col items-center gap-3 px-8 py-5', errado && 'fg-wrong')}
        style={{
          minWidth: 400,
          borderRadius: 30,
          background: COR.fundo3,
          border: `4px dashed ${errado ? COR.vermelho : COR.ilha}`,
        }}
      >
        <Rotulo tamanho={20} cor={COR.ilhaEscura}>
          Junto primeiro
        </Rotulo>
        <div className="flex min-h-28 items-center justify-center gap-4">{fileira(v, true)}</div>
      </div>
    </div>
  )
}

/** Marcar todos os números que deixam a mesma sobra; com `cores`, o marcado ganha a cor dele. */
export function QuadroMarcar({ q, v, travado, parado, marks, mudar }: PropsDoCon<'marcar'>) {
  const fixo = travado || parado
  const colunas = q.numeros.length > 16 ? 8 : q.numeros.length > 9 ? 4 : 3
  const lado = colunas === 8 ? 76 : 100
  return (
    <div
      role="group"
      aria-label="Números"
      className="grid justify-center"
      style={{ gridTemplateColumns: `repeat(${colunas}, ${lado}px)`, gap: colunas === 8 ? 9 : 16 }}
    >
      {q.numeros.map((n, i) => {
        const on = v.includes(i)
        const errado = marks.has(`numero-${i}`)
        const cor = q.cores?.[(n - 1) % q.por]
        return (
          <button
            key={n}
            type="button"
            aria-label={`${n}${on && cor ? `, ${cor}` : ''}`}
            aria-pressed={on}
            disabled={fixo}
            onClick={() => mudar(on ? v.filter((x) => x !== i) : [...v, i])}
            className={cn('border-0 active:translate-y-1', errado && 'fg-wrong')}
            style={{
              ...BALOO,
              width: lado,
              height: lado,
              borderRadius: q.cores ? 99 : 24,
              fontSize: colunas === 8 ? 31 : 38,
              color: COR.tinta,
              cursor: fixo ? 'default' : 'pointer',
              background: on ? (cor ? HEX_DO_BLOCO[cor] : COR.amarelo) : '#fff',
              boxShadow: errado
                ? ERRO
                : on
                  ? `inset 0 0 0 4px ${COR.tinta}`
                  : `inset 0 0 0 3px ${COR.ilhaLinha}, 0 5px 0 ${COR.ilhaLinha}`,
            }}
          >
            {n}
          </button>
        )
      })}
    </div>
  )
}

/** Os palitos de cada figura, em unidades do desenho (cada figura tem 1 de largura). */
function riscosDaFigura(
  forma: keyof typeof PALITOS,
  i: number,
): readonly (readonly [number, number, number, number])[] {
  const x = i
  if (forma === 'triangulos')
    return i % 2
      ? [
          [x / 2, 0, x / 2 + 1, 0],
          [x / 2 + 1, 0, x / 2 + 0.5, 1],
        ]
      : [
          ...(i ? [] : ([[0, 1, 0.5, 0]] as const)),
          [x / 2, 1, x / 2 + 1, 1],
          [x / 2 + 0.5, 0, x / 2 + 1, 1],
        ]
  const chao = [
    ...(i ? [] : ([[0, 0.4, 0, 1.4]] as const)),
    [x, 1.4, x + 1, 1.4],
    [x + 1, 0.4, x + 1, 1.4],
    [x, 0.4, x + 1, 0.4],
  ] as const
  if (forma === 'quadrados') return chao
  return [...chao, [x, 0.4, x + 0.5, 0], [x + 0.5, 0, x + 1, 0.4]]
}
/** A fila de figuras de palitos: cada toque põe mais uma, com os palitos novos acesos. */
export function QuadroPalitos({ q, v, parado, mudar }: PropsDoCon<'palitos'>) {
  const n = v[0] ?? 1
  const passo = Math.min(
    130,
    (CON_LARGURA - 40) / (q.forma === 'triangulos' ? q.ate / 2 + 1 : q.ate),
  )
  const larguraDaFila = (q.forma === 'triangulos' ? n / 2 + 0.5 : n) * passo
  const altura = (q.forma === 'triangulos' ? 1 : 1.4) * passo
  return (
    <div className="flex flex-col items-center gap-7">
      <Numero tamanho={34} cor={COR.ilhaEscura}>
        Figura {n}
      </Numero>
      <div
        className="grid place-items-center"
        style={{ ...CAIXA, width: CON_LARGURA, minHeight: 1.4 * passo + 50 }}
      >
        <svg
          width={larguraDaFila + 16}
          height={altura + 16}
          viewBox={`-8 -8 ${larguraDaFila + 16} ${altura + 16}`}
          role="img"
          aria-label={`Figura ${n}, feita com palitos`}
        >
          {contar(n).flatMap((i) =>
            riscosDaFigura(q.forma, i).map(([x1, y1, x2, y2], k) => (
              <line
                // biome-ignore lint/suspicious/noArrayIndexKey: os palitos são fixos
                key={`${i}-${k}`}
                x1={x1 * passo}
                y1={y1 * passo}
                x2={x2 * passo}
                y2={y2 * passo}
                stroke={i === n - 1 && n > 1 ? '#ea580c' : '#a16207'}
                strokeWidth={9}
                strokeLinecap="round"
              />
            )),
          )}
        </svg>
      </div>
      {parado ? null : (
        <div className="flex gap-3">
          <BotaoCon
            claro
            rotulo="Tirar a última figura"
            disabled={n <= 1}
            onClick={() => mudar([n - 1])}
          >
            Voltar uma
          </BotaoCon>
          <BotaoCon rotulo="Pôr mais uma" disabled={n >= q.ate} onClick={() => mudar([n + 1])}>
            Pôr mais uma
          </BotaoCon>
        </div>
      )}
      <div className="flex items-center gap-2" aria-hidden="true">
        <span style={{ width: 34, height: 9, borderRadius: 9, background: '#ea580c' }} />
        <Rotulo>os palitos que entraram agora</Rotulo>
      </div>
    </div>
  )
}

/** A balança que só fica reta quando os dois lados recebem o mesmo. */
export function QuadroPratos({ q, v, parado, mudar }: PropsDoCon<'pratos'>) {
  const [ve = 1, vd = 1, me = 0, md = 0] = v
  const pesoE = q.caixa * ve + me
  const pesoD = q.caixa * vd + md
  const tomba = pesoE === pesoD ? 0 : pesoE > pesoD ? -6 : 6
  const pesinhos = (n: number, chave: string) =>
    contar(n).map((i) => (
      <span
        key={`${chave}${i}`}
        style={{
          width: 25,
          height: 25,
          borderRadius: 8,
          background: chave === 'm' ? COR.laranja : '#64748b',
          boxShadow: 'inset 0 -4px 0 #0000002e',
        }}
      />
    ))
  const lado = (qual: 0 | 1) => {
    const vezes = qual ? vd : ve
    const mais = qual ? md : me
    return (
      <div
        className="flex flex-col items-center"
        style={{
          width: 306,
          transform: `translateY(${qual ? tomba * 3 : -tomba * 3}px)`,
          transition: 'transform .35s',
        }}
      >
        <div
          role="img"
          aria-label={
            qual
              ? `Prato da direita: ${pesoD} pesinhos`
              : `Prato da esquerda: ${vezes} ${vezes === 1 ? 'caixa' : 'caixas'} e ${mais} pesinhos`
          }
          className="flex flex-wrap-reverse content-start items-end justify-center gap-1.5"
          style={{ minHeight: 172, padding: '0 12px 4px' }}
        >
          {qual
            ? contar(vezes).map((i) => (
                <span
                  key={i}
                  className="flex flex-wrap content-end justify-center gap-1 p-1.5"
                  style={{
                    width: q.caixa > 6 ? 96 : 92,
                    borderRadius: 12,
                    background: '#e2e8f0',
                  }}
                >
                  {pesinhos(q.caixa, 'c')}
                </span>
              ))
            : contar(vezes).map((i) => (
                <span
                  key={i}
                  className="grid place-items-center"
                  style={{
                    ...BALOO,
                    width: 66,
                    height: 66,
                    borderRadius: 12,
                    fontSize: 32,
                    color: '#7a3d0a',
                    background: '#f0b878',
                    boxShadow: 'inset 0 0 0 3px #b06a2a, inset 0 16px 0 #ffffff33',
                  }}
                >
                  ?
                </span>
              ))}
          <span className="flex max-w-24 flex-wrap items-end gap-1">{pesinhos(mais, 'm')}</span>
        </div>
        <span
          style={{
            width: 290,
            height: 16,
            borderRadius: '4px 4px 30px 30px',
            background: COR.ilha,
          }}
        />
        <span aria-hidden="true" style={{ width: 12, height: 26, background: COR.ilhaEscura }} />
      </div>
    )
  }
  const controles = (qual: 0 | 1) => {
    const vezes = qual ? vd : ve
    const mais = qual ? md : me
    const poe = (i: number, n: number) => () => mudar(troca([ve, vd, me, md], i, n))
    return (
      <div className="flex flex-col items-center gap-2.5" style={{ width: 306 }}>
        <Contador
          nome={`Vezes no prato da ${qual ? 'direita' : 'esquerda'}`}
          disabled={false}
          menos={vezes > 1 ? poe(qual, vezes - 1) : null}
          mais={vezes < 4 ? poe(qual, vezes + 1) : null}
        >
          <Numero tamanho={24} style={{ width: 120, textAlign: 'center' }}>
            × {vezes}
          </Numero>
        </Contador>
        <Contador
          nome={`Pesinhos a mais no prato da ${qual ? 'direita' : 'esquerda'}`}
          disabled={false}
          menos={mais > 0 ? poe(2 + qual, mais - 1) : null}
          mais={mais < 6 ? poe(2 + qual, mais + 1) : null}
        >
          <span className="flex items-center justify-center gap-1.5" style={{ width: 120 }}>
            <Numero tamanho={24}>+ {mais}</Numero>
            {pesinhos(1, 'm')}
          </span>
        </Contador>
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-end justify-center gap-6">
        {lado(0)}
        {lado(1)}
      </div>
      <div
        className="relative"
        style={{ width: 636, height: 62, marginTop: -28 }}
        aria-hidden="true"
      >
        <span
          style={{
            position: 'absolute',
            left: 147,
            top: 10,
            width: 342,
            height: 12,
            borderRadius: 9,
            background: COR.ilhaEscura,
            transform: `rotate(${tomba}deg)`,
            transition: 'transform .35s',
          }}
        />
        <span
          style={{
            position: 'absolute',
            left: 288,
            top: 16,
            borderLeft: '30px solid transparent',
            borderRight: '30px solid transparent',
            borderBottom: `44px solid ${COR.ilhaEscura}`,
          }}
        />
      </div>
      {parado ? null : (
        <div className="flex justify-center gap-6">
          {controles(0)}
          {controles(1)}
        </div>
      )}
    </div>
  )
}

/** A máquina que fez a história e o caminho de volta, com a conta que desfaz cada passo. */
export function QuadroMaquina({ q, v, travado, parado, marks, mudar }: PropsDoCon<'maquina'>) {
  const fixo = travado || parado
  const volta = [...q.passos].reverse()
  const bolha = (texto: string, forte = false) => (
    <span
      className="grid shrink-0 place-items-center"
      style={{
        ...BALOO,
        minWidth: 76,
        height: 76,
        padding: '0 10px',
        borderRadius: forte ? 18 : 99,
        fontSize: 32,
        color: COR.tinta,
        background: forte ? COR.amareloClaro : '#fff',
        boxShadow: `inset 0 0 0 4px ${forte ? '#e8a317' : COR.ilha}`,
      }}
    >
      {texto}
    </span>
  )
  const seta = (
    <span aria-hidden="true" style={{ ...BALOO, fontSize: 34, color: COR.ilha }}>
      →
    </span>
  )
  return (
    <div className="flex flex-col items-center gap-8">
      <div className="flex flex-col items-center gap-3">
        <Rotulo tamanho={20}>O que aconteceu</Rotulo>
        <div className="flex items-center justify-center gap-2.5">
          {bolha('?', true)}
          {q.passos.map((p, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: os passos da máquina são fixos
            <Fragment key={i}>
              {seta}
              <span
                className="grid place-items-center"
                style={{
                  ...BALOO,
                  height: 62,
                  padding: '0 16px',
                  borderRadius: 16,
                  fontSize: 28,
                  color: '#fff',
                  background: '#64748b',
                }}
              >
                {p.op === '-' ? '−' : p.op} {numeroDoCon(p.n)}
              </span>
              {seta}
              {bolha(i === q.passos.length - 1 ? numeroDoCon(q.saida) : '…')}
            </Fragment>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-center gap-3">
        <Rotulo tamanho={20} cor={COR.ilhaEscura}>
          O caminho de volta
        </Rotulo>
        <div className="flex items-center justify-center gap-2.5">
          {bolha(numeroDoCon(q.saida))}
          {volta.map((p, i) => {
            const errado = marks.has(`passo-${i}`)
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: os passos da máquina são fixos
              <Fragment key={i}>
                {seta}
                <div
                  role="group"
                  aria-label={`Passo ${i + 1} da volta, com o número ${p.n}`}
                  className={cn('flex flex-col items-center gap-2 p-3', errado && 'fg-wrong')}
                  style={{ ...CAIXA, ...(errado ? { boxShadow: ERRO } : {}) }}
                >
                  <Numero tamanho={30}>
                    {(v[i] ?? -1) < 0 ? (
                      <Quadradinho tamanho={30} />
                    ) : (
                      (OPS_DO_CON[v[i] ?? 0] ?? '').replace('-', '−')
                    )}{' '}
                    {numeroDoCon(p.n)}
                  </Numero>
                  {parado ? null : (
                    <span className="grid grid-cols-2 gap-2">
                      {OPS_DO_CON.map((op, k) => (
                        <BotaoCon
                          key={op}
                          rotulo={`${['mais', 'menos', 'vezes', 'dividido por'][k]} ${p.n}`}
                          aceso={v[i] === k}
                          disabled={fixo}
                          onClick={() => mudar(troca(v, i, k))}
                          style={{ fontSize: 30, padding: 0, opacity: 1 }}
                        >
                          {op === '-' ? '−' : op}
                        </BotaoCon>
                      ))}
                    </span>
                  )}
                </div>
                {seta}
                {bolha(i === volta.length - 1 ? '?' : '…', i === volta.length - 1)}
              </Fragment>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** Os dois aros: cada cartão vai para um só, para o meio ou para fora. */
export function QuadroAros({ q, v, travado, parado, marks, mudar }: PropsDoCon<'aros'>) {
  const [mao, pegar] = useState<number | null>(null)
  const fixo = travado || parado
  const levar = (i: number, onde: number) => {
    if (fixo) return
    mudar(troca(v, i, onde))
    pegar(null)
  }
  const drag = useFaiscaDrag((id, destino) => levar(Number(id), Number(destino)))
  const faz = (i: number) => {
    const p = q.pessoas[i]
    if (!p) return ''
    return p.a ? (p.b ? `${q.nomes[0]} e ${q.nomes[1]}` : q.nomes[0]) : p.b ? q.nomes[1] : 'nenhum'
  }
  const cartao = (i: number, solto: boolean) => {
    const errado = marks.has(`pessoa-${i}`)
    const naMao = mao === i
    return (
      <button
        key={i}
        type="button"
        aria-label={`${q.pessoas[i]?.nome}: ${faz(i)}`}
        aria-pressed={naMao}
        disabled={fixo}
        {...drag.bind(String(i), fixo)}
        onClick={drag.tap(() => pegar(naMao ? null : i))}
        className={cn('flex flex-col items-center justify-center border-0', errado && 'fg-wrong')}
        style={{
          width: solto ? 130 : 74,
          minHeight: solto ? 60 : 44,
          padding: 3,
          borderRadius: 14,
          touchAction: 'none',
          cursor: fixo ? 'default' : 'pointer',
          background: naMao ? COR.amarelo : '#fff',
          boxShadow: errado
            ? ERRO
            : `inset 0 0 0 3px ${naMao ? COR.amareloEscuro : COR.ilhaLinha}, 0 3px 0 ${COR.ilhaLinha}`,
          ...drag.bind(String(i), fixo).style,
        }}
      >
        <Numero tamanho={solto ? 21 : 20}>{q.pessoas[i]?.nome}</Numero>
        {solto ? <Rotulo tamanho={15}>{faz(i)}</Rotulo> : null}
      </button>
    )
  }
  const lugar = (onde: number, nome: string, left: number, largura: number) => (
    <div
      key={onde}
      data-fg-drop={onde}
      className="absolute flex flex-wrap content-center items-center justify-center gap-1.5"
      style={{ left, top: 44, width: largura, height: 196 }}
    >
      {mao !== null && !fixo ? (
        <button
          type="button"
          aria-label={`Pôr em: ${nome}`}
          onClick={() => levar(mao, onde)}
          className="absolute inset-0 cursor-pointer border-0"
          style={{
            borderRadius: 40,
            background: '#ffd84d3d',
            border: `3px dashed ${COR.amareloEscuro}`,
          }}
        />
      ) : null}
      {v.flatMap((d, i) => (d === onde ? [cartao(i, false)] : []))}
    </div>
  )
  const soltos = v.flatMap((d, i) => (d < 0 ? [i] : []))
  return (
    <div className="flex flex-col items-center gap-4">
      {soltos.length ? (
        <div
          data-fg-drop="-1"
          className="flex min-h-16 flex-wrap items-center justify-center gap-2"
          role="group"
          aria-label="Cartões das crianças"
        >
          {soltos.map((i) => cartao(i, true))}
        </div>
      ) : null}
      <div className="relative" style={{ width: CON_LARGURA, height: 268 }}>
        <svg width={CON_LARGURA} height={268} className="absolute inset-0" aria-hidden="true">
          <rect
            x="2"
            y="2"
            width={CON_LARGURA - 4}
            height="264"
            rx="24"
            fill="#fff"
            stroke={COR.borda}
            strokeWidth="4"
          />
          <ellipse
            cx="196"
            cy="142"
            rx="184"
            ry="112"
            fill="#60a5fa38"
            stroke="#2563eb"
            strokeWidth="5"
          />
          <ellipse
            cx="376"
            cy="142"
            rx="184"
            ry="112"
            fill="#fb923c38"
            stroke="#c2410c"
            strokeWidth="5"
          />
        </svg>
        <Numero tamanho={23} cor="#1d4ed8" style={{ position: 'absolute', left: 20, top: 10 }}>
          {q.nomes[0]}
        </Numero>
        <Numero tamanho={23} cor="#c2410c" style={{ position: 'absolute', left: 482, top: 10 }}>
          {q.nomes[1]}
        </Numero>
        <Numero
          tamanho={20}
          cor={COR.cinzaTexto}
          style={{ position: 'absolute', right: 16, bottom: 12 }}
        >
          fora
        </Numero>
        {lugar(0, `só ${q.nomes[0]}`, 24, 166)}
        {lugar(1, `${q.nomes[0]} e ${q.nomes[1]}`, 204, 164)}
        {lugar(2, `só ${q.nomes[1]}`, 382, 166)}
        {lugar(3, 'fora dos aros', 566, 112)}
      </div>
    </div>
  )
}

/** Ligar cada história à resposta: a história escolhida recebe o próximo cartão tocado. */
export function QuadroLigar({ q, v, travado, parado, marks, mudar }: PropsDoCon<'ligar'>) {
  const [historia, escolher] = useState<number | null>(null)
  const fixo = travado || parado
  const atual = historia ?? v.indexOf(-1)
  const responder = (r: number) => {
    if (fixo || atual < 0) return
    mudar(v.map((x, i) => (i === atual ? r : q.unico && x === r ? -1 : x)))
    escolher(null)
  }
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-col gap-2.5" style={{ width: CON_LARGURA - 16 }}>
        {q.esquerda.map((texto, i) => {
          const errado = marks.has(`historia-${i}`)
          const daqui = !fixo && atual === i
          const resposta = q.direita[v[i] ?? -1]
          return (
            <button
              key={texto}
              type="button"
              aria-label={`História ${i + 1}: ${texto}${resposta ? ` Resposta: ${resposta}` : ''}`}
              aria-pressed={daqui}
              disabled={fixo}
              onClick={() => escolher(i)}
              className={cn(
                'flex w-full items-center gap-4 border-0 text-left',
                errado && 'fg-wrong',
              )}
              style={{
                minHeight: 74,
                padding: '8px 12px 8px 18px',
                borderRadius: 20,
                cursor: fixo ? 'default' : 'pointer',
                background: daqui ? '#fffbe9' : '#fff',
                boxShadow: errado
                  ? ERRO
                  : daqui
                    ? `0 0 0 4px ${COR.amarelo}`
                    : `inset 0 0 0 3px ${COR.ilhaLinha}`,
              }}
            >
              <span
                style={{
                  ...BALOO,
                  fontWeight: 700,
                  flex: 1,
                  fontSize: 21,
                  lineHeight: 1.15,
                  color: COR.tinta,
                }}
              >
                {semQuebra(texto)}
              </span>
              <span
                className="grid shrink-0 place-items-center"
                style={{
                  ...BALOO,
                  width: 128,
                  height: 54,
                  borderRadius: 14,
                  fontSize: 26,
                  color: COR.tinta,
                  background: resposta ? COR.amareloClaro : COR.fundo3,
                  border: `3px ${resposta ? 'solid #e8a317' : `dashed ${COR.ilhaLinha}`}`,
                }}
              >
                {resposta ?? ''}
              </span>
            </button>
          )
        })}
      </div>
      {parado ? null : (
        <div
          className="flex flex-wrap justify-center gap-3"
          role="group"
          aria-label="Respostas para ligar"
        >
          {q.direita.map((texto, r) => {
            const usada = Boolean(q.unico) && v.includes(r)
            return (
              <BotaoCon
                key={texto}
                claro
                rotulo={texto}
                onClick={() => responder(r)}
                style={{ minWidth: 128, fontSize: 25, opacity: usada ? 0.45 : 1 }}
              >
                {texto}
              </BotaoCon>
            )
          })}
        </div>
      )}
    </div>
  )
}
