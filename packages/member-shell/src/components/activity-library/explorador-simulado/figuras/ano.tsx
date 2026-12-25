import type { AnoFigura } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import { ANO_NOME, FiguraDoAno } from '../../games/explorador/ano-figuras'
import { rostoDaFamilia } from '../../rostos-da-familia'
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
const contagem = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i)

const ROSA = '#f368a6'
const VERMELHO = '#ef4444'
const CORES: Readonly<Record<string, string>> = {
  azul: '#3b82f6',
  amarela: '#ffc02e',
  verde: '#16a34a',
  vermelha: VERMELHO,
}

/**
 * Os desenhos do conteúdo do ano nas provas do Explorador, todos numa área de 520 × 300. Os
 * parâmetros vêm do conteúdo; nenhum desenho mostra a resposta.
 */

function Peca({
  nome,
  x,
  y,
  lado,
}: Readonly<{ nome: string; x: number; y: number; lado: number }>) {
  if (!(nome in ANO_NOME)) return null
  return (
    <svg x={x} y={y} width={lado} height={lado} viewBox="0 0 100 100" aria-hidden="true">
      <FiguraDoAno nome={nome as AnoFigura} lado={100} />
    </svg>
  )
}

/** O papel de uma caixa aberta. */
function Planificacao({ v }: Readonly<{ v: Valores }>) {
  return <Peca nome={txt(v, 'figura', 'planta-cubo')} x={130} y={20} lado={260} />
}

/** Uma malha com o espelho em pé no meio: só a metade da esquerda vem pintada. */
function Espelho({ v }: Readonly<{ v: Valores }>) {
  const colunas = num(v, 'colunas', 4)
  const linhas = num(v, 'linhas', 4)
  const pintadas = lista<number>(v, 'pintadas', [])
  const lado = Math.min(58, 250 / linhas)
  const x0 = 260 - colunas * lado
  const y0 = 150 - (linhas * lado) / 2
  return (
    <>
      {contagem(linhas * colunas * 2).map((i) => {
        const c = i % (colunas * 2)
        const l = Math.floor(i / (colunas * 2))
        const cheia = c < colunas && pintadas.includes(l * colunas + c)
        return (
          <rect
            key={`c${i}`}
            x={x0 + c * lado}
            y={y0 + l * lado}
            width={lado}
            height={lado}
            fill={cheia ? AZUL : '#fff'}
            stroke={cheia ? TINTA : '#b8c4d9'}
            strokeWidth={cheia ? 2.5 : 1.5}
          />
        )
      })}
      <path d={`M260 ${y0 - 16}V${y0 + linhas * lado + 16}`} stroke={ROSA} strokeWidth={7} />
    </>
  )
}

/** Uma mesa com as cadeiras em volta; quantas mesas há fica escrito. */
function Mesas({ v }: Readonly<{ v: Valores }>) {
  const lugares = num(v, 'lugares', 4)
  return (
    <>
      {contagem(lugares).map((i) => (
        <g key={`l${i}`} transform={`rotate(${(360 / lugares) * i} 260 120)`}>
          <rect
            x={236}
            y={14}
            width={48}
            height={30}
            rx={9}
            fill="#fbbf24"
            stroke={TINTA}
            strokeWidth={3.5}
          />
        </g>
      ))}
      <circle cx={260} cy={120} r={64} fill="#d9a066" stroke={TINTA} strokeWidth={4} />
      <circle cx={260} cy={120} r={48} fill="#e9bd8b" />
      <Txt x={260} y={280} size={32}>
        {num(v, 'mesas', 6)} mesas iguais
      </Txt>
    </>
  )
}

