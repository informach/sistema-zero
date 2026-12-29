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
const contagem = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i)
const entre = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
/** n valores igualmente espaçados de a até b. */
const espalhar = (a: number, b: number, n: number) =>
  n <= 1 ? [(a + b) / 2] : contagem(n).map((i) => a + ((b - a) * i) / (n - 1))

/**
 * Os desenhos que só a prova Mirim 1 · 2ª fase usa (os da 1ª fase servem a todas), numa área de
 * 520 × 300. Os parâmetros vêm do conteúdo; nenhum desenho mostra a resposta.
 */

function Pergunta({
  x,
  y,
  w,
  h,
  children,
  size = 34,
}: Readonly<{ x: number; y: number; w: number; h: number; children: ReactNode; size?: number }>) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={18}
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

function CartasNumero({ v }: Readonly<{ v: Valores }>) {
  const cartas = lista<number>(v, 'cartas', [4, 0, 7]).slice(0, 5)
  const casas = entre(num(v, 'casas', cartas.length), 1, 5)
  const n = cartas.length,
    x0 = 260 - (n * 96 + (n - 1) * 24) / 2,
    xc = 260 - (casas * 80 + (casas - 1) * 16) / 2
  return (
    <>
      {contagem(n).map((i) => {
        const x = x0 + i * 120
        return (
          <g key={`carta${i}`}>
            <rect
              x={x}
              y={16}
              width={96}
              height={130}
              rx={14}
              fill="#fde7c4"
              stroke={TINTA}
              strokeWidth={3.5}
            />
            <rect
              x={x + 9}
              y={25}
              width={78}
              height={112}
              rx={9}
              fill="none"
              stroke="#e8c597"
              strokeWidth={3}
            />
            <Txt x={x + 48} y={104} size={72}>
              {cartas[i]}
            </Txt>
          </g>
        )
      })}
      <Txt x={260} y={186} size={26} fill={CINZA}>
        {txt(v, 'pergunta', 'o maior número')}
      </Txt>
      {contagem(casas).map((i) => {
        const x = xc + i * 96
        return (
          <g key={`casa${i}`}>
            <rect
              x={x}
              y={200}
              width={80}
              height={86}
              rx={14}
              fill="#fff"
              stroke={AZUL}
              strokeWidth={5}
              strokeDasharray="12 9"
            />
            <Txt x={x + 40} y={260} size={50} fill={AZUL}>
              ?
            </Txt>
          </g>
        )
      })}
    </>
  )
}

function VistaDeCubos({
  cx,
  alturas,
  rotulo,
}: Readonly<{ cx: number; alturas: readonly number[]; rotulo: string }>) {
  const s = 52,
    base = 226,
    colunas = alturas.slice(0, 4),
    x0 = cx - (colunas.length * s) / 2
  return (
    <>
      {contagem(colunas.length).map((c) =>
        contagem(entre(colunas[c] ?? 0, 0, 4)).map((k) => (
          <rect
            key={`${c}-${k}`}
            x={x0 + c * s}
            y={base - (k + 1) * s}
            width={s}
            height={s}
            fill={AZUL_CLARO}
            stroke={TINTA}
            strokeWidth={3.5}
          />
        )),
      )}
      <path d={`M${cx - 110} ${base} H${cx + 110}`} stroke={CINZA} strokeWidth={4} />
      <Txt x={cx} y={270} size={28} fill={CINZA}>
        {rotulo}
      </Txt>
    </>
  )
}

function VistasFrenteLado({ v }: Readonly<{ v: Valores }>) {
  return (
    <>
      <VistaDeCubos cx={130} alturas={lista<number>(v, 'frente', [2, 1])} rotulo="de frente" />
      <path d="M260 24 V280" stroke="#cbd5e1" strokeWidth={4} strokeDasharray="8 8" />
      <VistaDeCubos cx={390} alturas={lista<number>(v, 'lado', [2, 1])} rotulo="de lado" />
    </>
  )
}

/** Uma criança vista de frente, com a cabeça em (x, y). */
function Pessoa({ x, y, cor, s }: Readonly<{ x: number; y: number; cor: string; s: number }>) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={28} fill="#f6d8ae" stroke={TINTA} strokeWidth={4} />
      <path d="M-38 100 q0 -64 38 -64 q38 0 38 64z" fill={cor} stroke={TINTA} strokeWidth={4} />
    </g>
  )
}

