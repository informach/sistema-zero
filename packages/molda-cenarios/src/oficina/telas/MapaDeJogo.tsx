import { FUNCOES, type PontoAtivo } from '@sistemazero/molda-cenarios-core/v2'
import { useState } from 'react'

type Ponto = PontoAtivo & { feito?: boolean }
type Local = { x: number; z: number }
export function MapaDeJogo({
  pontos,
  eu,
  selecionar,
}: {
  pontos: Ponto[]
  eu?: Local
  selecionar?: (id: string) => void
}) {
  const [aberto, mostrar] = useState(false)
  if (!pontos.length) return null
  let x = Infinity,
    z = Infinity,
    X = -Infinity,
    Z = -Infinity
  for (const p of pontos) {
    const r = p.tipo === 'area' ? p.alcance : 0
    x = Math.min(x, p.x - r)
    X = Math.max(X, p.x + r)
    z = Math.min(z, p.z - r)
    Z = Math.max(Z, p.z + r)
  }
  if (eu) {
    x = Math.min(x, eu.x)
    X = Math.max(X, eu.x)
    z = Math.min(z, eu.z)
    Z = Math.max(Z, eu.z)
  }
  const escala = Math.min(228 / Math.max(1, X - x), 124 / Math.max(1, Z - z))
  const u = (p: Local) => 130 + (p.x - (x + X) / 2) * escala,
    v = (p: Local) => 78 + (p.z - (z + Z) / 2) * escala
  const anteriores = new Map<string, Ponto>()
  return (
    <details className="mcn-mapa-jogo" onToggle={(e) => mostrar(e.currentTarget.open)}>
      <summary>Mapa de jogo · {pontos.length}</summary>
      {aberto && (
        <>
          {' '}
          <svg viewBox="0 0 260 156" role="img" aria-label="Mapa de objetivos. Norte para cima.">
            {pontos
              .filter((p) => p.tipo === 'area')
              .map((p) =>
                p.contorno ? (
                  <polygon
                    key={p.id}
                    points={p.contorno.map((q) => [u(q), v(q)].join(',')).join(' ')}
                    fill="#00ae9722"
                    stroke="#00ae97"
                  />
                ) : (
                  <circle
                    key={p.id}
                    cx={u(p)}
                    cy={v(p)}
                    r={p.alcance * escala}
                    fill="#00ae9722"
                    stroke="#00ae97"
                  />
                ),
              )}
            {pontos
              .filter((p) => p.tipo === 'portal' || p.tipo === 'sequencia')
              .sort((a, b) => a.ordem - b.ordem)
              .map((p) => {
                const k = p.tipo + p.grupo,
                  ant = anteriores.get(k)
                anteriores.set(k, p)
                return (
                  ant && (
                    <line
                      key={p.id}
                      x1={u(ant)}
                      y1={v(ant)}
                      x2={u(p)}
                      y2={v(p)}
                      stroke="currentColor"
                      strokeDasharray="3 2"
                    />
                  )
                )
              })}
            {pontos.map((p, i) => (
              <g key={p.id} transform={`translate(${u(p)} ${v(p)})`}>
                <title>{p.nome}</title>
                <circle r="9" fill={p.feito ? '#057656' : '#2053cc'} />
                <text textAnchor="middle" y="3.5" fill="white" fontSize="10">
                  {i + 1}
                </text>
              </g>
            ))}
            {eu && <circle cx={u(eu)} cy={v(eu)} r="4" stroke="#102454" fill="#ffc536" />}
          </svg>
          {eu && <small>Você em amarelo · +X à direita · +Z abaixo</small>}
          {pontos.map((p, i) => {
            const nome = [
              i + 1,
              p.nome,
              FUNCOES[p.tipo],
              p.tipo === 'sequencia' ? p.ordem : '',
              p.feito ? '✓' : '',
            ]
              .filter(Boolean)
              .join(' · ')
            return selecionar ? (
              <button type="button" key={p.id} onClick={() => selecionar(p.id)}>
                {nome}
              </button>
            ) : (
              <div key={p.id}>{nome}</div>
            )
          })}
        </>
      )}{' '}
    </details>
  )
}
