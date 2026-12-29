import type { ReactNode } from 'react'
import {
  AZUL,
  AZUL_CLARO,
  CINZA,
  FORMAS,
  lista,
  num,
  TINTA,
  Txt,
  txt,
  type Valores,
} from './formas'

/**
 * Os desenhos do Canguru E do Inventor (6º ano), todos numa área de 520 × 300. Os parâmetros vêm
 * do conteúdo e só repetem o que o enunciado diz; nenhum desenho mostra a resposta.
 */

/** 0, 1, …, n − 1: as posições de peças iguais (a chave é a posição, que não muda). */
const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

const AMARELO = '#ffc02e'
const ROSA = '#f368a6'
const VERDE = '#16a34a'
const VERDE_CLARO = '#bfe3cf'
const VERMELHO = '#ef4444'
const ROXO = '#8b5cf6'
const LARANJA = '#f97316'
const MADEIRA = '#b45309'
const GRADE = '#d6deea'

const CORES: Readonly<Record<string, string>> = {
  azul: AZUL,
  vermelha: VERMELHO,
  amarela: AMARELO,
  verde: VERDE,
  roxa: ROXO,
  rosa: ROSA,
  laranja: LARANJA,
}
const cor = (nome: string | undefined) => CORES[nome ?? ''] ?? CINZA

/** A caixa tracejada da pergunta. */
function Pergunta({
  x,
  y,
  w,
  h,
  children,
  size = 26,
}: Readonly<{ x: number; y: number; w: number; h: number; children: ReactNode; size?: number }>) {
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
        strokeWidth={4}
        strokeDasharray="12 9"
      />
      <Txt x={x + w / 2} y={y + h / 2 + size * 0.36} size={size} fill={AZUL}>
        {children}
      </Txt>
    </>
  )
}

/** Uma seta reta de (x1, y1) a (x2, y2). */
function Seta({
  x1,
  y1,
  x2,
  y2,
  corDaSeta = CINZA,
}: Readonly<{ x1: number; y1: number; x2: number; y2: number; corDaSeta?: string }>) {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const p = (d: number, g: number) => `${x2 - d * Math.cos(a + g)} ${y2 - d * Math.sin(a + g)}`
  return (
    <>
      <path
        d={`M${x1} ${y1} L${x2} ${y2}`}
        stroke={corDaSeta}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d={`M${p(14, 0.5)} L${x2} ${y2} L${p(14, -0.5)}`}
        fill="none"
        stroke={corDaSeta}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  )
}

/** 1. A reta numérica com cada inteiro dividido em partes iguais e o ponto P. */
function Reta({ v }: Readonly<{ v: Valores }>) {
  const partes = entre(num(v, 'partes', 4), 1, 8),
    ate = entre(num(v, 'ate', 2), 1, 4),
    depois = num(v, 'depois', 3)
  const x0 = 50,
    x1 = 466,
    y = 160,
    u = (x1 - x0) / ate
  const px = x0 + u * (1 + depois / partes)
  const rotulo = txt(v, 'rotulo', 'P')
  return (
    <>
      <Txt x={260} y={48} size={22} fill={CINZA}>
        {`cada inteiro: ${partes} partes iguais`}
      </Txt>
      <path d={`M${x0 - 24} ${y} H${x1 + 30}`} stroke={TINTA} strokeWidth={4} />
      <path
        d={`M${x1 + 22} ${y - 10} L${x1 + 34} ${y} L${x1 + 22} ${y + 10}`}
        fill="none"
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {contagem(partes * ate + 1).map((i) => {
        const x = x0 + (i * u) / partes,
          inteiro = i % partes === 0
        return (
          <g key={`t${i}`}>
            <path
              d={`M${x} ${y - (inteiro ? 20 : 12)} V${y + (inteiro ? 20 : 12)}`}
              stroke={TINTA}
              strokeWidth={inteiro ? 4 : 3}
            />
            {inteiro ? (
              <Txt x={x} y={y + 52} size={30}>
                {i / partes}
              </Txt>
            ) : null}
          </g>
        )
      })}
      <circle cx={px} cy={y} r={10} fill={AZUL} stroke={TINTA} strokeWidth={3} />
      <Txt x={px} y={y - 30} size={30} fill={AZUL}>
        {rotulo}
      </Txt>
      <Txt x={260} y={280} size={24} fill={AZUL}>
        {`${rotulo} = ?`}
      </Txt>
    </>
  )
}

/** Uma etiqueta de preço. */
function Etiqueta({
  x,
  y,
  nome,
  preco,
}: Readonly<{ x: number; y: number; nome: string; preco: string }>) {
  const w = 230,
    h = 96
  return (
    <>
      <path
        d={`M${x} ${y} H${x + w - 36} L${x + w} ${y + h / 2} L${x + w - 36} ${y + h} H${x}Z`}
        fill="#fff7d6"
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <circle cx={x + w - 34} cy={y + h / 2} r={8} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <Txt x={x + 18} y={y + 34} size={22} fill={CINZA} anchor="start">
        {nome}
      </Txt>
      <Txt x={x + 18} y={y + 76} size={34} anchor="start">
        {preco}
      </Txt>
    </>
  )
}

/** 2. As etiquetas da compra, a nota que pagou e o troco. */
function Troco({ v }: Readonly<{ v: Valores }>) {
  const itens = lista<string>(v, 'itens', ['caderno', 'caneta']).slice(0, 2)
  const precos = lista<string>(v, 'precos', ['R$ 12,75', 'R$ 3,60'])
  return (
    <>
      {itens.map((nome, k) => (
        <Etiqueta key={nome} x={20} y={34 + k * 128} nome={nome} preco={precos[k] ?? ''} />
      ))}
      <rect
        x={296}
        y={34}
        width={200}
        height={104}
        rx={10}
        fill={VERDE_CLARO}
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <rect
        x={308}
        y={46}
        width={176}
        height={80}
        rx={6}
        fill="none"
        stroke={VERDE}
        strokeWidth={2.5}
      />
      <Txt x={396} y={100} size={34}>
        {`R$ ${num(v, 'nota', 20)}`}
      </Txt>
      <Txt x={396} y={166} size={20} fill={CINZA}>
        pagou com esta nota
      </Txt>
      <Pergunta x={296} y={190} w={200} h={70}>
        {txt(v, 'pergunta', 'troco: ?')}
      </Pergunta>
    </>
  )
}

