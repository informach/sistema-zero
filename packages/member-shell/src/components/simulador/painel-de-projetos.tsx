import {
  acimaDaLinha,
  alturaNaVolta,
  documento,
  type Estudo,
  fmt,
  gerarSenhas,
  linhasReserva,
  projeto,
  quadroAgenda,
  seriesTurnos,
  tarifaFaixa,
  type Versao,
} from '@sistemazero/core/activity-games/simulador'
import type { ReactNode } from 'react'

function Tabela({ titulos, linhas }: { titulos: string[]; linhas: (string | number)[][] }) {
  // A simulação de conflito mostra duas linhas idênticas quando a reserva se repete.
  const repeticoes = new Map<string, number>()
  const chave = (linha: (number | string)[]) => {
    const id = JSON.stringify(linha)
    const ordinal = (repeticoes.get(id) ?? 0) + 1
    repeticoes.set(id, ordinal)
    return `${id}-${ordinal}`
  }
  return (
    <table>
      <thead>
        <tr>
          {titulos.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map((r) => (
          <tr key={chave(r)}>
            {r.map((v, j) => (
              <td key={titulos[j]}>{v}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
const acao = 'var(--sz-action)'
function Figura({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <svg role="img" aria-label={nome} viewBox="0 0 320 166" fill="currentColor" fontSize="12">
      <title>{nome}</title>
      {children}
    </svg>
  )
}
const ate = (n: number) => Array.from({ length: n + 1 }, (_, i) => i)
function linha(
  f: (x: number) => number,
  n: number,
  x: number,
  y: number,
  w: number,
  h: number,
  max: number,
) {
  return ate(120)
    .map((i) => `${x + (i * w) / 120},${y - (h * f((n * i) / 120)) / max}`)
    .join(' ')
}
export function PainelRealizador({
  tipo,
  dados,
  revisao,
}: {
  tipo: Estudo
  dados: Versao['dados']
  revisao: boolean
}) {
  const [a, b, c] = dados
  if (projeto(tipo))
    return (
      <>
        {tipo === 'agendaTurno' && (
          <Tabela
            titulos={['Turno', 'Pedidos', 'Vagas', 'Fila']}
            linhas={quadroAgenda(a, b, revisao).map((r) => [r.turno, r.pedidos, r.vagas, r.fila])}
          />
        )}
        {tipo === 'muralOficina' && (
          <div className="kz-cartaz" aria-hidden="true">
            Oficina do Bairro
            <br />
            Sábado · {a}h
          </div>
        )}
        {tipo === 'escalaTurno' && (
          <Tabela
            titulos={['Registro', 'Início', 'Equipe']}
            linhas={
              revisao
                ? [
                    ['Sala', '9h', 'sem equipe'],
                    ['Revisora', '8h', 2],
                    ['Sua edição', `${a}h`, b],
                  ]
                : [
                    ['Sala', '9h', 1],
                    ['Sua edição', `${a}h`, b],
                  ]
            }
          />
        )}
        <small>
          {tipo === 'muralOficina' ? 'Leitura sem a imagem' : 'Documento gerado pela planilha'}
        </small>
        <p>{documento(tipo, dados, revisao)}</p>
      </>
    )
  if (tipo === 'reservas')
    return (
      <Tabela
        titulos={['Reserva', 'Situação']}
        linhas={linhasReserva(a, b, c).map((l) => [l.id, l.ativa ? 'Ativa' : 'Cancelada'])}
      />
    )
  if (tipo === 'ficha')
    return (
      <Tabela
        titulos={['Quem vê', 'Campos da ficha']}
        linhas={['Visitante', 'Recepção'].map((nome, i) => [
          nome,
          ['Turno', a ? 'Documento' : '', c && b <= i ? 'Telefone' : '']
            .filter(Boolean)
            .join(' · '),
        ])}
      />
    )
  if (tipo === 'parecerIA')
    return (
      <Tabela
        titulos={['Fonte', 'Informação']}
        linhas={[
          ['Expedição', '6 entregas, 2 pendentes'],
          ['Resumo automático', '8 entregas realizadas'],
          ['Relato humano', '5 entregas realizadas'],
        ]}
      />
    )
  if (tipo === 'senhas')
    return (
      <>
        <code>
          para n de {a} até {b} → gerar “emitir n”
        </code>
        <pre>{gerarSenhas(a, b).join('\n')}</pre>
      </>
    )
  if (tipo === 'pixAntes' || tipo === 'pixDepois')
    return (
      <Tabela
        titulos={['Conta fictícia', 'Movimento']}
        linhas={[
          ['Inicial', 'R$ 300'],
          ['Pix #28', a ? '− R$ 80' : 'Pendente'],
          ['Canal', b ? 'Aplicativo oficial' : 'Mensagem externa'],
        ]}
      />
    )
  if (tipo === 'dividas')
    return (
      <Tabela
        titulos={['Contrato', 'Saldo após extra', 'Juros (R$)']}
        linhas={[
          ['A', 500 - a, fmt(((500 - a) * b) / 100)],
          ['B', 300 + a, fmt(((300 + a) * c) / 100)],
        ]}
      />
    )
  if (tipo === 'aniversario')
    return (
      <Tabela
        titulos={['Depósito', 'Início do ciclo', 'Crédito proposto']}
        linhas={[
          ['10/03', '10/03', '10/04'],
          [
            `${[10, 29, 30, 31][a]}/03`,
            b ? '01/04' : 'No depósito',
            ['10/04', '01/04', '01/05'][c]!,
          ],
        ]}
      />
    )
  if (tipo === 'previdencia')
    return (
      <p>
        O emissor assume o compromisso. O distribuidor oferece o produto. A supervisão verifica se a
        entidade cumpre as regras. A garantia cobre eventos previstos.
      </p>
    )
  if (tipo === 'carteiraTurno')
    return (
      <Tabela
        titulos={['Posição', 'Valor (R$)']}
        linhas={[
          ['Ações', a * (b ? 9 : 10)],
          ['Estável', 1000 - 10 * a],
          ['Dividendo recebido', b === 2 ? a * 0.2 : 0],
        ]}
      />
    )
  if (tipo === 'fileiras')
    return (
      <Tabela
        titulos={['Fileira', 'Direta', 'Inversa', 'Soma']}
        linhas={ate(c - 1).map((i) => [i + 1, a + b * i, a + b * (c - 1 - i), 2 * a + b * (c - 1)])}
      />
    )
  if (tipo === 'espelho') {
    const x = 50 + 22 * a,
      y = 85 - 14 * b
    return (
      <Figura nome="O caminho passa pela margem. B refletido fica abaixo dela.">
        <path d="M12 85H310" stroke="currentColor" />
        <polyline points={`50,${y} ${x},85 270,43`} strokeWidth="3" fill="none" stroke={acao} />
        {!!c && (
          <>
            <path
              d={`M50 ${y}L270 127V43M${x} 85L270 127`}
              strokeDasharray="4 3"
              fill="none"
              stroke="currentColor"
            />
            <text x="275" y="135">
              B′
            </text>
          </>
        )}
        <circle cx={x} cy="85" r="4" />
        <text x="30" y={y}>
          A
        </text>
        <text x="275" y="42">
          B
        </text>
        <text x="85" y="155">
          Margem · 0 a 10 m
        </text>
      </Figura>
    )
  }
  if (tipo === 'barcos') {
    const x = 145 + 14 * b * Math.cos((c * Math.PI) / 180),
      y = 138 - 14 * b * Math.sin((c * Math.PI) / 180)
    return (
      <Figura nome="Duas rotas com partida comum. Segmento destacado entre os destinos.">
        <path
          d={`M${145 + a * 14} 138H145L${x} ${y}Z`}
          stroke="currentColor"
          fill={acao}
          fillOpacity=".1"
        />
        <line x1={145 + 14 * a} y1="138" x2={x} y2={y} stroke={acao} strokeWidth="3" />
        <text x={x} y={y - 7}>
          B
        </text>
        <text x={145 + a * 14} y="155">
          A
        </text>
        <text x="120" y="155">
          {c}°
        </text>
      </Figura>
    )
  }
  if (tipo === 'giroNivel') {
    const [l, r] = acimaDaLinha(b, c),
      y = 135 - 10 * alturaNaVolta(a, b),
      x = 115 + 8 * a
    return (
      <Figura nome="Roda e altura ao longo de 24 segundos. Faixa acima do limite na primeira volta.">
        <circle cx="56" cy="75" r="40" stroke="currentColor" fill="none" />
        <rect x={115 + 8 * l} y="29" width={8 * (r - l)} height="106" fill={acao} opacity=".15" />
        <path d="M115 25V135H307" stroke="currentColor" fill="none" />
        <polyline
          points={linha((t) => alturaNaVolta(t, b), 24, 115, 135, 192, 100, 10)}
          stroke={acao}
          fill="none"
          strokeWidth="2"
        />
        <path d={`M5 ${135 - c * 10}H310`} strokeDasharray="6 3" stroke="currentColor" />
        <circle cx={56 + 40 * Math.cos((2 * Math.PI * a) / b)} cy={y} r="5" fill={acao} />
        <circle cx={x} cy={y} r="4" />
        <text x="44" y="18">
          Linha {c} m
        </text>
        <text x="110" y="152">
          0
        </text>
        <text x="202" y="152">
          12
        </text>
        <text x="280" y="152">
          24 s
        </text>
      </Figura>
    )
  }
  if (tipo === 'dispersao') {
    const series = seriesTurnos(a, b, c)
    return (
      <>
        <Figura nome="Distribuições na mesma escala de zero a 25">
          <path d="M35 50H300M35 105H300" stroke="currentColor" />
          {series.map((s, i) => (
            <g key={i ? 'B' : 'A'}>
              <text x="12" y={55 + i * 55}>
                {i ? 'B' : 'A'}
              </text>
              {s.map((n) => (
                <circle
                  key={n}
                  cx={35 + n * 10}
                  cy={50 + i * 55}
                  r="4"
                  fill={i ? 'currentColor' : acao}
                />
              ))}
            </g>
          ))}
          {[0, 5, 10, 15, 20, 25].map((n) => (
            <text key={n} x={35 + n * 10} y="140">
              {n}
            </text>
          ))}
        </Figura>
        <Tabela
          titulos={['Turno', '1', '2', '3']}
          linhas={series.map((s, i) => [i ? 'B' : 'A', ...s])}
        />
      </>
    )
  }
  if (tipo === 'algarismos')
    return (
      <>
        <p>
          {a}^{b} = {String(BigInt(a) ** BigInt(b))}
        </p>
        <p>
          Intervalo proposto · [10^{c}, 10^{c + 1})
        </p>
        <meter min={0} max={60} value={b * Math.log10(a)} aria-label="Expoente decimal" />
      </>
    )
  if (tipo === 'franquia' || tipo === 'origem' || tipo === 'crescimento') {
    const conta = tipo === 'franquia',
      juros = tipo === 'origem'
    const f = (x: number) =>
      conta ? tarifaFaixa(x, b, c) : juros ? a * (1 + b / 100) ** x : a * (1 - b / 100) ** x
    const g = (x: number) => a * (1 + ((juros ? 1 : -1) * x * b) / 100)
    const n = conta ? 20 : c,
      max = conta || juros ? f(n) : a,
      pos = conta ? a : c
    return (
      <>
        <Figura nome="Curva contínua do modelo e comparação tracejada com variação fixa">
          <path d="M35 12V135H305" fill="none" stroke="currentColor" />
          <polyline
            points={linha(f, n, 35, 135, 260, 110, max)}
            stroke={acao}
            strokeWidth="3"
            fill="none"
          />
          {!conta && (
            <polyline
              points={linha(g, n, 35, 135, 260, 110, max)}
              stroke="currentColor"
              strokeDasharray="6 3"
              fill="none"
            />
          )}
          <circle cx={35 + (260 * pos) / n} cy={135 - (110 * f(pos)) / max} r="4" />
          <text x="30" y="152">
            0
          </text>
          <text x="268" y="152">
            {n}
            {conta ? ' GB' : ''}
          </text>
        </Figura>
        <Tabela
          titulos={conta ? ['GB', 'R$'] : ['Etapa', 'Por fator', 'Variação fixa']}
          linhas={
            conta
              ? [b - 1, b, b + 1].map((i) => [i, f(i)])
              : ate(n).map((i) => [i, fmt(f(i)), fmt(g(i))])
          }
        />
      </>
    )
  }
  if (tipo === 'caixas')
    return (
      <Tabela
        titulos={['Aresta', 'Face (cm²)', 'Volume (cm³)']}
        linhas={[a, a * b].map((x) => [x, x * x, x ** 3])}
      />
    )
  return null
}
