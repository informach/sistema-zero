import { cores } from './teclado'

function Folhas({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0 0Q-58 -20 -43 -49Q-12 -53 0 0" fill="#47ad49" />
      <path d="M0 0Q-7 -62 11 -67Q35 -53 0 0" fill="#70c844" />
      <path d="M0 0Q17 -50 43 -36Q48 -16 0 0" fill="#259960" />
    </g>
  )
}
function Flor({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0V40" stroke="#339746" strokeWidth="4" />
      <Folhas x={0} y={37} scale={0.34} />
      {[0, 60, 120, 180, 240, 300].map((d) => (
        <ellipse key={d} transform={`rotate(${d})`} cy="-10" rx="6" ry="10" fill="white" />
      ))}
      <circle r="8" fill="#ffc02e" />
    </g>
  )
}
export function HortaDoPc() {
  return (
    <svg
      className="kz-dt-garden"
      aria-hidden="true"
      viewBox="0 0 1100 180"
      preserveAspectRatio="none"
    >
      <g fill="#fff">
        <path d="M0 28q17 -16 34 -2a26 26 0 0 1 49 12q21 -2 23 19H0Z" />
        <path d="M750 30q0 -10 14 -10a19 19 0 0 1 37 0q15 0 15 10Z" opacity=".77" />
        <path d="M280 52q0 -13 17 -13a22 22 0 0 1 43 0q21 0 21 13Z" opacity=".69" />
      </g>
      <g
        transform="translate(1005 50)"
        fill="#ffc02e"
        stroke="#ffc02e"
        strokeWidth="5"
        strokeLinecap="round"
      >
        {Array.from({ length: 12 }, (_, i) => i * 30).map((angle) => (
          <path key={angle} d="M0 -36v-7" transform={`rotate(${angle})`} />
        ))}
        <circle r="26" stroke="#ffcb39" fill="#ffdb50" />
      </g>
      <path fill="#fff" d="M1017 79q1 -16 23 -15a27 26 0 0 1 52 -6l8 -2v23Z" />
      <path fill="#ade295" d="M0 110Q50 72 166 123T400 172Q670 196 830 137T1100 100V180H0Z" />
      <path fill="#85ce79" d="M0 134Q36 100 170 146T520 171Q750 186 920 143T1100 129V180H0Z" />
      <g fill="#ffefd2" stroke="#dfb984" strokeWidth="2">
        {[0, 875].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <rect y="127" height="12" width={x ? 225 : 165} />
            {Array.from({ length: x ? 6 : 4 }, (_, i) => 10 + i * 42).map((pos) => (
              <path key={pos} d="M0 156v-40l9 -8 9 8v40z" transform={`translate(${pos} 0)`} />
            ))}
          </g>
        ))}
      </g>
      <path
        d="M0 150Q81 129 205 160Q405 184 650 173Q841 173 956 148Q1038 138 1100 147V180H0Z"
        fill="#64bd58"
      />
      <g fill="#9ddb58">
        <circle cx="0" cy="167" r="41" />
        <circle cx="38" cy="173" r="25" />
        <circle cx="64" cy="178" r="19" />
        <circle cx="1090" cy="164" r="35" />
        <circle cx="1055" cy="172" r="25" />
      </g>
      <Flor x={39} y={129} s={0.8} />
      <Flor x={206} y={148} s={0.61} />
      <Flor x={240} y={153} s={0.44} />
      <Flor x={836} y={145} s={0.72} />
      <Flor x={1073} y={135} s={0.72} />
      <path d="M842 180Q876 134 1050 172L1070 180Z" fill="#a6713f" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${901 + i * 56} ${155 + i * 3}) rotate(${i * 12 - 10})`}>
          <Folhas x={0} y={-5} scale={0.65} />
          <path d="M-21 21Q-28 -10 0 -10Q25 -9 19 23Z" fill="#ff8729" />
          <path d="M-18 0h10M4 10h12" stroke="#e8601e" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      <path d="M850 180Q870 155 944 170Q1010 159 1050 180Z" fill="#89522f" />
      <Folhas x={0} y={184} scale={0.7} />
      <Folhas x={1110} y={184} scale={0.85} />
    </svg>
  )
}
export function MaoDoPc({ right, active }: { right?: boolean; active: number }) {
  const code = (i: number) => (right ? 9 - i : i)
  return (
    <svg
      className="kz-dt-hand"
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
      ].map(([x, y], i) => (
        <g key={x}>
          {active === code(i) && (
            <circle cx={x} cy={y} r="13" fill="white" stroke="var(--sz-ink)" strokeWidth="2.5" />
          )}
          <circle cx={x} cy={y} r={active === code(i) ? 9 : 5.7} fill={cores[code(i)]} />
        </g>
      ))}
    </svg>
  )
}
