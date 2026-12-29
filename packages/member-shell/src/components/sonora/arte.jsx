import { Music, Music2 } from 'lucide-react'
import { INSTRUMENTOS } from './instrumentos'

const FELIZ = '/zappy/happy.webp'
const FESTA = '/zappy/celebrating.webp'

/** O desenho do instrumento, o mesmo da capa da música. */
export function Arte({ n = 0 }) {
  return (
    <svg
      className="son-instrumento"
      aria-hidden="true"
      viewBox="0 0 84 68"
      fill="none"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: desenho fixo deste pacote.
      dangerouslySetInnerHTML={{ __html: INSTRUMENTOS[n] ?? INSTRUMENTOS[0] }}
    />
  )
}
/** O Zappy de fone, que dança com a música. */
function Zappy({ playing = false }) {
  return (
    <div className="son-zappy" data-dancando={playing || undefined} aria-hidden="true">
      {/* biome-ignore lint/performance/noImgElement: WebP local compartilhado entre os hosts do editor. */}
      <img src={playing ? FESTA : FELIZ} alt="" />
      <svg aria-hidden="true" viewBox="0 0 384 384" fill="none">
        <path d="M89 182C78 18 306 18 295 182" stroke="#19265f" strokeWidth="26" />
        <path d="M89 171C79 18 305 18 295 171" stroke="#7853ff" strokeWidth="18" />
        <path
          d="M97 124C122 45 244 34 281 122"
          stroke="#c0aaff"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {[0, 1].map((i) => (
          <g key={i + 1} transform={i ? 'translate(384 0) scale(-1 1)' : ''}>
            <rect x="74" y="146" width="38" height="79" rx="18" fill="#1e2b59" />
            <rect x="61" y="150" width="34" height="68" rx="16" fill="#ff921e" />
            <rect x="62" y="151" width="26" height="59" rx="13" fill="#ffcf33" />
            <rect x="63" y="161" width="9" height="36" rx="4" fill="#fff38b" />
          </g>
        ))}
      </svg>
    </div>
  )
}

/** A cena do espaço, em volta das barras coloridas e na dica do Construtor. */
export function Espaco({ playing }) {
  return (
    <div className="son-espaco" aria-hidden="true">
      <svg
        aria-hidden="true"
        className="son-ceu"
        viewBox="0 0 280 156"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="son-ceu" x2=".75" y2="1">
            <stop stopColor="#172580" />
            <stop offset="1" stopColor="#6940e3" />
          </linearGradient>
          <linearGradient id="son-planeta" x1="0" x2=".36" y2="1">
            <stop stopColor="#ffad61" />
            <stop offset=".6" stopColor="#ff6587" />
            <stop offset="1" stopColor="#ac48dc" />
          </linearGradient>
        </defs>
        <path d="M0 0h280v156H0z" fill="url(#son-ceu)" />
        <path d="M-3 134Q180 98 293 13V160H0" fill="#6577ff" opacity=".21" />
        {Array.from(Array(45).keys()).map((i) => (
          <circle
            key={i + 1}
            cx={(i * 93.34 + i * i * 11) % 278}
            cy={(i * 7 + i * i * 8) % 154}
            r={i % 4 === 0 ? 1.6 : 0.9}
            fill="#fff"
            opacity={((i % 4) + 2) / 6}
          />
        ))}
        {[
          [17, 29, 5],
          [74, 68, 6],
          [251, 45, 7],
          [205, 14, 4],
          [213, 86, 4],
          [27, 94, 4],
        ].map(([x, y, s]) => (
          <path
            key={x}
            d="M0-1Q.14-.1 1 0Q.1.13 0 1Q-.14.13-1 0Q-.14-.1 0-1"
            transform={`translate(${x} ${y})scale(${s})`}
            fill="#fff6ab"
          />
        ))}
        <g transform="translate(229 99) rotate(-24)">
          <circle r="24" fill="url(#son-planeta)" />
          <path
            d="M-21 -10Q0-4 21-10M-16 14Q0 19 16 14"
            fill="none"
            stroke="#f697b7"
            strokeWidth="4"
            opacity=".65"
          />
          <path
            d="M-24-5C-81 9 80 11 24-5"
            fill="none"
            stroke="#ffd671"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M0 121Q18 95 42 124Q80 114 98 148Q143 133 179 150Q205 126 245 136Q260 117 281 111V158H0"
          fill="#9b83ff"
          opacity=".65"
        />
        <path
          d="M0 137Q22 116 49 140Q66 130 86 156H0M206 156Q231 135 253 145Q269 129 280 130V156"
          fill="#b0a2ff"
        />
      </svg>
      <Music className="son-solta" />
      <Music2 className="son-solta" />
      <Music2 className="son-solta" />
      <Zappy playing={playing} />
    </div>
  )
}
