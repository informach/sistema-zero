import type { ReactNode } from 'react'
import { AZUL, AZUL_CLARO, CINZA, lista, num, TINTA, Txt, txt, type Valores } from './formas'

const SOL = '#ffc02e'
const VERDE = '#2fbf71'
const ROSA = '#f368a6'
const LARANJA = '#f97316'
const GRADE = '#d6deea'

/** 0, 1, …, n − 1: as posições de peças iguais (a chave é a posição, que não muda). */
const contagem = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i)

/**
 * Os desenhos da prova Mirim 2 · 1ª fase do Construtor (canvas revisado), todos numa área de
 * 520 × 300. Os parâmetros vêm do conteúdo (só o que o enunciado já diz); nenhum desenho mostra a
 * resposta.
 */

function QuadroValor({ v }: Readonly<{ v: Valores }>) {
  const casas = lista<string>(v, 'casas', ['milhar', 'centena', 'dezena', 'unidade']).slice(0, 5)
  const fichas = lista<number>(v, 'fichas', [3, 12, 0, 5])
  const passo = 504 / Math.max(1, casas.length),
    largura = passo - 12
  return (
    <>
      {casas.map((nome, i) => {
        const x = 14 + i * passo
        return (
          <g key={nome}>
            <rect
              x={x}
              y={40}
              width={largura}
              height={66}
              rx={12}
              fill={i === 0 ? AZUL : AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={x + largura / 2} y={82} size={22} fill={i === 0 ? '#fff' : TINTA}>
              {nome}
            </Txt>
            <rect
              x={x}
              y={118}
              width={largura}
              height={150}
              rx={12}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={x + largura / 2} y={220} size={64}>
              {fichas[i] ?? 0}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={296} size={20} fill={CINZA}>
        fichas em cada casa do quadro
      </Txt>
    </>
  )
}

function BarraFracao({ v }: Readonly<{ v: Valores }>) {
  const quadradinhos = Math.min(24, Math.max(1, num(v, 'quadradinhos', 12))),
    partes = Math.min(8, Math.max(1, num(v, 'partes', 4)))
  const passo = 480 / quadradinhos,
    parte = 480 / partes
  return (
    <>
      <Txt x={260} y={40} size={22} fill={CINZA}>
        {`a barra inteira tem ${quadradinhos} quadradinhos`}
      </Txt>
      {contagem(quadradinhos).map((i) => (
        <rect
          key={`q${i}`}
          x={22 + i * passo}
          y={90}
          width={passo - 2}
          height={70}
          rx={4}
          fill="#fff"
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      {contagem(partes).map((k) => {
        const x0 = 22 + k * parte
        return (
          <g key={`p${k}`}>
            <path
              d={`M${x0 + 4} 180 q${(parte - 8) / 2} 26 ${parte - 8} 0`}
              fill="none"
              stroke={AZUL}
              strokeWidth={4}
            />
            <Txt x={x0 + parte / 2} y={222} size={34} fill={AZUL}>
              {txt(v, 'parte', '¼')}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={280} size={26}>
        {`pintaram ${txt(v, 'fracao', '¾')} da barra`}
      </Txt>
    </>
  )
}

/** Onde começa cada figura de palitos (a 1ª, a 2ª e a 3ª). */
const INICIO_DOS_PALITOS = [30, 120, 240] as const

function Palitos({ x0, n }: Readonly<{ x0: number; n: number }>) {
  const s = 36,
    y0 = 70
  return (
    <>
      {contagem(n + 1).map((i) => (
        <path
          key={`v${i}`}
          d={`M${x0 + i * s} ${y0} V${y0 + s}`}
          stroke={LARANJA}
          strokeWidth={6}
          strokeLinecap="round"
        />
      ))}
      {contagem(n).map((i) => (
        <path
          key={`h${i}`}
          d={`M${x0 + i * s} ${y0} H${x0 + (i + 1) * s} M${x0 + i * s} ${y0 + s} H${x0 + (i + 1) * s}`}
          stroke={LARANJA}
          strokeWidth={6}
          strokeLinecap="round"
        />
      ))}
    </>
  )
}

function PalitosQuadrados({ v }: Readonly<{ v: Valores }>) {
  const palitos = lista<number>(v, 'palitos', [4, 7, 10]).slice(0, INICIO_DOS_PALITOS.length)
  return (
    <>
      {INICIO_DOS_PALITOS.slice(0, palitos.length).map((x0, k) => {
        const centro = x0 + (k + 1) * 18
        return (
          <g key={`f${x0}`}>
            <Palitos x0={x0} n={k + 1} />
            <Txt x={centro} y={150} size={22} fill={CINZA}>
              {`${k + 1}ª`}
            </Txt>
            <Txt x={centro} y={178} size={18} fill={CINZA}>
              {`${palitos[k]} palitos`}
            </Txt>
          </g>
        )
      })}
      <Txt x={400} y={106} size={48} fill={CINZA}>
        …
      </Txt>
      <rect
        x={150}
        y={214}
        width={220}
        height={70}
        rx={16}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={260} y={260} size={32} fill={AZUL}>
        {`${num(v, 'pergunta', 10)}ª figura: ?`}
      </Txt>
    </>
  )
}

function MalhaL({ v }: Readonly<{ v: Valores }>) {
  const s = 44,
    gx = 40,
    gy = 20
  const celulas = lista<readonly number[]>(v, 'celulas', [
    [1, 1],
    [1, 2],
    [1, 3],
    [1, 4],
    [2, 4],
    [3, 4],
  ]).filter(([c = -1, r = -1]) => c >= 0 && c < 7 && r >= 0 && r < 6)
  const ocupada = new Set(celulas.map(([c, r]) => `${c},${r}`))
  /** O contorno: os lados de quadradinho que não encostam em outro quadradinho da figura. */
  const contorno = celulas
    .flatMap(([c = 0, r = 0]) => {
      const x = gx + c * s,
        y = gy + r * s
      return [
        ocupada.has(`${c},${r - 1}`) ? '' : `M${x} ${y} H${x + s}`,
        ocupada.has(`${c},${r + 1}`) ? '' : `M${x} ${y + s} H${x + s}`,
        ocupada.has(`${c - 1},${r}`) ? '' : `M${x} ${y} V${y + s}`,
        ocupada.has(`${c + 1},${r}`) ? '' : `M${x + s} ${y} V${y + s}`,
      ]
    })
    .filter(Boolean)
    .join(' ')
  const lado = num(v, 'lado', 1)
  return (
    <>
      {contagem(8).map((i) => (
        <path
          key={`gv${i}`}
          d={`M${gx + i * s} ${gy} V${gy + 6 * s}`}
          stroke={GRADE}
          strokeWidth={2}
        />
      ))}
      {contagem(7).map((j) => (
        <path
          key={`gh${j}`}
          d={`M${gx} ${gy + j * s} H${gx + 7 * s}`}
          stroke={GRADE}
          strokeWidth={2}
        />
      ))}
      {celulas.map(([c = 0, r = 0]) => (
        <rect
          key={`c${c},${r}`}
          x={gx + c * s}
          y={gy + r * s}
          width={s}
          height={s}
          fill={AZUL_CLARO}
          stroke={AZUL}
          strokeWidth={2}
        />
      ))}
      <path
        d={contorno}
        fill="none"
        stroke={TINTA}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Txt x={462} y={112} size={20} fill={CINZA}>
        cada
      </Txt>
      <Txt x={462} y={136} size={20} fill={CINZA}>
        quadrado
      </Txt>
      <Txt x={462} y={160} size={20} fill={CINZA}>
        {`tem ${lado} cm`}
      </Txt>
      <Txt x={462} y={184} size={20} fill={CINZA}>
        de lado
      </Txt>
      <rect
        x={440}
        y={204}
        width={44}
        height={44}
        fill={AZUL_CLARO}
        stroke={AZUL}
        strokeWidth={2}
      />
      <Txt x={462} y={272} size={18} fill={CINZA}>
        {`${lado} cm`}
      </Txt>
    </>
  )
}

const CORES_DAS_COLUNAS = [AZUL, VERDE, SOL, ROSA] as const

function GraficoColunas({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', ['futebol', 'vôlei', 'basquete', 'natação']).slice(0, 4)
  const alunos = lista<number>(v, 'alunos', [14, 8, 10, 6])
  const maximo = Math.max(1, num(v, 'maximo', 16)),
    passo = Math.max(1, num(v, 'passo', 2))
  const x0 = 60,
    y0 = 262,
    h = 210
  const altura = (n: number) => (Math.min(Math.max(0, n), maximo) * h) / maximo
  return (
    <>
      <Txt x={14} y={26} size={20} fill={CINZA} anchor="start">
        {txt(v, 'titulo', 'Esporte preferido da turma')}
      </Txt>
      {contagem(Math.floor(maximo / passo) + 1).map((k) => {
        const y = Math.round(y0 - altura(k * passo))
        return (
          <g key={`l${k}`}>
            <path d={`M${x0} ${y} H500`} stroke="#e3e8f0" strokeWidth={2} />
            <Txt x={x0 - 10} y={y + 6} size={16} fill={CINZA} anchor="end">
              {k * passo}
            </Txt>
          </g>
        )
      })}
      {nomes.map((nome, i) => {
        const x = x0 + 30 + i * 108,
          hh = Math.round(altura(alunos[i] ?? 0))
        return (
          <g key={nome}>
            <rect
              x={x}
              y={y0 - hh}
              width={64}
              height={hh}
              rx={6}
              fill={CORES_DAS_COLUNAS[i] ?? AZUL}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={x + 32} y={y0 + 26} size={18}>
              {nome}
            </Txt>
          </g>
        )
      })}
      <path d={`M${x0} 40 V${y0} H500`} stroke={TINTA} strokeWidth={3} fill="none" />
    </>
  )
}

function Etiqueta({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <path
        d="M40 60 H330 L400 150 L330 240 H40 Z"
        fill="#fff7d6"
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <circle cx={340} cy={150} r={12} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <Txt x={70} y={116} size={30} anchor="start">
        {txt(v, 'item', 'Livro')}
      </Txt>
      <Txt x={70} y={186} size={60} anchor="start">
        {`R$ ${num(v, 'preco', 40)}`}
      </Txt>
      <circle cx={440} cy={76} r={62} fill={ROSA} stroke={TINTA} strokeWidth={4} />
      <Txt x={440} y={72} size={38} fill="#fff">
        {`${num(v, 'desconto', 25)}%`}
      </Txt>
      <Txt x={440} y={104} size={16} fill="#fff">
        de desconto
      </Txt>
      <Txt x={260} y={288} size={22} fill={CINZA}>
        {txt(v, 'rodape', 'promoção da livraria')}
      </Txt>
    </>
  )
}

function Caminhos({ v }: Readonly<{ v: Valores }>) {
  const colunas = Math.min(3, Math.max(1, num(v, 'colunas', 3))),
    linhas = Math.min(2, Math.max(1, num(v, 'linhas', 2)))
  const p = colunas === 3 ? 92 : 104,
    x0 = 150,
    y0 = 250
  const ex = x0 + colunas * p + 56,
    ey = y0 - linhas * p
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
      <path
        d={`M${x0 - 92} ${y0 - 6} L${x0 - 62} ${y0 - 34} L${x0 - 32} ${y0 - 6}Z`}
        fill="#c2410c"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <rect
        x={x0 - 86}
        y={y0 - 6}
        width={48}
        height={40}
        rx={4}
        fill={ROSA}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={x0 - 62} y={y0 - 46} size={22} fill={CINZA}>
        casa
      </Txt>
      <rect
        x={ex - 30}
        y={ey - 20}
        width={60}
        height={48}
        rx={5}
        fill={SOL}
        stroke={TINTA}
        strokeWidth={3}
      />
      <path
        d={`M${ex - 36} ${ey - 20} L${ex} ${ey - 42} L${ex + 36} ${ey - 20}Z`}
        fill="#1343b8"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Txt x={ex} y={ey + 54} size={22} fill={CINZA}>
        escola
      </Txt>
      <Txt x={470} y={286} size={22} fill={CINZA}>
        → ou ↑
      </Txt>
    </>
  )
}

function QuadroNumeros({ v }: Readonly<{ v: Valores }>) {
  const ate = num(v, 'ate', 30),
    multiplo = Math.max(1, num(v, 'multiplo', 3)),
    mostra = Math.min(10, num(v, 'mostra', 10))
  const pintado = (n: number) => n % multiplo === 0
  return (
    <>
      <Txt x={260} y={32} size={22} fill={CINZA}>
        {`números de 1 a ${ate}`}
      </Txt>
      {contagem(mostra).map((i) => {
        const n = i + 1,
          x = 20 + i * 48
        return (
          <g key={`n${n}`}>
            <rect
              x={x}
              y={60}
              width={42}
              height={52}
              rx={8}
              fill={pintado(n) ? SOL : '#fff'}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={x + 21} y={96} size={24}>
              {n}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={160} size={48} fill={CINZA}>
        …
      </Txt>
      <rect
        x={212}
        y={186}
        width={42}
        height={52}
        rx={8}
        fill={pintado(ate) ? SOL : '#fff'}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={233} y={222} size={22}>
        {ate}
      </Txt>
      <rect
        x={64}
        y={254}
        width={26}
        height={26}
        rx={6}
        fill={SOL}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={100} y={274} size={20} fill={CINZA} anchor="start">
        {`múltiplos de ${multiplo} (pintados)`}
      </Txt>
    </>
  )
}

/** Um prato da balança: as caixas com "?" e, ao lado, as bolinhas em colunas de até 3. */
function PratoDaBalanca({
  cx,
  caixas,
  bolinhas,
}: Readonly<{ cx: number; caixas: number; bolinhas: number }>) {
  const x0 = cx - 90,
    bx = x0 + caixas * 44 + 10,
    colunas = Math.max(1, Math.ceil(bolinhas / 3))
  return (
    <>
      {contagem(caixas).map((i) => (
        <g key={`c${i}`}>
          <rect
            x={x0 + i * 44}
            y={128}
            width={40}
            height={46}
            rx={7}
            fill={AZUL}
            stroke={TINTA}
            strokeWidth={3}
          />
          <Txt x={x0 + i * 44 + 20} y={160} size={24} fill="#fff">
            ?
          </Txt>
        </g>
      ))}
      {contagem(bolinhas).map((i) => (
        <circle
          key={`b${i}`}
          cx={bx + (i % colunas) * 24}
          cy={162 - Math.floor(i / colunas) * 24}
          r={11}
          fill={SOL}
          stroke={TINTA}
          strokeWidth={2.5}
        />
      ))}
      <Txt x={cx} y={254} size={22} fill={CINZA}>
        {`${caixas} ${caixas === 1 ? 'caixa' : 'caixas'} e ${bolinhas}`}
      </Txt>
    </>
  )
}

function BalancaDupla({ v }: Readonly<{ v: Valores }>) {
  const limite = (chave: string, padrao: number, maximo: number) =>
    Math.min(maximo, Math.max(0, num(v, chave, padrao)))
  return (
    <>
      <path d="M260 64 V246 M190 262 H330" stroke={TINTA} strokeWidth={7} strokeLinecap="round" />
      <path d="M100 72 H420" stroke={TINTA} strokeWidth={7} strokeLinecap="round" />
      <circle cx={260} cy={72} r={10} fill={TINTA} />
      {[100, 420].map((cx) => (
        <g key={`prato${cx}`}>
          <path
            d={`M${cx} 72 L${cx - 84} 176 M${cx} 72 L${cx + 84} 176`}
            stroke={TINTA}
            strokeWidth={3}
          />
          <path
            d={`M${cx - 96} 176 H${cx + 96} Q${cx} 216 ${cx - 96} 176Z`}
            fill="#fde7c4"
            stroke={TINTA}
            strokeWidth={3.5}
          />
        </g>
      ))}
      <PratoDaBalanca
        cx={100}
        caixas={limite('caixasEsquerda', 3, 3)}
        bolinhas={limite('bolinhasEsquerda', 4, 6)}
      />
      <PratoDaBalanca
        cx={420}
        caixas={limite('caixasDireita', 1, 3)}
        bolinhas={limite('bolinhasDireita', 12, 12)}
      />
    </>
  )
}

const CORES_DAS_BOLAS: Readonly<Record<string, string>> = {
  vermelhas: '#ef4444',
  azuis: AZUL,
  verdes: VERDE,
  amarelas: SOL,
  rosas: ROSA,
}

function CaixaBolas({ v }: Readonly<{ v: Valores }>) {
  const cores = lista<string>(v, 'cores', ['vermelhas', 'azuis', 'verdes']).slice(0, 3)
  const quantidades = lista<number>(v, 'quantidades', [5, 4, 3])
  let k = 0
  const bolas = cores.flatMap((cor, i) =>
    contagem(Math.min(6, quantidades[i] ?? 0)).map(() => ({ cor, k: k++ })),
  )
  return (
    <>
      <rect
        x={24}
        y={70}
        width={300}
        height={210}
        rx={18}
        fill="#e8c597"
        stroke={TINTA}
        strokeWidth={4}
      />
      <rect x={134} y={84} width={80} height={14} rx={7} fill="#8a5a1f" />
      {bolas.map((b) => (
        <circle
          key={`b${b.k}`}
          cx={64 + (b.k % 6) * 44}
          cy={140 + Math.floor(b.k / 6) * 52}
          r={19}
          fill={CORES_DAS_BOLAS[b.cor] ?? CINZA}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <Txt x={260} y={42} size={22} fill={CINZA}>
        sem olhar dentro da caixa
      </Txt>
      {cores.map((cor, i) => {
        const y = 120 + i * 56
        return (
          <g key={cor}>
            <circle
              cx={356}
              cy={y}
              r={14}
              fill={CORES_DAS_BOLAS[cor] ?? CINZA}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={378} y={y + 8} size={22} anchor="start">
              {`${quantidades[i] ?? 0} ${cor}`}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

function Venn({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <circle
        cx={200}
        cy={150}
        r={112}
        fill={AZUL}
        fillOpacity={0.18}
        stroke={AZUL}
        strokeWidth={4}
      />
      <circle
        cx={320}
        cy={150}
        r={112}
        fill={VERDE}
        fillOpacity={0.22}
        stroke="#0b7a54"
        strokeWidth={4}
      />
      <Txt x={140} y={30} size={20} fill="#1343b8">
        {`gostam de ${txt(v, 'a', 'futebol')}: ${num(v, 'totalA', 15)}`}
      </Txt>
      <Txt x={386} y={30} size={20} fill="#0b7a54">
        {`gostam de ${txt(v, 'b', 'vôlei')}: ${num(v, 'totalB', 12)}`}
      </Txt>
      <Txt x={260} y={162} size={52}>
        {num(v, 'ambos', 5)}
      </Txt>
      <Txt x={260} y={194} size={18} fill={CINZA}>
        os dois
      </Txt>
      <Txt x={150} y={162} size={44} fill="#1343b8">
        ?
      </Txt>
      <Txt x={370} y={162} size={44} fill="#0b7a54">
        ?
      </Txt>
      <Txt x={260} y={292} size={20} fill={CINZA}>
        todos gostam de pelo menos um
      </Txt>
    </>
  )
}

function Van({ x, y }: Readonly<{ x: number; y: number }>) {
  return (
    <>
      <rect x={x} y={y} width={128} height={66} rx={14} fill={SOL} stroke={TINTA} strokeWidth={3} />
      <rect
        x={x + 92}
        y={y + 10}
        width={26}
        height={24}
        rx={4}
        fill="#cfe7ff"
        stroke={TINTA}
        strokeWidth={2}
      />
      <circle cx={x + 28} cy={y + 70} r={13} fill={TINTA} />
      <circle cx={x + 100} cy={y + 70} r={13} fill={TINTA} />
    </>
  )
}

function Vans({ v }: Readonly<{ v: Valores }>) {
  const lugares = num(v, 'lugares', 8)
  return (
    <>
      <Van x={20} y={40} />
      <Van x={170} y={40} />
      <Txt x={350} y={84} size={48} fill={CINZA}>
        …
      </Txt>
      <Txt x={84} y={140} size={20} fill={CINZA}>
        {`${lugares} lugares`}
      </Txt>
      <Txt x={234} y={140} size={20} fill={CINZA}>
        {`${lugares} lugares`}
      </Txt>
      {contagem(10).map((i) => {
        const x = 40 + i * 30
        return (
          <g key={`c${x}`}>
            <circle cx={x} cy={192} r={10} fill="#f6d8ae" stroke={TINTA} strokeWidth={2.5} />
            <path
              d={`M${x - 12} 226 q0 -22 12 -22 q12 0 12 22z`}
              fill="#9fb5e8"
              stroke={TINTA}
              strokeWidth={2.5}
            />
          </g>
        )
      })}
      <Txt x={508} y={214} size={24} anchor="end">
        {`… ${num(v, 'criancas', 50)} crianças`}
      </Txt>
      <Txt x={260} y={284} size={22} fill={CINZA}>
        {`cada van leva no máximo ${lugares}`}
      </Txt>
    </>
  )
}

function Receita({ v }: Readonly<{ v: Valores }>) {
  const bolos = num(v, 'bolos', 4),
    ovos = num(v, 'ovos', 6)
  return (
    <>
      <rect
        x={14}
        y={20}
        width={492}
        height={266}
        rx={18}
        fill="#fffdf6"
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={260} y={62} size={28}>
        {`Receita da ${txt(v, 'dona', 'Debinha')}`}
      </Txt>
      <path d="M50 80 H470" stroke={GRADE} strokeWidth={3} />
      {contagem(Math.min(4, bolos)).map((i) => {
        const x = 66 + i * 62
        return (
          <g key={`bolo${x}`}>
            <path
              d={`M${x - 26} 160 h52 l-8 56 h-36z`}
              fill={ROSA}
              stroke={TINTA}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            <path
              d={`M${x - 28} 160 q28 -36 56 0`}
              fill="#fde7c4"
              stroke={TINTA}
              strokeWidth={3.5}
            />
          </g>
        )
      })}
      <Txt x={160} y={260} size={26} fill={CINZA}>
        {`${bolos} bolos`}
      </Txt>
      <path d="M290 180 H330" stroke={CINZA} strokeWidth={4} />
      <path d="M322 170 L334 180 L322 190" fill="none" stroke={CINZA} strokeWidth={4} />
      <Txt x={312} y={156} size={22} fill={CINZA}>
        usam
      </Txt>
      {contagem(Math.min(6, ovos)).map((i) => (
        <ellipse
          key={`ovo${i}`}
          cx={378 + (i % 3) * 42}
          cy={140 + Math.floor(i / 3) * 64}
          rx={17}
          ry={23}
          fill="#fff"
          stroke={TINTA}
          strokeWidth={3.5}
        />
      ))}
      <Txt x={420} y={260} size={26} fill={CINZA}>
        {`${ovos} ovos`}
      </Txt>
    </>
  )
}

/** Um ponto a `raio` do centro do relógio (cx, 140), girado `graus` a partir do 12. */
const ponto = (cx: number, raio: number, graus: number) => {
  const a = (graus * Math.PI) / 180
  return `${(cx + raio * Math.sin(a)).toFixed(1)} ${(140 - raio * Math.cos(a)).toFixed(1)}`
}

function RelogioDuracao({ v }: Readonly<{ v: Valores }>) {
  const horas = num(v, 'horas', 14),
    minutos = num(v, 'minutos', 50),
    duracaoHoras = num(v, 'duracaoHoras', 1),
    duracaoMinutos = num(v, 'duracaoMinutos', 35)
  const mm = (n: number) => String(n).padStart(2, '0')
  const cx = 120
  return (
    <>
      <circle cx={cx} cy={140} r={84} fill="#fff" stroke={TINTA} strokeWidth={5} />
      {contagem(12).map((k) => (
        <path
          key={`t${k}`}
          d={`M${ponto(cx, 70, k * 30)} L${ponto(cx, 78, k * 30)}`}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <path
        d={`M${cx} 140 L${ponto(cx, 64, minutos * 6)}`}
        stroke={AZUL}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d={`M${cx} 140 L${ponto(cx, 42, (horas % 12) * 30 + minutos * 0.5)}`}
        stroke={TINTA}
        strokeWidth={7}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={140} r={6} fill={TINTA} />
      <Txt x={cx} y={262} size={24}>
        {`começou ${horas}h${mm(minutos)}`}
      </Txt>
      <path d="M226 140 H300" stroke={CINZA} strokeWidth={4} />
      <path d="M290 130 L302 140 L290 150" fill="none" stroke={CINZA} strokeWidth={4} />
      <Txt x={262} y={120} size={20} fill={CINZA}>
        durou
      </Txt>
      <Txt x={262} y={176} size={26} fill={AZUL}>
        {`${duracaoHoras}h${mm(duracaoMinutos)}`}
      </Txt>
      <circle
        cx={400}
        cy={140}
        r={84}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={400} y={158} size={64} fill={AZUL}>
        ?
      </Txt>
      <Txt x={400} y={262} size={24}>
        terminou
      </Txt>
    </>
  )
}

function CartasSoma({ v }: Readonly<{ v: Valores }>) {
  const cartas = lista<number | string>(v, 'cartas', [1, 2, 3, 4]).slice(0, 4)
  return (
    <>
      {contagem(cartas.length).map((i) => {
        const x = 30 + i * 70
        return (
          <g key={`carta${x}`}>
            <rect
              x={x}
              y={40}
              width={58}
              height={78}
              rx={10}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3.5}
            />
            <Txt x={x + 29} y={94} size={40}>
              {cartas[i]}
            </Txt>
          </g>
        )
      })}
      <Txt x={380} y={92} size={20} fill={CINZA} anchor="start">
        cada carta
      </Txt>
      <Txt x={380} y={116} size={20} fill={CINZA} anchor="start">
        uma vez só
      </Txt>
      {[70, 132, 270, 332].map((x) => (
        <rect
          key={`vaga${x}`}
          x={x}
          y={170}
          width={54}
          height={70}
          rx={10}
          fill="#fff"
          stroke={AZUL}
          strokeWidth={3}
          strokeDasharray="8 6"
        />
      ))}
      <Txt x={240} y={220} size={44}>
        +
      </Txt>
      <Txt x={460} y={220} size={40} fill={AZUL}>
        = ?
      </Txt>
      <Txt x={260} y={290} size={22} fill={CINZA}>
        a maior soma possível
      </Txt>
    </>
  )
}

/** Os desenhos da prova do Construtor (fase1), numa área de 520 × 300. */
export const DESENHOS_CONSTRUTOR_FASE1: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'co-quadro-valor': QuadroValor,
  'co-barra-fracao': BarraFracao,
  'co-palitos-quadrados': PalitosQuadrados,
  'co-malha-l': MalhaL,
  'co-grafico-colunas': GraficoColunas,
  'co-etiqueta': Etiqueta,
  'co-caminhos': Caminhos,
  'co-quadro-numeros': QuadroNumeros,
  'co-balanca-dupla': BalancaDupla,
  'co-caixa-bolas': CaixaBolas,
  'co-venn': Venn,
  'co-vans': Vans,
  'co-receita': Receita,
  'co-relogio-duracao': RelogioDuracao,
  'co-cartas-soma': CartasSoma,
}
