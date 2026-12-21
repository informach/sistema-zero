import type { ReactNode } from 'react'
import { AZUL, AZUL_CLARO, CINZA, lista, num, TINTA, Txt, txt, type Valores } from './formas'

/**
 * Os desenhos da prova de base do Realizador, todos numa área de 520 × 300. Os parâmetros vêm do
 * conteúdo e só repetem o que o enunciado diz; nenhum desenho mostra a resposta (o que se pergunta
 * fica num quadro tracejado com um ponto de interrogação).
 */

const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
const r1 = (x: number) => Math.round(x * 10) / 10
/** "1,5 L" → 1,5; "3 m" → 3. */
const numeroDoTexto = (s: string, padrao: number) => {
  const x = Number.parseFloat(s.replace(/\./g, '').replace(',', '.'))
  return Number.isFinite(x) ? x : padrao
}

const SOL = '#ffc02e'
const VERDE = '#2fbf71'
const VERDE_CLARO = '#d9f2e3'
const ROSA = '#f368a6'
const CREME = '#fff7e6'
const LINHA_CLARA = '#9aa6be'

/** Uma seta reta de `de` até `para`, com a ponta em `para`. */
function Seta({
  de,
  para,
}: Readonly<{ de: readonly [number, number]; para: readonly [number, number] }>) {
  const [x1, y1] = de
  const [x2, y2] = para
  const a = Math.atan2(y2 - y1, x2 - x1)
  const bx = x2 - 11 * Math.cos(a),
    by = y2 - 11 * Math.sin(a)
  const px = 7 * Math.sin(a),
    py = 7 * Math.cos(a)
  return (
    <path
      d={`M${x1} ${y1} L${x2} ${y2} M${r1(bx + px)} ${r1(by - py)} L${x2} ${y2} L${r1(bx - px)} ${r1(by + py)}`}
      fill="none"
      stroke={CINZA}
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

/** O quadro tracejado do que a questão pergunta. */
function Pergunta({
  x,
  y,
  w,
  children,
  size = 22,
}: Readonly<{ x: number; y: number; w: number; children: ReactNode; size?: number }>) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={50}
        rx={14}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={3}
        strokeDasharray="10 8"
      />
      <Txt x={x + w / 2} y={y + 34} size={size} fill={AZUL}>
        {children}
      </Txt>
    </>
  )
}

/** Um cartão branco com contorno. */
function Cartao({
  x,
  y,
  w,
  h,
  fill = '#fff',
}: Readonly<{ x: number; y: number; w: number; h: number; fill?: string }>) {
  return (
    <rect x={x} y={y} width={w} height={h} rx={14} fill={fill} stroke={TINTA} strokeWidth={3} />
  )
}

/** O cupom da padaria com o total e a nota com que se pagou. */
function Troco({ v }: Readonly<{ v: Valores }>) {
  const compra = txt(v, 'compra', '23,40')
  const nota = txt(v, 'nota', '50,00')
  const dentes = contagem(6)
    .map((i) => `L${196 - i * 28} 212 L${182 - i * 28} 200`)
    .join(' ')
  return (
    <>
      <path
        d={`M40 30 H210 V200 ${dentes} L40 200 Z`}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Txt x={125} y={62} size={18} fill={CINZA} weight={700}>
        padaria
      </Txt>
      {[82, 102, 122].map((y, i) => (
        <rect key={y} x={60} y={y} width={i === 1 ? 90 : 120} height={8} rx={4} fill="#e2e8f0" />
      ))}
      <path d="M58 142 H192" stroke={CINZA} strokeWidth={2} strokeDasharray="6 5" />
      <Txt x={125} y={164} size={16} fill={CINZA} weight={700}>
        total
      </Txt>
      <Txt x={125} y={190} size={26} fill={AZUL}>
        {`R$ ${compra}`}
      </Txt>
      <rect
        x={262}
        y={46}
        width={226}
        height={118}
        rx={10}
        fill={VERDE_CLARO}
        stroke={TINTA}
        strokeWidth={3}
      />
      <rect
        x={274}
        y={58}
        width={202}
        height={94}
        rx={6}
        fill="none"
        stroke={VERDE}
        strokeWidth={2}
      />
      <circle cx={310} cy={105} r={22} fill="#fff" stroke={VERDE} strokeWidth={3} />
      <Txt x={406} y={116} size={28}>
        {`R$ ${nota}`}
      </Txt>
      <Pergunta x={282} y={214} w={196}>
        troco: R$ ?
      </Pergunta>
    </>
  )
}

