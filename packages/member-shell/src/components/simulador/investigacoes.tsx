import {
  calcular,
  casos,
  fmt,
  geometrico,
  percorrerGrafo,
  testar,
} from '@sistemazero/core/activity-games/simulador'
import { Comando } from '@sistemazero/ui/kids/computador'
import { Play, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { Janela, type Tela } from './comum'
import { Geometria } from './geometria'
import { Historico, Registro } from './historico'

function Rede(tela: Tela) {
  const cat = tela.c.lab === 'catraca'
  const eventos = cat ? ['Validar', 'Passar', 'Expirar'] : ['Rota 1', 'Rota 2']
  const estados = cat
    ? ['A · Fechada', 'B · Liberada', 'C · Passagem', 'D · Alerta']
    : ['A · Entrada', 'B · Praça', 'C · Pátio', 'D · Feira']
  const salvo = JSON.parse(tela.s.values.laboratorio ?? 'null')
  const [mapa, ligar] = useState<number[]>(salvo?.[0] ?? Array(4 * eventos.length).fill(0))
  const [seq, rodar] = useState<number[]>(salvo?.[1] ?? [])
  const caminho = percorrerGrafo(mapa, seq)
  const pos = [
    [30, 80],
    [150, 25],
    [150, 135],
    [270, 80],
  ]
  return (
    <>
      <fieldset disabled={tela.bloqueada}>
        <legend>{cat ? 'Estados da catraca' : 'Conexões do mapa'}</legend>
        {estados.map((nome, i) => (
          <section key={nome}>
            <b>{nome}</b>
            <div className="kz-par">
              {eventos.map((op, j) => {
                const k = i * eventos.length + j
                return (
                  <label key={op}>
                    {op}
                    <select
                      aria-label={`${nome} ${op}`}
                      value={mapa[k]}
                      onChange={(e) => ligar(mapa.map((v, h) => (h === k ? +e.target.value : v)))}
                    >
                      {estados.map((s, l) => (
                        <option key={s} value={l}>
                          {s[0]}
                        </option>
                      ))}
                    </select>
                  </label>
                )
              })}
            </div>
          </section>
        ))}
      </fieldset>
      <fieldset disabled={tela.bloqueada}>
        <legend>Simular a partir de A</legend>
        <svg viewBox="0 0 300 160" role="img" aria-label="Caminho percorrido">
          {mapa.map((fim, i) => {
            const ini = Math.floor(i / eventos.length),
              [x, y] = pos[ini]!,
              [u, v] = pos[fim]!
            return (
              <line
                key={estados[ini]! + eventos[i % eventos.length]}
                x1={x}
                y1={y}
                x2={u}
                y2={v}
                stroke={
                  caminho.some((n, k) => n === ini && caminho[k + 1] === fim)
                    ? 'var(--sz-action)'
                    : 'var(--sz-line)'
                }
                strokeWidth="3"
              />
            )
          })}
          {pos.map(([x, y], i) => (
            <g key={estados[i]} transform={`translate(${x} ${y})`}>
              <circle
                r="18"
                fill={caminho.at(-1) === i ? 'var(--sz-action)' : 'var(--sz-surface)'}
                stroke="currentColor"
              />
              <text
                textAnchor="middle"
                y="5"
                style={{ fill: caminho.at(-1) === i ? 'var(--sz-surface)' : 'currentColor' }}
              >
                {'ABCD'[i]}
              </text>
            </g>
          ))}
        </svg>
        <output aria-live="polite">
          {caminho.map((n, i) => (i ? ` → ${eventos[seq[i - 1]!]} → ` : '') + 'ABCD'[n]).join('')}
        </output>
        <div>
          {eventos.map((s, i) => (
            <Comando
              key={s}
              icone={Play}
              disabled={seq.length >= 8}
              onClick={() => rodar([...seq, i])}
            >
              {s}
            </Comando>
          ))}
          <Comando icone={Undo2} onClick={() => rodar([])}>
            Limpar caminho
          </Comando>
        </div>
        {seq.length > 0 && <Registro tela={tela} dados={[mapa, seq]} />}
      </fieldset>
    </>
  )
}
type Caso = keyof typeof casos
function Evolucao({ tipo, dados }: { tipo: Caso; dados: number[] }) {
  const [a = 0, b = 0, c = 0] = dados
  const linhas = calcular(tipo, dados)
  const coluna = tipo === 'jurosDuplos'
  const valores = linhas.flatMap((x) => (coluna ? x : [x[1]!]))
  const min = Math.min(0, ...valores),
    max = Math.max(1, ...valores)
  const y = (v: number) => 138 - (114 * (v - min)) / (max - min)
  const x = (i: number) => 30 + (240 * i) / (linhas.length - 1)
  const serie = (k: number) => (
    <polyline
      stroke={k ? 'var(--sz-action)' : 'currentColor'}
      strokeDasharray={k ? '' : '5 3'}
      strokeWidth="2.6"
      fill="none"
      points={linhas.map((p, i) => `${x(i)},${y(p[k]!)}`).join(' ')}
    />
  )
  if (coluna || tipo === 'fatores')
    return (
      <>
        <strong>
          {coluna
            ? 'Simples (tracejado) e compostos (contínuo)'
            : `(x − ${b})(x − ${c}) = x² − ${b + c}x + ${b * c}`}
        </strong>
        <svg
          viewBox="0 0 300 160"
          role="img"
          aria-label={coluna ? 'Saldo por mês' : 'Valor da expressão por x'}
        >
          <path d={`M30 20V138 M30 ${y(0)}H270`} stroke="currentColor" fill="none" />
          {serie(1)}
          {coluna ? (
            serie(0)
          ) : (
            <circle cx={x(a)} cy={y(linhas[a]![1]!)} r="5" fill="currentColor" />
          )}
          {linhas.map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade fixa desta etapa na série.
            <text key={i} x={x(i)} textAnchor="middle" y="155">
              {i}
            </text>
          ))}
        </svg>
        {coluna ? (
          <table>
            <thead>
              <tr>
                <th>Mês</th>
                <th>Simples (R$)</th>
                <th>Compostos (R$)</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map(([s, j], i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade fixa desta etapa na série.
                <tr key={i}>
                  <th>{i}</th>
                  <td>{s!.toFixed(2).replace('.', ',')}</td>
                  <td>{j!.toFixed(2).replace('.', ',')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <output>
            x = {a} → {linhas[a]![1]}. Comprimentos do terreno exigem x maior que as duas raízes.
          </output>
        )}
      </>
    )
  const [u = 0, v = 0, w = 0] = linhas.at(-1)!
  if (tipo === 'encomenda')
    return (
      <>
        <p>
          Pedido de {a} cadernos · Receita R$ {u + v}
        </p>
        <p>
          Custos R$ {u} · Lucro R$ {v}
        </p>
        <output>
          Custo unitário R$ {fmt(u / a)} · Margem {fmt((100 * v) / (u + v))}%
        </output>
        {[48, 72].map((n) => {
          const [c = 0, l = 0] = calcular('encomenda', [n])[0]!
          return (
            <label key={n}>
              {n} unidades · {fmt((100 * l) / (c + l))}%
              <meter min={0} max={100} value={(100 * l) / (c + l)} />
            </label>
          )
        })}
      </>
    )
  if (tipo === 'prazo')
    return (
      <>
        <b>10% simples ao ano · valores fictícios</b>
        <p>
          Valor hoje R$ {a} · No mês {b} R$ {fmt(v)}
        </p>
        <ol>
          {linhas.map(([, n], i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade fixa desta etapa na série.
            <li key={i}>
              Mês {i} · R$ {fmt(n!)} <meter value={n} min={0} max={a * 1.1} />
            </li>
          ))}
        </ol>
      </>
    )
  if (tipo === 'carteira')
    return (
      <>
        <p>
          Carteira fictícia · A {a} + B {400 - a}
        </p>
        <meter min={0} max={400} value={a} aria-label="Capital em A" />
        <output>
          A {fmt(u)} + B {fmt(v)} = R$ {fmt(u + v)}
        </output>
        <small>Um cenário isolado não prevê retornos futuros.</small>
      </>
    )
  if (tipo === 'estoque')
    return (
      <>
        <b>5 peças compartilhadas</b>
        <p>
          {!c
            ? 'Os dois leem 5 antes de gravar. B grava por último.'
            : 'B lê o saldo depois que A grava.'}
        </p>
        <output>
          A grava {5 - a}. B grava {v}. Saldo esperado {u}.{' '}
          {u < 0 ? 'Recuse a retirada que ultrapassa o saldo.' : ''}
        </output>
      </>
    )
  if (tipo === 'raizes')
    return (
      <>
        <output>
          √{a} ≈ {fmt(u)} · palpite {fmt(v)} · quadrado do palpite {fmt(v * v)}
        </output>
        <svg viewBox="0 0 300 60" aria-label="Raiz e aproximação na reta">
          <line x1="15" y1="30" x2="285" y2="30" stroke="currentColor" />
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <text key={n} x={15 + 54 * (n - 1)} y="52">
              {n}
            </text>
          ))}
          <circle cx={15 + 54 * (u - 1)} cy="24" r="5" fill="currentColor" />
          <circle cx={15 + 54 * (v - 1)} cy="34" r="5" fill="var(--sz-action)" />
        </svg>
      </>
    )
  if (tipo === 'dizima')
    return (
      <output>
        {a < 10 ** b
          ? `0,(${String(a).padStart(b, '0')}) = ${a}/${v} ≈ ${fmt(w)}`
          : 'Use um período que caiba nas casas escolhidas.'}
      </output>
    )
  if (tipo === 'inversa')
    return (
      <output>
        {a} equipes × {fmt(v)} h ≈ {b} horas de trabalho.
      </output>
    )
  if (tipo === 'projeto')
    return (
      <output>
        Energia ao chegar · {u} {u < 0 ? '· rota interrompida' : '· rota possível'}
      </output>
    )
  if (tipo === 'medir') return <output>Densidade · {fmt(u)} g/cm³</output>
  if (tipo === 'inclinar')
    return (
      <output>
        y = {a} × {c} + ({b}) = {u}
      </output>
    )
  return <output>{testar(tipo, JSON.stringify(dados))}</output>
}
function Modelo(tela: Tela) {
  const tipo = tela.c.lab as Caso
  const controles = casos[tipo]
  const [dados, mudar] = useState<number[]>(
    () => JSON.parse(tela.s.values.laboratorio ?? 'null') ?? controles.map(([, v]) => v),
  )
  return (
    <>
      <fieldset disabled={tela.bloqueada}>
        <legend>Parâmetros</legend>
        {controles.map(([nome, min, max, step], i) => (
          <label key={nome}>
            {nome} · {dados[i]}
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={dados[i]}
              onChange={(e) => mudar(dados.map((v, k) => (i === k ? +e.target.value : v)))}
            />
          </label>
        ))}
        <Registro tela={tela} dados={dados} />
      </fieldset>
      <article>
        <strong>Resultado simulado</strong>
        <Evolucao tipo={tipo} dados={dados} />
      </article>
    </>
  )
}
export function Laboratorios(tela: Tela) {
  const t = tela.c.lab
  const Conteudo =
    !t || geometrico(t) ? Geometria : t === 'catraca' || t === 'grafo' ? Rede : Modelo
  return (
    <Janela tela={tela}>
      <div className="kz-lab">
        <div className="kz-oficina">
          <Conteudo {...tela} />
        </div>
        <Historico tela={tela} />
      </div>
    </Janela>
  )
}
