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

/** 0, 1, …, n − 1: as posições de peças iguais (a chave é a posição, que não muda). */
const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

const AMARELO = '#ffc02e'
const ROSA = '#f368a6'
const VERDE = '#16a34a'
const VERDE_CLARO = '#bfe3cf'
const VERMELHO = '#ef4444'
const ROXO = '#8b5cf6'
const PAPEL = '#fde7c4'

const CORES: Readonly<Record<string, string>> = {
  azul: AZUL,
  rosa: ROSA,
  roxa: ROXO,
  amarela: AMARELO,
  verde: VERDE,
  vermelha: VERMELHO,
}

/**
 * Os desenhos que só o Canguru P do Construtor usa (os das provas do Explorador servem a ele com
 * outros valores), todos numa área de 520 × 300. Os parâmetros vêm do conteúdo; nenhum desenho
 * mostra a resposta.
 */

/** A caixa tracejada da pergunta. */
function Pergunta({
  x,
  y,
  w,
  h,
  children,
  size = 30,
}: Readonly<{ x: number; y: number; w: number; h: number; children: ReactNode; size?: number }>) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={16}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={x + w / 2} y={y + h / 2 + size * 0.36} size={size} fill={AZUL}>
        {children}
      </Txt>
    </>
  )
}

/** O cofre com o dinheiro e a nota que vai contar esse valor. */
function Notas({ v }: Readonly<{ v: Valores }>) {
  const nota = num(v, 'nota', 10)
  return (
    <>
      <Txt x={140} y={36} size={24} fill={CINZA}>
        no cofre
      </Txt>
      <rect
        x={24}
        y={52}
        width={232}
        height={200}
        rx={20}
        fill="#cbd5e1"
        stroke={TINTA}
        strokeWidth={4}
      />
      <rect
        x={44}
        y={72}
        width={192}
        height={160}
        rx={12}
        fill="#e2e8f0"
        stroke={TINTA}
        strokeWidth={3}
      />
      <circle cx={218} cy={152} r={10} fill={CINZA} stroke={TINTA} strokeWidth={2.5} />
      <rect
        x={56}
        y={120}
        width={146}
        height={64}
        rx={10}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={129} y={162} size={28}>
        {txt(v, 'total', '2350 reais')}
      </Txt>
      <rect
        x={288}
        y={52}
        width={208}
        height={100}
        rx={10}
        fill={VERDE_CLARO}
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <rect
        x={300}
        y={64}
        width={184}
        height={76}
        rx={6}
        fill="none"
        stroke={VERDE}
        strokeWidth={2.5}
      />
      <circle cx={336} cy={102} r={22} fill="#fff" stroke={VERDE} strokeWidth={2.5} />
      <Txt x={336} y={111} size={24} fill={VERDE}>
        {nota}
      </Txt>
      <Txt x={428} y={112} size={28}>
        {`${nota} reais`}
      </Txt>
      <Pergunta x={288} y={182} w={208} h={76} size={24}>
        {txt(v, 'pergunta', 'quantas notas?')}
      </Pergunta>
    </>
  )
}

/** A régua quebrada: começa num número que não é o zero, com um objeto em cima dela. */
function ReguaQuebrada({ v }: Readonly<{ v: Valores }>) {
  const de = num(v, 'de', 5),
    ate = Math.max(de + 2, Math.min(de + 16, num(v, 'ate', 18))),
    inicio = num(v, 'inicio', 7),
    fim = num(v, 'fim', 16)
  const n = ate - de
  const passo = 440 / n
  const x = (cm: number) => 50 + (cm - de) * passo
  const xi = x(inicio),
    xf = x(fim)
  return (
    <>
      <Txt x={260} y={34} size={24} fill={CINZA}>
        {txt(v, 'unidade', 'em centímetros')}
      </Txt>
      <rect
        x={xi}
        y={74}
        width={22}
        height={52}
        rx={4}
        fill={ROSA}
        stroke={TINTA}
        strokeWidth={3}
      />
      <path
        d={`M${xi + 22} 74 H${xf - 30} L${xf} 100 L${xf - 30} 126 H${xi + 22}Z`}
        fill={AMARELO}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d={`M${xf - 9} 92 L${xf} 100 L${xf - 9} 108Z`} fill={TINTA} />
      <path
        d={`M${xi} 132 V176 M${xf} 132 V176`}
        stroke={AZUL}
        strokeWidth={2.5}
        strokeDasharray="5 5"
      />
      <path
        d="M36 176 L28 188 L38 200 L26 212 L36 224 L30 236 H500 Q506 236 506 230 V182 Q506 176 500 176Z"
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      {contagem(n + 1).map((i) => (
        <g key={`r${i}`}>
          <path d={`M${50 + i * passo} 176 V200`} stroke={TINTA} strokeWidth={2.5} />
          {i < n ? (
            <path d={`M${50 + (i + 0.5) * passo} 176 V188`} stroke={TINTA} strokeWidth={1.5} />
          ) : null}
          <Txt x={50 + i * passo} y={226} size={20}>
            {de + i}
          </Txt>
        </g>
      ))}
      <Txt x={260} y={278} size={22} fill={CINZA}>
        {txt(v, 'legenda', 'a régua quebrou antes do zero')}
      </Txt>
    </>
  )
}