/** A etiqueta com o preço e o selo do desconto. */
function Desconto({ v }: Readonly<{ v: Valores }>) {
  const preco = txt(v, 'preco', '85,00')
  const desconto = num(v, 'desconto', 10)
  return (
    <>
      <path
        d="M40 70 H240 L292 140 L240 210 H40 Z"
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <circle cx={254} cy={140} r={9} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <Txt x={135} y={124} size={18} fill={CINZA} weight={700}>
        panela de pressão
      </Txt>
      <Txt x={135} y={168} size={34}>
        {`R$ ${preco}`}
      </Txt>
      <circle cx={372} cy={78} r={46} fill={SOL} stroke={TINTA} strokeWidth={3} />
      <Txt x={372} y={84} size={28}>
        {`−${desconto}%`}
      </Txt>
      <Txt x={372} y={106} size={14} weight={700}>
        desconto
      </Txt>
      <Pergunta x={300} y={206} w={204} size={20}>
        com desconto: R$ ?
      </Pergunta>
    </>
  )
}

/** A garrafa e um copo; quantos copos ela enche fica em aberto. */
function Garrafa({ v }: Readonly<{ v: Valores }>) {
  const garrafa = txt(v, 'garrafa', '1,5 L')
  const copo = txt(v, 'copo', '250 mL')
  return (
    <>
      <rect
        x={96}
        y={24}
        width={48}
        height={18}
        rx={4}
        fill={AZUL}
        stroke={TINTA}
        strokeWidth={3}
      />
      <path
        d="M102 42 H138 V78 Q170 92 170 124 V246 Q170 262 154 262 H86 Q70 262 70 246 V124 Q70 92 102 78 Z"
        fill="#ffe3b8"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d="M72 140 H168 V246 Q168 260 154 260 H86 Q72 260 72 246 Z"
        fill="#ffb347"
        opacity={0.75}
      />
      <rect
        x={82}
        y={160}
        width={76}
        height={50}
        rx={8}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={120} y={194} size={24}>
        {garrafa}
      </Txt>
      <Seta de={[196, 160]} para={[250, 160]} />
      <path
        d="M272 110 H352 L342 232 H282 Z"
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d="M276 150 H348 L342 230 H282 Z" fill="#ffb347" opacity={0.75} />
      <Txt x={312} y={264} size={22}>
        {copo}
      </Txt>
      <Pergunta x={378} y={136} w={126} size={20}>
        copos: ?
      </Pergunta>
    </>
  )
}

/** O relógio da entrada, a duração do turno e a saída em aberto. */
function Turno({ v }: Readonly<{ v: Valores }>) {
  const inicio = txt(v, 'inicio', '7h40')
  const duracao = txt(v, 'duracao', '8 horas e 20 minutos')
  const [hs, ms] = inicio.split('h')
  const h = entre(Number(hs) || 0, 0, 23)
  const m = entre(Number(ms) || 0, 0, 59)
  const cx = 120,
    cy = 132,
    r = 92
  const ponteiro = (graus: number, comprimento: number) => {
    const a = ((graus - 90) * Math.PI) / 180
    return `M${cx} ${cy} L${r1(cx + comprimento * Math.cos(a))} ${r1(cy + comprimento * Math.sin(a))}`
  }
  const [linha1, linha2] = duracao.includes(' e ')
    ? [duracao.slice(0, duracao.indexOf(' e ')), duracao.slice(duracao.indexOf(' e ') + 1)]
    : [duracao, '']
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={TINTA} strokeWidth={4} />
      {contagem(12).map((k) => {
        const a = (k * 30 * Math.PI) / 180
        const dentro = k % 3 === 0 ? 74 : 80
        return (
          <path
            key={k}
            d={`M${r1(cx + dentro * Math.sin(a))} ${r1(cy - dentro * Math.cos(a))} L${r1(cx + 86 * Math.sin(a))} ${r1(cy - 86 * Math.cos(a))}`}
            stroke={TINTA}
            strokeWidth={k % 3 === 0 ? 4 : 2.5}
            strokeLinecap="round"
          />
        )
      })}
      <path
        d={ponteiro(((h % 12) + m / 60) * 30, 48)}
        stroke={TINTA}
        strokeWidth={7}
        strokeLinecap="round"
      />
      <path d={ponteiro(m * 6, 70)} stroke={AZUL} strokeWidth={4.5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={6} fill={TINTA} />
      <Txt x={cx} y={262} size={20} fill={CINZA} weight={700}>
        {`entrada: ${inicio}`}
      </Txt>
      <Cartao x={250} y={44} w={250} h={116} fill={AZUL_CLARO} />
      <Txt x={375} y={74} size={17} fill={CINZA} weight={700}>
        dura
      </Txt>
      <Txt x={375} y={104} size={24}>
        {linha1}
      </Txt>
      {linha2 ? (
        <Txt x={375} y={132} size={24}>
          {linha2}
        </Txt>
      ) : null}
      <Txt x={375} y={152} size={14} fill={CINZA} weight={700}>
        com o almoço incluído
      </Txt>
      <Pergunta x={270} y={200} w={210}>
        saída: ?
      </Pergunta>
    </>
  )
}

