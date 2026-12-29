import type { Modelo } from '@sistemazero/core/activity-games/simulador'
import { cercas, pesquisa, sorteios, transformar, turmas } from './observacoes'

const azul = 'var(--kz-azul)',
  verde = 'var(--kz-verde)',
  ouro = 'var(--kz-amarelo)'
const lista = (n: number) => Array.from({ length: n }, (_, i) => i)
function barras(nomes: string[], valores: number[]) {
  const max = Math.max(1, ...valores)
  return nomes.map((nome, i) => {
    const valor = valores[i] ?? 0
    return (
      <g key={nome} transform={`translate(0 ${16 + i * 51})`}>
        <text x="60" y="20">
          {nome}
        </text>
        <rect
          x="112"
          y="6"
          width={(125 * valor) / max}
          height="17"
          fill={i === 1 ? ouro : azul}
          rx="4"
        />
        <text x="277" y="20">
          {valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
        </text>
      </g>
    )
  })
}
function ponto(x: number, y: number, r: number, graus: number): [number, number] {
  const t = (graus * Math.PI) / 180
  return [x + Math.cos(t) * r, y - Math.sin(t) * r]
}
function desenho(tipo: Modelo, [a = 0, b = 0, c = 0]: number[]) {
  switch (tipo) {
    case 'prazo':
    case 'credito': {
      const passo = tipo === 'prazo' ? a : b
      return (
        <>
          <path d="M34 85H286" stroke="var(--sz-line)" strokeWidth="6" />
          <path d={`M34 85h${84 * passo}`} stroke={azul} strokeWidth="6" />
          {lista(4).map((i) => (
            <g key={i}>
              <circle
                cx={34 + 84 * i}
                cy={85}
                r={i === passo ? 12 : 6}
                fill={i <= passo ? azul : ouro}
              />
              <text x={34 + 84 * i} y={61}>
                {tipo === 'prazo' ? `Dia ${[1, 14, 15, 30][i]}` : `Mês ${i}`}
              </text>
              <text x={34 + 84 * i} y={120}>
                {tipo === 'prazo'
                  ? ['Início', 'Festa', 'Libera', 'Vence'][i]
                  : i === 2
                    ? '− R$ 8'
                    : i === 0
                      ? 'Compra'
                      : ''}
              </text>
            </g>
          ))}
          <text x="160" y="156">
            {tipo === 'prazo'
              ? 'Da aplicação ao vencimento'
              : a
                ? 'Cada parcela reduz a dívida em R$ 30'
                : 'À vista · pagamento no início'}
          </text>
        </>
      )
    }
    case 'extrato':
      return barras(['Saldo', 'Reserva', 'Livre'], [70 - a * 25, 10 * b, 70 - a * 25 - 10 * b])
    case 'plano':
      return barras(['Lazer', 'Transporte', 'Reserva'], [10 * a, 10 * b, 10 * c])
    case 'oferta':
      return barras(
        ['Produtos', 'Frete', 'Pedido'],
        [(a ? 14 : 12) * b, a ? 0 : 6, (a ? 14 : 12) * b + (a ? 0 : 6)],
      )
    case 'anuncio':
      return barras(
        b ? ['Produto', 'Entrega', 'Pedido'] : ['Vitrine'],
        b ? [a ? 36 : 29, a ? 0 : 12, a ? 36 : 41] : [a ? 36 : 29],
      )
    case 'preco':
      return barras(
        ['Início', 'Final'],
        [100, [100 - b, 100 + b, (100 + b) * (1 - b / 100)][a] ?? 0],
      )
    case 'juros':
      return barras(['Capital', 'Juros', 'Total'], [600, b * (a ? 1 : 12), 600 + b * (a ? 1 : 12)])
    case 'bolsa':
      return barras(['Compra', 'Venda', 'Recebido'], [50, b ? 45 : 54, a ? 2 : 1])
    case 'indice':
      return barras(['Capital', 'Rendimento'], [100, b ? (a ? 7 : 3) : 5])
    case 'retirada':
      return barras(
        ['Depósito', 'Saque', 'Restante'],
        [200, (b ? 200 : 100) * (a ? 1.01 : 1), (b ? 0 : 100) * (a ? 1.01 : 1)],
      )
    case 'rede': {
      const pacotes = b ? [1, 2, 3] : a === 1 ? [3, 1] : a === 2 ? [3, 1, 1, 2] : [3, 1, 2]
      return (
        <>
          <text x="160" y="34">
            {b ? 'Após conferir as posições' : 'Ordem de chegada'}
          </text>
          {lista(pacotes.length).map((i) => (
            <g key={i}>
              <rect
                x={14 + i * 76}
                y={57}
                width="63"
                height="65"
                rx="9"
                fill="var(--kz-acao-suave)"
                stroke="currentColor"
              />
              <text x={45 + i * 76} y="79">
                {pacotes[i]}
              </text>
              <text x={45 + i * 76} y="104">
                {['', 'AU', 'RO', 'RA'][pacotes[i] ?? 0]}
              </text>
            </g>
          ))}
        </>
      )
    }
    case 'mural':
    case 'corrida': {
      const pista =
        tipo === 'mural'
          ? a === 2
            ? '★ ● ★'
            : '★ ● ★ ★'
          : (['★ ● ★', '★ ● ★ ★', '● ● ★'][b] ?? '')
      return (
        <>
          <rect x="8" y="24" width="304" height="125" rx="15" fill="var(--kz-acao-suave)" />
          <text x="160" y="52">
            Rota das estrelas · Meta {a}
          </text>
          <path d="M34 100H284" stroke="currentColor" strokeDasharray="4 4" />
          {lista(pista.split(' ').length).map((i) => (
            <g key={i} transform={`translate(${43 + i * 78} 100)`}>
              {pista.split(' ')[i] === '★' ? (
                <path
                  d="M0 -23L7 -7 23 -7 10 4 15 20 0 11 -15 20 -10 4 -23 -7 -7 -7Z"
                  fill={ouro}
                  stroke="currentColor"
                />
              ) : (
                <path d="M-20 9L-11 -15 8 -17 20 2 15 15H-15Z" fill="var(--sz-ink-muted)" />
              )}
            </g>
          ))}
        </>
      )
    }
    case 'magico':
      return lista(9).map((i) => {
        const n = [b, 1, 6, 3, a, 7, 4, 9, 2][i]
        return (
          <g key={`celula-${i % 3}-${Math.floor(i / 3)}`}>
            <rect
              x={85 + (i % 3) * 50}
              y={10 + Math.floor(i / 3) * 50}
              width="48"
              height="48"
              rx="7"
              fill={i === 4 || !i ? 'var(--kz-acao-suave)' : 'var(--sz-card)'}
              stroke="currentColor"
            />
            <text x={109 + (i % 3) * 50} y={40 + Math.floor(i / 3) * 50}>
              {n}
            </text>
          </g>
        )
      })
    case 'potencias':
      return lista(b ? 2 ** a : 1).map((i) => (
        <rect
          key={i}
          x={20 + (i * 280) / 2 ** a}
          y="40"
          width={280 / 2 ** a}
          height="90"
          fill={i % 2 ? ouro : azul}
          stroke="var(--sz-card)"
        />
      ))
    case 'rotas':
      return (
        <>
          <path d="M30 90L160 30M30 90L160 150" stroke="currentColor" />
          {[30, 150].map((y, i) => (
            <g key={y}>
              <path
                d={`M160 ${y} L290 90`}
                stroke="currentColor"
                strokeDasharray={b === i + 1 ? '4 6' : 'none'}
              />
              <text x="160" y={y - 6}>
                {i ? 'C' : 'B'}
              </text>
            </g>
          ))}
          <path
            d={`M30 90 L160 ${a ? 150 : 30}${b === a + 1 ? '' : ' L290 90'}`}
            fill="none"
            stroke={azul}
            strokeWidth="4"
          />
          <text x="16" y="95">
            A
          </text>
          <text x="304" y="95">
            D
          </text>
        </>
      )
    case 'angulos':
      return (
        <>
          <path
            d="M20 158 A140 140 0 0 1 300 158Z"
            fill="var(--kz-acao-suave)"
            stroke="currentColor"
          />
          {lista(13).map((i) => (
            <g key={i} transform={`rotate(${-i * 15} 160 158)`}>
              <path d="M286 158h14" stroke="currentColor" />
              <text x="268" y="162" transform={`rotate(${i * 15} 268 158)`}>
                {b ? 180 - i * 15 : i * 15}
              </text>
            </g>
          ))}
          <path
            d={`M${b ? 20 : 300} 158 H160 L${ponto(160, 158, 142, a)}`}
            fill="none"
            stroke={azul}
            strokeWidth="4"
          />
          <circle cx="160" cy="158" r="6" fill={verde} />
        </>
      )
    case 'triangulo': {
      const s = 10,
        x = (a * a + b * b - c * c) / (2 * a),
        y = Math.sqrt(Math.max(0, b * b - x * x)),
        u = 160 - (a * s) / 2,
        v = u + a * s
      return (
        <>
          <path d={`M${u} 115 H${v}`} stroke="currentColor" strokeWidth="4" />
          {[u, v].map((p, i) => (
            <circle
              key={p}
              cx={p}
              cy="115"
              r={(i ? c : b) * s}
              fill="none"
              stroke={i ? verde : azul}
              strokeDasharray="4 3"
            />
          ))}
          {y > 0 && (
            <polygon
              points={`${u},115 ${u + x * s},${115 - y * s} ${v},115`}
              fill={azul}
              fillOpacity=".25"
              stroke="currentColor"
              strokeWidth="2"
            />
          )}
          <text x="160" y="135">
            Base {a}
          </text>
        </>
      )
    }
    case 'roda':
      return (
        <>
          <circle cx="160" cy="85" r={a * 12} fill="none" stroke={azul} strokeWidth="5" />
          <path d={`M160 85 h${a * 12}`} stroke="currentColor" strokeWidth="3" />
          <circle cx="160" cy="85" r="4" />
          {b === 1 && <path d={`M10 172h${a * 48}`} stroke={verde} strokeWidth="6" />}
        </>
      )
    case 'poligono': {
      let x = 0,
        y = 0
      const pts: [number, number][] = [[0, 0]]
      for (let i = 0; i < a; i++) {
        ;[x, y] = ponto(x, y, 1, i * b)
        pts.push([x, y])
      }
      const xs = pts.map((p) => p[0]),
        ys = pts.map((p) => p[1]),
        l = Math.min(...xs),
        t = Math.min(...ys),
        s = 145 / Math.max(Math.max(...xs) - l, Math.max(...ys) - t)
      return (
        <>
          <polyline
            points={pts.map(([u, v]) => [80 + s * (u - l), 18 + s * (v - t)]).join(' ')}
            fill="none"
            stroke={azul}
            strokeWidth="4"
          />
          <circle cx={80 - s * l} cy={18 - s * t} r="5" fill={verde} />
        </>
      )
    }
    case 'ruas':
      return (
        <>
          <path
            d={b ? 'M20 55H300M130 0V180' : 'M20 55H300 M20 125H300'}
            stroke="currentColor"
            strokeWidth="6"
          />
          <path d="M-50 90H370" stroke={azul} strokeWidth="4" transform={`rotate(${-a} 160 90)`} />
        </>
      )
    case 'quadro': {
      const d = b ? 0 : a * 18,
        h = Math.sqrt((c * 30) ** 2 - d * d)
      return (
        <>
          <polygon
            points={`65,155 185,155 ${185 + d},${155 - h} ${65 + d},${155 - h}`}
            stroke={azul}
            fill="var(--kz-acao-suave)"
            strokeWidth="5"
          />
          {!!b && <path d={`M65 155L185 ${155 - h}`} stroke={verde} strokeWidth="6" />}
        </>
      )
    }
    case 'solido': {
      const net = [
        'M90 72h140v35H90Z M125 37h35v105h-35Z M195 72v35',
        'M85 66h150v48H85Z M135 66l25 -43.3 25 43.3v48l-25 43.3 -25 -43.3Z',
        'M125 55h70v70h-70Z M125 55l35 -44 35 44 44 35 -44 35 -35 44 -35 -44 -44 -35Z',
      ]
      const frente = ['M115 45h90v90h-90Z', 'M110 135l50 -90 50 90Z', 'M110 135l50 -90 50 90Z']
      const montado = [
        'M95 65h90v90H95Z M95 65l40 -35h90l-40 35M225 30v90l-40 35',
        'M75 145l50 -90 50 90Z M125 55l70 -30 50 90 -70 30',
        'M70 120l90 -100 90 100 -115 40Z M160 20l-25 140',
      ]
      return (
        <path
          d={
            b === 2
              ? net[a]
              : b === 3
                ? montado[a]
                : b === 1
                  ? [
                      'M110 40h100v100H110Z',
                      'M100 40h120v100H100Z M160 40v100',
                      'M110 40h100v100H110Z M110 40l100 100 M110 140l100 -100',
                    ][a]
                  : frente[a]
          }
          stroke="currentColor"
          strokeWidth="2"
          fill={azul}
          fillOpacity=".25"
          fillRule="nonzero"
        />
      )
    }
    case 'escala':
    case 'recorte':
    case 'cerca': {
      const w = tipo === 'cerca' ? cercas[a]! : a,
        h = tipo === 'cerca' ? 36 / w : b,
        s = Math.min(260 / w, 148 / h, 35)
      return (
        <g transform={`translate(${160 - (w * s) / 2} ${90 - (h * s) / 2})`}>
          {lista(w * h).map((i) => (
            <rect
              key={i}
              x={(i % w) * s}
              y={Math.floor(i / w) * s}
              width={s}
              height={s}
              stroke="var(--sz-card)"
              fill={azul}
            />
          ))}
          {tipo === 'recorte' && !!c && (
            <polygon
              points={`0,0 ${w * s},0 ${w * s},${h * s}`}
              fill={c === 1 ? ouro : 'var(--sz-surface)'}
              stroke="currentColor"
            />
          )}
        </g>
      )
    }
    case 'espelho':
      return (
        <>
          {lista(21).map((i) => (
            <path key={i} d={`M${10 + 15 * i} 0v180 M10 ${i * 15}h300`} stroke="var(--sz-line)" />
          ))}
          <path d="M10 90H310M160 0V180" stroke="currentColor" />
          {[transformar(0, 0, 1), transformar(a, b, c)].map((pts, i) => (
            <polygon
              key={i ? 'imagem' : 'original'}
              points={pts.map(([x = 0, y = 0]) => [160 + 15 * x, 90 - 15 * y]).join(' ')}
              stroke={i ? azul : verde}
              fill={i ? azul : verde}
              fillOpacity=".5"
              strokeWidth="3"
            />
          ))}
          <text x="148" y="105">
            0
          </text>
        </>
      )
    case 'urna': {
      const serie = sorteios(a, b)
      return lista(serie.length).map((i) => (
        <circle
          key={`sorteio-${i % 10}-${Math.floor(i / 10)}`}
          cx={92 + (i % 10) * 15}
          cy={18 + Math.floor(i / 10) * 16}
          r="6"
          fill={serie[i] ? azul : ouro}
        />
      ))
    }
    case 'amostra':
    case 'dados': {
      const arr =
        tipo === 'amostra'
          ? pesquisa(a, b).votos
          : b
            ? [...turmas[a]!].sort((x, y) => x - y)
            : turmas[a]!
      if (tipo === 'amostra' && c) {
        const total = arr[0]! + arr[1]!,
          n = arr[0]! / total
        return (
          <>
            <circle cx="160" cy="86" r="65" fill={ouro} />
            <path
              d={
                'M160 86 V21 A65 65 0 ' +
                (n > 0.5 ? 1 : 0) +
                ' 1 ' +
                ponto(160, 86, 65, 90 - n * 360) +
                ' Z'
              }
              fill={azul}
            />
            <text x="160" y="174">
              {pesquisa(a, b).itens[0]} em azul · {Math.round(n * 100)}%
            </text>
          </>
        )
      }
      return arr.map((n, i) => {
        const x = ((i + 1) * 320) / (arr.length + 1),
          h = n * (tipo === 'dados' ? 12 : 4)
        return (
          <g key={x}>
            <rect x={x - 18} y={145 - h} width="36" height={h} rx="4" fill={i % 2 ? ouro : azul} />
            <text x={x} y={138 - h}>
              {n}
            </text>
            <text x={x} y="165">
              {tipo === 'amostra' ? pesquisa(a, b).itens[i] : `P${i + 1}`}
            </text>
          </g>
        )
      })
    }
    case 'sequencia':
    case 'divisores':
    case 'grupos': {
      const qtd = tipo === 'sequencia' ? a * 2 + 2 : tipo === 'grupos' ? 24 : a,
        largura = tipo === 'sequencia' ? a + 1 : tipo === 'grupos' ? [1, 2, 3, 4, 6, 8][a]! : b
      const s = Math.min(27, 280 / Math.max(6, largura), 150 / Math.ceil(qtd / largura))
      return lista(qtd).map((i) => (
        <rect
          key={i}
          x={160 + ((i % largura) - largura / 2) * s}
          y={16 + Math.floor(i / largura) * s}
          width={s - 2}
          height={s - 2}
          rx="3"
          fill={
            (
              tipo === 'sequencia' && !b
                ? i % largura === 0 || i % largura === a
                : Math.floor(i / largura) % 2
            )
              ? ouro
              : azul
          }
        />
      ))
    }
    case 'termometro':
    case 'regua':
    case 'fracao':
    case 'decimal': {
      const [inicio, fim, min, max, passo]: [number, number, number, number, number] =
        tipo === 'termometro'
          ? [a, a + b, -15, 15, 5]
          : tipo === 'regua'
            ? [a / 4, a / 4 + b / 8, -0.5, 1.5, 0.5]
            : tipo === 'fracao'
              ? [a / 2, b ? a : a / 4, -4, 4, 1]
              : [a / 10, a / 10 + b / 100, 0, 1.2, 0.2]
      const x = (v: number) => 20 + (280 * (v - min)) / (max - min)
      return (
        <>
          <path d="M20 105H300" stroke="currentColor" />
          {lista(Math.round((max - min) / passo) + 1).map((i) => {
            const v = min + i * passo
            return (
              <g key={i}>
                <path d={`M${x(v)} 100v10`} stroke="currentColor" />
                <text x={x(v)} y="128">
                  {v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                </text>
              </g>
            )
          })}
          <path d={`M${x(0)} 65H${x(inicio)}`} stroke={verde} strokeWidth="12" />
          <path d={`M${x(inicio)} 84H${x(fim)}`} stroke={azul} strokeWidth="12" />
          <circle cx={x(fim)} cy="105" r="6" fill={azul} />
        </>
      )
    }
    case 'parte':
    case 'razao':
    case 'capacidade': {
      const taxa = tipo === 'parte' ? b / 100 : tipo === 'razao' ? a / (a + b) : a / 8
      const div = tipo === 'parte' ? 10 : tipo === 'razao' ? a + b : b ? 40 : 20
      return (
        <>
          <rect x="20" y="48" width="280" height="64" fill={verde} />
          <rect x="20" y="48" width={280 * taxa} height="64" fill={azul} />
          {lista(div + 1).map((i) => (
            <path key={i} d={`M${20 + (280 * i) / div} 48v64`} stroke="var(--sz-card)" />
          ))}
          <text x="160" y="139">
            {tipo === 'parte' ? `${a} no total` : tipo === 'razao' ? '24 litros' : '2 litros'}
          </text>
        </>
      )
    }
    default:
      return null
  }
}
export function FiguraOficina({ tipo, valores }: { tipo: Modelo; valores: number[] }) {
  const arte = desenho(tipo, valores)
  return arte ? (
    <svg viewBox="0 0 320 180" role="img" aria-label={`Representação de ${tipo}`}>
      {arte}
    </svg>
  ) : null
}
