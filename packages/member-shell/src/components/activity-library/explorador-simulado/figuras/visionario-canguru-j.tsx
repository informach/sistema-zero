import type { ReactNode } from 'react'
import { AZUL, AZUL_CLARO, CINZA, lista, num, TINTA, Txt, txt, type Valores } from './formas'

/**
 * Os desenhos do Canguru J (1º e 2º anos do Ensino Médio) do Visionário, todos numa área de
 * 520 × 300. Os parâmetros vêm do conteúdo e só repetem o que o enunciado diz; nenhum desenho mostra
 * a resposta.
 */

/** 0, 1, …, n − 1: as posições de peças iguais (a chave é a posição, que não muda). */
const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const p = (n: number) => Number(n.toFixed(1))
/** Cada item com a sua posição, para a chave do desenho (a posição não muda). */
const numerados = <T,>(xs: readonly T[]) => xs.map((item, posicao) => [item, posicao] as const)
/** O número com o sinal de menos tipográfico. */
const comSinal = (n: number) => (n < 0 ? `−${Math.abs(n)}` : String(n))

const AMARELO = '#ffc02e'
const AMARELO_CLARO = '#fde68a'
const VERDE = '#16a34a'
const VERDE_CLARO = '#bbf0cb'
const VERMELHO = '#ef4444'
const ROSA = '#f368a6'
const ROSA_CLARO = '#fde3ef'
const ROXO = '#6d3bf5'
const ROXO_CLARO = '#e9defd'
const PAPEL = '#fff7d6'
const GRADE = '#d6deea'