/** A tabela de horários da linha, com a saída e a chegada. */
function Onibus({ v }: Readonly<{ v: Valores }>) {
  const sai = txt(v, 'sai', '6h45')
  const chega = txt(v, 'chega', '7h30')
  return (
    <>
      <Cartao x={40} y={26} w={440} h={170} />
      <path d="M54 29 H466 Q477 29 477 40 V70 H43 V40 Q43 29 54 29 Z" fill={AZUL_CLARO} />
      <path d="M40 70 H480" stroke={TINTA} strokeWidth={3} />
      <Txt x={260} y={56} size={20}>
        horários da linha
      </Txt>
      <Txt x={64} y={116} size={22} anchor="start">
        sai do bairro
      </Txt>
      <Txt x={456} y={116} size={26} anchor="end" fill={AZUL}>
        {sai}
      </Txt>
      <path d="M60 134 H460" stroke={LINHA_CLARA} strokeWidth={2} />
      <Txt x={64} y={170} size={22} anchor="start">
        chega ao centro
      </Txt>
      <Txt x={456} y={170} size={26} anchor="end" fill={AZUL}>
        {chega}
      </Txt>
      <Pergunta x={140} y={224} w={240}>
        viagem: ? minutos
      </Pergunta>
    </>
  )
}

/** O chão do cômodo com as medidas dos lados e a caixa de piso. */
function Piso({ v }: Readonly<{ v: Valores }>) {
  const lado = txt(v, 'lado', '3 m')
  const outro = txt(v, 'outroLado', '4 m')
  const caixa = txt(v, 'caixa', '2 m²')
  const a = numeroDoTexto(outro, 4)
  const b = numeroDoTexto(lado, 3)
  const k = Math.min(240 / a, 180 / b)
  const w = r1(a * k),
    h = r1(b * k)
  const x0 = 60,
    y0 = 30
  return (
    <>
      <rect x={x0} y={y0} width={w} height={h} fill={CREME} stroke={TINTA} strokeWidth={4} />
      <Txt x={x0 + w / 2} y={y0 + h + 30} size={22}>
        {outro}
      </Txt>
      <Txt x={x0 - 10} y={y0 + h / 2 + 8} size={22} anchor="end">
        {lado}
      </Txt>
      <Txt x={x0 + w / 2} y={y0 + h / 2 + 7} size={18} fill={CINZA} weight={700}>
        chão do cômodo
      </Txt>
      <path
        d="M350 70 L380 48 H480 L450 70 Z"
        fill="#f1dfbf"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d="M450 70 L480 48 V118 L450 140 Z"
        fill="#e3c99a"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <rect x={350} y={70} width={100} height={70} fill="#f6e8cf" stroke={TINTA} strokeWidth={3} />
      <Txt x={400} y={100} size={14} fill={CINZA} weight={700}>
        cada caixa
      </Txt>
      <Txt x={400} y={126} size={20}>
        {`cobre ${caixa}`}
      </Txt>
      <Pergunta x={340} y={194} w={160}>
        caixas: ?
      </Pergunta>
    </>
  )
}