/** 3. A barra dos alunos em 10 partes iguais, com a parte da porcentagem marcada. */
function Porcentagem({ v }: Readonly<{ v: Valores }>) {
  const total = num(v, 'total', 240),
    pct = entre(num(v, 'porcento', 35), 0, 100)
  const x0 = 30,
    w = 46,
    y = 104,
    h = 70
  const marcada = (pct / 10) * w
  return (
    <>
      <Txt x={260} y={56} size={28}>
        {`${total} alunos`}
      </Txt>
      <path d={`M${x0} 86 V74 H${x0 + 10 * w} V86`} fill="none" stroke={TINTA} strokeWidth={3} />
      <rect x={x0} y={y} width={marcada} height={h} fill={AZUL_CLARO} />
      {contagem(10).map((i) => (
        <rect
          key={`p${i}`}
          x={x0 + i * w}
          y={y}
          width={w}
          height={h}
          fill="none"
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <path
        d={`M${x0} ${y + h + 10} V${y + h + 20} H${x0 + marcada} V${y + h + 10}`}
        fill="none"
        stroke={AZUL}
        strokeWidth={3}
      />
      <Txt x={x0 + marcada / 2} y={y + h + 50} size={22} fill={AZUL}>
        {`${pct}% vão a pé`}
      </Txt>
      <Txt x={395} y={y + h + 34} size={18} fill={CINZA}>
        {txt(v, 'legenda', '10 partes iguais')}
      </Txt>
      <Pergunta x={300} y={226} w={190} h={60} size={24}>
        {txt(v, 'pergunta', 'a pé: ?')}
      </Pergunta>
    </>
  )
}

/** Uma folha de calendário com o mês e o dia. */
function Folha({
  x,
  mes,
  dia,
  rotulo,
}: Readonly<{ x: number; mes: string; dia: number; rotulo: string }>) {
  return (
    <>
      <rect
        x={x}
        y={44}
        width={170}
        height={170}
        rx={14}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={4}
      />
      <path
        d={`M${x} 92 V58 Q${x} 44 ${x + 14} 44 H${x + 156} Q${x + 170} 44 ${x + 170} 58 V92Z`}
        fill={VERMELHO}
        stroke={TINTA}
        strokeWidth={4}
      />
      <Txt x={x + 85} y={78} size={26} fill="#fff">
        {mes}
      </Txt>
      <Txt x={x + 85} y={178} size={68}>
        {dia}
      </Txt>
      <Txt x={x + 85} y={246} size={22} fill={CINZA}>
        {rotulo}
      </Txt>
    </>
  )
}

/** 4. O primeiro e o último dia da feira. */
function Feira({ v }: Readonly<{ v: Valores }>) {
  const meses = lista<string>(v, 'meses', ['abril', 'maio'])
  const dias = lista<number>(v, 'dias', [27, 5])
  return (
    <>
      <Folha x={40} mes={meses[0] ?? ''} dia={dias[0] ?? 1} rotulo="começa" />
      <Seta x1={226} y1={130} x2={294} y2={130} />
      <Folha x={310} mes={meses[1] ?? ''} dia={dias[1] ?? 1} rotulo="termina" />
      <Txt x={260} y={286} size={22} fill={AZUL}>
        {txt(v, 'pergunta', 'contando os dois dias: quantos dias?')}
      </Txt>
    </>
  )
}

/** 5. A malha com a reta tracejada de simetria e a metade esquerda da casinha. */
function Espelho({ v }: Readonly<{ v: Valores }>) {
  const s = 36,
    x0 = 80,
    y0 = 258,
    colunas = 10,
    linhas = 6
  const eixo = num(v, 'eixo', 5)
  const metade = lista<readonly number[]>(v, 'metade', [
    [5, 1],
    [2, 1],
    [2, 4],
    [5, 6],
  ])
  const [pa = 2, pb = 4] = lista<number>(v, 'ponto', [2, 4])
  const X = (a: number) => x0 + a * s,
    Y = (b: number) => y0 - b * s
  return (
    <>
      {contagem(colunas + 1).map((i) => (
        <g key={`c${i}`}>
          <path d={`M${X(i)} ${Y(0)} V${Y(linhas)}`} stroke={GRADE} strokeWidth={2} />
          <Txt x={X(i)} y={y0 + 24} size={16} fill={CINZA}>
            {i}
          </Txt>
        </g>
      ))}
      {contagem(linhas + 1).map((j) => (
        <g key={`l${j}`}>
          <path d={`M${X(0)} ${Y(j)} H${X(colunas)}`} stroke={GRADE} strokeWidth={2} />
          {j > 0 ? (
            <Txt x={x0 - 14} y={Y(j) + 6} size={16} fill={CINZA}>
              {j}
            </Txt>
          ) : null}
        </g>
      ))}
      <path
        d={`M${X(0)} ${Y(0)} H${X(colunas) + 8}M${X(0)} ${Y(0)} V${Y(linhas) - 8}`}
        stroke={TINTA}
        strokeWidth={3}
      />
      <polygon
        points={metade.map(([a = 0, b = 0]) => `${X(a)},${Y(b)}`).join(' ')}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path
        d={`M${X(eixo)} ${Y(0) + 6} V${Y(linhas) - 10}`}
        stroke={ROSA}
        strokeWidth={4}
        strokeDasharray="12 8"
      />
      <Txt x={X(eixo) + 10} y={Y(linhas) - 2} size={18} fill="#b0145e" anchor="start">
        eixo
      </Txt>
      <circle cx={X(pa)} cy={Y(pb)} r={9} fill={AZUL} stroke={TINTA} strokeWidth={3} />
      <Txt x={X(pa) - 14} y={Y(pb) - 10} size={22} fill={AZUL} anchor="end">
        {txt(v, 'rotulo', 'P')}
      </Txt>
    </>
  )
}

/** 6. A vista de cima com a altura de cada pilha e o lado de onde se olha de frente. */
function Alturas({ v }: Readonly<{ v: Valores }>) {
  const tras = lista<number>(v, 'tras', [1, 4, 2]).slice(0, 4)
  const frente = lista<number>(v, 'frente', [3, 1, 1]).slice(0, 4)
  const u = 80,
    n = Math.max(tras.length, frente.length),
    x0 = 260 - (n * u) / 2 + 30
  const linha = (valores: readonly number[], y: number, nome: string) => (
    <>
      <Txt x={x0 - 16} y={y + u / 2 + 8} size={22} fill={CINZA} anchor="end">
        {nome}
      </Txt>
      {contagem(valores.length).map((i) => (
        <g key={`${nome}${i}`}>
          <rect
            x={x0 + i * u}
            y={y}
            width={u}
            height={u}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={3.5}
          />
          <Txt x={x0 + i * u + u / 2} y={y + u / 2 + 14} size={40}>
            {valores[i]}
          </Txt>
        </g>
      ))}
    </>
  )
  return (
    <>
      <Txt x={x0 + (n * u) / 2} y={28} size={20} fill={CINZA}>
        vista de cima
      </Txt>
      {linha(tras, 40, 'trás')}
      {linha(frente, 40 + u, 'frente')}
      <Seta x1={x0 + (n * u) / 2} y1={256} x2={x0 + (n * u) / 2} y2={212} corDaSeta={AZUL} />
      <Txt x={x0 + (n * u) / 2 + 20} y={262} size={20} fill={AZUL} anchor="start">
        olhando de frente
      </Txt>
    </>
  )
}

/** Um palito de fósforo de (x1, y1) a (x2, y2). */
function Palito({ x1, y1, x2, y2 }: Readonly<{ x1: number; y1: number; x2: number; y2: number }>) {
  return (
    <>
      <path
        d={`M${x1} ${y1} L${x2} ${y2}`}
        stroke={AMARELO}
        strokeWidth={7}
        strokeLinecap="round"
      />
      <circle cx={x2} cy={y2} r={4.5} fill={VERMELHO} />
    </>
  )
}

/** Uma fila de quadrados de palitos. */
function Fila({ x, y, q, l }: Readonly<{ x: number; y: number; q: number; l: number }>) {
  return (
    <>
      {contagem(q).map((i) => (
        <g key={`h${i}`}>
          <Palito x1={x + i * l + 5} y1={y} x2={x + (i + 1) * l - 5} y2={y} />
          <Palito x1={x + i * l + 5} y1={y + l} x2={x + (i + 1) * l - 5} y2={y + l} />
        </g>
      ))}
      {contagem(q + 1).map((i) => (
        <Palito key={`v${i}`} x1={x + i * l} y1={y + l - 5} x2={x + i * l} y2={y + 5} />
      ))}
    </>
  )
}

/** 7. As três primeiras figuras de quadrados de palitos. */
function Palitos({ v }: Readonly<{ v: Valores }>) {
  const palitos = lista<number>(v, 'palitos', [4, 7, 10]).slice(0, 3)
  const l = 46
  const xs = [40, 142, 290]
  return (
    <>
      {contagem(palitos.length).map((k) => (
        <g key={`f${k}`}>
          <Fila x={xs[k] ?? 0} y={44} q={k + 1} l={l} />
          <Txt x={(xs[k] ?? 0) + ((k + 1) * l) / 2} y={134} size={20} fill={CINZA}>
            {`${palitos[k]} palitos`}
          </Txt>
        </g>
      ))}
      <Txt x={470} y={78} size={40} fill={CINZA}>
        …
      </Txt>
      <Pergunta x={120} y={186} w={280} h={70}>
        {txt(v, 'pergunta', '20 quadrados: ?')}
      </Pergunta>
    </>
  )
}

/** 8. O gráfico de colunas com a grade de 4 em 4 e os números de 8 em 8. */
function Colunas({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', ['Azul', 'Verde', 'Amarelo', 'Roxo']).slice(0, 5)
  const pontos = lista<number>(v, 'pontos', [28, 16, 20, 24])
  const cores = lista<string>(v, 'cores', ['azul', 'verde', 'amarela', 'roxa'])
  const passo = Math.max(1, num(v, 'passo', 4)),
    rotulo = Math.max(passo, num(v, 'rotulo', 8)),
    ate = Math.max(rotulo, num(v, 'ate', 32))
  const x0 = 76,
    y0 = 250,
    topo = 46,
    k = (y0 - topo) / ate
  const largura = (500 - x0) / Math.max(1, nomes.length)
  return (
    <>
      <Txt x={x0 - 10} y={26} size={18} fill={CINZA} anchor="start">
        {txt(v, 'legenda', 'pontos')}
      </Txt>
      {contagem(ate / passo + 1).map((i) => {
        const valor = i * passo,
          y = y0 - valor * k
        return (
          <g key={`g${valor}`}>
            <path
              d={`M${x0} ${y} H500`}
              stroke={valor % rotulo === 0 ? '#c3ccdb' : '#e6ebf2'}
              strokeWidth={2}
            />
            {valor % rotulo === 0 ? (
              <Txt x={x0 - 10} y={y + 6} size={18} fill={CINZA} anchor="end">
                {valor}
              </Txt>
            ) : null}
          </g>
        )
      })}
      {nomes.map((nome, i) => {
        const h = (pontos[i] ?? 0) * k,
          x = x0 + i * largura + largura / 2
        return (
          <g key={nome}>
            <rect
              x={x - 30}
              y={y0 - h}
              width={60}
              height={h}
              rx={5}
              fill={cor(cores[i])}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={x} y={y0 + 26} size={20}>
              {nome}
            </Txt>
          </g>
        )
      })}
      <path d={`M${x0} ${topo - 10} V${y0} H504`} fill="none" stroke={TINTA} strokeWidth={3} />
    </>
  )
}

/** 9. O piso em L: um retângulo sem um canto, com as medidas do enunciado. */
function Recorte({ v }: Readonly<{ v: Valores }>) {
  const largura = num(v, 'largura', 10),
    altura = num(v, 'altura', 8)
  const [cw = 4, ch = 3] = lista<number>(v, 'corte', [4, 3])
  const s = Math.min(300 / largura, 200 / altura)
  const x0 = 260 - (largura * s) / 2 + 20,
    y0 = 44
  const X = (a: number) => x0 + a * s,
    Y = (b: number) => y0 + b * s
  const a = largura - cw
  return (
    <>
      <rect
        x={X(a)}
        y={Y(0)}
        width={cw * s}
        height={ch * s}
        fill="none"
        stroke="#9aa6be"
        strokeWidth={2.5}
        strokeDasharray="8 7"
      />
      <path
        d={`M${X(0)} ${Y(0)} H${X(a)} V${Y(ch)} H${X(largura)} V${Y(altura)} H${X(0)}Z`}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <Txt x={X(largura / 2)} y={Y(altura) + 30} size={22}>
        {`${largura} m`}
      </Txt>
      <Txt x={X(0) - 12} y={Y(altura / 2) + 8} size={22} anchor="end">
        {`${altura} m`}
      </Txt>
      <Txt x={X(a + cw / 2)} y={Y(0) - 10} size={20} fill={CINZA}>
        {`${cw} m`}
      </Txt>
      <Txt x={X(largura) + 10} y={Y(ch / 2) + 7} size={20} fill={CINZA} anchor="start">
        {`${ch} m`}
      </Txt>
      <Txt x={X(a / 2)} y={Y(altura / 2) + 26} size={24} fill={CINZA}>
        piso
      </Txt>
    </>
  )
}

/** 10. O triângulo com dois lados iguais e o ângulo entre eles. */
function Isosceles({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <path
        d="M260 40 L90 250 L430 250Z"
        fill="#e9defd"
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path
        d="M167.2 138.7 L182.8 151.3 M337.2 151.3 L352.8 138.7"
        stroke={TINTA}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path d="M234.8 71.1 A40 40 0 0 0 285.2 71.1" fill="none" stroke={ROSA} strokeWidth={4} />
      <Txt x={260} y={116} size={24} fill="#b0145e">
        {`${num(v, 'angulo', 40)}°`}
      </Txt>
      <path d="M134 250 A44 44 0 0 0 117.7 215.8" fill="none" stroke={AZUL} strokeWidth={4} />
      <path d="M386 250 A44 44 0 0 1 402.3 215.8" fill="none" stroke={AZUL} strokeWidth={4} />
      <Txt x={150} y={240} size={24} fill={AZUL}>
        ?
      </Txt>
      <Txt x={370} y={240} size={24} fill={AZUL}>
        ?
      </Txt>
      <Txt x={260} y={286} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'os lados marcados são iguais')}
      </Txt>
    </>
  )
}

/** 11. O começo do colar, com as contas na ordem que se repete. */
function Colar({ v }: Readonly<{ v: Valores }>) {
  const ordem = lista<string>(v, 'ordem', ['azul', 'azul', 'vermelha', 'amarela', 'verde'])
  const mostradas = entre(num(v, 'mostradas', 10), 1, 10)
  const volta = Math.max(1, ordem.length)
  return (
    <>
      <Txt x={260} y={46} size={22} fill={CINZA}>
        {txt(v, 'legenda', 'a ordem se repete')}
      </Txt>
      <path d="M24 112 H430" stroke={CINZA} strokeWidth={3} />
      {contagem(mostradas).map((i) => (
        <circle
          key={`c${i}`}
          cx={44 + i * 40}
          cy={112}
          r={16}
          fill={cor(ordem[i % volta])}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <Txt x={470} y={122} size={40} fill={CINZA}>
        …
      </Txt>
      <path
        d={`M28 144 V154 H${60 + (volta - 1) * 40} V144`}
        fill="none"
        stroke={CINZA}
        strokeWidth={3}
      />
      <Txt x={44 + ((volta - 1) * 40) / 2} y={180} size={18} fill={CINZA}>
        uma volta
      </Txt>
      <Pergunta x={90} y={208} w={340} h={66} size={24}>
        {txt(v, 'pergunta', 'azuis nas 83 primeiras: ?')}
      </Pergunta>
    </>
  )
}

/** 12. A bandeira de três listras ainda em branco e as cores que podem ser usadas. */
function Bandeira({ v }: Readonly<{ v: Valores }>) {
  const listras = entre(num(v, 'listras', 3), 2, 4)
  const cores = lista<string>(v, 'cores', ['azul', 'amarela', 'verde', 'vermelha']).slice(0, 4)
  const w = 240 / listras
  return (
    <>
      <path d="M40 30 V290" stroke={TINTA} strokeWidth={6} strokeLinecap="round" />
      {contagem(listras).map((i) => (
        <g key={`l${i}`}>
          <rect
            x={46 + i * w}
            y={40}
            width={w}
            height={170}
            fill="#fff"
            stroke={TINTA}
            strokeWidth={3.5}
          />
          <Txt x={46 + i * w + w / 2} y={136} size={26} fill={CINZA}>
            {`${i + 1}ª`}
          </Txt>
        </g>
      ))}
      <Txt x={410} y={54} size={22}>
        {`${cores.length} cores`}
      </Txt>
      {cores.map((c, i) => (
        <circle
          key={c}
          cx={370 + (i % 2) * 80}
          cy={98 + Math.floor(i / 2) * 70}
          r={26}
          fill={cor(c)}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <Txt x={410} y={250} size={20} fill={CINZA}>
        listras vizinhas:
      </Txt>
      <Txt x={410} y={276} size={20} fill={CINZA}>
        cores diferentes
      </Txt>
    </>
  )
}

/** Uma balança em equilíbrio, com as peças de cada prato ('bola', 'cubo' ou um peso escrito). */
function Balanca({
  cx,
  esquerda,
  direita,
  nome,
}: Readonly<{
  cx: number
  esquerda: readonly string[]
  direita: readonly string[]
  nome: string
}>) {
  const prato = (px: number, pecas: readonly string[]) => (
    <>
      <path
        d={`M${px} 70 L${px - 40} 150 M${px} 70 L${px + 40} 150`}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <path
        d={`M${px - 50} 150 H${px + 50} Q${px} 178 ${px - 50} 150Z`}
        fill="#fde7c4"
        stroke={TINTA}
        strokeWidth={3}
      />
      {contagem(pecas.length).map((i) => {
        const passo = pecas.some((q) => q !== 'bola' && q !== 'cubo') ? 46 : 34
        const p = pecas[i] ?? '',
          x = px - ((pecas.length - 1) * passo) / 2 + i * passo
        if (p === 'bola')
          return (
            <circle
              key={`b${i}`}
              cx={x}
              cy={133}
              r={15}
              fill={ROSA}
              stroke={TINTA}
              strokeWidth={2.5}
            />
          )
        if (p === 'cubo')
          return (
            <rect
              key={`c${i}`}
              x={x - 15}
              y={118}
              width={30}
              height={30}
              rx={3}
              fill={AZUL}
              stroke={TINTA}
              strokeWidth={2.5}
            />
          )
        return (
          <g key={`p${i}`}>
            <rect
              x={x - 26}
              y={116}
              width={52}
              height={32}
              rx={6}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={2.5}
            />
            <Txt x={x} y={139} size={18}>
              {p}
            </Txt>
          </g>
        )
      })}
    </>
  )
  return (
    <>
      <path
        d={`M${cx} 62 V236 M${cx - 46} 240 H${cx + 46} M${cx - 64} 70 H${cx + 64}`}
        stroke={TINTA}
        strokeWidth={6}
        strokeLinecap="round"
      />
      {prato(cx - 64, esquerda)}
      {prato(cx + 64, direita)}
      <Txt x={cx} y={280} size={22} fill={CINZA}>
        {nome}
      </Txt>
    </>
  )
}

/** 13. As duas balanças em equilíbrio. */
function Balancas({ v }: Readonly<{ v: Valores }>) {
  const peso = num(v, 'peso', 48),
    extra = num(v, 'extra', 6)
  return (
    <>
      <Balanca
        cx={132}
        esquerda={['bola', 'bola', 'cubo']}
        direita={[`${peso} g`]}
        nome="balança 1"
      />
      <Balanca cx={388} esquerda={['bola']} direita={['cubo', `${extra} g`]} nome="balança 2" />
    </>
  )
}

/** 14. As duas turmas, com quantos alunos e a média de cada uma. */
function Turmas({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'turmas', ['6º A', '6º B']).slice(0, 2)
  const alunos = lista<number>(v, 'alunos', [10, 20])
  const medias = lista<number>(v, 'medias', [6, 9])
  return (
    <>
      {nomes.map((nome, k) => {
        const x = 20 + k * 250,
          n = entre(alunos[k] ?? 0, 0, 30)
        return (
          <g key={nome}>
            <rect
              x={x}
              y={16}
              width={230}
              height={196}
              rx={16}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3.5}
            />
            <Txt x={x + 115} y={50} size={26}>
              {nome}
            </Txt>
            {contagem(n).map((i) => (
              <circle
                key={`a${i}`}
                cx={x + 21 + (i % 10) * 21}
                cy={78 + Math.floor(i / 10) * 24}
                r={8}
                fill={k === 0 ? LARANJA : ROXO}
                stroke={TINTA}
                strokeWidth={2}
              />
            ))}
            <Txt x={x + 115} y={160} size={22}>
              {`${n} alunos`}
            </Txt>
            <Txt x={x + 115} y={194} size={22} fill={AZUL}>
              {`média: ${medias[k] ?? ''} pontos`}
            </Txt>
          </g>
        )
      })}
      <Pergunta x={120} y={228} w={280} h={60} size={24}>
        {txt(v, 'pergunta', 'média dos 30: ?')}
      </Pergunta>
    </>
  )
}

/** 15. A planta do quarto e a escala. */
function Planta({ v }: Readonly<{ v: Valores }>) {
  const largura = num(v, 'largura', 8),
    altura = num(v, 'altura', 6),
    cm = num(v, 'escalaCm', 2),
    m = num(v, 'escalaM', 1)
  const s = 26,
    x0 = 50,
    y0 = 52
  return (
    <>
      <rect
        x={x0}
        y={y0}
        width={largura * s}
        height={altura * s}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={5}
      />
      <path
        d={`M${x0 + 20} ${y0 + altura * s} A40 40 0 0 1 ${x0 + 60} ${y0 + altura * s - 40}`}
        fill="none"
        stroke={CINZA}
        strokeWidth={2}
        strokeDasharray="5 5"
      />
      <Txt x={x0 + (largura * s) / 2} y={y0 + (altura * s) / 2 + 8} size={24} fill={CINZA}>
        quarto
      </Txt>
      <Txt x={x0 + (largura * s) / 2} y={y0 - 14} size={22}>
        {`${largura} cm`}
      </Txt>
      <Txt x={x0 + largura * s + 12} y={y0 + (altura * s) / 2 + 8} size={22} anchor="start">
        {`${altura} cm`}
      </Txt>
      <Txt x={x0 + (largura * s) / 2} y={y0 + altura * s + 34} size={20} fill={CINZA}>
        na planta
      </Txt>
      <Txt x={410} y={66} size={22} fill={CINZA}>
        escala
      </Txt>
      <path
        d={`M${410 - (cm * s) / 2} 110 H${410 + (cm * s) / 2} M${410 - (cm * s) / 2} 100 V120 M${410 + (cm * s) / 2} 100 V120`}
        stroke={TINTA}
        strokeWidth={4}
      />
      <Txt x={410} y={150} size={22}>
        {`${cm} cm = ${m} m`}
      </Txt>
      <Pergunta x={320} y={196} w={180} h={64} size={22}>
        {txt(v, 'pergunta', 'área real: ?')}
      </Pergunta>
    </>
  )
}

/** Um dado com uma interrogação na face. */
function Dado({ x }: Readonly<{ x: number }>) {
  return (
    <>
      <rect
        x={x}
        y={64}
        width={110}
        height={110}
        rx={20}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={4}
      />
      <Txt x={x + 55} y={138} size={56} fill={AZUL}>
        ?
      </Txt>
    </>
  )
}

/** 16. Dois dados com a soma pedida. */
function Dados({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <Dado x={40} />
      <Txt x={188} y={136} size={44}>
        +
      </Txt>
      <Dado x={226} />
      <Txt x={378} y={136} size={44}>
        =
      </Txt>
      <Txt x={448} y={140} size={56}>
        {num(v, 'soma', 10)}
      </Txt>
      <Txt x={260} y={226} size={22} fill={CINZA}>
        {txt(v, 'legenda', 'dois dados comuns, de 1 a 6')}
      </Txt>
      <Txt x={260} y={272} size={24} fill={AZUL}>
        {txt(v, 'pergunta', 'chance: ?')}
      </Txt>
    </>
  )
}

/** Um lápis deitado. */
function Lapis({ x, y, corDoLapis }: Readonly<{ x: number; y: number; corDoLapis: string }>) {
  return (
    <>
      <rect
        x={x}
        y={y - 10}
        width={64}
        height={20}
        rx={3}
        fill={corDoLapis}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <path
        d={`M${x + 64} ${y - 10} L${x + 86} ${y} L${x + 64} ${y + 10}Z`}
        fill="#fde7c4"
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </>
  )
}

/** 17. A caixa fechada e quantos lápis de cada cor há nela. */
function Caixa({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', ['vermelhos', 'azuis', 'verdes']).slice(0, 4)
  const cores = lista<string>(v, 'cores', ['vermelha', 'azul', 'verde'])
  const quantos = lista<number>(v, 'quantos', [5, 7, 9])
  return (
    <>
      <rect
        x={30}
        y={74}
        width={190}
        height={170}
        rx={10}
        fill="#e2c9a6"
        stroke={TINTA}
        strokeWidth={4}
      />
      <rect
        x={22}
        y={52}
        width={206}
        height={34}
        rx={8}
        fill="#d4b48a"
        stroke={TINTA}
        strokeWidth={4}
      />
      <Txt x={125} y={182} size={64}>
        ?
      </Txt>
      <Txt x={125} y={276} size={20} fill={CINZA}>
        caixa fechada
      </Txt>
      {nomes.map((nome, i) => (
        <g key={nome}>
          <Lapis x={262} y={84 + i * 62} corDoLapis={cor(cores[i])} />
          <Txt x={362} y={92 + i * 62} size={24} anchor="start">
            {`${quantos[i] ?? ''} ${nome}`}
          </Txt>
        </g>
      ))}
      <Txt x={380} y={276} size={20} fill={AZUL}>
        {txt(v, 'pergunta', 'um de cada cor: ?')}
      </Txt>
    </>
  )
}

/** Quebra uma fala em até duas linhas, no espaço mais perto do meio. */
function linhasDaFala(fala: string): readonly string[] {
  if (fala.length <= 13) return [fala]
  const meio = fala.length / 2
  let melhor = -1
  for (let i = 0; i < fala.length; i++)
    if (fala[i] === ' ' && (melhor < 0 || Math.abs(i - meio) < Math.abs(melhor - meio))) melhor = i
  return melhor < 0 ? [fala] : [fala.slice(0, melhor), fala.slice(melhor + 1)]
}

/**
 * 18. O que cada um diz: o balão e, embaixo, a placa com o nome. Sem boneco: quem fala é da família e
 * tem rosto próprio, que esta figura (vista também no relatório da Família e no Admin) não carrega.
 */
function Ilha({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', ['Debinha', 'Dedé', 'Júlio']).slice(0, 3)
  const falas = lista<string>(v, 'falas', ['Dedé mente.', 'Júlio mente.', 'Debinha e Dedé mentem.'])
  const cores = [LARANJA, ROXO, VERDE]
  return (
    <>
      {nomes.map((nome, i) => {
        const cx = 90 + i * 170,
          partes = linhasDaFala(falas[i] ?? '')
        return (
          <g key={nome}>
            <rect
              x={cx - 78}
              y={50}
              width={156}
              height={96}
              rx={18}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3}
            />
            <path
              d={`M${cx - 12} 145 L${cx} 170 L${cx + 12} 145`}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3}
              strokeLinejoin="round"
            />
            <path d={`M${cx - 10} 145 H${cx + 10}`} stroke="#fff" strokeWidth={4} />
            {partes.map((p, k) => (
              <Txt key={p} x={cx} y={(partes.length === 1 ? 106 : 92) + k * 30} size={20}>
                {`${k === 0 ? '“' : ''}${p}${k === partes.length - 1 ? '”' : ''}`}
              </Txt>
            ))}
            <rect
              x={cx - 58}
              y={180}
              width={116}
              height={50}
              rx={16}
              fill="#fff"
              stroke={cores[i]}
              strokeWidth={5}
            />
            <Txt x={cx} y={213} size={22}>
              {nome}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

/** Um quadrado de papel; `cortes` diz quantas vezes o canto de cima foi recortado em 4. */
function Papel({ x, cortes }: Readonly<{ x: number; cortes: number }>) {
  const y = 50,
    l = 104
  const tracos: string[] = []
  let w = l
  for (let k = 0; k < cortes; k++) {
    tracos.push(`M${x + w / 2} ${y} V${y + w} M${x} ${y + w / 2} H${x + w}`)
    w /= 2
  }
  return (
    <>
      <rect x={x} y={y} width={l} height={l} fill="#fff" stroke={TINTA} strokeWidth={4} />
      {tracos.map((d) => (
        <path key={d} d={d} stroke={TINTA} strokeWidth={3} strokeDasharray="7 5" />
      ))}
    </>
  )
}

/** 19. A folha e os dois primeiros cortes em 4. */
function Cortes({ v }: Readonly<{ v: Valores }>) {
  const rotulos = lista<string>(v, 'rotulos', ['começo', '1 corte', '2 cortes']).slice(0, 3)
  return (
    <>
      <Papel x={30} cortes={0} />
      <Seta x1={146} y1={102} x2={196} y2={102} />
      <Papel x={208} cortes={1} />
      <Seta x1={324} y1={102} x2={374} y2={102} />
      <Papel x={386} cortes={2} />
      {rotulos.map((r, i) => (
        <Txt key={r} x={82 + i * 178} y={190} size={22} fill={CINZA}>
          {r}
        </Txt>
      ))}
      <Txt x={260} y={244} size={22} fill={CINZA}>
        {txt(v, 'legenda', 'cada corte: um pedaço vira 4')}
      </Txt>
      <Txt x={260} y={282} size={22} fill={AZUL}>
        … e assim por diante
      </Txt>
    </>
  )
}

/** 20. O quadrado mágico com algumas casas preenchidas e a estrela. */
function Magico({ v }: Readonly<{ v: Valores }>) {
  const casas = lista<readonly number[]>(v, 'casas', [
    [17, 0, 13],
    [0, 11, 0],
    [0, 0, 5],
  ])
  const [el = 2, ec = 1] = lista<number>(v, 'estrela', [2, 1])
  const u = 72,
    x0 = 152,
    y0 = 34
  return (
    <>
      {contagem(3).map((l) =>
        contagem(3).map((c) => {
          const valor = casas[l]?.[c] ?? 0
          const estrela = l === el && c === ec
          return (
            <g key={`m${l}-${c}`}>
              <rect
                x={x0 + c * u}
                y={y0 + l * u}
                width={u}
                height={u}
                fill={estrela ? '#fff7d6' : '#fff'}
                stroke={TINTA}
                strokeWidth={3.5}
              />
              {valor > 0 ? (
                <Txt x={x0 + c * u + u / 2} y={y0 + l * u + u / 2 + 12} size={34}>
                  {valor}
                </Txt>
              ) : null}
              {estrela ? (
                <g transform={`translate(${x0 + c * u + u / 2} ${y0 + l * u + u / 2}) scale(1.4)`}>
                  {FORMAS.estrela}
                </g>
              ) : null}
            </g>
          )
        }),
      )}
      <Txt x={260} y={286} size={18} fill={CINZA}>
        {txt(v, 'legenda', 'mesma soma em linhas, colunas e diagonais')}
      </Txt>
    </>
  )
}

/** 21. O cadeado de três rodas, com a soma dos algarismos. */
function Cadeado({ v }: Readonly<{ v: Valores }>) {
  const rodas = entre(num(v, 'rodas', 3), 2, 4)
  const x0 = 260 - (rodas * 62) / 2
  return (
    <>
      <path
        d="M190 116 V74 A70 62 0 0 1 330 74 V116"
        fill="none"
        stroke="#9aa6be"
        strokeWidth={18}
      />
      <rect
        x={130}
        y={110}
        width={260}
        height={166}
        rx={24}
        fill={AMARELO}
        stroke={TINTA}
        strokeWidth={4}
      />
      {contagem(rodas).map((i) => (
        <g key={`r${i}`}>
          <rect
            x={x0 + i * 62 + 5}
            y={140}
            width={52}
            height={80}
            rx={8}
            fill="#fff"
            stroke={TINTA}
            strokeWidth={3}
          />
          <Txt x={x0 + i * 62 + 31} y={194} size={40} fill={AZUL}>
            ?
          </Txt>
        </g>
      ))}
      <Txt x={260} y={256} size={22}>
        {`soma: ${num(v, 'soma', 6)}`}
      </Txt>
      <Txt x={456} y={160} size={18} fill={CINZA}>
        cada roda:
      </Txt>
      <Txt x={456} y={186} size={18} fill={CINZA}>
        {txt(v, 'faixa', '0 a 9')}
      </Txt>
    </>
  )
}

/** Uma coluna de quadrados de uma vista. */
function Pilha({ x, base, h, u }: Readonly<{ x: number; base: number; h: number; u: number }>) {
  return (
    <>
      {contagem(h).map((k) => (
        <rect
          key={`q${k}`}
          x={x}
          y={base - (k + 1) * u}
          width={u}
          height={u}
          fill={AZUL_CLARO}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
    </>
  )
}

/** 22. As vistas de cima, de frente e da direita de uma montagem. */
function Vistas({ v }: Readonly<{ v: Valores }>) {
  const cima = lista<readonly number[]>(v, 'cima', [
    [1, 1, 1],
    [1, 1, 1],
  ]).slice(0, 3)
  const frente = lista<number>(v, 'frente', [3, 2, 3]).slice(0, 4)
  const direita = lista<number>(v, 'direita', [2, 3]).slice(0, 3)
  const u = 44,
    base = 240
  return (
    <>
      <Txt x={140} y={84} size={20} fill={CINZA}>
        de cima
      </Txt>
      <Txt x={68} y={base - u - 14} size={16} fill={CINZA} anchor="end">
        trás
      </Txt>
      <Txt x={68} y={base - 14} size={16} fill={CINZA} anchor="end">
        frente
      </Txt>
      {contagem(cima.length).map((l) =>
        contagem(cima[l]?.length ?? 0).map((c) =>
          cima[l]?.[c] ? (
            <rect
              key={`c${l}-${c}`}
              x={74 + c * u}
              y={base - (cima.length - l) * u}
              width={u}
              height={u}
              fill={AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={3}
            />
          ) : null,
        ),
      )}
      <Txt x={236 + (frente.length * u) / 2} y={84} size={20} fill={CINZA}>
        de frente
      </Txt>
      {contagem(frente.length).map((c) => (
        <Pilha key={`f${c}`} x={236 + c * u} base={base} h={frente[c] ?? 0} u={u} />
      ))}
      <Txt x={404 + (direita.length * u) / 2} y={84} size={20} fill={CINZA}>
        da direita
      </Txt>
      {contagem(direita.length).map((c) => (
        <Pilha key={`d${c}`} x={404 + c * u} base={base} h={direita[c] ?? 0} u={u} />
      ))}
      <Txt x={404 + (direita.length * u) / 2} y={base + 26} size={16} fill={CINZA}>
        frente → trás
      </Txt>
    </>
  )
}

/** 23. O canteiro encostado no muro, com a cerca nos outros três lados. */
function Muro({ v }: Readonly<{ v: Valores }>) {
  const postes = [
    [120, 60],
    [120, 135],
    [120, 210],
    [260, 210],
    [400, 210],
    [400, 135],
    [400, 60],
  ]
  return (
    <>
      <rect x={60} y={24} width={400} height={36} fill={MADEIRA} stroke={TINTA} strokeWidth={3} />
      <path d="M60 42 H460" stroke="#7c2d12" strokeWidth={2} />
      {contagem(10).map((i) => (
        <path
          key={`t${i}`}
          d={`M${80 + i * 40} 24 V42 M${100 + i * 40 - (i === 9 ? 20 : 0)} 42 V60`}
          stroke="#7c2d12"
          strokeWidth={2}
        />
      ))}
      <Txt x={490} y={50} size={20} fill={MADEIRA}>
        muro
      </Txt>
      <rect x={120} y={60} width={280} height={150} fill={VERDE_CLARO} />
      <path
        d="M120 60 V210 H400 V60"
        fill="none"
        stroke={MADEIRA}
        strokeWidth={5}
        strokeDasharray="14 8"
      />
      {postes.map(([x = 0, y = 0]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={6}
          fill={MADEIRA}
          stroke={TINTA}
          strokeWidth={2}
        />
      ))}
      <Txt x={260} y={144} size={24} fill={VERDE}>
        canteiro
      </Txt>
      <Txt x={260} y={244} size={22}>
        {`${num(v, 'cerca', 20)} m de cerca nos 3 lados`}
      </Txt>
      <Txt x={260} y={282} size={22} fill={AZUL}>
        {txt(v, 'pergunta', 'maior área: ?')}
      </Txt>
    </>
  )
}

/** 24. As três caixas em barras iguais, com o pedaço a mais da terceira e o total. */
function Caixas({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', ['1ª', '2ª', '3ª']).slice(0, 3)
  const partes = lista<number>(v, 'partes', [1, 2, 2])
  const extra = num(v, 'extra', 5)
  return (
    <>
      {nomes.map((nome, k) => {
        const y = 30 + k * 86,
          n = entre(partes[k] ?? 1, 1, 4)
        return (
          <g key={nome}>
            <Txt x={110} y={y + 42} size={24} anchor="end">
              {nome}
            </Txt>
            {contagem(n).map((i) => (
              <rect
                key={`b${i}`}
                x={124 + i * 74}
                y={y}
                width={68}
                height={62}
                rx={9}
                fill={AZUL_CLARO}
                stroke={TINTA}
                strokeWidth={3.5}
              />
            ))}
            {k === nomes.length - 1 ? (
              <>
                <rect
                  x={124 + n * 74}
                  y={y + 8}
                  width={40}
                  height={46}
                  rx={7}
                  fill="#fff7d6"
                  stroke={TINTA}
                  strokeWidth={3}
                />
                <Txt x={144 + n * 74} y={y + 40} size={22}>
                  {extra}
                </Txt>
              </>
            ) : null}
          </g>
        )
      })}
      <path
        d="M392 30 Q420 30 420 146 Q420 262 392 262"
        fill="none"
        stroke={TINTA}
        strokeWidth={4}
      />
      <path d="M420 146 H436" stroke={TINTA} strokeWidth={4} />
      <Txt x={474} y={162} size={44}>
        {num(v, 'total', 75)}
      </Txt>
      <Txt x={474} y={192} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'juntas')}
      </Txt>
    </>
  )
}

/** Os desenhos da prova do Inventor (Canguru E), numa área de 520 × 300. */
export const DESENHOS_INVENTOR_CANGURU_E: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'ine-reta': Reta,
  'ine-troco': Troco,
  'ine-porcentagem': Porcentagem,
  'ine-feira': Feira,
  'ine-espelho': Espelho,
  'ine-alturas': Alturas,
  'ine-palitos': Palitos,
  'ine-colunas': Colunas,
  'ine-recorte': Recorte,
  'ine-isosceles': Isosceles,
  'ine-colar': Colar,
  'ine-bandeira': Bandeira,
  'ine-balancas': Balancas,
  'ine-turmas': Turmas,
  'ine-planta': Planta,
  'ine-dados': Dados,
  'ine-caixa': Caixa,
  'ine-ilha': Ilha,
  'ine-cortes': Cortes,
  'ine-magico': Magico,
  'ine-cadeado': Cadeado,
  'ine-vistas': Vistas,
  'ine-muro': Muro,
  'ine-caixas': Caixas,
}
