import type { ReactNode } from 'react'
import {
  AZUL,
  AZUL_CLARO,
  CINZA,
  FORMAS,
  lista,
  num,
  ROTACAO_DA_SETA,
  SetaDesenho,
  TINTA,
  Txt,
  txt,
  type Valores,
} from './formas'

/** 0, 1, …, n − 1: as posições de peças iguais (a chave é a posição, que não muda). */
const contagem = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i)

/**
 * Os desenhos da prova Mirim 1 · 1ª fase (canvas revisado), todos numa área de 520 × 300. Os
 * parâmetros vêm do conteúdo; nenhum desenho mostra a resposta.
 */

function Centenas({ v }: Readonly<{ v: Valores }>) {
  const c = Math.min(5, num(v, 'centenas', 5)),
    d = Math.min(6, num(v, 'dezenas', 4)),
    u = Math.min(4, num(v, 'unidades', 2))
  const xu = 34 + d * 52 + 30
  return (
    <>
      {contagem(c).map((i) => {
        const x = 20 + i * 98
        return (
          <g key={`c${x}`}>
            <rect
              x={x}
              y={14}
              width={88}
              height={88}
              rx={10}
              fill={AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={3.5}
            />
            <Txt x={x + 44} y={70} size={28}>
              100
            </Txt>
          </g>
        )
      })}
      {contagem(d).map((i) => {
        const x = 34 + i * 52
        return (
          <g key={`d${x}`}>
            <rect
              x={x}
              y={126}
              width={38}
              height={130}
              rx={7}
              fill="#bfe3cf"
              stroke={TINTA}
              strokeWidth={3.5}
            />
            <Txt x={x + 19} y={198} size={20}>
              10
            </Txt>
          </g>
        )
      })}
      {contagem(u).map((i) => {
        const x = xu + i * 62
        return (
          <g key={`u${x}`}>
            <circle cx={x} cy={192} r={24} fill="#ffc02e" stroke={TINTA} strokeWidth={3.5} />
            <Txt x={x} y={201} size={24}>
              1
            </Txt>
          </g>
        )
      })}
      {d > 0 ? (
        <Txt x={34 + (d * 52 - 14) / 2} y={288} size={22} fill={CINZA}>
          dezenas
        </Txt>
      ) : null}
      {u > 0 ? (
        <Txt x={xu + ((u - 1) * 62) / 2} y={288} size={22} fill={CINZA}>
          unidades
        </Txt>
      ) : null}
    </>
  )
}

function Escondido({ v }: Readonly<{ v: Valores }>) {
  const a = num(v, 'a', 5),
    total = num(v, 'total', 9),
    sinal = txt(v, 'sinal', '+')
  return (
    <>
      <Txt x={80} y={170} size={110}>
        {a}
      </Txt>
      <Txt x={160} y={165} size={86}>
        {sinal}
      </Txt>
      <rect
        x={205}
        y={70}
        width={120}
        height={120}
        rx={20}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={6}
        strokeDasharray="14 10"
      />
      <Txt x={265} y={158} size={80} fill={AZUL}>
        ?
      </Txt>
      <Txt x={372} y={165} size={86}>
        =
      </Txt>
      <Txt x={452} y={170} size={110}>
        {total}
      </Txt>
      {contagem(Math.min(a, 10)).map((i) => (
        <circle
          key={`a${i}`}
          cx={30 + (i % 5) * 26}
          cy={236 + Math.floor(i / 5) * 28}
          r={10}
          fill={TINTA}
        />
      ))}
      {contagem(Math.min(total, 10)).map((i) => (
        <circle
          key={`t${i}`}
          cx={372 + (i % 5) * 26}
          cy={236 + Math.floor(i / 5) * 28}
          r={10}
          fill={TINTA}
        />
      ))}
    </>
  )
}

function Colar({ v }: Readonly<{ v: Valores }>) {
  const ordem = lista<string>(v, 'ordem', ['estrela', 'lua', 'sol']).filter((f) => f in FORMAS)
  const mostra = Math.min(6, num(v, 'mostra', 6)),
    pergunta = num(v, 'pergunta', 11)
  return (
    <>
      <path d="M14 70 Q240 150 470 70" fill="none" stroke="#7a5a2b" strokeWidth={4} />
      {contagem(mostra).map((i) => {
        const x = 40 + i * 78,
          t = (x - 242) / 228,
          y = Math.round(70 + 40 * (1 - t * t))
        return (
          <g key={`conta${x}`}>
            <g transform={`translate(${x} ${y}) scale(1.42)`}>
              {FORMAS[ordem[i % ordem.length] ?? 'estrela']}
            </g>
            <Txt x={x} y={y + 54} size={24} fill={CINZA}>
              {i + 1}
            </Txt>
          </g>
        )
      })}
      <Txt x={486} y={116} size={48} fill={CINZA}>
        …
      </Txt>
      <rect
        x={116}
        y={196}
        width={288}
        height={92}
        rx={18}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={260} y={256} size={36} fill={AZUL}>
        {`conta nº ${pergunta}: ?`}
      </Txt>
    </>
  )
}

function Regua({ v }: Readonly<{ v: Valores }>) {
  const inicio = num(v, 'inicio', 3),
    fim = num(v, 'fim', 11),
    ate = Math.min(14, num(v, 'ate', 14))
  const x0 = 36 + inicio * 32,
    x1 = 36 + fim * 32
  return (
    <>
      <Txt x={260} y={38} size={24} fill={CINZA}>
        {txt(v, 'unidade', 'em centímetros')}
      </Txt>
      <rect
        x={14}
        y={166}
        width={492}
        height={80}
        rx={10}
        fill="#fde7c4"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      {contagem(ate + 1).map((i) => {
        const x = 36 + i * 32
        return (
          <g key={`m${x}`}>
            <path d={`M${x} 166 V${i % 5 ? 192 : 202}`} stroke={TINTA} strokeWidth={3} />
            <Txt x={x} y={232} size={22}>
              {i}
            </Txt>
          </g>
        )
      })}
      <path
        d={`M${x0} 76 H${x1 - 34} L${x1} 102 L${x1 - 34} 128 H${x0}Z`}
        fill="#ffc02e"
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <path d={`M${x1 - 12} 92 L${x1} 102 L${x1 - 12} 112Z`} fill={TINTA} />
      <rect x={x0} y={76} width={34} height={52} fill="#f368a6" stroke={TINTA} strokeWidth={3.5} />
      <path
        d={`M${x0} 132 V166 M${x1} 132 V166`}
        stroke={AZUL}
        strokeWidth={4}
        strokeDasharray="7 6"
      />
    </>
  )
}

function Maca({ cx, cy }: Readonly<{ cx: number; cy: number }>) {
  return (
    <>
      <path
        d={`M${cx} ${cy - 22} q2 -10 9 -14`}
        stroke="#7a5a2b"
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
      <ellipse
        cx={cx + 12}
        cy={cy - 30}
        rx={9}
        ry={5}
        fill="#16a34a"
        stroke={TINTA}
        strokeWidth={2}
      />
      <circle cx={cx} cy={cy} r={24} fill="#ef4444" stroke={TINTA} strokeWidth={3} />
    </>
  )
}

function Banana({ cx, cy }: Readonly<{ cx: number; cy: number }>) {
  return (
    <path
      d={`M${cx - 28} ${cy - 14} Q${cx - 4} ${cy + 30} ${cx + 28} ${cy - 20} L${cx + 30} ${cy - 26} Q${cx + 2} ${cy + 8} ${cx - 22} ${cy - 20}Z`}
      fill="#facc15"
      stroke={TINTA}
      strokeWidth={3}
      strokeLinejoin="round"
    />
  )
}

const COR_DA_BOLINHA: Readonly<Record<string, string>> = {
  uva: '#8b5cf6',
  laranja: '#f97316',
  limao: '#a3e635',
}

function Fruta({ tipo, cx, cy }: Readonly<{ tipo: string; cx: number; cy: number }>) {
  if (tipo === 'banana') return <Banana cx={cx} cy={cy} />
  if (tipo in COR_DA_BOLINHA)
    return (
      <circle cx={cx} cy={cy} r={24} fill={COR_DA_BOLINHA[tipo]} stroke={TINTA} strokeWidth={3} />
    )
  return <Maca cx={cx} cy={cy} />
}

function Pictograma({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'linhas', ['maçã', 'banana']).slice(0, 2),
    quantos = lista<number>(v, 'quantos', [3, 5]),
    frutas = lista<string>(v, 'frutas', ['maca', 'banana'])
  return (
    <>
      <Txt x={16} y={34} size={26} fill={CINZA} anchor="start">
        {`Cada desenho vale ${num(v, 'vale', 2)} votos`}
      </Txt>
      {nomes.map((nome, k) => {
        const y = 56 + k * 120
        return (
          <g key={nome}>
            <rect
              x={10}
              y={y}
              width={500}
              height={106}
              rx={14}
              fill="#fff"
              stroke="#d6deea"
              strokeWidth={3}
            />
            <Txt x={28} y={y + 64} size={30} anchor="start">
              {nome}
            </Txt>
            {contagem(Math.min(5, quantos[k] ?? 0)).map((i) => (
              <Fruta key={`${nome}${i}`} tipo={frutas[k] ?? 'maca'} cx={186 + i * 66} cy={y + 60} />
            ))}
          </g>
        )
      })}
    </>
  )
}

function Vistas({ v }: Readonly<{ v: Valores }>) {
  const torres = lista<readonly number[]>(v, 'torres', [
    [2, 1, 3],
    [1, 1, 2],
  ]).slice(0, 2)
  const colunas = Math.min(4, Math.max(1, ...torres.map((linha) => linha.length)))
  const x0 = 260 - (colunas * 100 - 6) / 2
  return (
    <>
      <Txt x={260} y={28} size={24} fill={CINZA}>
        vista de cima
      </Txt>
      {torres.map((linha, r) =>
        linha.slice(0, 4).map((n, c) => {
          const x = x0 + c * 100,
            y = 44 + r * 100
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: a torre na sua casa da vista de cima
            <g key={`${r}-${c}`}>
              <rect
                x={x}
                y={y}
                width={94}
                height={94}
                rx={12}
                fill={AZUL_CLARO}
                stroke={TINTA}
                strokeWidth={3.5}
              />
              <Txt x={x + 47} y={y + 64} size={48}>
                {n}
              </Txt>
            </g>
          )
        }),
      )}
      <Txt x={276} y={286} size={22} fill={CINZA} anchor="start">
        frente
      </Txt>
      <path
        d="M260 296 V252 M250 262 L260 252 L270 262"
        stroke={CINZA}
        strokeWidth={3.5}
        fill="none"
      />
    </>
  )
}