/** Um relógio de ponteiros. */
function Relogio({ v }: Readonly<{ v: Valores }>) {
  const h = num(v, 'h', 2)
  const m = num(v, 'm', 0)
  return (
    <>
      <circle cx={260} cy={150} r={136} fill="#fff" stroke={AZUL} strokeWidth={10} />
      {contagem(60).map((i) => (
        <path
          key={`t${i}`}
          d={`M260 ${i % 5 ? 26 : 22}V34`}
          stroke={i % 5 ? CINZA : TINTA}
          strokeWidth={i % 5 ? 1.5 : 4}
          transform={`rotate(${i * 6} 260 150)`}
        />
      ))}
      {contagem(12).map((i) => {
        const a = ((i + 1) * Math.PI) / 6
        return (
          <Txt key={`h${i}`} x={260 + 98 * Math.sin(a)} y={159 - 98 * Math.cos(a)} size={26}>
            {i + 1}
          </Txt>
        )
      })}
      <path
        d="M260 150V98"
        stroke={TINTA}
        strokeWidth={11}
        strokeLinecap="round"
        transform={`rotate(${(h % 12) * 30 + m / 2} 260 150)`}
      />
      <path
        d="M260 150V76"
        stroke="#f97316"
        strokeWidth={7}
        strokeLinecap="round"
        transform={`rotate(${m * 6} 260 150)`}
      />
      <circle cx={260} cy={150} r={9} fill={TINTA} />
    </>
  )
}

