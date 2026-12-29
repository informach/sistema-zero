import type { ReactNode } from 'react'
import { AZUL, AZUL_CLARO, CINZA, lista, num, TINTA, Txt, txt, type Valores } from './formas'

/**
 * Os desenhos do Canguru S (3º ano) do Visionário, todos numa área de 520 × 300. Os parâmetros vêm
 * do conteúdo e só repetem o que o enunciado diz; nenhum desenho mostra a resposta.
 */

/** 0, 1, …, n − 1: as posições de peças iguais (a chave é a posição, que não muda). */
const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const p = (n: number) => Number(n.toFixed(1))
/** Cada item com a sua posição, para a chave do desenho (a posição não muda). */
const numerados = <T,>(xs: readonly T[]) => xs.map((item, posicao) => [item, posicao] as const)
/** O ponto a `r` de (cx, cy), no ângulo `graus` (0 à direita, sentido horário na tela). */
const polar = (cx: number, cy: number, r: number, graus: number) =>
  [
    p(cx + r * Math.cos((graus * Math.PI) / 180)),
    p(cy + r * Math.sin((graus * Math.PI) / 180)),
  ] as const

const AMARELO = '#ffc02e'
const VERDE = '#16a34a'
const VERMELHO = '#ef4444'
const ROSA_CLARO = '#fde3ef'
const PAPEL = '#fff7d6'

/** Um quadro de texto com tracejado azul, para a pergunta. */
function Pergunta({
  x,
  y,
  w,
  h = 50,
  texto,
  size = 22,
}: Readonly<{ x: number; y: number; w: number; h?: number; texto: string; size?: number }>) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={14}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={3.5}
        strokeDasharray="10 8"
      />
      <Txt x={x + w / 2} y={y + h / 2 + size * 0.35} size={size} fill={AZUL}>
        {texto}
      </Txt>
    </>
  )
}

