import type { ReactNode } from 'react'
import { AZUL, AZUL_CLARO, CINZA, lista, num, TINTA, Txt, txt, type Valores } from './formas'

/**
 * Os desenhos da prova do Inventor (OBMEP 1 · 2ª fase), numa área de 520 × 300. Os parâmetros vêm
 * do conteúdo; nenhum desenho mostra a resposta.
 */

const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

const MADEIRA = '#f5c98b'
const VERDE = '#16a34a'
const VERMELHO = '#ef4444'
const CLARA = '#f6e7c8'
const ESCURA = '#8a5a3c'

/** A barra da coleção inteira e os dois cartões das doações, em ordem. */
function BarraFracoes({ v }: Readonly<{ v: Valores }>) {
  const cartoes: [string, readonly string[]][] = [
    ['1º', lista<string>(v, 'primeiro', ['um terço', 'para a irmã'])],
    ['2º', lista<string>(v, 'segundo', ['um quarto do', 'que sobrou', 'para o amigo'])],
  ]
  return (
    <>
      <Txt x={260} y={40} size={26}>
        {`${num(v, 'total', 120)} ${txt(v, 'coisa', 'figurinhas')}`}
      </Txt>
      <rect
        x={30}
        y={56}
        width={460}
        height={64}
        rx={10}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={4}
      />
      {cartoes.map(([ordem, linhas], k) => {
        const x = 24 + k * 260
        return (
          <g key={ordem}>
            <rect
              x={x}
              y={146}
              width={212}
              height={136}
              rx={14}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={x + 106} y={178} size={26} fill={AZUL}>
              {ordem}
            </Txt>
            {linhas.slice(0, 3).map((linha, i) => (
              <Txt key={linha} x={x + 106} y={208 + i * 26} size={21} weight={700}>
                {linha}
              </Txt>
            ))}
          </g>
        )
      })}
      <path
        d="M244 214 H270 M262 205 L272 214 L262 223"
        fill="none"
        stroke={CINZA}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  )
}

/** Uma cadeira vista de cima, centrada em (x, y), deitada ou em pé. */
function Cadeira({ x, y, deitada }: Readonly<{ x: number; y: number; deitada: boolean }>) {
  const w = deitada ? 34 : 16,
    h = deitada ? 16 : 34
  return (
    <rect
      x={x - w / 2}
      y={y - h / 2}
      width={w}
      height={h}
      rx={5}
      fill={AZUL}
      stroke={TINTA}
      strokeWidth={2.5}
    />
  )
}

/** Mesas em fila, vistas de cima, com uma cadeira em cima e outra embaixo de cada mesa e uma em
 * cada ponta. */