/** Um relógio de ponteiros, sem a hora escrita, com a duração ao lado. */
function Relogio({ v }: Readonly<{ v: Valores }>) {
  const hora = num(v, 'hora', 8),
    minuto = num(v, 'minuto', 15)
  const cx = 140,
    cy = 150,
    r = 118
  const ponto = (graus: number, raio: number) => {
    const a = ((graus - 90) * Math.PI) / 180
    return `${(cx + raio * Math.cos(a)).toFixed(1)} ${(cy + raio * Math.sin(a)).toFixed(1)}`
  }
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={TINTA} strokeWidth={4} />
      {contagem(60).map((i) => (
        <path
          key={`m${i}`}
          d={`M${ponto(i * 6, r - 4)} L${ponto(i * 6, i % 5 === 0 ? r - 16 : r - 10)}`}
          stroke={TINTA}
          strokeWidth={i % 5 === 0 ? 3 : 1.5}
        />
      ))}
      {contagem(12).map((i) => {
        const n = i + 1,
          a = ((n * 30 - 90) * Math.PI) / 180
        return (
          <Txt
            key={`h${n}`}
            x={Math.round(cx + 84 * Math.cos(a))}
            y={Math.round(cy + 84 * Math.sin(a) + 8)}
            size={24}
          >
            {n}
          </Txt>
        )
      })}
      <path
        d={`M${cx} ${cy} L${ponto(((hora % 12) + minuto / 60) * 30, 52)}`}
        stroke={TINTA}
        strokeWidth={10}
        strokeLinecap="round"
      />
      <path
        d={`M${cx} ${cy} L${ponto(minuto * 6, 80)}`}
        stroke={AZUL}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r={7} fill={TINTA} />
      <rect
        x={290}
        y={56}
        width={216}
        height={84}
        rx={16}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <Txt x={398} y={106} size={22}>
        {txt(v, 'legenda', 'durou 50 minutos')}
      </Txt>
      <Pergunta x={290} y={172} w={216} h={84} size={30}>
        {txt(v, 'pergunta', 'terminou: ?')}
      </Pergunta>
    </>
  )
}

/** Cinco pessoas escrevem os números em ordem, um de cada vez (uma coluna para cada uma). */
function Ciclo({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', ['Debinha', 'Dedé', 'Helena', 'Júlio', 'Zappy']).slice(
    0,
    5,
  )
  const linhas = entre(num(v, 'linhas', 3), 1, 3)
  const k = Math.max(1, nomes.length)
  const w = 480 / k
  return (
    <>
      {nomes.map((nome, c) => (
        <g key={nome}>
          <rect
            x={20 + c * w + 3}
            y={14}
            width={w - 6}
            height={44}
            rx={10}
            fill={AZUL}
            stroke={TINTA}
            strokeWidth={3}
          />
          <Txt x={20 + c * w + w / 2} y={44} size={nome.length > 6 ? 20 : 24} fill="#fff">
            {nome}
          </Txt>
          {contagem(linhas).map((l) => (
            <g key={`n${l}`}>
              <rect
                x={20 + c * w + 3}
                y={64 + l * 46}
                width={w - 6}
                height={40}
                rx={8}
                fill="#fff"
                stroke={TINTA}
                strokeWidth={2.5}
              />
              <Txt x={20 + c * w + w / 2} y={93 + l * 46} size={24}>
                {l * k + c + 1}
              </Txt>
            </g>
          ))}
        </g>
      ))}
      <Txt x={260} y={64 + linhas * 46 + 14} size={36} fill={CINZA}>
        …
      </Txt>
      <Pergunta x={150} y={234} w={220} h={58} size={28}>
        {txt(v, 'pergunta', '48: quem?')}
      </Pergunta>
    </>
  )
}

