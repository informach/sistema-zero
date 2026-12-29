import { corDoDedo } from './teclas'

/** A mão de quem digita, com o dedo da vez na cor dele. `active` negativo: nenhum. */
export function MaoDoPc({
  right,
  active,
  duasMaos,
  soAtivo,
}: {
  right?: boolean
  active: number
  /** A mão inteira de uma cor só, como as teclas dela. */
  duasMaos?: boolean
  /** Na Faísca só o dedo da vez tem a bolinha colorida. */
  soAtivo?: boolean
}) {
  const code = (i: number) => (right ? 9 - i : i)
  return (
    <svg
      className="kz-dig-mao"
      aria-hidden="true"
      viewBox="0 0 150 124"
      style={{ transform: right ? 'scaleX(-1)' : '' }}
    >
      <g stroke="#b56b41" strokeWidth="2.5" strokeLinejoin="round">
        <path
          d="M38 106Q14 86 14 66L9 43Q7 30 17 29Q26 28 28 40L33 56L28 22Q26 9 37 8Q46 8 48 20L52 48L52 14Q52 3 62 3T72 15L72 47L77 26Q80 13 90 15T98 30L94 66L112 51Q122 43 130 51Q136 58 126 69L101 97Q94 105 91 108L90 119H38Z"
          fill="#ffd1a1"
        />
        <path d="M53 77Q65 63 90 72" fill="none" stroke="#eaa577" strokeLinecap="round" />
        <rect x="31" y="103" width="67" height="18" rx="8" fill="#397afa" stroke="#1343b8" />
      </g>
      {[
        [18, 40],
        [38, 20],
        [62, 14],
        [88, 26],
        [121, 59],
      ].map(([x, y], i) =>
        soAtivo && active !== code(i) ? null : (
          <g key={x}>
            {active === code(i) && (
              <circle cx={x} cy={y} r="13" fill="white" stroke="var(--sz-ink)" strokeWidth="2.5" />
            )}
            <circle
              cx={x}
              cy={y}
              r={active === code(i) ? 9 : 5.7}
              data-dedo-ativo={active === code(i) ? active : undefined}
              fill={corDoDedo(code(i), duasMaos)}
            />
          </g>
        ),
      )}
    </svg>
  )
}
