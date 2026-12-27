import { TURNOS } from './oficina-simulador'

export function VagasPorTurno({ saldos }: { saldos?: readonly number[] }) {
  return (
    <svg
      className="ea-mapa"
      viewBox="0 0 800 450"
      role="img"
      aria-label={TURNOS.map(
        ({ nome, lugares, reservas }, i) =>
          `${nome}: ${lugares} lugares, ${reservas} reservas, saldo ${saldos?.[i] ?? 'a calcular'}`,
      ).join('. ')}
      textAnchor="middle"
      fontWeight="900"
    >
      {TURNOS.map(({ nome, lugares, reservas }, i) => {
        const saldo = saldos?.[i]
        const acima = saldo !== undefined && saldo > lugares
        return (
          <g key={nome} transform={`translate(${26 + i * 392} 34)`}>
            <rect width="356" height="382" rx="26" fill="white" stroke="#d6deea" strokeWidth="4" />
            <rect width="356" height="70" rx="26" fill="#1b5cf3" />
            <rect y="40" width="356" height="30" fill="#1b5cf3" />
            <text x="178" y="48" fontSize="34" fill="white">
              {nome}
            </text>
            {Array.from({ length: lugares }, (_, j) => {
              const x = 72 + (j % 3) * 106
              const y = 130 + Math.floor(j / 3) * 96
              return (
                <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
                  {j < reservas ? (
                    <g fill="#5b6785">
                      <circle r="19" cy="-17" />
                      <path d="M-32 32q0-36 32-36t32 36Z" />
                    </g>
                  ) : (
                    <rect
                      x="-35"
                      y="-35"
                      width="70"
                      height="70"
                      rx="16"
                      stroke="#8294b3"
                      strokeDasharray="8 6"
                      strokeWidth="4"
                      fill="none"
                    />
                  )}
                </g>
              )
            })}
            <rect
              x="24"
              y="298"
              width="308"
              height="66"
              rx="16"
              fill={acima ? '#fff3c4' : saldo === undefined ? '#eef2fa' : '#dcfce7'}
            />
            <text x="178" y="342" fontSize="32" fill="#0f1a33">
              {saldo ?? '?'} {saldo === 1 ? 'vaga livre' : 'vagas livres'}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function Canteiros({
  umidade,
  alertas = [],
}: {
  umidade: readonly number[]
  alertas?: readonly string[]
}) {
  return (
    <svg
      className="ea-mapa"
      viewBox="0 0 800 450"
      role="img"
      aria-label={umidade
        .map((v, i) => `${'ABC'[i]} ${v}%${alertas.includes('ABC'[i]!) ? ', alerta' : ''}`)
        .join('. ')}
    >
      <rect width="800" height="450" fill="#dff3ff" />
      <rect y="330" width="800" height="120" fill="#b9d98f" />
      {umidade.map((v, i) => {
        const nome = 'ABC'[i]!
        const alerta = alertas.includes(nome)
        const h = i ? 62 : 40
        return (
          <g key={nome} transform={`translate(${150 + i * 250} 0)`}>
            <rect x="-110" y="330" width="220" height="78" rx="14" fill="#8a5a34" />
            <rect x="-110" y="318" width="220" height="26" rx="13" fill="#5b3a20" />
            {[-62, 0, 62].map((x) => (
              <path
                key={x}
                d={`M${x} 320v-${h}M${x} ${320 - h / 2}q-22-4-24-26 24 0 24 26q2-28 26-30-2 28-26 30`}
                stroke={i ? '#2e8b57' : '#9a9b3a'}
                strokeWidth="5"
                fill={i ? '#4fb870' : '#c9c25a'}
              />
            ))}
            <rect
              x="-82"
              y="128"
              width="164"
              height="76"
              rx="18"
              fill={alerta ? '#fff3c4' : 'white'}
              stroke={alerta ? '#b98100' : '#d6deea'}
              strokeWidth="4"
            />
            <text y="180" fontSize="40" textAnchor="middle" fill="#0f1a33" fontWeight="900">
              {nome} {v}%
            </text>
            {alerta && (
              <g>
                <circle cy="74" r="34" fill="#b55a00" />
                <text y="90" textAnchor="middle" fontWeight="900" fontSize="48" fill="white">
                  !
                </text>
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}