function FilaDuasPistas({ v }: Readonly<{ v: Valores }>) {
  const meio = entre(num(v, 'entre', 2), 0, 3),
    frente = num(v, 'frente', 3),
    tras = num(v, 'tras', 4)
  const pecas: { papel: 'ponta' | 'pontos' | 'a' | 'meio' | 'b'; w: number }[] = [
    { papel: 'ponta', w: 66 },
    { papel: 'pontos', w: 46 },
    { papel: 'a', w: 66 },
    ...contagem(meio).map(() => ({ papel: 'meio' as const, w: 56 })),
    { papel: 'b', w: 66 },
    { papel: 'pontos', w: 46 },
    { papel: 'ponta', w: 66 },
  ]
  const total = pecas.reduce((s, p) => s + p.w, 0)
  let cursor = 260 - total / 2
  const fila = pecas.map((p) => {
    const x = cursor + p.w / 2
    cursor += p.w
    return { ...p, x }
  })
  const xa = fila.find((p) => p.papel === 'a')?.x ?? 0,
    xb = fila.find((p) => p.papel === 'b')?.x ?? 0,
    inicio = fila[0]?.x ?? 0,
    fim = fila[fila.length - 1]?.x ?? 0
  return (
    <>
      <Txt x={14} y={30} size={22} fill={CINZA} anchor="start">
        frente
      </Txt>
      <Txt x={506} y={30} size={22} fill={CINZA} anchor="end">
        trás
      </Txt>
      {fila.map((p) =>
        p.papel === 'pontos' ? (
          <Txt key={`p${p.x}`} x={p.x} y={150} size={48} fill={CINZA}>
            …
          </Txt>
        ) : (
          <Pessoa
            key={`p${p.x}`}
            x={p.x}
            y={96}
            s={p.papel === 'meio' ? 0.7 : 0.8}
            cor={p.papel === 'a' ? '#f368a6' : p.papel === 'b' ? '#ffc02e' : '#9fb5e8'}
          />
        ),
      )}
      <Txt x={xa} y={58} size={24} fill="#c0267a">
        {txt(v, 'nomeA', 'Debinha')}
      </Txt>
      <Txt x={xb} y={58} size={24} fill="#a16207">
        {txt(v, 'nomeB', 'Dedé')}
      </Txt>
      {meio > 0 ? (
        <Txt x={(xa + xb) / 2} y={58} size={20} fill={CINZA}>
          {`${meio} no meio`}
        </Txt>
      ) : null}
      <path
        d={`M${inicio - 30} 210 H${xa + 30} M${inicio - 30} 202 V218 M${xa + 30} 202 V218`}
        stroke={AZUL}
        strokeWidth={4}
      />
      <Txt x={inicio - 30} y={240} size={24} fill={AZUL} anchor="start">
        {`${frente}ª da frente`}
      </Txt>
      <path
        d={`M${xb - 30} 252 H${fim + 30} M${xb - 30} 244 V260 M${fim + 30} 244 V260`}
        stroke="#c2410c"
        strokeWidth={4}
      />
      <Txt x={fim + 30} y={284} size={24} fill="#c2410c" anchor="end">
        {`${tras}ª de trás`}
      </Txt>
    </>
  )
}

function TrocoNota({ v }: Readonly<{ v: Valores }>) {
  const preco = num(v, 'preco', 37),
    nota = num(v, 'nota', 50)
  return (
    <>
      <Txt x={118} y={40} size={24} fill={CINZA}>
        {txt(v, 'item', 'o lanche custa')}
      </Txt>
      <path
        d="M12 115 L44 60 H222 V170 H44Z"
        fill="#ffc02e"
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <circle cx={44} cy={115} r={9} fill="#fff" stroke={TINTA} strokeWidth={3} />
      <Txt x={142} y={128} size={34}>
        {`${preco} reais`}
      </Txt>
      <Txt x={386} y={40} size={24} fill={CINZA}>
        pagou com
      </Txt>
      <rect
        x={266}
        y={56}
        width={240}
        height={118}
        rx={10}
        fill="#bfe3cf"
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <rect
        x={278}
        y={68}
        width={216}
        height={94}
        rx={6}
        fill="none"
        stroke="#16a34a"
        strokeWidth={2.5}
      />
      <Txt x={300} y={96} size={20} fill="#166534">
        {nota}
      </Txt>
      <Txt x={386} y={128} size={54}>
        {nota}
      </Txt>
      <Txt x={386} y={152} size={20} fill="#166534">
        reais
      </Txt>
      <Pergunta x={150} y={204} w={220} h={82}>
        troco: ?
      </Pergunta>
    </>
  )
}

