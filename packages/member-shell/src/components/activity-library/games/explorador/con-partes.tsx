'use client'

import {
  lacunasDaHistoria,
  numeroDoCon,
  reaisDoCon,
  totalDoDinheiro,
} from '@sistemazero/core/activity-games'
import { Fragment, useContext, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { FormatoDoPalco } from '../formato-do-palco'
import { BarraDaFracao } from './con-numeros'
import {
  BotaoCon,
  CAIXA,
  CON_LARGURA,
  CORES_DO_CON,
  Contador,
  contar,
  Dinheiro,
  ERRO,
  Fracao,
  Numero,
  type PropsDoCon,
  Rotulo,
  troca,
} from './con-pecas'
import { BALOO, COR } from './m1-pecas'

/** Três fileiras no palco baixo da biblioteca: os botões de cada uma ficam ao lado do desenho. */
const useFileirasBaixas = (fileiras: number, parado: boolean) =>
  useContext(FormatoDoPalco) !== 'aula' && fileiras > 2 && !parado

/** Frações, vírgula e por cento: escolher o corte e levar a bandeira (ou a tinta) ao lugar. */
export function QuadroPosicoes({ q, v, travado, parado, marks, mudar }: PropsDoCon<'posicoes'>) {
  const fixo = travado || parado
  const inteiros = q.ate - q.de
  const baixo = useFileirasBaixas(q.linhas.length, parado) && q.desenho === 'reta'
  const largura = baixo ? 330 : 500
  const muda = (linha: number, corte: number, onde: number) =>
    mudar(v.map((x, k) => (k === linha * 2 ? corte : k === linha * 2 + 1 ? onde : x)))
  return (
    <div className="flex flex-col gap-3">
      {q.linhas.map((l, i) => {
        const corte = v[i * 2] ?? -1
        const onde = v[i * 2 + 1] ?? 0
        const partes = l.cortes[corte] ?? 1
        const n = partes * inteiros
        const errado = marks.has(`linha-${i}`)
        const passo = largura / n
        const vai = (p: number) => muda(i, corte, Math.max(0, Math.min(n, p)))
        return (
          <div
            key={l.rotulo}
            role="group"
            aria-label={l.rotulo}
            className={cn(
              'flex items-center',
              baixo ? 'gap-3 px-3 py-2' : 'gap-4 px-4 py-2.5',
              errado && 'fg-wrong',
            )}
            style={{ ...CAIXA, ...(errado ? { boxShadow: ERRO } : {}) }}
          >
            <span className="grid shrink-0 place-items-center" style={{ width: baixo ? 56 : 84 }}>
              <Fracao texto={l.rotulo} tamanho={34} cor={COR.ilhaEscura} />
            </span>
            <div className={cn('flex flex-1 items-center', baixo ? 'gap-6' : 'flex-col gap-2')}>
              {parado || l.cortes.length < 2 ? null : (
                <span
                  className={cn('flex items-center', baixo ? 'flex-wrap gap-1.5' : 'gap-2')}
                  style={baixo ? { width: 162 } : undefined}
                >
                  <Rotulo tamanho={18} style={baixo ? { width: '100%' } : undefined}>
                    {baixo
                      ? 'Cortar em'
                      : q.desenho === 'reta'
                        ? 'Cortar cada inteiro em'
                        : 'Cortar a barra em'}
                  </Rotulo>
                  {l.cortes.map((c, k) => (
                    <BotaoCon
                      key={c}
                      rotulo={`Cortar em ${c} partes`}
                      aceso={corte === k}
                      disabled={fixo}
                      onClick={() => muda(i, k, 0)}
                      style={{
                        minWidth: baixo ? 50 : 54,
                        minHeight: 46,
                        fontSize: 22,
                        padding: baixo ? 0 : '2px 10px',
                      }}
                    >
                      {c}
                    </BotaoCon>
                  ))}
                </span>
              )}
              {q.desenho === 'reta' ? (
                <div className="relative" style={{ width: largura, height: 92 }}>
                  <svg
                    width={largura + 28}
                    height={92}
                    viewBox={`-14 0 ${largura + 28} 92`}
                    style={{ position: 'absolute', left: -14, top: 0 }}
                    aria-hidden="true"
                  >
                    <line
                      x1={-10}
                      y1={52}
                      x2={largura + 10}
                      y2={52}
                      stroke={COR.tinta}
                      strokeWidth={5}
                      strokeLinecap="round"
                    />
                    {contar(n + 1).map((k) => {
                      const cheio = k % partes === 0
                      return corte < 0 && !cheio ? null : (
                        <g key={k}>
                          <line
                            x1={k * passo}
                            x2={k * passo}
                            y1={cheio ? 38 : 43}
                            y2={cheio ? 66 : 61}
                            stroke={COR.tinta}
                            strokeWidth={cheio ? 5 : 3}
                            strokeLinecap="round"
                          />
                          {cheio ? (
                            <text
                              x={k * passo}
                              y={88}
                              textAnchor="middle"
                              style={{ ...BALOO, fontSize: 22 }}
                              fill={COR.tinta}
                            >
                              {q.de + k / partes}
                            </text>
                          ) : null}
                        </g>
                      )
                    })}
                    <g
                      transform={`translate(${onde * passo} 0)`}
                      style={{ transition: 'transform .2s' }}
                    >
                      <line y1={4} y2={52} stroke="#b45309" strokeWidth={5} strokeLinecap="round" />
                      <path d="M2 4L32 13L2 23Z" fill="#ea580c" />
                      <circle cy={52} r={7} fill="#ea580c" />
                    </g>
                  </svg>
                  {fixo || corte < 0
                    ? null
                    : contar(n + 1).map((k) => (
                        <button
                          key={k}
                          type="button"
                          aria-label={`Risco ${k}`}
                          tabIndex={-1}
                          onClick={() => vai(k)}
                          className="absolute cursor-pointer border-0 bg-transparent p-0"
                          style={{ left: k * passo - passo / 2, top: 0, width: passo, height: 70 }}
                        />
                      ))}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1" style={{ width: largura }}>
                  {q.inteiro ? (
                    <span
                      className="flex w-full items-center gap-2"
                      style={{ color: COR.cinzaTexto }}
                    >
                      <span style={{ flex: 1, height: 3, background: COR.borda }} />
                      <Rotulo tamanho={17}>a barra inteira: {q.inteiro}</Rotulo>
                      <span style={{ flex: 1, height: 3, background: COR.borda }} />
                    </span>
                  ) : null}
                  <span
                    className="flex w-full overflow-hidden"
                    style={{ height: 56, borderRadius: 12, boxShadow: `0 0 0 3px ${COR.tinta}` }}
                  >
                    {contar(n).map((k) => (
                      <button
                        key={k}
                        type="button"
                        aria-label={`Parte ${k + 1}${k < onde ? ', pintada' : ''}`}
                        disabled={fixo || corte < 0}
                        onClick={() => vai(onde === k + 1 ? k : k + 1)}
                        className="border-0 p-0"
                        style={{
                          flex: 1,
                          cursor: fixo ? 'default' : 'pointer',
                          background: k < onde ? COR.ilha : '#fff',
                          borderLeft: k ? `2.5px solid ${COR.tinta}` : undefined,
                        }}
                      />
                    ))}
                  </span>
                </div>
              )}
            </div>
            {parado || q.desenho === 'barra' ? null : (
              <span className="flex shrink-0 flex-col gap-2">
                <BotaoCon
                  claro
                  rotulo={`Um risco para a direita: ${l.rotulo}`}
                  disabled={corte < 0 || onde >= n}
                  onClick={() => vai(onde + 1)}
                  style={{ minWidth: 50, minHeight: 48, padding: 0, fontSize: 26 }}
                >
                  →
                </BotaoCon>
                <BotaoCon
                  claro
                  rotulo={`Um risco para a esquerda: ${l.rotulo}`}
                  disabled={corte < 0 || onde <= 0}
                  onClick={() => vai(onde - 1)}
                  style={{ minWidth: 50, minHeight: 48, padding: 0, fontSize: 26 }}
                >
                  ←
                </BotaoCon>
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** Uma fatia de pizza (ou a pizza inteira cortada, com as que já saíram em branco). */
function Pizza({
  corte,
  saiu = 0,
  lado,
  sozinhas,
}: Readonly<{ corte: number; saiu?: number; lado: number; sozinhas?: number }>) {
  const r = 46
  const ponta = (k: number) => {
    const a = (k / corte) * 2 * Math.PI - Math.PI / 2
    return [r * Math.cos(a), r * Math.sin(a)] as const
  }
  return (
    <svg viewBox="-50 -50 100 100" width={lado} height={lado} aria-hidden="true">
      <circle r={48} fill="#f1f5f9" stroke={COR.borda} strokeWidth={2} />
      {corte < 2 ? (
        <circle r={r} fill="#ffd166" stroke="#b45309" strokeWidth={4} />
      ) : (
        contar(corte).map((k) => {
          if (sozinhas === undefined ? k < saiu : k >= sozinhas) return null
          const [x1, y1] = ponta(k)
          const [x2, y2] = ponta(k + 1)
          const [mx, my] = ponta(k + 0.5)
          return (
            <g key={k}>
              <path
                d={`M0 0L${x1} ${y1}A${r} ${r} 0 ${corte === 1 ? 1 : 0} 1 ${x2} ${y2}Z`}
                fill="#ffd166"
                stroke="#b45309"
                strokeWidth={3}
                strokeLinejoin="round"
              />
              <circle cx={mx * 0.62} cy={my * 0.62} r={6} fill="#dc2626" />
            </g>
          )
        })
      )}
    </svg>
  )
}
/** Repartir as pizzas: escolher o corte e dar uma fatia a cada amigo por vez. */
export function QuadroPizzas({ q, v, travado, parado, marks, mudar }: PropsDoCon<'pizzas'>) {
  const [escolha = -1, rodadas = 0] = v
  const corte = q.cortes[escolha] ?? 1
  const sairam = rodadas * q.pessoas
  const total = corte * q.inteiros
  const errado = marks.has('corte')
  return (
    <div className="flex flex-col items-center gap-5">
      {parado ? null : (
        <div
          className={cn('flex items-center gap-2 px-4 py-2', errado && 'fg-wrong')}
          style={{ ...CAIXA, ...(errado ? { boxShadow: ERRO } : {}) }}
        >
          <Rotulo tamanho={19}>Cortar cada pizza em</Rotulo>
          {q.cortes.map((c, i) => (
            <BotaoCon
              key={c}
              rotulo={`Cortar cada pizza em ${c} fatias`}
              aceso={escolha === i}
              disabled={travado}
              onClick={() => mudar([i, 0])}
            >
              {c}
            </BotaoCon>
          ))}
        </div>
      )}
      <div
        className="flex items-center justify-center gap-4"
        role="img"
        aria-label={`${q.inteiros} pizzas, ${escolha < 0 ? 'ainda inteiras' : `com ${total - sairam} fatias na mesa`}`}
      >
        {contar(q.inteiros).map((i) => (
          <Pizza
            key={i}
            corte={escolha < 0 ? 1 : corte}
            saiu={Math.max(0, Math.min(corte, sairam - i * corte))}
            lado={Math.min(132, 520 / q.inteiros)}
          />
        ))}
      </div>
      <div className="flex items-end justify-center gap-4">
        {contar(q.pessoas).map((i) => (
          <div
            key={i}
            role="img"
            aria-label={`Amigo ${i + 1}: ${rodadas} fatias`}
            className="flex flex-col items-center gap-1"
          >
            <span
              className="flex flex-wrap items-center justify-center"
              style={{
                width: 138,
                height: 112,
                borderRadius: 60,
                background: '#fff',
                boxShadow: `inset 0 0 0 4px ${CORES_DO_CON[i % 5]}`,
              }}
            >
              {rodadas ? <Pizza corte={corte} sozinhas={rodadas} lado={98} /> : null}
            </span>
            <Rotulo tamanho={18}>amigo {i + 1}</Rotulo>
          </div>
        ))}
      </div>
      {parado ? null : (
        <div className="flex gap-3">
          <BotaoCon
            claro
            rotulo="Recolher uma fatia de cada um"
            disabled={rodadas < 1}
            onClick={() => mudar([escolha, rodadas - 1])}
          >
            Recolher
          </BotaoCon>
          <BotaoCon
            rotulo="Dar uma fatia a cada um"
            disabled={escolha < 0 || sairam + q.pessoas > total}
            onClick={() => mudar([escolha, rodadas + 1])}
          >
            Dar uma fatia a cada um
          </BotaoCon>
        </div>
      )}
    </div>
  )
}

/** Cortar as barras até os pedaços terem o mesmo tamanho. */
export function QuadroCortar({ q, v, parado, mudar }: PropsDoCon<'cortar'>) {
  const baixo = useFileirasBaixas(q.barras.length, parado)
  const largura = baixo ? 330 : 540
  return (
    <div className={cn('flex flex-col', baixo ? 'gap-3' : 'gap-6')}>
      {q.barras.map((b, i) => {
        const vezes = v[i] ?? 1
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: as barras são fixas
            key={i}
            className={cn('flex items-center', baixo ? 'gap-3 p-3' : 'gap-4 p-4')}
            style={CAIXA}
          >
            <span className="grid shrink-0 place-items-center" style={{ width: 60 }}>
              <Fracao texto={`${b.n}/${b.d}`} tamanho={36} cor={COR.ilhaEscura} />
            </span>
            <div className={cn('flex flex-1 items-center gap-3', !baixo && 'flex-col')}>
              <span className="relative shrink-0">
                <BarraDaFracao n={b.n * vezes} d={b.d * vezes} largura={largura} altura={76} />
                {contar(b.d - 1).map((k) => (
                  <span
                    key={k}
                    aria-hidden="true"
                    className="absolute"
                    style={{
                      left: ((k + 1) * largura) / b.d - 3,
                      top: -7,
                      width: 6,
                      height: 90,
                      borderRadius: 4,
                      background: COR.tinta,
                    }}
                  />
                ))}
              </span>
              {parado ? null : (
                <Contador
                  nome={`Cortes da barra ${i + 1}`}
                  disabled={false}
                  menos={vezes > 1 ? () => mudar(troca(v, i, vezes - 1)) : null}
                  mais={vezes < q.ate ? () => mudar(troca(v, i, vezes + 1)) : null}
                >
                  <Rotulo
                    tamanho={baixo ? 18 : 20}
                    style={{ width: baixo ? 104 : 260, textAlign: 'center', lineHeight: 1.15 }}
                  >
                    {vezes === 1 ? 'cada parte está inteira' : `cada parte cortada em ${vezes}`}
                  </Rotulo>
                </Contador>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Notas e moedas: montar a quantia, dar o troco ou repartir entre amigos. */
export function QuadroDinheiro({ q, v, travado, parado, mudar }: PropsDoCon<'dinheiro'>) {
  const fixo = travado || parado
  const total = totalDoDinheiro(q, v)
  const pessoas = q.modo === 'repartir' ? (q.pessoas ?? 1) : 1
  const resta = q.alvo - total * pessoas
  const postas = q.pecas.flatMap((p, i) => contar(v[i] ?? 0).map((k) => ({ p, i, k })))
  const mesa = (rotulo: string, escala: number, clica: boolean) => (
    <div
      role="group"
      aria-label={rotulo}
      className="flex flex-wrap content-center items-center justify-center gap-2 p-2.5"
      style={{ minHeight: pessoas > 1 ? 118 : 150, flex: 1 }}
    >
      {postas.map(({ p, i, k }) =>
        clica ? (
          <button
            key={`${i}-${k}`}
            type="button"
            aria-label={`Tirar ${reaisDoCon(p)}`}
            disabled={fixo}
            onClick={() => mudar(troca(v, i, (v[i] ?? 1) - 1))}
            className="border-0 bg-transparent p-0"
            style={{ cursor: fixo ? 'default' : 'pointer' }}
          >
            <Dinheiro valor={p} escala={escala} />
          </button>
        ) : (
          <Dinheiro key={`${i}-${k}`} valor={p} escala={escala} />
        ),
      )}
    </div>
  )
  return (
    <div className="flex flex-col items-center gap-5">
      {q.modo === 'repartir' ? (
        <>
          <span className="flex items-center gap-3 px-5 py-2.5" style={CAIXA}>
            <Rotulo tamanho={20}>Na mesa</Rotulo>
            <Numero tamanho={30}>{reaisDoCon(Math.max(0, resta))}</Numero>
          </span>
          <div className="flex w-full items-stretch justify-center gap-2.5">
            {contar(pessoas).map((i) => (
              <div
                key={i}
                className="flex flex-col items-center"
                style={{
                  ...CAIXA,
                  flex: 1,
                  boxShadow: `inset 0 0 0 4px ${CORES_DO_CON[i % 5]}`,
                  paddingBottom: 8,
                }}
              >
                {mesa(`Amigo ${i + 1}`, pessoas > 4 ? 0.72 : 0.85, false)}
                <Rotulo tamanho={18}>amigo {i + 1}</Rotulo>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="flex w-full items-stretch gap-3">
          {q.modo === 'troco' ? (
            <span
              className="flex flex-col items-center justify-center gap-1 px-4"
              style={{ ...CAIXA, background: COR.fundo3 }}
            >
              <Rotulo tamanho={18}>custa</Rotulo>
              <Numero tamanho={28}>{reaisDoCon(q.preco ?? 0)}</Numero>
            </span>
          ) : null}
          <div className="flex flex-1 flex-col items-center pt-3" style={CAIXA}>
            <Rotulo tamanho={18}>{q.modo === 'troco' ? 'o troco' : 'na mesa'}</Rotulo>
            {mesa(q.modo === 'troco' ? 'O troco' : 'Na mesa', 1, true)}
          </div>
          <span
            className="flex flex-col items-center justify-center gap-1 px-4"
            style={{ ...CAIXA, background: COR.amareloClaro, boxShadow: 'inset 0 0 0 3px #e8a317' }}
          >
            <Rotulo tamanho={18}>{q.modo === 'troco' ? 'chegou a' : 'você pôs'}</Rotulo>
            <Numero tamanho={28}>{reaisDoCon(total + (q.preco ?? 0))}</Numero>
            {q.modo === 'troco' ? <Rotulo tamanho={17}>pagou {reaisDoCon(q.alvo)}</Rotulo> : null}
          </span>
        </div>
      )}
      {parado ? null : (
        <div
          className="flex flex-wrap items-center justify-center gap-3"
          role="group"
          aria-label="Notas e moedas"
        >
          {q.pecas.map((p, i) => {
            const n = v[i] ?? 0
            const semMais = n >= 20 || (q.modo === 'repartir' && p * pessoas > resta)
            return (
              <button
                key={p}
                type="button"
                aria-label={pessoas > 1 ? `Dar ${reaisDoCon(p)} a cada um` : `Pôr ${reaisDoCon(p)}`}
                disabled={fixo || semMais}
                onClick={() => mudar(troca(v, i, n + 1))}
                className="grid place-items-center border-0 active:translate-y-1"
                style={{
                  minWidth: 78,
                  height: 72,
                  padding: '0 9px',
                  borderRadius: 18,
                  cursor: 'pointer',
                  opacity: semMais ? 0.4 : 1,
                  background: '#fff',
                  boxShadow: `inset 0 0 0 3px ${COR.ilhaLinha}, 0 5px 0 ${COR.ilhaLinha}`,
                }}
              >
                <Dinheiro valor={p} />
              </button>
            )
          })}
        </div>
      )}
      {parado || pessoas < 2 ? null : (
        <BotaoCon
          claro
          rotulo="Recolher a última peça de cada um"
          disabled={postas.length === 0}
          onClick={() => {
            const i = postas.at(-1)?.i ?? 0
            mudar(troca(v, i, (v[i] ?? 1) - 1))
          }}
        >
          Recolher
        </BotaoCon>
      )}
    </div>
  )
}

/** "copos" vira "copo", e "metros na rua", "metro na rua": para a coluna de 1. */
const noSingular = (coisa: string) => coisa.replace(/^(\S+?)s(?=\s|$)/, '$1')

/** Juntar a mesma quantia várias vezes e comparar com o outro preço, sem escrever o total. */
export function QuadroVezes({ q, v, parado, mudar }: PropsDoCon<'vezes'>) {
  const n = v[0] ?? 0
  // "Mais um suco", "mais uma parcela".
  const um = q.nome.endsWith('o') ? 'um' : 'uma'
  const maior = Math.max(q.contra?.valor ?? 0, q.valor * q.vezes)
  const escala = 600 / (maior * 1.12)
  const barra = (valor: number, cor: string, partes = 1) => (
    <span
      className="flex overflow-hidden"
      style={{ width: valor * escala, height: 62, borderRadius: 12, background: cor }}
    >
      {contar(partes).map((i) => (
        <span
          key={i}
          className="grid place-items-center overflow-hidden"
          style={{
            ...BALOO,
            flex: 1,
            fontSize: Math.min(22, (q.valor * escala) / 4.6),
            color: '#fff',
            borderLeft: i ? '3px solid #fff' : undefined,
          }}
        >
          {partes > 1 || !q.contra || valor !== q.contra.valor ? numeroDoCon(q.valor, 2) : ''}
        </span>
      ))}
    </span>
  )
  return (
    <div className="flex flex-col items-center gap-7">
      <div className="flex w-full flex-col gap-5 p-5" style={CAIXA}>
        {q.contra ? (
          <div className="flex flex-col gap-1.5">
            <Rotulo tamanho={20}>
              {q.contra.nome}: {reaisDoCon(q.contra.valor)}
            </Rotulo>
            {barra(q.contra.valor, '#0f766e')}
          </div>
        ) : null}
        <div className="flex flex-col gap-1.5">
          <Rotulo tamanho={20}>
            {n === 0
              ? `Nenh${um} ${q.nome} ainda`
              : `${n} ${q.nome}${n > 1 ? 's' : ''} de ${reaisDoCon(q.valor)}`}
          </Rotulo>
          <span className="flex" style={{ minHeight: 62 }}>
            {n ? barra(q.valor * n, '#c2410c', n) : null}
          </span>
        </div>
      </div>
      {parado ? null : (
        <div className="flex gap-3">
          <BotaoCon
            claro
            rotulo={`Tirar ${um} ${q.nome}`}
            disabled={n < 1}
            onClick={() => mudar([n - 1])}
          >
            Tirar {um}
          </BotaoCon>
          <BotaoCon
            rotulo={`Juntar mais ${um} ${q.nome}`}
            disabled={n >= q.vezes + 3}
            onClick={() => mudar([n + 1])}
          >
            Juntar mais {um} {q.nome}
          </BotaoCon>
        </div>
      )}
    </div>
  )
}

/** Dobro e triplo com barras iguais; com o total, a criança também acha quanto vale cada uma. */
export function QuadroRazao({ q, v, parado, marks, mudar }: PropsDoCon<'razao'>) {
  const cada = v.at(-1) ?? 1
  const daParte = marks.has('parte')
  return (
    <div className="flex flex-col gap-4">
      {q.linhas.map((l, i) => {
        const n = v[i] ?? 0
        const errado = marks.has(`linha-${i}`)
        return (
          <div
            key={l.nome}
            role="group"
            aria-label={`${l.nome}: ${n} barras`}
            className={cn('flex items-center gap-4 px-4 py-3', errado && 'fg-wrong')}
            style={{ ...CAIXA, ...(errado ? { boxShadow: ERRO } : {}) }}
          >
            <Numero
              tamanho={25}
              style={{
                width: Math.max(...q.linhas.map((x) => x.nome.length)) * 15 + 6,
                flexShrink: 0,
              }}
            >
              {l.nome}
            </Numero>
            <span className="flex flex-1 gap-1.5" style={{ minHeight: 60 }}>
              {contar(n).map((k) => (
                <span
                  key={k}
                  className="grid place-items-center"
                  style={{
                    ...BALOO,
                    width: n > 5 ? 60 : 72,
                    height: 60,
                    borderRadius: 12,
                    fontSize: 27,
                    color: COR.tinta,
                    background: ['#93c5fd', '#fdba74', '#86efac'][i % 3],
                    boxShadow: `inset 0 0 0 3px ${['#1d4ed8', '#c2410c', '#15803d'][i % 3]}`,
                  }}
                >
                  {cada}
                </span>
              ))}
            </span>
            {parado ? null : (
              <Contador
                nome={`barras de ${l.nome}`}
                disabled={false}
                menos={n > 0 ? () => mudar(troca(v, i, n - 1)) : null}
                mais={n < 6 ? () => mudar(troca(v, i, n + 1)) : null}
              >
                {null}
              </Contador>
            )}
          </div>
        )
      })}
      {q.total ? (
        <div className="flex items-center justify-center gap-4" style={{ whiteSpace: 'nowrap' }}>
          <span
            className="flex items-center gap-2 px-4 py-2.5"
            style={{ ...CAIXA, background: COR.fundo3 }}
          >
            <Rotulo tamanho={19}>ao todo</Rotulo>
            <Numero tamanho={26}>
              {q.total} {q.coisa}
            </Numero>
          </span>
          <span
            className={cn('flex items-center gap-3 px-4 py-2.5', daParte && 'fg-wrong')}
            style={{ ...CAIXA, ...(daParte ? { boxShadow: ERRO } : {}) }}
          >
            <Rotulo tamanho={19}>cada barra vale</Rotulo>
            {parado ? (
              <Numero tamanho={30}>{cada}</Numero>
            ) : (
              <Contador
                nome="valor de cada barra"
                disabled={false}
                menos={cada > 1 ? () => mudar(troca(v, v.length - 1, cada - 1)) : null}
                mais={cada < 200 ? () => mudar(troca(v, v.length - 1, cada + 1)) : null}
              >
                <Numero tamanho={30} style={{ width: 52, textAlign: 'center' }}>
                  {cada}
                </Numero>
              </Contador>
            )}
          </span>
        </div>
      ) : null}
    </div>
  )
}

/** A tabela da receita: a primeira coluna vem pronta, as outras crescem ou diminuem junto. */
export function QuadroProporcao({ q, v, parado, marks, mudar }: PropsDoCon<'proporcao'>) {
  const c = q.colunas.length - 1
  const celula = { padding: '10px 8px', textAlign: 'center' } as const
  return (
    <table
      style={{
        ...BALOO,
        width: CON_LARGURA,
        borderCollapse: 'separate',
        borderSpacing: 6,
        color: COR.tinta,
      }}
    >
      <thead>
        <tr>
          <th style={{ ...celula, width: 126 }}>
            <Rotulo tamanho={18}>para</Rotulo>
          </th>
          {q.colunas.map((n, j) => (
            <th
              key={n}
              scope="col"
              style={{
                ...celula,
                borderRadius: 16,
                fontSize: 23,
                background: j ? COR.ilha : COR.tinta,
                color: '#fff',
              }}
            >
              {n} {n === 1 ? noSingular(q.coisa) : q.coisa}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {q.linhas.map((l, i) => (
          <tr key={l.nome}>
            <th scope="row" style={{ ...celula, textAlign: 'left' }}>
              <Numero tamanho={24}>{l.nome}</Numero>
              {l.unidade ? (
                <Rotulo tamanho={17} style={{ display: 'block' }}>
                  {l.unidade}
                </Rotulo>
              ) : null}
            </th>
            <td style={{ ...celula, borderRadius: 16, background: '#fff', fontSize: 32 }}>
              {numeroDoCon(l.valores[0] ?? 0)}
            </td>
            {contar(c).map((j) => {
              const k = i * c + j
              const n = v[k] ?? 0
              const errado = marks.has(`celula-${k}`)
              return (
                <td
                  key={j}
                  className={errado ? 'fg-wrong' : undefined}
                  style={{
                    ...celula,
                    borderRadius: 16,
                    background: '#fff',
                    boxShadow: errado ? ERRO : `inset 0 0 0 3px ${COR.ilhaLinha}`,
                  }}
                >
                  {parado ? (
                    <Numero tamanho={32}>{numeroDoCon(n)}</Numero>
                  ) : (
                    <Contador
                      nome={`${l.nome} para ${q.colunas[j + 1]} ${q.coisa}`}
                      disabled={false}
                      menos={n >= l.passo ? () => mudar(troca(v, k, n - l.passo)) : null}
                      mais={n + l.passo <= 9999 ? () => mudar(troca(v, k, n + l.passo)) : null}
                    >
                      <Numero
                        tamanho={n > 999 ? 26 : 31}
                        style={{ width: 68, textAlign: 'center' }}
                      >
                        {numeroDoCon(n)}
                      </Numero>
                    </Contador>
                  )}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const PONTO_COLADO = /^[.,!?;:]/
/** Inventar a história: tocar em cada espaço e escolher a pessoa, a coisa ou o número. */
export function QuadroInventar({ q, v, travado, parado, marks, mudar }: PropsDoCon<'inventar'>) {
  const [aberta, abrir] = useState<number | null>(null)
  const fixo = travado || parado
  const lacunas = lacunasDaHistoria(q)
  const apontada = v.findIndex((_, i) => marks.has(`lacuna-da-historia-${i}`))
  const vazia = v.indexOf(-1)
  const atual =
    apontada >= 0 && v[apontada] === -1 ? apontada : (aberta ?? (vazia >= 0 ? vazia : 0))
  const escreve = (i: number) => {
    const parte = lacunas[i]
    const n = v[i] ?? -1
    if (!parte || n < 0) return null
    if ('opcoes' in parte) return parte.opcoes[n] ?? null
    if (!('numero' in parte)) return null
    return parte.numero.jeito === 'centavos' ? reaisDoCon(n) : numeroDoCon(n)
  }
  const parte = lacunas[atual]
  const proxima = v.findIndex((x, i) => x < 0 && i !== atual)
  let lacuna = -1
  return (
    <div className="flex flex-col items-center gap-6">
      <p
        className="m-0 w-full"
        style={{
          ...BALOO,
          fontWeight: 700,
          fontSize: 28,
          lineHeight: 1.75,
          color: COR.tinta,
          padding: '14px 24px',
          borderRadius: 24,
          background: COR.amareloClaro,
          boxShadow: 'inset 0 0 0 3px #e8a317',
        }}
      >
        {q.partes.map((p, k) => {
          if ('texto' in p) {
            const texto = p.texto.replace(PONTO_COLADO, '')
            return texto ? (
              // biome-ignore lint/suspicious/noArrayIndexKey: os pedaços da história são fixos
              <span key={k}>{`${k && texto === p.texto ? ' ' : ''}${texto}`}</span>
            ) : null
          }
          // O ponto que vem logo depois do espaço vai junto: sozinho, ele caía na linha de baixo.
          const depois = q.partes[k + 1]
          const ponto =
            depois && 'texto' in depois ? (PONTO_COLADO.exec(depois.texto)?.[0] ?? '') : ''
          lacuna++
          const i = lacuna
          const texto = escreve(i)
          const daqui = !fixo && atual === i
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: os pedaços da história são fixos
            <Fragment key={k}>
              {k ? ' ' : ''}
              <span className="whitespace-nowrap">
                <button
                  type="button"
                  aria-label={texto ? `Trocar: ${texto}` : `Espaço ${i + 1}, ainda vazio`}
                  aria-pressed={daqui}
                  disabled={fixo}
                  onClick={() => abrir(i)}
                  className={cn('border-0', marks.has(`lacuna-da-historia-${i}`) && 'fg-wrong')}
                  style={{
                    font: 'inherit',
                    lineHeight: 1.35,
                    minWidth: 88,
                    padding: '0 12px',
                    borderRadius: 14,
                    cursor: fixo ? 'default' : 'pointer',
                    color: COR.ilhaEscura,
                    background: '#fff',
                    boxShadow: daqui
                      ? `0 0 0 4px ${COR.amarelo}, inset 0 0 0 3px ${COR.ilha}`
                      : `inset 0 0 0 3px ${texto ? COR.ilha : COR.borda}`,
                  }}
                >
                  {texto ?? '…'}
                </button>
                {ponto}
              </span>
            </Fragment>
          )
        })}
      </p>
      {parado || !parte ? null : 'opcoes' in parte ? (
        <div
          className="flex flex-wrap items-center justify-center gap-3"
          role="group"
          aria-label={`Escolhas do espaço ${atual + 1}`}
        >
          {parte.opcoes.map((texto, n) => (
            <BotaoCon
              key={texto}
              rotulo={texto}
              aceso={v[atual] === n}
              onClick={() => {
                mudar(troca(v, atual, n))
                abrir(proxima >= 0 ? proxima : atual)
              }}
              style={{ minHeight: 62, fontSize: 25 }}
            >
              {texto}
            </BotaoCon>
          ))}
        </div>
      ) : 'numero' in parte ? (
        <div className="flex flex-col items-center gap-4">
          <EscolheNumero
            key={atual}
            regra={parte.numero}
            valor={v[atual] ?? -1}
            texto={escreve(atual)}
            mudar={(n) => {
              mudar(troca(v, atual, n))
              abrir(atual)
            }}
          />
          {proxima >= 0 && (v[atual] ?? -1) >= 0 ? (
            <BotaoCon rotulo="Ir para o próximo espaço" onClick={() => abrir(proxima)}>
              Próximo espaço
            </BotaoCon>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
/** Menos e mais, com um salto grande quando há muitos números para escolher. */
function EscolheNumero({
  regra,
  valor,
  texto,
  mudar,
}: Readonly<{
  regra: Readonly<{ min: number; max: number; passo: number }>
  valor: number
  texto: string | null
  mudar: (n: number) => void
}>) {
  const { min, max, passo } = regra
  const salto = (max - min) / passo > 12 ? passo * 5 : 0
  const base = valor < 0 ? null : valor
  const anda = (quanto: number) => () =>
    mudar(base === null ? min : Math.max(min, Math.min(max, base + quanto)))
  const botao = (sinal: string, rotulo: string, quanto: number, liga: boolean) => (
    <BotaoCon
      claro
      rotulo={rotulo}
      disabled={!liga}
      onClick={anda(quanto)}
      style={{ minWidth: 68, minHeight: 64, fontSize: 32, padding: 0 }}
    >
      {sinal}
    </BotaoCon>
  )
  return (
    <div
      className="flex items-center justify-center gap-3"
      role="group"
      aria-label="Escolha o número"
    >
      {salto ? botao('− −', 'Muito menos', -salto, base !== null && base > min) : null}
      {botao('−', 'Menos', -passo, base !== null && base > min)}
      <span
        className="grid place-items-center"
        style={{ ...CAIXA, minWidth: 170, height: 72, padding: '0 14px' }}
      >
        <Numero tamanho={36}>{texto ?? '?'}</Numero>
      </span>
      {botao('+', 'Mais', passo, base === null || base < max)}
      {salto ? botao('+ +', 'Muito mais', salto, base === null || base < max) : null}
    </div>
  )
}