function SetaGira({ v }: Readonly<{ v: Valores }>) {
  const comeca = ROTACAO_DA_SETA[txt(v, 'comeca', 'cima')] ?? -90
  return (
    <>
      <g transform={`translate(120 136) rotate(${comeca}) scale(2.3)`}>
        <SetaDesenho />
      </g>
      <Txt x={120} y={280} size={24} fill={CINZA}>
        começa assim
      </Txt>
      <circle
        cx={370}
        cy={136}
        r={92}
        fill="none"
        stroke="#cbd5e1"
        strokeWidth={4}
        strokeDasharray="8 8"
      />
      <path
        d="M370 44 A92 92 0 0 1 462 136"
        fill="none"
        stroke={AZUL}
        strokeWidth={10}
        strokeLinecap="round"
      />
      <path
        d="M446 124 L462 146 L478 124"
        fill="none"
        stroke={AZUL}
        strokeWidth={10}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M370 136 V56 M370 136 H448" stroke={TINTA} strokeWidth={3} strokeDasharray="5 5" />
      <Txt x={400} y={120} size={46}>
        ¼
      </Txt>
      <Txt x={370} y={280} size={22} fill={CINZA}>
        ¼ de volta a cada passo
      </Txt>
    </>
  )
}

function Sorvete({ v }: Readonly<{ v: Valores }>) {
  const sabores = Math.min(4, num(v, 'sabores', 4)),
    casquinhas = Math.min(3, num(v, 'casquinhas', 2))
  const cores = ['#f368a6', '#ffc02e', '#a3e635', '#8b5cf6']
  const coresCasca = ['#e8c597', '#8a5a1f', '#f6d8ae']
  return (
    <>
      {cores.slice(0, sabores).map((cor, i) => (
        <circle
          key={cor}
          cx={52 + (i % 2) * 96}
          cy={72 + Math.floor(i / 2) * 104}
          r={42}
          fill={cor}
          stroke={TINTA}
          strokeWidth={3.5}
        />
      ))}
      <Txt x={100} y={282} size={26} fill={CINZA}>
        {`${sabores} sabores`}
      </Txt>
      {coresCasca.slice(0, casquinhas).map((cor, i) => {
        const x = casquinhas === 3 ? 290 + i * 90 : 330 + i * 120,
          w = casquinhas === 3 ? 36 : 44
        return (
          <g key={cor}>
            <path
              d={`M${x - w} 46 L${x + w} 46 L${x} 226Z`}
              fill={cor}
              stroke={TINTA}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            <path
              d={`M${x - w + 14} 86 L${x + w - 14} 86 M${x - w + 26} 130 L${x + w - 26} 130`}
              stroke={TINTA}
              strokeWidth={2}
              opacity={0.5}
            />
          </g>
        )
      })}
      <Txt x={390} y={282} size={26} fill={CINZA}>
        {`${casquinhas} casquinhas`}
      </Txt>
    </>
  )
}

