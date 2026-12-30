'use client'

import { useEffect, useRef, useState } from 'react'

/** O número como a criança o lê nas perguntas: com o sinal de menos de verdade. */
const numero = (n: number, centavos = false) =>
  n
    .toLocaleString('pt-BR', {
      minimumFractionDigits: centavos && !Number.isInteger(n) ? 2 : 0,
      maximumFractionDigits: 2,
    })
    .replace('-', '−')

/** As linhas do gráfico em números redondos: de 1, 2 ou 5 em 5, com no máximo cinco. */
export function eixoRedondo(menor: number, maior: number): number[] {
  const vao = Math.max(maior - menor, 1)
  const potencia = 10 ** Math.floor(Math.log10(vao / 4))
  const passo = ([1, 2, 5, 10].find((n) => vao / (n * potencia) <= 4.6) ?? 10) * potencia
  // Contagem não tem linha no meio voto.
  const certo = Number.isInteger(menor) && Number.isInteger(maior) ? Math.max(1, passo) : passo
  const de = Math.ceil(menor / certo) * certo
  const linhas: number[] = []
  for (let v = de; v <= maior + certo * 0.01; v += certo) linhas.push(Math.round(v * 100) / 100)
  return linhas
}

/** Um nome comprido embaixo da barra quebra em duas linhas. */
function duasLinhas(nome: string, cabem: number): string[] {
  if (nome.length <= cabem || !nome.includes(' ')) return [nome]
  const meio = nome.length / 2
  const corte = [...nome.matchAll(/ /g)]
    .map((m) => m.index)
    .sort((a, b) => Math.abs(a - meio) - Math.abs(b - meio))[0]
  return corte === undefined ? [nome] : [nome.slice(0, corte), nome.slice(corte + 1)]
}

/**
 * A largura do desenho acompanha a da janela até `cheia`: no celular o gráfico fica mais estreito, e
 * a letra continua do mesmo tamanho em vez de encolher junto.
 */
function useLarguraDoDesenho(cheia: number) {
  const caixa = useRef<HTMLElement>(null)
  const [largura, setLargura] = useState(cheia)
  useEffect(() => {
    const el = caixa.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ver = new ResizeObserver(([medida]) => {
      const agora = Math.round(medida?.contentRect.width ?? 0)
      if (agora) setLargura(Math.min(cheia, Math.max(260, agora)))
    })
    ver.observe(el)
    return () => ver.disconnect()
  }, [cheia])
  return [caixa, largura] as const
}