/** Um saco transparente com bolas de várias cores, misturadas (contar é da criança). */
function Saco({ v }: Readonly<{ v: Valores }>) {
  const cores = lista<string>(v, 'cores', [])
  const quantos = lista<number>(v, 'quantos', [])
  const sobra = cores.map((cor, i) => ({ cor, n: quantos[i] ?? 0 }))
  const bolas: string[] = []
  while (sobra.some((s) => s.n > 0) && bolas.length < 16)
    for (const s of sobra)
      if (s.n > 0) {
        bolas.push(s.cor)
        s.n -= 1
      }
  /** Os lugares das bolas, em fileiras de 3, 4, 4 e 5. */
  const lugares = [3, 4, 4, 5].flatMap((n, fileira) =>
    contagem(n).map((c) => ({ x: 260 + (c - (n - 1) / 2) * 50, y: 98 + fileira * 48 })),
  )
  return (
    <>
      <path
        d="M212 56 C120 110 116 288 180 288 H340 C404 288 400 110 308 56Z"
        fill="#fdf3dc"
        stroke={TINTA}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <path
        d="M204 26 Q260 52 316 26 L306 58 H214Z"
        fill="#d9a066"
        stroke={TINTA}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      {lugares.slice(0, bolas.length).map(({ x, y }, i) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={21}
          fill={CORES[bolas[i] ?? ''] ?? CINZA}
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
    </>
  )
}

/** A reta com risquinhos: só as pontas levam número, e a bandeira marca o lugar perguntado. */
function Reta({ v }: Readonly<{ v: Valores }>) {
  const de = num(v, 'de', 0)
  const ate = num(v, 'ate', 100)
  const passo = Math.max(1, num(v, 'passo', 10))
  const n = Math.round((ate - de) / passo)
  const x = (valor: number) => 42 + ((valor - de) / (ate - de)) * 436
  const bandeira = x(num(v, 'marca', de))
  return (
    <>
      <path d="M22 180H498" stroke={TINTA} strokeWidth={5} strokeLinecap="round" />
      {contagem(n + 1).map((i) => {
        const ponta = i === 0 || i === n
        const px = x(de + i * passo)
        return (
          <g key={`r${i}`}>
            <path
              d={`M${px} ${ponta ? 158 : 166}V${ponta ? 202 : 194}`}
              stroke={TINTA}
              strokeWidth={ponta ? 5 : 3.5}
            />
            {ponta ? (
              <Txt x={px} y={240} size={30}>
                {de + i * passo}
              </Txt>
            ) : null}
          </g>
        )
      })}
      <path d={`M${bandeira} 180V74`} stroke={TINTA} strokeWidth={5} />
      <path
        d={`M${bandeira} 74H${bandeira + 48}L${bandeira + 36} 92L${bandeira + 48} 110H${bandeira}Z`}
        fill={VERMELHO}
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
    </>
  )
}

/** Figuras planas soltas num mural, em duas fileiras. */
function FigurasPlanas({ v }: Readonly<{ v: Valores }>) {
  const figuras = lista<string>(v, 'figuras', []).slice(0, 8)
  const emCima = Math.ceil(figuras.length / 2)
  return figuras.map((nome, i) => {
    const l = i < emCima ? 0 : 1
    const n = l ? figuras.length - emCima : emCima
    const c = l ? i - emCima : i
    return (
      <Peca key={nome} nome={nome} x={260 + (c - n / 2) * 126 + 8} y={26 + l * 136} lado={110} />
    )
  })
}

/** As uvas do começo, em fileiras. */
function Uvas({ v }: Readonly<{ v: Valores }>) {
  const total = Math.min(24, num(v, 'total', 18))
  const n = num(v, 'porFileira', 6)
  const linhas = Math.ceil(total / n)
  return contagem(total).map((i) => {
    const x = 260 + ((i % n) - (n - 1) / 2) * 72
    const y = 156 + (Math.floor(i / n) - (linhas - 1) / 2) * 84
    return (
      <g key={`u${i}`}>
        <path d={`M${x} ${y - 24}q2 -12 10 -14`} stroke="#4d7c0f" strokeWidth={5} fill="none" />
        <ellipse cx={x} cy={y} rx={24} ry={27} fill="#8b5cf6" stroke={TINTA} strokeWidth={3.5} />
        <ellipse cx={x - 8} cy={y - 9} rx={5} ry={7} fill="#ddd6fe" />
      </g>
    )
  })
}

/** Os cartões das pistas, um embaixo do outro. */
function Pistas({ v }: Readonly<{ v: Valores }>) {
  return lista<string>(v, 'pistas', [])
    .slice(0, 3)
    .map((pista, i) => (
      <g key={pista}>
        <rect
          x={30}
          y={18 + i * 92}
          width={460}
          height={78}
          rx={16}
          fill="#fff6d6"
          stroke={TINTA}
          strokeWidth={3.5}
        />
        <circle cx={76} cy={57 + i * 92} r={24} fill={AZUL} />
        <Txt x={76} y={67 + i * 92} size={28} fill="#fff">
          {i + 1}
        </Txt>
        <Txt x={118} y={66 + i * 92} size={25} anchor="start">
          {pista}
        </Txt>
      </g>
    ))
}

/** A jarra e o copo, cada um com a etiqueta de quanto leva. */
function Jarra({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <path d="M262 96h34a26 44 0 0 1 0 110h-34" fill="none" stroke={TINTA} strokeWidth={14} />
      <path
        d="M96 34H270L254 276H112Z"
        fill="#fff"
        stroke={TINTA}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <path d="M101 74H267L254 273H112Z" fill="#fdba74" />
      <path
        d="M96 34H270L254 276H112Z"
        fill="none"
        stroke={TINTA}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <rect
        x={136}
        y={138}
        width={94}
        height={58}
        rx={12}
        fill="#fff"
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={183} y={178} size={32}>
        {num(v, 'litros', 2)} L
      </Txt>
      <path
        d="M374 152H478L468 276H384Z"
        fill="#fdba74"
        stroke={TINTA}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <Txt x={426} y={134} size={30}>
        {num(v, 'copo', 250)} mL
      </Txt>
    </>
  )
}

/** A conta armada, com o ponto de interrogação no lugar do resultado. */
function Conta({ v }: Readonly<{ v: Valores }>) {
  /** Centena, dezena e unidade, cada uma na sua coluna (casa vazia não aparece). */
  const linha = (n: number, y: number) =>
    [100, 10, 1].map((casa, coluna) =>
      n < casa ? null : (
        <Txt key={casa} x={212 + coluna * 70} y={y} size={76}>
          {Math.floor(n / casa) % 10}
        </Txt>
      ),
    )
  return (
    <>
      {linha(num(v, 'a', 0), 86)}
      <Txt x={132} y={170} size={70} fill={VERMELHO}>
        {txt(v, 'sinal', '+') === '-' ? '−' : '+'}
      </Txt>
      {linha(num(v, 'b', 0), 172)}
      <path d="M104 196H398" stroke={TINTA} strokeWidth={6} strokeLinecap="round" />
      <Txt x={282} y={276} size={76} fill={AZUL}>
        ?
      </Txt>
    </>
  )
}

function Rosto({
  x,
  y,
  r,
  cor,
  nome = '',
}: Readonly<{ x: number; y: number; r: number; cor: string; nome?: string }>) {
  const oficial = rostoDaFamilia(nome)
  if (oficial)
    return <image href={oficial} x={x - r} y={y - r} width={2 * r} height={2 * r} aria-hidden />
  return (
    <g>
      <path
        d={`M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0z`}
        fill={cor}
        stroke={TINTA}
        strokeWidth={3}
      />
      <circle cx={x} cy={y + r * 0.1} r={r * 0.84} fill="#f2c49b" stroke={TINTA} strokeWidth={3} />
      <path
        d={`M${x - r * 0.84} ${y - r * 0.05}q${r * 0.8} ${-r * 0.75} ${r * 1.68} 0a${r * 0.84} ${r * 0.84} 0 0 0 ${-r * 1.68} 0z`}
        fill={cor}
      />
      <circle cx={x - r * 0.32} cy={y + r * 0.18} r={r * 0.09} fill={TINTA} />
      <circle cx={x + r * 0.32} cy={y + r * 0.18} r={r * 0.09} fill={TINTA} />
      <path
        d={`M${x - r * 0.24} ${y + r * 0.46}q${r * 0.24} ${r * 0.2} ${r * 0.48} 0`}
        stroke={TINTA}
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
    </g>
  )
}
const CABELOS = ['#5b3a21', '#1f2937', '#c2762e', '#7c2d12', '#374151']

/** Quem fala, com o balão, e quem está calado. */
function Baloes({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', [])
  const falas = lista<string>(v, 'falas', [])
  const calados = lista<string>(v, 'calados', [])
  const todos: readonly ReactNode[] = [...nomes, ...calados].map((nome, i) => {
    const x = 56 + i * 102
    const fala = falas[i]
    return (
      <g key={nome}>
        {fala ? (
          <>
            <path
              d={`M${x - 48} 26h96a10 10 0 0 1 10 10v76a10 10 0 0 1 -10 10h-38l-10 18l-10 -18h-38a10 10 0 0 1 -10 -10v-76a10 10 0 0 1 10 -10z`}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={3}
              strokeLinejoin="round"
              transform={`translate(${x} 0) scale(0.86 1) translate(${-x} 0)`}
            />
            {quebra(fala).map((parte, l, partes) => (
              <Txt
                key={parte}
                x={x}
                y={81 + (l - (partes.length - 1) / 2) * 28}
                size={parte.length > 7 ? 21 : 24}
              >
                {parte}
              </Txt>
            ))}
          </>
        ) : null}
        <Rosto x={x} y={196} r={46} cor={CABELOS[i % CABELOS.length] ?? TINTA} nome={nome} />
        <Txt x={x} y={276} size={28}>
          {nome}
        </Txt>
      </g>
    )
  })
  return <>{todos}</>
}
/** "Não fui eu." em duas linhas: a fala cabe no balão estreito. */
function quebra(fala: string): string[] {
  const palavras = fala.split(' ')
  const meio = Math.ceil(palavras.length / 2)
  return [palavras.slice(0, meio).join(' '), palavras.slice(meio).join(' ')].filter(Boolean)
}

/** A casa, a escola e a rua entre as duas, com a ida e a volta. */
function IdaVolta({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <path
        d="M24 150L78 100L132 150V226H24Z"
        fill="#fbbf24"
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path d="M12 156L78 94L144 156" fill="none" stroke={VERMELHO} strokeWidth={13} />
      <rect x={62} y={176} width={32} height={50} fill="#7a5a2b" stroke={TINTA} strokeWidth={3} />
      <rect
        x={376}
        y={112}
        width={128}
        height={114}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={4}
      />
      <path d="M440 112V56h42l-10 14l10 14h-42" fill={VERMELHO} stroke={TINTA} strokeWidth={3.5} />
      {[392, 462].map((x) => (
        <rect
          key={x}
          x={x}
          y={130}
          width={26}
          height={26}
          fill="#fff"
          stroke={TINTA}
          strokeWidth={3}
        />
      ))}
      <rect x={424} y={176} width={32} height={50} fill="#7a5a2b" stroke={TINTA} strokeWidth={3} />
      <path d="M0 236H520" stroke={CINZA} strokeWidth={18} />
      <path d="M8 236H520" stroke="#fff" strokeWidth={3} strokeDasharray="18 14" />
      <path
        d="M160 142H346M330 128L348 142L330 156"
        fill="none"
        stroke={AZUL}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M348 190H162M178 176L160 190L178 204"
        fill="none"
        stroke="#0f7a3f"
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Txt x={254} y={118} size={30}>
        {num(v, 'metros', 500)} metros
      </Txt>
      <Txt x={78} y={280} size={26}>
        casa
      </Txt>
      <Txt x={440} y={280} size={26}>
        escola
      </Txt>
    </>
  )
}

/** Os pacotes, com quantas figurinhas vêm em cada um, e os amigos que vão repartir. */
function Pacotes({ v }: Readonly<{ v: Valores }>) {
  const pacotes = Math.min(6, num(v, 'pacotes', 5))
  const amigos = Math.min(5, num(v, 'amigos', 3))
  return (
    <>
      {contagem(pacotes).map((i) => {
        const x = 260 + (i - pacotes / 2) * 96 + 8
        return (
          <g key={`p${i}`}>
            <path
              d={`M${x} 26l10 -8 10 8 10 -8 10 8 10 -8 10 8 10 -8 10 8V136H${x}Z`}
              fill="#a7f3d0"
              stroke={TINTA}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            <Txt x={x + 40} y={98} size={44}>
              {num(v, 'cada', 6)}
            </Txt>
          </g>
        )
      })}
      {contagem(amigos).map((i) => (
        <Rosto
          key={`a${i}`}
          x={260 + (i - (amigos - 1) / 2) * 130}
          y={228}
          r={46}
          cor={CABELOS[i % CABELOS.length] ?? TINTA}
        />
      ))}
    </>
  )
}

/** Uma forma do Explorador, no centro pedido. */
function Forma({
  nome,
  x,
  y,
  escala,
}: Readonly<{ nome: string; x: number; y: number; escala: number }>) {
  return <g transform={`translate(${x} ${y}) scale(${escala})`}>{FORMAS[nome] ?? null}</g>
}

/** Cinco dias seguidos: um traz o nome e outro, a pergunta. */
function Dias({ v }: Readonly<{ v: Valores }>) {
  return lista<string>(v, 'rotulos', []).map((rotulo, i, todos) => {
    const largura = 500 / todos.length
    const x = 10 + i * largura
    const dia = i === num(v, 'sabe', 0) ? txt(v, 'dia', '') : i === num(v, 'pergunta', 4) ? '?' : ''
    const hoje = i === num(v, 'hoje', 2)
    return (
      <g key={rotulo}>
        <rect
          x={x + 4}
          y={92}
          width={largura - 8}
          height={104}
          rx={14}
          fill={hoje ? AZUL_CLARO : '#fff'}
          stroke={TINTA}
          strokeWidth={hoje ? 6 : 3.5}
        />
        <Txt x={x + largura / 2} y={dia === '?' ? 164 : 153} size={dia === '?' ? 56 : 18}>
          {dia}
        </Txt>
        {emLinhas(rotulo).map((parte, l) => (
          <Txt key={parte} x={x + largura / 2} y={226 + l * 22} size={16}>
            {parte}
          </Txt>
        ))}
      </g>
    )
  })
}
/** "depois de amanhã" em duas linhas; uma palavra só fica inteira. */
function emLinhas(rotulo: string): string[] {
  const corte = rotulo.lastIndexOf(' ')
  return corte < 0 ? [rotulo] : [rotulo.slice(0, corte), rotulo.slice(corte + 1)]
}

/** Duas compras de caderno e lápis, cada uma com o total. */
function Compras({ v }: Readonly<{ v: Valores }>) {
  const totais = lista<number>(v, 'totais', [])
  return lista<number>(v, 'lapis', [])
    .slice(0, 2)
    .map((lapis, i) => {
      const y = 10 + i * 146
      return (
        <g key={`compra${totais[i]}`}>
          <rect
            x={14}
            y={y}
            width={492}
            height={132}
            rx={18}
            fill="#fff6d6"
            stroke={TINTA}
            strokeWidth={3.5}
          />
          <rect
            x={42}
            y={y + 20}
            width={74}
            height={92}
            rx={8}
            fill={AZUL}
            stroke={TINTA}
            strokeWidth={4}
          />
          <rect x={58} y={y + 36} width={44} height={22} rx={4} fill="#fff" />
          {contagem(4).map((a) => (
            <circle
              key={`a${a}`}
              cx={42}
              cy={y + 32 + a * 22}
              r={5}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={2.5}
            />
          ))}
          {contagem(Math.min(4, lapis)).map((l) => (
            <g key={`l${l}`} transform={`translate(${156 + l * 44} ${y + 18})`}>
              <path
                d="M0 24L13 0L26 24V88H0Z"
                fill="#fbbf24"
                stroke={TINTA}
                strokeWidth={3.5}
                strokeLinejoin="round"
              />
              <path d="M8 9L13 0L18 9Z" fill={TINTA} />
              <rect
                x={0}
                y={82}
                width={26}
                height={14}
                rx={4}
                fill={ROSA}
                stroke={TINTA}
                strokeWidth={3}
              />
            </g>
          ))}
          <Txt x={404} y={y + 78} size={36}>
            {totais[i]} reais
          </Txt>
        </g>
      )
    })
}

/** Figuras coladas no vidro, vistas de dentro; a outra criança está lá fora. */
function Vidro({ v }: Readonly<{ v: Valores }>) {
  const formas = lista<string>(v, 'formas', []).slice(0, 4)
  const nome = txt(v, 'nome', 'Debinha')
  return (
    <>
      <rect
        x={60}
        y={12}
        width={400}
        height={180}
        rx={12}
        fill="#dff1ff"
        stroke="#8a5a2b"
        strokeWidth={14}
      />
      <path d="M96 42L132 24M100 74L164 28" stroke="#fff" strokeWidth={7} strokeLinecap="round" />
      {formas.map((forma, i) => (
        <Forma
          key={forma}
          nome={forma}
          x={260 + (i - (formas.length - 1) / 2) * 116}
          y={104}
          escala={2}
        />
      ))}
      <Rosto x={92} y={252} r={42} cor={CABELOS[0] ?? TINTA} nome={nome} />
      <Txt x={148} y={260} size={25} anchor="start">
        {nome}, do lado de dentro
      </Txt>
    </>
  )
}

/** Um quadro de linhas e colunas com algumas figuras no lugar; '-' é casa vazia e '?', a casa perguntada. */
function Latino({ v }: Readonly<{ v: Valores }>) {
  const casas = lista<string>(v, 'casas', [])
  const lado = Math.max(1, Math.round(Math.sqrt(casas.length)))
  const t = 276 / lado
  return casas.map((casa, i) => {
    const x = 260 - 138 + (i % lado) * t
    const y = 12 + Math.floor(i / lado) * t
    return (
      <g key={`${x}-${y}`}>
        <rect
          x={x}
          y={y}
          width={t}
          height={t}
          fill={casa === '?' ? AZUL_CLARO : '#fff'}
          stroke={TINTA}
          strokeWidth={4}
        />
        {casa === '?' ? (
          <Txt x={x + t / 2} y={y + t / 2 + 20} size={58}>
            ?
          </Txt>
        ) : (
          <Forma nome={casa} x={x + t / 2} y={y + t / 2} escala={1.5} />
        )}
      </g>
    )
  })
}

/** Torres atrás de um pano: só o pé de cada uma aparece. */
function Torres({ v }: Readonly<{ v: Valores }>) {
  const torres = Math.min(5, num(v, 'torres', 4))
  return (
    <>
      <path d="M20 268H500" stroke={TINTA} strokeWidth={5} strokeLinecap="round" />
      {contagem(torres).map((i) => {
        const x = 260 + (i - torres / 2) * 116 + 34
        return (
          <g key={`t${i}`}>
            <rect x={x} y={220} width={48} height={48} fill={AZUL} stroke={TINTA} strokeWidth={4} />
            <path
              d={`M${x - 18} 92Q${x + 24} 66 ${x + 66} 92V228q-14 14 -28 0q-14 14 -28 0q-14 14 -28 0Z`}
              fill="#fbbf24"
              stroke={TINTA}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <Txt x={x + 24} y={176} size={58}>
              ?
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={44} size={30}>
        {txt(v, 'legenda', '')}
      </Txt>
    </>
  )
}

export const DESENHOS_ANO: Readonly<Record<string, (p: Readonly<{ v: Valores }>) => ReactNode>> = {
  'ano-planificacao': Planificacao,
  'ano-espelho': Espelho,
  'ano-mesas': Mesas,
  'ano-relogio': Relogio,
  'ano-saco': Saco,
  'ano-reta': Reta,
  'ano-figuras-planas': FigurasPlanas,
  'ano-uvas': Uvas,
  'ano-pistas': Pistas,
  'ano-jarra': Jarra,
  'ano-conta': Conta,
  'ano-baloes': Baloes,
  'ano-ida-volta': IdaVolta,
  'ano-pacotes': Pacotes,
  'ano-dias': Dias,
  'ano-compras': Compras,
  'ano-vidro': Vidro,
  'ano-latino': Latino,
  'ano-torres': Torres,
}