function Balanca({ v }: Readonly<{ v: Valores }>) {
  const caixas = Math.min(3, num(v, 'caixas', 2)),
    soltas = Math.min(4, num(v, 'soltasEsq', 2)),
    direita = Math.min(12, num(v, 'direita', 8))
  return (
    <>
      <path d="M260 64 V246 M190 262 H330" stroke={TINTA} strokeWidth={7} strokeLinecap="round" />
      <path d="M100 72 H420" stroke={TINTA} strokeWidth={7} strokeLinecap="round" />
      <circle cx={260} cy={72} r={10} fill={TINTA} />
      {[100, 420].map((cx) => (
        <g key={cx}>
          <path
            d={`M${cx} 72 L${cx - 80} 176 M${cx} 72 L${cx + 80} 176`}
            stroke={TINTA}
            strokeWidth={3}
          />
          <path
            d={`M${cx - 92} 176 H${cx + 92} Q${cx} 216 ${cx - 92} 176Z`}
            fill="#fde7c4"
            stroke={TINTA}
            strokeWidth={3.5}
          />
        </g>
      ))}
      {contagem(caixas).map((i) => (
        <g key={`cx${i}`}>
          <rect
            x={18 + i * 50}
            y={124}
            width={46}
            height={50}
            rx={8}
            fill={AZUL}
            stroke={TINTA}
            strokeWidth={3.5}
          />
          <Txt x={41 + i * 50} y={158} size={28} fill="#fff">
            ?
          </Txt>
        </g>
      ))}
      {contagem(soltas).map((i) => (
        <circle
          key={`s${i}`}
          cx={18 + caixas * 50 + 14 + Math.floor(i / 2) * 28}
          cy={160 - (i % 2) * 28}
          r={13}
          fill="#ffc02e"
          stroke={TINTA}
          strokeWidth={2.5}
        />
      ))}
      {contagem(direita).map((i) => (
        <circle
          key={`d${i}`}
          cx={366 + (i % 4) * 36}
          cy={160 - Math.floor(i / 4) * 28}
          r={13}
          fill="#ffc02e"
          stroke={TINTA}
          strokeWidth={2.5}
        />
      ))}
      <Txt x={100} y={250} size={24} fill={CINZA}>
        {soltas ? `${caixas} caixas e ${soltas}` : `${caixas} caixas`}
      </Txt>
      <Txt x={420} y={250} size={24} fill={CINZA}>
        {`${direita} bolinhas`}
      </Txt>
    </>
  )
}