/** Uma seta reta com ponta, de (x1, y1) a (x2, y2). */
function Seta({
  x1,
  y1,
  x2,
  y2,
  corDaSeta = CINZA,
}: Readonly<{ x1: number; y1: number; x2: number; y2: number; corDaSeta?: string }>) {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const ponta = (d: number) => `${p(x2 - 12 * Math.cos(a + d))} ${p(y2 - 12 * Math.sin(a + d))}`
  return (
    <path
      d={`M${x1} ${y1} L${x2} ${y2} M${ponta(-0.45)} L${x2} ${y2} L${ponta(0.45)}`}
      fill="none"
      stroke={corDaSeta}
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

/** Um cartão branco com borda. */
function Cartao({
  x,
  y,
  w,
  h,
  fill = '#fff',
}: Readonly<{ x: number; y: number; w: number; h: number; fill?: string }>) {
  return (
    <rect x={x} y={y} width={w} height={h} rx={16} fill={fill} stroke={TINTA} strokeWidth={3} />
  )
}

/** Q1: as quatro notas na reta e a mudança. */
function Notas({ v }: Readonly<{ v: Valores }>) {
  const notas = lista<number>(v, 'notas', [5, 7, 7, 9])
  const x = (n: number) => p(60 + ((n - 4) * 400) / 6)
  const vistos: Record<number, number> = {}
  return (
    <>
      <Txt x={260} y={56} size={22} fill={AZUL}>
        {txt(v, 'mudanca', '')}
      </Txt>
      <path d="M40 170 H480" stroke={TINTA} strokeWidth={3} />
      {contagem(7).map((k) => (
        <g key={`t${k}`}>
          <path d={`M${x(4 + k)} 162 V178`} stroke={TINTA} strokeWidth={3} />
          <Txt x={x(4 + k)} y={202} size={20} weight={700}>
            {4 + k}
          </Txt>
        </g>
      ))}
      {numerados(notas).map(([n, k]) => {
        const altura = vistos[n] ?? 0
        vistos[n] = altura + 1
        return (
          <circle
            key={`n${k}`}
            cx={x(n)}
            cy={146 - altura * 30}
            r={13}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={3}
          />
        )
      })}
      <Pergunta x={140} y={228} w={240} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Q2: a bicicleta à vista e a prazo. */
function Parcelas({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <Cartao x={20} y={24} w={220} h={170} />
      <Txt x={130} y={56} size={20} fill={CINZA}>
        à vista
      </Txt>
      <circle cx={95} cy={112} r={22} fill="none" stroke={TINTA} strokeWidth={4} />
      <circle cx={165} cy={112} r={22} fill="none" stroke={TINTA} strokeWidth={4} />
      <path
        d="M95 112 L118 80 L150 80 L165 112 M118 80 L130 112 L150 80 M112 72 H126 M150 80 L146 68 H158"
        fill="none"
        stroke={AZUL}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Txt x={130} y={174} size={28}>
        {txt(v, 'vista', '')}
      </Txt>
      <Cartao x={270} y={24} w={230} h={170} />
      <Txt x={385} y={56} size={20} fill={CINZA}>
        a prazo
      </Txt>
      <Txt x={385} y={110} size={24}>
        {txt(v, 'entrada', '')}
      </Txt>
      <Txt x={385} y={158} size={24}>
        {txt(v, 'parcela', '')}
      </Txt>
      <Pergunta x={130} y={222} w={260} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Q3: o relógio às 12h10, com a altura da ponta acima do centro. */
function Relogio({ v }: Readonly<{ v: Valores }>) {
  const [tx, ty] = polar(170, 150, 82, -30)
  const [hx, hy] = polar(170, 150, 55, -85)
  const numeros = [
    ['12', -90],
    ['3', 0],
    ['6', 90],
    ['9', 180],
  ] as const
  return (
    <>
      <circle cx={170} cy={150} r={120} fill="#fff" stroke={TINTA} strokeWidth={4} />
      {contagem(12).map((k) => {
        const [x1, y1] = polar(170, 150, 108, k * 30)
        const [x2, y2] = polar(170, 150, 118, k * 30)
        return <path key={`t${k}`} d={`M${x1} ${y1} L${x2} ${y2}`} stroke={TINTA} strokeWidth={3} />
      })}
      {numeros.map(([n, g]) => {
        const [x, y] = polar(170, 150, 95, g)
        return (
          <Txt key={n} x={x} y={y + 8} size={22} fill={CINZA}>
            {n}
          </Txt>
        )
      })}
      <path d="M96 150 H246" stroke={CINZA} strokeWidth={2.5} strokeDasharray="8 7" />
      <path d={`M170 150 L${hx} ${hy}`} stroke={TINTA} strokeWidth={6} strokeLinecap="round" />
      <path d={`M170 150 L${tx} ${ty}`} stroke={AZUL} strokeWidth={5} strokeLinecap="round" />
      <path d={`M${tx} ${ty} V150`} stroke={VERMELHO} strokeWidth={3} strokeDasharray="5 5" />
      <circle cx={170} cy={150} r={6} fill={TINTA} />
      <Txt x={204} y={110} size={18} fill={AZUL}>
        {txt(v, 'ponteiro', '')}
      </Txt>
      <Txt x={252} y={138} size={20} fill={VERMELHO}>
        ?
      </Txt>
      <Txt x={420} y={92} size={34}>
        {txt(v, 'hora', '')}
      </Txt>
      <Pergunta x={330} y={150} w={180} texto={txt(v, 'pergunta', '')} size={20} />
    </>
  )
}

/** Q4: uma curva que passa pelo ponto dado. */
function GraficoPonto({ v }: Readonly<{ v: Valores }>) {
  const [px, py] = lista<number>(v, 'ponto', [2, 5])
  const X = (u: number) => 60 + u * 30
  const Y = (u: number) => 250 - u * 30
  const cx = X(px ?? 2)
  const cy = Y(py ?? 5)
  return (
    <>
      <Seta x1={60} y1={250} x2={300} y2={250} corDaSeta={TINTA} />
      <Seta x1={60} y1={250} x2={60} y2={30} corDaSeta={TINTA} />
      <Txt x={296} y={276} size={18}>
        x
      </Txt>
      <Txt x={44} y={40} size={18}>
        y
      </Txt>
      {contagem(7).map((k) => (
        <g key={`x${k}`}>
          <path d={`M${X(k + 1)} 245 V255`} stroke={TINTA} strokeWidth={2} />
          <path d={`M55 ${Y(k + 1)} H65`} stroke={TINTA} strokeWidth={2} />
        </g>
      ))}
      <path
        d={`M64 226 C 84 150 ${cx - 14} ${cy - 10} ${cx} ${cy} S 190 176 226 160 S 272 92 292 70`}
        fill="none"
        stroke={AZUL}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d={`M${cx} ${cy} V250 M${cx} ${cy} H60`}
        stroke={CINZA}
        strokeWidth={2}
        strokeDasharray="6 6"
      />
      <circle cx={cx} cy={cy} r={7} fill={VERMELHO} stroke={TINTA} strokeWidth={2.5} />
      <Txt x={cx + 20} y={cy - 16} size={20} anchor="start">
        {`(${px}, ${py})`}
      </Txt>
      <Txt x={120} y={60} size={20} fill={AZUL}>
        y = f(x)
      </Txt>
      <Txt x={415} y={110} size={22}>
        {txt(v, 'nova', '')}
      </Txt>
      <Pergunta x={330} y={140} w={170} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Um quadro branco com linhas de texto centradas e a pergunta embaixo. */
function QuadroDeTexto({
  linhas,
  pergunta,
}: Readonly<{ linhas: readonly (readonly [string, number, string?])[]; pergunta: string }>) {
  return (
    <>
      <Cartao x={40} y={26} w={440} h={160} fill={PAPEL} />
      {numerados(linhas).map(([[texto, tamanho, cor], k]) => (
        <Txt key={`l${k}`} x={260} y={80 + k * 58} size={tamanho} fill={cor ?? TINTA}>
          {texto}
        </Txt>
      ))}
      <Pergunta x={160} y={218} w={200} texto={pergunta} size={22} />
    </>
  )
}

/** Q5: o polinômio e a raiz. */
function Polinomio({ v }: Readonly<{ v: Valores }>) {
  return (
    <QuadroDeTexto
      linhas={[
        [txt(v, 'polinomio', ''), 30],
        [txt(v, 'dado', ''), 24, AZUL],
      ]}
      pergunta={txt(v, 'pergunta', '')}
    />
  )
}

/** Q6: a folha, dobrada uma e duas vezes, e a pergunta das 10 dobras. */
function Dobras({ v }: Readonly<{ v: Valores }>) {
  const pilhas = [
    [1, 'a folha'],
    [2, '1 dobra'],
    [4, '2 dobras'],
  ] as const
  return (
    <>
      {numerados(pilhas).map(([[camadas, rotulo], k]) => {
        const x = 40 + k * 120
        return (
          <g key={`p${k}`}>
            {contagem(camadas).map((c) => (
              <rect
                key={`c${c}`}
                x={x}
                y={150 - (c + 1) * 12}
                width={90}
                height={12}
                rx={2}
                fill="#fff"
                stroke={TINTA}
                strokeWidth={2}
              />
            ))}
            <Txt x={x + 45} y={180} size={19}>
              {rotulo}
            </Txt>
          </g>
        )
      })}
      <Txt x={85} y={60} size={18} fill={CINZA}>
        {txt(v, 'folha', '')}
      </Txt>
      <Txt x={410} y={142} size={34} fill={CINZA}>
        …
      </Txt>
      <Txt x={410} y={70} size={16} fill={CINZA} weight={700}>
        fora de escala
      </Txt>
      <Pergunta x={150} y={220} w={220} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** Q7: três casas vazias e os algarismos ímpares. */
function Casas({ v }: Readonly<{ v: Valores }>) {
  const casas = lista<string>(v, 'casas', []).slice(0, 3)
  const algarismos = lista<number>(v, 'algarismos', []).slice(0, 5)
  return (
    <>
      {numerados(casas).map(([nome, k]) => (
        <g key={`c${k}`}>
          <rect
            x={110 + k * 110}
            y={24}
            width={80}
            height={80}
            rx={12}
            fill="#fff"
            stroke={TINTA}
            strokeWidth={3}
          />
          <Txt x={150 + k * 110} y={128} size={17} fill={CINZA} weight={700}>
            {nome}
          </Txt>
        </g>
      ))}
      {numerados(algarismos).map(([a, k]) => (
        <g key={`a${k}`}>
          <circle
            cx={140 + k * 60}
            cy={172}
            r={22}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={3}
          />
          <Txt x={140 + k * 60} y={181} size={24}>
            {a}
          </Txt>
        </g>
      ))}
      <Pergunta x={140} y={222} w={240} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Q8: o cubo com os 8 vértices marcados. */
function Cubo({ v }: Readonly<{ v: Valores }>) {
  const frente = [
    [70, 110],
    [210, 110],
    [210, 250],
    [70, 250],
  ] as const
  const tras = frente.map(([x, y]) => [x + 70, y - 70] as const)
  const vertices = [...frente, ...tras]
  return (
    <>
      <path
        d="M70 110 H210 V250 H70 Z M70 110 L140 40 H280 L210 110 M280 40 V180 L210 250"
        fill="none"
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <path
        d="M140 40 V180 H280 M140 180 L70 250"
        fill="none"
        stroke={CINZA}
        strokeWidth={2.5}
        strokeDasharray="7 7"
      />
      {numerados(vertices).map(([[x, y], k]) => (
        <circle key={`v${k}`} cx={x} cy={y} r={7} fill={AMARELO} stroke={TINTA} strokeWidth={2.5} />
      ))}
      <Pergunta x={310} y={125} w={195} texto={txt(v, 'pergunta', '')} size={18} />
    </>
  )
}

/** Um dado rolando, com a face escondida. */
function Dado({ x, y, giro }: Readonly<{ x: number; y: number; giro: number }>) {
  return (
    <g transform={`rotate(${giro} ${x + 45} ${y + 45})`}>
      <rect
        x={x}
        y={y}
        width={90}
        height={90}
        rx={16}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <Txt x={x + 45} y={y + 60} size={44} fill={CINZA}>
        ?
      </Txt>
    </g>
  )
}

/** Q9: dois dados e o produto. */
function Dados({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <Dado x={90} y={50} giro={-12} />
      <Txt x={260} y={112} size={40}>
        ×
      </Txt>
      <Dado x={340} y={50} giro={10} />
      <path
        d="M60 80 H34 M62 112 H24 M64 144 H40 M470 82 H496 M468 116 H504"
        stroke={CINZA}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Pergunta x={150} y={210} w={220} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** Q10: 2⁵⁰ com casas vazias e o log de 2. */
function Algarismos({ v }: Readonly<{ v: Valores }>) {
  const casas = [...contagem(6).map((k) => 140 + k * 32), ...contagem(3).map((k) => 400 + k * 32)]
  return (
    <>
      <Txt x={40} y={104} size={34} anchor="start">
        {`${txt(v, 'numero', '')} =`}
      </Txt>
      {casas.map((x) => (
        <rect
          key={`c${x}`}
          x={x}
          y={74}
          width={26}
          height={38}
          rx={5}
          fill="#fff"
          stroke={TINTA}
          strokeWidth={2.5}
        />
      ))}
      <Txt x={364} y={104} size={30} fill={CINZA}>
        …
      </Txt>
      <Txt x={260} y={168} size={24} fill={AZUL}>
        {txt(v, 'dado', '')}
      </Txt>
      <Pergunta x={140} y={214} w={240} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Q11: a régua de consumo com as duas faixas. */
function Faixas({ v }: Readonly<{ v: Valores }>) {
  const [f1, f2] = lista<string>(v, 'faixas', ['', ''])
  const limite = num(v, 'limite', 10)
  const consumo = num(v, 'consumo', 16)
  const X = (m3: number) => p(40 + m3 * 22)
  return (
    <>
      <rect
        x={X(0)}
        y={110}
        width={X(limite) - X(0)}
        height={40}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <rect
        x={X(limite)}
        y={110}
        width={X(20) - X(limite)}
        height={40}
        fill={ROSA_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={(X(0) + X(limite)) / 2} y={94} size={20}>
        {f1}
      </Txt>
      <Txt x={(X(limite) + X(20)) / 2} y={94} size={20}>
        {f2}
      </Txt>
      <Txt x={260} y={46} size={18} fill={CINZA} weight={700}>
        consumo em m³
      </Txt>
      {[0, limite, 20].map((m) => (
        <Txt key={`m${m}`} x={X(m)} y={178} size={20} weight={700}>
          {m}
        </Txt>
      ))}
      <Seta x1={X(consumo)} y1={212} x2={X(consumo)} y2={156} corDaSeta={AZUL} />
      <Pergunta x={250} y={214} w={220} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Uma fruta simples: maçã, pera ou banana. */
function Fruta({ nome, x, y }: Readonly<{ nome: string; x: number; y: number }>) {
  if (nome === 'banana')
    return (
      <path
        d={`M${x - 20} ${y - 8} Q${x} ${y + 26} ${x + 22} ${y - 12} Q${x + 2} ${y + 8} ${x - 20} ${y - 8}Z`}
        fill="#facc15"
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    )
  if (nome === 'pera')
    return (
      <path
        d={`M${x} ${y - 20} C${x + 8} ${y - 20} ${x + 8} ${y - 6} ${x + 14} ${y + 4} C${x + 20} ${y + 18} ${x - 20} ${y + 18} ${x - 14} ${y + 4} C${x - 8} ${y - 6} ${x - 8} ${y - 20} ${x} ${y - 20}Z`}
        fill="#a3e635"
        stroke={TINTA}
        strokeWidth={2.5}
      />
    )
  return (
    <>
      <circle cx={x} cy={y} r={17} fill={VERMELHO} stroke={TINTA} strokeWidth={2.5} />
      <path d={`M${x} ${y - 17} q4 -8 12 -8`} fill="none" stroke={VERDE} strokeWidth={3} />
    </>
  )
}

/** Q12: as três etiquetas de duas frutas. */
function Frutas({ v }: Readonly<{ v: Valores }>) {
  const etiquetas = lista<string>(v, 'etiquetas', []).slice(0, 3)
  const precos = lista<string>(v, 'precos', [])
  return (
    <>
      {numerados(etiquetas).map(([e, k]) => {
        const x = 20 + k * 165
        const [a = '', b = ''] = e.split(' + ')
        return (
          <g key={`e${k}`}>
            <Cartao x={x} y={24} w={150} h={140} />
            <Fruta nome={a} x={x + 42} y={66} />
            <Txt x={x + 75} y={76} size={24}>
              +
            </Txt>
            <Fruta nome={b} x={x + 108} y={66} />
            <Txt x={x + 75} y={116} size={17} fill={CINZA} weight={700}>
              {e}
            </Txt>
            <Txt x={x + 75} y={150} size={24}>
              {precos[k] ?? ''}
            </Txt>
          </g>
        )
      })}
      <Fruta nome="banana" x={150} y={236} />
      <Pergunta x={190} y={212} w={200} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Q13: a dose inteira na hora 0 e a coluna da hora 3 em aberto. */
function Remedio({ v }: Readonly<{ v: Valores }>) {
  const [r1 = '', r2 = ''] = lista<string>(v, 'regra', [])
  return (
    <>
      <path d="M40 240 H360" stroke={TINTA} strokeWidth={3} />
      <rect
        x={70}
        y={80}
        width={70}
        height={160}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={105} y={70} size={20}>
        {txt(v, 'inicio', '')}
      </Txt>
      <rect
        x={270}
        y={80}
        width={70}
        height={160}
        fill="#fff"
        stroke={CINZA}
        strokeWidth={3}
        strokeDasharray="9 7"
      />
      <Txt x={305} y={172} size={30} fill={AZUL}>
        {txt(v, 'pergunta', '')}
      </Txt>
      {['0 h', '3 h'].map((h, k) => (
        <Txt key={h} x={105 + k * 200} y={266} size={19} weight={700}>
          {h}
        </Txt>
      ))}
      <Seta x1={156} y1={150} x2={254} y2={150} corDaSeta={AZUL} />
      <Txt x={440} y={130} size={21} fill={AZUL}>
        {r1}
      </Txt>
      <Txt x={440} y={160} size={21} fill={AZUL}>
        {r2}
      </Txt>
    </>
  )
}

/** Q14: a pilha de cartões empurrada, de frente. */
function Pilha({ v }: Readonly<{ v: Valores }>) {
  const camadas = contagem(11).map((k) => (k + 1) / 12)
  return (
    <>
      <path
        d="M90 240 H300 L405 100 H195 Z"
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      {camadas.map((f) => (
        <path
          key={`c${f}`}
          d={`M${p(90 + 105 * f)} ${p(240 - 140 * f)} h210`}
          stroke="#d6b45a"
          strokeWidth={2}
        />
      ))}
      <Txt x={195} y={270} size={22}>
        {txt(v, 'lado', '')}
      </Txt>
      <Txt x={118} y={160} size={22} anchor="end">
        {txt(v, 'lateral', '')}
      </Txt>
      <path
        d="M440 100 V240 M432 100 H448 M432 240 H448"
        stroke={AZUL}
        strokeWidth={3}
        strokeDasharray="6 5"
      />
      <Txt x={452} y={178} size={22} fill={AZUL} anchor="start">
        {txt(v, 'altura', '')}
      </Txt>
      <Pergunta x={20} y={24} w={180} h={46} texto={txt(v, 'pergunta', '')} size={20} />
    </>
  )
}

/** Q15: o farol e os dois barcos, fora de escala. */
function Farol({ v }: Readonly<{ v: Valores }>) {
  const [l1, l2] = lista<string>(v, 'lados', ['', ''])
  return (
    <>
      <Txt x={420} y={40} size={16} fill={CINZA} weight={700}>
        fora de escala
      </Txt>
      <path d="M70 240 L90 240 L86 196 L74 196Z" fill={VERMELHO} stroke={TINTA} strokeWidth={2.5} />
      <rect x={72} y={186} width={16} height={10} fill={AMARELO} stroke={TINTA} strokeWidth={2} />
      <path d="M80 236 L210 70 M80 236 L450 236" stroke={TINTA} strokeWidth={3.5} />
      <path d="M210 70 L450 236" stroke={AZUL} strokeWidth={3.5} strokeDasharray="10 8" />
      <path d="M126 236 A46 46 0 0 0 108 200" fill="none" stroke={AZUL} strokeWidth={3} />
      <Txt x={142} y={220} size={20} fill={AZUL}>
        {txt(v, 'angulo', '')}
      </Txt>
      <Txt x={128} y={140} size={22} anchor="end">
        {l1}
      </Txt>
      <Txt x={270} y={266} size={22}>
        {l2}
      </Txt>
      {[
        [210, 70],
        [450, 236],
      ].map(([x = 0, y = 0]) => (
        <path
          key={`b${x}`}
          d={`M${x - 24} ${y - 12} H${x + 24} L${x + 14} ${y + 2} H${x - 14}Z M${x} ${y - 12} V${y - 34} L${x + 16} ${y - 16}Z`}
          fill="#fff"
          stroke={TINTA}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      ))}
      <circle cx={352} cy={140} r={22} fill="#fff" stroke={AZUL} strokeWidth={3} />
      <Txt x={352} y={150} size={26} fill={AZUL}>
        {txt(v, 'pergunta', '')}
      </Txt>
    </>
  )
}

/** Q16: a maquete pequena e o prédio grande. */
function Maquete({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <path d="M30 250 H500" stroke={TINTA} strokeWidth={3} />
      <rect
        x={70}
        y={196}
        width={44}
        height={54}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={92} y={182} size={20}>
        {txt(v, 'massa', '')}
      </Txt>
      <Txt x={150} y={60} size={22} fill={CINZA}>
        {txt(v, 'escala', '')}
      </Txt>
      <rect
        x={260}
        y={40}
        width={190}
        height={210}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
        strokeDasharray="10 7"
      />
      {contagem(12).map((k) => (
        <rect
          key={`j${k}`}
          x={280 + (k % 4) * 42}
          y={60 + Math.floor(k / 4) * 36}
          width={22}
          height={20}
          fill="#e2e8f0"
          stroke={CINZA}
          strokeWidth={1.5}
        />
      ))}
      <Pergunta x={295} y={176} w={120} h={46} texto={txt(v, 'pergunta', '')} size={22} />
      <Txt x={200} y={150} size={16} fill={CINZA} weight={700}>
        fora de escala
      </Txt>
    </>
  )
}

/** Q17: 8 pontos na circunferência e um quadrilátero de exemplo. */
function PontosCirculo({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'pontos', 8), 3, 16)
  const exemplo = lista<number>(v, 'exemplo', [])
  const ponto = (k: number) => polar(170, 150, 110, -90 + (360 * k) / n)
  return (
    <>
      <circle cx={170} cy={150} r={110} fill="none" stroke={CINZA} strokeWidth={3} />
      <path
        d={`${exemplo.map((k, i) => `${i ? 'L' : 'M'}${ponto(k).join(' ')}`).join(' ')}Z`}
        fill={AZUL_CLARO}
        fillOpacity={0.6}
        stroke={AZUL}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {contagem(n).map((k) => {
        const [x, y] = ponto(k)
        return (
          <circle
            key={`p${k}`}
            cx={x}
            cy={y}
            r={8}
            fill={AMARELO}
            stroke={TINTA}
            strokeWidth={2.5}
          />
        )
      })}
      <Txt x={410} y={90} size={20} fill={CINZA}>
        {`${n} pontos`}
      </Txt>
      <Pergunta x={300} y={125} w={214} texto={txt(v, 'pergunta', '')} size={17} />
    </>
  )
}

/** Uma fileira de grupos de bolinhas e as que sobram. */
function Fileira({ y, tamanho, sobram }: Readonly<{ y: number; tamanho: number; sobram: number }>) {
  const largura = tamanho * 18 + 10
  const grupos = [40, 40 + largura + 14]
  const depois = 40 + 2 * (largura + 14) + 40
  return (
    <>
      {grupos.map((x) => (
        <g key={`g${x}`}>
          <rect
            x={x}
            y={y - 16}
            width={largura}
            height={32}
            rx={14}
            fill="#fff"
            stroke={CINZA}
            strokeWidth={2.5}
          />
          {contagem(tamanho).map((k) => (
            <circle
              key={`b${k}`}
              cx={x + 14 + k * 18}
              cy={y}
              r={7}
              fill={AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={2}
            />
          ))}
        </g>
      ))}
      <Txt x={depois - 22} y={y + 9} size={26} fill={CINZA}>
        …
      </Txt>
      {contagem(sobram).map((k) => (
        <circle
          key={`s${k}`}
          cx={depois + 10 + k * 20}
          cy={y}
          r={7}
          fill={AMARELO}
          stroke={TINTA}
          strokeWidth={2}
        />
      ))}
    </>
  )
}

/** Q18: grupos de 3 e de 5, com as que sobram, e a pergunta dos grupos de 15. */
function Grupos({ v }: Readonly<{ v: Valores }>) {
  const [l1 = '', l2 = ''] = lista<string>(v, 'linhas', [])
  return (
    <>
      <Txt x={40} y={40} size={20} anchor="start">
        {l1}
      </Txt>
      <Fileira y={72} tamanho={3} sobram={2} />
      <Txt x={40} y={130} size={20} anchor="start">
        {l2}
      </Txt>
      <Fileira y={162} tamanho={5} sobram={4} />
      <Pergunta x={110} y={218} w={300} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Q19: a urna e as duas retiradas. */
function Urna({ v }: Readonly<{ v: Valores }>) {
  const vermelhas = entre(num(v, 'vermelhas', 3), 0, 6)
  const azuis = entre(num(v, 'azuis', 2), 0, 6)
  const bolas = [...contagem(vermelhas).map(() => VERMELHO), ...contagem(azuis).map(() => AZUL)]
  return (
    <>
      <path
        d="M60 70 H220 L210 240 Q140 262 70 240 Z"
        fill="#f8fafc"
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <path d="M50 70 H230" stroke={TINTA} strokeWidth={5} strokeLinecap="round" />
      {numerados(bolas).map(([c, k]) => (
        <circle
          key={`b${k}`}
          cx={100 + (k % 3) * 40}
          cy={210 - Math.floor(k / 3) * 40}
          r={17}
          fill={c}
          stroke={TINTA}
          strokeWidth={2.5}
        />
      ))}
      <Txt x={390} y={44} size={19} fill={CINZA}>
        sem repor
      </Txt>
      {['1ª', '2ª'].map((rotulo, k) => (
        <g key={rotulo}>
          <Txt x={335 + k * 110} y={88} size={19} weight={700}>
            {rotulo}
          </Txt>
          <rect
            x={295 + k * 110}
            y={100}
            width={80}
            height={80}
            rx={14}
            fill="#fff"
            stroke={TINTA}
            strokeWidth={3}
          />
        </g>
      ))}
      <Txt x={335} y={152} size={34} fill={CINZA}>
        ?
      </Txt>
      <circle cx={445} cy={140} r={20} fill={VERMELHO} stroke={TINTA} strokeWidth={2.5} />
      <Pergunta x={290} y={214} w={200} h={46} texto={txt(v, 'pergunta', '')} size={19} />
    </>
  )
}

/** Q20: a roda-d'água, a altura e a linha de 4 m. */
function RodaDagua({ v }: Readonly<{ v: Valores }>) {
  const raios = contagem(8).map((k) => polar(160, 150, 80, k * 45))
  const [px, py] = polar(160, 150, 80, 160)
  return (
    <>
      <path
        d="M20 270 q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 V300 H20Z"
        fill={AZUL_CLARO}
        stroke={AZUL}
        strokeWidth={2.5}
      />
      <circle cx={160} cy={150} r={80} fill="none" stroke="#a16207" strokeWidth={6} />
      {raios.map(([x, y]) => (
        <path key={`r${x}-${y}`} d={`M160 150 L${x} ${y}`} stroke="#a16207" strokeWidth={3} />
      ))}
      <path d="M160 150 L150 270 M160 150 L170 270" stroke={CINZA} strokeWidth={4} />
      <circle cx={160} cy={150} r={7} fill={TINTA} />
      <path d="M40 110 H286" stroke={AZUL} strokeWidth={3} strokeDasharray="9 7" />
      <Txt x={292} y={117} size={20} fill={AZUL} anchor="start">
        {txt(v, 'linha', '')}
      </Txt>
      <circle cx={px} cy={py} r={9} fill={VERMELHO} stroke={TINTA} strokeWidth={2.5} />
      <Txt x={400} y={52} size={19}>
        {txt(v, 'formula', '')}
      </Txt>
      <Txt x={400} y={78} size={16} fill={CINZA} weight={700}>
        h em metros, t em minutos
      </Txt>
      <Pergunta x={300} y={186} w={210} texto={txt(v, 'pergunta', '')} size={18} />
    </>
  )
}

/** Q21: as duas pesquisas lado a lado. */
function Pesquisas({ v }: Readonly<{ v: Valores }>) {
  const paineis = [lista<string>(v, 'site', []), lista<string>(v, 'escola', [])]
  return (
    <>
      {numerados(paineis).map(([linhas, k]) => {
        const x = 20 + k * 250
        return (
          <g key={`p${k}`}>
            <Cartao x={x} y={20} w={230} h={150} fill={k === 0 ? ROSA_CLARO : '#fff'} />
            <Txt x={x + 115} y={56} size={22} fill={AZUL}>
              {linhas[0] ?? ''}
            </Txt>
            <Txt x={x + 115} y={92} size={17} fill={CINZA} weight={700}>
              {linhas[1] ?? ''}
            </Txt>
            <Txt x={x + 115} y={140} size={24}>
              {linhas[2] ?? ''}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={196} size={16} fill={CINZA} weight={700}>
        jogam mais de 2 h por dia
      </Txt>
      <Pergunta x={150} y={222} w={220} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Q22: os eixos em perspectiva e os dois pontos do voo. */
function Drone({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <Seta x1={110} y1={230} x2={110} y2={30} corDaSeta={TINTA} />
      <Seta x1={110} y1={230} x2={320} y2={230} corDaSeta={TINTA} />
      <Seta x1={110} y1={230} x2={48} y2={284} corDaSeta={TINTA} />
      <Txt x={96} y={40} size={18}>
        z
      </Txt>
      <Txt x={316} y={256} size={18}>
        y
      </Txt>
      <Txt x={36} y={276} size={18}>
        x
      </Txt>
      <path d="M180 180 L290 76" stroke={AZUL} strokeWidth={3.5} strokeDasharray="10 8" />
      <circle cx={180} cy={180} r={8} fill={AMARELO} stroke={TINTA} strokeWidth={2.5} />
      <Txt x={196} y={202} size={19} anchor="start">
        {txt(v, 'de', '')}
      </Txt>
      <rect
        x={278}
        y={64}
        width={24}
        height={14}
        rx={4}
        fill={CINZA}
        stroke={TINTA}
        strokeWidth={2}
      />
      <path d="M266 62 H286 M294 62 H314" stroke={TINTA} strokeWidth={3} strokeLinecap="round" />
      <Txt x={322} y={84} size={19} anchor="start">
        {txt(v, 'ate', '')}
      </Txt>
      <circle cx={262} cy={146} r={20} fill="#fff" stroke={AZUL} strokeWidth={3} />
      <Txt x={262} y={155} size={24} fill={AZUL}>
        ?
      </Txt>
      <Pergunta x={360} y={150} w={140} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** Q23: os dois dados do bebê e as curvas dos dois modelos. */
function Bebe({ v }: Readonly<{ v: Valores }>) {
  const [d0, d1] = lista<number>(v, 'dados', [50, 75])
  const [ma = '', mb = ''] = lista<string>(v, 'modelos', [])
  return (
    <>
      <Seta x1={70} y1={250} x2={320} y2={250} corDaSeta={TINTA} />
      <Seta x1={70} y1={250} x2={70} y2={30} corDaSeta={TINTA} />
      <Txt x={250} y={290} size={16} fill={CINZA} weight={700}>
        idade (anos)
      </Txt>
      <Txt x={78} y={26} size={16} fill={CINZA} weight={700} anchor="start">
        altura (cm)
      </Txt>
      <Txt x={60} y={206} size={17} anchor="end">
        {d0}
      </Txt>
      <Txt x={60} y={176} size={17} anchor="end">
        {d1}
      </Txt>
      <Txt x={70} y={272} size={17}>
        0
      </Txt>
      <Txt x={110} y={272} size={17}>
        1
      </Txt>
      <Txt x={196} y={272} size={22} fill={CINZA}>
        …
      </Txt>
      <Txt x={290} y={272} size={17}>
        20
      </Txt>
      <path d="M70 200 L230 80" stroke={AZUL} strokeWidth={3.5} strokeLinecap="round" />
      <path
        d="M70 200 Q100 180 110 170 T170 40"
        fill="none"
        stroke="#f97316"
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <Txt x={244} y={80} size={20} fill={AZUL}>
        A
      </Txt>
      <Txt x={184} y={42} size={20} fill="#f97316">
        B
      </Txt>
      <circle cx={70} cy={200} r={7} fill={AMARELO} stroke={TINTA} strokeWidth={2.5} />
      <circle cx={110} cy={170} r={7} fill={AMARELO} stroke={TINTA} strokeWidth={2.5} />
      <path d="M290 245 V120" stroke={CINZA} strokeWidth={2} strokeDasharray="6 6" />
      <Txt x={290} y={110} size={26} fill={AZUL}>
        ?
      </Txt>
      <Txt x={428} y={90} size={19} fill={AZUL}>
        {ma}
      </Txt>
      <Txt x={428} y={124} size={19} fill="#f97316">
        {mb}
      </Txt>
      <Pergunta x={345} y={160} w={165} texto={txt(v, 'pergunta', '')} size={17} />
    </>
  )
}

/** Q24: a Torre de Hanói e a regra. */
function Hanoi({ v }: Readonly<{ v: Valores }>) {
  const discos = entre(num(v, 'discos', 5), 1, 7)
  const regra = lista<string>(v, 'regra', []).slice(0, 2)
  return (
    <>
      <rect
        x={30}
        y={230}
        width={300}
        height={14}
        rx={4}
        fill="#a16207"
        stroke={TINTA}
        strokeWidth={2.5}
      />
      {[80, 180, 280].map((x) => (
        <rect
          key={`p${x}`}
          x={x - 4}
          y={90}
          width={8}
          height={140}
          fill="#a16207"
          stroke={TINTA}
          strokeWidth={2}
        />
      ))}
      {contagem(discos).map((k) => {
        const w = 90 - (k * 60) / Math.max(1, discos - 1)
        return (
          <rect
            key={`d${k}`}
            x={p(80 - w / 2)}
            y={212 - k * 20}
            width={p(w)}
            height={18}
            rx={8}
            fill={k % 2 ? AZUL_CLARO : AMARELO}
            stroke={TINTA}
            strokeWidth={2.5}
          />
        )
      })}
      {numerados(regra).map(([r, k]) => (
        <Txt key={`r${k}`} x={425} y={84 + k * 40} size={22}>
          {r}
        </Txt>
      ))}
      <Pergunta x={350} y={170} w={150} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** Um camaleão simples, de perfil. */
function Camaleao({ x, y, cor }: Readonly<{ x: number; y: number; cor: string }>) {
  return (
    <>
      <path
        d={`M${x + 22} ${y} q8 10 -2 14 q-6 2 -6 -4`}
        fill="none"
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <ellipse cx={x} cy={y} rx={22} ry={11} fill={cor} stroke={TINTA} strokeWidth={2.5} />
      <circle cx={x - 14} cy={y - 3} r={3} fill="#fff" stroke={TINTA} strokeWidth={1.5} />
    </>
  )
}

/** Q25: os três grupos de camaleões e a regra do encontro. */
function Camaleoes({ v }: Readonly<{ v: Valores }>) {
  const grupos = lista<number>(v, 'grupos', [2, 3, 4]).slice(0, 3)
  const nomes = lista<string>(v, 'nomes', [])
  const [r1 = '', r2 = ''] = lista<string>(v, 'regra', [])
  const cores = [VERMELHO, VERDE, AZUL]
  return (
    <>
      {numerados(grupos).map(([n, g]) => (
        <g key={`g${g}`}>
          {contagem(entre(n, 0, 6)).map((k) => (
            <Camaleao
              key={`c${k}`}
              x={70 + g * 170 + (k % 2) * 56}
              y={36 + Math.floor(k / 2) * 30}
              cor={cores[g] ?? CINZA}
            />
          ))}
          <Txt x={98 + g * 170} y={130} size={19} weight={700}>
            {`${n} ${nomes[g] ?? ''}`}
          </Txt>
        </g>
      ))}
      <Txt x={260} y={170} size={18} fill={CINZA}>
        {r1}
      </Txt>
      <Txt x={260} y={196} size={18} fill={CINZA}>
        {r2}
      </Txt>
      <Pergunta x={140} y={222} w={240} h={48} texto={txt(v, 'pergunta', '')} size={20} />
    </>
  )
}

/** Q26: seis figurinhas iguais e três irmãos com caixas vazias. */
function Figurinhas({ v }: Readonly<{ v: Valores }>) {
  const figurinhas = entre(num(v, 'figurinhas', 6), 1, 8)
  const irmaos = entre(num(v, 'irmaos', 3), 1, 4)
  return (
    <>
      {contagem(figurinhas).map((k) => (
        <g key={`f${k}`}>
          <rect
            x={30 + k * 48}
            y={26}
            width={38}
            height={52}
            rx={6}
            fill={PAPEL}
            stroke={TINTA}
            strokeWidth={2.5}
          />
          <path
            d={`M${49 + k * 48} 40 l4 9 10 1 -8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 10 -1Z`}
            fill={AMARELO}
            stroke={TINTA}
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
        </g>
      ))}
      <Pergunta x={340} y={28} w={165} h={48} texto={txt(v, 'pergunta', '')} size={18} />
      {contagem(irmaos).map((k) => {
        const x = 100 + k * 160
        return (
          <g key={`i${k}`}>
            <circle cx={x} cy={132} r={18} fill="#fcd9b6" stroke={TINTA} strokeWidth={2.5} />
            <path
              d={`M${x - 26} 194 Q${x} 140 ${x + 26} 194Z`}
              fill={AZUL}
              stroke={TINTA}
              strokeWidth={2.5}
            />
            <rect
              x={x - 40}
              y={208}
              width={80}
              height={50}
              rx={8}
              fill="#fff"
              stroke={CINZA}
              strokeWidth={2.5}
              strokeDasharray="7 6"
            />
            <Txt x={x} y={284} size={16} fill={CINZA} weight={700}>
              {`irmão ${k + 1}`}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

/** Q27: os dois valores de P e a divisão. */
function Resto({ v }: Readonly<{ v: Valores }>) {
  const [a = '', b = ''] = lista<string>(v, 'dados', [])
  return (
    <>
      <Cartao x={40} y={26} w={440} h={160} fill={PAPEL} />
      <Txt x={160} y={80} size={28} fill={AZUL}>
        {a}
      </Txt>
      <Txt x={360} y={80} size={28} fill={AZUL}>
        {b}
      </Txt>
      <Txt x={260} y={146} size={28}>
        {txt(v, 'divisor', '')}
      </Txt>
      <Pergunta x={160} y={218} w={200} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** Um polígono regular com um vértice em (x, y), de lado `lado`, saindo no ângulo `inicio`. */
function regular(x: number, y: number, lado: number, inicio: number, n: number) {
  const pontos: (readonly [number, number])[] = [[x, y]]
  for (let k = 0; k < n - 1; k++) {
    const [px, py] = pontos[k] ?? [x, y]
    pontos.push(polar(px, py, lado, inicio - (k * 360) / n))
  }
  return `M${pontos.map(([a, b]) => `${a} ${b}`).join(' L')}Z`
}

/** Q28: um vértice do piso com dois octógonos e um quadrado. */
function Vertice({ v }: Readonly<{ v: Valores }>) {
  const x = 170
  const y = 140
  return (
    <>
      <path
        d={regular(x, y, 50, 90, 8)}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d={regular(x, y, 50, 225, 8)}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d={regular(x, y, 50, -45, 4)}
        fill={AMARELO}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <circle cx={x} cy={y} r={6} fill={TINTA} />
      <Txt x={420} y={110} size={21}>
        {txt(v, 'octogonos', '')}
      </Txt>
      <Pergunta x={340} y={130} w={160} texto={txt(v, 'pergunta', '')} size={20} />
    </>
  )
}

/** Q29: a margem do rio e os pontos A e B, sem o caminho. */
function Rio({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <rect x={0} y={240} width={520} height={60} fill={AZUL_CLARO} />
      <path d="M0 240 H520" stroke={AZUL} strokeWidth={4} />
      <Txt x={460} y={280} size={18} fill={AZUL}>
        rio
      </Txt>
      <path d="M100 150 V240 M280 90 V240" stroke={CINZA} strokeWidth={2.5} strokeDasharray="7 6" />
      <circle cx={100} cy={150} r={9} fill={AMARELO} stroke={TINTA} strokeWidth={2.5} />
      <circle cx={280} cy={90} r={9} fill={AMARELO} stroke={TINTA} strokeWidth={2.5} />
      <Txt x={84} y={140} size={24} anchor="end">
        A
      </Txt>
      <Txt x={296} y={80} size={24} anchor="start">
        B
      </Txt>
      <Txt x={110} y={204} size={20} anchor="start">
        {txt(v, 'a', '')}
      </Txt>
      <Txt x={290} y={170} size={20} anchor="start">
        {txt(v, 'b', '')}
      </Txt>
      <path d="M100 266 H280 M100 258 V274 M280 258 V274" stroke={TINTA} strokeWidth={2.5} />
      <Txt x={190} y={292} size={18}>
        {txt(v, 'adiante', '')}
      </Txt>
      <Pergunta x={340} y={130} w={172} texto={txt(v, 'pergunta', '')} size={18} />
    </>
  )
}

/** Q30: nove pessoas em roda, sem nenhum aperto desenhado. */
function Festa({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'pessoas', 9), 3, 12)
  return (
    <>
      <circle
        cx={170}
        cy={150}
        r={100}
        fill="none"
        stroke="#e2e8f0"
        strokeWidth={3}
        strokeDasharray="6 8"
      />
      {contagem(n).map((k) => {
        const [x, y] = polar(170, 150, 100, -90 + (360 * k) / n)
        return (
          <g key={`p${k}`}>
            <path
              d={`M${x - 16} ${y + 24} Q${x} ${y - 2} ${x + 16} ${y + 24}Z`}
              fill={AZUL}
              stroke={TINTA}
              strokeWidth={2}
            />
            <circle cx={x} cy={y - 4} r={12} fill="#fcd9b6" stroke={TINTA} strokeWidth={2.5} />
          </g>
        )
      })}
      <Txt x={170} y={158} size={22} fill={CINZA}>
        {`${n} pessoas`}
      </Txt>
      <Pergunta x={318} y={125} w={195} texto={txt(v, 'pergunta', '')} size={17} />
    </>
  )
}

export const DESENHOS_VISIONARIO_CANGURU_S: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'vcs-notas': Notas,
  'vcs-parcelas': Parcelas,
  'vcs-relogio': Relogio,
  'vcs-grafico-ponto': GraficoPonto,
  'vcs-polinomio': Polinomio,
  'vcs-dobras': Dobras,
  'vcs-casas': Casas,
  'vcs-cubo': Cubo,
  'vcs-dados': Dados,
  'vcs-algarismos': Algarismos,
  'vcs-faixas': Faixas,
  'vcs-frutas': Frutas,
  'vcs-remedio': Remedio,
  'vcs-pilha': Pilha,
  'vcs-farol': Farol,
  'vcs-maquete': Maquete,
  'vcs-pontos-circulo': PontosCirculo,
  'vcs-grupos': Grupos,
  'vcs-urna': Urna,
  'vcs-roda-dagua': RodaDagua,
  'vcs-pesquisas': Pesquisas,
  'vcs-drone': Drone,
  'vcs-bebe': Bebe,
  'vcs-hanoi': Hanoi,
  'vcs-camaleoes': Camaleoes,
  'vcs-figurinhas': Figurinhas,
  'vcs-resto': Resto,
  'vcs-vertice': Vertice,
  'vcs-rio': Rio,
  'vcs-festa': Festa,
}
