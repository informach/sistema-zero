import type { ReactNode } from 'react'
import { AZUL, AZUL_CLARO, CINZA, lista, num, TINTA, Txt, txt, type Valores } from './formas'

/** 0, 1, …, n − 1: as posições de peças iguais (a chave é a posição, que não muda). */
const contagem = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const entre = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

const AMARELO = '#ffc02e'
const VERDE = '#16a34a'
const VERMELHO = '#ef4444'
const PAPEL = '#fde7c4'
const GRADE = '#d6deea'

const CORES: Readonly<Record<string, string>> = {
  azul: AZUL,
  vermelha: VERMELHO,
  verde: VERDE,
  amarela: '#facc15',
  roxa: '#8b5cf6',
  laranja: '#f97316',
}
const cor = (nome: string | undefined) => CORES[nome ?? ''] ?? '#e2e8f0'

/** O ponto do círculo de centro (cx, cy) e raio r no ângulo a (graus, 0 = para cima). */
const noCirculo = (cx: number, cy: number, r: number, a: number) =>
  [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)] as const
const p = (n: number) => Number(n.toFixed(1))

/** Uma fatia (de a0 a a1 graus) de um círculo, ou de um anel quando `dentro` > 0. */
function fatia(cx: number, cy: number, r: number, a0: number, a1: number, dentro = 0) {
  const [x0, y0] = noCirculo(cx, cy, r, a0)
  const [x1, y1] = noCirculo(cx, cy, r, a1)
  const grande = a1 - a0 > 180 ? 1 : 0
  if (!dentro) return `M${cx} ${cy} L${p(x0)} ${p(y0)} A${r} ${r} 0 ${grande} 1 ${p(x1)} ${p(y1)}Z`
  const [x2, y2] = noCirculo(cx, cy, dentro, a1)
  const [x3, y3] = noCirculo(cx, cy, dentro, a0)
  return `M${p(x0)} ${p(y0)} A${r} ${r} 0 ${grande} 1 ${p(x1)} ${p(y1)} L${p(x2)} ${p(y2)} A${dentro} ${dentro} 0 ${grande} 0 ${p(x3)} ${p(y3)}Z`
}

/**
 * Os desenhos que só o Canguru E adaptado do Construtor usa, todos numa área de 520 × 300. Os
 * parâmetros vêm do conteúdo; nenhum desenho mostra a resposta.
 */