function Caminhos({ v }: Readonly<{ v: Valores }>) {
  const colunas = Math.min(3, num(v, 'colunas', 2)),
    linhas = Math.min(2, num(v, 'linhas', 2))
  const p = colunas === 3 ? 80 : 104,
    x0 = 170,
    y0 = 250
  const bloqueio = lista<number>(v, 'bloqueio', [])
  const escolaX = Math.min(x0 + colunas * p + 70, 470)
  return (
    <>
      {contagem(linhas + 1).map((j) => (
        <path
          key={`h${j}`}
          d={`M${x0} ${y0 - j * p} H${x0 + colunas * p}`}
          stroke="#cbd5e1"
          strokeWidth={18}
          strokeLinecap="round"
        />
      ))}
      {contagem(colunas + 1).map((i) => (
        <path
          key={`v${i}`}
          d={`M${x0 + i * p} ${y0} V${y0 - linhas * p}`}
          stroke="#cbd5e1"
          strokeWidth={18}
          strokeLinecap="round"
        />
      ))}
      {contagem(colunas + 1).map((i) =>
        contagem(linhas + 1).map((j) => {
          const fechado = bloqueio[0] === i && bloqueio[1] === j
          return (
            <g key={`e${i}-${j}`}>
              <circle
                cx={x0 + i * p}
                cy={y0 - j * p}
                r={12}
                fill={fechado ? '#ef4444' : '#fff'}
                stroke={TINTA}
                strokeWidth={3.5}
              />
              {fechado ? (
                <path
                  d={`M${x0 + i * p - 6} ${y0 - j * p - 6} l12 12 m0 -12 l-12 12`}
                  stroke="#fff"
                  strokeWidth={3}
                />
              ) : null}
            </g>
          )
        }),
      )}
      <path
        d={`M${x0 - 100} ${y0 - 6} L${x0 - 70} ${y0 - 34} L${x0 - 40} ${y0 - 6}Z`}
        fill="#c2410c"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <rect
        x={x0 - 94}
        y={y0 - 6}
        width={48}
        height={40}
        rx={4}
        fill="#f368a6"
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={x0 - 70} y={y0 - 46} size={22} fill={CINZA}>
        casa
      </Txt>
      <g transform={`translate(${escolaX} ${y0 - linhas * p})`}>
        <rect
          x={-32}
          y={-22}
          width={64}
          height={50}
          rx={5}
          fill="#ffc02e"
          stroke={TINTA}
          strokeWidth={3}
        />
        <path
          d="M-38 -22 L0 -44 L38 -22Z"
          fill="#1343b8"
          stroke={TINTA}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <Txt x={0} y={56} size={22} fill={CINZA}>
          escola
        </Txt>
      </g>
      <g transform="translate(430 254) scale(0.7)">
        <SetaDesenho />
      </g>
      <g transform="translate(488 240) rotate(-90) scale(0.7)">
        <SetaDesenho />
      </g>
    </>
  )
}