/** Barras em pé, com o valor em cima e a destacada no azul forte. */
export function BarrasDoPc({
  titulo,
  barras,
  destaque,
  linha,
  maximo,
  unidade = '',
  centavos = false,
}: {
  titulo: string
  barras: readonly { nome: string; valor: number }[]
  /** A posição da barra de que a missão fala. */
  destaque?: number | readonly number[]
  /** Uma marca que atravessa o gráfico: a metade dos votos, a meta. */
  linha?: { valor: number; nome: string }
  /** Mantém a escala enquanto os valores mudam. */
  maximo?: number
  unidade?: string
  /** Valores em reais: 665,5 sai "665,50". */
  centavos?: boolean
}) {
  const [caixa, W] = useLarguraDoDesenho(640)
  const H = 290
  const x0 = W < 480 ? 52 : 78
  const valores = barras.map((b) => b.valor)
  const maior = Math.max(1, maximo ?? 0, linha?.valor ?? 0, ...valores)
  const menor = Math.min(0, ...valores)
  const teto = maior + (maior - menor) * 0.14
  const chao = menor < 0 ? menor - (maior - menor) * 0.12 : 0
  const y = (v: number) => 20 + ((teto - v) / (teto - chao)) * (H - 76)
  const passo = (W - x0 - 16) / barras.length
  const largura = Math.min(96, passo * 0.66)
  const letra = barras.length > 7 || passo < 60 ? 16 : 20
  const base = y(0)
  return (
    <figure ref={caixa} className="kz-grafico-do-pc" data-apertado={passo < 48 || undefined}>
      <figcaption>
        {titulo}
        {/* O nome da linha fica fora do desenho: em cima das barras ele sumia. */}
        {linha ? <span data-marca>{linha.nome}</span> : null}
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${titulo}: ${barras.map((b) => `${b.nome}, ${numero(b.valor, centavos)}${unidade}`).join('; ')}`}
      >
        {eixoRedondo(menor, maior).map((v) => (
          <g key={v}>
            <path d={`M${x0} ${y(v)}H${W - 8}`} data-linha />
            <text x={x0 - 10} y={y(v) + 6} textAnchor="end" data-eixo>
              {numero(v)}
            </text>
          </g>
        ))}
        {barras.map((b, i) => {
          const x = x0 + passo * i + (passo - largura) / 2
          const alto = Math.min(y(b.valor), base)
          const altura = Math.abs(y(b.valor) - base)
          const nomes = duasLinhas(b.nome, Math.floor(passo / (letra * 0.56)))
          return (
            <g
              key={b.nome}
              data-destaque={
                (typeof destaque === 'number' ? i === destaque : destaque?.includes(i)) || undefined
              }
            >
              <rect
                x={x}
                y={alto}
                width={largura}
                height={altura}
                rx={Math.min(10, largura / 4, altura / 2)}
              />
              {/* A linha passa na frente da barra e atrás do número. */}
              {linha ? (
                <path
                  d={`M${x0 + passo * i} ${y(linha.valor)}h${i === barras.length - 1 ? W - 8 - x0 - passo * i : passo}`}
                  data-marca
                />
              ) : null}
              <text x={x + largura / 2} y={b.valor < 0 ? alto + altura + 20 : alto - 8} data-valor>
                {numero(b.valor, centavos)}
                {unidade}
              </text>
              {nomes.map((n, l) => (
                <text
                  key={n}
                  x={x + largura / 2}
                  y={H - (nomes.length > 1 ? 24 : 12) + l * 19}
                  fontSize={nomes.length > 1 ? Math.min(letra, 17) : letra}
                  data-nome
                >
                  {n}
                </text>
              ))}
            </g>
          )
        })}
        <path d={`M${x0} ${base}H${W - 8}`} data-base />
      </svg>
    </figure>
  )
}

/** Da mínima à máxima de cada dia: o tamanho da barra é a variação. */
export function FaixasDoPc({
  titulo,
  dias,
  escolhido,
  unidade = '°',
}: {
  titulo: string
  dias: readonly { nome: string; min: number; max: number }[]
  escolhido?: number
  unidade?: string
}) {
  const [caixa, W] = useLarguraDoDesenho(620)
  const H = 300
  const x0 = W < 480 ? 52 : 70
  const menor = Math.min(...dias.map((d) => d.min))
  const maior = Math.max(...dias.map((d) => d.max))
  const folga = Math.max(1, maior - menor) * 0.16
  const [chao, teto] = [menor - folga, maior + folga]
  const y = (v: number) => 14 + ((teto - v) / (teto - chao)) * (H - 66)
  const passo = (W - x0 - 10) / dias.length
  const largura = Math.min(76, passo * 0.5)
  return (
    <figure
      ref={caixa}
      className="kz-grafico-do-pc"
      data-tipo="faixas"
      data-apertado={passo < 48 || undefined}
    >
      <figcaption>{titulo}</figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${titulo}: ${dias.map((d) => `${d.nome}, de ${numero(d.min)} a ${numero(d.max)} graus`).join('; ')}`}
      >
        {eixoRedondo(menor, maior).map((v) => (
          <g key={v}>
            <path d={`M${x0} ${y(v)}H${W - 6}`} data-linha data-zero={v === 0 || undefined} />
            <text x={x0 - 10} y={y(v) + 6} textAnchor="end" data-eixo>
              {numero(v)}
              {unidade}
            </text>
          </g>
        ))}
        {dias.map((d, i) => {
          const x = x0 + passo * i + (passo - largura) / 2
          const meio = x + largura / 2
          return (
            <g key={d.nome} data-destaque={i === escolhido || undefined}>
              <rect
                x={x}
                y={y(d.max)}
                width={largura}
                height={Math.max(4, y(d.min) - y(d.max))}
                rx={10}
              />
              <text x={meio} y={y(d.max) - 8}>
                {numero(d.max)}
                {unidade}
              </text>
              <text x={meio} y={y(d.min) + 21}>
                {numero(d.min)}
                {unidade}
              </text>
              <text x={meio} y={H - 6} fontSize={dias.length > 5 || passo < 60 ? 16 : 20} data-nome>
                {d.nome}
              </text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
}
