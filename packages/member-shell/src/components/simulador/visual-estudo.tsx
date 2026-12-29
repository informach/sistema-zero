import {
  alturaRoda,
  amostrarFeira,
  curva,
  type Estudo,
  estadoRede,
  estudos,
  fluxoCaixa,
  fmt,
  linhaTempo,
  matrizIA,
  receita,
  type Versao,
} from '@sistemazero/core/activity-games/simulador'
import { reais } from './comum'

const azul = 'var(--sz-action)',
  tinta = 'currentColor',
  fraco = 'var(--sz-line)'
type Props = { tipo: Estudo; dados: Versao['dados'] }
function Grafico({ tipo, dados: [a, b, c] }: Props) {
  const fim =
    tipo === 'ciclos' ? Math.max(20, b) : tipo === 'receita' ? 30 : tipo === 'quadratica' ? 4 : 8
  const ini = tipo === 'receita' ? 20 : tipo === 'quadratica' ? -4 : 0
  const base = [2, 3, 10][a] ?? 2
  const f = (x: number) =>
    tipo === 'receita'
      ? receita(x, b)
      : tipo === 'potencias'
        ? base ** x
        : tipo === 'fator' && c
          ? 100 + a * x
          : curva(tipo, x, a, b)
  const valores = Array.from({ length: 121 }, (_, i) => ini + ((fim - ini) * i) / 120)
  const passo = (tipo === 'receita' && c) || tipo === 'ciclos' || tipo === 'quadratica' ? 0.5 : 1
  const ativo = tipo === 'receita' ? a : tipo === 'fator' || tipo === 'potencias' ? b : c
  const minimo =
    tipo === 'receita' ? Math.min(...valores.map(f)) - 10 : Math.min(0, ...valores.map(f))
  const max = Math.max(1, ...valores.map(f))
  const x = (n: number) => 56 + (230 * (n - ini)) / (fim - ini)
  const y = (n: number) => 136 - (110 * (n - minimo)) / (max - minimo)
  const label = (v: number) => (Math.abs(v) > 9999 ? v.toExponential(1) : fmt(v))
  return (
    <>
      <svg
        viewBox="0 0 310 170"
        role="img"
        aria-label={`Gráfico de ${ini} a ${fim}. No ponto selecionado, ${fmt(f(ativo))}`}
      >
        {[minimo, (max + minimo) / 2, max].map((v) => (
          <g key={v}>
            <text x="44" y={y(v) + 4} textAnchor="end">
              {label(v)}
            </text>
            <path d={`M56 ${y(v)}h230`} stroke={fraco} />
          </g>
        ))}
        {Array.from({ length: 5 }, (_, i) => ini + (i * (fim - ini)) / 4).map((v) => (
          <text key={v} x={x(v)} y="154" textAnchor="middle">
            {fmt(v)}
          </text>
        ))}
        {tipo === 'ciclos' && (
          <>
            <path d={`M56 ${y(4)}h230`} stroke={tinta} strokeDasharray="3 3" />
            {Array.from({ length: Math.ceil(fim / b) }, (_, i) => i * b).map((t) => (
              <rect
                key={t}
                x={x(t)}
                y={y(4 + a)}
                width={x(Math.min(t + b / 2, fim)) - x(t)}
                height={y(4) - y(4 + a)}
                fill={azul}
                opacity="0.16"
              />
            ))}
          </>
        )}
        <polyline
          points={valores.map((n) => `${x(n)},${y(f(n))}`).join(' ')}
          fill="none"
          stroke={azul}
          strokeWidth="2.5"
        />
        <path d={`M${x(ativo)} 136V${y(f(ativo))}`} stroke={tinta} strokeDasharray="4 3" />
        <circle cx={x(ativo)} cy={y(f(ativo))} r="5" fill={azul} stroke="white" strokeWidth="2" />
      </svg>
      <small>
        {
          {
            receita: 'Preço e receita em reais · eixo vertical ampliado',
            ciclos: 'Minutos e altura em metros · faixas acima de 4 m',
            quadratica: 'Entrada x e saída y',
            potencias: 'Expoente e potência',
            fator: 'Horas e quantidade restante em %',
          }[
            'receita' === tipo
              ? 'receita'
              : tipo === 'ciclos'
                ? 'ciclos'
                : tipo === 'quadratica'
                  ? 'quadratica'
                  : tipo === 'potencias'
                    ? 'potencias'
                    : 'fator'
          ]
        }
      </small>
      {tipo === 'ciclos' && (
        <svg
          viewBox="0 0 310 126"
          role="img"
          aria-label="Roda sincronizada com o instante selecionado"
        >
          <path d="M8 62H302" stroke={fraco} strokeDasharray="4 4" />
          <circle cx="82" cy="62" r={13 * a} stroke={azul} fill="none" strokeWidth="3" />
          <line
            x1="82"
            y1="62"
            x2={82 + 13 * a * Math.cos((2 * Math.PI * c) / b)}
            y2={114 - 13 * alturaRoda(c, a, b, 4)}
            stroke={azul}
            strokeWidth="2"
          />
          <circle
            cx={82 + 13 * a * Math.cos((2 * Math.PI * c) / b)}
            cy={114 - 13 * alturaRoda(c, a, b, 4)}
            r="6"
            fill={tinta}
          />
          <text x="160" y="48">
            Centro a 4 m
          </text>
          <text x="160" y="85">
            {fmt(c)} min · {fmt(alturaRoda(c, a, b, 4))} m
          </text>
        </svg>
      )}
      <details>
        <summary>Tabela de valores</summary>
        {Array.from({ length: Math.floor((fim - ini) / passo) + 1 }, (_, i) => i * passo + ini).map(
          (n) => (
            <div key={n}>
              {fmt(n)} → {fmt(f(n))}
            </div>
          ),
        )}
      </details>
    </>
  )
}
function Forma({ tipo, dados: [a, b, c] }: Props) {
  if (tipo === 'piso') {
    const lado = 10 + c * 1.6
    const vertices = Array.from({ length: a }, (_, i) =>
      [
        ((lado * Math.sin((i * Math.PI) / a)) / Math.sin(Math.PI / a)) *
          Math.cos(((i - 1) * Math.PI) / a),
        ((lado * Math.sin((i * Math.PI) / a)) / Math.sin(Math.PI / a)) *
          Math.sin(((i - 1) * Math.PI) / a),
      ].join(','),
    ).join(' ')
    return (
      <svg viewBox="0 0 300 160" role="img" aria-label="Polígonos ao redor de um vértice">
        <g transform="translate(150 80)">
          {Array.from({ length: b }, (_, i) => i * (180 - 360 / a)).map((angulo) => (
            <polygon
              key={angulo}
              transform={`rotate(${angulo})`}
              points={vertices}
              stroke={azul}
              fill={azul}
              fillOpacity=".16"
              strokeWidth="1.4"
            />
          ))}
        </g>
      </svg>
    )
  }
  if (tipo === 'mapa') {
    const k = Math.cos((a * Math.PI) / 180),
      r = 5 * Math.sqrt(c)
    return (
      <svg viewBox="0 0 300 160" role="img" aria-label="Forma local original e forma projetada">
        <circle cx="60" cy="70" r={r} fill={azul} />
        <ellipse
          cx="215"
          cy="70"
          rx={r / k}
          ry={b ? r * k : r / k}
          fill={azul}
          fillOpacity=".55"
          stroke={azul}
        />
        <text x="60" y="148" textAnchor="middle">
          Original
        </text>
        <text x="215" y="148" textAnchor="middle">
          Projeção
        </text>
      </svg>
    )
  }
  const x = 10 * a,
    y = 8 * c,
    u = 4 * b,
    v = -3 * b
  return (
    <svg viewBox="0 0 230 160" role="img" aria-label="Paralelepípedo e diagonais">
      <g transform="translate(28 138)" fill="none" stroke={tinta}>
        {[0, 1].map((i) => (
          <rect key={i * b} x={u * i} y={v * i - y} width={x} height={y} />
        ))}
        {[0, x].map((w) =>
          [0, -y].map((h) => <line key={`${w} ${h}`} x1={w} x2={w + u} y1={h} y2={h + v} />),
        )}
        <path d={`M0 0L${x + u} ${v}`} stroke={azul} strokeDasharray="4 3" strokeWidth="2" />
        <path d={`M0 0L${x + u} ${v - y}`} stroke={azul} strokeWidth="3" />
      </g>
    </svg>
  )
}
export function Visual({ tipo, dados }: Props) {
  const [a, b, c] = dados
  if (['quadratica', 'receita', 'potencias', 'fator', 'ciclos'].includes(tipo))
    return <Grafico tipo={tipo} dados={dados} />
  if (['espaco', 'piso', 'mapa'].includes(tipo)) return <Forma tipo={tipo} dados={dados} />
  if (tipo === 'amostra') {
    const r = amostrarFeira(a, b, c)
    return (
      <>
        <svg viewBox="0 0 300 180" role="img" aria-label="Público e espera em minutos">
          <path d="M32 10V145H290" stroke={tinta} fill="none" />
          <text x="8" y="14">
            18
          </text>
          <text x="12" y="145">
            0
          </text>
          <text x="255" y="164">
            80
          </text>
          <text x="85" y="168">
            Pessoas
          </text>
          <text x="38" y="14">
            Minutos
          </text>
          {r.amostra.map(([x, y]) => (
            <circle key={x} cx={32 + x * 3} cy={145 - 7.5 * y} r="5" fill={azul} />
          ))}
        </svg>
        <small>Espera · número de registros</small>
        {r.frequencias
          .map((n, i) => ({ n, inicio: i * b }))
          .map(({ n, inicio }) => (
            <div key={inicio}>
              {inicio} a {inicio + b - 1} min · <b>{n}</b> {'▮'.repeat(n)}
            </div>
          ))}
        <details>
          <summary>Dados da amostra</summary>
          {r.amostra.map(([p, t]) => (
            <div key={p}>
              {p} pessoas · {t} min
            </div>
          ))}
        </details>
      </>
    )
  }
  if (tipo === 'codigo')
    return (
      <p>
        A máquina multiplica por três e subtrai seis. Na volta, use a saída como entrada. Exemplo de
        sintaxe: somar 1
      </p>
    )
  if (tipo === 'risco')
    return (
      <p>
        Em cem eventos semelhantes · {a} com chuva em média. A tenda impede toda a perda no modelo.
      </p>
    )
  if (tipo === 'precisao')
    return (
      <p>
        {a} g ÷ {b} L · volume considerado exato. Resolução de {[100, 10, 1][c]} g.
      </p>
    )
  if (tipo === 'rede') {
    const r = estadoRede(a, b, c)
    return (
      <svg viewBox="0 0 300 165" role="img" aria-label={r.rota}>
        {['Fibra', 'Rádio'].map((nome, i) => {
          const ativo = i ? b : !a
          return (
            <g key={nome}>
              <path
                d={`M32 80L145 ${i ? 135 : 25}L263 80`}
                fill="none"
                stroke={ativo ? azul : tinta}
                strokeDasharray={ativo ? '' : '4 5'}
                strokeWidth={ativo ? 3 : 1}
              />
              <text x="145" y={i ? 152 : 15} textAnchor="middle">
                {nome} · {ativo ? 'ligada' : 'fora'}
              </text>
            </g>
          )
        })}
        <circle cx="32" cy="80" r="12" fill={azul} />
        <rect x="251" y="65" width="24" height="30" rx="4" fill={r.ok ? azul : fraco} />
        <text x="32" y="111" textAnchor="middle">
          PC
        </text>
        <text x="259" y="111" textAnchor="middle">
          Servidor
        </text>
      </svg>
    )
  }
  if (tipo === 'ia')
    return (
      <>
        <small>Treino fictício · sinal e classe</small>
        <p>
          1 → 0, 4 → 1, 8 → 1{a > 0 ? ', 6 → 0' : ''}
          {a === 2 ? ', 10 → 0' : ''}
        </p>
        <table>
          <thead>
            <tr>
              <th>Grupo</th>
              <th>Sinal</th>
              <th>Real</th>
              <th>Modelo</th>
            </tr>
          </thead>
          <tbody>
            {matrizIA(a, b, c).map((r) => (
              <tr key={r.x}>
                <td>{r.grupo}</td>
                <td>{fmt(r.x)}</td>
                <td>{r.esperado}</td>
                <td>
                  {r.previsto} {r.acerto ? '✓' : '×'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </>
    )
  if (tipo === 'prazoBanco')
    return (
      <ol>
        {linhaTempo(a, b, c).map((e) => (
          <li key={e.dia}>
            <b>{e.dia}</b> · {e.evento} {reais(e.valor)}
            <br />
            Saldo {reais(e.saldo)}
          </li>
        ))}
      </ol>
    )
  if (tipo === 'parcelas')
    return (
      <ol>
        {fluxoCaixa(a, b, c).map((e) => (
          <li key={e.mes}>
            Mês {e.mes} · acumulado {reais(e.acumulado)} · parcela a valor presente{' '}
            {reais(e.presente)}
          </li>
        ))}
      </ol>
    )
  if (tipo === 'titulo' || tipo === 'resgate')
    return (
      <ol>
        {(tipo === 'titulo' ? [0, 5, 10, 15, 20] : [180, 181, 361, 721]).map((x) => (
          <li key={x}>
            {x}
            {tipo === 'titulo' ? '%' : ' dias'} · {estudos[tipo].medir(x, b, c)}
          </li>
        ))}
      </ol>
    )
  if (tipo === 'prova')
    return (
      <>
        {[a + c, b - c].map((n, i) => (
          <p key={i ? 'monte-b' : 'monte-a'}>
            {i ? 'B' : 'A'} · {'●'.repeat(Math.max(0, n))}
          </p>
        ))}
      </>
    )
  if (tipo === 'painel')
    return (
      <>
        {[-1, 0, a - 1, a, 101].map((n) => (
          <p key={n}>
            {n}% → {b && (n < 0 || n > 100) ? 'Falha do sensor' : n < a ? 'Regar' : 'Não regar'}
          </p>
        ))}
      </>
    )
  if (tipo === 'acesso')
    return (
      <p>
        {a ? 'Buscar → Escolher → Salvar' : 'Janeiro → Fevereiro → Março → … → Dezembro'} ·{' '}
        {b ? 'Tab e Enter' : 'Cliques'}
      </p>
    )
  if (tipo === 'errata')
    return (
      <svg viewBox="0 0 240 132" role="img" aria-label="Comparação de 10 e 12 minutos">
        {[10, 12].map((n, i) => (
          <g key={n}>
            <rect
              x={60 + 90 * i}
              width="50"
              height={((n - a) * 90) / (12 - a)}
              y={110 - ((n - a) * 90) / (12 - a)}
              fill={azul}
            />
            <text x={85 + 90 * i} y={105 - ((n - a) * 90) / (12 - a)} textAnchor="middle">
              {n} min
            </text>
          </g>
        ))}
        <text x="25" y="112">
          {a}
        </text>
      </svg>
    )
  return (
    <p>
      {tipo === 'equipe'
        ? 'Revisora · “Preciso comentar sem deixar desconhecidos editarem o mural.”'
        : tipo === 'conselho'
          ? 'Conselho · “E se a rede cair? Reserve uma hora sem cortar os testes.”'
          : 'Turma · “Sem áudio, como sabemos que a horta poupou 12 litros no teste?”'}
    </p>
  )
}
