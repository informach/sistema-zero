import type { ReactNode } from 'react'
import { AZUL, AZUL_CLARO, CINZA, lista, num, TINTA, Txt, txt, type Valores } from './formas'

/** 0, 1, …, n − 1: as posições de peças iguais (a chave é a posição, que não muda). */
const contagem = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const entre = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

const AMARELO = '#ffc02e'
const VERDE = '#16a34a'
const VERMELHO = '#ef4444'
const PAPEL = '#fde7c4'
const GRADE = '#b8c4d8'

/**
 * Os desenhos das provas do Construtor para os assuntos que entraram com as 45 aulas, todos numa
 * área de 520 × 300. Os parâmetros vêm do conteúdo; nenhum desenho mostra a resposta.
 */

/** Um lápis em pé, com a ponta em (x, y) e a altura dada. */
function Lapis({ x, y, h, cor }: Readonly<{ x: number; y: number; h: number; cor: string }>) {
  return (
    <>
      <rect x={x - 5} y={y + 12} width={10} height={h - 12} fill={cor} stroke={TINTA} />
      <path d={`M${x - 5} ${y + 12} L${x} ${y} L${x + 5} ${y + 12}Z`} fill={PAPEL} stroke={TINTA} />
    </>
  )
}

/** A caixa com todos os lápis e dois estojos cheios; as reticências dizem que há mais. */
function Estojos({ v }: Readonly<{ v: Valores }>) {
  const grupo = entre(num(v, 'grupo', 12), 2, 14)
  const cores = [AZUL, AMARELO, VERMELHO, VERDE]
  const cor = (k: number) => cores[k % cores.length] ?? AZUL
  const passo = 128 / grupo
  return (
    <>
      {contagem(12).map((k) => (
        <Lapis key={`c${k}`} x={36 + k * 12} y={66 + (k % 3) * 8} h={110} cor={cor(k)} />
      ))}
      <path
        d="M18 124 H186 L176 218 H28Z"
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <Txt x={102} y={182} size={26}>
        {txt(v, 'total', '288 lápis')}
      </Txt>
      <path
        d="M198 160 H226 M216 150 L228 160 L216 170"
        fill="none"
        stroke={CINZA}
        strokeWidth={4}
      />
      {[0, 1].map((e) => {
        const x = 242 + e * 142,
          y = 92
        return (
          <g key={`e${e}`}>
            <rect
              x={x - 4}
              y={y - 14}
              width={136}
              height={122}
              rx={14}
              fill={AZUL_CLARO}
              stroke={TINTA}
              strokeWidth={4}
            />
            {contagem(grupo).map((k) => (
              <Lapis key={`l${k}`} x={x + passo * (k + 0.5)} y={y} h={78} cor={cor(k)} />
            ))}
            <rect
              x={x - 4}
              y={y + 62}
              width={136}
              height={46}
              rx={10}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={4}
            />
            <Txt x={x + 64} y={y + 93} size={22}>
              {`${grupo} lápis`}
            </Txt>
          </g>
        )
      })}
      <Txt x={380} y={236} size={30} fill={CINZA}>
        …
      </Txt>
      <Txt x={260} y={280} size={22} fill={CINZA}>
        {txt(v, 'pergunta', 'estojos cheios: ?')}
      </Txt>
    </>
  )
}