function Sinais({ v }: Readonly<{ v: Valores }>) {
  const a = num(v, 'a', 3),
    b = num(v, 'b', 6),
    mostra = Math.min(8, num(v, 'mostra', 6)),
    ate = num(v, 'ate', 12)
  const passo = 336 / mostra
  return (
    <>
      <path d="M20 170 H392" stroke={TINTA} strokeWidth={4} />
      <path d="M452 170 H500" stroke={TINTA} strokeWidth={4} />
      {contagem(mostra + 1).map((m) => {
        const x = 34 + m * passo
        return (
          <g key={`t${m}`}>
            <path d={`M${x} 158 V182`} stroke={TINTA} strokeWidth={3} />
            <Txt x={x} y={210} size={24} fill={CINZA}>
              {m}
            </Txt>
            {m % a === 0 ? (
              <circle cx={x} cy={132} r={15} fill="#ffc02e" stroke={TINTA} strokeWidth={3} />
            ) : null}
            {m % b === 0 ? (
              <rect
                x={x - 15}
                y={78}
                width={30}
                height={30}
                rx={6}
                fill={AZUL}
                stroke={TINTA}
                strokeWidth={3}
              />
            ) : null}
          </g>
        )
      })}
      <Txt x={422} y={180} size={44} fill={CINZA}>
        …
      </Txt>
      <path d="M480 158 V182" stroke={TINTA} strokeWidth={3} />
      <Txt x={480} y={210} size={24} fill={CINZA}>
        {ate}
      </Txt>
      <Txt x={480} y={140} size={44} fill={AZUL}>
        ?
      </Txt>
      <Txt x={20} y={270} size={22} fill={CINZA} anchor="start">
        minutos
      </Txt>
      <circle cx={236} cy={262} r={13} fill="#ffc02e" stroke={TINTA} strokeWidth={3} />
      <Txt x={256} y={270} size={22} fill={CINZA} anchor="start">
        {txt(v, 'nomeA', 'sino')}
      </Txt>
      <rect
        x={346}
        y={249}
        width={26}
        height={26}
        rx={5}
        fill={AZUL}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={380} y={270} size={22} fill={CINZA} anchor="start">
        {txt(v, 'nomeB', 'buzina')}
      </Txt>
    </>
  )
}