/** Gráfico de colunas com a grade de `passo` em `passo` e os números de `rotulo` em `rotulo`. */
function Colunas({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', ['mar', 'abr', 'mai', 'jun']).slice(0, 5)
  const quantos = lista<number>(v, 'quantos', [15, 25, 10, 20])
  const passo = Math.max(1, num(v, 'passo', 5)),
    rotulo = Math.max(passo, num(v, 'rotulo', 10)),
    ate = Math.max(passo, num(v, 'ate', 30))
  const base = 252,
    alto = 200
  const y = (q: number) => base - (Math.min(ate, Math.max(0, q)) / ate) * alto
  const cores = [AZUL, ROSA, AMARELO, VERDE, ROXO]
  const largura = 380 / Math.max(1, nomes.length)
  return (
    <>
      <Txt x={16} y={30} size={22} fill={CINZA} anchor="start">
        {txt(v, 'legenda', 'livros lidos por mês')}
      </Txt>
      {contagem(Math.floor(ate / passo) + 1).map((i) => {
        const q = i * passo
        return (
          <g key={`g${q}`}>
            <path d={`M90 ${y(q)} H496`} stroke={i ? '#d6deea' : TINTA} strokeWidth={i ? 2 : 3.5} />
            {q % rotulo === 0 ? (
              <Txt x={78} y={y(q) + 8} size={20} fill={CINZA} anchor="end">
                {q}
              </Txt>
            ) : null}
          </g>
        )
      })}
      <path d={`M90 ${base} V40`} stroke={TINTA} strokeWidth={3.5} />
      {nomes.map((nome, k) => {
        const x = 104 + k * largura + largura * 0.15,
          topo = y(quantos[k] ?? 0)
        return (
          <g key={nome}>
            <rect
              x={x}
              y={topo}
              width={largura * 0.7}
              height={base - topo}
              rx={4}
              fill={cores[k % cores.length]}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={x + largura * 0.35} y={base + 32} size={22}>
              {nome}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

/** Malha com alguns quadradinhos pintados e o eixo tracejado no meio de uma coluna. */
function Espelho({ v }: Readonly<{ v: Valores }>) {
  const C = entre(num(v, 'colunas', 7), 2, 9),
    L = entre(num(v, 'linhas', 4), 2, 5)
  const pintados = lista<readonly number[]>(v, 'pintados', [])
  const eixo = entre(num(v, 'eixo', 3), 0, C - 1)
  const u = Math.min(52, 440 / C, 200 / L)
  const x0 = 260 - (C * u) / 2,
    y0 = 40
  const pintado = new Set(pintados.map(([c = -1, l = -1]) => `${c}-${l}`))
  const xe = x0 + (eixo + 0.5) * u
  return (
    <>
      {contagem(L).map((l) =>
        contagem(C).map((c) => (
          <rect
            key={`q${c}-${l}`}
            x={x0 + c * u}
            y={y0 + l * u}
            width={u}
            height={u}
            fill={pintado.has(`${c}-${l}`) ? AZUL : '#fff'}
            stroke={TINTA}
            strokeWidth={2.5}
          />
        )),
      )}
      <path
        d={`M${xe} ${y0 - 26} V${y0 + L * u + 20}`}
        stroke={VERMELHO}
        strokeWidth={4}
        strokeDasharray="10 8"
      />
      <Txt x={260} y={y0 + L * u + 54} size={22} fill={CINZA}>
        {txt(v, 'legenda', 'a linha tracejada é o eixo de simetria')}
      </Txt>
    </>
  )
}

/** Uma pizza cortada em fatias iguais, sem nenhuma marcada. */
function Pizza({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'fatias', 8), 2, 12)
  const cx = 260,
    cy = 132,
    r = 112
  const ponto = (k: number, raio: number) => {
    const a = ((k * 360) / n - 90) * (Math.PI / 180)
    return [cx + raio * Math.cos(a), cy + raio * Math.sin(a)] as const
  }
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="#e0a458" stroke={TINTA} strokeWidth={4} />
      <circle cx={cx} cy={cy} r={r - 14} fill="#fcd34d" stroke={TINTA} strokeWidth={2} />
      {contagem(n).map((k) => {
        const [x, y] = ponto(k, r)
        const [px, py] = ponto(k + 0.5, r * 0.6)
        return (
          <g key={`f${k}`}>
            <path
              d={`M${cx} ${cy} L${x.toFixed(1)} ${y.toFixed(1)}`}
              stroke={TINTA}
              strokeWidth={3}
            />
            <circle cx={px} cy={py} r={9} fill={VERMELHO} stroke={TINTA} strokeWidth={2} />
          </g>
        )
      })}
      <Txt x={260} y={284} size={24} fill={CINZA}>
        {txt(v, 'legenda', `${n} fatias iguais`)}
      </Txt>
    </>
  )
}

/** Dois retângulos iguais na malha de 1 cm, que vão se encostar pelo lado comprido. */
function Retangulos({ v }: Readonly<{ v: Valores }>) {
  const largura = entre(num(v, 'largura', 5), 1, 7),
    altura = entre(num(v, 'altura', 2), 1, 3)
  const u = 34,
    x0 = 70,
    y1 = 36,
    y2 = 170
  const meio = x0 + (largura * u) / 2
  return (
    <>
      {[y1, y2].map((y0) => (
        <g key={`r${y0}`}>
          <rect
            x={x0}
            y={y0}
            width={largura * u}
            height={altura * u}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={3.5}
          />
          {contagem(largura - 1).map((i) => (
            <path
              key={`v${i}`}
              d={`M${x0 + (i + 1) * u} ${y0} V${y0 + altura * u}`}
              stroke={TINTA}
              strokeWidth={1.2}
              opacity={0.35}
            />
          ))}
          {contagem(altura - 1).map((j) => (
            <path
              key={`h${j}`}
              d={`M${x0} ${y0 + (j + 1) * u} H${x0 + largura * u}`}
              stroke={TINTA}
              strokeWidth={1.2}
              opacity={0.35}
            />
          ))}
          <Txt x={x0 - 12} y={y0 + (altura * u) / 2 + 8} size={22} anchor="end">
            {`${altura} cm`}
          </Txt>
        </g>
      ))}
      <Txt x={meio} y={y2 + altura * u + 34} size={22}>
        {`${largura} cm`}
      </Txt>
      <path
        d={`M${meio} ${y1 + altura * u + 8} V${y1 + altura * u + 26} M${meio - 9} ${y1 + altura * u + 17} L${meio} ${y1 + altura * u + 26} L${meio + 9} ${y1 + altura * u + 17}`}
        stroke={AZUL}
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={`M${meio} ${y2 - 8} V${y2 - 26} M${meio - 9} ${y2 - 17} L${meio} ${y2 - 26} L${meio + 9} ${y2 - 17}`}
        stroke={AZUL}
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
      <rect
        x={322}
        y={96}
        width={182}
        height={108}
        rx={16}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={413} y={140} size={22}>
        {txt(v, 'legenda', 'encostar pelo')}
      </Txt>
      <Txt x={413} y={174} size={22}>
        {txt(v, 'lado', `lado de ${largura} cm`)}
      </Txt>
    </>
  )
}

/** As ruas entre a casa e a escola, com os minutos de cada trecho. */
const PONTOS_DO_MAPA = [
  [62, 168],
  [236, 70],
  [196, 238],
  [382, 214],
  [462, 96],
] as const
const TRECHOS_DO_MAPA = [
  [0, 1],
  [0, 2],
  [2, 1],
  [1, 4],
  [2, 3],
  [3, 4],
  [1, 3],
] as const

function Casinha({ x, y, cor }: Readonly<{ x: number; y: number; cor: string }>) {
  return (
    <>
      <rect
        x={x - 20}
        y={y - 14}
        width={40}
        height={32}
        fill={cor}
        stroke={TINTA}
        strokeWidth={3}
      />
      <path d={`M${x - 28} ${y - 12} L${x} ${y - 38} L${x + 28} ${y - 12}Z`} fill={TINTA} />
    </>
  )
}

function Mapa({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', ['casa', 'praça', 'feira', 'banca', 'escola'])
  const tempos = lista<number>(v, 'tempos', [4, 2, 1, 5, 7, 2, 2])
  const [casa, , , , escola] = PONTOS_DO_MAPA
  return (
    <>
      {TRECHOS_DO_MAPA.map(([a, b]) => {
        const [x1, y1] = PONTOS_DO_MAPA[a],
          [x2, y2] = PONTOS_DO_MAPA[b]
        return (
          <path
            key={`t${a}-${b}`}
            d={`M${x1} ${y1} L${x2} ${y2}`}
            stroke="#cbd5e1"
            strokeWidth={14}
            strokeLinecap="round"
          />
        )
      })}
      {TRECHOS_DO_MAPA.map(([a, b], k) => {
        const [x1, y1] = PONTOS_DO_MAPA[a],
          [x2, y2] = PONTOS_DO_MAPA[b]
        const mx = (x1 + x2) / 2,
          my = (y1 + y2) / 2
        return (
          <g key={`m${a}-${b}`}>
            <circle cx={mx} cy={my} r={17} fill="#fff" stroke={TINTA} strokeWidth={3} />
            <Txt x={mx} y={my + 8} size={22}>
              {tempos[k] ?? ''}
            </Txt>
          </g>
        )
      })}
      <Casinha x={casa[0]} y={casa[1]} cor={ROSA} />
      <Txt x={casa[0]} y={casa[1] + 46} size={22} fill={CINZA}>
        {nomes[0] ?? ''}
      </Txt>
      <Casinha x={escola[0]} y={escola[1]} cor={AMARELO} />
      <Txt x={escola[0]} y={escola[1] - 46} size={22} fill={CINZA}>
        {nomes[4] ?? ''}
      </Txt>
      {[1, 2, 3].map((k) => {
        const [x, y] = PONTOS_DO_MAPA[k] ?? [0, 0]
        return (
          <g key={`p${k}`}>
            <circle cx={x} cy={y} r={11} fill={TINTA} />
            <Txt x={x} y={k === 1 ? y - 22 : y + 40} size={22} fill={CINZA}>
              {nomes[k] ?? ''}
            </Txt>
          </g>
        )
      })}
      <Txt x={504} y={290} size={20} fill={CINZA} anchor="end">
        {txt(v, 'legenda', 'minutos em cada trecho')}
      </Txt>
    </>
  )
}

/** As figurinhas soltas e uma página vazia do álbum. */
const CORES_DAS_FIGURINHAS = [AMARELO, ROSA, VERDE_CLARO, AZUL_CLARO, PAPEL]

function Album({ v }: Readonly<{ v: Valores }>) {
  const espacos = entre(num(v, 'espacos', 6), 2, 9)
  const colunas = Math.ceil(espacos / 2)
  const w = Math.min(64, 180 / colunas)
  return (
    <>
      {CORES_DAS_FIGURINHAS.map((cor, i) => (
        <rect
          key={cor}
          x={54 + i * 10}
          y={62 + i * 18}
          width={110}
          height={130}
          rx={10}
          fill={cor}
          stroke={TINTA}
          strokeWidth={3}
          transform={`rotate(${i * 4 - 8} ${109 + i * 10} ${127 + i * 18})`}
        />
      ))}
      <Txt x={130} y={290} size={26}>
        {`${num(v, 'figurinhas', 50)} figurinhas`}
      </Txt>
      <rect
        x={292}
        y={40}
        width={206}
        height={216}
        rx={12}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      {contagem(espacos).map((i) => (
        <rect
          key={`e${i}`}
          x={395 - (colunas * (w + 8) - 8) / 2 + (i % colunas) * (w + 8)}
          y={62 + Math.floor(i / colunas) * 92}
          width={w}
          height={80}
          rx={8}
          fill="#f1f5f9"
          stroke={CINZA}
          strokeWidth={2.5}
          strokeDasharray="7 6"
        />
      ))}
      <Txt x={395} y={290} size={20} fill={CINZA}>
        {`uma página: ${espacos} espaços`}
      </Txt>
    </>
  )
}

/** A turma num retângulo e dois grupos em círculos que se cruzam; os números ficam na legenda. */
function Venn({ v }: Readonly<{ v: Valores }>) {
  const [a = 'cachorro', b = 'gato'] = lista<string>(v, 'nomes', ['cachorro', 'gato'])
  const [ta = 18, tb = 10] = lista<number>(v, 'totais', [18, 10])
  return (
    <>
      <rect
        x={20}
        y={14}
        width={480}
        height={214}
        rx={16}
        fill="#f8fafc"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <Txt x={36} y={46} size={22} fill={CINZA} anchor="start">
        {`turma: ${num(v, 'total', 30)}`}
      </Txt>
      <circle
        cx={210}
        cy={126}
        r={92}
        fill={AZUL_CLARO}
        fillOpacity={0.75}
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <circle
        cx={326}
        cy={126}
        r={92}
        fill="#fbcfe8"
        fillOpacity={0.75}
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <Txt x={170} y={134} size={24}>
        {a}
      </Txt>
      <Txt x={370} y={134} size={24}>
        {b}
      </Txt>
      <Txt x={466} y={210} size={40} fill={AZUL}>
        ?
      </Txt>
      <Txt x={260} y={270} size={22}>
        {`${a}: ${ta}   ·   ${b}: ${tb}   ·   os dois: ${num(v, 'ambos', 6)}`}
      </Txt>
    </>
  )
}

/** Um muro de tijolos iguais, nenhum pintado; a legenda diz as partes. */
function Muro({ v }: Readonly<{ v: Valores }>) {
  const C = entre(num(v, 'colunas', 10), 2, 10),
    L = entre(num(v, 'linhas', 4), 1, 5)
  const w = 440 / (C + 0.5),
    h = 40,
    yl = 36 + L * h
  return (
    <>
      {contagem(L).map((l) =>
        contagem(C).map((c) => (
          <rect
            key={`t${c}-${l}`}
            x={30 + c * w + (l % 2 ? w / 2 : 0)}
            y={36 + l * h}
            width={w - 4}
            height={h - 4}
            rx={4}
            fill="#f1d3b3"
            stroke={TINTA}
            strokeWidth={2.5}
          />
        )),
      )}
      <Txt x={260} y={yl + 38} size={24}>
        {`${C * L} tijolos`}
      </Txt>
      <rect
        x={112}
        y={yl + 58}
        width={22}
        height={22}
        rx={4}
        fill={AZUL}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={142} y={yl + 77} size={22} anchor="start">
        {txt(v, 'azul', '25% azul')}
      </Txt>
      <rect
        x={290}
        y={yl + 58}
        width={22}
        height={22}
        rx={4}
        fill={VERMELHO}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={320} y={yl + 77} size={22} anchor="start">
        {txt(v, 'vermelho', '10% vermelho')}
      </Txt>
    </>
  )
}

/** Balas embrulhadas, misturadas num pote, e a legenda com cada sabor. */
function Bala({ x, y, cor }: Readonly<{ x: number; y: number; cor: string }>) {
  return (
    <>
      <path
        d={`M${x - 30} ${y - 10} L${x - 16} ${y} L${x - 30} ${y + 10}Z M${x + 30} ${y - 10} L${x + 16} ${y} L${x + 30} ${y + 10}Z`}
        fill={cor}
        stroke={TINTA}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <ellipse cx={x} cy={y} rx={18} ry={13} fill={cor} stroke={TINTA} strokeWidth={2.5} />
    </>
  )
}

function Pote({ v }: Readonly<{ v: Valores }>) {
  const quantos = lista<number>(v, 'quantos', [6, 4, 3]).slice(0, 3)
  const nomes = lista<string>(v, 'nomes', ['morango', 'uva', 'limão'])
  const cores = lista<string>(v, 'cores', ['rosa', 'roxa', 'amarela']).map((c) => CORES[c] ?? AZUL)
  // As balas misturadas: uma de cada sabor por vez, enquanto houver.
  const ordem: number[] = []
  const resta = quantos.map((q) => entre(q, 0, 8))
  while (ordem.length < 18 && resta.some((q) => q > 0))
    resta.forEach((q, k) => {
      if (q > 0) {
        ordem.push(k)
        resta[k] = q - 1
      }
    })
  return (
    <>
      <path
        d="M70 40 H250 V62 Q284 80 284 130 V258 Q284 286 256 286 H64 Q36 286 36 258 V130 Q36 80 70 62Z"
        fill="#eef6ff"
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <rect
        x={62}
        y={24}
        width={196}
        height={26}
        rx={8}
        fill={CINZA}
        stroke={TINTA}
        strokeWidth={3}
      />
      {contagem(ordem.length).map((i) => (
        <Bala
          key={`b${i}`}
          x={84 + (i % 3) * 76 + (Math.floor(i / 3) % 2) * 12}
          y={262 - Math.floor(i / 3) * 34}
          cor={cores[ordem[i] ?? 0] ?? AZUL}
        />
      ))}
      {quantos.map((q, k) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: o sabor na sua linha da legenda
        <g key={`s${k}`}>
          <Bala x={322} y={92 + k * 64} cor={cores[k] ?? AZUL} />
          <Txt x={358} y={100 + k * 64} size={22} anchor="start">
            {`${q} de ${nomes[k] ?? ''}`}
          </Txt>
        </g>
      ))}
    </>
  )
}

/** O cadeado de senha com as rodinhas de números. */
function Cadeado({ v }: Readonly<{ v: Valores }>) {
  const numeros = lista<number | string>(v, 'numeros', [1, 2, 3, 4, 5]).slice(0, 5)
  const rodinhas = entre(num(v, 'rodinhas', 2), 1, 3)
  const passo = 30
  const x0 = 170 - ((rodinhas - 1) * 84) / 2
  return (
    <>
      <path
        d="M110 112 V74 Q110 22 170 22 Q230 22 230 74 V112"
        fill="none"
        stroke={CINZA}
        strokeWidth={18}
        strokeLinecap="round"
      />
      <rect
        x={40}
        y={104}
        width={260}
        height={188}
        rx={22}
        fill={AMARELO}
        stroke={TINTA}
        strokeWidth={4}
      />
      {contagem(rodinhas).map((r) => {
        const x = x0 + r * 84
        return (
          <g key={`r${r}`}>
            <rect
              x={x - 30}
              y={120}
              width={60}
              height={numeros.length * passo + 12}
              rx={10}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3}
            />
            {numeros.map((n, i) => (
              <Txt key={`n${n}`} x={x} y={146 + i * passo} size={24}>
                {n}
              </Txt>
            ))}
          </g>
        )
      })}
      <Pergunta x={326} y={110} w={180} h={120} size={26}>
        {txt(v, 'pergunta', 'senha: ? ?')}
      </Pergunta>
      <Txt x={416} y={272} size={20} fill={CINZA}>
        {txt(v, 'legenda', `${rodinhas} rodinhas`)}
      </Txt>
    </>
  )
}

/** As cartas dos algarismos de 0 a 9 e o que a pergunta pede. */
function Algarismos({ v }: Readonly<{ v: Valores }>) {
  const cartas = lista<number | string>(v, 'cartas', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 10)
  const passo = 500 / Math.max(1, cartas.length)
  return (
    <>
      {cartas.map((c, i) => (
        <g key={`c${c}`}>
          <rect
            x={10 + i * passo + 3}
            y={40}
            width={passo - 6}
            height={76}
            rx={8}
            fill={PAPEL}
            stroke={TINTA}
            strokeWidth={3}
          />
          <Txt x={10 + i * passo + passo / 2} y={92} size={36}>
            {c}
          </Txt>
        </g>
      ))}
      <Txt x={260} y={168} size={24} fill={CINZA}>
        {txt(v, 'legenda', 'os algarismos somam 10, sem repetir')}
      </Txt>
      <Pergunta x={100} y={196} w={320} h={80} size={28}>
        {txt(v, 'pergunta', 'o maior número: ?')}
      </Pergunta>
    </>
  )
}

/** A conta armada com figuras no lugar dos algarismos. */
function FiguraNaCasa({ x, y, forma }: Readonly<{ x: number; y: number; forma: string }>) {
  return (
    <>
      <rect
        x={x - 34}
        y={y - 34}
        width={68}
        height={68}
        rx={12}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
      />
      <g transform={`translate(${x} ${y}) scale(1.35)`}>{FORMAS[forma] ?? null}</g>
    </>
  )
}

function Conta({ v }: Readonly<{ v: Valores }>) {
  const a = txt(v, 'a', 'estrela'),
    b = txt(v, 'b', 'lua')
  const resultado = String(num(v, 'resultado', 132))
    .slice(-3)
    .split('')
  const casas = [190, 270, 350].slice(3 - resultado.length)
  return (
    <>
      <FiguraNaCasa x={270} y={60} forma={a} />
      <FiguraNaCasa x={350} y={60} forma={b} />
      <Txt x={110} y={162} size={56}>
        +
      </Txt>
      <FiguraNaCasa x={270} y={146} forma={b} />
      <FiguraNaCasa x={350} y={146} forma={a} />
      <path d="M90 200 H400" stroke={TINTA} strokeWidth={5} strokeLinecap="round" />
      {casas.map((x, i) => (
        <Txt key={`d${x}`} x={x} y={262} size={60}>
          {resultado[i] ?? ''}
        </Txt>
      ))}
      <Txt x={110} y={52} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'figura igual,')}
      </Txt>
      <Txt x={110} y={78} size={20} fill={CINZA}>
        algarismo igual
      </Txt>
    </>
  )
}

/** A linha do tempo de dois sinais que tocaram juntos no começo. */
function Sinais({ v }: Readonly<{ v: Valores }>) {
  const a = Math.max(1, num(v, 'a', 6)),
    b = Math.max(1, num(v, 'b', 8)),
    passo = Math.max(1, num(v, 'passo', 2)),
    ate = entre(num(v, 'ate', 16), passo, 20)
  const u = 336 / ate
  const marcas = contagem(Math.floor(ate / passo) + 1).map((i) => i * passo)
  return (
    <>
      <path d="M20 170 H392" stroke={TINTA} strokeWidth={4} />
      <path d="M452 170 H500" stroke={TINTA} strokeWidth={4} />
      {marcas.map((m) => (
        <g key={`t${m}`}>
          <path d={`M${34 + m * u} 158 V182`} stroke={TINTA} strokeWidth={3} />
          <Txt x={34 + m * u} y={210} size={22} fill={CINZA}>
            {m}
          </Txt>
        </g>
      ))}
      {contagem(ate + 1).map((m) => (
        <g key={`s${m}`}>
          {m % a === 0 ? (
            <circle cx={34 + m * u} cy={132} r={14} fill={AMARELO} stroke={TINTA} strokeWidth={3} />
          ) : null}
          {m % b === 0 ? (
            <rect
              x={34 + m * u - 14}
              y={80}
              width={28}
              height={28}
              rx={6}
              fill={AZUL}
              stroke={TINTA}
              strokeWidth={3}
            />
          ) : null}
        </g>
      ))}
      <Txt x={422} y={180} size={44} fill={CINZA}>
        …
      </Txt>
      <Txt x={480} y={140} size={44} fill={AZUL}>
        ?
      </Txt>
      <Txt x={20} y={248} size={20} fill={CINZA} anchor="start">
        {txt(v, 'legenda', 'minutos depois das 9h')}
      </Txt>
      <circle cx={250} cy={276} r={12} fill={AMARELO} stroke={TINTA} strokeWidth={3} />
      <Txt x={270} y={284} size={22} fill={CINZA} anchor="start">
        {txt(v, 'nomeA', 'sino')}
      </Txt>
      <rect
        x={352}
        y={264}
        width={24}
        height={24}
        rx={5}
        fill={AZUL}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={386} y={284} size={22} fill={CINZA} anchor="start">
        {txt(v, 'nomeB', 'buzina')}
      </Txt>
    </>
  )
}

/** Três caixas em barras: cada linha tem as suas partes iguais, e a chave junta as três. */
function Caixas({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', ['menor', 'do meio', 'maior']).slice(0, 3)
  const partes = lista<number>(v, 'partes', [1, 2, 4])
  return (
    <>
      {nomes.map((nome, k) => {
        const y = 30 + k * 86,
          n = entre(partes[k] ?? 1, 1, 4)
        return (
          <g key={nome}>
            <Txt x={116} y={y + 42} size={24} anchor="end">
              {nome}
            </Txt>
            {contagem(n).map((i) => (
              <rect
                key={`b${i}`}
                x={130 + i * 62}
                y={y}
                width={56}
                height={62}
                rx={9}
                fill={AZUL_CLARO}
                stroke={TINTA}
                strokeWidth={3.5}
              />
            ))}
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
      <Txt x={474} y={162} size={46}>
        {num(v, 'total', 42)}
      </Txt>
      <Txt x={474} y={192} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'juntas')}
      </Txt>
    </>
  )
}

/** A planificação de um cubo numa malha, com um número em cada face. */
function Planificacao({ v }: Readonly<{ v: Valores }>) {
  const casas = lista<readonly number[]>(v, 'casas', [
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [2, 2],
    [3, 2],
  ]).slice(0, 6)
  const numeros = lista<number | string>(v, 'numeros', [1, 2, 3, 4, 5, 6])
  const u = 64
  const colunas = Math.max(1, ...casas.map(([c = 0]) => c + 1)),
    linhas = Math.max(1, ...casas.map(([, l = 0]) => l + 1))
  const x0 = 260 - (colunas * u) / 2,
    y0 = 128 - (linhas * u) / 2
  return (
    <>
      {casas.map(([c = 0, l = 0], i) => (
        <g key={`f${c}-${l}`}>
          <rect
            x={x0 + c * u}
            y={y0 + l * u}
            width={u}
            height={u}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={3.5}
          />
          <Txt x={x0 + c * u + u / 2} y={y0 + l * u + u / 2 + 13} size={36}>
            {numeros[i] ?? ''}
          </Txt>
        </g>
      ))}
      <Txt x={260} y={284} size={22} fill={CINZA}>
        {txt(v, 'legenda', 'dobre nas linhas e feche o cubo')}
      </Txt>
    </>
  )
}

/** Uma roleta dividida em partes iguais, com o ponteiro em cima. */
function Roleta({
  cx,
  numeros,
  nome,
}: Readonly<{ cx: number; numeros: readonly number[]; nome: string }>) {
  const cy = 150,
    r = 100,
    n = Math.max(1, numeros.length)
  const cores = [AZUL_CLARO, AMARELO, '#fbcfe8', VERDE_CLARO]
  const ponto = (k: number, raio: number) => {
    const a = ((k * 360) / n - 90) * (Math.PI / 180)
    return [cx + raio * Math.cos(a), cy + raio * Math.sin(a)] as const
  }
  return (
    <>
      {contagem(n).map((k) => {
        const [x1, y1] = ponto(k, r),
          [x2, y2] = ponto(k + 1, r),
          [tx, ty] = ponto(k + 0.5, r * 0.58)
        return (
          <g key={`p${k}`}>
            <path
              d={`M${cx} ${cy} L${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}Z`}
              fill={cores[k % cores.length]}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={tx} y={ty + 12} size={34}>
              {numeros[k] ?? ''}
            </Txt>
          </g>
        )
      })}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={TINTA} strokeWidth={4} />
      <path
        d={`M${cx} ${cy - r + 6} L${cx - 13} ${cy - r - 24} H${cx + 13}Z`}
        fill={VERMELHO}
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Txt x={cx} y={288} size={22} fill={CINZA}>
        {nome}
      </Txt>
    </>
  )
}

function Roletas({ v }: Readonly<{ v: Valores }>) {
  const [primeira = [1, 2, 3], segunda = [1, 2]] = lista<readonly number[]>(v, 'roletas', [
    [1, 2, 3],
    [1, 2],
  ])
  return (
    <>
      <Roleta cx={140} numeros={primeira} nome="roleta 1" />
      <Roleta cx={380} numeros={segunda} nome="roleta 2" />
    </>
  )
}

/** Os desenhos da prova do Construtor (canguru-p), numa área de 520 × 300. */
export const DESENHOS_CONSTRUTOR_CANGURU_P: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'cop-notas': Notas,
  'cop-regua': ReguaQuebrada,
  'cop-relogio': Relogio,
  'cop-ciclo': Ciclo,
  'cop-colunas': Colunas,
  'cop-espelho': Espelho,
  'cop-pizza': Pizza,
  'cop-retangulos': Retangulos,
  'cop-mapa': Mapa,
  'cop-album': Album,
  'cop-venn': Venn,
  'cop-muro': Muro,
  'cop-pote': Pote,
  'cop-cadeado': Cadeado,
  'cop-algarismos': Algarismos,
  'cop-conta': Conta,
  'cop-sinais': Sinais,
  'cop-caixas': Caixas,
  'cop-planificacao': Planificacao,
  'cop-roletas': Roletas,
}