/** Grupos de moedas iguais, com o valor em centavos em cada moeda. */
function Moedas({ v }: Readonly<{ v: Valores }>) {
  const moedas = lista<number>(v, 'moedas', [50, 25, 10]).slice(0, 3)
  const quantas = lista<number>(v, 'quantas', [3, 4, 2])
  const largura = 500 / Math.max(1, moedas.length)
  return (
    <>
      {contagem(moedas.length).map((g) => {
        const valor = moedas[g] ?? 0,
          n = entre(quantas[g] ?? 0, 0, 6),
          cx = 10 + largura * (g + 0.5)
        return (
          <g key={`g${g}`}>
            {contagem(n).map((k) => {
              const x = cx + (k % 2 ? 32 : -32) * (n > 1 ? 1 : 0),
                y = 50 + Math.floor(k / 2) * 66
              return (
                <g key={`m${k}`}>
                  <circle
                    cx={x}
                    cy={y}
                    r={30}
                    fill={valor >= 50 ? '#d6dbe4' : '#facc15'}
                    stroke={TINTA}
                    strokeWidth={3}
                  />
                  <circle cx={x} cy={y} r={23} fill="none" stroke={TINTA} strokeWidth={1.5} />
                  <Txt x={x} y={y + 9} size={24}>
                    {valor}
                  </Txt>
                </g>
              )
            })}
            <Txt x={cx} y={236} size={22}>
              {`${n} ${n === 1 ? 'moeda' : 'moedas'}`}
            </Txt>
            <Txt x={cx} y={260} size={19} fill={CINZA}>
              {`de ${valor} centavos`}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={290} size={19} fill={CINZA}>
        {txt(v, 'legenda', '100 centavos fazem 1 real')}
      </Txt>
    </>
  )
}

/** Dois murais do mesmo tamanho divididos em partes iguais (colunas × linhas), com as pintadas. */
function Murais({ v }: Readonly<{ v: Valores }>) {
  const grades = lista<readonly number[]>(v, 'grades', [
    [5, 2],
    [5, 1],
  ]).slice(0, 2)
  const pintadas = lista<number>(v, 'pintadas', [4, 0])
  const nomes = lista<string>(v, 'nomes', ['Ana', 'Caio'])
  const w = 210,
    h = 130,
    y0 = 56
  return (
    <>
      {contagem(grades.length).map((m) => {
        const [colunas = 1, linhas = 1] = grades[m] ?? []
        const C = entre(colunas, 1, 8),
          L = entre(linhas, 1, 4)
        const x0 = 30 + m * 250,
          cw = w / C,
          ch = h / L
        const n = entre(pintadas[m] ?? 0, 0, C * L)
        return (
          <g key={`m${m}`}>
            {contagem(L).map((r) =>
              contagem(C).map((c) => (
                <rect
                  key={`p${r}-${c}`}
                  x={x0 + c * cw}
                  y={y0 + r * ch}
                  width={cw}
                  height={ch}
                  fill={r * C + c < n ? AMARELO : '#fff'}
                  stroke={TINTA}
                  strokeWidth={3}
                />
              )),
            )}
            <rect x={x0} y={y0} width={w} height={h} fill="none" stroke={TINTA} strokeWidth={5} />
            <Txt x={x0 + w / 2} y={y0 + h + 40} size={23}>
              {`${nomes[m] ?? ''}: ${C * L} partes`}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={286} size={19} fill={CINZA}>
        {txt(v, 'legenda', 'amarelo: parte já pintada')}
      </Txt>
    </>
  )
}

/** Um tanque com as marcas de 25 em 25% e a água até a marca dada. */
function Tanque({ v }: Readonly<{ v: Valores }>) {
  const porcento = entre(num(v, 'porcento', 75), 0, 100)
  const x = 150,
    w = 170,
    topo = 40,
    h = 220
  const yAgua = topo + h - (porcento * h) / 100
  return (
    <>
      <rect x={x} y={yAgua} width={w} height={topo + h - yAgua} fill="#7cc4fa" />
      <path
        d={`M${x} ${yAgua} q${w / 4} -8 ${w / 2} 0 t${w / 2} 0`}
        fill="none"
        stroke="#1d6fd1"
        strokeWidth={3}
      />
      {[25, 50, 75, 100].map((m) => {
        const y = topo + h - (m * h) / 100
        return (
          <g key={`m${m}`}>
            <path d={`M${x} ${y} H${x + w}`} stroke={CINZA} strokeWidth={2} strokeDasharray="6 6" />
            <path d={`M${x + w} ${y} H${x + w + 14}`} stroke={TINTA} strokeWidth={3} />
            <Txt x={x + w + 20} y={y + 8} size={22} anchor="start">
              {`${m}%`}
            </Txt>
          </g>
        )
      })}
      <path
        d={`M${x} ${topo} V${topo + h} H${x + w} V${topo}`}
        fill="none"
        stroke={TINTA}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <Txt x={70} y={130} size={22} fill={CINZA}>
        cheio:
      </Txt>
      <Txt x={70} y={162} size={26}>
        {txt(v, 'cheio', '60 litros')}
      </Txt>
      <Txt x={260} y={292} size={20} fill={CINZA}>
        {txt(v, 'legenda', `a água chega à marca de ${porcento}%`)}
      </Txt>
    </>
  )
}

/** O plano com malha e eixos nomeados (só números positivos) e um barco num ponto. */
function Plano({ v }: Readonly<{ v: Valores }>) {
  const [ac = 7, al = 5] = lista<number>(v, 'ate', [7, 5])
  const colunas = entre(ac, 2, 9),
    linhas = entre(al, 2, 6)
  const s = Math.min(44, 300 / colunas, 190 / linhas)
  const x0 = 64,
    y0 = 236
  const [px = 0, py = 0] = lista<number>(v, 'ponto', [2, 3])
  const bx = x0 + px * s,
    by = y0 - py * s
  return (
    <>
      {contagem(colunas + 1).map((i) => (
        <g key={`x${i}`}>
          <path d={`M${x0 + i * s} ${y0} V${y0 - linhas * s}`} stroke={GRADE} strokeWidth={2} />
          <Txt x={x0 + i * s} y={y0 + 24} size={18} fill={CINZA}>
            {i}
          </Txt>
        </g>
      ))}
      {contagem(linhas + 1).map((j) => (
        <g key={`y${j}`}>
          <path d={`M${x0} ${y0 - j * s} H${x0 + colunas * s}`} stroke={GRADE} strokeWidth={2} />
          <Txt x={x0 - 12} y={y0 - j * s + 6} size={18} fill={CINZA} anchor="end">
            {j}
          </Txt>
        </g>
      ))}
      <path
        d={`M${x0} ${y0 - linhas * s - 10} V${y0} H${x0 + colunas * s + 14}`}
        fill="none"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <Txt x={x0 + (colunas * s) / 2} y={y0 + 54} size={19}>
        primeiro número: para a direita →
      </Txt>
      <Txt x={x0 - 40} y={y0 - linhas * s - 18} size={19} anchor="start">
        segundo número: para cima ↑
      </Txt>
      <path
        d={`M${bx - 20} ${by - 4} H${bx + 20} L${bx + 12} ${by + 10} H${bx - 12}Z`}
        fill="#c2410c"
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path d={`M${bx} ${by - 4} V${by - 30}`} stroke={TINTA} strokeWidth={2.5} />
      <path
        d={`M${bx + 2} ${by - 28} L${bx + 18} ${by - 10} H${bx + 2}Z`}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={2}
      />
      <circle cx={bx} cy={by} r={4} fill={TINTA} />
      <Txt x={x0 + colunas * s + 30} y={120} size={22} anchor="start">
        {txt(v, 'nome', 'barco')}
      </Txt>
      <Txt x={x0 + colunas * s + 30} y={150} size={22} anchor="start">
        {`em (${px}, ${py})`}
      </Txt>
    </>
  )
}

/** Os cantos das figuras, em casas da malha de pontos (o desenho fica preso aos pontos). */
const POLIGONOS: Readonly<Record<string, readonly (readonly [number, number])[]>> = {
  quadrado: [
    [0, 3],
    [3, 3],
    [3, 6],
    [0, 6],
  ],
  retangulo: [
    [0, 4],
    [4, 4],
    [4, 6],
    [0, 6],
  ],
  triangulo: [
    [0, 2],
    [0, 6],
    [3, 6],
  ],
  trapezio: [
    [0, 2],
    [2, 2],
    [4, 6],
    [0, 6],
  ],
  losango: [
    [2, 0],
    [4, 3],
    [2, 6],
    [0, 3],
  ],
}
const NOMES_DOS_POLIGONOS: Readonly<Record<string, string>> = {
  quadrado: 'quadrado',
  retangulo: 'retângulo',
  triangulo: 'triângulo',
  trapezio: 'trapézio',
  losango: 'losango',
}
const CORES_DOS_POLIGONOS = [AZUL_CLARO, '#bfe3cf', PAPEL, '#f9c6dc', '#ddd3fb']

/** Figuras desenhadas sobre a malha de pontos, lado a lado, sem marcar os cantos. */
function Poligonos({ v }: Readonly<{ v: Valores }>) {
  const figuras = lista<string>(v, 'figuras', Object.keys(POLIGONOS))
    .filter((f) => f in POLIGONOS)
    .slice(0, 5)
  const u = 20,
    gx = 20,
    gy = 40
  return (
    <>
      {contagem(25).map((i) =>
        contagem(9).map((j) => (
          <circle key={`p${i}-${j}`} cx={gx + i * u} cy={gy + j * u} r={2.2} fill="#b8c4d6" />
        )),
      )}
      {contagem(figuras.length).map((k) => {
        const nome = figuras[k] ?? 'quadrado'
        const cantos = POLIGONOS[nome] ?? []
        const largura = Math.max(...cantos.map(([x]) => x))
        const ox = gx + (k * 5 + Math.floor((4 - largura) / 2)) * u
        const d = cantos.map(([x, y], i) => `${i ? 'L' : 'M'}${ox + x * u} ${gy + (y + 1) * u}`)
        return (
          <g key={`f${k}`}>
            <path
              d={`${d.join(' ')}Z`}
              fill={CORES_DOS_POLIGONOS[k % CORES_DOS_POLIGONOS.length]}
              stroke={TINTA}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            <Txt x={gx + k * 5 * u + 2 * u} y={234} size={19} fill={CINZA}>
              {NOMES_DOS_POLIGONOS[nome]}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={284} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'figuras desenhadas na malha de pontos')}
      </Txt>
    </>
  )
}

/** Uma foto com uma paisagem simples, de largura w e altura h, com o canto em (x, y). */
function Foto({ x, y, w, h }: Readonly<{ x: number; y: number; w: number; h: number }>) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="#dbeafe" stroke={TINTA} strokeWidth={3.5} />
      <circle cx={x + w * 0.72} cy={y + h * 0.28} r={w * 0.13} fill={AMARELO} />
      <path
        d={`M${x} ${y + h} L${x + w * 0.38} ${y + h * 0.5} L${x + w * 0.62} ${y + h * 0.75} L${x + w * 0.8} ${y + h * 0.6} L${x + w} ${y + h * 0.82} V${y + h}Z`}
        fill="#4ade80"
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </>
  )
}

/** A foto antes e depois da ampliação, com as medidas conhecidas e o lado perguntado. */
function Fotos({ v }: Readonly<{ v: Valores }>) {
  const [largura = 10, altura = 15] = lista<number>(v, 'antes', [10, 15])
  const depois = num(v, 'depois', 20)
  const unidade = txt(v, 'unidade', 'cm')
  const escala = Math.min(6, 92 / Math.max(largura, altura))
  const w1 = largura * escala,
    h1 = altura * escala,
    w2 = w1 * (depois / Math.max(1, largura)),
    h2 = h1 * (depois / Math.max(1, largura))
  const f = Math.min(1, 200 / h2, 200 / w2)
  const x1 = 40,
    y1 = 230 - h1,
    x2 = 290,
    y2 = 230 - h2 * f
  return (
    <>
      <Foto x={x1} y={y1} w={w1} h={h1} />
      <Txt x={x1 + w1 / 2} y={256} size={22}>
        {`${largura} ${unidade}`}
      </Txt>
      <Txt x={x1 + w1 + 10} y={y1 + h1 / 2 + 8} size={22} anchor="start">
        {`${altura} ${unidade}`}
      </Txt>
      <path d="M180 150 H260" stroke={CINZA} strokeWidth={4} />
      <path d="M250 140 L262 150 L250 160" fill="none" stroke={CINZA} strokeWidth={4} />
      <Txt x={220} y={130} size={19} fill={CINZA}>
        ampliada
      </Txt>
      <Foto x={x2} y={y2} w={w2 * f} h={h2 * f} />
      <Txt x={x2 + (w2 * f) / 2} y={256} size={22}>
        {`${depois} ${unidade}`}
      </Txt>
      <Txt x={x2 + w2 * f + 12} y={y2 + (h2 * f) / 2 + 12} size={34} fill={AZUL} anchor="start">
        ?
      </Txt>
      <Txt x={260} y={292} size={19} fill={CINZA}>
        {txt(v, 'legenda', 'a foto foi ampliada sem deformar')}
      </Txt>
    </>
  )
}

/** As etiquetas dos produtos e a nota usada para pagar. */
function Compras({ v }: Readonly<{ v: Valores }>) {
  const itens = lista<string>(v, 'itens', ['caderno', 'caneta']).slice(0, 3)
  const precos = lista<string>(v, 'precos', ['R$ 12,50', 'R$ 2,85'])
  return (
    <>
      {contagem(itens.length).map((k) => {
        const y = 24 + k * 92
        return (
          <g key={`e${k}`}>
            <path
              d={`M24 ${y} H230 L268 ${y + 38} L230 ${y + 76} H24Z`}
              fill="#fff7d6"
              stroke={TINTA}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            <circle cx={240} cy={y + 38} r={8} fill="#fff" stroke={TINTA} strokeWidth={2.5} />
            <Txt x={42} y={y + 30} size={20} fill={CINZA} anchor="start">
              {itens[k]}
            </Txt>
            <Txt x={42} y={y + 62} size={30} anchor="start">
              {precos[k] ?? ''}
            </Txt>
          </g>
        )
      })}
      <rect
        x={300}
        y={70}
        width={200}
        height={104}
        rx={10}
        fill="#bfe3cf"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <rect
        x={312}
        y={82}
        width={176}
        height={80}
        rx={6}
        fill="none"
        stroke="#0b7a54"
        strokeWidth={2}
      />
      <Txt x={400} y={136} size={32}>
        {txt(v, 'nota', 'R$ 20,00')}
      </Txt>
      <Txt x={400} y={206} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'pagou com esta nota')}
      </Txt>
    </>
  )
}

/** Uma torneira com o bico em (x, y), pingando para baixo. */
function Torneira({ x, y }: Readonly<{ x: number; y: number }>) {
  return (
    <>
      <path
        d={`M${x - 46} ${y - 30} H${x + 6} Q${x + 14} ${y - 30} ${x + 14} ${y - 20} V${y} H${x - 6} V${y - 18} H${x - 46}Z`}
        fill="#94a3b8"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d={`M${x - 22} ${y - 30} V${y - 42} M${x - 32} ${y - 42} H${x - 12}`}
        stroke={TINTA}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d={`M${x + 4} ${y + 4} V${y + 40}`}
        stroke="#3b9cf0"
        strokeWidth={6}
        strokeLinecap="round"
      />
    </>
  )
}

/** Um balde visto de frente, com a boca centrada em x e a altura y. */
function Balde({ x, y, texto }: Readonly<{ x: number; y: number; texto: string }>) {
  return (
    <>
      <path
        d={`M${x - 50} ${y} H${x + 50} L${x + 40} ${y + 90} H${x - 40}Z`}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <Txt x={x} y={y + 56} size={texto.length > 4 ? 19 : 34} fill={texto === '?' ? AZUL : TINTA}>
        {texto}
      </Txt>
    </>
  )
}

/** À esquerda, uma torneira e o que ela enche; à direita, as torneiras juntas e a pergunta. */
function Torneiras({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'torneiras', 2), 1, 3)
  return (
    <>
      <Torneira x={120} y={70} />
      <Balde x={124} y={118} texto={txt(v, 'litros', '12 litros')} />
      <Txt x={124} y={242} size={22}>
        1 torneira
      </Txt>
      <Txt x={124} y={272} size={22} fill={CINZA}>
        {txt(v, 'tempo', 'em 3 minutos')}
      </Txt>
      <path d="M258 30 V270" stroke={GRADE} strokeWidth={3} strokeDasharray="8 8" />
      {contagem(n).map((k) => (
        <Torneira key={`t${k}`} x={390 + (k - (n - 1) / 2) * 76} y={70} />
      ))}
      <Balde x={394} y={118} texto="?" />
      <Txt x={394} y={242} size={22}>
        {`${n} torneiras juntas`}
      </Txt>
      <Txt x={394} y={272} size={22} fill={AZUL}>
        {txt(v, 'pergunta', 'em 5 minutos')}
      </Txt>
    </>
  )
}

/** Onde fica o ponto de interrogação: só no conjunto da esquerda, no meio ou só no da direita. */
const X_DA_PERGUNTA: Readonly<Record<string, number>> = { esquerda: 150, meio: 260, direita: 370 }

/** Dois conjuntos dentro de um grupo: o total, cada conjunto, quem fica de fora e a região perguntada. */
function Venn({ v }: Readonly<{ v: Valores }>) {
  const xPergunta = X_DA_PERGUNTA[txt(v, 'pergunta', 'meio')] ?? 260
  return (
    <>
      <rect
        x={14}
        y={46}
        width={492}
        height={238}
        rx={16}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
      />
      <circle
        cx={205}
        cy={165}
        r={102}
        fill={AZUL}
        fillOpacity={0.16}
        stroke={AZUL}
        strokeWidth={4}
      />
      <circle
        cx={315}
        cy={165}
        r={102}
        fill={VERDE}
        fillOpacity={0.2}
        stroke="#0b7a54"
        strokeWidth={4}
      />
      <Txt x={150} y={34} size={22} fill="#1343b8">
        {txt(v, 'esquerda', 'cachorro: 18')}
      </Txt>
      <Txt x={372} y={34} size={22} fill="#0b7a54">
        {txt(v, 'direita', 'gato: 14')}
      </Txt>
      <Txt x={xPergunta} y={178} size={44} fill={AZUL}>
        ?
      </Txt>
      <Txt x={xPergunta} y={204} size={16} fill={CINZA}>
        {txt(v, 'rotulo', 'os dois')}
      </Txt>
      <Txt x={28} y={76} size={20} anchor="start">
        {txt(v, 'total', '30 alunos')}
      </Txt>
      <Txt x={494} y={272} size={20} anchor="end">
        {txt(v, 'fora', 'nenhum: 5')}
      </Txt>
    </>
  )
}

/** A palavra escrita sem parar, com a posição de cada letra; depois, a pergunta. */
function Palavra({ v }: Readonly<{ v: Valores }>) {
  const palavra = [...txt(v, 'palavra', 'CANGURU')].slice(0, 9)
  const repete = entre(num(v, 'repete', 2), 1, 3)
  const n = Math.min(15, palavra.length * repete)
  const w = Math.min(34, 470 / n)
  const x0 = 260 - (n * w) / 2
  return (
    <>
      {contagem(n).map((i) => {
        const x = x0 + i * w
        return (
          <g key={`l${i}`}>
            <rect
              x={x + 1}
              y={50}
              width={w - 2}
              height={50}
              rx={6}
              fill={Math.floor(i / palavra.length) % 2 ? AMARELO : AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={2.5}
            />
            <Txt x={x + w / 2} y={85} size={26}>
              {palavra[i % palavra.length]}
            </Txt>
            <Txt x={x + w / 2} y={124} size={15} fill={CINZA}>
              {i + 1}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={168} size={40} fill={CINZA}>
        …
      </Txt>
      <rect
        x={110}
        y={196}
        width={300}
        height={78}
        rx={16}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={260} y={246} size={28} fill={AZUL}>
        {txt(v, 'pergunta', 'a 100ª letra: ?')}
      </Txt>
    </>
  )
}

/** Um quadro de dupla entrada vazio, com o nome das linhas e das colunas. */
function Quadro({ v }: Readonly<{ v: Valores }>) {
  const linhas = lista<string>(v, 'linhas', ['0', '1', '2', '3']).slice(0, 5)
  const colunas = lista<string>(v, 'colunas', ['0', '1', '2', '3']).slice(0, 6)
  const s = Math.min(46, 200 / (linhas.length + 1), 300 / (colunas.length + 1))
  const x0 = 260 - ((colunas.length + 1) * s) / 2 + 20,
    y0 = 50
  const meioY = y0 + s + (linhas.length * s) / 2
  const celula = (x: number, y: number, fill: string) => (
    <rect x={x} y={y} width={s} height={s} fill={fill} stroke={TINTA} strokeWidth={2.5} />
  )
  return (
    <>
      <Txt x={x0 + s + (colunas.length * s) / 2} y={y0 - 14} size={21} fill="#0b7a54">
        {txt(v, 'rotuloColunas', 'gols do Verde')}
      </Txt>
      <g transform={`rotate(-90 ${x0 - 16} ${meioY})`}>
        <Txt x={x0 - 16} y={meioY} size={21} fill="#1343b8">
          {txt(v, 'rotuloLinhas', 'gols do Azul')}
        </Txt>
      </g>
      {celula(x0, y0, '#f1f5f9')}
      {contagem(colunas.length).map((c) => (
        <g key={`c${c}`}>
          {celula(x0 + (c + 1) * s, y0, '#bfe3cf')}
          <Txt x={x0 + (c + 1.5) * s} y={y0 + s / 2 + 9} size={24}>
            {colunas[c]}
          </Txt>
        </g>
      ))}
      {contagem(linhas.length).map((l) => (
        <g key={`l${l}`}>
          {celula(x0, y0 + (l + 1) * s, AZUL_CLARO)}
          <Txt x={x0 + s / 2} y={y0 + (l + 1.5) * s + 9} size={24}>
            {linhas[l]}
          </Txt>
          {contagem(colunas.length).map((c) => (
            <g key={`v${l}-${c}`}>{celula(x0 + (c + 1) * s, y0 + (l + 1) * s, '#fff')}</g>
          ))}
        </g>
      ))}
      <Txt x={260} y={290} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'cada casa do quadro é um placar')}
      </Txt>
    </>
  )
}

/** Um ônibus pequeno visto de lado, com o canto de baixo à esquerda em (x, y). */
function Onibus({ x, y }: Readonly<{ x: number; y: number }>) {
  return (
    <>
      <rect
        x={x}
        y={y - 30}
        width={56}
        height={26}
        rx={6}
        fill={AMARELO}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      {[6, 22, 38].map((dx) => (
        <rect
          key={`j${dx}`}
          x={x + dx}
          y={y - 25}
          width={12}
          height={9}
          fill="#cfe7ff"
          stroke={TINTA}
          strokeWidth={1.5}
        />
      ))}
      <circle cx={x + 14} cy={y - 2} r={6} fill={TINTA} />
      <circle cx={x + 42} cy={y - 2} r={6} fill={TINTA} />
    </>
  )
}

/** Os ônibus em ordem: só o horário do 1º; entre um e outro, o intervalo. */
function Horarios({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'quantos', 5), 2, 6)
  const w = Math.min(84, (480 - (n - 1) * 16) / n)
  const x0 = 260 - (n * w + (n - 1) * 16) / 2
  const intervalo = txt(v, 'intervalo', '+25 min')
  return (
    <>
      {contagem(n).map((k) => {
        const x = x0 + k * (w + 16)
        return (
          <g key={`o${k}`}>
            {k > 0 && (
              <>
                <path
                  d={`M${x - 16 - w / 2 + 10} 108 Q${x - 8} 56 ${x + w / 2 - 10} 108`}
                  fill="none"
                  stroke={CINZA}
                  strokeWidth={3}
                />
                <path
                  d={`M${x + w / 2 - 20} 100 L${x + w / 2 - 10} 110 L${x + w / 2 - 6} 97`}
                  fill="none"
                  stroke={CINZA}
                  strokeWidth={3}
                />
                <Txt x={x - 8} y={64} size={16} fill={CINZA}>
                  {intervalo}
                </Txt>
              </>
            )}
            <rect
              x={x}
              y={116}
              width={w}
              height={128}
              rx={12}
              fill="#fff"
              stroke={k ? AZUL : TINTA}
              strokeWidth={3.5}
              strokeDasharray={k ? '9 7' : undefined}
            />
            <Onibus x={x + w / 2 - 28} y={164} />
            <Txt x={x + w / 2} y={192} size={18} fill={CINZA}>
              {`${k + 1}º`}
            </Txt>
            <Txt x={x + w / 2} y={228} size={k ? 30 : 24} fill={k ? AZUL : TINTA}>
              {k ? '?' : txt(v, 'primeiro', '6h40')}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={284} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'um ônibus a cada 25 minutos')}
      </Txt>
    </>
  )
}

/** O terreno quadriculado de metro em metro e o rolo de cerca, sem nenhuma horta desenhada. */
function Cerca({ v }: Readonly<{ v: Valores }>) {
  const s = 26,
    x0 = 24,
    y0 = 50,
    C = 12,
    L = 7
  return (
    <>
      <rect x={x0} y={y0} width={C * s} height={L * s} fill="#ecfccb" />
      {contagem(C + 1).map((i) => (
        <path
          key={`x${i}`}
          d={`M${x0 + i * s} ${y0} V${y0 + L * s}`}
          stroke="#a3c78a"
          strokeWidth={1.5}
        />
      ))}
      {contagem(L + 1).map((j) => (
        <path
          key={`y${j}`}
          d={`M${x0} ${y0 + j * s} H${x0 + C * s}`}
          stroke="#a3c78a"
          strokeWidth={1.5}
        />
      ))}
      <rect x={x0} y={y0} width={C * s} height={L * s} fill="none" stroke={TINTA} strokeWidth={3} />
      <Txt x={x0 + (C * s) / 2} y={36} size={20} fill={CINZA}>
        o terreno, de metro em metro
      </Txt>
      <circle cx={430} cy={130} r={46} fill="#e8c597" stroke={TINTA} strokeWidth={3.5} />
      <circle cx={430} cy={130} r={30} fill="none" stroke="#8a5a1f" strokeWidth={2.5} />
      <circle cx={430} cy={130} r={14} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <path
        d="M470 152 L506 196"
        stroke="#8a5a1f"
        strokeWidth={5}
        strokeLinecap="round"
        strokeDasharray="10 6"
      />
      <Txt x={430} y={222} size={24}>
        {`${num(v, 'cerca', 18)} m de cerca`}
      </Txt>
      <Txt x={260} y={286} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'cada quadradinho tem 1 m de lado')}
      </Txt>
    </>
  )
}

/** A roleta com partes iguais pintadas e a seta no centro. */
function Roleta({ v }: Readonly<{ v: Valores }>) {
  const partes = lista<string>(v, 'partes', [
    'azul',
    'amarela',
    'azul',
    'verde',
    'vermelha',
    'azul',
    'amarela',
    'verde',
  ]).slice(0, 12)
  const n = Math.max(2, partes.length)
  const cx = 190,
    cy = 150
  return (
    <>
      {contagem(n).map((k) => (
        <path
          key={`p${k}`}
          d={fatia(cx, cy, 118, (k * 360) / n, ((k + 1) * 360) / n)}
          fill={cor(partes[k])}
          stroke={TINTA}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      ))}
      <circle cx={cx} cy={cy} r={118} fill="none" stroke={TINTA} strokeWidth={5} />
      <path
        d={`M${cx - 10} ${cy + 14} L${cx + 46} ${cy - 62} L${cx + 14} ${cy + 8}Z`}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <circle cx={cx} cy={cy} r={12} fill={TINTA} />
      <Txt x={420} y={136} size={24}>
        {`${n} partes`}
      </Txt>
      <Txt x={420} y={166} size={24}>
        iguais
      </Txt>
      <Txt x={420} y={212} size={19} fill={CINZA}>
        {txt(v, 'legenda', 'gira uma vez')}
      </Txt>
    </>
  )
}

/** Uma criança com um balão de fala (até 4 linhas). */
function Balao({ v }: Readonly<{ v: Valores }>) {
  const linhas = lista<string>(v, 'linhas', [
    'Todo número que',
    'termina em 4 é',
    'múltiplo de 4!',
  ]).slice(0, 4)
  return (
    <>
      <circle cx={84} cy={150} r={34} fill="#f6d8ae" stroke={TINTA} strokeWidth={4} />
      <path d="M38 262 q0 -72 46 -72 q46 0 46 72z" fill="#9fb5e8" stroke={TINTA} strokeWidth={4} />
      <circle cx={73} cy={146} r={3.5} fill={TINTA} />
      <circle cx={95} cy={146} r={3.5} fill={TINTA} />
      <path
        d="M74 162 q10 8 20 0"
        fill="none"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Txt x={84} y={290} size={22}>
        {txt(v, 'nome', 'Léo')}
      </Txt>
      <path
        d="M170 30 H490 Q506 30 506 46 V194 Q506 210 490 210 H214 L150 250 L180 210 H170 Q154 210 154 194 V46 Q154 30 170 30Z"
        fill="#fff"
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {contagem(linhas.length).map((i) => (
        <Txt key={`b${i}`} x={330} y={120 - ((linhas.length - 1) * 40) / 2 + i * 40 + 8} size={30}>
          {linhas[i]}
        </Txt>
      ))}
    </>
  )
}

/** Os sete dias da semana como gavetas vazias e, embaixo, um grupo de crianças sem número. */
function Semana({ v }: Readonly<{ v: Valores }>) {
  const dias = lista<string>(v, 'dias', ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']).slice(
    0,
    7,
  )
  const w = 62,
    gap = 8
  const x0 = 260 - (dias.length * w + (dias.length - 1) * gap) / 2
  return (
    <>
      {contagem(dias.length).map((d) => {
        const x = x0 + d * (w + gap)
        return (
          <g key={`d${d}`}>
            <rect
              x={x}
              y={44}
              width={w}
              height={92}
              rx={8}
              fill={PAPEL}
              stroke={TINTA}
              strokeWidth={3}
            />
            <path
              d={`M${x + 20} 118 H${x + w - 20}`}
              stroke={TINTA}
              strokeWidth={4}
              strokeLinecap="round"
            />
            <Txt x={x + w / 2} y={88} size={21}>
              {dias[d]}
            </Txt>
          </g>
        )
      })}
      {contagem(6).map((k) => {
        const x = 120 + k * 46
        return (
          <g key={`c${k}`}>
            <circle cx={x} cy={196} r={12} fill="#f6d8ae" stroke={TINTA} strokeWidth={2.5} />
            <path
              d={`M${x - 15} 238 q0 -28 15 -28 q15 0 15 28z`}
              fill={k % 2 ? '#9fb5e8' : '#f9c6dc'}
              stroke={TINTA}
              strokeWidth={2.5}
            />
          </g>
        )
      })}
      <Txt x={420} y={226} size={34} fill={AZUL}>
        … ?
      </Txt>
      <Txt x={260} y={282} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'cada criança nasceu num dia da semana')}
      </Txt>
    </>
  )
}

/** A lousa com os números; um exemplo de uma vez: dois riscados e a soma escrita no fim. */
function Lousa({ v }: Readonly<{ v: Valores }>) {
  const ate = entre(num(v, 'ate', 12), 2, 14)
  const [a = 3, b = 8] = lista<number>(v, 'exemplo', [3, 8])
  const porLinha = Math.ceil(ate / 2)
  const passo = 380 / porLinha
  const giz = '#f8fafc'
  return (
    <>
      <rect
        x={20}
        y={18}
        width={480}
        height={226}
        rx={12}
        fill="#1f4d3a"
        stroke="#7a5a2b"
        strokeWidth={10}
      />
      {contagem(ate).map((i) => {
        const n = i + 1,
          x = 70 + (i % porLinha) * passo,
          y = 90 + Math.floor(i / porLinha) * 76
        const riscado = n === a || n === b
        return (
          <g key={`n${n}`}>
            <Txt x={x} y={y} size={40} fill={giz} weight={700}>
              {n}
            </Txt>
            {riscado && (
              <path
                d={`M${x - 26} ${y - 4} L${x + 26} ${y - 22}`}
                stroke={AMARELO}
                strokeWidth={4}
                strokeLinecap="round"
              />
            )}
          </g>
        )
      })}
      <Txt x={460} y={204} size={40} fill={AMARELO} weight={700}>
        {a + b}
      </Txt>
      <Txt x={260} y={280} size={20} fill={CINZA}>
        {`um exemplo: apagou ${a} e ${b} e escreveu ${a + b}`}
      </Txt>
    </>
  )
}

/** O cadeado com três rodinhas e, ao lado, as tentativas com a pista de cada uma. */
function Cadeado({ v }: Readonly<{ v: Valores }>) {
  const tentativas = lista<readonly number[]>(v, 'tentativas', [
    [7, 4, 2],
    [3, 2, 6],
    [9, 2, 1],
    [1, 4, 8],
  ]).slice(0, 5)
  const pistas = lista<string>(v, 'pistas', [])
  const h = Math.min(66, 270 / Math.max(1, tentativas.length))
  return (
    <>
      <path d="M38 128 V96 a24 24 0 0 1 48 0 V128" fill="none" stroke="#94a3b8" strokeWidth={10} />
      <rect
        x={20}
        y={124}
        width={84}
        height={96}
        rx={12}
        fill={AMARELO}
        stroke={TINTA}
        strokeWidth={3.5}
      />
      {contagem(3).map((i) => (
        <g key={`r${i}`}>
          <rect
            x={28 + i * 24}
            y={154}
            width={20}
            height={34}
            rx={4}
            fill="#fff"
            stroke={TINTA}
            strokeWidth={2}
          />
          <Txt x={38 + i * 24} y={179} size={20} fill={AZUL}>
            ?
          </Txt>
        </g>
      ))}
      {contagem(tentativas.length).map((t) => {
        const y = 20 + t * h
        return (
          <g key={`t${t}`}>
            {contagem(3).map((i) => (
              <g key={`d${i}`}>
                <rect
                  x={124 + i * 38}
                  y={y}
                  width={34}
                  height={h - 14}
                  rx={6}
                  fill={AZUL_CLARO}
                  stroke={TINTA}
                  strokeWidth={2.5}
                />
                <Txt x={141 + i * 38} y={y + (h - 14) / 2 + 10} size={28}>
                  {tentativas[t]?.[i] ?? ''}
                </Txt>
              </g>
            ))}
            <Txt x={244} y={y + (h - 14) / 2 + 7} size={17.5} anchor="start">
              {pistas[t] ?? ''}
            </Txt>
          </g>
        )
      })}
      <Txt x={62} y={250} size={18} fill={CINZA}>
        3 algarismos
      </Txt>
      <Txt x={62} y={272} size={18} fill={CINZA}>
        diferentes
      </Txt>
    </>
  )
}

/** A planificação: um polígono de base com um triângulo igual em cada lado, para dobrar. */
function Planificacao({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'lados', 4), 3, 6)
  const lado = 76,
    alturaTri = 70,
    cx = 260,
    cy = 146
  const raio = lado / (2 * Math.sin(Math.PI / n))
  const giro = 180 / n
  const cantos = contagem(n).map((k) => noCirculo(cx, cy, raio, giro + (k * 360) / n))
  const apotema = raio * Math.cos(Math.PI / n)
  return (
    <>
      {contagem(n).map((k) => {
        const [x0, y0] = cantos[k] ?? [0, 0]
        const [x1, y1] = cantos[(k + 1) % n] ?? [0, 0]
        const [xa, ya] = noCirculo(cx, cy, apotema + alturaTri, giro + ((k + 0.5) * 360) / n)
        return (
          <path
            key={`t${k}`}
            d={`M${p(x0)} ${p(y0)} L${p(xa)} ${p(ya)} L${p(x1)} ${p(y1)}Z`}
            fill={k % 2 ? '#f9c6dc' : PAPEL}
            stroke={TINTA}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
        )
      })}
      <path
        d={`${cantos.map(([x, y], k) => `${k ? 'L' : 'M'}${p(x)} ${p(y)}`).join(' ')}Z`}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3.5}
        strokeDasharray="10 7"
        strokeLinejoin="round"
      />
      <Txt x={260} y={292} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'dobre nas linhas tracejadas')}
      </Txt>
    </>
  )
}

/** As primeiras bordas de quadrado feitas de quadradinhos; depois, a pergunta. */
function Bordas({ v }: Readonly<{ v: Valores }>) {
  const mostra = entre(num(v, 'mostra', 3), 1, 3)
  const s = 18
  const xs = [30, 120, 236]
  return (
    <>
      {contagem(mostra).map((k) => {
        const lado = k + 3,
          x0 = xs[k] ?? 0,
          y0 = 180 - lado * s
        return (
          <g key={`f${k}`}>
            {contagem(lado).map((i) =>
              contagem(lado).map((j) =>
                i === 0 || j === 0 || i === lado - 1 || j === lado - 1 ? (
                  <rect
                    key={`q${i}-${j}`}
                    x={x0 + i * s}
                    y={y0 + j * s}
                    width={s}
                    height={s}
                    fill={AZUL_CLARO}
                    stroke={TINTA}
                    strokeWidth={2}
                  />
                ) : null,
              ),
            )}
            <Txt x={x0 + (lado * s) / 2} y={208} size={22} fill={CINZA}>
              {`${k + 1}ª`}
            </Txt>
          </g>
        )
      })}
      <Txt x={400} y={140} size={48} fill={CINZA}>
        …
      </Txt>
      <rect
        x={40}
        y={224}
        width={440}
        height={64}
        rx={16}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={260} y={265} size={23} fill={AZUL}>
        {txt(v, 'legenda', '100 quadradinhos: qual figura?')}
      </Txt>
    </>
  )
}

/** A malha de casas com pedras, a saída (o robô) e a chegada (a bandeira). */
function Labirinto({ v }: Readonly<{ v: Valores }>) {
  const C = entre(num(v, 'colunas', 7), 2, 9),
    L = entre(num(v, 'linhas', 5), 2, 6)
  const pedras = lista<readonly number[]>(v, 'pedras', [])
  const [sx = 0, sy = 0] = lista<number>(v, 'saida', [0, L - 1])
  const [cx = C - 1, cy = L - 1] = lista<number>(v, 'chegada', [C - 1, L - 1])
  const s = Math.min(46, 440 / C, 236 / L)
  const x0 = 260 - (C * s) / 2,
    y0 = 14
  return (
    <>
      {contagem(C).map((i) =>
        contagem(L).map((j) => (
          <rect
            key={`c${i}-${j}`}
            x={x0 + i * s}
            y={y0 + j * s}
            width={s}
            height={s}
            fill="#fff"
            stroke={GRADE}
            strokeWidth={2}
          />
        )),
      )}
      {pedras.map(([i = 0, j = 0]) => (
        <rect
          key={`p${i}-${j}`}
          x={x0 + i * s + 4}
          y={y0 + j * s + 4}
          width={s - 8}
          height={s - 8}
          rx={10}
          fill="#94a3b8"
          stroke={TINTA}
          strokeWidth={2.5}
        />
      ))}
      <rect x={x0} y={y0} width={C * s} height={L * s} fill="none" stroke={TINTA} strokeWidth={3} />
      <g transform={`translate(${x0 + (sx + 0.5) * s} ${y0 + (sy + 0.5) * s})`}>
        <rect
          x={-14}
          y={-12}
          width={28}
          height={24}
          rx={6}
          fill={AZUL}
          stroke={TINTA}
          strokeWidth={2.5}
        />
        <circle cx={-6} cy={-2} r={3.5} fill="#fff" />
        <circle cx={6} cy={-2} r={3.5} fill="#fff" />
        <path d="M0 -12 V-18" stroke={TINTA} strokeWidth={2.5} />
      </g>
      <g transform={`translate(${x0 + (cx + 0.5) * s} ${y0 + (cy + 0.5) * s})`}>
        <path d="M-8 16 V-16" stroke={TINTA} strokeWidth={3} strokeLinecap="round" />
        <path
          d="M-8 -16 L14 -9 L-8 -2Z"
          fill={VERMELHO}
          stroke={TINTA}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </g>
      <Txt x={x0 + (sx + 0.5) * s} y={y0 + L * s + 26} size={20}>
        saída
      </Txt>
      <Txt x={x0 + (cx + 0.5) * s} y={y0 + L * s + 26} size={20}>
        chegada
      </Txt>
      <Txt x={260} y={292} size={18} fill={CINZA}>
        {txt(v, 'legenda', 'cinza: pedra (não dá para entrar)')}
      </Txt>
    </>
  )
}

/** O mapa: uma região no centro e um anel dividido em regiões, todas em branco. */
function Mapa({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'regioes', 5), 3, 8)
  const cx = 260,
    cy = 142
  return (
    <>
      {contagem(n).map((k) => (
        <path
          key={`r${k}`}
          d={fatia(cx, cy, 128, (k * 360) / n + 18, ((k + 1) * 360) / n + 18, 54)}
          fill="#fffaf0"
          stroke={TINTA}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      ))}
      <circle cx={cx} cy={cy} r={54} fill="#fffaf0" stroke={TINTA} strokeWidth={4} />
      <Txt x={260} y={294} size={19} fill={CINZA}>
        {txt(v, 'legenda', 'com fronteira, cores diferentes')}
      </Txt>
    </>
  )
}

/** Os desenhos da prova do Construtor (canguru-e), numa área de 520 × 300. */
export const DESENHOS_CONSTRUTOR_CANGURU_E: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'coe-moedas': Moedas,
  'coe-murais': Murais,
  'coe-tanque': Tanque,
  'coe-plano': Plano,
  'coe-poligonos': Poligonos,
  'coe-fotos': Fotos,
  'coe-compras': Compras,
  'coe-torneiras': Torneiras,
  'coe-venn': Venn,
  'coe-palavra': Palavra,
  'coe-quadro': Quadro,
  'coe-horarios': Horarios,
  'coe-cerca': Cerca,
  'coe-roleta': Roleta,
  'coe-balao': Balao,
  'coe-semana': Semana,
  'coe-lousa': Lousa,
  'coe-cadeado': Cadeado,
  'coe-planificacao': Planificacao,
  'coe-bordas': Bordas,
  'coe-labirinto': Labirinto,
  'coe-mapa': Mapa,
}