function Caixas({ v }: Readonly<{ v: Valores }>) {
  const linhas = lista<readonly number[]>(v, 'linhas', [
    [1, 0],
    [2, 0],
    [2, 2],
  ]).slice(0, 3)
  return (
    <>
      {linhas.map(([barras = 1, extra = 0], k) => {
        const y = 22 + k * 92,
          n = Math.min(3, barras)
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: a caixa na sua linha (1ª, 2ª, 3ª)
          <g key={`l${k}`}>
            <Txt x={34} y={y + 46} size={30}>
              {`${k + 1}ª`}
            </Txt>
            {contagem(n).map((i) => (
              <rect
                key={`b${i}`}
                x={70 + i * 110}
                y={y}
                width={104}
                height={68}
                rx={10}
                fill={AZUL_CLARO}
                stroke={TINTA}
                strokeWidth={3.5}
              />
            ))}
            {extra ? (
              <g>
                <rect
                  x={70 + n * 110}
                  y={y}
                  width={64}
                  height={68}
                  rx={10}
                  fill="#ffc02e"
                  stroke={TINTA}
                  strokeWidth={3.5}
                />
                <Txt x={70 + n * 110 + 32} y={y + 46} size={26}>
                  {extra > 0 ? `+${extra}` : `${extra}`}
                </Txt>
              </g>
            ) : null}
          </g>
        )
      })}
      <path
        d="M386 22 Q420 22 420 140 Q420 258 386 258"
        fill="none"
        stroke={TINTA}
        strokeWidth={4}
      />
      <path d="M420 140 H436" stroke={TINTA} strokeWidth={4} />
      <Txt x={476} y={156} size={50}>
        {num(v, 'total', 12)}
      </Txt>
    </>
  )
}

const COR_DA_MEIA: Readonly<Record<string, string>> = {
  azul: '#1b5cf3',
  vermelha: '#ef4444',
  verde: '#16a34a',
  amarela: '#facc15',
  roxa: '#8b5cf6',
}

function Meias({ v }: Readonly<{ v: Valores }>) {
  const cores = lista<string>(v, 'cores', ['azul', 'vermelha', 'verde']).map(
    (c) => COR_DA_MEIA[c] ?? '#1b5cf3',
  )
  const quantas = Math.min(9, num(v, 'quantas', 9))
  return (
    <>
      <rect
        x={20}
        y={66}
        width={480}
        height={222}
        rx={18}
        fill="#e8c597"
        stroke={TINTA}
        strokeWidth={4}
      />
      <rect x={216} y={80} width={88} height={16} rx={8} fill="#8a5a1f" />
      {contagem(quantas).map((i) => {
        const linha = Math.floor(i / 5)
        return (
          <g
            key={`m${i}`}
            transform={`translate(${82 + (i % 5) * 86 + linha * 43} ${108 + linha * 84}) scale(1.45)`}
          >
            <path
              d="M0 0 h26 v46 q0 18 -18 18 h-22 q-12 0 -12 -12 q0 -12 12 -12 h14 z"
              fill={cores[i % cores.length]}
              stroke={TINTA}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <path d="M0 8 h26" stroke={TINTA} strokeWidth={2} opacity={0.45} />
          </g>
        )
      })}
      <Txt x={260} y={42} size={26} fill={CINZA}>
        {txt(v, 'legenda', 'azuis, vermelhas e verdes')}
      </Txt>
    </>
  )
}