/** Um quadro de texto com tracejado azul, para a pergunta. */
function Pergunta({
  x,
  y,
  w,
  h,
  texto,
  size = 22,
}: Readonly<{ x: number; y: number; w: number; h: number; texto: string; size?: number }>) {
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

/** Uma pessoa simples: cabeça e tronco. Nunca com nome: quem é da família tem rosto próprio. */
function Pessoa({ x, y, cor = AZUL }: Readonly<{ x: number; y: number; cor?: string }>) {
  return (
    <>
      <circle cx={x} cy={y} r={18} fill="#fcd9b6" stroke={TINTA} strokeWidth={3} />
      <path
        d={`M${x - 26} ${y + 62} Q${x} ${y + 14} ${x + 26} ${y + 62}Z`}
        fill={cor}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </>
  )
}

/** A placa com o nome de quem fala. Sem boneco: a figura também vai ao relatório e ao Admin. */
function Placa({ x, y, cor, nome }: Readonly<{ x: number; y: number; cor: string; nome: string }>) {
  return (
    <>
      <rect
        x={x - 62}
        y={y}
        width={124}
        height={50}
        rx={16}
        fill="#fff"
        stroke={cor}
        strokeWidth={5}
      />
      <Txt x={x} y={y + 33} size={22}>
        {nome}
      </Txt>
    </>
  )
}

/** A fala em uma ou duas linhas, quebrada no espaço mais perto do meio. */
function linhasDaFala(fala: string): string[] {
  if (fala.length <= 11) return [fala]
  const meio = fala.length / 2
  const corte = [...fala].reduce(
    (melhor, letra, i) =>
      letra === ' ' && (melhor < 0 || Math.abs(i - meio) < Math.abs(melhor - meio)) ? i : melhor,
    -1,
  )
  return corte < 0 ? [fala] : [fala.slice(0, corte), fala.slice(corte + 1)]
}

/** Q1: a ciclista, o velocímetro e o relógio de 1 minuto. */
function Ciclista({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <circle cx={80} cy={210} r={42} fill="none" stroke={TINTA} strokeWidth={4} />
      <circle cx={212} cy={210} r={42} fill="none" stroke={TINTA} strokeWidth={4} />
      <path
        d="M80 210 L128 150 L190 150 L212 210 M128 150 L146 210 L190 150 M120 132 H140 M190 150 L184 124 H204"
        fill="none"
        stroke={ROXO}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={150} cy={74} r={16} fill="#fcd9b6" stroke={TINTA} strokeWidth={3} />
      <path
        d="M146 92 L134 132 M146 96 L190 124 M134 132 L150 176"
        fill="none"
        stroke={TINTA}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <rect
        x={290}
        y={36}
        width={200}
        height={60}
        rx={14}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={390} y={76} size={28}>
        {txt(v, 'velocidade', '')}
      </Txt>
      <circle cx={340} cy={160} r={34} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <path
        d="M340 160 V136 M340 160 L356 168"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Txt x={386} y={170} size={26} anchor="start">
        {txt(v, 'tempo', '')}
      </Txt>
      <Pergunta x={280} y={222} w={220} h={50} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** Q2: a planilha, com a fórmula na barra e o valor de x na coluna A. */
function Planilha({ v }: Readonly<{ v: Valores }>) {
  const x = num(v, 'x', 0)
  const colunas = [
    [60, 50],
    [110, 170],
    [280, 190],
  ] as const
  const linhas = [96, 140, 190] as const
  const altura = (k: number) => (k === 0 ? 44 : 50)
  return (
    <>
      <rect
        x={30}
        y={26}
        width={460}
        height={46}
        rx={8}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={56} y={57} size={20} fill={CINZA}>
        fx
      </Txt>
      <path d="M80 32 V66" stroke={GRADE} strokeWidth={2} />
      <Txt x={94} y={57} size={21} anchor="start">
        {txt(v, 'formula', '')}
      </Txt>
      {numerados(linhas).map(([y, k]) =>
        numerados(colunas).map(([[cx, w], j]) => (
          <rect
            key={`c${k}${j}`}
            x={cx}
            y={y}
            width={w}
            height={altura(k)}
            fill={k === 0 || j === 0 ? '#eef2f7' : '#fff'}
            stroke="#9aa6bd"
            strokeWidth={2}
          />
        )),
      )}
      <Txt x={195} y={125} size={20} fill={CINZA}>
        A
      </Txt>
      <Txt x={375} y={125} size={20} fill={CINZA}>
        B
      </Txt>
      <Txt x={85} y={173} size={18} fill={CINZA}>
        1
      </Txt>
      <Txt x={85} y={223} size={18} fill={CINZA}>
        2
      </Txt>
      <Txt x={195} y={173} size={22}>
        {txt(v, 'colunaA', '')}
      </Txt>
      <Txt x={375} y={173} size={22}>
        {txt(v, 'colunaB', '')}
      </Txt>
      <Txt x={195} y={225} size={26}>
        {comSinal(x)}
      </Txt>
      <rect
        x={282}
        y={192}
        width={186}
        height={46}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={3}
        strokeDasharray="8 6"
      />
      <Txt x={375} y={226} size={28} fill={AZUL}>
        ?
      </Txt>
    </>
  )
}

/** Q3: duas barras, a taxa de antes e a de depois. */
function Taxa({ v }: Readonly<{ v: Valores }>) {
  const antes = entre(num(v, 'antes', 40), 1, 100)
  const depois = entre(num(v, 'depois', 50), 1, 100)
  const base = 240
  const k = 3.4
  const barra = (x: number, valor: number, cor: string, rotulo: string) => (
    <>
      <rect
        x={x}
        y={p(base - valor * k)}
        width={90}
        height={p(valor * k)}
        rx={6}
        fill={cor}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={x + 45} y={p(base - valor * k - 12)} size={24}>
        {`${valor}%`}
      </Txt>
      <Txt x={x + 45} y={base + 30} size={20} fill={CINZA}>
        {rotulo}
      </Txt>
    </>
  )
  return (
    <>
      <path d={`M40 ${base} H330`} stroke={TINTA} strokeWidth={3} />
      {barra(70, antes, AZUL_CLARO, 'antes')}
      {barra(210, depois, ROXO_CLARO, 'depois')}
      <Txt x={430} y={84} size={18} fill={CINZA}>
        taxa de aprovação
      </Txt>
      <Pergunta x={355} y={120} w={150} h={50} texto={txt(v, 'pergunta', '')} size={20} />
    </>
  )
}

/** Q4: o patinete e a placa de preços. */
function Patinete({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <path
        d="M40 228 H170 L148 96 M128 96 H170"
        fill="none"
        stroke={TINTA}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={52} cy={244} r={16} fill={AMARELO} stroke={TINTA} strokeWidth={3} />
      <circle cx={166} cy={244} r={16} fill={AMARELO} stroke={TINTA} strokeWidth={3} />
      <rect
        x={214}
        y={24}
        width={286}
        height={112}
        rx={14}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={357} y={68} size={22}>
        {txt(v, 'desbloqueio', '')}
      </Txt>
      <Txt x={357} y={108} size={22}>
        {txt(v, 'minuto', '')}
      </Txt>
      <Txt x={357} y={182} size={24} fill={ROXO}>
        {txt(v, 'tenho', '')}
      </Txt>
      <Pergunta x={237} y={214} w={240} h={50} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** Q5: o prêmio em barras: uma parte, o dobro dela e uma parte mais um pedaço. */
function Premio({ v }: Readonly<{ v: Valores }>) {
  const [bia = '', ana = '', caio = ''] = lista<string>(v, 'nomes', [])
  const u = 90
  const x0 = 110
  const parte = (x: number, y: number) => (
    <rect
      x={x}
      y={y}
      width={u}
      height={44}
      rx={6}
      fill={AZUL_CLARO}
      stroke={TINTA}
      strokeWidth={3}
    />
  )
  return (
    <>
      <Txt x={96} y={70} size={22} anchor="end">
        {bia}
      </Txt>
      {parte(x0, 40)}
      <Txt x={96} y={140} size={22} anchor="end">
        {ana}
      </Txt>
      {parte(x0, 110)}
      {parte(x0 + u, 110)}
      <Txt x={96} y={210} size={22} anchor="end">
        {caio}
      </Txt>
      {parte(x0, 180)}
      <rect
        x={x0 + u}
        y={180}
        width={110}
        height={44}
        rx={6}
        fill={ROSA_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={x0 + u + 55} y={209} size={18}>
        {txt(v, 'extra', '')}
      </Txt>
      <path
        d="M330 40 Q346 40 346 60 V112 Q346 132 362 132 Q346 132 346 152 V204 Q346 224 330 224"
        fill="none"
        stroke={CINZA}
        strokeWidth={3}
      />
      <Txt x={436} y={128} size={18} fill={CINZA}>
        juntos
      </Txt>
      <Txt x={436} y={158} size={26}>
        {txt(v, 'total', '')}
      </Txt>
      <Txt x={260} y={276} size={18} fill={CINZA}>
        as partes azuis são iguais
      </Txt>
    </>
  )
}

/** Q6: quatro provas com a média 7 e a quinta com "?". */
function Provas({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'provas', 4), 1, 4)
  return (
    <>
      {contagem(n).map((k) => (
        <g key={`p${k}`}>
          <rect
            x={30 + k * 92}
            y={40}
            width={76}
            height={100}
            rx={8}
            fill="#fff"
            stroke={TINTA}
            strokeWidth={3}
          />
          <path
            d={`M${44 + k * 92} 92 H${92 + k * 92} M${44 + k * 92} 108 H${92 + k * 92} M${44 + k * 92} 124 H${80 + k * 92}`}
            stroke={GRADE}
            strokeWidth={3}
          />
          <Txt x={68 + k * 92} y={74} size={18}>
            {`prova ${k + 1}`}
          </Txt>
        </g>
      ))}
      <rect
        x={410}
        y={40}
        width={76}
        height={100}
        rx={8}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={3.5}
        strokeDasharray="10 8"
      />
      <Txt x={448} y={74} size={18} fill={AZUL}>
        {`prova ${n + 1}`}
      </Txt>
      <Txt x={448} y={122} size={34} fill={AZUL}>
        ?
      </Txt>
      <path
        d={`M30 160 Q30 172 44 172 H${p(15 + n * 46)} L${p(30 + n * 46)} 184 L${p(45 + n * 46)} 172 H${n * 92} Q${14 + n * 92} 172 ${14 + n * 92} 160`}
        fill="none"
        stroke={CINZA}
        strokeWidth={3}
      />
      <Txt x={p(30 + n * 46)} y={212} size={22}>
        {`média: ${txt(v, 'media', '')}`}
      </Txt>
      <rect
        x={120}
        y={234}
        width={280}
        height={46}
        rx={12}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={260} y={265} size={22}>
        {`média das cinco: ${txt(v, 'meta', '')}`}
      </Txt>
    </>
  )
}

/** Q7: a fila de termos da progressão, com dois conhecidos e o 20º com "?". */
function Pa({ v }: Readonly<{ v: Valores }>) {
  const posicoes = lista<number>(v, 'posicoes', [])
  const termos = lista<number>(v, 'termos', [])
  const alvo = num(v, 'alvo', 20)
  const x = (k: number) => 16 + (k - 1) * 50
  return (
    <>
      <Txt x={260} y={56} size={20} fill={CINZA}>
        progressão aritmética
      </Txt>
      {contagem(8).map((i) => {
        const k = i + 1
        const j = posicoes.indexOf(k)
        return (
          <g key={`t${k}`}>
            <Txt x={x(k) + 22} y={104} size={17} fill={CINZA}>
              {`${k}º`}
            </Txt>
            <rect
              x={x(k)}
              y={116}
              width={44}
              height={54}
              rx={8}
              fill={j >= 0 ? PAPEL : '#fff'}
              stroke={TINTA}
              strokeWidth={3}
            />
            {j >= 0 ? (
              <Txt x={x(k) + 22} y={152} size={22}>
                {String(termos[j] ?? '')}
              </Txt>
            ) : null}
          </g>
        )
      })}
      <Txt x={432} y={152} size={30} fill={CINZA}>
        …
      </Txt>
      <Txt x={474} y={104} size={17} fill={AZUL}>
        {`${alvo}º`}
      </Txt>
      <rect
        x={452}
        y={116}
        width={44}
        height={54}
        rx={8}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={3.5}
        strokeDasharray="8 6"
      />
      <Txt x={474} y={153} size={26} fill={AZUL}>
        ?
      </Txt>
      <Txt x={260} y={232} size={20} fill={CINZA}>
        cada termo soma sempre o mesmo valor ao anterior
      </Txt>
    </>
  )
}

/** Q8: os números de 1 a 50 numa tabela, sem nenhum destacado. */
function Numeros({ v }: Readonly<{ v: Valores }>) {
  const ate = entre(num(v, 'ate', 50), 1, 50)
  return (
    <>
      <rect
        x={56}
        y={16}
        width={408}
        height={172}
        rx={10}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
      />
      {contagem(ate).map((i) => (
        <Txt
          key={`n${i}`}
          x={80 + (i % 10) * 40}
          y={46 + Math.floor(i / 10) * 33}
          size={18}
          weight={700}
        >
          {String(i + 1)}
        </Txt>
      ))}
      <Pergunta x={110} y={218} w={300} h={50} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Q9: três lados seguidos de um polígono regular e o ângulo interno entre dois deles. */
function Poligono({ v }: Readonly<{ v: Valores }>) {
  const angulo = entre(num(v, 'angulo', 150), 100, 170)
  const e = ((180 - angulo) * Math.PI) / 180
  const L = 130
  const p1 = [195, 214] as const
  const p2 = [325, 214] as const
  const p0 = [p1[0] - L * Math.cos(e), p1[1] - L * Math.sin(e)] as const
  const p3 = [p2[0] + L * Math.cos(e), p2[1] - L * Math.sin(e)] as const
  const pm = [p0[0] - L * 0.6 * Math.cos(2 * e), p0[1] - L * 0.6 * Math.sin(2 * e)] as const
  const p4 = [p3[0] + L * 0.6 * Math.cos(2 * e), p3[1] - L * 0.6 * Math.sin(2 * e)] as const
  const r = 34
  // A bissetriz do ângulo interno, que fica para dentro do polígono (para cima).
  const meio = ((270 - (180 - angulo) / 2) * Math.PI) / 180
  return (
    <>
      <path
        d={`M${p(pm[0])} ${p(pm[1])} L${p(p0[0])} ${p(p0[1])} M${p(p3[0])} ${p(p3[1])} L${p(p4[0])} ${p(p4[1])}`}
        stroke="#9aa6bd"
        strokeWidth={3}
        strokeDasharray="8 8"
      />
      <path
        d={`M${p(p0[0])} ${p(p0[1])} L${p1[0]} ${p1[1]} L${p2[0]} ${p2[1]} L${p(p3[0])} ${p(p3[1])}`}
        fill="none"
        stroke={TINTA}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      {[p0, p1, p2, p3].map(([cx, cy]) => (
        <circle key={`v${p(cx)}`} cx={p(cx)} cy={p(cy)} r={6} fill={TINTA} />
      ))}
      <path
        d={`M${p2[0] - r} ${p2[1]} A${r} ${r} 0 0 1 ${p(p2[0] + r * Math.cos(e))} ${p(p2[1] - r * Math.sin(e))}`}
        fill="none"
        stroke={ROXO}
        strokeWidth={4}
      />
      <Txt
        x={p(p2[0] + 62 * Math.cos(meio))}
        y={p(p2[1] + 62 * Math.sin(meio) + 8)}
        size={22}
        fill={ROXO}
      >
        {`${angulo}°`}
      </Txt>
      <Txt x={260} y={110} size={20} fill={CINZA}>
        polígono regular
      </Txt>
      <Pergunta x={170} y={248} w={180} h={44} texto="quantos lados?" size={20} />
    </>
  )
}

/** Q10: o Sol, a Terra (fora de escala), a distância e a velocidade da luz. */
function Luz({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      {contagem(8).map((k) => {
        const t = (k * Math.PI) / 4
        return (
          <path
            key={`r${k}`}
            d={`M${p(76 + 58 * Math.cos(t))} ${p(120 + 58 * Math.sin(t))} L${p(76 + 72 * Math.cos(t))} ${p(120 + 72 * Math.sin(t))}`}
            stroke={AMARELO}
            strokeWidth={5}
            strokeLinecap="round"
          />
        )
      })}
      <circle cx={76} cy={120} r={48} fill={AMARELO} stroke={TINTA} strokeWidth={3} />
      <circle cx={458} cy={120} r={22} fill={AZUL_CLARO} stroke={TINTA} strokeWidth={3} />
      <path
        d="M450 104 Q462 112 456 126 Q466 132 470 126"
        fill="none"
        stroke={VERDE}
        strokeWidth={4}
      />
      <Txt x={76} y={210} size={20}>
        Sol
      </Txt>
      <Txt x={458} y={170} size={20}>
        Terra
      </Txt>
      <path
        d="M162 120 H420 M174 110 L162 120 L174 130 M408 110 L420 120 L408 130"
        fill="none"
        stroke={CINZA}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Txt x={291} y={100} size={22}>
        {txt(v, 'distancia', '')}
      </Txt>
      <Txt x={291} y={36} size={17} fill={CINZA} weight={700}>
        fora de escala
      </Txt>
      <Txt x={291} y={156} size={20} fill={CINZA}>
        {txt(v, 'velocidade', '')}
      </Txt>
      <Pergunta x={190} y={230} w={200} h={50} texto={txt(v, 'pergunta', '')} size={22} />
    </>
  )
}

/** Q11: a foto pequena e a ampliada, com o lado novo marcado e o outro com "?". */
function Foto({ v }: Readonly<{ v: Valores }>) {
  const [w0 = 10, h0 = 15] = lista<number>(v, 'antes', [10, 15])
  const largura = num(v, 'largura', 25)
  const k = 6
  const w1 = largura * k
  const h1 = (largura * h0 * k) / w0
  const foto = (x: number, y: number, w: number, h: number) => (
    <>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="#e0f2fe" stroke={TINTA} strokeWidth={3} />
      <circle cx={p(x + w * 0.72)} cy={p(y + h * 0.25)} r={p(w * 0.1)} fill={AMARELO} />
      <path
        d={`M${x} ${p(y + h)} L${p(x + w * 0.35)} ${p(y + h * 0.5)} L${p(x + w * 0.6)} ${p(y + h * 0.75)} L${p(x + w * 0.8)} ${p(y + h * 0.6)} L${x + w} ${p(y + h)}Z`}
        fill={VERDE_CLARO}
        stroke={VERDE}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </>
  )
  const yb = 262
  return (
    <>
      {foto(60, yb - h0 * k, w0 * k, h0 * k)}
      <Txt x={60 + (w0 * k) / 2} y={yb + 26} size={18}>
        {`${w0} cm`}
      </Txt>
      <Txt x={60 + w0 * k + 10} y={p(yb - (h0 * k) / 2 + 6)} size={18} anchor="start">
        {`${h0} cm`}
      </Txt>
      <Seta x1={170} y1={200} x2={240} y2={200} />
      {foto(262, p(yb - h1), w1, p(h1))}
      <Txt x={262 + w1 / 2} y={yb + 26} size={20} fill={ROXO}>
        {`${largura} cm`}
      </Txt>
      <Txt x={262 + w1 + 16} y={p(yb - h1 / 2 + 10)} size={30} fill={AZUL} anchor="start">
        ?
      </Txt>
      <Pergunta x={24} y={24} w={210} h={50} texto="área: ? vezes" size={22} />
    </>
  )
}

/** Q12: a rampa, a altura e o ângulo com o chão. */
function Rampa({ v }: Readonly<{ v: Valores }>) {
  const angulo = entre(num(v, 'angulo', 30), 10, 60)
  const a = (angulo * Math.PI) / 180
  const W = 340
  const H = Math.min(200, W * Math.tan(a))
  const ax = 60
  const by = 240
  const bx = ax + W
  const cy = by - H
  return (
    <>
      <path
        d={`M${ax} ${by} L${bx} ${by} L${bx} ${p(cy)}Z`}
        fill={AMARELO_CLARO}
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path
        d={`M${bx - 18} ${by} V${by - 18} H${bx}`}
        fill="none"
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <path
        d={`M${ax + 64} ${by} A64 64 0 0 0 ${p(ax + 64 * Math.cos(a))} ${p(by - 64 * Math.sin(a))}`}
        fill="none"
        stroke={ROXO}
        strokeWidth={4}
      />
      <Txt x={ax + 96} y={by - 10} size={20} fill={ROXO}>
        {`${angulo}°`}
      </Txt>
      <Txt x={bx + 12} y={p(by - H / 2 + 8)} size={22} anchor="start">
        {txt(v, 'altura', '')}
      </Txt>
      <Txt x={p(ax + W / 2 - 22)} y={p(by - H / 2 - 18)} size={30} fill={AZUL}>
        ?
      </Txt>
      <Txt x={p(ax + W / 2)} y={by + 32} size={18} fill={CINZA}>
        chão
      </Txt>
    </>
  )
}

/** Q13: a bola que cai e quica, cada vez mais baixo (fora de escala). */
function Quiques({ v }: Readonly<{ v: Valores }>) {
  const chao = 256
  const arcos = [
    [50, 160, 140],
    [160, 254, 104],
    [254, 330, 76],
    [330, 392, 54],
  ] as const
  return (
    <>
      <path d={`M24 ${chao} H500`} stroke={TINTA} strokeWidth={3} />
      <circle cx={50} cy={62} r={12} fill={ROSA} stroke={TINTA} strokeWidth={2.5} />
      <path d={`M50 76 V${chao}`} stroke={CINZA} strokeWidth={3} strokeDasharray="6 6" />
      <Txt x={70} y={70} size={20} anchor="start">
        {txt(v, 'inicio', '')}
      </Txt>
      {numerados(arcos).map(([[x0, x1, h], k]) => (
        <g key={`q${k}`}>
          <path
            d={`M${x0} ${chao} Q${(x0 + x1) / 2} ${chao - 2 * h} ${x1} ${chao}`}
            fill="none"
            stroke={k === 3 ? AZUL : CINZA}
            strokeWidth={3}
            strokeDasharray={k === 3 ? undefined : '8 6'}
          />
          <Txt x={(x0 + x1) / 2} y={chao + 26} size={16} fill={CINZA}>
            {`${k + 1}º`}
          </Txt>
        </g>
      ))}
      <path d={`M361 ${chao - 54} V${chao}`} stroke={AZUL} strokeWidth={2} strokeDasharray="4 5" />
      <Txt x={300} y={34} size={18}>
        {txt(v, 'regra', '')}
      </Txt>
      <Txt x={300} y={60} size={16} fill={CINZA} weight={700}>
        fora de escala
      </Txt>
      <Pergunta x={378} y={120} w={132} h={44} texto={txt(v, 'pergunta', '')} size={18} />
    </>
  )
}

/** Q14: uma pizza grande e duas pequenas, com os diâmetros. */
function Pizzas({ v }: Readonly<{ v: Valores }>) {
  const pizza = (cx: number, r: number, rotulo: string) => (
    <>
      <circle cx={cx} cy={140} r={r} fill={AMARELO} stroke={TINTA} strokeWidth={3} />
      <circle cx={cx} cy={140} r={r - 10} fill={AMARELO_CLARO} />
      <path
        d={`M${cx - r} 140 H${cx + r} M${cx - r + 8} 132 L${cx - r} 140 L${cx - r + 8} 148 M${cx + r - 8} 132 L${cx + r} 140 L${cx + r - 8} 148`}
        fill="none"
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={cx} y={128} size={20}>
        {rotulo}
      </Txt>
    </>
  )
  return (
    <>
      {pizza(112, 90, txt(v, 'grande', ''))}
      <Txt x={232} y={152} size={36} fill={CINZA}>
        =
      </Txt>
      {pizza(318, 60, txt(v, 'pequena', ''))}
      {pizza(450, 60, txt(v, 'pequena', ''))}
      <Txt x={112} y={262} size={18} fill={CINZA}>
        uma grande
      </Txt>
      <Txt x={384} y={262} size={18} fill={CINZA}>
        duas pequenas
      </Txt>
      <Txt x={260} y={290} size={18} fill={CINZA}>
        mesmo preço
      </Txt>
    </>
  )
}

/** Q15: os eixos sem escala e duas retas que se cruzam num ponto com "?". */
function Retas({ v }: Readonly<{ v: Valores }>) {
  const ox = 60
  const oy = 256
  const a = [ox, 226, 380, 36] as const
  const b = [ox, 60, 470, 236] as const
  const d = (a[2] - a[0]) * (b[3] - b[1]) - (a[3] - a[1]) * (b[2] - b[0])
  const t = ((b[0] - a[0]) * (b[3] - b[1]) - (b[1] - a[1]) * (b[2] - b[0])) / d
  const ix = a[0] + t * (a[2] - a[0])
  const iy = a[1] + t * (a[3] - a[1])
  return (
    <>
      <path
        d={`M${ox} ${oy} H496 M486 ${oy - 8} L496 ${oy} L486 ${oy + 8} M${ox} ${oy} V20 M${ox - 8} 30 L${ox} 20 L${ox + 8} 30`}
        fill="none"
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={496} y={oy + 28} size={20} fill={CINZA}>
        x
      </Txt>
      <Txt x={ox - 20} y={34} size={20} fill={CINZA}>
        y
      </Txt>
      <path d={`M${a[0]} ${a[1]} L${a[2]} ${a[3]}`} stroke={AZUL} strokeWidth={4} />
      <path d={`M${b[0]} ${b[1]} L${b[2]} ${b[3]}`} stroke={ROSA} strokeWidth={4} />
      <circle cx={p(ix)} cy={p(iy)} r={8} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <Txt x={p(ix)} y={p(iy - 18)} size={28} fill={AZUL}>
        ?
      </Txt>
      <Txt x={392} y={40} size={22} fill={AZUL} anchor="start">
        {txt(v, 'reta1', '')}
      </Txt>
      <Txt x={350} y={222} size={22} fill={ROSA} anchor="end">
        {txt(v, 'reta2', '')}
      </Txt>
      <Txt x={170} y={290} size={16} fill={CINZA} weight={700}>
        sem escala
      </Txt>
    </>
  )
}

/** Q16: o cofre do jogo e a tabela dos dois juros, vazia. */
function Banco({ v }: Readonly<{ v: Valores }>) {
  const meses = entre(num(v, 'meses', 3), 1, 4)
  return (
    <>
      <rect
        x={30}
        y={50}
        width={140}
        height={120}
        rx={14}
        fill="#e2e8f0"
        stroke={TINTA}
        strokeWidth={3}
      />
      <circle cx={100} cy={110} r={30} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <path d="M100 86 V110 L118 122" stroke={TINTA} strokeWidth={3} strokeLinecap="round" />
      <Txt x={100} y={202} size={20}>
        {txt(v, 'inicio', '')}
      </Txt>
      <Txt x={100} y={232} size={20} fill={ROXO}>
        {txt(v, 'taxa', '')}
      </Txt>
      {[200, 278, 389].map((x, j) => (
        <g key={`h${x}`}>
          <rect
            x={x}
            y={24}
            width={j === 0 ? 78 : 111}
            height={38}
            fill="#eef2f7"
            stroke="#9aa6bd"
            strokeWidth={2}
          />
          {contagem(meses).map((k) => (
            <rect
              key={`c${k}`}
              x={x}
              y={62 + k * 36}
              width={j === 0 ? 78 : 111}
              height={36}
              fill={j === 0 ? '#eef2f7' : '#fff'}
              stroke="#9aa6bd"
              strokeWidth={2}
            />
          ))}
        </g>
      ))}
      <Txt x={333} y={50} size={18}>
        simples
      </Txt>
      <Txt x={444} y={50} size={18}>
        compostos
      </Txt>
      {contagem(meses).map((k) => (
        <Txt key={`m${k}`} x={239} y={86 + k * 36} size={17} fill={CINZA}>
          {`mês ${k + 1}`}
        </Txt>
      ))}
      <Pergunta x={250} y={222} w={220} h={50} texto="diferença: ?" size={22} />
    </>
  )
}

/** Q17: a caixa com as bolas e a bola que volta antes da segunda retirada. */
function Caixa({ v }: Readonly<{ v: Valores }>) {
  const azuis = entre(num(v, 'azuis', 3), 0, 5)
  const vermelhas = entre(num(v, 'vermelhas', 2), 0, 5)
  const cores = [...contagem(azuis).map(() => AZUL), ...contagem(vermelhas).map(() => VERMELHO)]
  return (
    <>
      <path
        d="M40 110 V240 Q40 252 52 252 H248 Q260 252 260 240 V110"
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {numerados(cores).map(([c, k]) => (
        <circle
          key={`b${k}`}
          cx={80 + (k % 4) * 46 + (k >= 4 ? 23 : 0)}
          cy={k >= 4 ? 176 : 222}
          r={20}
          fill={c}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <path
        d="M220 104 Q260 40 330 70"
        fill="none"
        stroke={CINZA}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <path d="M318 58 L330 70 L314 76" fill="none" stroke={CINZA} strokeWidth={3.5} />
      <circle cx={360} cy={86} r={20} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <Txt x={360} y={94} size={20} fill={CINZA}>
        ?
      </Txt>
      <path
        d="M352 112 Q320 160 270 160"
        fill="none"
        stroke={VERDE}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <path d="M284 150 L270 160 L284 170" fill="none" stroke={VERDE} strokeWidth={3.5} />
      <Txt x={400} y={150} size={18} fill={VERDE} anchor="start">
        volta
      </Txt>
      <Txt x={400} y={36} size={18} fill={CINZA}>
        tira uma, anota a cor
      </Txt>
      <Pergunta x={290} y={212} w={220} h={50} texto={txt(v, 'pergunta', '')} size={19} />
    </>
  )
}

/** Q18: a trajetória da bola, sem escala e sem o ponto mais alto marcado. */
function Trajetoria({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <path d="M24 250 H332" stroke={TINTA} strokeWidth={3} />
      <path
        d="M60 250 Q190 -110 320 250"
        fill="none"
        stroke={CINZA}
        strokeWidth={3}
        strokeDasharray="8 7"
      />
      <circle cx={60} cy={238} r={12} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <path d="M56 230 L64 246 M52 240 H68" stroke={TINTA} strokeWidth={2} strokeLinecap="round" />
      <Txt x={420} y={84} size={21}>
        {txt(v, 'formula', '')}
      </Txt>
      {numerados(txt(v, 'unidades', '').split(', ')).map(([linha, k]) => (
        <Txt key={`u${k}`} x={420} y={122 + k * 28} size={17} fill={CINZA}>
          {linha}
        </Txt>
      ))}
      <Pergunta x={350} y={206} w={150} h={50} texto="no ar: ?" size={22} />
    </>
  )
}

/** Q19: a placa com a colônia e o crescimento que dobra. */
function Colonia({ v }: Readonly<{ v: Valores }>) {
  const pontos = [
    [100, 120],
    [140, 96],
    [160, 150],
    [112, 176],
    [80, 150],
    [176, 112],
    [132, 200],
    [190, 180],
    [70, 110],
  ] as const
  return (
    <>
      <circle cx={130} cy={150} r={104} fill="#f0fdf4" stroke={TINTA} strokeWidth={4} />
      <circle cx={130} cy={150} r={92} fill="none" stroke={GRADE} strokeWidth={3} />
      {pontos.map(([x, y]) => (
        <ellipse
          key={`b${x}${y}`}
          cx={x}
          cy={y}
          rx={10}
          ry={6}
          fill={VERDE_CLARO}
          stroke={VERDE}
          strokeWidth={2}
        />
      ))}
      <Txt x={380} y={60} size={20}>
        {`começa com ${txt(v, 'inicio', '')}`}
      </Txt>
      <Txt x={380} y={104} size={20} fill={ROXO}>
        {txt(v, 'regra', '')}
      </Txt>
      <Txt x={380} y={148} size={20}>
        {`quer chegar a ${txt(v, 'fim', '')}`}
      </Txt>
      <Pergunta x={290} y={190} w={180} h={50} texto="tempo: ?" size={22} />
    </>
  )
}

/** Q20: as oito pessoas em roda, as duas brigadas separadas, e os três lugares da comissão. */
function Comissao({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', []).slice(0, 8)
  const tamanho = entre(num(v, 'tamanho', 3), 1, 4)
  const pos = (k: number) => {
    const t = ((-112.5 + (360 * k) / Math.max(1, nomes.length)) * Math.PI) / 180
    return [175 + 110 * Math.cos(t), 150 + 110 * Math.sin(t)] as const
  }
  const [a0, a1] = pos(0)
  const [b0, b1] = pos(1)
  const mx = (a0 + b0) / 2
  const my = (a1 + b1) / 2
  return (
    <>
      <path d={`M${p(a0)} ${p(a1)} L${p(b0)} ${p(b1)}`} stroke={VERMELHO} strokeWidth={4} />
      <path
        d={`M${p(mx - 9)} ${p(my - 9)} L${p(mx + 9)} ${p(my + 9)} M${p(mx + 9)} ${p(my - 9)} L${p(mx - 9)} ${p(my + 9)}`}
        stroke={VERMELHO}
        strokeWidth={4}
        strokeLinecap="round"
      />
      {numerados(nomes).map(([nome, k]) => {
        const [x, y] = pos(k)
        return (
          <g key={`n${k}`}>
            <circle
              cx={p(x)}
              cy={p(y)}
              r={30}
              fill={k < 2 ? ROSA_CLARO : AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={p(x)} y={p(y + 6)} size={16}>
              {nome}
            </Txt>
          </g>
        )
      })}
      <Txt x={410} y={70} size={20}>
        {`comissão de ${tamanho}`}
      </Txt>
      {contagem(tamanho).map((k) => (
        <rect
          key={`l${k}`}
          x={410 - (tamanho * 52 - 12) / 2 + k * 52}
          y={90}
          width={40}
          height={40}
          rx={8}
          fill="#fff"
          stroke={AZUL}
          strokeWidth={3}
          strokeDasharray="6 5"
        />
      ))}
      <Txt x={410} y={196} size={18} fill={VERMELHO}>
        {`${nomes[0] ?? ''} e ${nomes[1] ?? ''}:`}
      </Txt>
      <Txt x={410} y={222} size={18} fill={VERMELHO}>
        nunca juntos
      </Txt>
    </>
  )
}

/** Q21: os quatro montes de cartas, um por naipe. */
function Naipes({ v }: Readonly<{ v: Valores }>) {
  const naipes = lista<string>(v, 'naipes', []).slice(0, 4)
  const cada = num(v, 'cada', 13)
  return (
    <>
      {numerados(naipes).map(([naipe, k]) => {
        const x = 30 + k * 122
        return (
          <g key={`m${k}`}>
            <rect
              x={x + 8}
              y={34}
              width={92}
              height={130}
              rx={10}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={2.5}
            />
            <rect
              x={x}
              y={42}
              width={92}
              height={130}
              rx={10}
              fill={k % 2 === 0 ? AZUL_CLARO : ROSA_CLARO}
              stroke={TINTA}
              strokeWidth={3}
            />
            <rect
              x={x + 12}
              y={54}
              width={68}
              height={106}
              rx={6}
              fill="none"
              stroke="#fff"
              strokeWidth={3}
            />
            <Txt x={x + 46} y={202} size={20}>
              {naipe}
            </Txt>
            <Txt x={x + 46} y={226} size={17} fill={CINZA}>
              {`${cada} cartas`}
            </Txt>
          </g>
        )
      })}
      <Pergunta
        x={60}
        y={242}
        w={400}
        h={46}
        texto="quantas para garantir 4 do mesmo naipe?"
        size={19}
      />
    </>
  )
}

/** Q22: o balão com a frase, a placa com o nome de quem fala e a pergunta do contraexemplo. */
function Frase({ v }: Readonly<{ v: Valores }>) {
  const linhas = lista<string>(v, 'linhas', []).slice(0, 3)
  return (
    <>
      <rect
        x={20}
        y={20}
        width={480}
        height={126}
        rx={20}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
      />
      <path
        d="M80 145 L92 170 L104 145"
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d="M82 145 H102" stroke="#fff" strokeWidth={5} />
      {numerados(linhas).map(([l, k]) => (
        <Txt key={`l${k}`} x={44} y={74 + k * 42} size={24} anchor="start">
          {l}
        </Txt>
      ))}
      <Placa x={92} y={180} cor={ROXO} nome={txt(v, 'nome', '')} />
      <Pergunta x={190} y={180} w={300} h={50} texto={txt(v, 'pergunta', '')} size={21} />
    </>
  )
}

/** Q23: os dois quadrados do infográfico, com o lado 50% maior. */
function Infografico({ v }: Readonly<{ v: Valores }>) {
  const [a = 2, b = 3] = lista<number>(v, 'lados', [2, 3])
  const u = 150 / Math.max(a, b, 1)
  const la = a * u
  const lb = b * u
  const base = 236
  return (
    <>
      <path d={`M60 ${base} H460`} stroke={TINTA} strokeWidth={3} />
      <rect
        x={90}
        y={p(base - la)}
        width={p(la)}
        height={p(la)}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={p(90 + la / 2)} y={p(base - la / 2 + 8)} size={22}>
        {txt(v, 'antes', '')}
      </Txt>
      <rect
        x={260}
        y={p(base - lb)}
        width={p(lb)}
        height={p(lb)}
        fill={ROXO_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={p(260 + lb / 2)} y={p(base - lb / 2 + 8)} size={24}>
        {txt(v, 'depois', '')}
      </Txt>
      <Txt x={p(260 + lb / 2)} y={base + 28} size={18} fill={CINZA}>
        lado 50% maior
      </Txt>
      <Txt x={p(90 + la / 2)} y={base + 28} size={18} fill={CINZA}>
        vendas
      </Txt>
      <Pergunta x={40} y={26} w={190} h={50} texto={txt(v, 'pergunta', 'área: + ? %')} size={22} />
    </>
  )
}

/** Q24: o cubo n × n × n de cubinhos, com as três faces visíveis pintadas. */
function Cubo({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'n', 5), 2, 8)
  const s = 150
  const x0 = 50
  const y0 = 116
  const dx = 76
  const dy = -60
  const c = s / n
  const linhas: string[] = []
  for (const i of contagem(n + 1)) {
    const t = i * c
    linhas.push(`M${p(x0 + t)} ${y0} V${y0 + s}`, `M${x0} ${p(y0 + t)} H${x0 + s}`)
    linhas.push(`M${p(x0 + t)} ${y0} L${p(x0 + t + dx)} ${y0 + dy}`)
    linhas.push(`M${p(x0 + (t * dx) / s)} ${p(y0 + (t * dy) / s)} H${p(x0 + s + (t * dx) / s)}`)
    linhas.push(`M${x0 + s} ${p(y0 + t)} L${x0 + s + dx} ${p(y0 + t + dy)}`)
    linhas.push(`M${p(x0 + s + (t * dx) / s)} ${p(y0 + (t * dy) / s)} V${p(y0 + s + (t * dy) / s)}`)
  }
  return (
    <>
      <path
        d={`M${x0} ${y0} H${x0 + s} V${y0 + s} H${x0}Z`}
        fill={ROSA_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <path
        d={`M${x0} ${y0} L${x0 + dx} ${y0 + dy} H${x0 + s + dx} L${x0 + s} ${y0}Z`}
        fill="#fbcfe8"
        stroke={TINTA}
        strokeWidth={3}
      />
      <path
        d={`M${x0 + s} ${y0} L${x0 + s + dx} ${y0 + dy} V${y0 + s + dy} L${x0 + s} ${y0 + s}Z`}
        fill="#f9a8d4"
        stroke={TINTA}
        strokeWidth={3}
      />
      <path d={linhas.join(' ')} stroke={TINTA} strokeWidth={1.5} />
      <Txt x={410} y={84} size={26}>
        {`${n} × ${n} × ${n}`}
      </Txt>
      <Txt x={410} y={124} size={18} fill={CINZA}>
        faces de fora pintadas
      </Txt>
      <Pergunta x={320} y={170} w={180} h={50} texto="duas faces: ?" size={21} />
    </>
  )
}

/** Q25: a vela em cilindro e a vela em cone, com as medidas. */
function Velas({ v }: Readonly<{ v: Valores }>) {
  const [rc = 3, hc = 12] = lista<number>(v, 'cilindro', [3, 12])
  const [rk = 3, hk = 4] = lista<number>(v, 'cone', [3, 4])
  const k = 200 / Math.max(hc, hk, 1)
  const base = 256
  const cx = 130
  const rx = rc * k * 1
  const topo = base - hc * k
  const kx = 360
  const krx = rk * k
  return (
    <>
      <path
        d={`M${p(cx - rx)} ${p(topo)} V${base} A${p(rx)} 14 0 0 0 ${p(cx + rx)} ${base} V${p(topo)}`}
        fill={AMARELO_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <ellipse
        cx={cx}
        cy={p(topo)}
        rx={p(rx)}
        ry={14}
        fill="#fef3c7"
        stroke={TINTA}
        strokeWidth={3}
      />
      <path d={`M${cx} ${p(topo)} V${p(topo - 18)}`} stroke={TINTA} strokeWidth={3} />
      <path
        d={`M${p(cx - rx - 18)} ${p(topo)} V${base} M${p(cx - rx - 26)} ${p(topo)} H${p(cx - rx - 10)} M${p(cx - rx - 26)} ${base} H${p(cx - rx - 10)}`}
        stroke={CINZA}
        strokeWidth={2.5}
      />
      <Txt x={p(cx - rx - 26)} y={p((topo + base) / 2 + 6)} size={18} anchor="end">
        {`${hc} cm`}
      </Txt>
      <path d={`M${cx} ${p(topo)} H${p(cx + rx)}`} stroke={ROXO} strokeWidth={2.5} />
      <Txt x={p(cx + rx / 2)} y={p(topo + 34)} size={17} fill={ROXO}>
        {`${rc} cm`}
      </Txt>
      <path
        d={`M${p(kx - krx)} ${base} L${kx} ${p(base - hk * k)} L${p(kx + krx)} ${base} A${p(krx)} 14 0 0 1 ${p(kx - krx)} ${base}Z`}
        fill={ROSA_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <path
        d={`M${p(kx - krx)} ${base} A${p(krx)} 14 0 0 1 ${p(kx + krx)} ${base}`}
        fill="none"
        stroke={TINTA}
        strokeWidth={2}
        strokeDasharray="6 5"
      />
      <path d={`M${kx} ${base} H${p(kx + krx)}`} stroke={ROXO} strokeWidth={2.5} />
      <Txt x={p(kx + krx / 2)} y={base + 34} size={17} fill={ROXO}>
        {`${rk} cm`}
      </Txt>
      <path
        d={`M${p(kx + krx + 18)} ${p(base - hk * k)} V${base} M${p(kx + krx + 10)} ${p(base - hk * k)} H${p(kx + krx + 26)} M${p(kx + krx + 10)} ${base} H${p(kx + krx + 26)}`}
        stroke={CINZA}
        strokeWidth={2.5}
      />
      <Txt x={p(kx + krx + 30)} y={p(base - (hk * k) / 2 + 6)} size={18} anchor="start">
        {`${hk} cm`}
      </Txt>
      <Pergunta x={270} y={40} w={200} h={50} texto="quantos cones?" size={21} />
    </>
  )
}

/** Q26: as três falas, cada balão com a placa do nome embaixo, e a pergunta. */
function Falas({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', []).slice(0, 3)
  const falas = lista<string>(v, 'falas', [])
  const cores = [ROSA, AMARELO, VERDE]
  return (
    <>
      {numerados(nomes).map(([nome, k]) => {
        const x = 90 + k * 170
        const partes = linhasDaFala(falas[k] ?? '')
        return (
          <g key={`f${k}`}>
            <rect
              x={x - 78}
              y={20}
              width={156}
              height={90}
              rx={16}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3}
            />
            <path
              d={`M${x - 12} 109 L${x} 134 L${x + 12} 109`}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3}
              strokeLinejoin="round"
            />
            <path d={`M${x - 10} 109 H${x + 10}`} stroke="#fff" strokeWidth={4} />
            {numerados(partes).map(([parte, i]) => (
              <Txt key={`p${i}`} x={x} y={(partes.length === 1 ? 72 : 58) + i * 30} size={21}>
                {`${i === 0 ? '“' : ''}${parte}${i === partes.length - 1 ? '”' : ''}`}
              </Txt>
            ))}
            <Placa x={x} y={146} cor={cores[k] ?? AZUL} nome={nome} />
          </g>
        )
      })}
      <rect
        x={140}
        y={240}
        width={240}
        height={46}
        rx={12}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={260} y={270} size={20}>
        {txt(v, 'regra', '')}
      </Txt>
    </>
  )
}

/** Q27: o plano quadriculado com os três pontos ligados. */
function Plano({ v }: Readonly<{ v: Valores }>) {
  const pontos = lista<readonly number[]>(v, 'pontos', []).slice(0, 4)
  const nomes = lista<string>(v, 'nomes', [])
  const ox = 44
  const oy = 262
  const c = 30
  const X = (x: number) => ox + x * c
  const Y = (y: number) => oy - y * c
  const grade: string[] = []
  for (const i of contagem(8)) {
    grade.push(`M${X(i)} ${Y(0)} V${Y(7)}`, `M${X(0)} ${Y(i)} H${X(7)}`)
  }
  // O nome de cada vértice fica para fora do triângulo, na direção que sai do centro.
  const gx = pontos.reduce((t, [x = 0]) => t + x, 0) / Math.max(1, pontos.length)
  const gy = pontos.reduce((t, [, y = 0]) => t + y, 0) / Math.max(1, pontos.length)
  const rotulo = (x: number, y: number) => {
    const d = Math.hypot(x - gx, y - gy) || 1
    return [p(X(x) + (22 * (x - gx)) / d), p(Y(y) - (22 * (y - gy)) / d + 7)] as const
  }
  const poligono = pontos.map(([x = 0, y = 0]) => `${X(x)},${Y(y)}`).join(' ')
  return (
    <>
      <path d={grade.join(' ')} stroke={GRADE} strokeWidth={1.5} />
      <path
        d={`M${X(0)} ${Y(0)} H${X(7) + 10} M${X(0)} ${Y(0)} V${Y(7) - 10}`}
        stroke={TINTA}
        strokeWidth={3}
      />
      {contagem(8).map((i) => (
        <Txt key={`x${i}`} x={X(i)} y={oy + 22} size={16} fill={CINZA} weight={700}>
          {String(i)}
        </Txt>
      ))}
      {contagem(7).map((i) => (
        <Txt key={`y${i}`} x={ox - 12} y={Y(i + 1) + 6} size={16} fill={CINZA} weight={700}>
          {String(i + 1)}
        </Txt>
      ))}
      <polygon
        points={poligono}
        fill={ROXO_CLARO}
        stroke={ROXO}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      {numerados(pontos).map(([[x = 0, y = 0], k]) => (
        <g key={`p${k}`}>
          <circle cx={X(x)} cy={Y(y)} r={6} fill={TINTA} />
          <Txt x={rotulo(x, y)[0]} y={rotulo(x, y)[1]} size={20}>
            {nomes[k] ?? ''}
          </Txt>
        </g>
      ))}
      {numerados(pontos).map(([[x = 0, y = 0], k]) => (
        <Txt key={`t${k}`} x={392} y={72 + k * 34} size={21} anchor="start">
          {`${nomes[k] ?? ''}(${x}, ${y})`}
        </Txt>
      ))}
      <Pergunta x={320} y={196} w={180} h={50} texto="área: ?" size={22} />
    </>
  )
}

/** Q28: o quadro com os números e a regra. */
function Quadro({ v }: Readonly<{ v: Valores }>) {
  const de = num(v, 'de', 1)
  const ate = entre(num(v, 'ate', 10), de, de + 9)
  const n = ate - de + 1
  const passo = 400 / n
  return (
    <>
      <rect
        x={30}
        y={24}
        width={460}
        height={164}
        rx={12}
        fill="#1f4d3a"
        stroke="#8b5e34"
        strokeWidth={8}
      />
      {contagem(n).map((i) => (
        <Txt key={`n${i}`} x={p(60 + passo / 2 + i * passo)} y={94} size={28} fill="#fff">
          {String(de + i)}
        </Txt>
      ))}
      <Txt x={260} y={152} size={21} fill="#fef3c7">
        {txt(v, 'regra', '')}
      </Txt>
      <Pergunta x={150} y={220} w={220} h={50} texto="no fim sobra: ?" size={22} />
    </>
  )
}

/** Q29: o ingresso, as vendas e a regra de quanto se perde a cada real. */
function Cinema({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <path
        d="M40 60 H230 V96 A14 14 0 0 0 230 124 V160 H40 V124 A14 14 0 0 0 40 96Z"
        fill={AMARELO_CLARO}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d="M190 64 V156" stroke={TINTA} strokeWidth={2} strokeDasharray="5 5" />
      <Txt x={114} y={92} size={17} fill={CINZA}>
        ingresso
      </Txt>
      <Txt x={114} y={134} size={32}>
        {txt(v, 'preco', '')}
      </Txt>
      <Txt x={135} y={200} size={22}>
        {txt(v, 'vendidos', '')}
      </Txt>
      <rect
        x={258}
        y={60}
        width={240}
        height={60}
        rx={14}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={378} y={98} size={19}>
        {txt(v, 'regra', '')}
      </Txt>
      <Pergunta x={268} y={190} w={220} h={50} texto="maior receita: preço?" size={19} />
    </>
  )
}

/** Q30: a escada com os degraus numerados e a pessoa embaixo. */
function Escada({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'degraus', 8), 2, 10)
  const w = 360 / n
  const h = 208 / n
  const x0 = 80
  const y0 = 266
  let d = `M${x0} ${y0}`
  for (const k of contagem(n)) {
    d += ` V${p(y0 - (k + 1) * h)} H${p(x0 + (k + 1) * w)}`
  }
  d += ` V${y0}Z`
  return (
    <>
      <path d={d} fill="#e2e8f0" stroke={TINTA} strokeWidth={3} strokeLinejoin="round" />
      {contagem(n).map((k) => (
        <Txt
          key={`d${k}`}
          x={p(x0 + k * w + w / 2)}
          y={p(y0 - (k + 1) * h + 22)}
          size={16}
          fill={CINZA}
        >
          {String(k + 1)}
        </Txt>
      ))}
      <Pessoa x={42} y={186} cor={ROXO} />
      <Txt x={186} y={46} size={20}>
        {txt(v, 'regra', '')}
      </Txt>
      <Pergunta x={86} y={70} w={200} h={44} texto="quantos jeitos?" size={20} />
    </>
  )
}

export const DESENHOS_VISIONARIO_CANGURU_J: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'vcj-ciclista': Ciclista,
  'vcj-planilha': Planilha,
  'vcj-taxa': Taxa,
  'vcj-patinete': Patinete,
  'vcj-premio': Premio,
  'vcj-provas': Provas,
  'vcj-pa': Pa,
  'vcj-numeros': Numeros,
  'vcj-poligono': Poligono,
  'vcj-luz': Luz,
  'vcj-foto': Foto,
  'vcj-rampa': Rampa,
  'vcj-quiques': Quiques,
  'vcj-pizzas': Pizzas,
  'vcj-retas': Retas,
  'vcj-banco': Banco,
  'vcj-caixa': Caixa,
  'vcj-trajetoria': Trajetoria,
  'vcj-colonia': Colonia,
  'vcj-comissao': Comissao,
  'vcj-naipes': Naipes,
  'vcj-frase': Frase,
  'vcj-infografico': Infografico,
  'vcj-cubo': Cubo,
  'vcj-velas': Velas,
  'vcj-falas': Falas,
  'vcj-plano': Plano,
  'vcj-quadro': Quadro,
  'vcj-cinema': Cinema,
  'vcj-escada': Escada,
}
