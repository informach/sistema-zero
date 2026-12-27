'use client'
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  CircleDashed,
  Radio,
  Sprout,
  TriangleAlert,
} from 'lucide-react'
import { PainelFinal } from './pulso-projeto'
import type { Cenario, Plano, Quadro } from './pulso-simulador'

import { Canteiros } from './quadros-da-aula'

function Grafico({ q, c }: { q: Quadro; c: Cenario }) {
  if (c.cena === 'limiar' && q.valores) return <Canteiros umidade={q.valores} alertas={q.alertas} />
  if (q.robo !== undefined)
    return (
      <div
        className="pv-grade"
        role="img"
        aria-label={
          'Robô na linha ' +
          (1 + Math.floor(q.robo / 3)) +
          ', coluna ' +
          ((q.robo % 3) + 1) +
          '. Centro bloqueado. Sensor na primeira linha, terceira coluna.'
        }
      >
        {Array.from({ length: 9 }, (_, i) => (
          <span
            key={'c' + String(i)}
            data-trilha={q.caminho?.includes(i) && i !== q.robo}
            data-pos={i === q.robo ? 'robo' : i === 4 ? 'obstaculo' : i === 2 ? 'meta' : 'livre'}
          >
            {i === q.robo ? (
              <Bot />
            ) : i === 4 ? (
              <TriangleAlert />
            ) : i === 2 ? (
              <Radio />
            ) : q.caminho?.includes(i) ? (
              q.caminho.indexOf(i) === 0 ? (
                'Base'
              ) : (
                q.caminho.indexOf(i)
              )
            ) : i === 6 ? (
              'Base'
            ) : (
              <CircleDashed />
            )}
          </span>
        ))}
      </div>
    )
  if (q.grafico && q.valores) {
    const valores = q.valores
    const cores = ['#bedfff', '#fdd678', '#71f8bd']
    const soma = valores.reduce((s, v) => s + v, 0)
    const pontos = valores.map((v, i) => [48 + i * 132, 140 - v * 1.15] as const)
    return (
      <div className="pv-serie">
        <svg
          viewBox="0 0 360 170"
          role="img"
          aria-label={
            (q.grafico === 'linha' ? 'Série de medições. ' : 'Divisão incorreta em fatias. ') +
            q.itens.join(', ')
          }
        >
          {q.grafico === 'linha' ? (
            <>
              {[0, 50, 100].map((n) => (
                <g key={n}>
                  <path
                    d={'M44 ' + (140 - n * 1.15) + 'H342'}
                    stroke="#95beb4"
                    strokeDasharray="4 4"
                  />
                  <text x="2" y={145 - n * 1.15} fill="white">
                    {n}%
                  </text>
                </g>
              ))}
              <polyline
                points={pontos.map((p) => p.join(',')).join(' ')}
                stroke="#b9f8aa"
                strokeWidth="4"
                fill="none"
              />
              {pontos.map(([x, y], i) => (
                <g key={x}>
                  <circle cx={x} cy={y} r="7" fill={cores[i]} />
                  <text x={x} y={y - 14} textAnchor="middle" fill="white">
                    {valores[i]}%
                  </text>
                  <text x={x} y="164" fill="white" textAnchor="middle">
                    {q.itens[i]?.split(' ')[0]}
                  </text>
                </g>
              ))}
            </>
          ) : (
            <>
              {valores.map((v, i) => (
                <g key={v}>
                  <circle
                    cx="89"
                    cy="85"
                    r="49"
                    fill="none"
                    pathLength="100"
                    stroke={cores[i]}
                    strokeWidth="43"
                    strokeDasharray={(v / soma) * 100 + ' 100'}
                    strokeDashoffset={
                      (-valores.slice(0, i).reduce((t, n) => t + n, 0) / soma) * 100
                    }
                  />
                  <text x="198" y={51 + i * 39} fill={cores[i]}>
                    {q.itens[i]}
                  </text>
                </g>
              ))}
            </>
          )}
        </svg>
      </div>
    )
  }
  if (q.valores)
    return (
      <div className="pv-grafico">
        {c.cena === 'escala' && (
          <small>{q.valores[0] === 50 ? 'Eixo de 97 a 99 litros' : 'Eixo de 0 a 100 litros'}</small>
        )}
        {q.itens.map((t, i) => (
          <div key={t} data-agora={q.foco === i}>
            <span>{t}</span>
            <div>
              <i style={{ width: Math.min(100, Math.max(0, q.valores?.[i] ?? 0)) + '%' }} />
              {['balanco', 'painel', 'limiar'].includes(c.cena) && (
                <em style={{ left: (q.limite ?? 30) + '%' }} />
              )}
            </div>
          </div>
        ))}
        {['limiar', 'balanco', 'painel'].includes(c.cena) && (
          <small>Linha tracejada • {q.limite ?? 30}% de umidade</small>
        )}
      </div>
    )
  return (
    <div className="ea-dados" data-grade={c.cena === 'custos'}>
      {q.itens.map((v, i) => (
        <div
          key={String(i) + v}
          data-agora={i === q.foco}
          data-apagado={q.base !== undefined && i < q.foco}
        >
          {c.cena !== 'custos' && (
            <small>
              {c.cena === 'sensor' || c.cena === 'depurar' || c.cena === 'gerador'
                ? i
                : '0' + (i + 1)}
            </small>
          )}
          <b>{v}</b>
          {(c.cena === 'fluxo' || c.cena === 'pedido') && i < q.itens.length - 1 && <ArrowRight />}
        </div>
      ))}
    </div>
  )
}
type Props = {
  c: Cenario
  p: Plano
  q: Quadro
  passo: number
  contador: number
  total: number
  demo: boolean
  fim: boolean
  erro: boolean
}
export function PainelPulso({ c, p, q, contador, total, demo, fim, erro }: Props) {
  const projeto = fim && c.cena === 'painel'
  return (
    <div className="ea-painel" data-cena={c.cena}>
      <div className="ea-led">
        {fim ? <BadgeCheck /> : <Sprout />}
        {demo
          ? 'Demonstração'
          : projeto
            ? 'Entrega da dupla'
            : fim
              ? 'Teste concluído'
              : erro
                ? 'Revise seu teste'
                : contador
                  ? 'Em execução'
                  : 'Pulso Verde'}
        {!!contador && !projeto && (
          <span>
            {contador} / {total}
          </span>
        )}
      </div>
      {projeto ? (
        <PainelFinal inicio={[5, 6, 8][p[0]!]!} dose={p[1]! + 1} />
      ) : (
        <>
          <Grafico q={q} c={c} />
          {q.codigo && (
            <code className="pv-codigo">
              {q.codigo.split(' → ').map((op, i) => (
                <span key={String(i) + op}>
                  {i > 0 ? ' → ' : ''}
                  {q.instrucao === i ? <mark>{op}</mark> : op}
                </span>
              ))}
            </code>
          )}
          <div className="ea-leitura" role="status" data-erro={erro}>
            <strong>{q.texto}</strong>
            {q.nota && <small>{q.nota}</small>}
          </div>
        </>
      )}
    </div>
  )
}