function Crianca({ x, cor }: Readonly<{ x: number; cor: string }>) {
  return (
    <>
      <circle cx={x} cy={112} r={28} fill="#f6d8ae" stroke={TINTA} strokeWidth={3.5} />
      <path
        d={`M${x - 38} 212 q0 -64 38 -64 q38 0 38 64z`}
        fill={cor}
        stroke={TINTA}
        strokeWidth={3.5}
      />
    </>
  )
}

function Fila({ v }: Readonly<{ v: Valores }>) {
  const frente = num(v, 'frente', 4),
    tras = num(v, 'tras', 3),
    nome = txt(v, 'nome', 'Debinha')
  return (
    <>
      <Txt x={14} y={40} size={24} fill={CINZA} anchor="start">
        frente
      </Txt>
      <Txt x={506} y={40} size={24} fill={CINZA} anchor="end">
        trás
      </Txt>
      <Crianca x={66} cor="#9fb5e8" />
      <Txt x={163} y={170} size={56} fill={CINZA}>
        …
      </Txt>
      <Crianca x={260} cor="#f368a6" />
      <Txt x={260} y={62} size={24} fill="#c0267a">
        {nome}
      </Txt>
      <Txt x={357} y={170} size={56} fill={CINZA}>
        …
      </Txt>
      <Crianca x={454} cor="#9fb5e8" />
      <path d="M30 234 H290 M30 226 V242 M290 226 V242" stroke={AZUL} strokeWidth={4} />
      <Txt x={30} y={266} size={24} fill={AZUL} anchor="start">
        {`${frente}ª da frente`}
      </Txt>
      <path d="M230 252 H490 M230 244 V260 M490 244 V260" stroke="#c2410c" strokeWidth={4} />
      <Txt x={490} y={290} size={24} fill="#c2410c" anchor="end">
        {`${tras}ª de trás`}
      </Txt>
    </>
  )
}

const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']

function Calendario({ v }: Readonly<{ v: Valores }>) {
  const hoje = Math.max(0, DIAS.indexOf(txt(v, 'hoje', 'seg')))
  const xh = 43 + hoje * 72
  return (
    <>
      {DIAS.map((d, i) => {
        const x = 10 + i * 72
        return (
          <g key={d}>
            <rect
              x={x}
              y={40}
              width={66}
              height={70}
              rx={12}
              fill={i === hoje ? AZUL : AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={x + 33} y={85} size={26} fill={i === hoje ? '#fff' : TINTA}>
              {d}
            </Txt>
          </g>
        )
      })}
      <path
        d={`M${xh} 122 V140 M${xh - 10} 132 L${xh} 122 L${xh + 10} 132`}
        stroke={AZUL}
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
      <Txt x={xh} y={170} size={26} fill={AZUL}>
        hoje
      </Txt>
      <rect
        x={110}
        y={196}
        width={300}
        height={84}
        rx={18}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={260} y={250} size={34} fill={AZUL}>
        {txt(v, 'pergunta', `daqui a ${num(v, 'dias', 10)} dias: ?`)}
      </Txt>
    </>
  )
}

export const DESENHOS_FASE1: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  centenas: Centenas,
  escondido: Escondido,
  colar: Colar,
  regua: Regua,
  pictograma: Pictograma,
  vistas: Vistas,
  'seta-gira': SetaGira,
  sorvete: Sorvete,
  balanca: Balanca,
  caminhos: Caminhos,
  sinais: Sinais,
  caixas: Caixas,
  meias: Meias,
  fila: Fila,
  calendario: Calendario,
}