/** O mapa com as duas cidades, a linha entre elas e a escala. */
function Mapa({ v }: Readonly<{ v: Valores }>) {
  const mapa = txt(v, 'mapa', '3,5 cm')
  const escala = txt(v, 'escala', '1 cm = 2 km')
  const a = [96, 160] as const
  const b = [404, 76] as const
  return (
    <>
      <rect
        x={20}
        y={16}
        width={480}
        height={198}
        rx={16}
        fill="#e3f3e6"
        stroke={TINTA}
        strokeWidth={3}
      />
      <path d="M20 120 Q160 90 260 140 T500 110" fill="none" stroke="#fff" strokeWidth={10} />
      <path d="M220 16 Q240 110 200 214" fill="none" stroke="#fff" strokeWidth={8} />
      <path
        d="M330 214 Q350 160 420 150 T500 170"
        fill="none"
        stroke="#9fd3f0"
        strokeWidth={10}
        strokeLinecap="round"
      />
      <path
        d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`}
        stroke={AZUL}
        strokeWidth={4}
        strokeDasharray="10 7"
      />
      {[a, b].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={11} fill={ROSA} stroke={TINTA} strokeWidth={3} />
      ))}
      <Txt x={a[0]} y={a[1] + 36} size={18}>
        cidade A
      </Txt>
      <Txt x={b[0]} y={b[1] - 20} size={18}>
        cidade B
      </Txt>
      <rect
        x={196}
        y={90}
        width={92}
        height={34}
        rx={10}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={2.5}
      />
      <Txt x={242} y={114} size={20} fill={AZUL}>
        {mapa}
      </Txt>
      <path
        d="M36 250 H96 M36 242 V258 M96 242 V258"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Txt x={108} y={257} size={20} anchor="start">
        {escala}
      </Txt>
      <Pergunta x={290} y={232} w={214} size={20}>
        distância real: ?
      </Pergunta>
    </>
  )
}

/** O fim do mês com o dia de hoje e o começo do mês seguinte até o vencimento. */
function Calendario({ v }: Readonly<{ v: Valores }>) {
  const hoje = entre(Math.floor(num(v, 'hoje', 27)), 1, 31)
  const fim = entre(Math.floor(num(v, 'fim', 30)), hoje, 31)
  const vence = entre(Math.floor(num(v, 'vence', 10)), 1, 31)
  const dias = fim - hoje + 1
  const esteMes =
    dias <= 5
      ? contagem(dias).map((i) => String(hoje + i))
      : [String(hoje), String(hoje + 1), String(hoje + 2), '…', String(fim)]
  const seguinte =
    vence <= 5 ? contagem(vence).map((i) => String(i + 1)) : ['1', '2', '3', '…', String(vence)]
  const largura = 58
  const linha = (
    dias: readonly string[],
    y: number,
    marcado: string,
    cor: string,
    rotulo: string,
  ) =>
    dias.map((d, i) => {
      const x = 150 + i * (largura + 8)
      const destaque = d === marcado
      return (
        <g key={`${y}-${d}`}>
          {d === '…' ? (
            <Txt x={x + largura / 2} y={y + 34} size={24} fill={CINZA}>
              …
            </Txt>
          ) : (
            <>
              <rect
                x={x}
                y={y}
                width={largura}
                height={50}
                rx={10}
                fill={destaque ? cor : '#fff'}
                stroke={TINTA}
                strokeWidth={3}
              />
              <Txt x={x + largura / 2} y={y + 34} size={24}>
                {d}
              </Txt>
            </>
          )}
          {destaque ? (
            <Txt x={x + largura / 2} y={y + 72} size={16} fill={CINZA} weight={700}>
              {rotulo}
            </Txt>
          ) : null}
        </g>
      )
    })
  return (
    <>
      <Txt x={20} y={58} size={16} anchor="start" fill={CINZA} weight={700}>
        {`mês de ${fim} dias`}
      </Txt>
      {linha(esteMes, 26, String(hoje), AZUL_CLARO, 'hoje')}
      <Txt x={20} y={154} size={16} anchor="start" fill={CINZA} weight={700}>
        mês seguinte
      </Txt>
      {linha(seguinte, 122, String(vence), '#fde3ef', 'vence')}
      <Pergunta x={150} y={234} w={220}>
        faltam: ? dias
      </Pergunta>
    </>
  )
}

/** As pessoas da excursão, em bolinhas, e uma van com a lotação. */
function Vans({ v }: Readonly<{ v: Valores }>) {
  const pessoas = entre(Math.floor(num(v, 'pessoas', 50)), 1, 60)
  const porVan = Math.floor(num(v, 'porVan', 12))
  return (
    <>
      {contagem(pessoas).map((i) => (
        <circle
          key={i}
          cx={40 + (i % 10) * 22}
          cy={40 + Math.floor(i / 10) * 22}
          r={8}
          fill={AZUL_CLARO}
          stroke={TINTA}
          strokeWidth={2}
        />
      ))}
      <Txt x={139} y={170} size={22}>
        {`${pessoas} pessoas`}
      </Txt>
      <path
        d="M290 150 V82 Q290 66 306 66 H430 Q446 66 456 82 L484 118 V150 Z"
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {[304, 346, 388].map((x) => (
        <rect
          key={x}
          x={x}
          y={78}
          width={34}
          height={30}
          rx={5}
          fill={AZUL_CLARO}
          stroke={TINTA}
          strokeWidth={2.5}
        />
      ))}
      <path
        d="M432 78 H448 L470 108 H432 Z"
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path d="M290 126 H484" stroke={SOL} strokeWidth={6} />
      {[326, 446].map((x) => (
        <circle key={x} cx={x} cy={152} r={15} fill={TINTA} stroke="#fff" strokeWidth={3} />
      ))}
      <Txt x={387} y={200} size={20}>
        {`até ${porVan} pessoas`}
      </Txt>
      <Pergunta x={170} y={232} w={180}>
        vans: ?
      </Pergunta>
    </>
  )
}

/** Três colunas com o gasto de cada mês; a média fica em aberto. */
function Gastos({ v }: Readonly<{ v: Valores }>) {
  const meses = lista<string>(v, 'meses', ['março', 'abril', 'maio'])
  const gastos = lista<number>(v, 'gastos', [210, 190, 260])
  const maior = Math.max(1, ...gastos)
  const base = 236
  return (
    <>
      <path d={`M30 ${base} H320`} stroke={TINTA} strokeWidth={3} strokeLinecap="round" />
      {gastos.slice(0, 4).map((g, i) => {
        const x = 46 + i * 92
        const h = r1((g / maior) * 160)
        return (
          <g key={`${meses[i] ?? i}`}>
            <rect
              x={x}
              y={base - h}
              width={70}
              height={h}
              rx={6}
              fill={AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={3}
            />
            <Txt x={x + 35} y={base - h - 10} size={20}>
              {`R$ ${g}`}
            </Txt>
            <Txt x={x + 35} y={base + 26} size={18} fill={CINZA} weight={700}>
              {meses[i] ?? ''}
            </Txt>
          </g>
        )
      })}
      <Txt x={420} y={90} size={18} fill={CINZA} weight={700}>
        gasto com
      </Txt>
      <Txt x={420} y={114} size={18} fill={CINZA} weight={700}>
        transporte
      </Txt>
      <Pergunta x={340} y={150} w={164}>
        média: R$ ?
      </Pergunta>
    </>
  )
}

/** Uma xícara medidora, com a boca em (x, y). */
function Xicara({ x, y, cor = '#fff' }: Readonly<{ x: number; y: number; cor?: string }>) {
  return (
    <>
      <path
        d={`M${x} ${y} H${x + 40} L${x + 34} ${y + 40} H${x + 6} Z`}
        fill={cor}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d={`M${x + 38} ${y + 10} Q${x + 54} ${y + 12} ${x + 36} ${y + 28}`}
        fill="none"
        stroke={TINTA}
        strokeWidth={3}
      />
    </>
  )
}

/** A receita para poucas pessoas e a mesma receita para mais gente. */
function Receita({ v }: Readonly<{ v: Valores }>) {
  const xicaras = entre(Math.floor(num(v, 'xicaras', 2)), 1, 4)
  const pessoas = num(v, 'pessoas', 4)
  const novas = num(v, 'novas', 10)
  const x0 = 125 - (xicaras * 52 - 12) / 2
  return (
    <>
      <Cartao x={30} y={50} w={190} h={160} />
      {contagem(xicaras).map((i) => (
        <Xicara key={i} x={x0 + i * 52} y={72} cor={CREME} />
      ))}
      <Txt x={125} y={150} size={20} fill={CINZA} weight={700}>
        {`${xicaras} xícaras`}
      </Txt>
      <Txt x={125} y={186} size={24}>
        {`${pessoas} pessoas`}
      </Txt>
      <Seta de={[234, 130]} para={[288, 130]} />
      <rect
        x={302}
        y={50}
        width={190}
        height={160}
        rx={14}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={4}
        strokeDasharray="10 8"
      />
      <Txt x={397} y={124} size={28} fill={AZUL}>
        ? xícaras
      </Txt>
      <Txt x={397} y={186} size={24}>
        {`${novas} pessoas`}
      </Txt>
      <Txt x={260} y={256} size={20} fill={CINZA} weight={700}>
        a mesma receita de arroz
      </Txt>
    </>
  )
}

/** O pacote com peso e preço, e a balança com 1 kg e o preço em aberto. */
function Pacote({ v }: Readonly<{ v: Valores }>) {
  const peso = txt(v, 'peso', '400 g')
  const preco = txt(v, 'preco', '6,00')
  return (
    <>
      <path
        d="M52 60 L62 46 H188 L198 60 V236 Q198 246 188 246 H62 Q52 246 52 236 Z"
        fill="#ffe6a3"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d="M52 76 H198" stroke={TINTA} strokeWidth={2.5} />
      <Txt x={125} y={116} size={20} fill={CINZA} weight={700}>
        biscoito
      </Txt>
      <Txt x={125} y={160} size={34}>
        {peso}
      </Txt>
      <rect
        x={70}
        y={184}
        width={110}
        height={40}
        rx={10}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={125} y={212} size={22} fill={AZUL}>
        {`R$ ${preco}`}
      </Txt>
      <Seta de={[216, 150]} para={[268, 150]} />
      <path d="M300 176 H484" stroke={TINTA} strokeWidth={5} strokeLinecap="round" />
      <path d="M392 176 V194" stroke={TINTA} strokeWidth={5} />
      <rect
        x={316}
        y={194}
        width={152}
        height={52}
        rx={12}
        fill="#e2e8f0"
        stroke={TINTA}
        strokeWidth={3}
      />
      <rect
        x={350}
        y={204}
        width={84}
        height={32}
        rx={6}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={2}
      />
      <Txt x={392} y={228} size={22}>
        1 kg
      </Txt>
      <Pergunta x={304} y={100} w={176}>
        preço: R$ ?
      </Pergunta>
    </>
  )
}

/** A TV, o preço à vista e as parcelas. */
function Parcelado({ v }: Readonly<{ v: Valores }>) {
  const avista = txt(v, 'avista', '1.500')
  const parcelas = num(v, 'parcelas', 10)
  const parcela = txt(v, 'parcela', '165')
  return (
    <>
      <rect
        x={200}
        y={14}
        width={120}
        height={80}
        rx={8}
        fill="#1e2a44"
        stroke={TINTA}
        strokeWidth={3}
      />
      <rect x={210} y={24} width={100} height={60} rx={4} fill={AZUL_CLARO} />
      <path
        d="M250 94 L242 110 H278 L270 94"
        fill={CINZA}
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Cartao x={24} y={124} w={220} h={92} />
      <Txt x={134} y={156} size={18} fill={CINZA} weight={700}>
        à vista
      </Txt>
      <Txt x={134} y={196} size={30}>
        {`R$ ${avista}`}
      </Txt>
      <Cartao x={276} y={124} w={220} h={92} />
      <Txt x={386} y={156} size={18} fill={CINZA} weight={700}>
        parcelado
      </Txt>
      <Txt x={386} y={196} size={28}>
        {`${parcelas} × R$ ${parcela}`}
      </Txt>
      <Pergunta x={150} y={238} w={220}>
        a mais: R$ ?
      </Pergunta>
    </>
  )
}

/** O gráfico de barras de quadradinhos, com a legenda de quanto vale cada um. */
function Grafico({ v }: Readonly<{ v: Valores }>) {
  const vale = num(v, 'quadradinho', 50)
  const sabado = entre(Math.floor(num(v, 'sabado', 7)), 1, 7)
  const lado = 26
  const base = 228
  const barras = [
    { dia: 'sexta', n: Math.max(1, sabado - 3), destaque: false },
    { dia: 'sábado', n: sabado, destaque: true },
    { dia: 'domingo', n: Math.max(1, sabado - 2), destaque: false },
  ]
  return (
    <>
      <path d={`M40 ${base} H310`} stroke={TINTA} strokeWidth={3} strokeLinecap="round" />
      {barras.map((b, i) => {
        const x = 70 + i * 88
        return (
          <g key={b.dia}>
            {contagem(b.n).map((k) => (
              <rect
                key={k}
                x={x}
                y={base - (k + 1) * lado}
                width={lado}
                height={lado}
                fill={b.destaque ? AZUL_CLARO : '#f1f5f9'}
                stroke={b.destaque ? TINTA : LINHA_CLARA}
                strokeWidth={2.5}
              />
            ))}
            <Txt
              x={x + lado / 2}
              y={base + 26}
              size={18}
              fill={b.destaque ? TINTA : CINZA}
              weight={700}
            >
              {b.dia}
            </Txt>
          </g>
        )
      })}
      <rect
        x={344}
        y={46}
        width={lado}
        height={lado}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={2.5}
      />
      <Txt x={380} y={66} size={20} anchor="start">
        {`= ${vale} pessoas`}
      </Txt>
      <Txt x={420} y={110} size={16} fill={CINZA} weight={700}>
        visitantes da feira
      </Txt>
      <Pergunta x={334} y={160} w={170}>
        sábado: ?
      </Pergunta>
    </>
  )
}

/** As etiquetas dos itens iguais e a cesta; o total aproximado fica em aberto. */
function Compras({ v }: Readonly<{ v: Valores }>) {
  const itens = entre(Math.floor(num(v, 'itens', 4)), 1, 5)
  const preco = txt(v, 'preco', '19,90')
  const passo = 118
  const x0 = 260 - (itens * passo - 18) / 2
  return (
    <>
      {contagem(itens).map((i) => {
        const x = x0 + i * passo
        return (
          <g key={i}>
            <path
              d={`M${x + 14} 34 H${x + 100} V104 H${x + 14} L${x} 69 Z`}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3}
              strokeLinejoin="round"
            />
            <circle cx={x + 16} cy={69} r={5} fill="#fff" stroke={TINTA} strokeWidth={2.5} />
            <Txt x={x + 58} y={77} size={18}>
              {`R$ ${preco}`}
            </Txt>
          </g>
        )
      })}
      <path
        d="M150 138 H370 L350 218 H170 Z"
        fill={SOL}
        stroke={TINTA}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {[200, 240, 280, 320].map((x) => (
        <path key={x} d={`M${x} 146 V210`} stroke={TINTA} strokeWidth={2} opacity={0.5} />
      ))}
      <path d="M190 138 Q260 92 330 138" fill="none" stroke={TINTA} strokeWidth={4} />
      <Pergunta x={140} y={236} w={240} size={20}>
        total: perto de R$ ?
      </Pergunta>
    </>
  )
}

export const DESENHOS_REALIZADOR_BASE: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'rb-troco': Troco,
  'rb-desconto': Desconto,
  'rb-garrafa': Garrafa,
  'rb-turno': Turno,
  'rb-onibus': Onibus,
  'rb-piso': Piso,
  'rb-mapa': Mapa,
  'rb-calendario': Calendario,
  'rb-vans': Vans,
  'rb-gastos': Gastos,
  'rb-receita': Receita,
  'rb-pacote': Pacote,
  'rb-parcelado': Parcelado,
  'rb-grafico': Grafico,
  'rb-compras': Compras,
}
