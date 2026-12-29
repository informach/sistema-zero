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

const AMARELO = '#ffc02e'
const ROSA = '#f368a6'
const VERDE = '#16a34a'
const VERMELHO = '#ef4444'
const PAPEL = '#fde7c4'

/**
 * Os desenhos que só o Canguru P adaptado usa (canvas revisado), todos numa área de 520 × 300. Os
 * parâmetros vêm do conteúdo; nenhum desenho mostra a resposta.
 */

/** O quadro das casas: quantas centenas, dezenas e unidades (as dezenas podem passar de 9). */
function Casas({ v }: Readonly<{ v: Valores }>) {
  const casas = [
    ['centenas', num(v, 'centenas', 3), AZUL_CLARO],
    ['dezenas', num(v, 'dezenas', 12), '#bfe3cf'],
    ['unidades', num(v, 'unidades', 5), AMARELO],
  ] as const
  return (
    <>
      {casas.map(([nome, n, cor], i) => {
        const x = 20 + i * 164
        return (
          <g key={nome}>
            <rect
              x={x}
              y={26}
              width={152}
              height={64}
              rx={12}
              fill={cor}
              stroke={TINTA}
              strokeWidth={3.5}
            />
            <Txt x={x + 76} y={68} size={28}>
              {nome}
            </Txt>
            <rect
              x={x}
              y={100}
              width={152}
              height={150}
              rx={12}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3.5}
            />
            <Txt x={x + 76} y={206} size={88}>
              {n}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={286} size={22} fill={CINZA}>
        {txt(v, 'legenda', 'quantas há de cada')}
      </Txt>
    </>
  )
}

/** Enfeites pendurados que se repetem; depois, reticências e a pergunta num quadro. */
function Padrao({ v }: Readonly<{ v: Valores }>) {
  const ordem = lista<string>(v, 'ordem', ['estrela', 'estrela', 'lua']).filter((f) => f in FORMAS)
  const mostra = Math.min(7, num(v, 'mostra', 6))
  const passo = mostra > 6 ? 56 : 66
  return (
    <>
      <path d="M14 34 H506" stroke="#7a5a2b" strokeWidth={4} strokeLinecap="round" />
      {contagem(mostra).map((i) => {
        const x = 46 + i * passo
        return (
          <g key={`e${x}`}>
            <path d={`M${x} 34 V74`} stroke="#7a5a2b" strokeWidth={2.5} />
            <g transform={`translate(${x} 100) scale(1.4)`}>
              {FORMAS[ordem[i % ordem.length] ?? 'estrela']}
            </g>
            <Txt x={x} y={162} size={24} fill={CINZA}>
              {i + 1}
            </Txt>
          </g>
        )
      })}
      <Txt x={46 + mostra * passo + 20} y={116} size={48} fill={CINZA}>
        …
      </Txt>
      <rect
        x={30}
        y={192}
        width={460}
        height={92}
        rx={18}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={260} y={250} size={28} fill={AZUL}>
        {txt(v, 'legenda', '?')}
      </Txt>
    </>
  )
}

/** Duas fitas em cima da mesma régua, cada uma começando num ponto. */
function Fitas({ v }: Readonly<{ v: Valores }>) {
  const fitas = lista<readonly number[]>(v, 'fitas', [
    [2, 9],
    [4, 13],
  ]).slice(0, 2)
  const ate = Math.min(14, num(v, 'ate', 14))
  const cores = [
    [AZUL, '#fff', 'azul'],
    [AMARELO, TINTA, 'amarela'],
  ] as const
  const xr = (n: number) => 36 + n * 32
  return (
    <>
      <Txt x={260} y={30} size={22} fill={CINZA}>
        {txt(v, 'unidade', 'em centímetros')}
      </Txt>
      {fitas.map(([a = 0, b = 1], k) => {
        const y = 48 + k * 62
        const [fundo, letra, nome] = cores[k] ?? cores[0]
        return (
          <g key={nome}>
            <rect
              x={xr(a)}
              y={y}
              width={xr(b) - xr(a)}
              height={42}
              rx={7}
              fill={fundo}
              stroke={TINTA}
              strokeWidth={3.5}
            />
            <Txt x={(xr(a) + xr(b)) / 2} y={y + 31} size={24} fill={letra}>
              {nome}
            </Txt>
            <path
              d={`M${xr(a)} ${y + 46} V190 M${xr(b)} ${y + 46} V190`}
              stroke={k ? '#c2410c' : AZUL}
              strokeWidth={3}
              strokeDasharray="6 6"
            />
          </g>
        )
      })}
      <rect
        x={14}
        y={190}
        width={492}
        height={76}
        rx={10}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={3.5}
      />
      {contagem(ate + 1).map((i) => {
        const x = xr(i)
        return (
          <g key={`m${x}`}>
            <path d={`M${x} 190 V${i % 5 ? 214 : 224}`} stroke={TINTA} strokeWidth={3} />
            <Txt x={x} y={252} size={22}>
              {i}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

/** Gráfico de barras deitadas, com linha a cada 1 e número a cada 2. */
function Barras({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', ['Júlio', 'Dedé', 'Debinha', 'Helena']).slice(0, 4)
  const quantos = lista<number>(v, 'quantos', [6, 8, 3, 5])
  const ate = Math.min(12, num(v, 'ate', 10))
  const u = 350 / ate
  const cores = [AZUL, ROSA, AMARELO, VERDE]
  return (
    <>
      <Txt x={16} y={28} size={24} fill={CINZA} anchor="start">
        {txt(v, 'legenda', 'livros lidos')}
      </Txt>
      {contagem(ate + 1).map((i) => {
        const x = 130 + i * u
        return (
          <g key={`g${i}`}>
            <path d={`M${x} 40 V258`} stroke={i ? '#d6deea' : TINTA} strokeWidth={i ? 2 : 3.5} />
            {i % 2 === 0 ? (
              <Txt x={x} y={284} size={20} fill={CINZA}>
                {i}
              </Txt>
            ) : null}
          </g>
        )
      })}
      {nomes.map((nome, k) => {
        const y = 48 + k * 54
        return (
          <g key={nome}>
            <Txt x={16} y={y + 28} size={24} anchor="start">
              {nome}
            </Txt>
            <rect
              x={130}
              y={y}
              width={Math.max(0, Math.min(ate, quantos[k] ?? 0)) * u}
              height={38}
              rx={5}
              fill={cores[k % cores.length]}
              stroke={TINTA}
              strokeWidth={3}
            />
          </g>
        )
      })}
    </>
  )
}

/** Construção de cubos em perspectiva sobre uma base (a 1ª fileira é a de trás). */
function Cubos({ v }: Readonly<{ v: Valores }>) {
  const torres = lista<readonly number[]>(v, 'torres', [
    [3, 1, 2],
    [1, 1, 0],
  ]).slice(0, 3)
  const linhas = torres.length
  const colunas = Math.min(4, Math.max(1, ...torres.map((t) => t.length)))
  const s = colunas > 3 ? 50 : 60,
    dx = 30,
    dy = 24
  const x0 = 260 - (colunas * s + (linhas - 1) * dx + dx) / 2,
    y0 = 262
  const canto = (c: number, k: number, z: number) =>
    [x0 + c * s + k * dx, y0 - z * s - k * dy] as const
  const losango = (x: number, y: number) =>
    `M${x} ${y} H${x + s} L${x + s + dx} ${y - dy} H${x + dx}Z`
  const altura = (r: number, c: number) => Math.min(4, torres[r]?.[c] ?? 0)
  return (
    <>
      {contagem(linhas).map((r) =>
        contagem(colunas).map((c) => {
          const [x, y] = canto(c, linhas - 1 - r, 0)
          return (
            <path
              key={`b${r}-${c}`}
              d={losango(x, y)}
              fill="#e2e8f0"
              stroke="#94a3b8"
              strokeWidth={2.5}
            />
          )
        }),
      )}
      {contagem(linhas).map((r) =>
        contagem(colunas).map((c) =>
          contagem(altura(r, c)).map((z) => {
            const [x, y] = canto(c, linhas - 1 - r, z)
            return (
              <g key={`${r}-${c}-${z}`}>
                <rect
                  x={x}
                  y={y - s}
                  width={s}
                  height={s}
                  fill={AZUL_CLARO}
                  stroke={TINTA}
                  strokeWidth={3}
                />
                <path
                  d={losango(x, y - s)}
                  fill="#e6eefe"
                  stroke={TINTA}
                  strokeWidth={3}
                  strokeLinejoin="round"
                />
                <path
                  d={`M${x + s} ${y} L${x + s + dx} ${y - dy} V${y - s - dy} L${x + s} ${y - s}Z`}
                  fill="#8fb0f5"
                  stroke={TINTA}
                  strokeWidth={3}
                  strokeLinejoin="round"
                />
              </g>
            )
          }),
        ),
      )}
      <Txt x={260} y={292} size={20} fill={CINZA}>
        frente
      </Txt>
    </>
  )
}

/** Curva de virar: para a esquerda (ou espelhada, para a direita), em torno de (0, 0). */
function Virada({ lado }: Readonly<{ lado: string }>) {
  return (
    <g transform={`scale(${lado === 'direita' ? -1 : 1} 1)`}>
      <path
        d="M8 20 V0 Q8 -12 -4 -12 H-14"
        fill="none"
        stroke={AZUL}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path d="M-8 -22 L-20 -12 L-8 -2Z" fill={AZUL} stroke={AZUL} strokeWidth={3} />
    </g>
  )
}

/** O robô visto de cima, olhando para um lado, e os cartões de comando em ordem. */
function Robo({ v }: Readonly<{ v: Valores }>) {
  const rot = ROTACAO_DA_SETA[txt(v, 'olha', 'direita')] ?? 0
  const comandos = lista<string>(v, 'comandos', ['esquerda', 'esquerda', 'direita']).slice(0, 3)
  return (
    <>
      <g transform={`translate(124 136) rotate(${rot})`}>
        <rect x={-36} y={-76} width={72} height={16} rx={6} fill={TINTA} />
        <rect x={-36} y={60} width={72} height={16} rx={6} fill={TINTA} />
        <rect
          x={-60}
          y={-60}
          width={120}
          height={120}
          rx={24}
          fill={AZUL_CLARO}
          stroke={TINTA}
          strokeWidth={3.5}
        />
        <g transform="scale(1.3)">
          <SetaDesenho />
        </g>
      </g>
      <Txt x={124} y={262} size={22} fill={CINZA}>
        começa assim
      </Txt>
      {comandos.map((lado, i) => {
        const y = 26 + i * 84
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: o cartão na sua ordem (1º, 2º, 3º)
          <g key={`c${i}`}>
            <rect
              x={222}
              y={y}
              width={290}
              height={70}
              rx={14}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={244} y={y + 45} size={22} fill={CINZA}>
              {`${i + 1}º`}
            </Txt>
            <g transform={`translate(290 ${y + 37})`}>
              <Virada lado={lado} />
            </g>
            <Txt x={318} y={y + 45} size={23} anchor="start">
              {`vira à ${lado}`}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

/** Cartas com algarismos e, embaixo, as casas vazias do número a formar. */
function Cartas({ v }: Readonly<{ v: Valores }>) {
  const cartas = lista<number | string>(v, 'cartas', [1, 3, 5]).slice(0, 5)
  const vazias = Math.min(4, num(v, 'vazias', 0))
  const w = 84,
    h = vazias ? 112 : 136,
    y = vazias ? 18 : 40
  const x0 = 260 - (cartas.length * w + (cartas.length - 1) * 22) / 2
  const xv = 260 - (vazias * w + (vazias - 1) * 22) / 2
  return (
    <>
      {cartas.map((c, i) => {
        const x = x0 + i * (w + 22)
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: a carta na sua posição
          <g key={`c${i}`}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx={12}
              fill={PAPEL}
              stroke={TINTA}
              strokeWidth={3.5}
            />
            <Txt x={x + w / 2} y={y + h / 2 + 24} size={66} fill={c === '?' ? AZUL : TINTA}>
              {c}
            </Txt>
          </g>
        )
      })}
      {contagem(vazias).map((i) => (
        <rect
          key={`v${i}`}
          x={xv + i * (w + 22)}
          y={150}
          width={w}
          height={94}
          rx={12}
          fill="#fff"
          stroke={AZUL}
          strokeWidth={4}
          strokeDasharray="10 8"
        />
      ))}
      <Txt x={260} y={vazias ? 284 : 250} size={vazias ? 24 : 30} fill={CINZA}>
        {txt(v, 'legenda', '')}
      </Txt>
    </>
  )
}

/** Um peso de ferro com o número de quilos, ou um pacote fechado, apoiado em (0, 0). */
function Peso({ item, unidade }: Readonly<{ item: number | string; unidade: string }>) {
  if (typeof item === 'number')
    return (
      <>
        <path
          d="M-22 0 L-28 -50 H28 L22 0Z"
          fill="#94a3b8"
          stroke={TINTA}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <rect x={-10} y={-60} width={20} height={12} rx={4} fill="#64748b" stroke={TINTA} />
        <Txt x={0} y={-17} size={19} fill="#fff">
          {`${item} ${unidade}`}
        </Txt>
      </>
    )
  return (
    <>
      <rect
        x={-30}
        y={-56}
        width={60}
        height={56}
        rx={6}
        fill="#e8c597"
        stroke={TINTA}
        strokeWidth={3}
      />
      <path d="M0 -56 V0" stroke="#a16207" strokeWidth={6} />
      <circle cx={0} cy={-28} r={15} fill="#fff" stroke={TINTA} strokeWidth={2} />
      <Txt x={0} y={-18} size={26} fill={AZUL}>
        {item}
      </Txt>
    </>
  )
}

/** A balança em equilíbrio com pesos marcados (e um pacote) nos dois pratos. */
function Balanca({ v }: Readonly<{ v: Valores }>) {
  const lados = [
    [100, lista<number | string>(v, 'esquerda', ['?', 2]).slice(0, 3)],
    [420, lista<number | string>(v, 'direita', [5, 4]).slice(0, 3)],
  ] as const
  const unidade = txt(v, 'unidade', 'kg')
  return (
    <>
      <path d="M260 64 V246 M190 262 H330" stroke={TINTA} strokeWidth={7} strokeLinecap="round" />
      <path d="M100 72 H420" stroke={TINTA} strokeWidth={7} strokeLinecap="round" />
      <circle cx={260} cy={72} r={10} fill={TINTA} />
      {lados.map(([cx, itens]) => (
        <g key={cx}>
          <path
            d={`M${cx} 72 L${cx - 80} 186 M${cx} 72 L${cx + 80} 186`}
            stroke={TINTA}
            strokeWidth={3}
          />
          <path
            d={`M${cx - 92} 186 H${cx + 92} Q${cx} 226 ${cx - 92} 186Z`}
            fill={PAPEL}
            stroke={TINTA}
            strokeWidth={3.5}
          />
          {contagem(itens.length).map((i) => (
            <g
              key={`${cx}-${i}`}
              transform={`translate(${cx + (i - (itens.length - 1) / 2) * 62} 184)`}
            >
              <Peso item={itens[i] ?? '?'} unidade={unidade} />
            </g>
          ))}
        </g>
      ))}
      <Txt x={260} y={292} size={22} fill={CINZA}>
        {txt(v, 'legenda', 'em equilíbrio')}
      </Txt>
    </>
  )
}

/** A malha de ruas com uma parada obrigatória (a padaria) numa esquina. */
function Malha({ v }: Readonly<{ v: Valores }>) {
  const colunas = Math.min(3, num(v, 'colunas', 3)),
    linhas = Math.min(2, num(v, 'linhas', 2))
  const [pi = 1, pj = 1] = lista<number>(v, 'passa', [1, 1])
  const p = colunas === 3 ? 80 : 104,
    x0 = 170,
    y0 = 250
  const escolaX = Math.min(x0 + colunas * p + 62, 470)
  const px = x0 + pi * p,
    py = y0 - pj * p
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
        contagem(linhas + 1).map((j) => (
          <circle
            key={`e${i}-${j}`}
            cx={x0 + i * p}
            cy={y0 - j * p}
            r={11}
            fill="#fff"
            stroke={TINTA}
            strokeWidth={3.5}
          />
        )),
      )}
      <rect
        x={px - 20}
        y={py - 20}
        width={40}
        height={40}
        rx={6}
        fill="#f97316"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <path d={`M${px - 24} ${py - 8} H${px + 24}`} stroke={TINTA} strokeWidth={3} />
      <rect x={px - 50} y={py - 58} width={100} height={30} rx={8} fill="#fff" />
      <Txt x={px} y={py - 35} size={22} fill="#c2410c">
        {txt(v, 'parada', 'padaria')}
      </Txt>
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
        fill={ROSA}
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
          fill={AMARELO}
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
      <g transform="translate(46 44) scale(0.6)">
        <SetaDesenho />
      </g>
      <g transform="translate(96 52) rotate(-90) scale(0.6)">
        <SetaDesenho />
      </g>
    </>
  )
}

/** Duas luzes e os segundos em que cada uma pisca, só os primeiros, com reticências. */
function Piscas({ v }: Readonly<{ v: Valores }>) {
  const luzes = [
    [num(v, 'a', 4), Math.min(3, num(v, 'mostraA', 2)), txt(v, 'nomeA', 'vermelha'), VERMELHO],
    [num(v, 'b', 6), Math.min(3, num(v, 'mostraB', 1)), txt(v, 'nomeB', 'verde'), VERDE],
  ] as const
  return (
    <>
      {luzes.map(([passo, mostra, nome, cor], k) => {
        const y = 58 + k * 92
        return (
          <g key={nome}>
            <path
              d={`M50 ${y - 40} V${y - 32} M14 ${y} H22 M78 ${y} H86 M24 ${y - 26} L30 ${y - 20} M76 ${y - 26} L70 ${y - 20}`}
              stroke={TINTA}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <circle cx={50} cy={y} r={24} fill={cor} stroke={TINTA} strokeWidth={3.5} />
            <Txt x={50} y={y + 50} size={20} fill={CINZA}>
              {nome}
            </Txt>
            {contagem(mostra + 1).map((i) => {
              const x = 110 + i * 82
              return (
                <g key={`${nome}${x}`}>
                  <rect
                    x={x}
                    y={y - 28}
                    width={70}
                    height={56}
                    rx={12}
                    fill="#fff"
                    stroke={cor}
                    strokeWidth={4}
                  />
                  <Txt x={x + 35} y={y + 12} size={30}>
                    {i * passo}
                  </Txt>
                </g>
              )
            })}
            <Txt x={110 + (mostra + 1) * 82 + 22} y={y + 14} size={44} fill={CINZA}>
              …
            </Txt>
          </g>
        )
      })}
      <Txt x={510} y={30} size={20} fill={CINZA} anchor="end">
        segundos
      </Txt>
      <rect
        x={110}
        y={222}
        width={300}
        height={68}
        rx={16}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={260} y={267} size={30} fill={AZUL}>
        {txt(v, 'pergunta', 'juntas de novo: ?')}
      </Txt>
    </>
  )
}

/** Um cesto de ovos com a quantidade escrita e uma caixa vazia com as casinhas. */
function Ovos({ v }: Readonly<{ v: Valores }>) {
  const ovos = num(v, 'ovos', 28),
    cabem = Math.min(12, num(v, 'cabem', 6))
  const pilha = [
    [0, 5],
    [1, 4],
    [2, 3],
  ] as const
  const colunas = Math.ceil(cabem / 2)
  const passo = Math.min(62, 180 / colunas)
  const xc = 396 - ((colunas - 1) * passo) / 2
  return (
    <>
      {pilha.map(([linha, n]) =>
        contagem(n).map((i) => (
          <ellipse
            key={`o${linha}-${i}`}
            cx={60 + linha * 20 + i * 40}
            cy={196 - linha * 34}
            rx={17}
            ry={22}
            fill="#fdf3e1"
            stroke={TINTA}
            strokeWidth={3}
          />
        )),
      )}
      <path
        d="M24 194 H256 Q244 266 140 266 Q36 266 24 194Z"
        fill="#d6a15e"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <path d="M40 222 H240 M58 246 H222" stroke={TINTA} strokeWidth={2} opacity={0.4} />
      <Txt x={140} y={294} size={26}>
        {`${ovos} ovos`}
      </Txt>
      <Txt x={396} y={64} size={22} fill={CINZA}>
        uma caixa
      </Txt>
      <rect
        x={294}
        y={82}
        width={204}
        height={144}
        rx={14}
        fill="#e8c597"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      {contagem(cabem).map((i) => (
        <circle
          key={`c${i}`}
          cx={xc + (i % colunas) * passo}
          cy={124 + Math.floor(i / colunas) * 60}
          r={Math.min(24, passo / 2 - 4)}
          fill="#c9a06b"
          stroke={TINTA}
          strokeWidth={2.5}
        />
      ))}
      <Txt x={396} y={268} size={26}>
        {`cabem ${cabem}`}
      </Txt>
    </>
  )
}

/** Luvas iguais misturadas numa caixa; as da outra mão são o espelho. */
function Luvas({ v }: Readonly<{ v: Valores }>) {
  const direita = Math.min(4, num(v, 'direita', 4)),
    esquerda = Math.min(4, num(v, 'esquerda', 4))
  const n = direita + esquerda
  const lugares = [
    [92, 136],
    [200, 128],
    [308, 140],
    [418, 130],
    [138, 228],
    [248, 236],
    [356, 226],
    [462, 234],
  ] as const
  const ordem = contagem(n).sort((a, b) => ((a * 5) % n) - ((b * 5) % n))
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
      {ordem.map((peca, i) => {
        const [x, y] = lugares[i] ?? [0, 0]
        const mao = peca < direita ? 1 : -1
        return (
          <g key={`l${peca}`} transform={`translate(${x} ${y}) scale(${1.5 * mao} 1.5)`}>
            <path
              d="M-12 22 V-8 Q-12 -26 4 -26 Q20 -26 20 -8 V22Z"
              fill={ROSA}
              stroke={TINTA}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <path
              d="M-12 6 Q-26 2 -24 -10 Q-22 -16 -12 -10"
              fill={ROSA}
              stroke={TINTA}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <rect
              x={-14}
              y={20}
              width={36}
              height={10}
              rx={3}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={2.2}
            />
          </g>
        )
      })}
      <Txt x={260} y={42} size={24} fill={CINZA}>
        {txt(v, 'legenda', `${direita} da mão direita e ${esquerda} da esquerda`)}
      </Txt>
    </>
  )
}

function Crianca({ x, cor }: Readonly<{ x: number; cor: string }>) {
  return (
    <>
      <circle cx={x} cy={118} r={24} fill="#f6d8ae" stroke={TINTA} strokeWidth={3.5} />
      <path
        d={`M${x - 32} 206 q0 -56 32 -56 q32 0 32 56z`}
        fill={cor}
        stroke={TINTA}
        strokeWidth={3.5}
      />
    </>
  )
}

/** A fila com duas crianças marcadas, cada uma contada de um lado, e reticências entre elas. */
function Fila({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <Txt x={14} y={36} size={22} fill={CINZA} anchor="start">
        frente
      </Txt>
      <Txt x={506} y={36} size={22} fill={CINZA} anchor="end">
        trás
      </Txt>
      <Txt x={260} y={36} size={24}>
        {`${num(v, 'total', 10)} crianças na fila`}
      </Txt>
      <Crianca x={44} cor="#9fb5e8" />
      <Txt x={104} y={172} size={48} fill={CINZA}>
        …
      </Txt>
      <Crianca x={166} cor={AZUL} />
      <Txt x={166} y={82} size={22} fill={AZUL}>
        {txt(v, 'nomeA', 'Dedé')}
      </Txt>
      <Txt x={250} y={172} size={48} fill={CINZA}>
        …
      </Txt>
      <Crianca x={340} cor={ROSA} />
      <Txt x={340} y={82} size={22} fill="#c0267a">
        {txt(v, 'nomeB', 'Debinha')}
      </Txt>
      <Txt x={410} y={172} size={48} fill={CINZA}>
        …
      </Txt>
      <Crianca x={476} cor="#9fb5e8" />
      <path d="M14 232 H196 M14 224 V240 M196 224 V240" stroke={AZUL} strokeWidth={4} />
      <Txt x={14} y={270} size={24} fill={AZUL} anchor="start">
        {txt(v, 'rotuloA', '3º da frente')}
      </Txt>
      <path d="M310 232 H506 M310 224 V240 M506 224 V240" stroke="#c0267a" strokeWidth={4} />
      <Txt x={506} y={270} size={24} fill="#c0267a" anchor="end">
        {txt(v, 'rotuloB', '2ª de trás')}
      </Txt>
    </>
  )
}

const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']

/** A primeira semana do mês (o dia 1 em destaque) e a pergunta de um dia mais adiante. */
function Mes({ v }: Readonly<{ v: Valores }>) {
  const comeca = Math.max(0, DIAS.indexOf(txt(v, 'comeca', 'qua')))
  return (
    <>
      {DIAS.map((d, i) => {
        const x = 10 + i * 72
        const dia = i - comeca + 1
        return (
          <g key={d}>
            <rect
              x={x}
              y={20}
              width={66}
              height={46}
              rx={10}
              fill={AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={x + 33} y={52} size={24}>
              {d}
            </Txt>
            <rect
              x={x}
              y={74}
              width={66}
              height={62}
              rx={10}
              fill={dia === 1 ? AZUL : dia > 1 ? '#fff' : '#eef2f7'}
              stroke={dia > 0 ? TINTA : '#cbd5e1'}
              strokeWidth={3}
            />
            {dia > 0 ? (
              <Txt x={x + 33} y={118} size={32} fill={dia === 1 ? '#fff' : TINTA}>
                {dia}
              </Txt>
            ) : null}
          </g>
        )
      })}
      <Txt x={260} y={176} size={48} fill={CINZA}>
        …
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
        {txt(v, 'pergunta', 'dia 20: ?')}
      </Txt>
    </>
  )
}

/** A mesa medida em palmos grandes e, embaixo, quantos palmos pequenos cabem num grande. */
function Palmos({ v }: Readonly<{ v: Valores }>) {
  const grandes = Math.min(8, num(v, 'grandes', 6)),
    cabem = Math.min(4, num(v, 'cabem', 2))
  const nomeA = txt(v, 'nomeA', 'papai'),
    nomeB = txt(v, 'nomeB', 'Dedé')
  const passo = 440 / grandes
  const pequeno = 180 / cabem
  return (
    <>
      <Txt x={260} y={26} size={24} fill={AZUL}>
        {`${grandes} palmos do ${nomeA}`}
      </Txt>
      {contagem(grandes).map((i) => {
        const x = 40 + i * passo
        return (
          <path
            key={`p${i}`}
            d={`M${x + 3} 80 Q${x + passo / 2} 30 ${x + passo - 3} 80`}
            fill="none"
            stroke={AZUL}
            strokeWidth={4}
            strokeLinecap="round"
          />
        )
      })}
      <rect
        x={30}
        y={82}
        width={460}
        height={26}
        rx={6}
        fill="#c2410c"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <path d="M64 108 V156 M456 108 V156" stroke={TINTA} strokeWidth={10} strokeLinecap="round" />
      <rect
        x={40}
        y={182}
        width={180}
        height={28}
        rx={6}
        fill={AZUL}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={240} y={205} size={24} anchor="start">
        {`1 palmo do ${nomeA}`}
      </Txt>
      {contagem(cabem).map((i) => (
        <rect
          key={`d${i}`}
          x={40 + i * pequeno + 2}
          y={234}
          width={pequeno - 4}
          height={28}
          rx={6}
          fill={ROSA}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <Txt x={240} y={257} size={24} anchor="start">
        {`= ${cabem} palmos do ${nomeB}`}
      </Txt>
    </>
  )
}

/** A folha quadriculada com um canto recortado; o tamanho da casinha aparece nas bordas. */
function Recorte({ v }: Readonly<{ v: Valores }>) {
  const C = Math.min(8, num(v, 'colunas', 6)),
    L = Math.min(5, num(v, 'linhas', 4)),
    cc = Math.min(C - 1, num(v, 'corteColunas', 2)),
    cl = Math.min(L - 1, num(v, 'corteLinhas', 2))
  const u = Math.min(48, 360 / C, 200 / L)
  const x0 = 260 - (C * u) / 2,
    y0 = 36
  const xc = x0 + (C - cc) * u,
    xf = x0 + C * u,
    yc = y0 + cl * u,
    yf = y0 + L * u
  return (
    <>
      <rect
        x={xc}
        y={y0}
        width={cc * u}
        height={cl * u}
        fill="none"
        stroke={CINZA}
        strokeWidth={3}
        strokeDasharray="8 7"
      />
      <Txt x={(xc + xf) / 2} y={(y0 + yc) / 2 + 8} size={20} fill={CINZA}>
        recorte
      </Txt>
      <path
        d={`M${x0} ${y0} H${xc} V${yc} H${xf} V${yf} H${x0}Z`}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      {contagem(C - 1).map((i) => (
        <path key={`tb${i}`} d={`M${x0 + (i + 1) * u} ${yf} v-12`} stroke={TINTA} strokeWidth={3} />
      ))}
      {contagem(L - 1).map((j) => (
        <path key={`tl${j}`} d={`M${x0} ${y0 + (j + 1) * u} h12`} stroke={TINTA} strokeWidth={3} />
      ))}
      <Txt x={(x0 + xf) / 2} y={yf + 34} size={24}>
        {`${C} quadradinhos`}
      </Txt>
      <Txt x={x0 - 22} y={(y0 + yf) / 2 + 9} size={26}>
        {L}
      </Txt>
      <Txt x={(xc + xf) / 2} y={y0 - 8} size={22} fill={CINZA}>
        {cc}
      </Txt>
      <Txt x={xf + 18} y={(y0 + yc) / 2 + 8} size={22} fill={CINZA}>
        {cl}
      </Txt>
    </>
  )
}

const COR_DA_MOLDURA: Readonly<Record<string, string>> = {
  vermelha: VERMELHO,
  azul: AZUL,
  verde: VERDE,
  amarela: '#facc15',
  roxa: '#8b5cf6',
}

function Moldura({ x, y, cor }: Readonly<{ x: number; y: number; cor: string }>) {
  return (
    <>
      <rect
        x={x - 34}
        y={y - 34}
        width={68}
        height={68}
        rx={10}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <rect
        x={x - 28}
        y={y - 28}
        width={56}
        height={56}
        rx={6}
        fill="#fff"
        stroke={COR_DA_MOLDURA[cor] ?? AZUL}
        strokeWidth={9}
      />
    </>
  )
}

/** Os símbolos, as molduras e o único par que não pode (riscado). */
function Molduras({ v }: Readonly<{ v: Valores }>) {
  const simbolos = lista<string>(v, 'simbolos', ['estrela', 'lua', 'sol'])
    .filter((f) => f in FORMAS)
    .slice(0, 4)
  const molduras = lista<string>(v, 'molduras', ['vermelha', 'azul', 'verde', 'amarela']).slice(
    0,
    4,
  )
  const [ps = 'lua', pm = 'vermelha'] = lista<string>(v, 'proibido', ['lua', 'vermelha'])
  return (
    <>
      {simbolos.map((s, i) => (
        <g key={s} transform={`translate(${44 + i * 62} 76) scale(1.3)`}>
          {FORMAS[s]}
        </g>
      ))}
      <Txt x={44 + ((simbolos.length - 1) * 62) / 2} y={146} size={22} fill={CINZA}>
        {`${simbolos.length} símbolos`}
      </Txt>
      {molduras.map((m, i) => (
        <Moldura key={m} x={250 + i * 74} y={76} cor={m} />
      ))}
      <Txt x={250 + ((molduras.length - 1) * 74) / 2} y={146} size={22} fill={CINZA}>
        {`${molduras.length} molduras`}
      </Txt>
      <Moldura x={190} y={226} cor={pm} />
      <g transform="translate(190 226) scale(1.1)">{FORMAS[ps]}</g>
      <path
        d="M146 270 L234 182"
        stroke={VERMELHO}
        strokeWidth={8}
        strokeLinecap="round"
        opacity={0.9}
      />
      <Txt x={250} y={238} size={32} fill={VERMELHO} anchor="start">
        não pode
      </Txt>
    </>
  )
}

const FRUTAS: Readonly<Record<string, { largura: number; desenho: ReactNode }>> = {
  maca: {
    largura: 32,
    desenho: (
      <>
        <path
          d="M0 -30 q2 -8 8 -11"
          stroke="#7a5a2b"
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
        <circle cx={0} cy={-15} r={15} fill={VERMELHO} stroke={TINTA} strokeWidth={2.5} />
      </>
    ),
  },
  abacaxi: {
    largura: 32,
    desenho: (
      <>
        <path
          d="M-8 -34 L-4 -46 L0 -36 L4 -46 L8 -34Z"
          fill={VERDE}
          stroke={TINTA}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <ellipse cx={0} cy={-17} rx={14} ry={18} fill="#facc15" stroke={TINTA} strokeWidth={2.5} />
        <path d="M-9 -24 L9 -10 M9 -24 L-9 -10" stroke="#a16207" strokeWidth={1.8} />
      </>
    ),
  },
  melancia: {
    largura: 64,
    desenho: (
      <>
        <ellipse cx={0} cy={-20} rx={32} ry={20} fill={VERDE} stroke={TINTA} strokeWidth={2.5} />
        <path
          d="M-18 -36 Q-24 -20 -18 -4 M0 -40 V0 M18 -36 Q24 -20 18 -4"
          stroke="#14532d"
          strokeWidth={3}
          fill="none"
        />
      </>
    ),
  },
}

/** Duas balanças em equilíbrio, com frutas nos pratos. */
function DuasBalancas({ v }: Readonly<{ v: Valores }>) {
  const balancas = [
    [
      134,
      lista<string>(v, 'esquerda1', ['abacaxi']),
      lista<string>(v, 'direita1', ['maca', 'maca', 'maca']),
    ],
    [
      388,
      lista<string>(v, 'esquerda2', ['melancia']),
      lista<string>(v, 'direita2', ['abacaxi', 'abacaxi', 'maca']),
    ],
  ] as const
  return (
    <>
      {balancas.map(([cx, esquerda, direita], b) => (
        <g key={cx}>
          <path
            d={`M${cx} 60 V244 M${cx - 50} 258 H${cx + 50}`}
            stroke={TINTA}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <path
            d={`M${cx - 66} 66 H${cx + 66}`}
            stroke={TINTA}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <circle cx={cx} cy={66} r={8} fill={TINTA} />
          {(
            [
              [cx - 66, esquerda],
              [cx + 66, direita],
            ] as const
          ).map(([x, itens]) => {
            const frutas = itens.slice(0, 3)
            const larguras = frutas.map((f) => FRUTAS[f]?.largura ?? 32)
            const total = larguras.reduce((a, l) => a + l, 0)
            let cursor = x - total / 2
            return (
              <g key={x}>
                <path
                  d={`M${x} 66 L${x - 42} 170 M${x} 66 L${x + 42} 170`}
                  stroke={TINTA}
                  strokeWidth={2.5}
                />
                <path
                  d={`M${x - 50} 170 H${x + 50} Q${x} 200 ${x - 50} 170Z`}
                  fill={PAPEL}
                  stroke={TINTA}
                  strokeWidth={3}
                />
                {frutas.map((f, i) => {
                  const l = larguras[i] ?? 32
                  const fx = cursor + l / 2
                  cursor += l
                  return (
                    // biome-ignore lint/suspicious/noArrayIndexKey: a fruta na sua posição do prato
                    <g key={`${x}-${i}`} transform={`translate(${fx} 169)`}>
                      {FRUTAS[f]?.desenho ?? FRUTAS.maca?.desenho}
                    </g>
                  )
                })}
              </g>
            )
          })}
          <Txt x={cx} y={292} size={22} fill={CINZA}>
            {`${b + 1}ª balança`}
          </Txt>
        </g>
      ))}
    </>
  )
}

/** As badaladas na linha do tempo: só o começo e o fim marcados; depois, a pergunta. */
function Badaladas({ v }: Readonly<{ v: Valores }>) {
  const toques = Math.min(5, Math.max(2, num(v, 'toques', 3))),
    segundos = num(v, 'segundos', 4),
    pergunta = num(v, 'pergunta', 6)
  const xa = 60,
    xb = 360
  return (
    <>
      <path d={`M30 160 H${xb + 40}`} stroke={TINTA} strokeWidth={4} />
      {[
        [xa, 0],
        [xb, segundos],
      ].map(([x = 0, s]) => (
        <g key={x}>
          <path d={`M${x} 148 V172`} stroke={TINTA} strokeWidth={3} />
          <Txt x={x} y={198} size={24} fill={CINZA}>
            {s}
          </Txt>
        </g>
      ))}
      {contagem(toques).map((i) => {
        const x = xa + (i * (xb - xa)) / (toques - 1)
        return (
          <g key={`s${x}`}>
            <Txt x={x} y={52} size={22} fill={AZUL}>
              {`${i + 1}ª`}
            </Txt>
            <g transform={`translate(${x} 100)`}>
              <path
                d="M-20 18 Q-20 -18 0 -22 Q20 -18 20 18Z"
                fill={AMARELO}
                stroke={TINTA}
                strokeWidth={3}
                strokeLinejoin="round"
              />
              <circle cx={0} cy={24} r={6} fill={TINTA} />
            </g>
          </g>
        )
      })}
      <Txt x={460} y={168} size={22} fill={CINZA}>
        segundos
      </Txt>
      <rect
        x={70}
        y={218}
        width={380}
        height={70}
        rx={16}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={260} y={264} size={30} fill={AZUL}>
        {`da 1ª à ${pergunta}ª badalada: ?`}
      </Txt>
    </>
  )
}

/** Contas com figuras: cada linha é "figura + figura = número" (a última pode ser "?"). */
function Codigo({ v }: Readonly<{ v: Valores }>) {
  const contas = lista<string>(v, 'contas', [
    'estrela estrela = 10',
    'estrela lua = 8',
    'lua lua estrela = ?',
  ]).slice(0, 3)
  return (
    <>
      {contas.map((conta, k) => {
        const [esq = '', dir = '?'] = conta.split('=').map((s) => s.trim())
        const figuras = esq
          .split(/\s+/)
          .filter((f) => f in FORMAS)
          .slice(0, 4)
        const y = 56 + k * 92
        const xIgual = 80 + (figuras.length - 1) * 100 + 70
        const pergunta = dir === '?'
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: a conta na sua linha
          <g key={`l${k}`}>
            {figuras.map((f, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a figura na sua posição da conta
              <g key={`f${i}`}>
                <g transform={`translate(${80 + i * 100} ${y}) scale(1.4)`}>{FORMAS[f]}</g>
                {i ? (
                  <Txt x={80 + i * 100 - 50} y={y + 14} size={40}>
                    +
                  </Txt>
                ) : null}
              </g>
            ))}
            <Txt x={xIgual} y={y + 14} size={40}>
              =
            </Txt>
            {pergunta ? (
              <rect
                x={xIgual + 30}
                y={y - 32}
                width={72}
                height={64}
                rx={14}
                fill="#fff"
                stroke={AZUL}
                strokeWidth={4}
                strokeDasharray="10 8"
              />
            ) : null}
            <Txt x={xIgual + 66} y={y + 16} size={44} fill={pergunta ? AZUL : TINTA}>
              {dir}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

/** As primeiras escadas de quadradinhos (a figura n tem n degraus); depois, a pergunta. */
function Escada({ v }: Readonly<{ v: Valores }>) {
  const mostra = Math.min(3, num(v, 'mostra', 3)),
    pergunta = num(v, 'pergunta', 6)
  const u = 36,
    base = 152
  const inicios = [40, 130, 256]
  return (
    <>
      {contagem(mostra).map((k) => {
        const n = k + 1,
          x0 = inicios[k] ?? 40
        return (
          <g key={`fig${n}`}>
            {contagem(n).map((c) =>
              contagem(c + 1).map((z) => (
                <rect
                  key={`q${c}-${z}`}
                  x={x0 + c * u}
                  y={base - (z + 1) * u}
                  width={u}
                  height={u}
                  fill={AMARELO}
                  stroke={TINTA}
                  strokeWidth={3}
                />
              )),
            )}
            <Txt x={x0 + (n * u) / 2} y={188} size={24} fill={CINZA}>
              {`${n}ª`}
            </Txt>
          </g>
        )
      })}
      <Txt x={436} y={124} size={48} fill={CINZA}>
        …
      </Txt>
      <rect
        x={110}
        y={206}
        width={300}
        height={80}
        rx={18}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={260} y={258} size={32} fill={AZUL}>
        {`${pergunta}ª figura: ?`}
      </Txt>
    </>
  )
}

/** Duas barras com nome: a segunda é igual à primeira e mais um pedaço; juntas dão o total. */
function DuasBarras({ v }: Readonly<{ v: Valores }>) {
  const [a = 'Debinha', b = 'Dedé'] = lista<string>(v, 'nomes', ['Debinha', 'Dedé'])
  const extra = num(v, 'extra', 6)
  const linhas = [
    [a, 0],
    [b, extra],
  ] as const
  return (
    <>
      {linhas.map(([nome, mais], k) => {
        const y = 46 + k * 116
        return (
          <g key={nome}>
            <Txt x={16} y={y + 46} size={28} anchor="start">
              {nome}
            </Txt>
            <rect
              x={138}
              y={y}
              width={140}
              height={70}
              rx={10}
              fill={AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={3.5}
            />
            {mais ? (
              <g>
                <rect
                  x={282}
                  y={y}
                  width={70}
                  height={70}
                  rx={10}
                  fill={AMARELO}
                  stroke={TINTA}
                  strokeWidth={3.5}
                />
                <Txt x={317} y={y + 46} size={28}>
                  {`+${mais}`}
                </Txt>
              </g>
            ) : null}
          </g>
        )
      })}
      <path
        d="M380 46 Q414 46 414 139 Q414 232 380 232"
        fill="none"
        stroke={TINTA}
        strokeWidth={4}
      />
      <path d="M414 139 H430" stroke={TINTA} strokeWidth={4} />
      <Txt x={470} y={156} size={50}>
        {num(v, 'total', 20)}
      </Txt>
      <Txt x={470} y={196} size={20} fill={CINZA}>
        juntos
      </Txt>
    </>
  )
}

/** Os desenhos que só esta prova usa (os da 1ª fase servem a todas). */
export const DESENHOS_CANGURU: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'cp-casas': Casas,
  'cp-padrao': Padrao,
  'cp-fitas': Fitas,
  'cp-barras': Barras,
  'cp-cubos': Cubos,
  'cp-robo': Robo,
  'cp-cartas': Cartas,
  'cp-balanca': Balanca,
  'cp-malha': Malha,
  'cp-piscas': Piscas,
  'cp-ovos': Ovos,
  'cp-luvas': Luvas,
  'cp-fila': Fila,
  'cp-mes': Mes,
  'cp-palmos': Palmos,
  'cp-recorte': Recorte,
  'cp-molduras': Molduras,
  'cp-duas-balancas': DuasBalancas,
  'cp-badaladas': Badaladas,
  'cp-codigo': Codigo,
  'cp-escada': Escada,
  'cp-duas-barras': DuasBarras,
}