function Fila({ x0, mesas }: Readonly<{ x0: number; mesas: number }>) {
  const lado = 56,
    y0 = 118,
    fim = x0 + mesas * lado
  return (
    <>
      {contagem(mesas).map((i) => (
        <g key={i}>
          <Cadeira x={x0 + i * lado + lado / 2} y={y0 - 14} deitada />
          <Cadeira x={x0 + i * lado + lado / 2} y={y0 + lado + 14} deitada />
        </g>
      ))}
      <Cadeira x={x0 - 14} y={y0 + lado / 2} deitada={false} />
      <Cadeira x={fim + 14} y={y0 + lado / 2} deitada={false} />
      {contagem(mesas).map((i) => (
        <rect
          key={i}
          x={x0 + i * lado}
          y={y0}
          width={lado}
          height={lado}
          fill={MADEIRA}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
    </>
  )
}

/** Uma mesa sozinha e uma fila de mesas juntas, com as cadeiras. */
function Mesas({ v }: Readonly<{ v: Valores }>) {
  const fila = entre(num(v, 'fila', 3), 2, 5)
  const centro = 350
  const x0 = centro - (fila * 56) / 2
  return (
    <>
      <Fila x0={67} mesas={1} />
      <Txt x={95} y={236} size={24}>
        1 mesa
      </Txt>
      <Txt x={95} y={264} size={20} fill={CINZA} weight={700}>
        4 cadeiras
      </Txt>
      <path d="M196 40 V270" stroke="#cbd5e1" strokeWidth={3} strokeDasharray="8 8" />
      <Fila x0={x0} mesas={fila} />
      <Txt x={centro} y={236} size={24}>
        {`${fila} mesas juntas`}
      </Txt>
      <Txt x={centro} y={264} size={20} fill={CINZA} weight={700}>
        {`${2 * fila + 2} cadeiras`}
      </Txt>
    </>
  )
}

/** O quadrado 3 × 3 com alguns números e a casa perguntada. */
function QuadradoMagico({ v }: Readonly<{ v: Valores }>) {
  const casas = lista<readonly number[]>(v, 'casas', [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ])
  const [ml, mc] = lista<number>(v, 'marcada', [-1, -1])
  const lado = 76,
    x0 = 36,
    y0 = 36
  return (
    <>
      {contagem(3).map((l) =>
        contagem(3).map((c) => {
          const n = casas[l]?.[c] ?? 0
          const marcada = l === ml && c === mc
          const x = x0 + c * lado,
            y = y0 + l * lado
          return (
            <g key={`${l}-${c}`}>
              <rect
                x={x}
                y={y}
                width={lado}
                height={lado}
                fill={n ? AZUL_CLARO : '#fff'}
                stroke={TINTA}
                strokeWidth={3}
              />
              {marcada ? (
                <>
                  <rect
                    x={x + 8}
                    y={y + 8}
                    width={lado - 16}
                    height={lado - 16}
                    rx={8}
                    fill="#fff"
                    stroke={AZUL}
                    strokeWidth={3}
                    strokeDasharray="8 6"
                  />
                  <Txt x={x + lado / 2} y={y + lado / 2 + 14} size={38} fill={AZUL}>
                    ?
                  </Txt>
                </>
              ) : n ? (
                <Txt x={x + lado / 2} y={y + lado / 2 + 14} size={40}>
                  {n}
                </Txt>
              ) : null}
            </g>
          )
        }),
      )}
      <rect
        x={x0}
        y={y0}
        width={3 * lado}
        height={3 * lado}
        fill="none"
        stroke={TINTA}
        strokeWidth={5}
      />
      {[
        'números de 1 a 9,',
        'um em cada casa',
        '',
        'a mesma soma em',
        'cada linha, coluna',
        'e diagonal',
      ].map((linha, i) =>
        linha ? (
          <Txt
            key={linha}
            x={296}
            y={92 + i * 30}
            size={22}
            fill={CINZA}
            anchor="start"
            weight={700}
          >
            {linha}
          </Txt>
        ) : null,
      )}
    </>
  )
}

/** Uma peça com uma letra, centrada em (x, y). */
function Peca({
  x,
  y,
  letra,
  lado,
  cor = AZUL_CLARO,
  borda = TINTA,
}: Readonly<{ x: number; y: number; letra: string; lado: number; cor?: string; borda?: string }>) {
  return (
    <>
      <rect
        x={x - lado / 2}
        y={y - lado / 2}
        width={lado}
        height={lado}
        rx={10}
        fill={cor}
        stroke={borda}
        strokeWidth={borda === TINTA ? 3 : 5}
      />
      <Txt x={x} y={y + lado * 0.22} size={lado * 0.6}>
        {letra}
      </Txt>
    </>
  )
}

/** As letras do código e um exemplo que vale e outro que não vale. */
function Codigos({ v }: Readonly<{ v: Valores }>) {
  const letras = lista<string>(v, 'letras', ['A', 'B', 'C']).slice(0, 4)
  const exemplos: [string, boolean][] = [
    [txt(v, 'vale', 'ABA'), true],
    [txt(v, 'naoVale', 'AAB'), false],
  ]
  return (
    <>
      {letras.map((letra, i) => (
        <Peca
          key={letra}
          x={260 + (i - (letras.length - 1) / 2) * 96}
          y={66}
          letra={letra}
          lado={68}
          cor="#fff"
        />
      ))}
      {exemplos.map(([codigo, vale], k) => {
        const cx = 140 + k * 240
        const chars = codigo.slice(0, 5).split('')
        const repetida = (i: number) =>
          !vale && (chars[i] === chars[i - 1] || chars[i] === chars[i + 1])
        return (
          <g key={codigo}>
            {chars.map((letra, i) => (
              <Peca
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a chave da letra no código
                key={i}
                x={cx + (i - (chars.length - 1) / 2) * 58}
                y={176}
                letra={letra}
                lado={52}
                borda={repetida(i) ? VERMELHO : TINTA}
              />
            ))}
            <circle cx={cx - 40} cy={250} r={16} fill={vale ? VERDE : VERMELHO} />
            <path
              d={
                vale
                  ? `M${cx - 48} 250 L${cx - 42} 257 L${cx - 31} 243`
                  : `M${cx - 46} 244 L${cx - 34} 256 M${cx - 34} 244 L${cx - 46} 256`
              }
              fill="none"
              stroke="#fff"
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Txt x={cx - 16} y={258} size={22} anchor="start" fill={vale ? VERDE : VERMELHO}>
              {vale ? 'vale' : 'não vale'}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

/** O tabuleiro como o de xadrez, com casas tiradas, e um dominó ao lado. */
function XadrezCantos({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'lado', 4), 2, 6)
  const tirados = lista<readonly number[]>(v, 'tirados', [])
  const tirada = (l: number, c: number) => tirados.some((t) => t[0] === l && t[1] === c)
  const lado = Math.floor(224 / n),
    x0 = 40,
    y0 = 38
  return (
    <>
      {contagem(n).map((l) =>
        contagem(n).map((c) => {
          const x = x0 + c * lado,
            y = y0 + l * lado
          if (tirada(l, c))
            return (
              <g key={`${l}-${c}`}>
                <rect
                  x={x + 3}
                  y={y + 3}
                  width={lado - 6}
                  height={lado - 6}
                  fill="#fff"
                  stroke={CINZA}
                  strokeWidth={2.5}
                  strokeDasharray="6 5"
                />
                <path
                  d={`M${x + 16} ${y + 16} L${x + lado - 16} ${y + lado - 16} M${x + lado - 16} ${y + 16} L${x + 16} ${y + lado - 16}`}
                  stroke={CINZA}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              </g>
            )
          return (
            <rect
              key={`${l}-${c}`}
              x={x}
              y={y}
              width={lado}
              height={lado}
              fill={(l + c) % 2 === 0 ? CLARA : ESCURA}
              stroke={TINTA}
              strokeWidth={2}
            />
          )
        }),
      )}
      <rect x={330} y={100} width={56} height={56} fill={CLARA} stroke={TINTA} strokeWidth={2} />
      <rect x={386} y={100} width={56} height={56} fill={ESCURA} stroke={TINTA} strokeWidth={2} />
      <rect
        x={326}
        y={96}
        width={120}
        height={64}
        rx={10}
        fill="none"
        stroke={AZUL}
        strokeWidth={5}
      />
      <Txt x={386} y={196} size={24} fill={AZUL}>
        um dominó
      </Txt>
      <rect
        x={330}
        y={236}
        width={28}
        height={28}
        fill="#fff"
        stroke={CINZA}
        strokeWidth={2.5}
        strokeDasharray="6 5"
      />
      <Txt x={368} y={258} size={20} fill={CINZA} anchor="start" weight={700}>
        casa tirada
      </Txt>
    </>
  )
}

/** O retângulo quadriculado com um pedaço recortado (tracejado) em cada canto. */
function Recortes({ v }: Readonly<{ v: Valores }>) {
  const w = entre(num(v, 'comprimento', 10), 4, 12),
    h = entre(num(v, 'altura', 8), 4, 9)
  const cw = entre(num(v, 'corteComprimento', 2), 1, Math.floor(w / 2) - 1),
    ch = entre(num(v, 'corteAltura', 1), 1, Math.floor(h / 2) - 1)
  const q = 24,
    x0 = 260 - (w * q) / 2,
    y0 = 60
  const cortada = (c: number, l: number) => (c < cw || c >= w - cw) && (l < ch || l >= h - ch)
  const pontos: [number, number][] = [
    [cw, 0],
    [w - cw, 0],
    [w - cw, ch],
    [w, ch],
    [w, h - ch],
    [w - cw, h - ch],
    [w - cw, h],
    [cw, h],
    [cw, h - ch],
    [0, h - ch],
    [0, ch],
    [cw, ch],
  ]
  return (
    <>
      {contagem(h).map((l) =>
        contagem(w).map((c) => (
          <rect
            key={`${l}-${c}`}
            x={x0 + c * q}
            y={y0 + l * q}
            width={q}
            height={q}
            fill={cortada(c, l) ? '#fff' : AZUL_CLARO}
            stroke={cortada(c, l) ? CINZA : '#fff'}
            strokeWidth={cortada(c, l) ? 1.5 : 1.5}
            strokeDasharray={cortada(c, l) ? '4 4' : undefined}
          />
        )),
      )}
      <path
        d={`M${pontos.map(([c, l]) => `${x0 + c * q} ${y0 + l * q}`).join(' L')} Z`}
        fill="none"
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path
        d={`M${x0} 46 H${x0 + w * q} M${x0} 38 V54 M${x0 + w * q} 38 V54`}
        stroke={CINZA}
        strokeWidth={2.5}
      />
      <Txt x={260} y={32} size={20} fill={CINZA} weight={700}>
        {`${w} quadradinhos`}
      </Txt>
      <path
        d={`M${x0 - 14} ${y0} V${y0 + h * q} M${x0 - 22} ${y0} H${x0 - 6} M${x0 - 22} ${y0 + h * q} H${x0 - 6}`}
        stroke={CINZA}
        strokeWidth={2.5}
      />
      <Txt x={x0 - 26} y={y0 + (h * q) / 2 + 8} size={24} fill={CINZA} anchor="end">
        {h}
      </Txt>
      <rect
        x={186}
        y={266}
        width={22}
        height={22}
        fill="#fff"
        stroke={CINZA}
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />
      <Txt x={218} y={284} size={19} fill={CINZA} anchor="start" weight={700}>
        pedaço recortado
      </Txt>
    </>
  )
}

export const DESENHOS_INVENTOR_FASE2: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'in2-barra-fracoes': BarraFracoes,
  'in2-mesas': Mesas,
  'in2-quadrado-magico': QuadradoMagico,
  'in2-codigos': Codigos,
  'in2-xadrez-cantos': XadrezCantos,
  'in2-recortes': Recortes,
}