/** O preço à vista de um lado e as parcelas, uma folha de calendário por mês, do outro. */
function Parcelas({ v }: Readonly<{ v: Valores }>) {
  const n = entre(num(v, 'parcelas', 4), 2, 4)
  const valor = txt(v, 'valor', 'R$ 13,50')
  return (
    <>
      <Txt x={260} y={34} size={24}>
        {txt(v, 'item', 'jogo de tabuleiro')}
      </Txt>
      <path
        d="M24 116 L54 78 H184 V212 H54 L24 174Z"
        fill={AMARELO}
        stroke={TINTA}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <circle cx={50} cy={145} r={8} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <Txt x={122} y={134} size={20}>
        à vista
      </Txt>
      <Txt x={122} y={166} size={21}>
        {txt(v, 'vista', 'R$ 51,00')}
      </Txt>
      <Txt x={218} y={154} size={24} fill={CINZA}>
        ou
      </Txt>
      {contagem(n).map((k) => {
        const x = 248 + (k % 2) * 132,
          y = 62 + Math.floor(k / 2) * 90
        return (
          <g key={`p${k}`}>
            <rect
              x={x}
              y={y}
              width={120}
              height={78}
              rx={8}
              fill="#fff"
              stroke={TINTA}
              strokeWidth={4}
            />
            <path
              d={`M${x + 2} ${y + 28} V${y + 10} Q${x + 2} ${y + 2} ${x + 10} ${y + 2} H${x + 110} Q${x + 118} ${y + 2} ${x + 118} ${y + 10} V${y + 28}Z`}
              fill={AZUL}
            />
            <Txt x={x + 60} y={y + 22} size={19} fill="#fff">
              {`${k + 1}º mês`}
            </Txt>
            <Txt x={x + 60} y={y + 60} size={20}>
              {valor}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={278} size={22} fill={CINZA}>
        {txt(v, 'pergunta', 'em parcelas, quanto a mais?')}
      </Txt>
    </>
  )
}

/** O quadro do tempo: a mínima e a máxima de cada dia. O valor que falta vem como "?". */
function Temperaturas({ v }: Readonly<{ v: Valores }>) {
  const dias = lista<string>(v, 'dias', ['segunda', 'terça', 'quarta', 'quinta']).slice(0, 4)
  const minimas = lista<number | string>(v, 'minimas', [14, 13, 16, 11])
  const maximas = lista<number | string>(v, 'maximas', [22, 19, 27, '?'])
  const x0 = 118,
    w = 390 / Math.max(1, dias.length)
  const linhas = [
    { nome: 'máxima', valores: maximas, fundo: '#fde2dd', sol: true },
    { nome: 'mínima', valores: minimas, fundo: '#dbeafe', sol: false },
  ]
  return (
    <>
      <Txt x={260} y={34} size={24}>
        {txt(v, 'titulo', 'O tempo na semana')}
      </Txt>
      {dias.map((d, i) => (
        <Txt key={d} x={x0 + w * (i + 0.5)} y={78} size={21}>
          {d}
        </Txt>
      ))}
      {linhas.map((l, r) => {
        const y = 92 + r * 78
        return (
          <g key={l.nome}>
            {l.sol ? (
              <g transform={`translate(56 ${y + 26})`}>
                <circle r={11} fill={AMARELO} stroke={TINTA} strokeWidth={2.5} />
                <path
                  d="M0 -20V-15M0 15V20M-20 0H-15M15 0H20M-14 -14L-11 -11M11 11L14 14M-14 14L-11 11M11 -11L14 -14"
                  stroke={TINTA}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <path
                d={`M60 ${y + 8} A17 17 0 1 0 70 ${y + 38} A14 14 0 1 1 60 ${y + 8}Z`}
                fill={AZUL_CLARO}
                stroke={TINTA}
                strokeWidth={2.5}
              />
            )}
            <Txt x={58} y={y + 66} size={20}>
              {l.nome}
            </Txt>
            {dias.map((d, i) => {
              const valor = l.valores[i] ?? '?'
              const falta = valor === '?'
              return (
                <g key={d}>
                  <rect
                    x={x0 + w * i}
                    y={y}
                    width={w}
                    height={74}
                    fill={falta ? AMARELO : l.fundo}
                    stroke={TINTA}
                    strokeWidth={3}
                  />
                  <Txt x={x0 + w * (i + 0.5)} y={y + 47} size={falta ? 34 : 28}>
                    {falta ? '?' : `${valor} °C`}
                  </Txt>
                </g>
              )
            })}
          </g>
        )
      })}
      <Txt x={260} y={282} size={21} fill={CINZA}>
        {txt(v, 'legenda', 'mudança do dia: da mínima até a máxima')}
      </Txt>
    </>
  )
}

/**
 * Uma malha com quadradinhos inteiros `[coluna, linha]` e metades `[coluna, linha, canto]`: o canto
 * reto da metade é 0 (cima, à esquerda), 1 (cima, à direita), 2 (baixo, à direita) ou 3 (baixo, à
 * esquerda).
 */
function MalhaMetades({ v }: Readonly<{ v: Valores }>) {
  const colunas = entre(num(v, 'colunas', 8), 2, 10),
    linhas = entre(num(v, 'linhas', 5), 2, 6)
  const inteiros = lista<readonly number[]>(v, 'inteiros', [])
  const metades = lista<readonly number[]>(v, 'metades', [])
  const s = Math.min(48, 440 / colunas, 240 / linhas)
  const x0 = (520 - s * colunas) / 2,
    y0 = 12
  const canto = (c: number, l: number, k: number) => {
    const pontos = [
      [c, l],
      [c + 1, l],
      [c + 1, l + 1],
      [c, l + 1],
    ] as const
    const [px, py] = pontos[((k % 4) + 4) % 4] ?? pontos[0]
    return `${x0 + px * s} ${y0 + py * s}`
  }
  return (
    <>
      <rect x={x0} y={y0} width={s * colunas} height={s * linhas} fill="#fff" />
      {inteiros.map(([c = 0, l = 0]) => (
        <rect
          key={`i${c}-${l}`}
          x={x0 + c * s}
          y={y0 + l * s}
          width={s}
          height={s}
          fill={AMARELO}
        />
      ))}
      {metades.map(([c = 0, l = 0, k = 0]) => (
        <path
          key={`m${c}-${l}`}
          d={`M${canto(c, l, k + 3)} L${canto(c, l, k)} L${canto(c, l, k + 1)}Z`}
          fill={AMARELO}
        />
      ))}
      {contagem(colunas + 1).map((c) => (
        <path
          key={`v${c}`}
          d={`M${x0 + c * s} ${y0} V${y0 + s * linhas}`}
          stroke={GRADE}
          strokeWidth={2}
        />
      ))}
      {contagem(linhas + 1).map((l) => (
        <path
          key={`h${l}`}
          d={`M${x0} ${y0 + l * s} H${x0 + s * colunas}`}
          stroke={GRADE}
          strokeWidth={2}
        />
      ))}
      {inteiros.map(([c = 0, l = 0]) => (
        <rect
          key={`ib${c}-${l}`}
          x={x0 + c * s}
          y={y0 + l * s}
          width={s}
          height={s}
          fill="none"
          stroke={TINTA}
          strokeWidth={2.5}
        />
      ))}
      {metades.map(([c = 0, l = 0, k = 0]) => (
        <path
          key={`mb${c}-${l}`}
          d={`M${canto(c, l, k + 3)} L${canto(c, l, k)} L${canto(c, l, k + 1)}Z`}
          fill="none"
          stroke={TINTA}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      ))}
      <Txt x={260} y={286} size={21} fill={CINZA}>
        {txt(v, 'legenda', 'área: quantos quadradinhos?')}
      </Txt>
    </>
  )
}

/** O mapa com letras nas colunas e números nas linhas, o robô com a seta e o quadro dos comandos. */
function MapaComandos({ v }: Readonly<{ v: Valores }>) {
  const colunas = entre(num(v, 'colunas', 7), 3, 8),
    linhas = entre(num(v, 'linhas', 5), 3, 6)
  const [c = 2, l = 4] = lista<number>(v, 'robo', [2, 4])
  const comandos = lista<string>(v, 'comandos', ['anda 3', 'vira à direita', 'anda 2']).slice(0, 7)
  const s = Math.min(42, 252 / colunas, 210 / linhas)
  const x0 = 36,
    y0 = 40
  const cx = x0 + (c + 0.5) * s,
    cy = y0 + (l + 0.5) * s
  const alto = 252 / Math.max(1, comandos.length)
  return (
    <>
      {contagem(linhas).map((r) =>
        contagem(colunas).map((k) => (
          <rect
            key={`q${r}-${k}`}
            x={x0 + k * s}
            y={y0 + r * s}
            width={s}
            height={s}
            fill={(r + k) % 2 ? '#eef3fb' : '#fff'}
            stroke={GRADE}
            strokeWidth={2}
          />
        )),
      )}
      <rect
        x={x0}
        y={y0}
        width={s * colunas}
        height={s * linhas}
        fill="none"
        stroke={TINTA}
        strokeWidth={4}
      />
      {contagem(colunas).map((k) => (
        <Txt key={`c${k}`} x={x0 + (k + 0.5) * s} y={30} size={22}>
          {'ABCDEFGH'[k]}
        </Txt>
      ))}
      {contagem(linhas).map((r) => (
        <Txt key={`l${r}`} x={18} y={y0 + (r + 0.5) * s + 8} size={22}>
          {r + 1}
        </Txt>
      ))}
      <path
        d={`M${cx - 9} ${cy + 15} V${cy - 1} H${cx - 17} L${cx} ${cy - 18} L${cx + 17} ${cy - 1} H${cx + 9} V${cy + 15}Z`}
        fill={AZUL}
        stroke={TINTA}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Txt x={x0 + (s * colunas) / 2} y={y0 + s * linhas + 32} size={17} fill={CINZA}>
        {txt(v, 'legenda', 'a seta diz para onde ele olha')}
      </Txt>
      <rect
        x={302}
        y={8}
        width={212}
        height={284}
        rx={14}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={4}
      />
      {comandos.map((nome, k) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: os comandos são fixos e podem se repetir
        <g key={`${k + 1}-${nome}`}>
          <circle
            cx={326}
            cy={24 + alto * (k + 0.5)}
            r={13}
            fill="#fff"
            stroke={TINTA}
            strokeWidth={2.5}
          />
          <Txt x={326} y={24 + alto * (k + 0.5) + 7} size={19}>
            {k + 1}
          </Txt>
          <Txt x={348} y={24 + alto * (k + 0.5) + 7} size={19} anchor="start">
            {nome}
          </Txt>
        </g>
      ))}
    </>
  )
}

/** A pesquisa em tracinhos, em grupos de cinco (quatro em pé e um atravessado). */
function Tracinhos({ v }: Readonly<{ v: Valores }>) {
  const nomes = lista<string>(v, 'nomes', ['manga', 'uva', 'banana', 'maçã']).slice(0, 5)
  const votos = lista<number>(v, 'votos', [9, 6, 8, 3])
  const alto = 196 / Math.max(1, nomes.length)
  return (
    <>
      <rect
        x={24}
        y={8}
        width={472}
        height={284}
        rx={14}
        fill="#fffaf0"
        stroke={TINTA}
        strokeWidth={4}
      />
      <Txt x={260} y={42} size={24}>
        {txt(v, 'titulo', 'Que fruta você prefere?')}
      </Txt>
      {nomes.map((nome, i) => {
        const y = 58 + alto * i
        const n = entre(votos[i] ?? 0, 0, 20)
        return (
          <g key={nome}>
            <path d={`M24 ${y} H496`} stroke={GRADE} strokeWidth={2.5} />
            <Txt x={50} y={y + alto / 2 + 8} size={24} anchor="start">
              {nome}
            </Txt>
            {contagem(n).map((k) => {
              const g = Math.floor(k / 5),
                p = k % 5,
                x = 190 + g * 78
              return (
                <path
                  key={`t${k}`}
                  d={
                    p === 4
                      ? `M${x - 9} ${y + alto - 12} L${x + 51} ${y + 12}`
                      : `M${x + p * 14} ${y + 9} V${y + alto - 9}`
                  }
                  stroke={AZUL}
                  strokeWidth={5}
                  strokeLinecap="round"
                />
              )
            })}
          </g>
        )
      })}
      <path d="M24 254 H496 M166 58 V254" stroke={GRADE} strokeWidth={2.5} />
      <Txt x={260} y={280} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'um tracinho para cada colega')}
      </Txt>
    </>
  )
}

/** A estrada do mapa em três pedaços (direita, para cima, direita) e a escala, no mesmo tamanho. */
function Escala({ v }: Readonly<{ v: Valores }>) {
  const [a = 4, b = 3, c = 5] = lista<number>(v, 'pedacos', [4, 3, 5])
  const barra = entre(num(v, 'barra', 2), 1, 4)
  const u = Math.min(40, 400 / (a + c), 130 / b)
  const x0 = (520 - u * (a + c)) / 2,
    y0 = 188
  const x1 = x0 + a * u,
    y1 = y0 - b * u,
    x2 = x1 + c * u
  const estrada = `M${x0} ${y0} H${x1} V${y1} H${x2}`
  const marcas = [
    ...contagem(a + 1).map((k) => [x0 + k * u, y0, true] as const),
    ...contagem(b)
      .slice(1)
      .map((k) => [x1, y0 - k * u, false] as const),
    ...contagem(c + 1).map((k) => [x1 + k * u, y1, true] as const),
  ]
  return (
    <>
      <rect
        x={14}
        y={8}
        width={492}
        height={218}
        rx={14}
        fill="#e8f5e4"
        stroke={TINTA}
        strokeWidth={4}
      />
      <path
        d={estrada}
        fill="none"
        stroke={TINTA}
        strokeWidth={14}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={estrada}
        fill="none"
        stroke={AMARELO}
        strokeWidth={8}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {marcas.map(([x, y, emPe]) => (
        <path
          key={`k${x}-${y}`}
          d={emPe ? `M${x} ${y - 6} V${y + 6}` : `M${x - 6} ${y} H${x + 6}`}
          stroke={TINTA}
          strokeWidth={2}
        />
      ))}
      <Txt x={(x0 + x1) / 2} y={y0 - 16} size={22}>
        {`${a} cm`}
      </Txt>
      <Txt x={x1 - 14} y={(y0 + y1) / 2 + 8} size={22} anchor="end">
        {`${b} cm`}
      </Txt>
      <Txt x={(x1 + x2) / 2} y={y1 + 32} size={22}>
        {`${c} cm`}
      </Txt>
      <circle cx={x0} cy={y0} r={11} fill={AZUL} stroke={TINTA} strokeWidth={3} />
      <circle cx={x2} cy={y1} r={11} fill={VERMELHO} stroke={TINTA} strokeWidth={3} />
      <Txt x={x0} y={y0 + 30} size={20}>
        {txt(v, 'inicio', 'cidade')}
      </Txt>
      <Txt x={x2} y={y1 - 18} size={20}>
        {txt(v, 'fim', 'praia')}
      </Txt>
      <path
        d={`M56 252 V268 M56 260 H${56 + barra * u} M${56 + barra * u} 252 V268`}
        stroke={TINTA}
        strokeWidth={4}
      />
      <Txt x={70 + barra * u} y={268} size={22} anchor="start">
        {txt(v, 'escala', '2 cm no mapa valem 5 km')}
      </Txt>
    </>
  )
}

/** A placa com a regra e as caixas fechadas (azuis e vermelhas), sem dizer o que há dentro. */
function Placa({ v }: Readonly<{ v: Valores }>) {
  const linhas = lista<string>(v, 'linhas', ['Todas as caixas azuis', 'têm um brinquedo.']).slice(
    0,
    2,
  )
  const azuis = entre(num(v, 'azuis', 4), 0, 5),
    vermelhas = entre(num(v, 'vermelhas', 2), 0, 3)
  const caixas = [...contagem(azuis).map(() => AZUL), ...contagem(vermelhas).map(() => VERMELHO)]
  const w = 480 / Math.max(1, caixas.length)
  const lado = Math.min(64, w - 14)
  return (
    <>
      <path d="M260 104 V162" stroke={TINTA} strokeWidth={14} />
      <path d="M260 104 V162" stroke="#c98a4b" strokeWidth={8} />
      <rect
        x={90}
        y={14}
        width={340}
        height={96}
        rx={14}
        fill={PAPEL}
        stroke={TINTA}
        strokeWidth={4}
      />
      {linhas.map((linha, i) => (
        <Txt key={linha} x={260} y={54 + i * 34} size={26}>
          {linha}
        </Txt>
      ))}
      <path d="M10 254 H510" stroke={CINZA} strokeWidth={3} />
      {caixas.map((corDaCaixa, i) => {
        const x = 20 + w * i + (w - lado) / 2,
          y = 252 - lado
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: as caixas são fixas, na ordem do desenho
          <g key={`c${i}`}>
            <rect
              x={x}
              y={y}
              width={lado}
              height={lado}
              fill={corDaCaixa}
              stroke={TINTA}
              strokeWidth={4}
            />
            <rect
              x={x - 5}
              y={y - 12}
              width={lado + 10}
              height={18}
              rx={4}
              fill={corDaCaixa}
              stroke={TINTA}
              strokeWidth={4}
            />
            <path
              d={`M${x + lado / 2} ${y - 10} V${y + lado}`}
              stroke="#fff"
              strokeWidth={8}
              opacity={0.85}
            />
          </g>
        )
      })}
      <Txt x={260} y={288} size={20} fill={CINZA}>
        {txt(v, 'legenda', 'a placa está errada')}
      </Txt>
    </>
  )
}

/** Os desenhos dos assuntos novos das provas do Construtor, numa área de 520 × 300. */
export const DESENHOS_CONSTRUTOR_ANO: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'cano-estojos': Estojos,
  'cano-parcelas': Parcelas,
  'cano-temperaturas': Temperaturas,
  'cano-malha-metades': MalhaMetades,
  'cano-mapa-comandos': MapaComandos,
  'cano-tracinhos': Tracinhos,
  'cano-escala': Escala,
  'cano-placa': Placa,
}