const DESLOCA: Readonly<Record<string, readonly [number, number]>> = {
  cima: [0, -1],
  direita: [1, 0],
  baixo: [0, 1],
  esquerda: [-1, 0],
}

function RoboMalha({ v }: Readonly<{ v: Valores }>) {
  const colunas = entre(num(v, 'colunas', 5), 2, 5),
    linhas = entre(num(v, 'linhas', 3), 2, 3),
    c = 60,
    x0 = 14,
    y0 = 60
  const [rc = 2, rl = 0] = lista<number>(v, 'robo', [2, 0])
  const olha = txt(v, 'olha', 'baixo')
  const [dx, dy] = DESLOCA[olha] ?? [0, 1]
  const formas = lista<string>(v, 'formas', [])
  const casas = lista<readonly number[]>(v, 'casas', [])
  const comandos = lista<string>(v, 'comandos', []).slice(0, 4)
  const centro = (col: number, lin: number) => [x0 + col * c + c / 2, y0 + lin * c + c / 2] as const
  const [rx, ry] = centro(rc, rl)
  return (
    <>
      {contagem(colunas).map((i) =>
        contagem(linhas).map((j) => (
          <rect
            key={`${i}-${j}`}
            x={x0 + i * c}
            y={y0 + j * c}
            width={c}
            height={c}
            fill={(i + j) % 2 ? '#fff' : '#f1f5f9'}
            stroke={TINTA}
            strokeWidth={3}
          />
        )),
      )}
      {contagem(Math.min(formas.length, casas.length)).map((k) => {
        const [col = 0, lin = 0] = casas[k] ?? []
        const [fx, fy] = centro(col, lin)
        return (
          <g key={`f${k}`} transform={`translate(${fx} ${fy}) scale(1.1)`}>
            {FORMAS[formas[k] ?? ''] ?? null}
          </g>
        )
      })}
      <g
        transform={`translate(${rx + dx * 40} ${ry + dy * 40}) rotate(${ROTACAO_DA_SETA[olha] ?? 90}) scale(0.42)`}
      >
        <SetaDesenho cor="#f97316" />
      </g>
      <path d={`M${rx} ${ry - 18} V${ry - 27}`} stroke={TINTA} strokeWidth={3} />
      <circle cx={rx} cy={ry - 28} r={4} fill="#ef4444" stroke={TINTA} strokeWidth={2} />
      <rect
        x={rx - 21}
        y={ry - 18}
        width={42}
        height={38}
        rx={9}
        fill="#9fb5e8"
        stroke={TINTA}
        strokeWidth={3}
      />
      <circle cx={rx - 9} cy={ry} r={5} fill="#fff" stroke={TINTA} strokeWidth={2} />
      <circle cx={rx + 9} cy={ry} r={5} fill="#fff" stroke={TINTA} strokeWidth={2} />
      <Txt x={x0} y={38} size={22} fill={CINZA} anchor="start">
        {txt(v, 'legenda', `o robô olha para ${olha}`)}
      </Txt>
      <rect
        x={326}
        y={60}
        width={184}
        height={linhas * c}
        rx={14}
        fill="#fff"
        stroke="#d6deea"
        strokeWidth={3}
      />
      <Txt x={418} y={38} size={22} fill={CINZA}>
        ordens
      </Txt>
      {contagem(comandos.length).map((k) => {
        const y = 104 + k * 46
        return (
          <g key={`c${k}`}>
            <circle cx={346} cy={y - 7} r={13} fill={AZUL} />
            <Txt x={346} y={y} size={18} fill="#fff">
              {k + 1}
            </Txt>
            <Txt x={366} y={y} size={20} anchor="start">
              {comandos[k]}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

const COR_DO_NIVEL = ['#ffc02e', AZUL_CLARO, '#bfe3cf', '#f9c6dd']

function NoDaArvore({
  x,
  y,
  rotulo,
  cor,
}: Readonly<{ x: number; y: number; rotulo: string; cor: string }>) {
  return (
    <>
      <rect
        x={x - 46}
        y={y - 17}
        width={92}
        height={34}
        rx={9}
        fill={cor}
        stroke={TINTA}
        strokeWidth={3}
      />
      <Txt x={x} y={y + 7} size={19}>
        {rotulo}
      </Txt>
    </>
  )
}

function ArvoreEscolhas({ v }: Readonly<{ v: Valores }>) {
  const niveis = lista<number>(v, 'niveis', [2, 3, 2])
    .slice(0, 3)
    .map((n) => entre(n, 1, 3))
  const nomes = lista<string>(v, 'nomes', ['suco', 'pão', 'fruta'])
  const rotulos = lista<string>(v, 'rotulos', nomes)
  const xs = [150, 290, 430]
  // Só o primeiro galho de cada nível se abre; os outros ficam com reticências.
  const ys = [
    espalhar(100, 250, niveis[0] ?? 1),
    espalhar(60, 180, niveis[1] ?? 1),
    espalhar(48, 48 + ((niveis[2] ?? 1) - 1) * 46, niveis[2] ?? 1),
  ]
  const pai = [
    [40, 175],
    [xs[0] ?? 0, ys[0]?.[0] ?? 0],
    [xs[1] ?? 0, ys[1]?.[0] ?? 0],
  ]
  return (
    <>
      <circle cx={40} cy={175} r={9} fill={TINTA} />
      {contagem(niveis.length).map((nivel) => {
        const x = xs[nivel] ?? 0,
          [px = 0, py = 0] = pai[nivel] ?? []
        const saida = nivel === 0 ? px : px + 46
        return (
          <g key={`n${nivel}`}>
            <Txt x={x} y={22} size={22} fill={CINZA}>
              {rotulos[nivel] ?? ''}
            </Txt>
            {contagem(niveis[nivel] ?? 0).map((k) => {
              const y = ys[nivel]?.[k] ?? 0
              const abre = k === 0 && nivel < niveis.length - 1
              return (
                <g key={`n${nivel}-${k}`}>
                  <path
                    d={`M${saida} ${py} L${x - 46} ${y}`}
                    stroke={TINTA}
                    strokeWidth={3}
                    fill="none"
                  />
                  <NoDaArvore
                    x={x}
                    y={y}
                    rotulo={`${nomes[nivel] ?? ''} ${k + 1}`}
                    cor={COR_DO_NIVEL[nivel] ?? AZUL_CLARO}
                  />
                  {!abre && nivel < niveis.length - 1 ? (
                    <Txt x={x + 74} y={y + 12} size={36} fill={CINZA}>
                      …
                    </Txt>
                  ) : null}
                </g>
              )
            })}
          </g>
        )
      })}
    </>
  )
}

function TabelaDupla({ v }: Readonly<{ v: Valores }>) {
  const colunas = lista<string>(v, 'colunas', ['gato', 'cachorro', 'peixe']).slice(0, 4)
  const linhas = lista<string>(v, 'linhas', ['meninos', 'meninas']).slice(0, 3)
  const numeros = lista<readonly number[]>(v, 'numeros', [])
  const x0 = 14,
    w0 = 150,
    w = (492 - w0) / Math.max(1, colunas.length),
    y0 = 20,
    hc = 56,
    h = Math.min(78, 200 / Math.max(1, linhas.length))
  const celula = (x: number, y: number, largura: number, altura: number, cor: string) => (
    <rect x={x} y={y} width={largura} height={altura} fill={cor} stroke={TINTA} strokeWidth={3} />
  )
  return (
    <>
      {celula(x0, y0, w0, hc, '#fff')}
      {contagem(colunas.length).map((c) => (
        <g key={`c${c}`}>
          {celula(x0 + w0 + c * w, y0, w, hc, AZUL_CLARO)}
          <Txt x={x0 + w0 + c * w + w / 2} y={y0 + 37} size={24}>
            {colunas[c]}
          </Txt>
        </g>
      ))}
      {contagem(linhas.length).map((l) => {
        const y = y0 + hc + l * h
        return (
          <g key={`l${l}`}>
            {celula(x0, y, w0, h, '#fde7c4')}
            <Txt x={x0 + w0 / 2} y={y + h / 2 + 9} size={26}>
              {linhas[l]}
            </Txt>
            {contagem(colunas.length).map((c) => (
              <g key={`v${l}-${c}`}>
                {celula(x0 + w0 + c * w, y, w, h, '#fff')}
                <Txt x={x0 + w0 + c * w + w / 2} y={y + h / 2 + 14} size={40}>
                  {numeros[l]?.[c] ?? ''}
                </Txt>
              </g>
            ))}
          </g>
        )
      })}
      <Txt x={260} y={y0 + hc + linhas.length * h + 34} size={24} fill={CINZA}>
        {txt(v, 'titulo', 'votos da turma')}
      </Txt>
    </>
  )
}

function PratoComFormas({
  px,
  forma,
  quantas,
}: Readonly<{ px: number; forma: string; quantas: number }>) {
  const n = entre(quantas, 0, 6),
    porLinha = Math.min(3, n)
  return (
    <>
      {contagem(n).map((i) => {
        const linha = Math.floor(i / 3),
          naLinha = linha === 0 ? porLinha : n - 3,
          k = i % 3
        return (
          <g
            key={`f${i}`}
            transform={`translate(${px + (k - (naLinha - 1) / 2) * 34} ${152 - linha * 32}) scale(0.8)`}
          >
            {FORMAS[forma] ?? null}
          </g>
        )
      })}
    </>
  )
}

function BalancasTroca({ v }: Readonly<{ v: Valores }>) {
  const esquerda = lista<string>(v, 'esquerda', ['estrela', 'bola'])
  const direita = lista<string>(v, 'direita', ['bola', 'coracao'])
  const quantos = lista<readonly number[]>(v, 'quantos', [
    [1, 3],
    [1, 2],
  ])
  return (
    <>
      {contagem(Math.min(2, esquerda.length, direita.length)).map((b) => {
        const cx = 130 + b * 260
        return (
          <g key={`b${b}`}>
            <path
              d={`M${cx} 78 V246 M${cx - 50} 258 H${cx + 50}`}
              stroke={TINTA}
              strokeWidth={6}
              strokeLinecap="round"
            />
            <path
              d={`M${cx - 66} 84 H${cx + 66}`}
              stroke={TINTA}
              strokeWidth={6}
              strokeLinecap="round"
            />
            <circle cx={cx} cy={84} r={8} fill={TINTA} />
            {[cx - 66, cx + 66].map((px) => (
              <g key={px}>
                <path
                  d={`M${px} 84 L${px - 46} 176 M${px} 84 L${px + 46} 176`}
                  stroke={TINTA}
                  strokeWidth={2.5}
                />
                <path
                  d={`M${px - 52} 176 H${px + 52} Q${px} 210 ${px - 52} 176Z`}
                  fill="#fde7c4"
                  stroke={TINTA}
                  strokeWidth={3.5}
                />
              </g>
            ))}
            <PratoComFormas
              px={cx - 66}
              forma={esquerda[b] ?? 'estrela'}
              quantas={quantos[b]?.[0] ?? 1}
            />
            <PratoComFormas
              px={cx + 66}
              forma={direita[b] ?? 'bola'}
              quantas={quantos[b]?.[1] ?? 1}
            />
            <Txt x={cx} y={290} size={22} fill={CINZA}>
              {`balança ${b + 1}`}
            </Txt>
          </g>
        )
      })}
    </>
  )
}

function SetaDoPasso({ x, rotulo }: Readonly<{ x: number; rotulo: string }>) {
  return (
    <>
      <g transform={`translate(${x} 95) scale(0.55)`}>
        <SetaDesenho />
      </g>
      <Txt x={x} y={66} size={20} fill={CINZA}>
        {rotulo}
      </Txt>
    </>
  )
}

function PapelDobrado({ v }: Readonly<{ v: Valores }>) {
  const dobras = entre(num(v, 'dobras', 2), 1, 2),
    furos = entre(num(v, 'furos', 1), 1, 3)
  const papel = '#fff7e0'
  // A folha inteira, uma (ou duas) dobras ao meio e o furo na folha dobrada; embaixo, a pergunta.
  const xFinal = dobras === 2 ? 397 : 240
  const hFinal = dobras === 2 ? 65 : 130
  return (
    <>
      <rect x={20} y={30} width={130} height={130} fill={papel} stroke={TINTA} strokeWidth={3.5} />
      <path d="M85 30 V160" stroke={AZUL} strokeWidth={3.5} strokeDasharray="9 7" />
      <Txt x={85} y={192} size={22} fill={CINZA}>
        a folha
      </Txt>
      <SetaDoPasso x={195} rotulo="dobra" />
      {dobras === 2 ? (
        <>
          <rect
            x={240}
            y={30}
            width={65}
            height={130}
            fill={papel}
            stroke={TINTA}
            strokeWidth={3.5}
          />
          <path d="M240 95 H305" stroke={AZUL} strokeWidth={3.5} strokeDasharray="9 7" />
          <SetaDoPasso x={351} rotulo="dobra" />
        </>
      ) : null}
      <rect
        x={xFinal}
        y={95 - hFinal / 2}
        width={65}
        height={hFinal}
        fill={papel}
        stroke={TINTA}
        strokeWidth={3.5}
      />
      {espalhar(95 - (furos - 1) * 11, 95 + (furos - 1) * 11, furos).map((y) => (
        <circle key={`furo${y}`} cx={xFinal + 32.5} cy={y} r={8} fill={TINTA} />
      ))}
      <Txt x={xFinal + 32.5} y={192} size={22} fill={CINZA}>
        {furos === 1 ? '1 furo' : `${furos} furos`}
      </Txt>
      <Pergunta x={170} y={208} w={260} h={80} size={32}>
        ao abrir: ?
      </Pergunta>
    </>
  )
}

/** Uma faixa de n triângulos de palito, alternando ponta para cima e para baixo. */
function FaixaDePalitos({ x, y, n, l }: Readonly<{ x: number; y: number; n: number; l: number }>) {
  const h = l * 0.866
  const baixo = (k: number) => [x + k * l, y] as const
  const cima = (k: number) => [x + l / 2 + k * l, y - h] as const
  const lados = new Map<string, readonly [readonly [number, number], readonly [number, number]]>()
  for (const i of contagem(n)) {
    const k = Math.floor(i / 2)
    const pontos =
      i % 2 === 0 ? [baixo(k), baixo(k + 1), cima(k)] : [cima(k), cima(k + 1), baixo(k + 1)]
    for (const [a, b] of [
      [pontos[0], pontos[1]],
      [pontos[1], pontos[2]],
      [pontos[2], pontos[0]],
    ] as const) {
      if (!a || !b) continue
      const chave = [a, b]
        .map((p) => p.join(','))
        .sort()
        .join('|')
      lados.set(chave, [a, b])
    }
  }
  return (
    <>
      {[...lados].map(([chave, [a, b]]) => (
        <g key={chave}>
          <path
            d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`}
            stroke={TINTA}
            strokeWidth={11}
            strokeLinecap="round"
          />
          <path
            d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`}
            stroke="#f6d8ae"
            strokeWidth={6}
            strokeLinecap="round"
          />
          <circle cx={a[0]} cy={a[1]} r={5.5} fill="#ef4444" stroke={TINTA} strokeWidth={2} />
        </g>
      ))}
    </>
  )
}

function PalitosTriangulos({ v }: Readonly<{ v: Valores }>) {
  const mostra = entre(num(v, 'mostra', 3), 1, 3),
    pergunta = num(v, 'pergunta', 6),
    l = 64
  const xs = [20, 120, 254]
  return (
    <>
      <Txt x={14} y={36} size={22} fill={CINZA} anchor="start">
        {txt(v, 'legenda', 'triângulos lado a lado')}
      </Txt>
      {contagem(mostra).map((i) => {
        const n = i + 1,
          x = xs[i] ?? 0
        return (
          <g key={`fig${n}`}>
            <FaixaDePalitos x={x} y={156} n={n} l={l} />
            <Txt x={x + ((n + 1) * l) / 4} y={196} size={26} fill={CINZA}>
              {n}
            </Txt>
          </g>
        )
      })}
      <Txt x={442} y={146} size={52} fill={CINZA}>
        …
      </Txt>
      <rect
        x={300}
        y={206}
        width={210}
        height={86}
        rx={18}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <Txt x={405} y={240} size={24} fill={AZUL}>
        {`${pergunta} triângulos`}
      </Txt>
      <Txt x={405} y={278} size={30} fill={AZUL}>
        ? palitos
      </Txt>
    </>
  )
}

function CodigoPistas({ v }: Readonly<{ v: Valores }>) {
  const pistas = lista<string>(v, 'pistas', ['estrela', 'estrela', 'estrela', 'lua', 'lua', 'sol'])
  const totais = lista<number>(v, 'totais', [10, 8, 9]).slice(0, 3)
  const pergunta = txt(v, 'pergunta', 'sol')
  return (
    <>
      {contagem(totais.length).map((k) => {
        const y = 55 + k * 92
        return (
          <g key={`pista${k}`}>
            <rect
              x={14}
              y={y - 40}
              width={314}
              height={80}
              rx={14}
              fill="#fff"
              stroke="#d6deea"
              strokeWidth={3}
            />
            <g transform={`translate(62 ${y}) scale(1.3)`}>{FORMAS[pistas[2 * k] ?? ''] ?? null}</g>
            <Txt x={118} y={y + 15} size={44}>
              +
            </Txt>
            <g transform={`translate(174 ${y}) scale(1.3)`}>
              {FORMAS[pistas[2 * k + 1] ?? ''] ?? null}
            </g>
            <Txt x={230} y={y + 15} size={44}>
              =
            </Txt>
            <Txt x={286} y={y + 17} size={48}>
              {totais[k]}
            </Txt>
          </g>
        )
      })}
      <rect
        x={350}
        y={96}
        width={158}
        height={110}
        rx={18}
        fill="#fff"
        stroke={AZUL}
        strokeWidth={5}
        strokeDasharray="12 9"
      />
      <g transform="translate(398 151) scale(1.3)">{FORMAS[pergunta] ?? null}</g>
      <Txt x={466} y={168} size={44} fill={AZUL}>
        = ?
      </Txt>
    </>
  )
}

function RelogioDuracao({ v }: Readonly<{ v: Valores }>) {
  const hora = num(v, 'hora', 9),
    minuto = num(v, 'minuto', 45),
    dura = num(v, 'dura', 40)
  const cx = 130,
    cy = 146,
    r = 112
  const ponta = (graus: number, comprimento: number) => {
    const a = ((graus - 90) * Math.PI) / 180
    return `M${cx} ${cy} L${(cx + comprimento * Math.cos(a)).toFixed(1)} ${(cy + comprimento * Math.sin(a)).toFixed(1)}`
  }
  const mm = String(minuto).padStart(2, '0')
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={TINTA} strokeWidth={4} />
      {contagem(12).map((i) => {
        const n = i + 1,
          a = ((n * 30 - 90) * Math.PI) / 180
        return (
          <Txt
            key={`h${n}`}
            x={Math.round(cx + 88 * Math.cos(a))}
            y={Math.round(cy + 88 * Math.sin(a) + 8)}
            size={22}
          >
            {n}
          </Txt>
        )
      })}
      <path
        d={ponta(((hora % 12) + minuto / 60) * 30, 54)}
        stroke={TINTA}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <path d={ponta(minuto * 6, 70)} stroke={AZUL} strokeWidth={5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={7} fill={TINTA} />
      <Txt x={cx} y={290} size={24} fill={CINZA}>
        {`começa às ${hora}h${mm}`}
      </Txt>
      <rect
        x={282}
        y={52}
        width={226}
        height={84}
        rx={16}
        fill={AZUL_CLARO}
        stroke={TINTA}
        strokeWidth={3.5}
      />
      <Txt x={395} y={102} size={25}>
        {`dura ${dura} minutos`}
      </Txt>
      <Pergunta x={282} y={170} w={226} h={92} size={32}>
        termina: ?
      </Pergunta>
    </>
  )
}

/** Os desenhos que só esta prova usa (os da 1ª fase servem a todas). */
export const DESENHOS_FASE2: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {
  'cartas-numero': CartasNumero,
  'vistas-frente-lado': VistasFrenteLado,
  'fila-duas-pistas': FilaDuasPistas,
  'troco-nota': TrocoNota,
  'robo-malha': RoboMalha,
  'arvore-escolhas': ArvoreEscolhas,
  'tabela-dupla': TabelaDupla,
  'balancas-troca': BalancasTroca,
  'papel-dobrado': PapelDobrado,
  'palitos-triangulos': PalitosTriangulos,
  'codigo-pistas': CodigoPistas,
  'relogio-duracao': RelogioDuracao,
}
