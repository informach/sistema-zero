import { ensaioPesquisa, estatistica, fmt, turma } from '@sistemazero/core/activity-games/simulador'
import { Comando } from '@sistemazero/ui/kids/computador'
import { ChartNoAxesCombined, Table2 } from 'lucide-react'
import { useState } from 'react'
import { Janela, type Tela } from './comum'
import { Historico, Registro } from './historico'

const metodos = [
  'Censo · todas as linhas',
  'Conveniência · primeiras quatro',
  'Sistemática · a cada três desde A2',
  'Estratos · duas por turno',
]
const graficos = ['Colunas', 'Linha', 'Frequência por intervalo']
export function Pesquisa(tela: Tela & { voltar?: () => void; rascunho?: string[] }) {
  const salvo = ensaioPesquisa.safeParse(JSON.parse(tela.s.values.laboratorio ?? 'null')).data
  const [celulas, preencher] = useState(() =>
    (salvo?.[0] ?? turma).map((valor, i) => {
      const digitado = tela.rascunho?.[i]
      return digitado && /^\d{1,3}$/.test(digitado) ? digitado : String(valor)
    }),
  )
  const [a, amostrar] = useState(salvo?.[1] ?? 0),
    [l, agrupar] = useState(salvo?.[2] ?? 3)
  const [g, mostrar] = useState(salvo?.[3] ?? 0),
    [base, cortar] = useState(salvo?.[4] ?? 0)
  const v = celulas.map(Number)
  const s = estatistica(v, a, l)
  const grupos = g === 2
  const dados = grupos ? s.classes.map(([, n]) => n) : s.amostra
  const max = Math.max(base + 1, ...dados)
  const passo = 270 / dados.length
  const largo =
    dados.length > 9 && (max > 99 || (grupos && s.classes.some(([inicio]) => inicio > 99)))
  const x = (i: number) => 34 + (i + 0.5) * passo
  const y = (n: number) => 144 - (114 * (Math.max(base, n) - base)) / (max - base)
  const invalido = base > Math.min(...dados) || celulas.includes('')
  return (
    <Janela
      tela={{ ...tela, pesquisa: { celulas, preencher } }}
      titulo="Planilha · Pesquisa da feira"
    >
      <div className="kz-lab">
        {tela.voltar && (
          <>
            <Comando icone={Table2} onClick={tela.voltar}>
              Voltar ao rascunho
            </Comando>
            <small>
              Importei de A1 a A4 os inteiros de zero a 999. As demais células usam os dados da
              feira. Esta simulação não altera a folha original.
            </small>
          </>
        )}
        <div className="kz-oficina">
          <fieldset disabled={tela.bloqueada}>
            <legend>
              <Table2 size={18} /> Dados da feira
            </legend>
            <small>Tempo na fila em minutos. Use dados fictícios ao editar as células.</small>
            <label>
              Quem entra no cálculo?
              <select value={a} onChange={(e) => amostrar(+e.target.value)}>
                {metodos.map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <div className="kz-folha">
              {['Manhã', 'Tarde'].map((nome, t) => (
                <table key={nome}>
                  <caption>{nome}</caption>
                  <tbody>
                    {celulas.slice(6 * t, 6 * t + 6).map((n, i) => {
                      const k = 6 * t + i,
                        ref = `A${k + 1}`
                      return (
                        <tr key={ref} data-amostra={s.linhas.includes(k)}>
                          <th scope="row">{ref}</th>
                          <td>
                            <input
                              aria-label={`Célula ${ref}`}
                              inputMode="numeric"
                              value={n}
                              onChange={(e) => {
                                const z = e.target.value
                                if (/^\d{0,3}$/.test(z))
                                  preencher(celulas.map((s, j) => (j === k ? z : s)))
                              }}
                            />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              ))}
            </div>
            <Comando icone={Table2} onClick={() => preencher(turma.map(String))}>
              Repor dados iniciais
            </Comando>
          </fieldset>
          <fieldset disabled={tela.bloqueada}>
            <legend>
              <ChartNoAxesCombined size={18} /> Análise · {s.amostra.length} registros
            </legend>
            <label>
              Gráfico
              <select
                value={g}
                onChange={(e) => {
                  mostrar(+e.target.value)
                  cortar(0)
                }}
              >
                {graficos.map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <div className="kz-par">
              <label>
                Intervalo (min)
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={l}
                  onChange={(e) => agrupar(Math.min(500, Math.max(1, Math.round(+e.target.value))))}
                />
              </label>
              <label>
                Início do eixo
                <input
                  type="number"
                  min="0"
                  max={999}
                  value={base}
                  disabled={grupos}
                  onChange={(e) => cortar(Math.min(999, Math.max(0, Math.round(+e.target.value))))}
                />
              </label>
            </div>
            <small>
              {grupos ? 'Pessoas por faixa de tempo' : 'Minutos por registro selecionado'}
            </small>
            <svg
              viewBox="-12 0 328 170"
              role="img"
              aria-label={`${graficos[g]} ${dados.join(', ')}`}
            >
              <path d="M34 20 V144 H306" fill="none" stroke="currentColor" />
              <text x="28" y="32" textAnchor="end">
                {max}
              </text>
              <text x="28" y="144" textAnchor="end">
                {base}
              </text>
              {g === 1 && (
                <polyline
                  points={dados.map((n, i) => `${x(i)},${y(n)}`).join(' ')}
                  stroke="var(--sz-action)"
                  strokeWidth="2"
                  fill="none"
                />
              )}
              {dados.map((n, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade fixa desta etapa na série.
                <g key={i} style={largo ? { fontSize: 11 } : undefined}>
                  {g === 1 ? (
                    <circle cx={x(i)} cy={y(n)} r="4" fill="var(--sz-action)" />
                  ) : (
                    <rect
                      rx="2"
                      x={x(i) - passo * 0.39}
                      y={y(n)}
                      width={passo * 0.78}
                      height={144 - y(n)}
                      fill="var(--sz-action)"
                    />
                  )}
                  <text x={x(i)} y={y(n) - 6} textAnchor="middle">
                    {n}
                  </text>
                  <text x={x(i)} y={162} textAnchor="middle">
                    {grupos ? s.classes[i]?.[0] : s.linhas[i]! + 1}
                  </text>
                </g>
              ))}
            </svg>
            <small>
              {base ? 'Eixo cortado. As diferenças parecem maiores. ' : ''}
              {grupos
                ? 'Só faixas ocupadas. O número indica o início de cada faixa.'
                : g === 1
                  ? 'A linha sugere continuidade. Há uma ordem que justifique ligar os pontos?'
                  : 'Os números abaixo das colunas indicam as linhas da planilha.'}
            </small>
            <output aria-live="polite">
              Média {fmt(s.media)} · Mediana {fmt(s.mediana)} · Moda{' '}
              {s.modas.join(', ') || 'sem repetição'} · Amplitude {s.amplitude}
            </output>
            <details>
              <summary>Ver contas e frequências</summary>
              <p>
                {s.amostra.join(' + ')} = {s.amostra.reduce((a, b) => a + b, 0)}. Divida por{' '}
                {s.amostra.length} para obter a média.
              </p>
              {s.classes.map(([de, n]) => (
                <div key={de}>
                  {de} a {de + l - 1} min · {n} ({fmt((100 * n) / s.amostra.length)}%)
                </div>
              ))}
            </details>
            {invalido ? (
              <strong>
                Preencha as células e confira se o início do eixo não esconde valores.
              </strong>
            ) : (
              <Registro tela={tela} dados={[v, a, l, g, base]} />
            )}
          </fieldset>
        </div>
        <Historico tela={tela} />
      </div>
    </Janela>
  )
}
